/* script.js
   Semua logika aplikasi ada di berkas ini, disusun dari atas ke bawah.
   Peta bagian (nomor baris):

   1.  Konstanta dan data dasar ............................ baris   21 sampai   49
   2.  Data simulasi formasi ............................... baris   52 sampai   77
   3.  Pembaca dataset CSV ................................. baris   80 sampai  177
   4.  Pilihan sumber tim dan skenario data ................ baris  180 sampai  279
   5.  ALGORITMA ITERATIF  (lcsIter, traceIter) ............ baris  282 sampai  329
   6.  ALGORITMA REKURSIF  (lcsRec, traceRec) .............. baris  332 sampai  383
   7.  Penelusuran balik dan pengukuran running time ....... baris  386 sampai  423
   8.  Tabel running time .................................. baris  426 sampai  439
   9.  Papan taktik ........................................ baris  442 sampai  501
   10. Grafik dan analisis ................................. baris  504 sampai  581
   11. Alur jalannya aplikasi (satu ukuran dan benchmark) .. baris  584 sampai  627
   12. Pemuatan dataset, penghubung tombol, dan awal aplikasi baris  630 sampai  718

   Tips: cari kata "BAGIAN 5" atau "BAGIAN 6" untuk langsung ke kode algoritmanya. */


/* ====================================================================
   BAGIAN 1. KONSTANTA DAN DATA DASAR
   POS   : daftar kode posisi pemain yang dikenali aplikasi.
   GRP   : kelompok tiap posisi (kiper, bek, gelandang, penyerang), dipakai untuk warna.
   FORM  : lima formasi untuk data simulasi, tiap formasi berisi 11 posisi.
   Di bawahnya ada tiga variabel keadaan (state) yang dipakai seluruh berkas.
   ==================================================================== */
const POS = ['GK', 'CB', 'LB', 'RB', 'LWB', 'RWB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST', 'CF'];

const GRP = {
  GK: 'gk',
  CB: 'df', LB: 'df', RB: 'df', LWB: 'df', RWB: 'df',
  CDM: 'md', CM: 'md', CAM: 'md', LM: 'md', RM: 'md',
  LW: 'at', RW: 'at', ST: 'at', CF: 'at'
};

const FORM = {
  '4-3-3':   'GK LB CB CB RB CM CDM CM LW ST RW',
  '4-4-2':   'GK LB CB CB RB LM CM CM RM ST ST',
  '3-5-2':   'GK CB CB CB LWB CM CDM CM RWB ST ST',
  '4-2-3-1': 'GK LB CB CB RB CDM CDM LW CAM RW ST',
  '3-4-3':   'GK CB CB CB LM CM CM RM LW ST RW'
};

const $ = id => document.getElementById(id);   // singkatan untuk mengambil elemen HTML

let seed = 7;     // seed pengacak data simulasi (tombol "Acak ulang data" mengubahnya)
let rows = [];    // hasil pengukuran yang sedang tampil di tabel dan grafik
let DS = null;    // dataset aktif. null berarti memakai data simulasi formasi


/* ====================================================================
   BAGIAN 2. DATA SIMULASI FORMASI  (rng, gen)
   Dipakai saat tidak ada dataset. Urutan posisi satu tim dibentuk dari lineup
   11 pemain yang diulang sepanjang n, dengan 20% posisi diganti acak
   untuk meniru rotasi pemain. Seed tetap sehingga hasilnya bisa diulang.
   ==================================================================== */
// Pembangkit angka acak dengan seed (algoritma mulberry32): seed sama, urutan angka sama.
function rng(s) {
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Membuat urutan posisi sepanjang n untuk satu formasi.
function gen(form, sd, n) {
  const F = FORM[form].split(' ').map(p => POS.indexOf(p));   // formasi jadi angka indeks
  const r = rng(sd), o = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const base = F[k % 11];                                    // posisi sesuai formasi
    o[k] = r() < 0.2 ? Math.floor(r() * POS.length) : base;    // 20% diganti posisi acak
  }
  return o;
}


/* ====================================================================
   BAGIAN 3. PEMBACA DATASET CSV  (ALIAS, posIdx, parseCSV, findCol, loadDataset)
   Alur: teks CSV -> baris dan kolom (parseCSV) -> cari kolom posisi, klub, negara,
   Overall (findCol) -> ubah kode posisi jadi angka (posIdx) -> simpan ke DS.
   Dipakai oleh dataset bawaan (folder archive) maupun berkas yang diunggah.
   ==================================================================== */
