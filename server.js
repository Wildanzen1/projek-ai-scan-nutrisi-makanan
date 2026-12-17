const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const { TKPI_FOODS } = require('./src/tkpi-foods');
const db = require('./src/db');
const ai = require('./src/ai-providers');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 20 * 1024 * 1024; // 20 MB untuk foto resolusi tinggi

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Ukuran foto terlalu besar (maksimal 20 MB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Format request JSON tidak valid.'));
      }
    });

    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const cleanPath = reqPath === '/' ? '/index.html' : reqPath;
  const resolvedPath = path.normalize(path.join(PUBLIC_DIR, cleanPath));

  if (!resolvedPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Akses ditolak.' });
    return;
  }

  fs.readFile(resolvedPath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Halaman tidak ditemukan.' });
      } else {
        sendJson(res, 500, { error: 'Gagal membaca file statis.' });
      }
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  });
}

function getLocalDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const method = req.method || 'GET';

    // === API ROUTES ===
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { status: 'ok', time: new Date().toISOString() });
    }

    if (pathname === '/api/settings' && method === 'GET') {
      return sendJson(res, 200, db.getPublicSettings());
    }

    if (pathname === '/api/settings' && method === 'POST') {
      const body = await readJsonBody(req);
      const updated = db.updateSettings(body);
      return sendJson(res, 200, updated);
    }

    if (pathname === '/api/foods' && method === 'GET') {
      return sendJson(res, 200, { foods: TKPI_FOODS });
    }

    if (pathname === '/api/gemini/models' && method === 'POST') {
      const body = await readJsonBody(req);
      const settings = db.getAllSettings();
      const apiKey =
        body.apiKey && body.apiKey !== '__KEEP__'
          ? body.apiKey
          : settings.gemini_api_key;
      const models = await ai.listGeminiModels(apiKey);
      return sendJson(res, 200, { models });
    }

    if (pathname === '/api/demo' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = ai.getDemoAnalysis(body.presetId);
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/analyze' && method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.imageDataUrl) {
        return sendJson(res, 400, { error: 'Foto makanan belum dipilih.' });
      }

      const settings = db.getAllSettings();
      const result = await ai.analyzeWithGemini({
        apiKey: settings.gemini_api_key,
        model: settings.gemini_model,
        imageDataUrl: body.imageDataUrl,
        extraContext: body.extraContext || ''
      });

      return sendJson(res, 200, result);
    }

    if (pathname === '/api/meals' && method === 'GET') {
      const dateStr = parsedUrl.searchParams.get('date') || getLocalDateString();
      const meals = db.getMealsByDate(dateStr);
      const recentDays = db.getRecentDatesSummary(7);
      return sendJson(res, 200, { date: dateStr, meals, recentDays });
    }

    if (pathname === '/api/meals' && method === 'POST') {
      const body = await readJsonBody(req);
      const saved = db.saveMeal({
        ...body,
        meal_date: body.meal_date || getLocalDateString()
      });
      return sendJson(res, 201, { meal: saved });
    }

    const deleteMatch = pathname.match(/^\/api\/meals\/(\d+)$/);
    if (deleteMatch && method === 'DELETE') {
      const deleted = db.deleteMeal(Number(deleteMatch[1]));
      return sendJson(res, 200, { deleted });
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
    }

    // === STATIC FRONTEND ===
    serveStatic(pathname, res);
  } catch (err) {
    console.error('[Server Error]', err);
    sendJson(res, 500, {
      error: err.message || 'Terjadi kesalahan internal pada server lokal.'
    });
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log('');
    console.log('====================================================');
    console.log('  NutriScan AI Lokal Berhasil Berjalan!');
    console.log(`  Buka di Browser: http://${HOST}:${PORT}`);
    console.log(`  Database Lokal : ${db.DB_PATH}`);
    console.log('====================================================');
    console.log('Tekan Ctrl+C untuk menghentikan server.');
  });
}

module.exports = { server };
