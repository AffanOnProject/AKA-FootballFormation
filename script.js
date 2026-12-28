/* script.js
   Satu berkas berisi semua logika aplikasi. Peta bagian (nomor baris):
   1.  Data posisi, formasi, pembangkit urutan simulasi ..... baris   11
   2.  Pembacaan dataset CSV Kaggle ........................ baris   29
   3A. ALGORITMA ITERATIF  (lcsIter, traceIter) ............ baris   82 sampai  132
   3B. ALGORITMA REKURSIF  (lcsRec, traceRec) .............. baris  134 sampai  188
   4.  Penghubung dan pengukuran running time ............... baris  190
   5.  Tabel, papan taktik, dan grafik SVG ................. baris  205
   6.  Penghubung tombol dan inputan (event handler) ....... baris  266
   Cari kata "BAGIAN 3A" atau "BAGIAN 3B" untuk langsung ke kode algoritmanya. */
const POS=['GK','CB','LB','RB','LWB','RWB','CDM','CM','CAM','LM','RM','LW','RW','ST','CF'];
const GRP={GK:'gk',CB:'df',LB:'df',RB:'df',LWB:'df',RWB:'df',CDM:'md',CM:'md',CAM:'md',LM:'md',RM:'md',LW:'at',RW:'at',ST:'at',CF:'at'};
const FORM={
'4-3-3':'GK LB CB CB RB CM CDM CM LW ST RW',
'4-4-2':'GK LB CB CB RB LM CM CM RM ST ST',
'3-5-2':'GK CB CB CB LWB CM CDM CM RWB ST ST',
'4-2-3-1':'GK LB CB CB RB CDM CDM LW CAM RW ST',
'3-4-3':'GK CB CB CB LM CM CM RM LW ST RW'};
const $=id=>document.getElementById(id);
let seed=7,rows=[];
let DS=null;
buildOptions();

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Urutan posisi satu tim: lineup formasi diulang antar pertandingan, 20% diganti posisi acak (rotasi/cedera).
function gen(form,sd,n){const F=FORM[form].split(' ').map(p=>POS.indexOf(p)),r=rng(sd),o=new Uint8Array(n);
for(let k=0;k<n;k++){const base=F[k%11];o[k]=r()<.2?Math.floor(r()*POS.length):base}return o}