// Kode posisi lain dalam dataset FIFA disamakan ke posisi standar aplikasi.
const ALIAS = {
  LS: 'ST', RS: 'ST', LF: 'CF', RF: 'CF', SS: 'CF',
  LCB: 'CB', RCB: 'CB', SW: 'CB', LDM: 'CDM', RDM: 'CDM',
  LCM: 'CM', RCM: 'CM', LAM: 'CAM', RAM: 'CAM',
  DF: 'CB', DEF: 'CB', DEFENDER: 'CB', MF: 'CM', MID: 'CM', MIDFIELDER: 'CM',
  FW: 'ST', FWD: 'ST', FORWARD: 'ST', ATTACKER: 'ST', STRIKER: 'ST',
  GOALKEEPER: 'GK', KEEPER: 'GK', G: 'GK'
};

// Mengubah teks posisi menjadi indeks di POS. Hasil -1 berarti tidak dikenali (misalnya SUB, RES).
const posIdx = t => { t = t.trim().toUpperCase(); return t ? POS.indexOf(ALIAS[t] || t) : -1; };

// Membaca teks CSV menjadi larik baris, tiap baris larik kolom. Mengerti tanda kutip dan
// pemisah koma atau titik koma.
function parseCSV(txt) {
  const nl = txt.indexOf('\n');
  const firstLine = txt.slice(0, nl > 0 ? nl : txt.length);
  const delim = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const out = [];
  let row = [], field = '', inQuote = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (inQuote) {
      if (c === '"') {
        if (txt[i + 1] === '"') { field += '"'; i++; }   // dua kutip = satu tanda kutip
        else inQuote = false;
      } else field += c;
    } else if (c === '"') inQuote = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); out.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); out.push(row); }
  return out;
}

// Mencari nomor kolom: coba nama persis dulu (exact), lalu nama yang mengandung kata (part).
const findCol = (h, exact, part) => {
  for (const e of exact) { const i = h.indexOf(e); if (i >= 0) return i; }
  for (let i = 0; i < h.length; i++) if (part.some(p => h[i].includes(p))) return i;
  return -1;
};

