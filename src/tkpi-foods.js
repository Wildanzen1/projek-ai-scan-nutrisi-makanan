/**
 * Database Gizi Makanan Indonesia & Umum (per 100 gram berat dapat dimakan / BDD)
 * Referensi nilai rata-rata dari Tabel Komposisi Pangan Indonesia (TKPI Kemenkes RI) & USDA.
 */

const TKPI_FOODS = [
  // === KARBOHIDRAT & MAKANAN POKOK ===
  {
    id: 'nasi-putih',
    name: 'Nasi Putih',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['nasi', 'white rice', 'steamed rice', 'nasi hangat', 'nasi kukus'],
    per100g: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3, fiber: 0.4 }
  },
  {
    id: 'nasi-merah',
    name: 'Nasi Merah',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['brown rice', 'red rice', 'beras merah'],
    per100g: { calories: 111, protein: 2.6, carbs: 23.0, fat: 0.9, fiber: 1.8 }
  },
  {
    id: 'nasi-uduk',
    name: 'Nasi Uduk',
    category: 'Pokok',
    defaultGrams: 160,
    aliases: ['coconut rice', 'nasi gurih', 'nasi lemak'],
    per100g: { calories: 168, protein: 3.1, carbs: 27.5, fat: 5.0, fiber: 0.6 }
  },
  {
    id: 'nasi-kuning',
    name: 'Nasi Kuning',
    category: 'Pokok',
    defaultGrams: 160,
    aliases: ['turmeric rice', 'yellow rice'],
    per100g: { calories: 162, protein: 3.2, carbs: 27.0, fat: 4.5, fiber: 0.6 }
  },
  {
    id: 'nasi-goreng',
    name: 'Nasi Goreng',
    category: 'Pokok',
    defaultGrams: 250,
    aliases: ['fried rice', 'nasgor', 'nasi goreng kampung', 'nasi goreng spesial'],
    per100g: { calories: 168, protein: 4.8, carbs: 23.5, fat: 6.2, fiber: 1.1 }
  },
  {
    id: 'lontong',
    name: 'Lontong / Ketupat',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['ketupat', 'rice cake', 'kupat'],
    per100g: { calories: 118, protein: 2.3, carbs: 26.0, fat: 0.3, fiber: 0.5 }
  },
  {
    id: 'bubur-ayam',
    name: 'Bubur Ayam (Tanpa Topping Ekstra)',
    category: 'Pokok',
    defaultGrams: 250,
    aliases: ['bubur nasi', 'chicken congee', 'rice porridge', 'bubur'],
    per100g: { calories: 72, protein: 3.2, carbs: 11.5, fat: 1.4, fiber: 0.3 }
  },
  {
    id: 'mie-goreng',
    name: 'Mie Goreng',
    category: 'Pokok',
    defaultGrams: 200,
    aliases: ['fried noodles', 'bakmi goreng', 'indomie goreng', 'mi goreng'],
    per100g: { calories: 195, protein: 5.2, carbs: 27.8, fat: 7.1, fiber: 1.5 }
  },
  {
    id: 'mie-rebus',
    name: 'Mie Rebus / Kuah',
    category: 'Pokok',
    defaultGrams: 250,
    aliases: ['mie kuah', 'indomie rebus', 'mi kuah', 'noodle soup'],
    per100g: { calories: 115, protein: 3.6, carbs: 17.5, fat: 3.4, fiber: 1.0 }
  },
  {
    id: 'mie-ayam',
    name: 'Mie Ayam',
    category: 'Pokok',
    defaultGrams: 280,
    aliases: ['bakmi ayam', 'chicken noodles', 'yamien'],
    per100g: { calories: 148, protein: 6.8, carbs: 20.4, fat: 4.4, fiber: 1.3 }
  },
  {
    id: 'bihun-goreng',
    name: 'Bihun Goreng / Soun Goreng',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['bihun', 'soun goreng', 'rice vermicelli'],
    per100g: { calories: 158, protein: 3.1, carbs: 26.5, fat: 4.5, fiber: 1.0 }
  },
  {
    id: 'kentang-rebus',
    name: 'Kentang Rebus / Kukus',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['boiled potato', 'kentang'],
    per100g: { calories: 87, protein: 1.9, carbs: 20.1, fat: 0.1, fiber: 1.8 }
  },
  {
    id: 'kentang-goreng',
    name: 'Kentang Goreng (French Fries)',
    category: 'Pokok',
    defaultGrams: 120,
    aliases: ['french fries', 'fries'],
    per100g: { calories: 312, protein: 3.4, carbs: 41.4, fat: 14.7, fiber: 3.8 }
  },
  {
    id: 'ubi-rebus',
    name: 'Ubi Jalar Rebus / Kukus',
    category: 'Pokok',
    defaultGrams: 150,
    aliases: ['sweet potato', 'ubi cilembu', 'ubi kukus'],
    per100g: { calories: 86, protein: 1.6, carbs: 20.1, fat: 0.1, fiber: 3.0 }
  },
  {
    id: 'roti-tawar',
    name: 'Roti Tawar Putih',
    category: 'Pokok',
    defaultGrams: 70,
    aliases: ['white bread', 'roti'],
    per100g: { calories: 265, protein: 9.0, carbs: 49.0, fat: 3.2, fiber: 2.7 }
  },
  {
    id: 'roti-gandum',
    name: 'Roti Gandum',
    category: 'Pokok',
    defaultGrams: 70,
    aliases: ['whole wheat bread', 'wholemeal bread'],
    per100g: { calories: 247, protein: 12.5, carbs: 41.3, fat: 3.4, fiber: 6.8 }
  },
  {
    id: 'oatmeal',
    name: 'Oatmeal Masak (Air)',
    category: 'Pokok',
    defaultGrams: 200,
    aliases: ['bubur oat', 'rolled oats', 'oat'],
    per100g: { calories: 71, protein: 2.5, carbs: 12.0, fat: 1.5, fiber: 1.7 }
  },

  // === PROTEIN HEWANI (AYAM, DAGING, TELUR, IKAN) ===
  {
    id: 'ayam-goreng',
    name: 'Ayam Goreng',
    category: 'Protein Hewani',
    defaultGrams: 100,
    aliases: ['fried chicken', 'ayam goreng kuning', 'ayam goreng lengkuas', 'ayam goreng paha', 'ayam goreng dada'],
    per100g: { calories: 260, protein: 24.5, carbs: 2.8, fat: 16.8, fiber: 0.1 }
  },
  {
    id: 'ayam-geprek',
    name: 'Ayam Geprek / Ayam Crispy Tepung',
    category: 'Protein Hewani',
    defaultGrams: 130,
    aliases: ['ayam crispy', 'ayam tepung', 'crispy fried chicken', 'kentucky chicken'],
    per100g: { calories: 292, protein: 20.2, carbs: 13.5, fat: 17.6, fiber: 0.6 }
  },
  {
    id: 'ayam-bakar',
    name: 'Ayam Bakar / Panggang',
    category: 'Protein Hewani',
    defaultGrams: 110,
    aliases: ['grilled chicken', 'roast chicken', 'ayam panggang', 'ayam bakar kecap'],
    per100g: { calories: 215, protein: 26.0, carbs: 4.5, fat: 10.2, fiber: 0.1 }
  },
  {
    id: 'dada-ayam-rebus',
    name: 'Dada Ayam Tanpa Kulit (Rebus/Panggang)',
    category: 'Protein Hewani',
    defaultGrams: 120,
    aliases: ['chicken breast', 'dada ayam fillet', 'dada ayam panggang'],
    per100g: { calories: 165, protein: 31.0, carbs: 0.0, fat: 3.6, fiber: 0.0 }
  },
  {
    id: 'opor-ayam',
    name: 'Opor Ayam / Gulai Ayam',
    category: 'Protein Hewani',
    defaultGrams: 140,
    aliases: ['gulai ayam', 'kari ayam', 'chicken curry'],
    per100g: { calories: 205, protein: 16.5, carbs: 3.8, fat: 13.8, fiber: 0.4 }
  },
  {
    id: 'sate-ayam',
    name: 'Sate Ayam (Dengan Bumbu Kacang)',
    category: 'Protein Hewani',
    defaultGrams: 130,
    aliases: ['chicken satay', 'sate madura'],
    per100g: { calories: 225, protein: 21.5, carbs: 8.5, fat: 11.8, fiber: 1.4 }
  },
  {
    id: 'rendang-sapi',
    name: 'Rendang Daging Sapi',
    category: 'Protein Hewani',
    defaultGrams: 90,
    aliases: ['rendang', 'beef rendang', 'rendang padang'],
    per100g: { calories: 285, protein: 22.8, carbs: 5.5, fat: 19.2, fiber: 1.2 }
  },
  {
    id: 'empal-gepuk',
    name: 'Empal / Gepuk Daging Sapi Goreng',
    category: 'Protein Hewani',
    defaultGrams: 80,
    aliases: ['empal sapi', 'gepuk', 'dendeng balado'],
    per100g: { calories: 270, protein: 24.0, carbs: 7.2, fat: 16.0, fiber: 0.5 }
  },
  {
    id: 'semur-daging',
    name: 'Semur Daging Sapi',
    category: 'Protein Hewani',
    defaultGrams: 100,
    aliases: ['beef stew', 'daging kecap'],
    per100g: { calories: 210, protein: 19.5, carbs: 6.5, fat: 11.8, fiber: 0.3 }
  },
  {
    id: 'bakso-sapi',
    name: 'Bakso Sapi (Kuah)',
    category: 'Protein Hewani',
    defaultGrams: 220,
    aliases: ['bakso', 'meatball soup', 'pentol bakso'],
    per100g: { calories: 135, protein: 9.8, carbs: 8.2, fat: 7.0, fiber: 0.4 }
  },
  {
    id: 'telur-rebus',
    name: 'Telur Ayam Rebus',
    category: 'Protein Hewani',
    defaultGrams: 55,
    aliases: ['boiled egg', 'telur bulat', 'telur pindang'],
    per100g: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6, fiber: 0.0 }
  },
  {
    id: 'telur-ceplok',
    name: 'Telur Ceplok / Mata Sapi',
    category: 'Protein Hewani',
    defaultGrams: 60,
    aliases: ['fried egg', 'sunny side up', 'telur mata sapi'],
    per100g: { calories: 196, protein: 13.6, carbs: 0.9, fat: 15.0, fiber: 0.0 }
  },
  {
    id: 'telur-dadar',
    name: 'Telur Dadar Goreng',
    category: 'Protein Hewani',
    defaultGrams: 70,
    aliases: ['omelette', 'omelet', 'telur dadar padang'],
    per100g: { calories: 218, protein: 12.2, carbs: 2.5, fat: 17.6, fiber: 0.2 }
  },
  {
    id: 'telur-balado',
    name: 'Telur Balado',
    category: 'Protein Hewani',
    defaultGrams: 70,
    aliases: ['telur sambal', 'spicy egg'],
    per100g: { calories: 185, protein: 11.8, carbs: 4.2, fat: 13.5, fiber: 0.6 }
  },
  {
    id: 'ikan-goreng',
    name: 'Ikan Goreng (Nila / Mas / Kembung)',
    category: 'Protein Hewani',
    defaultGrams: 100,
    aliases: ['fried fish', 'ikan nila goreng', 'ikan kembung goreng', 'ikan mujair goreng'],
    per100g: { calories: 225, protein: 23.0, carbs: 1.5, fat: 13.8, fiber: 0.0 }
  },
  {
    id: 'lele-goreng',
    name: 'Ikan Lele Goreng',
    category: 'Protein Hewani',
    defaultGrams: 95,
    aliases: ['pecel lele', 'fried catfish', 'lele'],
    per100g: { calories: 240, protein: 20.5, carbs: 2.2, fat: 16.5, fiber: 0.0 }
  },
  {
    id: 'ikan-bakar',
    name: 'Ikan Bakar',
    category: 'Protein Hewani',
    defaultGrams: 110,
    aliases: ['grilled fish', 'ikan nila bakar', 'ikan gurame bakar'],
    per100g: { calories: 158, protein: 24.2, carbs: 2.5, fat: 5.5, fiber: 0.0 }
  },
  {
    id: 'salmon-panggang',
    name: 'Ikan Salmon Panggang',
    category: 'Protein Hewani',
    defaultGrams: 120,
    aliases: ['grilled salmon', 'salmon'],
    per100g: { calories: 206, protein: 22.1, carbs: 0.0, fat: 12.4, fiber: 0.0 }
  },
  {
    id: 'udang-goreng',
    name: 'Udang Goreng / Tumis',
    category: 'Protein Hewani',
    defaultGrams: 90,
    aliases: ['fried shrimp', 'udang tepung', 'udang balado'],
    per100g: { calories: 198, protein: 20.4, carbs: 5.2, fat: 10.6, fiber: 0.2 }
  },
  {
    id: 'cumi-tumis',
    name: 'Cumi Masak Hitam / Tumis / Saus',
    category: 'Protein Hewani',
    defaultGrams: 100,
    aliases: ['squid', 'cumi goreng', 'cumi saus padang'],
    per100g: { calories: 165, protein: 17.8, carbs: 5.5, fat: 7.8, fiber: 0.2 }
  },

  // === PROTEIN NABATI (TEMPE, TAHU, KACANG) ===
  {
    id: 'tempe-goreng',
    name: 'Tempe Goreng',
    category: 'Protein Nabati',
    defaultGrams: 50,
    aliases: ['fried tempeh', 'tempe', 'tempe mendoan'],
    per100g: { calories: 250, protein: 18.5, carbs: 11.2, fat: 15.8, fiber: 3.5 }
  },
  {
    id: 'tempe-orek',
    name: 'Orek Tempe / Kering Tempe',
    category: 'Protein Nabati',
    defaultGrams: 60,
    aliases: ['kering tempe', 'tempe kecap'],
    per100g: { calories: 268, protein: 16.0, carbs: 18.5, fat: 15.2, fiber: 3.2 }
  },
  {
    id: 'tempe-bacem',
    name: 'Tempe Bacem',
    category: 'Protein Nabati',
    defaultGrams: 55,
    aliases: ['bacem tempe'],
    per100g: { calories: 228, protein: 16.8, carbs: 16.0, fat: 11.2, fiber: 3.0 }
  },
  {
    id: 'tahu-goreng',
    name: 'Tahu Goreng',
    category: 'Protein Nabati',
    defaultGrams: 60,
    aliases: ['fried tofu', 'tahu', 'tahu isi'],
    per100g: { calories: 195, protein: 11.8, carbs: 5.5, fat: 14.5, fiber: 1.2 }
  },
  {
    id: 'tahu-kukus',
    name: 'Tahu Putih Kukus / Rebus / Pepes',
    category: 'Protein Nabati',
    defaultGrams: 80,
    aliases: ['steamed tofu', 'tahu putih', 'pepes tahu'],
    per100g: { calories: 80, protein: 8.5, carbs: 1.9, fat: 4.6, fiber: 0.8 }
  },
  {
    id: 'perkedel-kentang',
    name: 'Perkedel Kentang / Jagung',
    category: 'Lauk Pendamping',
    defaultGrams: 50,
    aliases: ['perkedel', 'bakwan jagung', 'dadar jagung'],
    per100g: { calories: 215, protein: 4.5, carbs: 22.8, fat: 11.8, fiber: 1.9 }
  },

  // === SAYURAN & HIDANGAN BERKUAH ===
  {
    id: 'tumis-kangkung',
    name: 'Tumis Kangkung / Cah Kangkung',
    category: 'Sayuran',
    defaultGrams: 100,
    aliases: ['cah kangkung', 'water spinach', 'plecing kangkung'],
    per100g: { calories: 78, protein: 2.8, carbs: 5.2, fat: 5.2, fiber: 2.1 }
  },
  {
    id: 'capcay',
    name: 'Capcay Tumis / Kuah',
    category: 'Sayuran',
    defaultGrams: 150,
    aliases: ['cap cai', 'stir fry vegetables', 'tumis sayur'],
    per100g: { calories: 82, protein: 4.2, carbs: 7.5, fat: 4.0, fiber: 2.3 }
  },
  {
    id: 'sayur-sop',
    name: 'Sayur Sop',
    category: 'Sayuran',
    defaultGrams: 180,
    aliases: ['sop sayur', 'vegetable soup', 'sop ayam'],
    per100g: { calories: 48, protein: 2.2, carbs: 6.2, fat: 1.6, fiber: 1.8 }
  },
  {
    id: 'sayur-asem',
    name: 'Sayur Asem',
    category: 'Sayuran',
    defaultGrams: 180,
    aliases: ['tamarind vegetable soup'],
    per100g: { calories: 42, protein: 1.8, carbs: 7.8, fat: 0.6, fiber: 2.0 }
  },
  {
    id: 'sayur-bayam',
    name: 'Sayur Bening Bayam',
    category: 'Sayuran',
    defaultGrams: 150,
    aliases: ['bayam rebus', 'spinach soup', 'sayur bening'],
    per100g: { calories: 32, protein: 2.1, carbs: 5.2, fat: 0.4, fiber: 2.2 }
  },
  {
    id: 'sayur-lodeh',
    name: 'Sayur Lodeh / Gulai Nangka / Daun Singkong Santan',
    category: 'Sayuran',
    defaultGrams: 150,
    aliases: ['gulai daun singkong', 'gulai nangka', 'sayur santan'],
    per100g: { calories: 98, protein: 2.6, carbs: 7.8, fat: 6.5, fiber: 2.6 }
  },
  {
    id: 'daun-singkong-rebus',
    name: 'Daun Singkong Rebus / Lalapan',
    category: 'Sayuran',
    defaultGrams: 80,
    aliases: ['cassava leaves', 'rebusan sayur'],
    per100g: { calories: 45, protein: 3.7, carbs: 7.3, fat: 0.6, fiber: 3.4 }
  },
  {
    id: 'lalapan-segar',
    name: 'Lalapan Segar (Timun, Tomat, Selada, Kol)',
    category: 'Sayuran',
    defaultGrams: 60,
    aliases: ['timun', 'mentimun', 'cucumber', 'selada', 'tomat', 'lalapan', 'salad sayur'],
    per100g: { calories: 18, protein: 0.9, carbs: 3.6, fat: 0.2, fiber: 1.3 }
  },
  {
    id: 'gado-gado',
    name: 'Gado-Gado / Pecel / Ketoprak (Dengan Bumbu Kacang)',
    category: 'Hidangan Lengkap',
    defaultGrams: 250,
    aliases: ['pecel sayur', 'ketoprak', 'karedok', 'lotek'],
    per100g: { calories: 138, protein: 6.2, carbs: 13.5, fat: 7.2, fiber: 3.1 }
  },
  {
    id: 'soto-ayam',
    name: 'Soto Ayam (Kuah Bening/Kuning Tanpa Nasi)',
    category: 'Hidangan Lengkap',
    defaultGrams: 250,
    aliases: ['soto lamongan', 'soto kudus', 'chicken soto'],
    per100g: { calories: 92, protein: 7.8, carbs: 5.5, fat: 4.4, fiber: 0.6 }
  },
  {
    id: 'soto-betawi',
    name: 'Soto Betawi / Coto Makassar (Kuah Santan/Susu)',
    category: 'Hidangan Lengkap',
    defaultGrams: 250,
    aliases: ['coto makassar', 'empal gentong', 'tongseng'],
    per100g: { calories: 145, protein: 9.5, carbs: 5.2, fat: 9.8, fiber: 0.5 }
  },
  {
    id: 'rawon-daging',
    name: 'Rawon Daging Sapi',
    category: 'Hidangan Lengkap',
    defaultGrams: 250,
    aliases: ['rawon', 'beef rawon'],
    per100g: { calories: 118, protein: 9.6, carbs: 4.8, fat: 6.8, fiber: 0.7 }
  },

  // === PELENGKAP, CAMILAN & GORENGAN ===
  {
    id: 'sambal',
    name: 'Sambal (Terasi / Bawang / Goreng)',
    category: 'Pelengkap',
    defaultGrams: 25,
    aliases: ['sambal terasi', 'sambal bawang', 'sambal ijo', 'chili paste', 'sambal korek'],
    per100g: { calories: 145, protein: 2.2, carbs: 11.5, fat: 10.2, fiber: 3.0 }
  },
  {
    id: 'bumbu-kacang',
    name: 'Bumbu Kacang / Saus Kacang',
    category: 'Pelengkap',
    defaultGrams: 40,
    aliases: ['peanut sauce', 'sambal kacang'],
    per100g: { calories: 285, protein: 9.8, carbs: 19.5, fat: 19.2, fiber: 3.2 }
  },
  {
    id: 'kerupuk',
    name: 'Kerupuk / Emping Goreng',
    category: 'Pelengkap',
    defaultGrams: 20,
    aliases: ['kerupuk putih', 'kerupuk udang', 'emping', 'crackers', 'rempeyek'],
    per100g: { calories: 475, protein: 4.5, carbs: 64.0, fat: 22.5, fiber: 1.0 }
  },
  {
    id: 'gorengan-bakwan',
    name: 'Bakwan Sayur / Bala-Bala / Risoles',
    category: 'Camilan',
    defaultGrams: 60,
    aliases: ['bakwan', 'bala-bala', 'ote-ote', 'risoles', 'pastel', 'gorengan'],
    per100g: { calories: 280, protein: 4.8, carbs: 31.0, fat: 15.2, fiber: 2.0 }
  },
  {
    id: 'pisang-goreng',
    name: 'Pisang Goreng',
    category: 'Camilan',
    defaultGrams: 75,
    aliases: ['fried banana', 'molen pisang'],
    per100g: { calories: 252, protein: 2.4, carbs: 36.5, fat: 11.0, fiber: 2.2 }
  },
  {
    id: 'siomay-dimsum',
    name: 'Siomay / Dimsum Ayam & Ikan',
    category: 'Camilan',
    defaultGrams: 150,
    aliases: ['dimsum', 'siomay bandung', 'batagor'],
    per100g: { calories: 175, protein: 10.2, carbs: 16.8, fat: 7.4, fiber: 1.1 }
  },
  {
    id: 'martabak-manis',
    name: 'Martabak Manis / Terang Bulan',
    category: 'Camilan',
    defaultGrams: 100,
    aliases: ['terang bulan', 'martabak coklat keju'],
    per100g: { calories: 345, protein: 6.5, carbs: 46.0, fat: 15.2, fiber: 1.2 }
  },

  // === BUAH & MINUMAN ===
  {
    id: 'pisang',
    name: 'Pisang Segar',
    category: 'Buah',
    defaultGrams: 110,
    aliases: ['banana', 'pisang ambon', 'pisang cavendish'],
    per100g: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6 }
  },
  {
    id: 'apel',
    name: 'Apel Segar',
    category: 'Buah',
    defaultGrams: 150,
    aliases: ['apple'],
    per100g: { calories: 52, protein: 0.3, carbs: 13.8, fat: 0.2, fiber: 2.4 }
  },
  {
    id: 'pepaya',
    name: 'Pepaya Potong',
    category: 'Buah',
    defaultGrams: 150,
    aliases: ['papaya'],
    per100g: { calories: 43, protein: 0.5, carbs: 10.8, fat: 0.3, fiber: 1.7 }
  },
  {
    id: 'alpukat',
    name: 'Alpukat Segar (Tanpa Gula/Susu)',
    category: 'Buah',
    defaultGrams: 100,
    aliases: ['avocado'],
    per100g: { calories: 160, protein: 2.0, carbs: 8.5, fat: 14.7, fiber: 6.7 }
  },
  {
    id: 'teh-manis',
    name: 'Es Teh Manis / Teh Manis Hangat',
    category: 'Minuman',
    defaultGrams: 250,
    aliases: ['sweet iced tea', 'es teh'],
    per100g: { calories: 36, protein: 0.0, carbs: 9.0, fat: 0.0, fiber: 0.0 }
  },
  {
    id: 'kopi-susu-gula-aren',
    name: 'Es Kopi Susu Gula Aren',
    category: 'Minuman',
    defaultGrams: 250,
    aliases: ['iced latte', 'kopi susu', 'coffee milk'],
    per100g: { calories: 76, protein: 2.1, carbs: 11.2, fat: 2.5, fiber: 0.0 }
  },
  {
    id: 'susu-sapi',
    name: 'Susu Sapi Full Cream',
    category: 'Minuman',
    defaultGrams: 250,
    aliases: ['milk', 'susu uht'],
    per100g: { calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fiber: 0.0 }
  },

  // === MAKANAN INTERNASIONAL POPULER ===
  {
    id: 'burger-daging',
    name: 'Burger Daging Sapi',
    category: 'Internasional',
    defaultGrams: 180,
    aliases: ['beef burger', 'cheeseburger', 'hamburger'],
    per100g: { calories: 254, protein: 13.5, carbs: 24.5, fat: 11.2, fiber: 1.3 }
  },
  {
    id: 'pizza',
    name: 'Pizza Keju / Daging',
    category: 'Internasional',
    defaultGrams: 140,
    aliases: ['pizza slice', 'pepperoni pizza'],
    per100g: { calories: 266, protein: 11.0, carbs: 33.0, fat: 10.0, fiber: 2.3 }
  },
  {
    id: 'spaghetti-bolognese',
    name: 'Pasta / Spaghetti Saus Daging',
    category: 'Internasional',
    defaultGrams: 250,
    aliases: ['spaghetti', 'pasta bolognese'],
    per100g: { calories: 142, protein: 6.4, carbs: 20.0, fat: 4.1, fiber: 1.8 }
  }
];

module.exports = { TKPI_FOODS };
