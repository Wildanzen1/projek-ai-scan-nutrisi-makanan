(() => {
  const state = {
    settings: {
      has_gemini_api_key: false,
      gemini_api_key_masked: '',
      gemini_model: 'gemini-3.5-flash-lite',
      daily_calorie_target: 2000,
      daily_protein_target: 110,
      daily_carbs_target: 250,
      daily_fat_target: 65
    },
    tkpiCatalog: [],
    currentImageDataUrl: '',
    currentThumbnailDataUrl: '',
    currentAnalysis: null, // { title, provider, model, items: [...], notes, oilLevel }
    pickerTargetItemId: null, // null = tambah baru, string = ganti item tersebut
    cameraStream: null,
    loadingInterval: null
  };

  // === DOM HELPERS ===
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayLocalStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function showError(msg) {
    const box = $('errorBox');
    if (!msg) {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  // === IMAGE COMPRESSION ===
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
        img.onload = () => {
          const fullUrl = resizeImageElement(img, 1280, 0.85);
          const thumbUrl = resizeImageElement(img, 180, 0.72);
          resolve({ fullUrl, thumbUrl });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function resizeImageElement(sourceEl, maxDim, quality) {
    const srcW = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
    const srcH = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
    let w = srcW;
    let h = srcH;
    if (w > maxDim || h > maxDim) {
      if (w >= h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sourceEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function generateDemoIllustration(presetId, title) {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#edf5f1';
    ctx.fillRect(0, 0, 480, 300);

    // Piring
    ctx.beginPath();
    ctx.arc(240, 152, 115, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#d3e2da';
    ctx.stroke();

    // Ilustrasi isi piring sederhana
    if (presetId === 'nasi-padang') {
      drawBlob(ctx, 215, 145, 52, '#f9fafb'); // nasi
      drawBlob(ctx, 285, 130, 36, '#6b2f1a'); // rendang
      drawBlob(ctx, 265, 192, 34, '#3f6212'); // daun singkong
      drawBlob(ctx, 195, 205, 18, '#65a30d'); // sambal ijo
    } else if (presetId === 'soto-ayam') {
      drawBlob(ctx, 225, 152, 68, '#facc15'); // kuah kuning
      drawBlob(ctx, 225, 145, 38, '#fef3c7'); // suwiran & soun
      drawBlob(ctx, 308, 128, 22, '#ffffff'); // telur
      drawBlob(ctx, 308, 128, 11, '#f59e0b'); // kuning telur
    } else {
      drawBlob(ctx, 205, 145, 52, '#f9fafb'); // nasi
      drawBlob(ctx, 285, 135, 38, '#d97706'); // ayam goreng
      drawBlob(ctx, 268, 198, 26, '#b45309'); // tempe
      drawBlob(ctx, 202, 212, 16, '#dc2626'); // sambal
      drawBlob(ctx, 168, 190, 20, '#22c55e'); // lalapan
    }

    ctx.fillStyle = '#13221b';
    ctx.font = 'bold 14px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Simulasi: ${title.slice(0, 42)}`, 240, 286);

    return {
      fullUrl: canvas.toDataURL('image/jpeg', 0.85),
      thumbUrl: canvas.toDataURL('image/jpeg', 0.65)
    };
  }

  function drawBlob(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // === SET PREVIEW PHOTO ===
  function setActivePhoto(fullUrl, thumbUrl) {
    stopCamera();
    state.currentImageDataUrl = fullUrl;
    state.currentThumbnailDataUrl = thumbUrl;
    showError('');

    if (fullUrl) {
      $('previewImage').src = fullUrl;
      $('dropzoneEmpty').classList.add('hidden');
      $('previewContainer').classList.remove('hidden');
      $('btnAnalyze').disabled = false;
    } else {
      $('previewImage').removeAttribute('src');
      $('previewContainer').classList.add('hidden');
      $('dropzoneEmpty').classList.remove('hidden');
      $('btnAnalyze').disabled = true;
    }
  }

  // === CAMERA HANDLING ===
  async function startCamera() {
    showError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError('Browser tidak mendukung akses kamera langsung.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
        audio: false
      });
      state.cameraStream = stream;
      const video = $('cameraVideo');
      video.srcObject = stream;
      $('dropzoneEmpty').classList.add('hidden');
      $('previewContainer').classList.add('hidden');
      $('cameraContainer').classList.remove('hidden');
    } catch (err) {
      showError(`Tidak dapat mengakses kamera PC (${err.message}). Pastikan izin kamera diizinkan.`);
    }
  }

  function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((t) => t.stop());
      state.cameraStream = null;
    }
    $('cameraVideo').srcObject = null;
    $('cameraContainer').classList.add('hidden');
    if (!state.currentImageDataUrl) {
      $('dropzoneEmpty').classList.remove('hidden');
    }
  }

  function captureFromCamera() {
    const video = $('cameraVideo');
    if (!video.videoWidth) return;
    const fullUrl = resizeImageElement(video, 1280, 0.86);
    const thumbUrl = resizeImageElement(video, 180, 0.72);
    setActivePhoto(fullUrl, thumbUrl);
  }

  // === ENGINE STATUS & HEADER UI ===
  function updateHeaderEngineUi() {
    $('dotGemini').className =
      'status-dot ' + (state.settings.has_gemini_api_key ? 'online' : 'warn');
    $('headerGeminiLabel').textContent = state.settings.has_gemini_api_key
      ? `Gemini Aktif`
      : `Gemini (Belum Diatur)`;

    const badge = $('activeEngineBadge');
    const notice = $('engineNotice');

    badge.textContent = `Model: ${state.settings.gemini_model}`;
    if (!state.settings.has_gemini_api_key) {
      notice.innerHTML = `
        <span><strong>Gemini API Key belum diatur.</strong> Klik Pengaturan AI untuk memasukkan API Key gratis dari Google AI Studio, atau coba tombol Simulasi di bawah.</span>
        <button type="button" class="btn btn-sm btn-outline" id="btnNoticeSetup">Atur Sekarang</button>
      `;
      notice.classList.remove('hidden');
      $('btnNoticeSetup').onclick = openSettingsModal;
    } else {
      notice.classList.add('hidden');
    }
  }

  // === ANALYZE PHOTO & DEMO ===
  function setLoading(isLoading, customTitle) {
    const box = $('loadingBox');
    const btn = $('btnAnalyze');
    clearInterval(state.loadingInterval);

    if (isLoading) {
      let sec = 0;
      $('loadingTimer').textContent = '0';
      $('loadingTitle').textContent =
        customTitle ||
        `Menganalisis foto dengan Gemini Vision (${state.settings.gemini_model})...`;
      box.classList.remove('hidden');
      btn.disabled = true;
      state.loadingInterval = setInterval(() => {
        sec += 1;
        $('loadingTimer').textContent = String(sec);
      }, 1000);
    } else {
      box.classList.add('hidden');
      btn.disabled = !state.currentImageDataUrl;
    }
  }

  async function runPhotoAnalysis() {
    if (!state.currentImageDataUrl) return;
    showError('');
    setLoading(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: state.currentImageDataUrl,
          extraContext: $('extraContextInput').value.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menganalisis foto.');
      }
      if (!data.is_food || !data.items || data.items.length === 0) {
        showError(
          data.overall_notes ||
            'Foto tidak terdeteksi berisi makanan atau minuman. Coba foto yang lebih jelas.'
        );
        return;
      }

      loadAnalysisIntoEditor(data);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function runDemoPreset(presetId) {
    showError('');
    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presetId })
      });
      const data = await res.json();
      const illust = generateDemoIllustration(presetId, data.meal_title);
      setActivePhoto(illust.fullUrl, illust.thumbUrl);
      loadAnalysisIntoEditor(data);
      showToast('Simulasi dimuat! Coba geser slider gram di bawah.');
    } catch (err) {
      showError(err.message);
    }
  }

  function loadAnalysisIntoEditor(payload) {
    state.currentAnalysis = {
      title: payload.meal_title || 'Hidangan Makanan',
      provider: payload.provider || 'manual',
      model: payload.model || '',
      notes: payload.overall_notes || '',
      oilLevel: payload.oil_level || 'normal',
      items: (payload.items || []).map((it, i) => ({
        ...it,
        id: it.id || `item-${Date.now()}-${i}`,
        grams: Number(it.grams) || 100,
        base_grams: Number(it.base_grams || it.grams) || 100
      }))
    };

    $('mealTitleInput').value = state.currentAnalysis.title;

    const providerLabels = {
      gemini: `Gemini (${state.currentAnalysis.model}) + TKPI`,
      demo: 'Simulasi Contoh + Database TKPI',
      manual: 'Catatan Tersimpan'
    };
    $('resultSourceBadge').textContent =
      providerLabels[state.currentAnalysis.provider] || 'TKPI + Vision AI';

    $('aiNotesBox').textContent = state.currentAnalysis.notes;
    $('aiNotesBox').classList.toggle('hidden', !state.currentAnalysis.notes);

    updateOilButtonsUi();
    renderEditorItems();
    recalculateTotalsAndChart();

    $('resultCard').classList.remove('hidden');
    $('resultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // === NUTRITION MATH & RENDERING ===
  function getOilFatMultiplier(oilLevel) {
    if (oilLevel === 'low') return 0.9;
    if (oilLevel === 'high') return 1.18;
    return 1.0;
  }

  function computeItemMacros(item, oilLevel) {
    const ratio = (Number(item.grams) || 0) / 100;
    const p100 = item.per100g || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const protein = p100.protein * ratio;
    const carbs = p100.carbs * ratio;
    const baseFat = p100.fat * ratio;
    const fatMult = getOilFatMultiplier(oilLevel);
    const adjustedFat = baseFat * fatMult;
    const fatDeltaGrams = adjustedFat - baseFat;
    const calories = Math.max(0, p100.calories * ratio + fatDeltaGrams * 9);
    const fiber = (p100.fiber || 0) * ratio;

    return {
      calories: round1(calories),
      protein: round1(protein),
      carbs: round1(carbs),
      fat: round1(adjustedFat),
      fiber: round1(fiber)
    };
  }

  function computeAnalysisTotals() {
    const items = state.currentAnalysis?.items || [];
    const oilLevel = state.currentAnalysis?.oilLevel || 'normal';
    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, grams: 0 };

    for (const item of items) {
      const m = computeItemMacros(item, oilLevel);
      totals.calories += m.calories;
      totals.protein += m.protein;
      totals.carbs += m.carbs;
      totals.fat += m.fat;
      totals.fiber += m.fiber;
      totals.grams += Number(item.grams) || 0;
    }

    return {
      calories: Math.round(totals.calories),
      protein: round1(totals.protein),
      carbs: round1(totals.carbs),
      fat: round1(totals.fat),
      fiber: round1(totals.fiber),
      grams: Math.round(totals.grams)
    };
  }

  function recalculateTotalsAndChart() {
    if (!state.currentAnalysis) return;
    const t = computeAnalysisTotals();

    $('totalCaloriesText').textContent = String(t.calories);
    $('totalProteinText').textContent = `${t.protein} g`;
    $('totalCarbsText').textContent = `${t.carbs} g`;
    $('totalFatText').textContent = `${t.fat} g`;
    $('totalFiberText').textContent = `${t.fiber} g`;
    $('totalWeightText').textContent = `Total berat ${t.grams} g`;
    $('itemCountText').textContent = String(state.currentAnalysis.items.length);

    const pCal = t.protein * 4;
    const cCal = t.carbs * 4;
    const fCal = t.fat * 9;
    const macroCalSum = Math.max(1, pCal + cCal + fCal);

    const pPct = Math.round((pCal / macroCalSum) * 100);
    const cPct = Math.round((cCal / macroCalSum) * 100);
    const fPct = Math.max(0, 100 - pPct - cPct);

    $('pctProteinText').textContent = `${pPct}% energi`;
    $('pctCarbsText').textContent = `${cPct}% energi`;
    $('pctFatText').textContent = `${fPct}% energi`;

    // Donut SVG segments (r = 46 -> C = 289.03)
    const C = 2 * Math.PI * 46;
    const cLen = (cCal / macroCalSum) * C;
    const pLen = (pCal / macroCalSum) * C;
    const fLen = (fCal / macroCalSum) * C;

    setDonutSegment($('donutCarbs'), cLen, 0, C);
    setDonutSegment($('donutProtein'), pLen, -cLen, C);
    setDonutSegment($('donutFat'), fLen, -(cLen + pLen), C);
  }

  function setDonutSegment(circleEl, len, offset, circumference) {
    circleEl.style.strokeDasharray = `${Math.max(0, len)} ${circumference}`;
    circleEl.style.strokeDashoffset = String(offset);
  }

  function renderEditorItems() {
    const container = $('itemsList');
    const items = state.currentAnalysis?.items || [];
    const oilLevel = state.currentAnalysis?.oilLevel || 'normal';

    if (items.length === 0) {
      container.innerHTML = `<div class="diary-empty">Belum ada item makanan. Klik "+ Tambah Item Manual" untuk menambahkan.</div>`;
      return;
    }

    container.innerHTML = items
      .map((item) => {
        const m = computeItemMacros(item, oilLevel);
        const maxSlider = Math.max(400, Math.round((item.base_grams || 150) * 2.5));
        const sourceBadge =
          item.source === 'tkpi'
            ? `<span class="badge badge-success" title="Nilai gizi per 100g terverifikasi dari Database TKPI">TKPI: ${escapeHtml(
                item.matched_tkpi_name || item.name
              )}</span>`
            : `<span class="badge badge-ai" title="Estimasi gizi dari model AI">Estimasi AI</span>`;

        const cookBadge = item.cooking_method
          ? `<span class="badge badge-neutral">${escapeHtml(item.cooking_method)}</span>`
          : '';

        return `
          <div class="food-item" data-item-id="${escapeHtml(item.id)}">
            <div class="food-item-top">
              <div>
                <div class="food-item-title">${escapeHtml(item.name)}</div>
                <div class="food-item-badges">
                  ${sourceBadge}
                  ${cookBadge}
                </div>
              </div>
              <div class="food-item-kcal">
                <strong data-role="item-kcal">${Math.round(m.calories)} kkal</strong>
                <div class="food-item-macros" data-role="item-macros">
                  P ${m.protein}g • K ${m.carbs}g • L ${m.fat}g
                </div>
              </div>
            </div>

            <div class="portion-row">
              <input
                type="range"
                class="portion-slider"
                min="5"
                max="${maxSlider}"
                step="5"
                value="${item.grams}"
                data-action="slide-gram"
              />
              <div class="gram-input-wrap">
                <input
                  type="number"
                  class="gram-input"
                  min="1"
                  max="2000"
                  value="${item.grams}"
                  data-action="input-gram"
                />
                <span class="muted-sm">g</span>
              </div>
              <div class="quick-mults">
                <button type="button" class="mult-btn" data-mult="0.5">0.5x</button>
                <button type="button" class="mult-btn" data-mult="1">1x</button>
                <button type="button" class="mult-btn" data-mult="1.5">1.5x</button>
              </div>
            </div>

            <div class="item-actions-row">
              <span>${escapeHtml(item.notes || `Acuan 100g: ${Math.round(item.per100g.calories)} kkal`)}</span>
              <div>
                <button type="button" class="link-btn" data-action="swap-tkpi">Ganti Jenis</button>
                &nbsp;•&nbsp;
                <button type="button" class="link-btn link-danger" data-action="remove-item">Hapus</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function updateSingleItemDom(itemCardEl, item) {
    const m = computeItemMacros(item, state.currentAnalysis.oilLevel);
    itemCardEl.querySelector('[data-role="item-kcal"]').textContent = `${Math.round(
      m.calories
    )} kkal`;
    itemCardEl.querySelector('[data-role="item-macros"]').textContent =
      `P ${m.protein}g • K ${m.carbs}g • L ${m.fat}g`;
    itemCardEl.querySelector('[data-action="slide-gram"]').value = item.grams;
    itemCardEl.querySelector('[data-action="input-gram"]').value = item.grams;
  }

  function updateOilButtonsUi() {
    const level = state.currentAnalysis?.oilLevel || 'normal';
    document.querySelectorAll('[data-oil]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.oil === level);
    });
  }

  // === TKPI FOOD PICKER MODAL ===
  function openFoodPicker(targetItemId = null) {
    state.pickerTargetItemId = targetItemId;
    $('foodPickerTitle').textContent = targetItemId
      ? 'Ganti dengan Makanan dari Database TKPI'
      : 'Tambah Makanan / Minuman dari TKPI';
    $('foodSearchInput').value = '';
    renderFoodCatalog('');
    $('foodPickerModal').classList.remove('hidden');
    setTimeout(() => $('foodSearchInput').focus(), 50);
  }

  function closeFoodPicker() {
    $('foodPickerModal').classList.add('hidden');
  }

  function renderFoodCatalog(query) {
    const q = query.trim().toLowerCase();
    const filtered = state.tkpiCatalog.filter((f) => {
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.aliases || []).some((a) => a.toLowerCase().includes(q))
      );
    });

    const listEl = $('foodCatalogList');
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="diary-empty">Tidak ditemukan di katalog TKPI.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (f) => `
        <div class="catalog-item" data-tkpi-id="${escapeHtml(f.id)}">
          <div>
            <strong>${escapeHtml(f.name)}</strong>
            <div class="muted-sm">${escapeHtml(f.category)} • Porsi standar ${f.defaultGrams}g</div>
          </div>
          <div style="text-align:right">
            <strong>${f.per100g.calories} kkal</strong>
            <div class="muted-sm">per 100g</div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function handleSelectCatalogFood(tkpiId) {
    const food = state.tkpiCatalog.find((f) => f.id === tkpiId);
    if (!food || !state.currentAnalysis) return;

    if (state.pickerTargetItemId) {
      const target = state.currentAnalysis.items.find(
        (i) => i.id === state.pickerTargetItemId
      );
      if (target) {
        target.name = food.name;
        target.tkpi_id = food.id;
        target.matched_tkpi_name = food.name;
        target.source = 'tkpi';
        target.per100g = { ...food.per100g };
      }
    } else {
      state.currentAnalysis.items.push({
        id: `item-${Date.now()}`,
        name: food.name,
        tkpi_id: food.id,
        matched_tkpi_name: food.name,
        source: 'tkpi',
        grams: food.defaultGrams,
        base_grams: food.defaultGrams,
        cooking_method: food.category,
        confidence: 1,
        notes: 'Ditambahkan manual dari database TKPI',
        per100g: { ...food.per100g }
      });
    }

    closeFoodPicker();
    renderEditorItems();
    recalculateTotalsAndChart();
  }

  // === DAILY DIARY (SAVE / LOAD / DELETE) ===
  async function saveCurrentMealToDiary() {
    if (!state.currentAnalysis || state.currentAnalysis.items.length === 0) {
      showToast('Tambahkan minimal 1 item makanan terlebih dahulu.');
      return;
    }

    const totals = computeAnalysisTotals();
    const mealDate = $('mealDateInput').value || todayLocalStr();
    const payload = {
      meal_date: mealDate,
      meal_type: $('mealTypeSelect').value,
      title: $('mealTitleInput').value.trim() || state.currentAnalysis.title,
      provider_used: state.currentAnalysis.provider,
      thumbnail_data_url: state.currentThumbnailDataUrl || '',
      oil_level: state.currentAnalysis.oilLevel,
      total_calories: totals.calories,
      total_protein: totals.protein,
      total_carbs: totals.carbs,
      total_fat: totals.fat,
      total_fiber: totals.fiber,
      items: state.currentAnalysis.items,
      notes: state.currentAnalysis.notes
    };

    try {
      const res = await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Gagal menyimpan catatan makan.');
      $('diaryDatePicker').value = mealDate;
      await loadDiaryForDate(mealDate);
      showToast('Tersimpan ke Catatan Gizi Harian!');
    } catch (err) {
      showError(err.message);
    }
  }

  async function loadDiaryForDate(dateStr) {
    const targetDate = dateStr || $('diaryDatePicker').value || todayLocalStr();
    try {
      const res = await fetch(`/api/meals?date=${encodeURIComponent(targetDate)}`);
      const data = await res.json();
      renderDiary(data.meals || [], data.recentDays || []);
    } catch (err) {
      console.error(err);
    }
  }

  function renderDiary(meals, recentDays) {
    const sum = meals.reduce(
      (acc, m) => {
        acc.cal += Number(m.total_calories) || 0;
        acc.prot += Number(m.total_protein) || 0;
        acc.carbs += Number(m.total_carbs) || 0;
        acc.fat += Number(m.total_fat) || 0;
        return acc;
      },
      { cal: 0, prot: 0, carbs: 0, fat: 0 }
    );

    const tCal = state.settings.daily_calorie_target || 2000;
    const tProt = state.settings.daily_protein_target || 110;
    const tCarbs = state.settings.daily_carbs_target || 250;
    const tFat = state.settings.daily_fat_target || 65;

    const calRounded = Math.round(sum.cal);
    $('diaryCalNow').textContent = String(calRounded);
    $('diaryCalTarget').textContent = String(tCal);
    $('diaryProtNow').textContent = String(Math.round(sum.prot));
    $('diaryProtTarget').textContent = String(tProt);
    $('diaryCarbsNow').textContent = String(Math.round(sum.carbs));
    $('diaryCarbsTarget').textContent = String(tCarbs);
    $('diaryFatNow').textContent = String(Math.round(sum.fat));
    $('diaryFatTarget').textContent = String(tFat);

    const diff = tCal - calRounded;
    const remainBadge = $('diaryCalRemain');
    if (diff >= 0) {
      remainBadge.textContent = `Sisa ${diff} kkal`;
      remainBadge.className = 'badge badge-success';
    } else {
      remainBadge.textContent = `Lebih +${Math.abs(diff)} kkal`;
      remainBadge.className = 'badge badge-neutral';
    }

    const barCal = $('barCalories');
    barCal.style.width = `${Math.min(100, Math.round((calRounded / tCal) * 100))}%`;
    barCal.classList.toggle('over', calRounded > tCal);

    $('barProtein').style.width = `${Math.min(100, Math.round((sum.prot / tProt) * 100))}%`;
    $('barCarbs').style.width = `${Math.min(100, Math.round((sum.carbs / tCarbs) * 100))}%`;
    $('barFat').style.width = `${Math.min(100, Math.round((sum.fat / tFat) * 100))}%`;

    $('diaryMealCount').textContent = String(meals.length);

    // Recent 7 days chart
    if (recentDays.length > 0) {
      $('recentDaysWrap').classList.remove('hidden');
      const maxDayCal = Math.max(tCal, ...recentDays.map((d) => Number(d.calories) || 0));
      $('recentDaysChart').innerHTML = [...recentDays]
        .reverse()
        .map((d) => {
          const pct = Math.max(8, Math.round(((Number(d.calories) || 0) / maxDayCal) * 100));
          const shortLabel = d.meal_date.slice(5); // MM-DD
          return `
            <div class="day-col" data-jump-date="${escapeHtml(d.meal_date)}" title="${d.meal_date}: ${Math.round(d.calories)} kkal">
              <div class="day-bar-wrap">
                <div class="day-bar" style="height:${pct}%"></div>
              </div>
              <span>${escapeHtml(shortLabel)}</span>
            </div>
          `;
        })
        .join('');
    } else {
      $('recentDaysWrap').classList.add('hidden');
    }

    // List meals
    const listEl = $('diaryList');
    if (meals.length === 0) {
      listEl.innerHTML = `<div class="diary-empty">Belum ada makanan tercatat pada tanggal ini. Analisis foto atau jalankan simulasi lalu klik Simpan.</div>`;
      return;
    }

    listEl.innerHTML = meals
      .map((m) => {
        const thumbHtml = m.thumbnail_data_url
          ? `<img src="${escapeHtml(m.thumbnail_data_url)}" class="diary-thumb" alt="" />`
          : `<div class="diary-thumb">${escapeHtml(m.meal_type.slice(0, 3))}</div>`;

        return `
          <div class="diary-item" data-meal-id="${m.id}">
            ${thumbHtml}
            <div class="diary-info">
              <div class="diary-title">${escapeHtml(m.title)}</div>
              <div class="diary-meta">${escapeHtml(m.meal_type)} • <strong>${Math.round(
                m.total_calories
              )} kkal</strong></div>
              <div class="diary-meta">P ${round1(m.total_protein)}g • K ${round1(
                m.total_carbs
              )}g • L ${round1(m.total_fat)}g</div>
            </div>
            <div class="diary-actions">
              <button type="button" class="link-btn" data-action="reopen-meal">Buka</button>
              <button type="button" class="link-btn link-danger" data-action="delete-meal">Hapus</button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl._mealsData = meals;
  }

  // === SETTINGS MODAL ===
  function openSettingsModal() {
    const s = state.settings;

    $('inputGeminiKey').value = '';
    $('inputGeminiKey').placeholder = s.has_gemini_api_key
      ? `Tersimpan (${s.gemini_api_key_masked}) — kosongkan jika tidak diubah`
      : 'Tempel API Key dari aistudio.google.com (AIzaSy...)';
    $('savedKeyBadge').classList.toggle('hidden', !s.has_gemini_api_key);

    $('inputGeminiModel').value = s.gemini_model || 'gemini-3.5-flash-lite';

    $('inputTargetCal').value = s.daily_calorie_target || 2000;
    $('inputTargetProt').value = s.daily_protein_target || 110;
    $('inputTargetCarbs').value = s.daily_carbs_target || 250;
    $('inputTargetFat').value = s.daily_fat_target || 65;

    $('geminiTestStatus').classList.add('hidden');
    $('settingsModal').classList.remove('hidden');
  }

  function closeSettingsModal() {
    $('settingsModal').classList.add('hidden');
  }

  async function saveSettingsFromModal() {
    const rawKey = $('inputGeminiKey').value.trim();

    const payload = {
      gemini_api_key:
        rawKey.length > 0
          ? rawKey
          : state.settings.has_gemini_api_key
          ? '__KEEP__'
          : '',
      gemini_model: $('inputGeminiModel').value.trim() || 'gemini-3.5-flash-lite',
      daily_calorie_target: Number($('inputTargetCal').value) || 2000,
      daily_protein_target: Number($('inputTargetProt').value) || 110,
      daily_carbs_target: Number($('inputTargetCarbs').value) || 250,
      daily_fat_target: Number($('inputTargetFat').value) || 65
    };

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      state.settings = await res.json();
      closeSettingsModal();
      updateHeaderEngineUi();
      await loadDiaryForDate($('diaryDatePicker').value);
      showToast('Pengaturan berhasil disimpan!');
    } catch (err) {
      showError(err.message);
    }
  }

  async function testAndFetchGeminiModels() {
    const statusEl = $('geminiTestStatus');
    statusEl.classList.remove('hidden');
    statusEl.textContent = 'Memeriksa API Key & memuat daftar model Gemini...';

    const rawKey = $('inputGeminiKey').value.trim();
    const apiKeyToSend =
      rawKey.length > 0 ? rawKey : state.settings.has_gemini_api_key ? '__KEEP__' : '';

    try {
      const res = await fetch('/api/gemini/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyToSend })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memeriksa API Key.');

      const models = data.models || [];
      const dl = $('geminiModelsList');
      dl.innerHTML = models
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.displayName)}</option>`
        )
        .join('');

      const currentModel = $('inputGeminiModel').value.trim();
      const existsInList = models.some((m) => m.id === currentModel);
      if (!existsInList && models.length > 0) {
        const preferred =
          models.find((m) => /3\.5.*flash-lite/i.test(m.id)) ||
          models.find((m) => /flash/i.test(m.id)) ||
          models[0];
        $('inputGeminiModel').value = preferred.id;
      }

      statusEl.innerHTML = `API Key <strong>Valid!</strong> Ditemukan ${models.length} model Gemini siap pakai.`;
    } catch (err) {
      statusEl.textContent = `Gagal: ${err.message}`;
    }
  }

  // === EVENT BINDINGS ===
  function bindEvents() {
    // Settings
    $('btnOpenSettings').onclick = openSettingsModal;
    $('btnCloseSettings').onclick = closeSettingsModal;
    $('btnCancelSettings').onclick = closeSettingsModal;
    $('btnSaveSettings').onclick = saveSettingsFromModal;
    $('btnFetchGeminiModels').onclick = testAndFetchGeminiModels;

    // File upload, drag & drop, clipboard paste
    const fileInput = $('fileInput');
    $('btnPickFile').onclick = (e) => {
      e.stopPropagation();
      fileInput.click();
    };
    $('btnChangePhoto').onclick = (e) => {
      e.stopPropagation();
      fileInput.click();
    };
    $('btnClearPhoto').onclick = (e) => {
      e.stopPropagation();
      setActivePhoto('', '');
    };

    const dropzone = $('dropzone');
    dropzone.onclick = (e) => {
      if (
        !state.currentImageDataUrl &&
        !state.cameraStream &&
        e.target.tagName !== 'BUTTON'
      ) {
        fileInput.click();
      }
    };

    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const { fullUrl, thumbUrl } = await compressImageFile(file);
        setActivePhoto(fullUrl, thumbUrl);
      } catch (err) {
        showError(err.message);
      }
      fileInput.value = '';
    };

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      try {
        const { fullUrl, thumbUrl } = await compressImageFile(file);
        setActivePhoto(fullUrl, thumbUrl);
      } catch (err) {
        showError(err.message);
      }
    });

    // Paste Ctrl+V di mana saja
    document.addEventListener('paste', async (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const { fullUrl, thumbUrl } = await compressImageFile(file);
            setActivePhoto(fullUrl, thumbUrl);
            showToast('Foto ditempel dari Clipboard!');
            break;
          }
        }
      }
    });

    // Camera
    $('btnStartCamera').onclick = (e) => {
      e.stopPropagation();
      startCamera();
    };
    $('btnStopCamera').onclick = (e) => {
      e.stopPropagation();
      stopCamera();
    };
    $('btnCapturePhoto').onclick = (e) => {
      e.stopPropagation();
      captureFromCamera();
    };

    // Analyze & Demo
    $('btnAnalyze').onclick = runPhotoAnalysis;
    document.querySelectorAll('[data-demo]').forEach((btn) => {
      btn.onclick = () => runDemoPreset(btn.dataset.demo);
    });

    // Oil modifier
    document.querySelectorAll('[data-oil]').forEach((btn) => {
      btn.onclick = () => {
        if (!state.currentAnalysis) return;
        state.currentAnalysis.oilLevel = btn.dataset.oil;
        updateOilButtonsUi();
        renderEditorItems();
        recalculateTotalsAndChart();
      };
    });

    // Interactive items list delegation
    $('itemsList').addEventListener('input', (e) => {
      const card = e.target.closest('.food-item');
      if (!card || !state.currentAnalysis) return;
      const item = state.currentAnalysis.items.find((i) => i.id === card.dataset.itemId);
      if (!item) return;

      if (
        e.target.dataset.action === 'slide-gram' ||
        e.target.dataset.action === 'input-gram'
      ) {
        item.grams = Math.max(1, Math.min(2500, Number(e.target.value) || 0));
        updateSingleItemDom(card, item);
        recalculateTotalsAndChart();
      }
    });

    $('itemsList').addEventListener('click', (e) => {
      const card = e.target.closest('.food-item');
      if (!card || !state.currentAnalysis) return;
      const itemId = card.dataset.itemId;
      const item = state.currentAnalysis.items.find((i) => i.id === itemId);
      if (!item) return;

      if (e.target.dataset.mult) {
        const mult = Number(e.target.dataset.mult);
        item.grams = Math.max(5, Math.round((item.base_grams || 100) * mult));
        updateSingleItemDom(card, item);
        recalculateTotalsAndChart();
      } else if (e.target.dataset.action === 'remove-item') {
        state.currentAnalysis.items = state.currentAnalysis.items.filter(
          (i) => i.id !== itemId
        );
        renderEditorItems();
        recalculateTotalsAndChart();
      } else if (e.target.dataset.action === 'swap-tkpi') {
        openFoodPicker(itemId);
      }
    });

    // Food picker modal
    $('btnOpenAddFood').onclick = () => openFoodPicker(null);
    $('btnCloseFoodPicker').onclick = closeFoodPicker;
    $('foodSearchInput').oninput = (e) => renderFoodCatalog(e.target.value);
    $('foodCatalogList').onclick = (e) => {
      const row = e.target.closest('.catalog-item');
      if (row) handleSelectCatalogFood(row.dataset.tkpiId);
    };

    // Save meal & diary interactions
    $('btnSaveMeal').onclick = saveCurrentMealToDiary;
    $('diaryDatePicker').onchange = (e) => loadDiaryForDate(e.target.value);

    $('recentDaysChart').onclick = (e) => {
      const col = e.target.closest('[data-jump-date]');
      if (col) {
        $('diaryDatePicker').value = col.dataset.jumpDate;
        loadDiaryForDate(col.dataset.jumpDate);
      }
    };

    $('diaryList').onclick = async (e) => {
      const row = e.target.closest('.diary-item');
      if (!row) return;
      const mealId = Number(row.dataset.mealId);
      const meals = $('diaryList')._mealsData || [];
      const meal = meals.find((m) => m.id === mealId);

      if (e.target.dataset.action === 'delete-meal') {
        await fetch(`/api/meals/${mealId}`, { method: 'DELETE' });
        await loadDiaryForDate($('diaryDatePicker').value);
        showToast('Catatan makan dihapus.');
      } else if (e.target.dataset.action === 'reopen-meal' && meal) {
        if (meal.thumbnail_data_url) {
          setActivePhoto(meal.thumbnail_data_url, meal.thumbnail_data_url);
        }
        loadAnalysisIntoEditor({
          meal_title: meal.title,
          provider: meal.provider_used,
          oil_level: meal.oil_level,
          overall_notes: meal.notes,
          items: meal.items
        });
        showToast('Catatan makan dibuka kembali di editor.');
      }
    };
  }

  // === INITIALIZE ===
  async function init() {
    const today = todayLocalStr();
    $('mealDateInput').value = today;
    $('diaryDatePicker').value = today;
    bindEvents();

    try {
      const [settingsRes, foodsRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/foods')
      ]);
      state.settings = await settingsRes.json();
      const foodsData = await foodsRes.json();
      state.tkpiCatalog = foodsData.foods || [];
    } catch (err) {
      console.error('Gagal memuat data awal:', err);
    }

    updateHeaderEngineUi();
    await loadDiaryForDate(today);
  }

  init();
})();