// Memproses teks CSV menjadi dataset aktif (DS) lalu memperbarui pilihan kelompok dan sumber tim.
function loadDataset(txt, name) {
  const R = parseCSV(txt.replace(/^\uFEFF/, ''));                 // buang BOM di awal file bila ada
  if (R.length < 2) throw new Error('File kosong atau bukan CSV.');
  const h = R[0].map(x => x.trim().toLowerCase());                // header huruf kecil

  const cp = findCol(h, ['best position', 'bestposition', 'position', 'positions', 'player_positions',
                         'preferred positions', 'preferred_positions', 'pos'], ['position']);
  if (cp < 0) throw new Error('kolom posisi tidak ditemukan. Header terbaca: ' + R[0].slice(0, 12).join(', '));
  const cc = findCol(h, ['club', 'club_name', 'club name', 'team', 'current club'], ['club']);
  const cn = findCol(h, ['nationality', 'nation', 'country', 'nationality_name'], ['national']);
  const co = findCol(h, ['overall', 'ovr', 'overall_rating', 'overall rating'], ['overall']);

  const players = [];
  for (let r = 1; r < R.length; r++) {
    const x = R[r];
    if (x.length <= cp) continue;
    // Sebagian file FIFA menyimpan posisi sebagai HTML (<span>GK</span>), jadi tag dibuang dulu.
    const cell = (x[cp] || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ');
    let p = -1;
    for (const t of cell.split(/[,|\/;\s]+/)) { p = posIdx(t); if (p >= 0) break; }
    if (p < 0) continue;                                           // posisi tidak dikenali: lewati
    players.push({
      p,
      club: cc >= 0 ? (x[cc] || '').trim() : '',
      nat:  cn >= 0 ? (x[cn] || '').trim() : '',
      ov:   co >= 0 ? parseFloat(x[co]) || 0 : 0
    });
  }
  if (!players.length) throw new Error('tidak ada baris dengan posisi yang dikenali di kolom "' + R[0][cp] + '".');

  // "Urut Overall": pemain terkuat lebih dulu. Tanpa kolom Overall, urutan file dibalik.
  const sorted = co >= 0 ? players.slice().sort((a, b) => b.ov - a.ov) : players.slice().reverse();
  DS = {
    name, players, col: R[0][cp], hasOv: co >= 0,
    all: Uint8Array.from(players, p => p.p),
    sorted: Uint8Array.from(sorted, p => p.p),
    groups: new Map()
  };

  const g = $('grp');                                              // pilihan "Kelompokkan per"
  g.innerHTML = '';
  if (cc >= 0) g.add(new Option('Klub', 'club'));
  if (cn >= 0) g.add(new Option('Negara', 'nat'));
  $('grpwrap').hidden = g.options.length < 2;
  buildGroups(); buildOptions(); pickDefaults();
  $('n').value = 30;
}


/* ====================================================================
   BAGIAN 4. PILIHAN SUMBER TIM DAN SKENARIO DATA
   buildGroups  : mengelompokkan pemain per klub atau negara (minimal 11 pemain).
   buildOptions : mengisi dropdown Sumber Tim A dan B (formasi simulasi + dataset).
   seqFor       : membuat urutan sepanjang n dari sumber yang dipilih.
   seqPair      : menghasilkan pasangan urutan A dan B sesuai SKENARIO DATA:
                  normal = sesuai sumber, terbaik = B salinan A,
                  terburuk = tidak ada satu pun posisi yang cocok.
   ==================================================================== */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');   // aman untuk SVG

// Nama singkat sumber tim untuk label di papan taktik.
const lbl = s => (s.startsWith('f:') ? s.slice(2)
                : s === 'all' ? 'Semua pemain'
                : s === 'allsort' ? 'Semua pemain (urut)'
                : s.slice(2)).slice(0, 36);

function buildGroups() {
  const key = $('grp').value, m = new Map();
  for (const p of DS.players) {
    const k = key === 'nat' ? p.nat : p.club;
    if (!k) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(p.p);
  }
  DS.groups = new Map(
    [...m].filter(([k, v]) => v.length >= 11)
          .sort((x, y) => x[0].localeCompare(y[0]))
          .map(([k, v]) => [k, Uint8Array.from(v)])
  );
}

function buildOptions() {
  for (const id of ['fa', 'fb']) {
    const el = $(id), prev = el.value;
    el.innerHTML = '';
    const g1 = document.createElement('optgroup');
    g1.label = 'Simulasi formasi';
    for (const f in FORM) g1.appendChild(new Option(f, 'f:' + f));
    el.appendChild(g1);
    if (DS) {
      const g2 = document.createElement('optgroup');
      g2.label = 'Dataset Kaggle';
      g2.appendChild(new Option('Semua pemain (urutan file)', 'all'));
      g2.appendChild(new Option(DS.hasOv ? 'Semua pemain (urut Overall)' : 'Semua pemain (urutan terbalik)', 'allsort'));
      for (const [k, v] of DS.groups) g2.appendChild(new Option(`${k} (${v.length})`, 'g:' + k));
      el.appendChild(g2);
    }
    // pertahankan pilihan lama bila masih ada, jika tidak pakai formasi bawaan
    el.value = [...el.options].some(o => o.value === prev) ? prev : (id === 'fa' ? 'f:4-3-3' : 'f:3-5-2');
  }
}

// Setelah dataset dimuat: Tim A dan B otomatis diisi dua kelompok terbesar.
function pickDefaults() {
  const top = [...DS.groups].sort((a, b) => b[1].length - a[1].length).slice(0, 2).map(e => 'g:' + e[0]);
  $('fa').value = top[0] || 'all';
  $('fb').value = top[1] || 'allsort';
}

// Urutan sepanjang n dari sumber yang dipilih. Sumber dataset yang lebih pendek dari n diulang.
function seqFor(sel, n, side) {
  if (sel.startsWith('f:')) return gen(sel.slice(2), seed + (side ? 99 : 0), n);
  const arr = sel === 'all' ? DS.all : sel === 'allsort' ? DS.sorted : DS.groups.get(sel.slice(2));
  const off = seed === 7 ? 0 : seed % arr.length;     // "Acak ulang" menggeser titik awal
  const o = new Uint8Array(n);
  for (let k = 0; k < n; k++) o[k] = arr[(k + off) % arr.length];
  return o;
}

const srcLen = sel => sel.startsWith('f:') ? Infinity
  : (sel === 'all' || sel === 'allsort' ? DS.all.length : DS.groups.get(sel.slice(2)).length);

// Catatan bila n lebih besar dari jumlah pemain pada kelompok (urutan diulang).
function tileNote(n) {
  const t = [];
  for (const [id, nm] of [['fa', 'A'], ['fb', 'B']]) {
    const L = srcLen($(id).value);
    if (n > L) t.push(`Tim ${nm} hanya punya ${L} pemain di dataset, jadi urutannya diulang sampai n.`);
  }
  return t.length ? t.join(' ') + ' ' : '';
}

// ----- Skenario data -----
const scn = () => $('scn').value;                       // 'normal', 'best', atau 'worst'
const SCN = {
  normal: 'normal',
  best: 'terbaik rekursif (identik)',
  worst: 'terburuk rekursif (tanpa kecocokan)'
};

// Terbaik : B salinan A, jadi rekursif hanya menelusuri satu diagonal (n sub-masalah).
// Terburuk: A semua GK dan B semua ST, tidak ada yang cocok, jadi rekursif menghitung semua n*m sub-masalah.
function seqPair(n) {
  if (scn() === 'worst') {
    return { a: new Uint8Array(n).fill(POS.indexOf('GK')), b: new Uint8Array(n).fill(POS.indexOf('ST')) };
  }
  const a = seqFor($('fa').value, n, 0);
  return { a, b: scn() === 'best' ? a.slice() : seqFor($('fb').value, n, 1) };
}


/* ====================================================================
   BAGIAN 5. ALGORITMA ITERATIF  (lcsIter, traceIter)
   LCS dengan dynamic programming BOTTOM-UP.

   Ide: isi tabel T dari ukuran kecil ke besar memakai dua perulangan bersarang.
   T[i][j] = panjang LCS dari i huruf pertama urutan a dan j huruf pertama urutan b.

   Rumus:
     T[i][j] = 0                              jika i = 0 atau j = 0
     T[i][j] = T[i-1][j-1] + 1                jika a[i-1] = b[j-1]
     T[i][j] = max(T[i-1][j], T[i][j-1])      jika berbeda

   Kompleksitas: waktu O(n*m), ruang O(n*m). Tidak ada pemanggilan fungsi berulang,
   jadi tidak ada risiko stack overflow.
   ==================================================================== */
function lcsIter(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  // Tabel (n+1) x (m+1) disimpan sebagai array satu dimensi. Isi awal 0,
  // jadi baris 0 dan kolom 0 (kasus dasar) otomatis sudah benar.
  const T = new Uint16Array((n + 1) * w);

  for (let i = 1; i <= n; i++) {                       // perulangan baris
    const ai = a[i - 1], r = i * w, p = r - w;         // r = awal baris i, p = awal baris i-1
    for (let j = 1; j <= m; j++) {                     // perulangan kolom
      if (ai === b[j - 1]) {
        T[r + j] = T[p + j - 1] + 1;                   // cocok: ambil diagonal + 1
      } else {
        const atas = T[p + j], kiri = T[r + j - 1];
        T[r + j] = atas > kiri ? atas : kiri;          // tidak cocok: ambil yang terbesar
      }
    }
  }
  // len = panjang LCS (pojok kanan bawah). get dipakai untuk penelusuran balik.
  return { len: T[n * w + m], get: (i, j) => T[i * w + j] };
}

// Mencari posisi anggota LCS: mulai dari pojok kanan bawah tabel, bergerak MUNDUR.
function traceIter(a, b) {
  const t = lcsIter(a, b), A = [], B = [];
  let i = a.length, j = b.length;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { A.push(i - 1); B.push(j - 1); i--; j--; }
    else if (t.get(i - 1, j) >= t.get(i, j - 1)) i--;
    else j--;
  }
  A.reverse(); B.reverse();
  return { A, B };
}


