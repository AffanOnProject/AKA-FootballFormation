# Kemiripan Formasi Tim Sepak Bola dengan LCS: Iteratif vs Rekursif

Tugas Besar **Analisis Kompleksitas Algoritma**, Semester Ganjil 2026/2027.

Aplikasi web sederhana untuk mengukur kemiripan urutan posisi pemain antar dua tim sepak bola memakai algoritma **Longest Common Subsequence (LCS)**, lalu membandingkan **running time** versi iteratif dan rekursif pada berbagai ukuran input dan tiga skenario data (normal, terbaik, terburuk).

<!-- Ganti dengan screenshot aplikasi kalian, simpan di folder docs/ -->
<!-- ![Tampilan aplikasi](docs/screenshot.png) -->

## Anggota Kelompok

| Nama | NIM |
|------|-----|
| (isi nama anggota 1) | (isi NIM) |
| (isi nama anggota 2) | (isi NIM) |
| (isi nama anggota 3) | (isi NIM) |

## Studi Kasus

**Domain:** Olahraga (sepak bola).

**Masalah:** seberapa mirip susunan posisi pemain dua tim? Setiap tim direpresentasikan sebagai urutan kode posisi, misalnya `GK, LB, CB, CB, RB, CM, CDM, CM, LW, ST, RW`. Dua urutan itu dibandingkan dengan LCS: semakin panjang subsekuens bersama (urutan posisi yang sama dan tidak harus bersebelahan), semakin mirip pola formasi kedua tim.

**Dataset:** [FIFA/Football Players Stats Dataset (Kaggle)](https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database).
Aplikasi dapat memilih edisi FIFA 17 sampai FIFA 23 langsung dari dropdown (berkas CSV berada di folder `archive/`), memakai data simulasi formasi, atau menerima CSV yang diunggah sendiri.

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

Kode masing-masing ada di `script.js`, pada bagian yang terpisah: **BAGIAN 5** (`lcsIter`, iteratif) dan **BAGIAN 6** (`lcsRec`, rekursif). Cari kata "BAGIAN 5" atau "BAGIAN 6" di file tersebut.

| Aspek | Iteratif (`lcsIter`, bagian 5) | Rekursif (`lcsRec`, bagian 6) |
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

Kedua algoritma memakai rumus yang setara dan menghasilkan panjang LCS yang sama, dengan kompleksitas waktu O(n·m). Perbedaan running time datang dari konstanta, yaitu overhead pemanggilan fungsi dan pola akses memori, bukan dari kelas kompleksitas yang berbeda.

## Fitur Aplikasi

1. **Antarmuka utama**: panel pengaturan, papan taktik, tabel, dan grafik.
2. **Pilihan algoritma**: Iteratif, Rekursif, atau Keduanya.
3. **Input size**: kolom `n` untuk satu ukuran (1 sampai 2000) dan kolom seri ukuran untuk benchmark (default `1,10,20,50,100,200,400,600,800,1000,1500`).
4. **Tabel perbandingan running time** iteratif vs rekursif.
5. **Grafik running time** beserta estimasi eksponen kompleksitas.

Tambahan:
- **Dataset bawaan**: pilih edisi FIFA 17 sampai 23 langsung dari dropdown, tanpa upload.
- **Skenario data**: normal, kasus terbaik rekursif, dan kasus terburuk rekursif.
- Unggah CSV sendiri (opsional), pilihan formasi simulasi, dan pengacakan data.

## Struktur Berkas

```
.
├── index.html   # struktur halaman
├── style.css    # tampilan
├── script.js    # semua logika, dibagi 12 bagian bertanda (lihat peta di bagian atas file)
├── archive/     # dataset Kaggle: FIFA17_official_data.csv sampai FIFA23_official_data.csv
└── README.md
```

Peta bagian `script.js`:

