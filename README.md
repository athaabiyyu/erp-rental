# ERP Rental Mobil, Travel & Tour

Aplikasi web internal untuk satu perusahaan (sewa mobil, travel, tour). Satu akun login mengakses semua menu.

**Status: Fase 1 (Fondasi).** Sudah ada login, layout sidebar, dan halaman placeholder tiap menu. Modul bisnis dikerjakan di fase berikutnya.

Stack: Next.js (App Router) + TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon), Auth.js, Vercel.

## 1. Jalankan di komputer sendiri

Butuh Node.js 20 atau lebih baru.

```bash
npm install
cp .env.example .env
```

Isi `.env`:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | Connection string Neon **dengan pooling** (host mengandung `-pooler`) |
| `DIRECT_URL` | Connection string Neon **tanpa pooling** (untuk migrasi) |
| `AUTH_SECRET` | Hasil `openssl rand -base64 32` |
| `SEED_USERNAME` | Username login, mis. `admin` |
| `SEED_NAME` | Nama yang tampil, mis. `Pemilik` |
| `SEED_PASSWORD` | Password login, minimal 8 karakter |

Di dashboard Neon, buka **Connection Details**. Ada toggle **Connection pooling**: nyalakan untuk `DATABASE_URL`, matikan untuk `DIRECT_URL`.

Lalu buat tabel dan akun:

```bash
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Buka http://localhost:3000 dan login.

Folder `prisma/migrations` yang terbentuk dari perintah `migrate dev` **harus ikut di-commit** ke GitHub.

Menjalankan `npm run db:seed` lagi akan mereset password akun tersebut ke nilai `SEED_PASSWORD` yang baru.

## 2. Deploy ke Vercel

1. Push proyek ke GitHub (pastikan `.env` tidak ikut; sudah ada di `.gitignore`).
2. Di Vercel: **Add New Project**, pilih repo ini.
3. Isi Environment Variables: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`.
   (`SEED_*` tidak perlu di Vercel.)
4. Deploy. Database Neon sudah berisi tabel dan akun karena langkah 1 memakai database yang sama.

Untuk perubahan skema di fase berikutnya: jalankan `npx prisma migrate dev` di komputer, commit migrasinya, lalu terapkan ke database produksi dengan `npm run db:deploy`.

## 3. Cara tes manual Fase 1

- [ ] Buka `/` tanpa login: otomatis diarahkan ke `/login`.
- [ ] Buka `/bookings`, `/fleet`, dst. tanpa login: diarahkan ke `/login`.
- [ ] Login dengan password salah: muncul pesan "Username atau password salah."
- [ ] Login dengan kolom kosong: muncul pesan wajib diisi, tanpa memanggil server.
- [ ] Login dengan akun benar: masuk ke dashboard dan menyapa nama akun.
- [ ] Sidebar menampilkan 8 menu; klik tiap menu membuka halaman placeholder dan menu aktif tersorot.
- [ ] Setelah login, buka `/login`: otomatis kembali ke dashboard.
- [ ] Tombol **Keluar** kembali ke `/login`, lalu `/` tidak bisa dibuka lagi.
- [ ] Perkecil jendela (lebar HP): sidebar menjadi menu geser yang dibuka dengan tombol di header.
- [ ] Alamat Vercel bisa dibuka dan login berjalan di sana.

## Struktur penting

```
prisma/schema.prisma        skema database (Fase 1: hanya User)
prisma/seed.ts              membuat akun login
src/lib/auth.ts             Auth.js (username + password)
src/lib/auth.config.ts      aturan akses, dipakai middleware
src/lib/session.ts          requireUser(): wajib dipanggil di halaman dan server action
src/middleware.ts           semua halaman wajib login
src/lib/format.ts           satu-satunya helper format Rupiah dan tanggal
src/lib/navigation.ts       daftar menu sidebar
src/app/(app)/              semua halaman setelah login
```