// ===== Dataset Kaggle (CSV) =====
const ALIAS={LS:'ST',RS:'ST',LF:'CF',RF:'CF',SS:'CF',LCB:'CB',RCB:'CB',SW:'CB',LDM:'CDM',RDM:'CDM',LCM:'CM',RCM:'CM',LAM:'CAM',RAM:'CAM',DF:'CB',DEF:'CB',DEFENDER:'CB',MF:'CM',MID:'CM',MIDFIELDER:'CM',FW:'ST',FWD:'ST',FORWARD:'ST',ATTACKER:'ST',STRIKER:'ST',GOALKEEPER:'GK',KEEPER:'GK',G:'GK'};
const posIdx=t=>{t=t.trim().toUpperCase();return t?POS.indexOf(ALIAS[t]||t):-1};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const lbl=s=>(s.startsWith('f:')?s.slice(2):s==='all'?'Semua pemain':s==='allsort'?'Semua pemain (urut)':s.slice(2)).slice(0,36);
function parseCSV(txt){const first=txt.slice(0,txt.indexOf('\n')>0?txt.indexOf('\n'):txt.length);
const d=first.split(';').length>first.split(',').length?';':',';const out=[];let row=[],f='',q=false;
for(let i=0;i<txt.length;i++){const c=txt[i];
if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
else if(c==='"')q=true;else if(c===d){row.push(f);f=''}
else if(c==='\n'){row.push(f);out.push(row);row=[];f=''}else if(c!=='\r')f+=c}
if(f!==''||row.length){row.push(f);out.push(row)}return out}
const findCol=(h,exact,part)=>{for(const e of exact){const i=h.indexOf(e);if(i>=0)return i}for(let i=0;i<h.length;i++)if(part.some(p=>h[i].includes(p)))return i;return -1};
function loadDataset(txt,name){const R=parseCSV(txt.replace(/^\uFEFF/,''));
if(R.length<2)throw new Error('File kosong atau bukan CSV.');
const h=R[0].map(x=>x.trim().toLowerCase());
const cp=findCol(h,['best position','bestposition','position','positions','player_positions','preferred positions','preferred_positions','pos'],['position']);
if(cp<0)throw new Error('kolom posisi tidak ditemukan. Header terbaca: '+R[0].slice(0,12).join(', '));
const cc=findCol(h,['club','club_name','club name','team','current club'],['club']);
const cn=findCol(h,['nationality','nation','country','nationality_name'],['national']);
const co=findCol(h,['overall','ovr','overall_rating','overall rating'],['overall']);
const players=[];
for(let r=1;r<R.length;r++){const x=R[r];if(x.length<=cp)continue;let p=-1;
for(const t of x[cp].split(/[,|\/;\s]+/)){p=posIdx(t);if(p>=0)break}
if(p<0)continue;
players.push({p,club:cc>=0?(x[cc]||'').trim():'',nat:cn>=0?(x[cn]||'').trim():'',ov:co>=0?parseFloat(x[co])||0:0})}
if(!players.length)throw new Error('tidak ada baris dengan posisi yang dikenali di kolom "'+R[0][cp]+'".');
const sorted=co>=0?players.slice().sort((a,b)=>b.ov-a.ov):players.slice().reverse();
DS={name,players,col:R[0][cp],hasOv:co>=0,all:Uint8Array.from(players,p=>p.p),sorted:Uint8Array.from(sorted,p=>p.p),groups:new Map()};
const g=$('grp');g.innerHTML='';if(cc>=0)g.add(new Option('Klub','club'));if(cn>=0)g.add(new Option('Negara','nat'));
$('grpwrap').hidden=g.options.length<2;
buildGroups();buildOptions();pickDefaults();
$('dsinfo').textContent=`${name}: ${players.length.toLocaleString('id-ID')} pemain terbaca dari kolom "${DS.col}", ${DS.groups.size} kelompok dengan minimal 11 pemain.`;
$('clr').hidden=false;$('n').value=30}
function buildGroups(){const key=$('grp').value,m=new Map();
for(const p of DS.players){const k=key==='nat'?p.nat:p.club;if(!k)continue;if(!m.has(k))m.set(k,[]);m.get(k).push(p.p)}
DS.groups=new Map([...m].filter(([k,v])=>v.length>=11).sort((x,y)=>x[0].localeCompare(y[0])).map(([k,v])=>[k,Uint8Array.from(v)]))}
function buildOptions(){for(const id of ['fa','fb']){const el=$(id),prev=el.value;el.innerHTML='';
const g1=document.createElement('optgroup');g1.label='Simulasi formasi';
for(const f in FORM)g1.appendChild(new Option(f,'f:'+f));el.appendChild(g1);
if(DS){const g2=document.createElement('optgroup');g2.label='Dataset Kaggle';
g2.appendChild(new Option('Semua pemain (urutan file)','all'));
g2.appendChild(new Option(DS.hasOv?'Semua pemain (urut Overall)':'Semua pemain (urutan terbalik)','allsort'));
for(const[k,v]of DS.groups)g2.appendChild(new Option(`${k} (${v.length})`,'g:'+k));el.appendChild(g2)}
el.value=[...el.options].some(o=>o.value===prev)?prev:(id==='fa'?'f:4-3-3':'f:3-5-2')}}
function pickDefaults(){const top=[...DS.groups].sort((a,b)=>b[1].length-a[1].length).slice(0,2).map(e=>'g:'+e[0]);
$('fa').value=top[0]||'all';$('fb').value=top[1]||'allsort'}
function seqFor(sel,n,side){if(sel.startsWith('f:'))return gen(sel.slice(2),seed+(side?99:0),n);
const arr=sel==='all'?DS.all:sel==='allsort'?DS.sorted:DS.groups.get(sel.slice(2));
const off=seed===7?0:seed%arr.length,o=new Uint8Array(n);for(let k=0;k<n;k++)o[k]=arr[(k+off)%arr.length];return o}
function srcLen(sel){if(sel.startsWith('f:'))return Infinity;return sel==='all'||sel==='allsort'?DS.all.length:DS.groups.get(sel.slice(2)).length}
function tileNote(n){const t=[];for(const[id,nm]of[['fa','A'],['fb','B']]){const L=srcLen($(id).value);if(n>L)t.push(`Tim ${nm} hanya punya ${L} pemain di dataset, jadi urutannya diulang sampai n.`)}return t.length?t.join(' ')+' ':''}