/* ====================================================================
   BAGIAN 6. ALGORITMA REKURSIF  (lcsRec, traceRec)
   LCS dengan pendekatan TOP-DOWN + MEMOIZATION.

   Ide: fungsi f(i, j) menghitung panjang LCS dari SUFIKS a[i..] dan b[j..].
   Fungsi memanggil dirinya sendiri untuk sub-masalah yang lebih kecil, dan hasilnya
   disimpan di tabel memo supaya tiap sub-masalah hanya dihitung SEKALI.

   Rumus:
     f(i, j) = 0                              jika i = n atau j = m   (kasus dasar)
     f(i, j) = 1 + f(i+1, j+1)                jika a[i] = b[j]
     f(i, j) = max(f(i+1, j), f(i, j+1))      jika berbeda

   Tanpa memo, jumlah pemanggilan tumbuh eksponensial (sekitar 2^(n+m)).
   Dengan memo, hanya ada (n+1)*(m+1) sub-masalah, jadi waktu O(n*m).
   Ruang: tabel memo O(n*m) + tumpukan panggilan sedalam hingga n+m,
   sehingga input yang terlalu besar bisa membuat stack penuh (stack overflow).
   ==================================================================== */
function lcsRec(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  // Tabel memo. Nilai -1 berarti "sub-masalah ini belum pernah dihitung".
  const M = new Int16Array((n + 1) * w).fill(-1);

  function f(i, j) {
    if (i === n || j === m) return 0;           // kasus dasar: salah satu urutan habis
    const k = i * w + j;
    if (M[k] >= 0) return M[k];                 // sudah pernah dihitung: pakai hasil simpanan
    let v;
    if (a[i] === b[j]) {
      v = 1 + f(i + 1, j + 1);                  // cocok: maju diagonal
    } else {
      const x = f(i + 1, j), y = f(i, j + 1);   // tidak cocok: coba dua kemungkinan
      v = x > y ? x : y;
    }
    return (M[k] = v);                          // simpan sebelum dikembalikan
  }

  const len = f(0, 0);                          // mulai dari awal kedua urutan
  return { len, f };
}

// Mencari posisi anggota LCS: mulai dari (0,0), bergerak MAJU memakai nilai memo.
function traceRec(a, b) {
  const t = lcsRec(a, b), n = a.length, m = b.length, A = [], B = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { A.push(i); B.push(j); i++; j++; }
    else if (t.f(i + 1, j) >= t.f(i, j + 1)) i++;
    else j++;
  }
  return { A, B };
}


