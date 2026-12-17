const { TKPI_FOODS } = require('./tkpi-foods');

const STOP_WORDS = new Set([
  'dan', 'atau', 'dengan', 'tanpa', 'porsi', 'potong', 'iris', 'buah', 'butir',
  'piring', 'mangkok', 'kecil', 'sedang', 'besar', 'hangat', 'segar', 'spesial'
]);

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text) {
  return normalizeText(text)
    .split(' ')
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

/**
 * Mencari kecocokan terbaik di database TKPI berdasarkan nama makanan dari Vision AI.
 */
function findBestTkpiMatch(rawName) {
  const queryNorm = normalizeText(rawName);
  if (!queryNorm) return null;
  const queryTokens = tokenize(queryNorm);

  let bestFood = null;
  let bestScore = 0;

  for (const food of TKPI_FOODS) {
    const candidates = [food.name, ...(food.aliases || [])];
    let foodBest = 0;

    for (const candidate of candidates) {
      const candNorm = normalizeText(candidate);
      if (!candNorm) continue;

      if (queryNorm === candNorm) {
        foodBest = Math.max(foodBest, 1.0);
        continue;
      }

      if (queryNorm.includes(candNorm) || candNorm.includes(queryNorm)) {
        const lenRatio =
          Math.min(queryNorm.length, candNorm.length) /
          Math.max(queryNorm.length, candNorm.length);
        foodBest = Math.max(foodBest, 0.76 + 0.2 * lenRatio);
      }

      const candTokens = tokenize(candNorm);
      if (queryTokens.length > 0 && candTokens.length > 0) {
        let overlap = 0;
        for (const qt of queryTokens) {
          if (candTokens.includes(qt)) {
            overlap += 1;
          } else if (candTokens.some((ct) => ct.startsWith(qt) || qt.startsWith(ct))) {
            overlap += 0.6;
          }
        }
        // Bonus jika kata pertama sama (misal: "nasi ...", "ayam ...", "tempe ...", "ikan ...")
        const headBonus = queryTokens[0] === candTokens[0] ? 0.15 : 0;
        const unionSize = new Set([...queryTokens, ...candTokens]).size;
        const jaccard = overlap / unionSize;
        const recallCand = overlap / candTokens.length;
        const score = 0.5 * jaccard + 0.35 * recallCand + headBonus;
        foodBest = Math.max(foodBest, score);
      }
    }

    if (foodBest > bestScore) {
      bestScore = foodBest;
      bestFood = food;
    }
  }

  if (bestScore >= 0.58) {
    return { food: bestFood, matchScore: Number(bestScore.toFixed(2)) };
  }
  return null;
}

/**
 * Validasi nilai gizi per 100g dari AI agar tidak halusinasi ekstrem.
 */
function sanitizePer100g(raw) {
  const p = clampNum(raw?.protein, 0, 85, 5);
  const c = clampNum(raw?.carbs, 0, 95, 15);
  const f = clampNum(raw?.fat, 0, 95, 5);
  const fiber = clampNum(raw?.fiber, 0, 40, 1);

  const atwaterKcal = p * 4 + c * 4 + f * 9;
  let cal = clampNum(raw?.calories, 5, 900, atwaterKcal);
  // Jika kalori AI melenceng lebih dari 45% dari perhitungan makro Atwater, selaraskan
  if (atwaterKcal > 10 && Math.abs(cal - atwaterKcal) / atwaterKcal > 0.45) {
    cal = Math.round(atwaterKcal);
  }

  return {
    calories: round1(cal),
    protein: round1(p),
    carbs: round1(c),
    fat: round1(f),
    fiber: round1(fiber)
  };
}

/**
 * Menggabungkan hasil deteksi Vision AI dengan database lokal TKPI.
 */
function enrichDetectedItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];

  return rawItems
    .filter((item) => item && (item.name || item.nama))
    .map((item, idx) => {
      const detectedName = String(item.name || item.nama || `Makanan ${idx + 1}`).trim();
      const match = findBestTkpiMatch(detectedName);

      const grams = clampNum(
        item.estimated_grams ?? item.estimasi_gram ?? item.grams,
        5,
        1500,
        match ? match.food.defaultGrams : 100
      );

      const cookingMethod = String(
        item.cooking_method || item.metode_masak || 'standar'
      ).toLowerCase();

      const confidence = clampNum(item.confidence, 0.2, 0.99, 0.82);

      let per100g;
      let source;
      let tkpiId = null;
      let matchedTkpiName = null;

      if (match) {
        per100g = { ...match.food.per100g };
        source = 'tkpi';
        tkpiId = match.food.id;
        matchedTkpiName = match.food.name;
      } else {
        per100g = sanitizePer100g(item.ai_per_100g || item.per_100g || item);
        source = 'ai';
      }

      return {
        id: `item-${Date.now()}-${idx}`,
        name: detectedName,
        tkpi_id: tkpiId,
        matched_tkpi_name: matchedTkpiName,
        source,
        grams: Math.round(grams),
        base_grams: Math.round(grams),
        cooking_method: cookingMethod,
        confidence: round2(confidence),
        notes: String(item.notes || item.catatan || '').trim(),
        per100g
      };
    });
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function round1(n) {
  return Math.round(Number(n) * 10) / 10;
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

module.exports = {
  findBestTkpiMatch,
  sanitizePer100g,
  enrichDetectedItems
};
