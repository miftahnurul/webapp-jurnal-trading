---
name: Jurnal Trading
description: Kalender hasil trading pribadi dalam rupiah
colors:
  button: "#ff9147"
  accent: "#ff9755"
  bg: "#0e0f12"
  panel: "#191b20"
  text: "#f5f6f8"
  muted: "#a6abb6"
  ink: "#211305"
  green: "#54d9a0"
  red: "#ff7985"
  yellow: "#f5c653"
typography:
  metric:
    fontFamily: "Geist, sans-serif"
    fontSize: "1.95rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "14px"
    fontWeight: 400
rounded:
  control: "8px"
  date: "10px"
  summary: "14px"
  dialog: "16px"
spacing:
  grid: "8px"
  summary: "16px"
components:
  button-primary:
    backgroundColor: "{colors.button}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 15px"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
  input:
    backgroundColor: "{colors.bg}"
    padding: "9px 11px"
    rounded: "{rounded.control}"
  summary:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.summary}"
    padding: "20px 22px"
  date:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.date}"
    padding: "9px 13px"
---
# Design System: Jurnal Trading

## Overview

**Creative North Star: "Kalender meja"**

Setiap tanggal memiliki ruang tetap untuk hasil trading. Ringkasan di atasnya membantu pemilik akun membaca satu bulan sebelum memilih hari yang ingin diperiksa.

Warna grafit menjaga latar tetap tenang. Jingga menandai tindakan utama dan hari ini. Angka tabular memudahkan perbandingan nominal.

- Tujuh kolom dari Senin sampai Minggu.
- Status disertai teks atau angka.

## Colors

Jingga pada tombol memiliki teks gelap. Aksen untuk tautan dan fokus berubah menjadi jingga tua pada tema terang. Panel terang berwarna putih di atas latar abu muda. Hijau menandai profit dan merah menandai loss. Kuning mendapat prioritas jika ada posisi open. Titik kecil di ringkasan mengelompokkan TP, SL dan penutupan manual.

## Typography

Geist dengan angka tabular berlaku untuk seluruh antarmuka. Nilai utama ringkasan memakai gaya metric. Nama bulan berbobot 620 pada ukuran 1,6rem. Label berbobot 500 dan informasi pendukung berukuran 0,92rem.

## Layout

Wadah memakai 92% lebar layar hingga 1280px. Ringkasan empat kolom berubah menjadi dua pada lebar 900px ke bawah. Pada lebar 700px ke bawah, kontrol bulan dan aksi menempati baris terpisah. Nama hari dan nominal dipersingkat. Formulir dua kolom menjadi satu pada 400px ke bawah.

## Elevation & Depth

Garis tipis memisahkan panel dari halaman. Hanya dialog yang memakai bayangan luar (0 18px 56px #0004) di atas latar redup. Efek masuk dialog berlangsung 180ms jika pengguna mengizinkan animasi.

## Shapes

Radius bertambah dari kontrol ke tanggal, ringkasan, lalu dialog. Kotak tanggal tetap terpisah agar batas sasaran klik terlihat. Arsiran diagonal membedakan tanggal di luar bulan.

## Components

- **Kalender.** Sorotan jingga membingkai hari ini. Intensitas latar mengikuti besarnya persentase. Saat penunjuk berada di atas tanggal, garis dalam memperjelas sasaran.
- **Ringkasan.** Label mendahului nilai dan rincian. Tanda pisah mewakili nilai yang belum dapat dihitung.
- **Tombol.** Simpan dan Tambah posisi memakai isian jingga yang lebih terang saat disorot. Tombol aktif meredup saat ditekan. Tombol nonaktif memiliki opasitas 55%.
- **Masukan.** Label selalu di atas kontrol. Bidang bernilai angka mengikuti lebar kolom. Pesan galat muncul di dekat tombol simpan.
- **Navigasi.** Kontrol bulan tersedia di samping nama bulan. Pilihan kalender atau daftar menandai mode aktif dengan latar dan atribut aria-pressed.

## Do's and Don'ts

### Do:
- **Do** pertahankan tujuh kolom pada layar kecil.
- **Do** gunakan garis fokus 3px dengan jarak 2px.

### Don't:
- **Don’t** isi tanggal kosong dengan nilai contoh.
- **Don’t** gunakan jingga sebagai tanda profit.