| Bagian | Isi |
|---|---|
| 1 | Konstanta dan data dasar |
| 2 | Data simulasi formasi |
| 3 | Pembaca dataset CSV |
| 4 | Pilihan sumber tim dan skenario data |
| **5** | **Algoritma iteratif** (`lcsIter`, `traceIter`) |
| **6** | **Algoritma rekursif** (`lcsRec`, `traceRec`) |
| 7 | Penelusuran balik dan pengukuran running time |
| 8 | Tabel running time |
| 9 | Papan taktik |
| 10 | Grafik dan analisis |
| 11 | Alur jalannya aplikasi (satu ukuran dan benchmark) |
| 12 | Pemuatan dataset, penghubung tombol, dan awal aplikasi |

## Cara Menjalankan

Tidak perlu instalasi, tetapi dataset bawaan dibaca dengan `fetch`, sehingga halaman harus dibuka lewat **server** (bukan dengan klik ganda pada `index.html`).

**Opsi 1, GitHub Pages:** buka *Settings → Pages*, pilih *Deploy from a branch*, pilih branch `main` dengan folder `/ (root)`, lalu simpan. Pastikan folder `archive/` ikut ter-upload.

**Opsi 2, server lokal:** di folder proyek jalankan `python -m http.server 8000`, lalu buka `http://localhost:8000`.

Jika `index.html` dibuka langsung dari folder (`file://`), browser memblokir pembacaan CSV bawaan. Aplikasi menampilkan pesan dan tetap berjalan dengan data simulasi. Kamu juga tetap bisa memakai tombol **unggah CSV**.

Koneksi internet hanya dipakai untuk memuat font Google Fonts. Tanpa internet, aplikasi tetap berjalan dengan font bawaan.

**Catatan ukuran berkas:** GitHub menolak berkas di atas 100 MB per file. Periksa ukuran CSV di folder `archive/` sebelum upload.

## Cara Memakai

1. Pilih **Algoritma**.
2. Pilih **edisi FIFA** (dataset), atau pilih data simulasi, atau unggah CSV sendiri.
3. Pilih **Skenario data**, lalu **Sumber Tim A** dan **Sumber Tim B**.
4. Isi **Ukuran input n**, lalu tekan **Jalankan satu ukuran**. Atau isi **Seri ukuran untuk benchmark** (angka dipisah koma) dan tekan **Jalankan benchmark seri**.
5. Baca hasil di papan taktik, tabel, dan grafik.

## Skenario Data

| Skenario | Isi data | Tujuan |
|---|---|---|
| **Normal** | Urutan Tim A dan B sesuai sumber yang dipilih | Kondisi umum |
| **Kasus terbaik rekursif** | Tim B adalah salinan Tim A | Setiap posisi cocok, sehingga rekursif hanya menelusuri satu diagonal (n sub-masalah). Tabel memo tetap dialokasikan sebesar n·m |
| **Kasus terburuk rekursif** | Tim A semua `GK`, Tim B semua `ST` | Tidak ada posisi yang cocok, sehingga rekursif menghitung seluruh n·m sub-masalah |

Algoritma iteratif selalu mengisi seluruh n·m sel pada ketiga skenario, jadi waktunya hampir tidak berubah. Pada skenario terbaik dan terburuk, sumber Tim A atau B dikunci karena datanya dibuat oleh aplikasi.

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
- **Garis hijau**: iteratif. **Garis oranye**: rekursif. Arahkan kursor ke titik untuk melihat nilai tepatnya.
- **Garis putus-putus abu-abu**: kurva acuan `c·n²`, dengan konstanta `c` dicocokkan ke titik terakhir algoritma iteratif. Jika kurva algoritma mengikuti garis ini, pertumbuhannya sesuai O(n²).

### Teks analisis di bawah grafik

- **Skenario** yang sedang dipakai.
- **Eksponen empiris**: kemiringan garis pada skala log-log (regresi untuk `n ≥ 50`). Karena `n = m`, nilai teoritisnya **2**. Hasil yang mendekati 2 mendukung klaim O(n·m).
- **Rata-rata rekursif / iteratif**: selisih konstanta antara kedua algoritma. Selisih ini berasal dari overhead pemanggilan fungsi, bukan dari kelas kompleksitas yang berbeda.