/* ====================================================================
   BAGIAN 7. PENELUSURAN BALIK DAN PENGUKURAN RUNNING TIME  (trace, timeIt, measure)
   trace  : memilih traceIter atau traceRec untuk mencari anggota LCS (untuk papan taktik).
   timeIt : menjalankan fungsi berulang kali lalu merata-rata waktunya dengan performance.now().
            Satu kali pemanasan dulu, lalu 200 kali (n <= 50), 30 (n <= 200), 8 (n <= 600),
            atau 3 kali (n lebih besar). Ukuran kecil diulang lebih banyak karena waktunya
            sangat singkat dan mudah terganggu noise.
   measure: mengukur lcsIter dan/atau lcsRec pada ukuran n, hasilnya satu baris tabel.
   ==================================================================== */
function trace(a, b, algo) {
  return algo === 'iter' ? traceIter(a, b) : traceRec(a, b);
}

function timeIt(fn, n) {
  const reps = n <= 50 ? 200 : n <= 200 ? 30 : n <= 600 ? 8 : 3;
  fn();                                                  // pemanasan, tidak dihitung
  const t = performance.now();
  let res;
  for (let r = 0; r < reps; r++) res = fn();
  return { ms: (performance.now() - t) / reps, res };
}

function measure(n, algo) {
  const { a, b } = seqPair(n);
  const row = { n, it: null, rec: null, len: null };
  if (algo !== 'rec') {                                  // ukur iteratif
    const r = timeIt(() => lcsIter(a, b), n);
    row.it = r.ms; row.len = r.res.len;
  }
  if (algo !== 'iter') {                                 // ukur rekursif
    try {
      const r = timeIt(() => lcsRec(a, b), n);
      row.rec = r.ms; row.len = r.res.len;
    } catch (e) { row.rec = NaN; }                       // NaN = stack penuh
  }
  row.sim = row.len == null ? null : row.len / n;        // kemiripan = LCS / n
  return { row, a, b };
}


/* ====================================================================
   BAGIAN 8. TABEL RUNNING TIME  (fmt, pct, renderTable)
   fmt dan pct merapikan angka. renderTable mengisi tabel dari variabel rows.
   ==================================================================== */
const fmt = t => t == null ? '-' : isNaN(t) ? 'stack penuh' : t < 1 ? t.toFixed(3) : t.toFixed(2);
const pct = s => s == null ? '-' : (s * 100).toFixed(1) + '%';

