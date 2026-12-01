# FINSIGHT Business Analytics — versi sederhana tanpa AI

Aplikasi web statis untuk mencatat dan menganalisis keuangan usaha menggunakan rumus otomatis. Tidak memakai AI, tidak memakai API Route buatan sendiri, dan tidak memerlukan server Express.

## Fitur
- Registrasi dan login melalui Supabase Auth
- Profil usaha dari metadata akun
- Catatan pendapatan, pengeluaran, aset, dan utang
- Dashboard ringkasan
- Analisis laba, margin laba, debt-to-asset, dan ekuitas sederhana
- Interpretasi berbasis aturan tetap (bukan AI)
- Ekspor CSV
- Isolasi data per pengguna menggunakan Row Level Security (RLS)

## 1. Buat project Supabase
1. Buka https://supabase.com/dashboard
2. Buat project baru. Pilih region terdekat yang tersedia (Singapore cocok untuk pengguna Indonesia).
3. Setelah project siap, buka **SQL Editor > New query**.
4. Salin seluruh isi file `supabase-schema.sql`, tempel, lalu klik **Run**.

## 2. Isi konfigurasi
1. Buka **Project Settings > API** (atau menu API Keys pada dashboard baru).
2. Salin **Project URL**.
3. Salin **anon/public key** atau **publishable key** yang sesuai.
4. Buka `public/config.js`, isi:
   ```js
   window.FINSIGHT_CONFIG = {
     supabaseUrl: "https://PROJECT-ANDA.supabase.co",
     supabaseAnonKey: "ANON_ATAU_PUBLISHABLE_KEY"
   };
   ```
5. Jangan pernah menggunakan `service_role` atau secret key pada frontend.

## 3. Pengaturan autentikasi
- Untuk tes awal, buka **Authentication > Providers > Email** dan pastikan Email aktif.
- Jika verifikasi email aktif, pengguna harus memverifikasi email sebelum login.
- Pada **Authentication > URL Configuration**, isi Site URL dengan domain Vercel Anda, misalnya `https://nama-project.vercel.app`.
- Tambahkan domain yang sama pada Redirect URLs jika diperlukan.

## 4. Deploy ke Vercel
1. Upload semua isi folder proyek ke repository GitHub.
2. Import repository di https://vercel.com/new.
3. Framework Preset: **Other**.
4. Build Command: kosongkan.
5. Output Directory: `public`.
6. Install Command: kosongkan.
7. Deploy.

Aplikasi ini tidak mempunyai folder `api/` dan tidak memakai API Route. Browser mengakses Supabase langsung melalui SDK resmi.

## Catatan perhitungan
- Laba/rugi = pendapatan - pengeluaran
- Margin laba = laba/rugi ÷ pendapatan × 100%
- Debt to Asset = total utang tercatat ÷ total aset tercatat × 100%
- Ekuitas sederhana = total aset - total utang

Rasio ini menggunakan total catatan yang dimasukkan, bukan laporan akuntansi lengkap. Current Ratio dan ROA tidak ditampilkan karena aplikasi sederhana ini belum memisahkan aset lancar, liabilitas lancar, dan periode laba secara memadai.

## Pengujian setelah deploy
1. Daftar akun percobaan.
2. Verifikasi email jika diminta.
3. Login.
4. Tambah satu catatan pendapatan dan satu pengeluaran.
5. Pastikan ringkasan dashboard berubah.
6. Buat akun kedua dan pastikan catatan akun pertama tidak terlihat.

Jangan masukkan data keuangan sensitif sebelum pengujian akses dan kebijakan RLS selesai.
