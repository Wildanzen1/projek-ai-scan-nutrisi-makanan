const assert = require('node:assert');
const { server } = require('../server');
const { findBestTkpiMatch, enrichDetectedItems } = require('../src/nutrition-engine');

async function runTests() {
  console.log('1. Menguji pencocokan database gizi TKPI...');
  const m1 = findBestTkpiMatch('Nasi Putih Hangat');
  assert(m1 && m1.food.id === 'nasi-putih', 'Harus cocok dengan nasi-putih');

  const m2 = findBestTkpiMatch('Ayam Goreng Paha Atas');
  assert(m2 && m2.food.id === 'ayam-goreng', 'Harus cocok dengan ayam-goreng');

  const m3 = findBestTkpiMatch('Sambal Terasi Pedas');
  assert(m3 && m3.food.id === 'sambal', 'Harus cocok dengan sambal');

  const enriched = enrichDetectedItems([
    { name: 'Nasi Putih', estimated_grams: 150 },
    { name: 'Makanan Eksotis Baru', estimated_grams: 80, ai_per_100g: { calories: 200, protein: 10, carbs: 20, fat: 8, fiber: 2 } }
  ]);
  assert.strictEqual(enriched.length, 2);
  assert.strictEqual(enriched[0].source, 'tkpi');
  assert.strictEqual(enriched[1].source, 'ai');
  console.log('   OK - Pencocokan TKPI & fallback AI berfungsi baik.');

  console.log('2. Menguji HTTP server & endpoint API lokal...');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    // Health & Static HTML
    const htmlRes = await fetch(`${base}/`);
    assert.strictEqual(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert(htmlText.includes('NutriScan AI'), 'Halaman utama harus memuat judul NutriScan AI');

    // Foods catalog
    const foodsRes = await fetch(`${base}/api/foods`);
    const foodsJson = await foodsRes.json();
    assert(foodsJson.foods.length >= 50, 'Katalog TKPI harus berisi >= 50 makanan');

    // Settings
    const setRes = await fetch(`${base}/api/settings`);
    const setJson = await setRes.json();
    assert(setJson.gemini_model, 'Settings harus memiliki gemini_model');

    // Demo endpoint
    const demoRes = await fetch(`${base}/api/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presetId: 'nasi-padang' })
    });
    const demoJson = await demoRes.json();
    assert.strictEqual(demoJson.is_food, true);
    assert(demoJson.items.length >= 3);

    // Save & delete meal in SQLite
    const saveRes = await fetch(`${base}/api/meals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        meal_date: '2099-01-01',
        meal_type: 'Makan Siang',
        title: 'Tes Otomatis',
        provider_used: 'demo',
        total_calories: 550,
        total_protein: 32,
        total_carbs: 60,
        total_fat: 18,
        total_fiber: 4,
        items: demoJson.items
      })
    });
    assert.strictEqual(saveRes.status, 201);
    const savedMeal = (await saveRes.json()).meal;
    assert(savedMeal.id > 0);

    const listRes = await fetch(`${base}/api/meals?date=2099-01-01`);
    const listJson = await listRes.json();
    assert.strictEqual(listJson.meals.length, 1);

    const delRes = await fetch(`${base}/api/meals/${savedMeal.id}`, { method: 'DELETE' });
    const delJson = await delRes.json();
    assert.strictEqual(delJson.deleted, true);

    console.log('   OK - Seluruh endpoint API, file statis, dan database SQLite lulus uji!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('UJI GAGAL:', err);
  process.exit(1);
});