function renderTable() {
  $('tb').innerHTML = rows.length
    ? rows.map(r => `<tr><td>${r.n}</td><td class="it">${fmt(r.it)}</td><td class="rec">${fmt(r.rec)}</td>` +
        `<td>${r.it && r.rec ? (r.rec / r.it).toFixed(2) + 'x' : '-'}</td>` +
        `<td>${r.len ?? '-'}</td><td>${pct(r.sim)}</td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">Belum ada hasil.</td></tr>';
}


/* ====================================================================
   BAGIAN 9. PAPAN TAKTIK  (renderBoard)
   Menggambar SVG: Tim A di baris atas, Tim B di baris bawah. Tiap pemain berupa lingkaran
   berwarna sesuai kelompok posisi. Anggota LCS diberi garis tepi putih tebal dan
   dihubungkan garis lengkung putih. Yang bukan anggota LCS dibuat redup.
   Hanya 24 posisi pertama yang digambar, perhitungan tetap memakai seluruh n.
   Juga mengisi ringkasan angka di atas papan dan catatan di bawahnya.
   ==================================================================== */
function renderBoard(a, b, m, row, algo) {
  const K = Math.min(a.length, 24);               // jumlah lingkaran per baris
  const W = 720, sp = W / (K + 1);                // lebar kanvas dan jarak antar lingkaran
  const R = Math.min(14, sp / 2 - 2);             // jari-jari lingkaran
  const ya = 48, yb = 182;                        // tinggi baris Tim A dan Tim B
  const mA = new Set(m.A), mB = new Set(m.B);     // indeks yang termasuk LCS
  const col = g => `var(--${g})`;
  const labelA = scn() === 'worst' ? '(uji: semua GK)' : lbl($('fa').value);
  const labelB = scn() === 'worst' ? '(uji: semua ST)' : scn() === 'best' ? '(salinan Tim A)' : lbl($('fb').value);
  let s = '';

  // (1) Label nama tim
  s += `<text x="12" y="20" fill="#fff" font-size="15" font-weight="600">Tim A ${esc(labelA)}</text>`;
  s += `<text x="12" y="222" fill="#fff" font-size="15" font-weight="600">Tim B ${esc(labelB)}</text>`;

  // (2) Garis tengah lapangan dan lingkaran tengah
  s += `<line x1="0" x2="${W}" y1="115" y2="115" stroke="rgba(255,255,255,.25)" stroke-width="2"/>`;
  s += `<circle cx="${W / 2}" cy="115" r="30" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/>`;

  // (3) Garis lengkung putih yang menghubungkan pasangan LCS (A[i] dengan B[j])
  m.A.forEach((i, k) => {
    const j = m.B[k];
    if (i < K && j < K) {
      s += `<path d="M${sp * (i + 1)} ${ya + R} C${sp * (i + 1)} 115 ${sp * (j + 1)} 115 ${sp * (j + 1)} ${yb - R}" ` +
           `stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>`;
    }
  });

  // (4) Lingkaran pemain. Array.from dipakai karena Uint8Array.map tidak bisa mengembalikan teks.
  const chip = (arr, y, set) => Array.from(arr.slice(0, K), (p, i) => {
    const on = set.has(i);
    return `<g opacity="${on ? 1 : .45}">` +
      `<circle cx="${sp * (i + 1)}" cy="${y}" r="${R}" fill="${col(GRP[POS[p]])}" ` +
      `stroke="${on ? '#fff' : 'rgba(0,0,0,.3)'}" stroke-width="${on ? 3 : 1}"/>` +
      `<text x="${sp * (i + 1)}" y="${y + 3}" text-anchor="middle" font-size="${R < 12 ? 7 : 9}" ` +
      `font-weight="700" fill="#fff">${POS[p]}</text></g>`;
  }).join('');
  s += chip(a, ya, mA) + chip(b, yb, mB);
  $('board').innerHTML = s;

  // (5) Ringkasan angka di atas papan
  $('sum').innerHTML =
    `<div><strong>${row.len ?? '-'}</strong>panjang LCS</div>` +
    `<div><strong>${pct(row.sim)}</strong>kemiripan (LCS / n)</div>` +
    `<div><strong>${fmt(algo === 'rec' ? row.rec : row.it)}</strong>ms (${algo === 'rec' ? 'rekursif' : 'iteratif'})</div>`;

  // (6) Catatan di bawah papan
  $('boardnote').textContent =
    (scn() === 'normal' ? tileNote(a.length) : `Skenario ${SCN[scn()]}. `) +
    (a.length > K ? `Menampilkan ${K} posisi pertama dari ${a.length}. Perhitungan memakai seluruh data.`
                  : 'Setiap pemain pada urutan A dicocokkan ke B tanpa mengubah urutan relatif.');
}


/* ====================================================================
   BAGIAN 10. GRAFIK DAN ANALISIS  (renderChart)
   Bagian pertama menggambar grafik SVG: kerangka dan sumbu, kurva acuan c*n^2
   (garis putus-putus), lalu kurva iteratif dan rekursif beserta legenda.
   Bagian kedua menghitung eksponen empiris dengan regresi pada skala log-log
   (kemiringan garis = pangkat n) dan menulis teks analisis di bawah grafik.
   ==================================================================== */
function renderChart() {
  const W = 640, H = 330, L = 58, R = 16, T = 16, B = 46;       // ukuran kanvas dan margin
  const xs = rows.map(r => r.n), xm = Math.max(...xs, 1);        // n terbesar
  const all = rows.flatMap(r => [r.it, r.rec]).filter(v => v > 0);
  const ym = Math.max(...all, 0.01) * 1.12;                      // waktu terbesar + ruang kosong
  const X = n => L + (n / xm) * (W - L - R);                     // nilai n -> posisi x
  const Y = v => T + (1 - v / ym) * (H - T - B);                 // waktu  -> posisi y

  // (1) Kerangka grafik, garis bantu, dan angka pada sumbu
  let s = `<rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="none" stroke="var(--line)"/>`;
  for (let k = 0; k <= 5; k++) {
    const v = ym * k / 5, y = Y(v);
    s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)"/>` +
         `<text x="${L - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${v < 1 ? v.toFixed(2) : v.toFixed(1)}</text>`;
    const nx = xm * k / 5;
    s += `<text x="${X(nx)}" y="${H - B + 18}" text-anchor="middle" font-size="11" fill="var(--mut)">${Math.round(nx)}</text>`;
  }
  s += `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" font-size="12" fill="var(--mut)">Ukuran input n</text>`;
  s += `<text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--mut)">Waktu (ms)</text>`;

  // (2) Kurva acuan c*n^2, konstanta c dicocokkan ke titik terakhir algoritma iteratif
  const last = [...rows].reverse().find(r => r.it > 0);
  if (last && rows.length > 1) {
    const c = last.it / (last.n * last.n);
    s += `<path d="${rows.map((r, i) => (i ? 'L' : 'M') + X(r.n) + ' ' + Y(c * r.n * r.n)).join('')}" ` +
         `fill="none" stroke="var(--mut)" stroke-dasharray="5 4" stroke-width="1.5"/>`;
  }

  // (3) Kurva iteratif dan rekursif (garis, titik, dan tooltip nilai)
  for (const [k, nm, cl] of [['it', 'Iteratif', 'var(--it)'], ['rec', 'Rekursif', 'var(--rec)']]) {
    const pts = rows.filter(r => r[k] >= 0);
    if (!pts.length) continue;
    s += `<path d="${pts.map((r, i) => (i ? 'L' : 'M') + X(r.n) + ' ' + Y(r[k])).join('')}" fill="none" stroke="${cl}" stroke-width="2.5"/>`;
    s += pts.map(r => `<circle cx="${X(r.n)}" cy="${Y(r[k])}" r="4" fill="${cl}"><title>${nm}, n=${r.n}: ${fmt(r[k])} ms</title></circle>`).join('');
  }

  // (4) Legenda
  s += `<g font-size="12"><rect x="${L + 10}" y="${T + 8}" width="160" height="22" rx="3" fill="var(--card)" opacity=".9"/>` +
       `<circle cx="${L + 22}" cy="${T + 19}" r="4" fill="var(--it)"/><text x="${L + 30}" y="${T + 23}" fill="var(--ink)">Iteratif</text>` +
       `<circle cx="${L + 86}" cy="${T + 19}" r="4" fill="var(--rec)"/><text x="${L + 94}" y="${T + 23}" fill="var(--ink)">Rekursif</text></g>`;
  $('chart').innerHTML = s;

  // (5) Eksponen empiris: regresi linear ln(waktu) terhadap ln(n), hanya untuk n >= 50
  const slope = k => {
    const p = rows.filter(r => r.n >= 50 && r[k] > 0);
    if (p.length < 2) return null;
    const x = p.map(r => Math.log(r.n)), y = p.map(r => Math.log(r[k]));
    const mx = x.reduce((u, v) => u + v) / x.length, my = y.reduce((u, v) => u + v) / y.length;
    let num = 0, den = 0;
    x.forEach((v, i) => { num += (v - mx) * (y[i] - my); den += (v - mx) ** 2; });
    return num / den;
  };
  const si = slope('it'), sr = slope('rec');
  const rr = rows.filter(r => r.it && r.rec && r.n >= 50).map(r => r.rec / r.it);   // rasio rekursif/iteratif

  // (6) Teks analisis di bawah grafik
  let t = `Skenario: ${SCN[scn()]}. Kurva putus-putus adalah acuan c·n² yang dicocokkan ke titik terakhir algoritma iteratif.`;
  if (si != null || sr != null) {
    t += ` Eksponen empiris (log-log, n≥50): iteratif ≈ ${si != null ? si.toFixed(2) : '-'}, rekursif ≈ ${sr != null ? sr.toFixed(2) : '-'}.` +
         ' Karena n = m, waktu totalnya secara teori O(n·m) = O(n²).';
  }
  if (rr.length) {
    t += ` Rata-rata rekursif ${(rr.reduce((u, v) => u + v) / rr.length).toFixed(2)}x waktu iteratif.`;
    t += scn() === 'best'
      ? ' Pada urutan identik, rekursif hanya menghitung n sub-masalah, tetapi tabel memo tetap dialokasikan dan diisi sebesar n·m.'
      : scn() === 'worst'
        ? ' Tidak ada posisi yang cocok, sehingga rekursif menghitung semua n·m sub-masalah.'
        : ' Keduanya berada pada kelas kompleksitas yang sama.';
  }
  $('ana').textContent = t;
}


