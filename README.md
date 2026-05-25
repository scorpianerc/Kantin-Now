# KantinNow — Integrated Smart Canteen & Kitchen Display System

KantinNow adalah platform pemesanan makanan kantin kampus yang terintegrasi, dirancang untuk menghilangkan antrean fisik dan mendigitalkan seluruh siklus transaksi antara Mahasiswa, Penjual (Kantin), dan Admin.

## 🚀 Fitur Utama

- **Mahasiswa**: Lihat menu, pesan makanan, bayar online (Midtrans), dan pantau status pesanan secara real-time.
- **Penjual (KDS)**: Terima pesanan otomatis, kelola status pesanan (Diproses, Siap, Selesai, Tolak), dan manajemen menu/stok.
- **Admin**: Manajemen pengguna (approval penjual), manajemen stand/gerai, dan pengawasan seluruh transaksi sistem.

## 🛠️ Arsitektur Microservices

Sistem ini dibangun dengan arsitektur microservices untuk skalabilitas dan keandalan:

1.  **Auth Service (Port 5003)**: Manajemen pengguna, autentikasi JWT, dan data stand.
2.  **Order Service (Port 5001)**: Manajemen menu dan alur pemesanan.
3.  **Payment Service (Port 5002)**: Integrasi dengan Midtrans Snap API dan Webhook.
4.  **Frontend (Port 3000)**: Aplikasi web Next.js untuk Mahasiswa, Penjual, dan Admin.

## 🚦 Status Pesanan

Sistem menggunakan alur status berikut:
- `PENDING`: Menunggu Pembayaran.
- `PAID`: Menunggu Konfirmasi (Pembayaran Berhasil).
- `PREPARING`: Pesanan Sedang Diproses.
- `READY`: Pesanan Siap Diambil.
- `COMPLETED`: Pesanan Selesai.
- `CANCELLED`: Pesanan Dibatalkan.
- `REJECTED`: Pesanan Ditolak oleh Penjual/Admin.

## 📖 Dokumentasi API

- **Swagger**: Tersedia di `/api-docs` pada masing-masing service backend.
- **Postman**: Koleksi API tersedia di file `KantinNow_API.postman_collection.json`.

## 📦 Cara Menjalankan

1.  Pastikan Docker & Node.js terinstal.
2.  Setup file `.env` di setiap direktori service (gunakan `.env.example` sebagai referensi).
3.  Jalankan database menggunakan `docker-compose up -d`.
4.  Instal dependensi: `npm install` di setiap direktori.
5.  Jalankan migrasi Prisma: `npx prisma db push`.
6.  Mulai service: `npm run dev` atau `npm start`.

---
© 2026 KantinNow Team