### Tips agar pengukuran akurat

- Setiap ukuran diukur berulang kali (200 kali untuk `n ≤ 50`, lalu 30, 8, dan 3 kali untuk `n` yang lebih besar) setelah satu kali pemanasan, kemudian dirata-rata dengan `performance.now()`.
- Waktu untuk `n` kecil (di bawah sekitar 0,01 ms) mudah terganggu noise. Fokuskan analisis pada `n` yang lebih besar.
- Hasil berbeda antar perangkat dan browser. Ambil semua angka dan grafik untuk laporan dari perangkat yang sama, dan tutup tab lain saat mengukur.

## Memakai Dataset Kaggle

**Dataset bawaan:** letakkan berkas CSV dari Kaggle di folder `archive/` dengan nama sesuai dropdown (`FIFA17_official_data.csv` sampai `FIFA23_official_data.csv`). Pilih edisi di dropdown **Dataset Kaggle**. Berkas hanya diambil saat edisinya dipilih, dan diproses di browser.

**Unggah sendiri:** pilih berkas lewat **Atau unggah CSV sendiri**. Dropdown akan menampilkan "Berkas unggahan sendiri". Untuk kembali ke data simulasi, pilih **Data simulasi formasi** di dropdown.

Cara aplikasi membaca CSV:
1. Mendeteksi kolom posisi (misalnya `Best Position`, `Position`, atau `player_positions`), kolom klub, kolom negara, dan kolom `Overall`.
2. Membersihkan tag HTML pada kolom posisi bila ada, dan menyamakan kode seperti `LS`, `RS`, `LCB`, atau `RDM` ke posisi standar (`ST`, `CB`, `CDM`). Baris dengan posisi `SUB` atau `RES` dilewati.
3. Mengelompokkan pemain per **klub** atau **negara** (hanya kelompok dengan minimal 11 pemain). Dua kelompok terbesar otomatis dipilih sebagai Tim A dan Tim B.
4. Urutan posisi diambil dari urutan baris pemain pada file. Jika `n` lebih besar dari jumlah pemain pada kelompok, urutan diulang sampai panjang `n` dan aplikasi menampilkan catatannya. Pilihan **Semua pemain** memberi urutan yang jauh lebih panjang, cocok untuk benchmark dengan `n` besar.

## Data Simulasi

Jika memakai data simulasi, urutan tiap tim dibentuk dari lineup 11 pemain sesuai formasi (4-3-3, 4-4-2, 3-5-2, 4-2-3-1, atau 3-4-3) yang diulang sepanjang `n`. Sebanyak 20% posisi diganti acak untuk meniru rotasi pemain. Seed bersifat tetap sehingga hasil bisa direproduksi, dan tombol **Acak ulang data** mengubah seed.

## Teknologi

- HTML, CSS, dan JavaScript murni (tanpa framework dan tanpa library eksternal).
- Grafik dan papan taktik digambar dengan SVG yang dibuat langsung oleh JavaScript.
- Kode dipisah menjadi tiga berkas: `index.html` (struktur halaman), `style.css` (tampilan), dan `script.js` (logika). Di dalam `script.js`, kode dibagi 12 bagian bertanda, dengan algoritma iteratif (BAGIAN 5) dan rekursif (BAGIAN 6) yang dipisahkan jelas.

## Keterbatasan

- Ukuran input dibatasi sampai 2000 karena kedalaman rekursi `n+m` dapat membuat stack browser penuh.
- Algoritma rekursif memakai memoization, tidak rekursif murni.
- Running time dipengaruhi kondisi perangkat dan beban browser saat pengukuran.
- Dataset bawaan hanya bisa dimuat bila halaman dibuka lewat server.

## Referensi

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. *Introduction to Algorithms*. Bab Dynamic Programming, bagian Longest Common Subsequence.
- Kaggle. *FIFA/Football Players Stats Dataset*. https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database