/* ====================================================================
   BAGIAN 11. ALUR JALANNYA APLIKASI  (algo, busy, tick, clampN, runOne, runBench)
   runOne  : mengukur satu ukuran n lalu menggambar papan taktik, tabel, dan grafik.
   runBench: mengukur seluruh ukuran pada kolom "Seri ukuran", satu per satu, sambil
             memperbarui tabel dan grafik di setiap langkah.
   busy mengunci tombol selama pengukuran. tick memberi jeda singkat agar layar sempat
   diperbarui sebelum perhitungan berat dimulai.
   ==================================================================== */
const algo = () => document.querySelector('input[name=algo]:checked').value;   // 'iter', 'rec', atau 'both'
const busy = v => ['run', 'bench', 'shuffle', 'scn', 'dsver', 'csv'].forEach(i => $(i).disabled = v);
const tick = () => new Promise(r => setTimeout(r, 0));
const clampN = v => Math.max(1, Math.min(2000, Math.round(v) || 1));            // batas n: 1 sampai 2000

async function runOne() {
  busy(true); await tick();
  const n = clampN(+$('n').value); $('n').value = n;
  const al = algo();
  const { row, a, b } = measure(n, al);
  rows = [row];
  let m;
  try { m = trace(a, b, al === 'rec' ? 'rec' : 'iter'); }
  catch (e) { m = trace(a, b, 'iter'); }                 // rekursi terlalu dalam: pakai iteratif
  renderBoard(a, b, m, row, al === 'rec' ? 'rec' : 'iter');
  renderTable(); renderChart();
  busy(false);
}

