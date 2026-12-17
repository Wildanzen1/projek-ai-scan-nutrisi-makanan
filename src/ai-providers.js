const { enrichDetectedItems } = require('./nutrition-engine');

function buildNutritionPrompt(extraContext = '') {
  const userHint = extraContext
    ? `\nCatatan tambahan dari pengguna tentang makanan ini: "${extraContext}". Gunakan informasi ini untuk meningkatkan akurasi identifikasi dan porsi.`
    : '';

  return `Kamu adalah ahli gizi klinis dan spesialis kuliner Indonesia.
Analisis foto makanan ini secara teliti. Identifikasi setiap komponen makanan/minuman yang terlihat di piring/meja.
Gunakan petunjuk ukuran visual (ukuran piring makan standar ~24-26 cm, sendok makan, ketebalan tumpukan nasi/lauk) untuk memperkirakan berat masing-masing item dalam satuan GRAM.${userHint}

Aturan penting:
1. Gunakan nama makanan dalam Bahasa Indonesia yang spesifik dan umum (contoh: "Nasi Putih", "Ayam Goreng", "Tempe Goreng", "Telur Ceplok", "Tumis Kangkung", "Sambal Terasi", "Kerupuk").
2. Pisahkan komponen di dalam satu piring menjadi item tersendiri (jangan digabung jadi "Nasi Campur" jika nasi, ayam, sayur, dan sambalnya terlihat terpisah).
3. Jika foto SAMA SEKALI BUKAN makanan atau minuman, set "is_food": false dan "items": [].
4. Kembalikan HANYA format JSON valid sesuai skema berikut tanpa teks tambahan:

{
  "is_food": true,
  "meal_title": "Nama ringkas hidangan (contoh: Nasi Putih, Ayam Goreng & Tempe)",
  "items": [
    {
      "name": "Nama Makanan",
      "estimated_grams": 150,
      "cooking_method": "kukus/rebus | goreng | tumis | bakar/panggang | bersantan | segar",
      "confidence": 0.9,
      "notes": "Alasan singkat estimasi porsi (contoh: sekitar 1 centong sedang)",
      "ai_per_100g": {
        "calories": 130,
        "protein": 2.7,
        "carbs": 28.2,
        "fat": 0.3,
        "fiber": 0.4
      }
    }
  ],
  "overall_notes": "Catatan gizi singkat 1-2 kalimat tentang hidangan ini (misal kandungan protein, serat, atau minyak goreng)."
}`;
}

function parseDataUrl(dataUrl) {
  const str = String(dataUrl || '');
  const match = str.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Format gambar tidak valid. Pastikan mengunggah file foto (JPG/PNG/WebP).');
  }
  return {
    mimeType: match[1],
    base64Data: match[2]
  };
}

function extractJsonFromText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    throw new Error('AI mengembalikan respons kosong.');
  }

  // 1. Coba parse langsung
  try {
    return JSON.parse(text);
  } catch {
    // lanjut ekstraksi
  }

  // 2. Coba ekstrak dari blok markdown ```json ... ```
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      // lanjut
    }
  }

  // 3. Cari kurung kurawal pertama sampai terakhir
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = text.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(candidate);
    } catch {
      // Coba bersihkan trailing comma sederhana
      const cleaned = candidate.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(cleaned);
    }
  }

  throw new Error('Gagal membaca struktur JSON dari hasil AI. Coba ulangi atau ganti model.');
}

function normalizeAiPayload(parsed, providerName, modelName) {
  const isFood = parsed.is_food !== false;
  const rawList = parsed.items || parsed.foods || parsed.makanan || [];
  const enrichedItems = isFood ? enrichDetectedItems(rawList) : [];

  const title =
    parsed.meal_title ||
    parsed.title ||
    (enrichedItems.length > 0
      ? enrichedItems.slice(0, 3).map((i) => i.name).join(', ')
      : 'Tidak Terdeteksi Makanan');

  return {
    is_food: isFood && enrichedItems.length > 0,
    meal_title: title,
    provider: providerName,
    model: modelName,
    items: enrichedItems,
    overall_notes:
      parsed.overall_notes ||
      parsed.notes ||
      (isFood
        ? 'Silakan sesuaikan berat gram jika porsi aktual berbeda dari foto.'
        : 'Gambar tidak terdeteksi sebagai makanan atau minuman.')
  };
}

async function analyzeWithGemini({ apiKey, model, imageDataUrl, extraContext }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      'API Key Gemini belum diisi. Buka tombol "Pengaturan AI" di kanan atas untuk memasukkan Gemini API Key gratis dari Google AI Studio.'
    );
  }

  const chosenModel = (model || 'gemini-3.5-flash-lite').trim().replace(/^models\//, '');
  const { mimeType, base64Data } = parseDataUrl(imageDataUrl);
  const prompt = buildNutritionPrompt(extraContext);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    chosenModel
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      }),
      signal: AbortSignal.timeout(90000)
    });
  } catch (err) {
    throw new Error(
      `Gagal terhubung ke server Gemini API (${err.message}). Periksa koneksi internet Anda.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`;
    if (res.status === 400 || res.status === 403) {
      throw new Error(`Gemini API menolak permintaan: ${apiMsg}. Pastikan API Key valid.`);
    }
    if (res.status === 404) {
      throw new Error(
        `Model "${chosenModel}" tidak ditemukan (${apiMsg}). Buka Pengaturan AI lalu klik "Muat Model" untuk memilih model Gemini yang tersedia.`
      );
    }
    if (res.status === 429) {
      throw new Error(
        `Kuota permintaan Gemini API sedang penuh (Rate Limit 429). Tunggu beberapa detik lalu coba lagi.`
      );
    }
    throw new Error(`Kesalahan Gemini API: ${apiMsg}`);
  }

  const rawText =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
  const parsed = extractJsonFromText(rawText);
  return normalizeAiPayload(parsed, 'gemini', chosenModel);
}

