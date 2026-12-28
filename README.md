# Kemiripan Formasi Tim Sepak Bola dengan LCS: Iteratif vs Rekursif

Tugas Besar **Analisis Kompleksitas Algoritma**, Semester Ganjil 2026/2027.

Aplikasi web sederhana untuk mengukur kemiripan urutan posisi pemain antar dua tim sepak bola memakai algoritma **Longest Common Subsequence (LCS)**, lalu membandingkan **running time** versi iteratif dan rekursif pada berbagai ukuran input.

![Tampilan aplikasi_1](docs/screenshot.png)

![Tampilan aplikasi_2](docs/screenshot2.png)

## Anggota Kelompok Messi Pensiun

| Nama | NIM |
|------|-----|
| Arfandika Syahputra     | 103012500267 |
| Aura Putri Davina Hippy | 103012500345 |
| Muhammad Affan Ramadhan | 103012500011 |

## Studi Kasus

**Domain:** Olahraga (sepak bola).

**Masalah:** seberapa mirip susunan posisi pemain dua tim? Setiap tim direpresentasikan sebagai urutan kode posisi, misalnya `GK, LB, CB, CB, RB, CM, CDM, CM, LW, ST, RW`. Dua urutan itu dibandingkan dengan LCS: semakin panjang subsekuens bersama (urutan posisi yang sama dan tidak harus bersebelahan), semakin mirip pola formasi kedua tim.