async function runBench() {
  busy(true); rows = [];
  const sizes = [...new Set($('series').value.split(/[,\s]+/).map(Number).filter(v => v > 0).map(clampN))]
    .sort((x, y) => x - y);
  if (!sizes.length) { busy(false); return; }
  measure(50, 'both');                                   // pemanasan sebelum pengukuran sebenarnya
  for (const n of sizes) {
    await tick();
    rows.push(measure(n, algo()).row);
    renderTable(); renderChart();                        // tampilkan hasil sedikit demi sedikit
  }
  const last = rows[rows.length - 1];
  const { a, b } = seqPair(Math.min(last.n, 11));        // papan taktik memakai 11 posisi pertama
  const m = trace(a, b, 'iter');
  renderBoard(a, b, m, measure(a.length, algo()).row, algo() === 'rec' ? 'rec' : 'iter');
  busy(false);
}


/* ====================================================================
   BAGIAN 12. PEMUATAN DATASET, PENGHUBUNG TOMBOL, DAN AWAL APLIKASI
   loadBundledDataset: memilih sumber data dari dropdown "Dataset Kaggle": data simulasi,
                       salah satu edisi FIFA di folder archive (diambil dengan fetch),
                       atau berkas yang diunggah sendiri (tombol pilih file).
   Catatan: fetch tidak bisa membaca berkas lokal bila index.html dibuka langsung dari folder
   (file://). Jalankan lewat GitHub Pages atau server lokal, atau gunakan tombol unggah.
   Bagian paling bawah menghubungkan tombol ke fungsi dan menjalankan aplikasi pertama kali.
   ==================================================================== */
// Skenario terburuk memakai data tetap, skenario terbaik hanya memakai Tim A: kunci pilihan yang tidak terpakai.
function syncScn() {
  const s = scn();
  $('fa').disabled = s === 'worst';
  $('fb').disabled = s !== 'normal';
}

// Kembali ke data simulasi formasi.
function useSimulation() {
  DS = null; buildOptions(); $('grpwrap').hidden = true;
}

// Dipanggil saat pilihan edisi dataset berubah, dan sekali saat aplikasi dibuka.
async function loadBundledDataset() {
  const name = $('dsver').value, label = $('dsver').selectedOptions[0].textContent;
  if (name === 'upload') return;                         // berkas unggahan sudah aktif
  if (name === 'sim') {
    useSimulation();
    $('dsinfo').textContent = 'Memakai data simulasi formasi. Pilih edisi FIFA untuk memakai dataset.';
    runOne();
    return;
  }
  busy(true);
  $('dsinfo').textContent = `Memuat dataset ${label}…`;
  await tick();
  try {
    const response = await fetch(name);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    loadDataset(await response.text(), name);
    $('dsinfo').textContent = `Dataset aktif: ${label} · ${DS.players.length.toLocaleString('id-ID')} pemain · diproses lokal di browser.`;
  } catch (err) {
    useSimulation();
    const hint = location.protocol === 'file:'
      ? ' Halaman dibuka dari folder (file://), jadi browser memblokir pembacaan CSV. Buka lewat GitHub Pages atau server lokal, atau unggah CSV sendiri.'
      : ' Pastikan folder archive ikut ter-deploy.';
    $('dsinfo').textContent = `Dataset ${label} gagal dimuat (${err.message}).${hint} Data simulasi formasi masih tersedia.`;
  }
  busy(false);
  runOne();
}

// Unggah CSV sendiri (opsional).
async function loadUploadedFile(e) {
  const f = e.target.files[0];
  if (!f) return;
  busy(true);
  $('dsinfo').textContent = `Membaca ${f.name}…`;
  await tick();
  try {
    loadDataset(await f.text(), f.name);
    // tampilkan "Berkas unggahan" pada dropdown dataset
    $('dsver').value = 'upload';
    $('dsinfo').textContent = `Dataset aktif: ${f.name} · ${DS.players.length.toLocaleString('id-ID')} pemain · diproses lokal di browser.`;
  } catch (err) {
    useSimulation();
    $('dsver').value = 'sim';
    $('dsinfo').textContent = 'Gagal memuat: ' + err.message;
  }
  busy(false);
  runOne();
}

// ----- Penghubung tombol dan inputan -----
$('run').onclick = runOne;
$('bench').onclick = runBench;
$('shuffle').onclick = () => { seed = Math.floor(Math.random() * 1e6); runOne(); };
$('scn').onchange = () => { syncScn(); runOne(); };
['fa', 'fb'].forEach(i => $(i).onchange = runOne);
$('grp').onchange = () => {
  buildGroups(); buildOptions(); pickDefaults();
  $('dsinfo').textContent = `Dataset aktif: ${DS.name} · ${DS.players.length.toLocaleString('id-ID')} pemain · ${DS.groups.size} kelompok siap dipilih.`;
  runOne();
};
$('dsver').onchange = loadBundledDataset;
$('csv').onchange = loadUploadedFile;

// ----- Awal aplikasi -----
buildOptions();          // isi dropdown dengan formasi simulasi dulu
syncScn();
loadBundledDataset();    // lalu muat edisi FIFA yang terpilih (FIFA 22)