async function listGeminiModels(apiKey) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Masukkan Gemini API Key terlebih dahulu.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gagal memuat daftar model (HTTP ${res.status})`);
  }

  const models = (data.models || [])
    .filter((m) =>
      (m.supportedGenerationMethods || []).includes('generateContent') &&
      /gemini/i.test(m.name) &&
      !/embedding|tts|imagen|veo|aqa/i.test(m.name)
    )
    .map((m) => ({
      id: m.name.replace(/^models\//, ''),
      displayName: m.displayName || m.name.replace(/^models\//, '')
    }))
    .sort((a, b) => b.id.localeCompare(a.id));

  return models;
}

function getDemoAnalysis(presetId = 'nasi-ayam') {
  const presets = {
    'nasi-ayam': {
      is_food: true,
      meal_title: 'Nasi Putih, Ayam Goreng, Tempe & Sambal Lalapan',
      items: [
        { name: 'Nasi Putih', estimated_grams: 160, cooking_method: 'kukus/rebus', confidence: 0.96, notes: '1 centong sedang padat' },
        { name: 'Ayam Goreng', estimated_grams: 110, cooking_method: 'goreng', confidence: 0.93, notes: '1 potong paha atas dengan kulit' },
        { name: 'Tempe Goreng', estimated_grams: 50, cooking_method: 'goreng', confidence: 0.92, notes: '2 potong sedang' },
        { name: 'Sambal Terasi', estimated_grams: 25, cooking_method: 'goreng', confidence: 0.89, notes: '1 sendok makan' },
        { name: 'Lalapan Segar (Timun, Tomat, Selada, Kol)', estimated_grams: 55, cooking_method: 'segar', confidence: 0.95, notes: '3 iris timun & daun kemangi' }
      ],
      overall_notes: 'Tinggi protein dari ayam dan tempe, namun lauk digoreng sehingga menyumbang lemak cukup signifikan. Tambahkan porsi sayur agar serat lebih seimbang.'
    },
    'nasi-padang': {
      is_food: true,
      meal_title: 'Nasi Padang Rendang Sapi & Sayur Daun Singkong',
      items: [
        { name: 'Nasi Putih', estimated_grams: 200, cooking_method: 'kukus/rebus', confidence: 0.95, notes: 'Porsi nasi rumah makan Padang (~1.3 centong)' },
        { name: 'Rendang Daging Sapi', estimated_grams: 95, cooking_method: 'bersantan', confidence: 0.94, notes: '1 potong besar beserta bumbu rendang' },
        { name: 'Sayur Lodeh / Gulai Nangka / Daun Singkong Santan', estimated_grams: 110, cooking_method: 'bersantan', confidence: 0.88, notes: 'Daun singkong & kuah gulai nangka' },
        { name: 'Sambal', estimated_grams: 25, cooking_method: 'goreng', confidence: 0.9, notes: 'Sambal cabe ijo berminyak' }
      ],
      overall_notes: 'Kalori dan lemak santan cukup padat. Gunakan kontrol "Tingkat Minyak / Santan" di bawah bila memakai kuah gulai ekstra.'
    },
    'soto-ayam': {
      is_food: true,
      meal_title: 'Soto Ayam Kuah Kuning, Nasi Putih & Telur Rebus',
      items: [
        { name: 'Soto Ayam (Kuah Bening/Kuning Tanpa Nasi)', estimated_grams: 260, cooking_method: 'kukus/rebus', confidence: 0.93, notes: '1 mangkok suwiran ayam, soun, kol & kuah' },
        { name: 'Nasi Putih', estimated_grams: 130, cooking_method: 'kukus/rebus', confidence: 0.95, notes: 'Porsi kecil-sedang terpisah' },
        { name: 'Telur Ayam Rebus', estimated_grams: 55, cooking_method: 'kukus/rebus', confidence: 0.97, notes: '1 butir telur ayam utuh' },
        { name: 'Kerupuk', estimated_grams: 18, cooking_method: 'goreng', confidence: 0.87, notes: '1 keping kerupuk udang' }
      ],
      overall_notes: 'Komposisi gizi cukup seimbang dengan metode masak dominan rebus yang lebih rendah minyak.'
    }
  };

  const chosen = presets[presetId] || presets['nasi-ayam'];
  return normalizeAiPayload(chosen, 'demo', 'simulasi-tkpi');
}

module.exports = {
  analyzeWithGemini,
  listGeminiModels,
  getDemoAnalysis
};
