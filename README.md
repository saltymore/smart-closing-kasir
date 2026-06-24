# Smart Closing Kasir 💼

Aplikasi web untuk membantu kasir melakukan closing harian secara digital,
menghitung selisih kas otomatis, dan memberi saran cerdas penyebab selisih —
supaya nggak ada lagi "ngeplus" atau "minus" yang nggak ketahuan sebabnya.

**Stack:** Next.js 16 (App Router) + Supabase (Auth, Database, Storage)

---

## 📋 Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Struktur Folder Project](#struktur-folder-project)
3. [Setup Database (Supabase)](#setup-database-supabase)
4. [Instalasi Lokal](#instalasi-lokal)
5. [Penjelasan Tiap Bagian Kode](#penjelasan-tiap-bagian-kode)
6. [Deployment ke Hosting](#deployment-ke-hosting)
7. [Catatan & Limitasi](#catatan--limitasi)

---

## Fitur Utama

- ✅ **Dashboard Closing** — input kas awal, penjualan, pengeluaran, uang fisik
- ✅ **Perhitungan otomatis** selisih kas (plus/minus/aman)
- ✅ **Smart reminder** — checklist santai sesuai status selisih
- ✅ **Algoritma pencocokan nominal** — menebak kombinasi pengeluaran yang
  mungkin lupa dicatat berdasarkan besar selisih
- ✅ **Riwayat closing** dengan filter status
- ✅ **Statistik bulanan** + grafik selisih harian
- ✅ **Histori penyebab selisih** — kasir mencatat penyebab tiap kali ada selisih
- ✅ **Analisis pola** — sistem belajar dari histori, kasih insight penyebab tersering
- ✅ **OCR upload foto closing** (eksperimental, lihat catatan limitasi)
- ✅ Desain mobile-first, biru tua + putih, cocok untuk HP Android

---

## Struktur Folder Project

```
smart-closing-kasir/
├── app/                          # Next.js App Router
│   ├── (app)/                    # Route group: halaman dengan bottom nav
│   │   ├── layout.tsx            # Layout + cek auth + BottomNav
│   │   ├── dashboard/page.tsx    # Halaman utama/dashboard
│   │   ├── closing/
│   │   │   ├── baru/page.tsx     # Form closing baru
│   │   │   └── [id]/page.tsx     # Detail closing
│   │   ├── riwayat/page.tsx      # Riwayat closing + filter
│   │   └── statistik/page.tsx    # Statistik bulanan + grafik
│   ├── login/page.tsx            # Halaman login
│   ├── register/page.tsx         # Halaman daftar akun
│   ├── layout.tsx                # Root layout (font, metadata)
│   ├── globals.css               # Design tokens (warna, font)
│   └── page.tsx                  # Redirect ke /dashboard
│
├── components/
│   ├── ui/                       # Komponen dasar reusable
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   └── StatusBadge.tsx
│   ├── layout/                   # Komponen layout
│   │   ├── TopBar.tsx
│   │   └── BottomNav.tsx
│   ├── closing/                  # Komponen khusus fitur closing
│   │   ├── ClosingForm.tsx       # Form utama (gabungan semua)
│   │   ├── ExpenseListInput.tsx  # Input daftar pengeluaran dinamis
│   │   ├── BalanceScale.tsx      # Visual neraca selisih (signature element)
│   │   ├── SmartReminderChecklist.tsx
│   │   ├── NominalMatchSuggestion.tsx
│   │   ├── DiscrepancyReasonPicker.tsx
│   │   ├── OcrUploadModal.tsx
│   │   └── RiwayatList.tsx
│   └── stats/                    # Komponen khusus statistik
│       ├── DailyDiscrepancyChart.tsx
│       └── PatternAnalysisCard.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts              # Supabase client (browser)
│   │   ├── server.ts              # Supabase client (server)
│   │   └── middleware.ts          # Refresh session helper
│   ├── closing-calculations.ts    # Kalkulasi selisih + algoritma pencocokan nominal
│   ├── smart-reminder.ts          # Konten checklist reminder
│   ├── statistics.ts              # Kalkulasi statistik bulanan + analisis pola
│   ├── formatters.ts              # Format Rupiah, tanggal, label
│   ├── queries.ts                 # Data access layer (Supabase queries)
│   └── actions.ts                 # Server Actions (submit form)
│
├── types/index.ts                 # Semua TypeScript type definitions
├── middleware.ts                  # Next.js middleware (auth protection)
└── supabase/schema.sql            # Skema database lengkap + RLS + seed data
```

**Filosofi modular:** setiap file punya satu tanggung jawab. Logika kalkulasi
selisih dipisah dari UI, supaya kalau besok ada perubahan rumus, kamu cuma
edit `lib/closing-calculations.ts` tanpa menyentuh komponen form.

---

## Setup Database (Supabase)

1. Buat project baru di [supabase.com](https://supabase.com) (gratis untuk tier awal).
2. Buka **SQL Editor** di dashboard Supabase, buat query baru, copy-paste
   seluruh isi file `supabase/schema.sql`, lalu jalankan (klik Run).
   - Script ini membuat semua tabel (`users`, `closing_reports`, `expenses`,
     `discrepancy_reasons`, `discrepancy_history`), trigger, dan Row Level
     Security (RLS) sehingga setiap kasir hanya bisa melihat data miliknya
     sendiri (admin/owner bisa melihat semua).
3. Buka **Authentication > Providers**, pastikan **Email** provider aktif.
   - Jika tidak ingin verifikasi email wajib (lebih cepat untuk testing),
     buka **Authentication > Settings** dan matikan "Confirm email".
4. (Opsional, untuk OCR) Buka **Storage**, buat bucket baru bernama
   `closing-photos`, atur sebagai **public** jika ingin foto closing
   ditampilkan kembali di halaman detail.
5. Ambil **Project URL** dan **anon public key** dari
   **Project Settings > API**, untuk dipakai di langkah instalasi berikutnya.

---

## Instalasi Lokal

### Prasyarat
- Node.js 18.18+ atau lebih baru
- npm (sudah termasuk di Node.js)
- Akun Supabase yang sudah disetup sesuai langkah di atas

### Langkah-langkah

```bash
# 1. Masuk ke folder project
cd smart-closing-kasir

# 2. Install semua dependencies
npm install
```

Buat file `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=isi-dengan-anon-key-dari-supabase
```

> Ganti dengan URL dan key asli dari project Supabase kamu (Project Settings > API).

```bash
# 3. Jalankan development server
npm run dev
```

4. Buka `http://localhost:3000` di browser. Kamu akan diarahkan ke halaman
   login. Klik **Daftar di sini** untuk membuat akun kasir pertama.
5. Setelah daftar & login, kamu akan masuk ke Dashboard dan bisa langsung
   coba bikin closing pertama lewat tombol **+** di tengah bottom nav.

---

## Penjelasan Tiap Bagian Kode

### `lib/closing-calculations.ts` — Inti perhitungan
Berisi rumus closing:
```
Uang Seharusnya = Kas Awal + Total Penjualan − Total Pengeluaran
Selisih = Uang Fisik − Uang Seharusnya
```
Juga berisi `findNominalMatch()` — algoritma yang mencoba semua kombinasi
pengeluaran (subset-sum) untuk menebak kombinasi mana yang totalnya paling
mendekati/sama dengan besar selisih. Misalnya kalau selisih Rp70.000 dan ada
pengeluaran Gas Rp50.000 + Batu Es Rp20.000, sistem akan menyarankan kedua
item itu sebagai kemungkinan penyebab.

### `lib/smart-reminder.ts` — Checklist pengingat
Berisi dua daftar checklist (untuk kondisi plus dan minus) yang ditampilkan
ke kasir sesuai spesifikasi awal — pesan santai ala "Ngeplus nih bray" dengan
daftar hal yang perlu dicek ulang.

### `lib/statistics.ts` — Statistik & analisis pola
`calculateMonthlyStats()` menghitung jumlah closing, jumlah plus/minus,
rata-rata selisih untuk bulan tertentu. `getDiscrepancyPatternAnalysis()`
membaca tabel `discrepancy_history` untuk menemukan penyebab selisih yang
paling sering terjadi, lalu menampilkannya sebagai insight di halaman statistik.

### `components/closing/ClosingForm.tsx` — Form utama
Komponen client-side yang menggabungkan semua input, menghitung selisih
secara *real-time* (setiap kali ada perubahan input, lewat `useMemo`), dan
menampilkan smart reminder + saran pencocokan nominal secara otomatis kalau
ada selisih. Setelah disimpan, jika ada selisih, kasir diarahkan untuk
mencatat penyebabnya (untuk membangun data histori).

### `components/closing/BalanceScale.tsx` — Elemen visual khas aplikasi
Sebuah ilustrasi neraca/timbangan SVG yang tilt ke kanan (plus), kiri
(minus), atau rata (aman) — metafora visual dari proses "menimbang" uang
seharusnya vs uang fisik yang dilakukan kasir setiap hari.

### `lib/queries.ts` & `lib/actions.ts` — Data layer
`queries.ts` berisi semua fungsi `SELECT` (server-side, dipakai di Server
Components). `actions.ts` berisi Server Actions (`'use server'`) untuk
operasi `INSERT` yang dipanggil dari form di client component.

### `middleware.ts` + `lib/supabase/middleware.ts` — Proteksi halaman
Setiap request dicek sesi loginnya. Kalau belum login dan mencoba akses
halaman selain `/login` atau `/register`, otomatis diarahkan ke `/login`.

### `components/closing/OcrUploadModal.tsx` — OCR (lihat catatan limitasi di bawah)
Memakai library **Tesseract.js** yang berjalan di browser (tidak perlu
backend OCR terpisah). Hasil ekstraksi SELALU ditampilkan dalam bentuk form
yang bisa diedit kasir sebelum data dipakai — tidak pernah otomatis tersimpan
langsung ke database.

---

## Deployment ke Hosting

Rekomendasi: **Vercel** (gratis untuk project personal, dibuat oleh tim Next.js
sendiri sehingga kompatibilitasnya paling baik).

### Langkah deploy ke Vercel

1. Push project ini ke repository GitHub/GitLab kamu.
2. Buka [vercel.com](https://vercel.com), login dengan akun GitHub.
3. Klik **Add New Project**, pilih repository `smart-closing-kasir`.
4. Saat konfigurasi, tambahkan Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` → isi dengan URL project Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → isi dengan anon key Supabase
5. Klik **Deploy**. Tunggu beberapa menit.
6. Setelah selesai, kamu akan mendapat URL seperti
   `https://smart-closing-kasir.vercel.app` yang bisa langsung dibuka dari HP.

### Setting tambahan setelah deploy

- Buka **Supabase > Authentication > URL Configuration**, tambahkan domain
  Vercel kamu ke **Redirect URLs** (penting untuk flow konfirmasi email).
- Kalau pakai domain sendiri (custom domain), tambahkan juga di Vercel
  **Settings > Domains** dan update Redirect URLs di Supabase.

### Alternatif hosting lain
Karena project ini full Next.js (App Router dengan Server Actions), hosting
seperti **shared hosting cPanel biasa tidak bisa dipakai** — kamu butuh
platform yang mendukung Node.js server, seperti Vercel, Netlify, atau VPS
dengan `pm2`/`Docker` menjalankan `npm run build && npm start`.

---

## Catatan & Limitasi

- **Akurasi OCR tulisan tangan rendah.** Tesseract.js dirancang utamanya
  untuk teks cetak/digital, bukan tulisan tangan. Untuk hasil terbaik:
  tulis dengan huruf kapital balok yang jelas, foto dengan cahaya cukup dan
  tegak lurus. Sistem akan selalu menampilkan form konfirmasi sebelum data
  OCR disimpan — jangan skip langkah pengecekan ini.
- **Algoritma pencocokan nominal** bekerja berdasarkan kombinasi pengeluaran
  yang sudah diinput kasir pada closing yang sedang dikerjakan. Semakin
  detail kasir mengisi rincian pengeluaran, semakin akurat saran yang
  diberikan.
- **RLS (Row Level Security)** sudah aktif by default — setiap kasir hanya
  bisa melihat/mengubah data closing miliknya sendiri, kecuali role `admin`
  atau `owner`. Untuk membuat akun pertama jadi admin, jalankan query manual
  di Supabase SQL Editor:
  `update public.users set role = 'owner' where email = 'email-kamu@example.com';`
