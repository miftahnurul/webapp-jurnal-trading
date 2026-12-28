# Jurnal Trading

Web app jurnal trading pribadi untuk mencatat posisi, memantau performa harian dan bulanan, serta mengevaluasi keputusan trading dalam satu dashboard. Dirancang untuk penggunaan lokal dengan antarmuka berbahasa Indonesia dan penyimpanan permanen di SQLite.

**Python · JavaScript · HTML · CSS · SQLite**

![Dashboard kalender bulanan Jurnal Trading dalam tema gelap](assets/dashboard.png)

*Tampilan awal aplikasi sebelum modal dan posisi diisi.*

## Fitur utama

| Fitur | Fungsi |
| --- | --- |
| Kalender P/L | Ringkasan harian dalam rupiah, persentase, jumlah posisi, dan intensitas warna berdasarkan hasil trading. |
| Ringkasan bulanan | Saldo, net P/L, win rate, jumlah posisi, TP, SL, dan manual close. |
| Manajemen posisi | Pencatatan BUY/SELL, lot, entry, exit, SL, TP, waktu, tiket, dan perubahan status posisi. |
| Evaluasi trading | Catatan alasan entry, kesalahan, evaluasi posisi, dan evaluasi harian. |
| Manajemen saldo | Modal awal, saldo awal otomatis, dan penyesuaian saldo saat akun di-reset. |
| Penyimpanan lokal | SQLite dengan ekspor JSON dan dukungan pencadangan file database. |
| Antarmuka | Kalender dan daftar posisi, tema terang dan gelap, serta layout responsif. |

## Arsitektur

Frontend HTML, CSS, dan JavaScript berkomunikasi dengan API JSON pada server Python lokal. Server menangani validasi, perubahan posisi, dan penyimpanan SQLite. Perhitungan saldo serta statistik berbasis hasil posisi tercatat dilakukan di frontend.

## Menjalankan aplikasi

**Prasyarat:** Python 3.10 atau lebih baru.

```bash
git clone https://github.com/miftahnurul/webapp-jurnal-trading.git
cd webapp-jurnal-trading
python server.py
```

Klik dua kali **Jurnal Trading.cmd** di Windows atau jalankan `python server.py` dengan Python 3.10+. Buka [jurnal lokal](http://127.0.0.1:8765/). Jika peluncur membuka terminal server baru, biarkan terminal tersebut berjalan selama mencatat posisi. Aplikasi hanya mendengarkan koneksi dari komputer ini. Aset web tersedia di folder public. Tidak perlu menjalankan npm untuk memakai jurnal.

## Cara menggunakan

Pilih **Atur modal awal** untuk mengisi akun. Klik tanggal untuk mencatat evaluasi atau menambah posisi. Klik posisi untuk meninjau detail, menutup, mengubah, atau menghapusnya. Isi P/L bersih dalam rupiah bulat saat posisi ditutup, dengan tanda negatif untuk rugi. Nominal berasal dari catatan broker yang Anda masukkan sendiri.

## Perhitungan
- Jurnal mengelompokkan posisi menurut tanggal yang dipilih pada formulir. P/L hanya mencakup posisi tertutup. Jumlah posisi juga mencakup posisi open. Tanggal dengan posisi open selalu kuning.
- Win rate memakai jumlah posisi untung dibagi jumlah posisi tertutup. Penutupan manual mengikuti tanda hasilnya. Impas termasuk posisi tertutup.
- Persentase harian dan bulanan memakai saldo awal periode masing-masing. Saldo awal otomatis mengikuti saldo akhir sebelumnya. Isian manual mengganti saldo mulai tanggal tersebut hingga koreksi berikutnya. Reset tidak masuk P/L.
- Saldo sekarang mengikuti seluruh tanggal yang dicatat, termasuk tanggal mendatang bila diisi. Di pengaturan akun, persentase keseluruhan memakai total P/L dibagi modal awal. Jika saldo dasar belum terisi atau tidak positif, persentase tidak ditampilkan.

## Penyimpanan
Jurnal pribadi tersimpan di `data/jurnal.sqlite3`. Untuk mencadangkan, salin file saat tidak ada perubahan berlangsung. Untuk memulihkan, hentikan server dan ganti file dengan salinan cadangan. Pengaturan akun juga mendukung unduhan JSON untuk dibaca di aplikasi lain. Hanya pilihan tema yang disimpan di browser. Tidak ada login, enkripsi berkas, atau sinkronisasi cloud.

## Pemeriksaan
Jalankan `python test_app.py` dengan Playwright Python dan Microsoft Edge. Pengujian memakai SQLite sementara, lalu membuangnya. Hasil pemeriksaan di Edge pada lebar 320 sampai 1440 piksel:

| Kontrol | Hasil |
| --- | --- |
| Tema | Beralih ke terang dan kembali ke gelap |
| Akun dan Atur modal awal | Menyimpan label dan modal, menampilkan hasil keseluruhan, mengunduh JSON |
| Panah bulan dan Hari ini | Berpindah bulan termasuk lintas tahun dan kembali ke bulan berjalan |
| Kalender dan daftar | Berganti tampilan dan membuka posisi |
| Tanggal dan Simpan | Menyimpan saldo manual dan evaluasi harian, data bertahan setelah server dimulai ulang |
| Tambah posisi | Menolak isian wajib kosong dan menyimpan posisi open |
| Ubah posisi | Mencatat SL, Manual dan TP serta menghitung ulang saldo dan persentase |
| Hapus | Membatalkan atau mengonfirmasi penghapusan |
| Batal, Kembali, Tutup dan Escape | Keluar dari formulir dan meminta konfirmasi jika ada perubahan |
| Konsol browser | Tidak ada galat dalam pengujian terakhir |