/* ==================================================================
   BAGIAN 3A. ALGORITMA ITERATIF  (lcsIter, traceIter)
   ALGORITMA ITERATIF: LCS dengan dynamic programming BOTTOM-UP.

   Ide: isi tabel T dari ukuran kecil ke besar memakai dua perulangan bersarang.
   T[i][j] = panjang LCS dari i huruf pertama urutan a dan j huruf pertama urutan b.

   Rumus:
     T[i][j] = 0                              jika i = 0 atau j = 0
     T[i][j] = T[i-1][j-1] + 1                jika a[i-1] = b[j-1]
     T[i][j] = max(T[i-1][j], T[i][j-1])      jika berbeda

   Kompleksitas: waktu O(n*m), ruang O(n*m). Tidak ada pemanggilan fungsi berulang,
   jadi tidak ada risiko stack overflow. 
   ================================================================== */

function lcsIter(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  // Tabel (n+1) x (m+1) disimpan sebagai array satu dimensi. Isi awal 0,
  // jadi baris 0 dan kolom 0 (kasus dasar) otomatis sudah benar.
  const T = new Uint16Array((n + 1) * w);

  for (let i = 1; i <= n; i++) {            // perulangan baris
    const ai = a[i - 1], r = i * w, p = r - w;   // r = awal baris i, p = awal baris i-1
    for (let j = 1; j <= m; j++) {          // perulangan kolom
      if (ai === b[j - 1]) {
        T[r + j] = T[p + j - 1] + 1;        // cocok: ambil diagonal + 1
      } else {
        const atas = T[p + j], kiri = T[r + j - 1];
        T[r + j] = atas > kiri ? atas : kiri;   // tidak cocok: ambil yang terbesar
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

/* ----- AKHIR BAGIAN 3A (iteratif) ----- */

/* ==================================================================
   BAGIAN 3B. ALGORITMA REKURSIF  (lcsRec, traceRec)
   ALGORITMA REKURSIF: LCS dengan pendekatan TOP-DOWN + MEMOIZATION.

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
   ================================================================== */

function lcsRec(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  // Tabel memo. Nilai -1 berarti "sub-masalah ini belum pernah dihitung".
  const M = new Int16Array((n + 1) * w).fill(-1);

  function f(i, j) {
    if (i === n || j === m) return 0;        // kasus dasar: salah satu urutan habis
    const k = i * w + j;
    if (M[k] >= 0) return M[k];              // sudah pernah dihitung: pakai hasil simpanan
    let v;
    if (a[i] === b[j]) {
      v = 1 + f(i + 1, j + 1);               // cocok: maju diagonal
    } else {
      const x = f(i + 1, j), y = f(i, j + 1);   // tidak cocok: coba dua kemungkinan
      v = x > y ? x : y;
    }
    return (M[k] = v);                       // simpan sebelum dikembalikan
  }

  const len = f(0, 0);                       // mulai dari awal kedua urutan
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

/* ----- AKHIR BAGIAN 3B (rekursif) ----- */

/* ===== BAGIAN 4. PENGHUBUNG DAN PENGUKURAN RUNNING TIME =====
   timeIt dan measure memanggil lcsIter (bagian 3A) dan lcsRec (bagian 3B). */
// trace memilih traceIter atau traceRec sesuai algoritma yang dipilih
function trace(a,b,algo){return algo==='iter'?traceIter(a,b):traceRec(a,b)}

function timeIt(fn,n){const reps=n<=50?200:n<=200?30:n<=600?8:3;fn();
const t=performance.now();let res;for(let r=0;r<reps;r++)res=fn();return{ms:(performance.now()-t)/reps,res}}

function measure(n,algo){const a=seqFor($('fa').value,n,0),b=seqFor($('fb').value,n,1),row={n,it:null,rec:null,len:0};
if(algo!=='rec'){const r=timeIt(()=>lcsIter(a,b),n);row.it=r.ms;row.len=r.res.len}
if(algo!=='iter'){try{const r=timeIt(()=>lcsRec(a,b),n);row.rec=r.ms;row.len=r.res.len}
catch(e){row.rec=NaN}}
row.sim=row.len/n;return{row,a,b}}

const fmt=t=>t==null?'-':isNaN(t)?'stack penuh':t<1?t.toFixed(3):t.toFixed(2);
function renderTable(){
$('tb').innerHTML=rows.length?rows.map(r=>`<tr><td>${r.n}</td><td class="it">${fmt(r.it)}</td><td class="rec">${fmt(r.rec)}</td><td>${r.it&&r.rec?(r.rec/r.it).toFixed(2)+'x':'-'}</td><td>${r.len}</td><td>${(r.sim*100).toFixed(1)}%</td></tr>`).join('')
:'<tr><td colspan="6" class="empty">Belum ada hasil.</td></tr>'}

function renderBoard(a,b,m,row,algo){
const K=Math.min(a.length,24),W=720,sp=W/(K+1),R=Math.min(14,sp/2-2),ya=48,yb=182,mA=new Set(m.A),mB=new Set(m.B);
const col=g=>`var(--${g})`;let s='';
s+=`<text x="12" y="20" fill="#fff" font-size="15" font-weight="600">Tim A ${esc(lbl($('fa').value))}</text><text x="12" y="222" fill="#fff" font-size="15" font-weight="600">Tim B ${esc(lbl($('fb').value))}</text>`;
s+=`<line x1="0" x2="${W}" y1="115" y2="115" stroke="rgba(255,255,255,.25)" stroke-width="2"/><circle cx="${W/2}" cy="115" r="30" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/>`;
m.A.forEach((i,k)=>{const j=m.B[k];if(i<K&&j<K)s+=`<path d="M${sp*(i+1)} ${ya+R} C${sp*(i+1)} 115 ${sp*(j+1)} 115 ${sp*(j+1)} ${yb-R}" stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>`});
const chip=(arr,y,set)=>arr.slice(0,K).map((p,i)=>{const on=set.has(i);return`<g opacity="${on?1:.45}"><circle cx="${sp*(i+1)}" cy="${y}" r="${R}" fill="${col(GRP[POS[p]])}" stroke="${on?'#fff':'rgba(0,0,0,.3)'}" stroke-width="${on?3:1}"/><text x="${sp*(i+1)}" y="${y+3}" text-anchor="middle" font-size="${R<12?7:9}" font-weight="700" fill="#fff">${POS[p]}</text></g>`}).join('');
s+=chip(a,ya,mA)+chip(b,yb,mB);
$('board').innerHTML=s;
$('sum').innerHTML=`<div><strong>${row.len}</strong>panjang LCS</div><div><strong>${(row.sim*100).toFixed(1)}%</strong>kemiripan (LCS / n)</div><div><strong>${fmt(algo==='rec'?row.rec:row.it)}</strong>ms (${algo==='rec'?'rekursif':'iteratif'})</div>`;
$('boardnote').textContent=tileNote(a.length)+(a.length>K?`Menampilkan ${K} posisi pertama dari ${a.length}. Perhitungan memakai seluruh data.`:'Setiap pemain pada urutan A dicocokkan ke B tanpa mengubah urutan relatif.')}

function renderChart(){
const W=640,H=330,L=58,R=16,T=16,B=46,xs=rows.map(r=>r.n),xm=Math.max(...xs,1);
const all=rows.flatMap(r=>[r.it,r.rec]).filter(v=>v>0);const ym=(Math.max(...all,0.01))*1.12;
const X=n=>L+(n/xm)*(W-L-R),Y=v=>T+(1-v/ym)*(H-T-B);
let s=`<rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="none" stroke="var(--line)"/>`;
for(let k=0;k<=5;k++){const v=ym*k/5,y=Y(v);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="11" fill="var(--mut)">${v<1?v.toFixed(2):v.toFixed(1)}</text>`;
const nx=xm*k/5;s+=`<text x="${X(nx)}" y="${H-B+18}" text-anchor="middle" font-size="11" fill="var(--mut)">${Math.round(nx)}</text>`}
s+=`<text x="${(L+W-R)/2}" y="${H-6}" text-anchor="middle" font-size="12" fill="var(--mut)">Ukuran input n</text><text transform="translate(14 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--mut)">Waktu (ms)</text>`;
const last=[...rows].reverse().find(r=>r.it>0);
if(last&&rows.length>1){const c=last.it/(last.n*last.n);s+=`<path d="${rows.map((r,i)=>(i?'L':'M')+X(r.n)+' '+Y(c*r.n*r.n)).join('')}" fill="none" stroke="var(--mut)" stroke-dasharray="5 4" stroke-width="1.5"/>`}
for(const[k,nm,cl]of[['it','Iteratif','var(--it)'],['rec','Rekursif','var(--rec)']]){
const pts=rows.filter(r=>r[k]>=0);if(!pts.length)continue;
s+=`<path d="${pts.map((r,i)=>(i?'L':'M')+X(r.n)+' '+Y(r[k])).join('')}" fill="none" stroke="${cl}" stroke-width="2.5"/>`;
s+=pts.map(r=>`<circle cx="${X(r.n)}" cy="${Y(r[k])}" r="4" fill="${cl}"><title>${nm}, n=${r.n}: ${fmt(r[k])} ms</title></circle>`).join('')}
s+=`<g font-size="12"><rect x="${L+10}" y="${T+8}" width="160" height="22" rx="3" fill="var(--card)" opacity=".9"/><circle cx="${L+22}" cy="${T+19}" r="4" fill="var(--it)"/><text x="${L+30}" y="${T+23}" fill="var(--ink)">Iteratif</text><circle cx="${L+86}" cy="${T+19}" r="4" fill="var(--rec)"/><text x="${L+94}" y="${T+23}" fill="var(--ink)">Rekursif</text></g>`;
$('chart').innerHTML=s;
// estimasi eksponen log-log (regresi) untuk n>=50
const slope=k=>{const p=rows.filter(r=>r.n>=50&&r[k]>0);if(p.length<2)return null;
const x=p.map(r=>Math.log(r.n)),y=p.map(r=>Math.log(r[k])),mx=x.reduce((u,v)=>u+v)/x.length,my=y.reduce((u,v)=>u+v)/y.length;
let num=0,den=0;x.forEach((v,i)=>{num+=(v-mx)*(y[i]-my);den+=(v-mx)**2});return num/den};
const si=slope('it'),sr=slope('rec'),rr=rows.filter(r=>r.it&&r.rec&&r.n>=50).map(r=>r.rec/r.it);
let t='Kurva putus-putus adalah acuan c·n² yang dicocokkan ke titik terakhir algoritma iteratif.';
if(si!=null||sr!=null)t+=` Eksponen empiris (log-log, n≥50): iteratif ≈ ${si!=null?si.toFixed(2):'-'}, rekursif ≈ ${sr!=null?sr.toFixed(2):'-'}. Karena n = m, nilai teoritisnya 2, yaitu O(n·m) = O(n²).`;
if(rr.length)t+=` Rata-rata rekursif ${(rr.reduce((u,v)=>u+v)/rr.length).toFixed(2)}x dari iteratif; selisihnya datang dari overhead pemanggilan fungsi, bukan dari kelas kompleksitas.`;
$('ana').textContent=t}

const algo=()=>document.querySelector('input[name=algo]:checked').value;
const busy=v=>['run','bench','shuffle'].forEach(i=>$(i).disabled=v);
const tick=()=>new Promise(r=>setTimeout(r,0));
const clampN=v=>Math.max(1,Math.min(2000,Math.round(v)||1));

async function runOne(){busy(true);await tick();
const n=clampN(+$('n').value);$('n').value=n;const al=algo();
const{row,a,b}=measure(n,al);rows=[row];
let m;try{m=trace(a,b,al==='rec'?'rec':'iter')}catch(e){m=trace(a,b,'iter')}
renderBoard(a,b,m,row,al==='rec'?'rec':'iter');renderTable();renderChart();busy(false)}

async function runBench(){busy(true);rows=[];
const sizes=[...new Set($('series').value.split(/[,\s]+/).map(Number).filter(v=>v>0).map(clampN))].sort((x,y)=>x-y);
if(!sizes.length){busy(false);return}
measure(50,'both');
for(const n of sizes){await tick();rows.push(measure(n,algo()).row);renderTable();renderChart()}
const last=rows[rows.length-1];const{a,b}=measure(Math.min(last.n,11),'iter');
const m=trace(a,b,'iter');renderBoard(a,b,m,measure(a.length,algo()).row,algo()==='rec'?'rec':'iter');busy(false)}

$('run').onclick=runOne;$('bench').onclick=runBench;
$('shuffle').onclick=()=>{seed=Math.floor(Math.random()*1e6);runOne()};
['fa','fb'].forEach(i=>$(i).onchange=runOne);
$('grp').onchange=()=>{buildGroups();buildOptions();pickDefaults();$('dsinfo').textContent=`${DS.name}: ${DS.groups.size} kelompok dengan minimal 11 pemain.`;runOne()};
$('csv').onchange=async e=>{const f=e.target.files[0];if(!f)return;busy(true);$('dsinfo').textContent='Membaca '+f.name+'...';await tick();
try{loadDataset(await f.text(),f.name)}catch(err){DS=null;buildOptions();$('clr').hidden=true;$('grpwrap').hidden=true;$('dsinfo').textContent='Gagal memuat: '+err.message}
runOne()};
$('clr').onclick=()=>{DS=null;$('csv').value='';$('clr').hidden=true;$('grpwrap').hidden=true;buildOptions();$('n').value=11;
$('dsinfo').textContent='Dataset dilepas. Aplikasi kembali memakai data simulasi formasi.';runOne()};
runOne();