**Dataset:** [FIFA/Football Players Stats Dataset (Kaggle)](https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database).
Secara bawaan aplikasi memakai **data simulasi** yang dibentuk dari kode posisi FIFA dan lima formasi umum. File CSV dari Kaggle bisa diunggah langsung di aplikasi (lihat bagian [Memakai dataset Kaggle](#memakai-dataset-kaggle)).

## Algoritma

Untuk dua urutan `A` (panjang `n`) dan `B` (panjang `m`), panjang LCS memenuhi:

```
LCS(i, j) = 0                                    jika i = 0 atau j = 0
LCS(i, j) = LCS(i-1, j-1) + 1                    jika A[i] = B[j]
LCS(i, j) = max(LCS(i-1, j), LCS(i, j-1))        jika A[i] ≠ B[j]
```

| | Iteratif | Rekursif |
|---|---|---|
| Pendekatan | Dynamic programming bottom-up, mengisi tabel `(n+1) × (m+1)` dengan dua perulangan bersarang | Top-down dengan **memoization**, memanggil dirinya sendiri dan menyimpan hasil sub-masalah |
| Kompleksitas waktu | O(n·m) | O(n·m) |
| Kompleksitas ruang | O(n·m) | O(n·m) tabel memo + kedalaman rekursi hingga n+m |
| Catatan | Stabil untuk input besar | Ada overhead pemanggilan fungsi, dan bisa kehabisan stack jika terlalu dalam |

Pada aplikasi ini `n = m`, sehingga kompleksitas keduanya menjadi **O(n²)**.

Rekursif murni tanpa memoization akan menjadi eksponensial (sekitar O(2^(n+m))) sehingga tidak praktis untuk ukuran input yang diuji. Karena itu versi rekursif yang dibandingkan memakai memoization.

### Perbedaan kode iteratif dan rekursif

Kode masing-masing ada di `script.js`, pada bagian yang terpisah: **BAGIAN 3A** (`lcsIter`, iteratif) dan **BAGIAN 3B** (`lcsRec`, rekursif). Cari kata "BAGIAN 3A" atau "BAGIAN 3B" di file tersebut.

| Aspek | Iteratif (`lcsIter`, bagian 3A) | Rekursif (`lcsRec`, bagian 3B) |
|---|---|---|
| Arah penyelesaian | Bottom-up: dari urutan kosong ke urutan penuh | Top-down: dari urutan penuh turun ke urutan kosong |
| Arti sel tabel | `T[i][j]` = LCS dari **prefiks** `a[0..i)` dan `b[0..j)` | `f(i, j)` = LCS dari **sufiks** `a[i..]` dan `b[j..]` |
| Struktur kontrol | Dua perulangan `for` bersarang | Fungsi yang memanggil dirinya sendiri |
| Kasus dasar | Baris 0 dan kolom 0 bernilai 0 dari isi awal array | `if (i === n \|\| j === m) return 0` |
| Rumus saat cocok | `T[i-1][j-1] + 1` | `1 + f(i+1, j+1)` |
| Rumus saat tidak cocok | `max(T[i-1][j], T[i][j-1])` | `max(f(i+1, j), f(i, j+1))` |
| Penyimpanan | Tabel `Uint16Array` yang diisi semua selnya | Tabel memo `Int16Array`, awalnya `-1` (belum dihitung) |
| Sub-masalah yang dihitung | Semua `(n+1)(m+1)` sel, urut | Hanya yang dibutuhkan dari `f(0,0)`, tidak urut |
| Memori tambahan | Tidak ada | Tumpukan panggilan sedalam hingga `n+m` |
| Risiko | Hampir tidak ada | Stack overflow pada `n` besar |
| Overhead | Hanya akses array | Ditambah biaya pemanggilan fungsi |
| Penelusuran balik anggota LCS | Dari pojok `(n, m)` mundur ke `(0, 0)` | Dari `(0, 0)` maju ke `(n, m)` |

Kedua algoritma memakai rumus yang setara dan menghasilkan panjang LCS yang sama, dengan kompleksitas waktu O(n·m). Perbedaan running time datang dari konstanta, yaitu overhead pemanggilan fungsi dan pola akses memori, bukan dari kelas kompleksitas.


## Fitur Aplikasi

1. **Antarmuka utama**: panel pengaturan, papan taktik, tabel, dan grafik.
2. **Pilihan algoritma**: Iteratif, Rekursif, atau Keduanya.
3. **Input size**: kolom `n` untuk satu ukuran (1 sampai 2000) dan kolom seri ukuran untuk benchmark (default `1,10,20,50,100,200,400,600,800,1000,1500`).
4. **Tabel perbandingan running time** iteratif vs rekursif.
5. **Grafik running time** beserta estimasi eksponen kompleksitas.

Tambahan: unggah dataset CSV dari Kaggle, pilihan formasi simulasi, dan pengacakan data.

## Struktur Berkas

```
.
├── index.html   # struktur halaman
├── style.css    # tampilan
├── script.js    # algoritma LCS, pengukuran waktu, tabel, grafik, pembaca CSV
└── README.md
```

## Cara Menjalankan

Tidak perlu instalasi.

1. Unduh atau clone repository ini. Pastikan `index.html`, `style.css`, dan `script.js` berada dalam satu folder.
2. Buka file `index.html` di browser (Chrome, Edge, Firefox, atau Safari).

Koneksi internet hanya dipakai untuk memuat font Google Fonts. Tanpa internet, aplikasi tetap berjalan dengan font bawaan.

**Opsional, lewat GitHub Pages:** buka *Settings → Pages*, pilih *Deploy from a branch*, pilih branch `main` dengan folder `/ (root)`, lalu simpan.

## Cara Memakai

1. (Opsional) Unggah CSV dataset Kaggle.
2. Pilih **Algoritma**.
3. Pilih **Sumber Tim A** dan **Sumber Tim B**.
4. Isi **Ukuran input n**, lalu tekan **Jalankan satu ukuran**. Atau isi **Seri ukuran untuk benchmark** (angka dipisah koma) dan tekan **Jalankan benchmark seri**.
5. Baca hasil di papan taktik, tabel, dan grafik.

## Cara Membaca Data di Aplikasi

### Papan taktik

Menampilkan urutan posisi Tim A (baris atas) dan Tim B (baris bawah). Hanya 24 posisi pertama yang digambar, tetapi perhitungan memakai seluruh `n`.

- **Warna lingkaran** menunjukkan kelompok posisi: kuning = kiper, biru = bek, hijau = gelandang, merah = penyerang.
- **Garis putih** menghubungkan posisi yang cocok dalam LCS. Lingkaran bergaris putih tebal adalah anggota LCS.
- **Lingkaran redup** tidak termasuk LCS.
- Garis tidak pernah saling bersilangan karena LCS menjaga urutan relatif kedua urutan.

Ringkasan di atas papan:

| Angka | Arti |
|---|---|
| Panjang LCS | Jumlah posisi dalam subsekuens bersama terpanjang |
| Kemiripan | `Panjang LCS / n`, dalam persen. 100% berarti kedua urutan identik |
| ms | Waktu rata-rata satu kali perhitungan pada ukuran `n` tersebut |

### Tabel running time

| Kolom | Arti |
|---|---|
| **n** | Ukuran input (panjang urutan tiap tim) |
| **Iteratif (ms)** | Rata-rata waktu algoritma iteratif dalam milidetik |
| **Rekursif (ms)** | Rata-rata waktu algoritma rekursif dalam milidetik |
| **Rekursif / Iteratif** | Perbandingan waktu. Angka 2,00x berarti rekursif dua kali lebih lama |
| **Panjang LCS** | Hasil LCS. Kedua algoritma harus menghasilkan angka yang sama |
| **Kemiripan** | `Panjang LCS / n` |

Tanda `-` berarti algoritma itu tidak dipilih. Tulisan `stack penuh` berarti rekursi terlalu dalam untuk browser.

### Grafik running time

- **Sumbu X**: ukuran input `n`. **Sumbu Y**: waktu dalam milidetik.
- **Garis biru/hijau**: iteratif. **Garis oranye**: rekursif. Arahkan kursor ke titik untuk melihat nilai tepatnya.
- **Garis putus-putus abu-abu**: kurva acuan `c·n²`, dengan konstanta `c` dicocokkan ke titik terakhir algoritma iteratif. Jika kurva algoritma mengikuti garis ini, pertumbuhannya sesuai O(n²).

### Teks analisis di bawah grafik

- **Eksponen empiris**: kemiringan garis pada skala log-log (regresi untuk `n ≥ 50`). Karena `n = m`, nilai teoritisnya **2**. Hasil yang mendekati 2 mendukung klaim O(n·m).
- **Rata-rata rekursif / iteratif**: selisih konstanta antara kedua algoritma. Selisih ini berasal dari overhead pemanggilan fungsi, bukan dari kelas kompleksitas yang berbeda.

### Tips agar pengukuran akurat

- Setiap ukuran diukur berulang kali (200 kali untuk `n ≤ 50`, lalu 30, 8, dan 3 kali untuk `n` yang lebih besar) setelah satu kali pemanasan, kemudian dirata-rata dengan `performance.now()`.
- Waktu untuk `n` kecil (di bawah sekitar 0,01 ms) mudah terganggu noise. Fokuskan analisis pada `n` yang lebih besar.
- Hasil berbeda antar perangkat dan browser. Ambil semua angka dan grafik untuk laporan dari perangkat yang sama, dan tutup tab lain saat mengukur.

## Memakai Dataset Kaggle

1. Unduh dataset dari tautan Kaggle di atas, lalu pilih **satu** file CSV (satu versi/tahun).
2. Klik **Dataset Kaggle (file CSV, opsional)** dan pilih file tersebut. File dibaca di browser dan tidak dikirim ke server mana pun.
3. Aplikasi mendeteksi kolom posisi (misalnya `Best Position`, `Position`, atau `player_positions`), kolom klub, kolom negara, dan kolom `Overall`.
4. Pemain dikelompokkan per **klub** atau **negara** (hanya kelompok dengan minimal 11 pemain). Pilih kelompok untuk Tim A dan Tim B, atau pilih **Semua pemain**.
5. Urutan posisi diambil dari urutan baris pemain pada file. Jika `n` lebih besar dari jumlah pemain pada kelompok, urutan diulang sampai panjang `n` dan aplikasi menampilkan catatannya.
6. Tombol **Lepas dataset** mengembalikan aplikasi ke data simulasi.

Kode posisi seperti `LS`, `RS`, `LCB`, atau `RDM` disamakan ke posisi standar (`ST`, `CB`, `CDM`). Baris dengan posisi `SUB` atau `RES` dilewati.

## Data Simulasi

Jika tidak ada dataset yang diunggah, urutan tiap tim dibentuk dari lineup 11 pemain sesuai formasi (4-3-3, 4-4-2, 3-5-2, 4-2-3-1, atau 3-4-3) yang diulang sepanjang `n`. Sebanyak 20% posisi diganti acak untuk meniru rotasi pemain. Seed bersifat tetap sehingga hasil bisa direproduksi, dan tombol **Acak ulang data** mengubah seed.

## Teknologi

- HTML, CSS, dan JavaScript murni (tanpa framework dan tanpa library eksternal).
- Grafik digambar dengan SVG yang dibuat langsung oleh JavaScript.
- Kode dipisah menjadi tiga berkas: `index.html` (struktur halaman), `style.css` (tampilan), dan `script.js` (logika algoritma, pengukuran, tabel, dan grafik).

## Keterbatasan

- Ukuran input dibatasi sampai 2000 karena kedalaman rekursi `n+m` dapat membuat stack browser penuh.
- Algoritma rekursif memakai memoization, tidak rekursif murni.
- Running time dipengaruhi kondisi perangkat dan beban browser saat pengukuran.

## Referensi

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. *Introduction to Algorithms*. Bab Dynamic Programming, bagian Longest Common Subsequence.
- Kaggle. *FIFA/Football Players Stats Dataset*. https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database
