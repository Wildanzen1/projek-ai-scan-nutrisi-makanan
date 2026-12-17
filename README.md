# NutriScan AI — Penghitung Gizi Makanan dari Foto (Lokal)

Aplikasi web lokal di PC Anda untuk menghitung kalori, protein, karbohidrat, lemak, dan serat dari foto makanan menggunakan **Google Gemini Vision API** yang dikombinasikan dengan **Database Gizi Makanan Indonesia (TKPI)**.

Semua data riwayat makan harian dan pengaturan disimpan **100% lokal di PC Anda** menggunakan SQLite (`data/nutriscan.db`) dan berjalan tanpa ketergantungan paket eksternal (`node_modules`).

---

## Cara Menjalankan di PC

### Opsi 1: Klik Ganda (Paling Mudah)
Klik dua kali file **`start.bat`**. Browser akan otomatis terbuka ke `http://127.0.0.1:3000`.

### Opsi 2: Lewat Terminal / PowerShell
```powershell
cd "C:\Users\WINDOWS 10 PRO\.gemini\antigravity\scratch\nutriscan-ai"
node server.js
```
Lalu buka **`http://127.0.0.1:3000`** di browser Anda.

---

## Mengatur Google Gemini API
1. Buka `https://aistudio.google.com/apikey` dan buat **API Key** gratis.
2. Klik tombol **Pengaturan AI** di pojok kanan atas aplikasi.
3. Tempel API Key, klik **Cek & Muat Model** (default: `gemini-3.5-flash-lite`), lalu klik **Simpan Pengaturan**.

---

## Fitur Utama
- **Multi-Input Foto:** Drag & drop file gambar, tempel langsung dari screenshot (`Ctrl + V`), atau ambil jepretan dari **Kamera PC / Webcam**.
- **Pencocokan Gizi Hybrid (Gemini Vision + TKPI):** AI mendeteksi komponen di piring dan memperkirakan berat gramnya, lalu sistem mencocokkan nilai gizi per 100g dengan katalog makanan Indonesia (**TKPI**).
- **Koreksi Porsi & Minyak Interaktif:** Geser slider berat gram, ganti jenis makanan dari katalog TKPI, tambah minuman/lauk manual, dan sesuaikan tingkat minyak goreng / kuah santan.
- **Catatan Gizi Harian Lokal:** Simpan makanan ke waktu makan (*Sarapan, Makan Siang, Makan Malam, Camilan*) dan pantau progres target kalori & makro harian Anda.
