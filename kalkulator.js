/* Definisi semua kalkulator. Tiap kalkulator:
   id, n (nama), g (kelompok), d (keterangan), i (input), f(v,ctx) -> hasil, rm (rumus), sb (sumber)
   Hasil: h [angka, satuan, kalimat], r [[label, angka, satuan]], w [uraian pekerjaan, volume, satuan],
          l daftar bahan & upah, fig gambar, cek peringatan */
const AHSP = 'SE Dirjen Bina Konstruksi No. 47/SE/Dk/2026 Lampiran VI (AHSP Cipta Karya)';
const keliling = v => v.cu === 'luas' ? v.K : 2 * (v.p + v.l);
const naik = x => Math.ceil(x - 1e-9);
/* batang yang perlu dibeli untuk n potongan sepanjang L dari batang sepanjang s; 0 bila potongan lebih panjang dari batang */
const batangUtuh = (n, L, s) => { const k = Math.floor(s / L + 1e-9); return k ? naik(n / k) : 0; };
const B = (n, u, q, c, p) => ({ n, u, q, c: c ? 1 : 0, ...(p ? { p } : {}) });
const upah = (q, k, tk = 'Tukang batu') => ['Pekerja', tk, 'Kepala tukang', 'Mandor']
  .map((n, i) => ({ n, u: 'OH', q: q * k[i], c: 0, w: 1 })).filter(x => x.q > 0);
/* Upah pembesian per kg (2.2.1.1.1-4). AHSP hanya memuat cara manual untuk diameter di bawah 12 mm;
   untuk 12 mm ke atas tanpa alat, angka manual itu dipakai sebagai pendekatan. */
const upahBesi = (kg, d, rangka, alat) => kg <= 0 ? [] : alat && d >= 12
  ? [...upah(kg, rangka ? [.0016, .0008, .00008, .00016] : [.0008, .0004, .00004, .00008], 'Tukang besi'), ...['Sewa alat potong besi', 'Sewa alat bengkok besi'].map(n => ({ ...B(n, 'hari', kg * (rangka ? .0004 : .0002)), w: 1 }))]
  : upah(kg, rangka ? [.016, .016, .0016, .0016] : [.007, .007, .0007, .0007], 'Tukang besi');
const gabung = a => Object.values(a.reduce((m, l) => { const k = l.n + '|' + l.u; m[k] ? m[k].q += l.q : m[k] = { ...l }; return m; }, {}));
const ALAT = ['al', 'Potong & bengkok besi Ø12 ke atas', '', 'manual', [['manual', 'Manual'], ['alat', 'Pakai alat']]];
const zak = (kg, c) => B(`Semen portland (zak ${c.zak} kg)`, 'zak', kg / c.zak);
const pasirBeton = kg => B('Pasir beton', 'm³', kg / 1400);
const kerikil = kg => B('Kerikil / split', 'm³', kg / 1350);
const dinding = [['p', 'Panjang dinding', 'm', 6, .1, 500], ['t', 'Tinggi dinding', 'm', 3, .1, 50], ['b', 'Luas bukaan (pintu, jendela)', 'm²', 2, 0, 2000]];
const wst = (d, k = 'x') => [k, 'Cadangan', '%', d, 0, 50];
const rasioSpesi = [['3', '1 semen : 3 pasir'], ['4', '1 semen : 4 pasir']];
const bersih = v => Math.max(0, v.p * v.t - v.b);
const salahBukaan = v => v.b >= v.p * v.t ? 'Luas bukaan sama atau lebih besar dari luas dinding.' : '';
const BETON = { 10: [267, 871], 15: [306, 832], 17: [322, 817], 20: [348, 790], 21: [368, 770], 25: [407, 731], 28: [437, 701], 30: [457, 681] };
const beratBesi = d => d * d * Math.PI / 4 * 7850 / 1e6;

/* Susun potongan a×b (cm) di lembar W×H dengan celah gergaji g. putar: potongan boleh diputar 90°.
   Dicoba dua arah; sisa tepi kanan dan atas diisi potongan terputar bila muat. Hasil: daftar kotak [x, y, lebar, tinggi]. */
function susun(W, H, a, b, g, putar) {
  const petak = (x, y, w, h, a, b) => { const nx = Math.max(0, Math.floor((w + g) / (a + g) + 1e-9)), ny = Math.max(0, Math.floor((h + g) / (b + g) + 1e-9)), o = []; if (nx * ny <= 600) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) o.push([x + i * (a + g), y + j * (b + g), a, b]); return { o, nx, ny }; };
  const coba = (a, b) => { const u = petak(0, 0, W, H, a, b); if (!putar || !u.o.length) return u.o; const lx = u.nx * (a + g), ly = u.ny * (b + g);
    const kanan = [...petak(lx, 0, W - lx, H, b, a).o, ...petak(0, ly, lx - g, H - ly, b, a).o], atas = [...petak(lx, 0, W - lx, ly - g, b, a).o, ...petak(0, ly, W, H - ly, b, a).o]; return [...u.o, ...(kanan.length > atas.length ? kanan : atas)]; };
  const s = coba(a, b); if (!putar) return s; const t = coba(b, a); return t.length > s.length ? t : s; }
const KALK = [
/* ---------- STRUKTUR ---------- */
{ id: 'beton', n: 'Beton cor', g: 'Struktur', d: 'Volume cor pelat, balok, kolom, atau sloof, lengkap dengan semen, pasir, dan kerikil.',
  i: [['u', 'Cara ukur', '', 'pl', [['pl', 'Panjang × lebar'], ['luas', 'Langsung luas (m²)']]], ['p', 'Panjang', 'm', 4, .05, 500], ['l', 'Lebar', 'm', 3, .05, 500], ['A', 'Luas bidang', 'm²', 12, .01, 1e5], ['t', 'Tebal / tinggi', 'm', .12, .02, 50], ['n', 'Jumlah elemen', 'bh', 1, 1, 999],
    ['m', 'Mutu beton', '', '20', Object.keys(BETON).map(k => [k, `f'c ${k} MPa`])], ['c', 'Cara cor', '', 'molen', [['molen', 'Aduk di lokasi (molen)'], ['ready', 'Ready mix']]], wst(3)],
  jika: { p: ['u', 'pl'], l: ['u', 'pl'], A: ['u', 'luas'] }, /* isian yang hanya tampil untuk cara ukur tertentu */
  contoh: [['Pelat 4×3 m', { u: 'pl', p: 4, l: 3, t: .12, n: 1 }], ['Pelat tak beraturan 18,5 m²', { u: 'luas', A: 18.5, t: .12, n: 1 }], ['Kolom 30×30, 8 titik', { u: 'pl', p: .3, l: .3, t: 3.5, n: 8 }], ['Sloof 15×20, 30 m', { u: 'pl', p: 30, l: .15, t: .2, n: 1 }]],
  f(v, c) { const V = (v.u === 'luas' ? v.A : v.p * v.l) * v.t * v.n, q = V * (1 + v.x / 100), k = BETON[v.m];
    return { h: [V, 'm³', `Pesan atau aduk ${F(q)} m³ termasuk cadangan ${F(v.x)}%.`], w: [`Beton cor f'c ${v.m} MPa`, V, 'm³'],
      r: v.c === 'ready' ? [['Volume pesan', q, 'm³'], ['Truk mixer 7 m³', naik(q / 7), 'rit']] : [['Semen', q * k[0], 'kg'], ['Pasir beton', q * k[1], 'kg'], ['Kerikil', q * 1009, 'kg'], ['Air', q * 202, 'liter']],
      l: v.c === 'ready' ? [B(`Beton ready mix f'c ${v.m} MPa`, 'm³', q), ...upah(V, [.4, .1, .01, .04])] : [zak(q * k[0], c), pasirBeton(q * k[1]), kerikil(q * 1009), ...upah(V, [1, .25, .025, .1]), { ...B('Sewa molen 0,35 m³', 'hari', V * .1475), w: 1 }],
      fig: v.u === 'luas' ? { t: 'bebas', A: v.A, h: v.t, n: v.n } : { t: 'balok', p: v.p, l: v.l, h: v.t, n: v.n }, cek: v.c === 'ready' ? 'Sewa pompa, bekisting, dan pembesian belum termasuk.' : 'Bekisting dan pembesian dihitung terpisah.' } },
  rm: "Panjang × lebar (atau luas langsung) × tebal × jumlah. Bahan per m³ mengikuti mutu, misalnya f'c 20: semen 348 kg, pasir 790 kg, kerikil 1.009 kg, air 202 liter.", sb: AHSP + ', kode 2.2.1.5.1–8, hal. 5360–5363; ready mix 2.2.1.6, hal. 5366–5369. Konversi kg ke m³: pasir 1.400 kg/m³, kerikil 1.350 kg/m³ (AHSP PUPR).' },
{ id: 'tulangan', n: 'Tulangan balok & kolom', g: 'Struktur', d: 'Besi utama dan sengkang dari detail penulangan di gambar.',
  i: [['tp', 'Jenis elemen', '', 'putus', [['putus', 'Kolom / balok'], ['menerus', 'Menerus (sloof)']]], ['L', 'Panjang elemen', 'm', 4, .2, 200], ['n', 'Jumlah elemen', 'bh', 4, 1, 999], ['b', 'Lebar penampang', 'cm', 20, 8, 200], ['h', 'Tinggi penampang', 'cm', 30, 8, 300], ['s', 'Selimut beton', 'cm', 4, 1, 10],
    ['d', 'Diameter utama', 'mm', 13, 6, 40], ['j', 'Jumlah besi utama', 'btg', 6, 2, 60], ['e', 'Diameter sengkang', 'mm', 8, 6, 16], ['k', 'Jarak sengkang', 'cm', 15, 5, 40], ['q', 'Tambahan kait / stek per besi', 'm', 0, 0, 5], ['o', 'Sambungan & sisa potong', '%', 10, 0, 50], ALAT],
  f(v) { const sk = (2 * (v.b - 2 * v.s) + 2 * (v.h - 2 * v.s)) / 100 + 2 * Math.max(6 * v.e, 75) / 1000, ns = naik(v.L * 100 / v.k) + 1;
    const pu = v.L + v.q, Lu = pu * v.j * v.n, Ls = sk * ns * v.n, k = 1 + v.o / 100, putus = v.tp !== 'menerus', kg = Lu * beratBesi(v.d) + Ls * beratBesi(v.e);
    /* diambil yang terbesar: potongan utuh per batang, atau panjang total + cadangan */
    const bu = Math.max(putus ? batangUtuh(v.j * v.n, pu, 12) : 0, naik(Lu * k / 12)), bs = Math.max(batangUtuh(ns * v.n, sk, 12), naik(Ls * k / 12));
    return { h: [kg, 'kg', `${ns} sengkang per elemen, panjang potong ${F(sk)} m.`], w: ['Pembesian balok/kolom', kg, 'kg'],
      r: [['Besi utama', Lu * beratBesi(v.d), 'kg'], ['Sengkang', Ls * beratBesi(v.e), 'kg'], ['Total sengkang', ns * v.n, 'bh'], ...(putus && pu <= 12 ? [['Besi utama per batang 12 m', Math.floor(12 / pu + 1e-9), 'potong']] : []), ['Rasio besi', kg / (v.b * v.h / 1e4 * v.L * v.n), 'kg/m³']],
      l: [B(`Besi Ø${F(v.d)} mm, 12 m`, 'btg', bu, 1), B(`Besi Ø${F(v.e)} mm, 12 m`, 'btg', bs, 1), B('Kawat bendrat', 'kg', kg * .028), ...gabung([...upahBesi(Lu * beratBesi(v.d), v.d, true, v.al === 'alat'), ...upahBesi(Ls * beratBesi(v.e), v.e, true, v.al === 'alat')])],
      fig: { t: 'penampang', b: v.b, h: v.h, s: v.s, j: v.j }, cek: v.b <= 2 * v.s || v.h <= 2 * v.s ? 'Selimut beton lebih besar dari penampang.' : putus && !v.q ? 'Kait dan stek belum dihitung. Isi di Pengaturan lain sesuai gambar.' : '' } },
  rm: 'Berat per meter = luas penampang × 7.850 kg/m³. Panjang sengkang = keliling dalam selimut + 2 kait (6 × diameter, minimal 75 mm). Jumlah batang diambil yang terbesar antara potongan utuh yang muat per batang 12 m dan panjang total ditambah persentase sambungan. Elemen menerus memakai panjang total untuk besi utama.', sb: 'Geometri. Kawat 0,028 kg/kg dan upah: ' + AHSP + ', kode 2.2.1.1.3–4, hal. 5338–5339. Upah manual 0,016 OH/kg ditetapkan untuk diameter di bawah 12 mm; untuk 12 mm ke atas tanpa alat dipakai sebagai pendekatan.' },
{ id: 'besi', n: 'Berat besi', g: 'Struktur', d: 'Berat dan jumlah batang dari diameter dan daftar potongan.',
  i: [['d', 'Diameter', 'mm', 10, 5, 50], ['L', 'Panjang per potong', 'm', 6, .1, 100], ['n', 'Jumlah potong', 'bh', 40, 1, 9999], ['jn', 'Dipakai untuk', '', 'pelat', [['pelat', 'Pelat lantai'], ['rangka', 'Kolom / balok / sloof']]], ['s', 'Panjang batang pabrik', 'm', 12, 1, 24], wst(5), ALAT],
  /* muat: jumlah batang dari potongan utuh yang cukup per batang. Potongan lebih panjang dari batang disambung, tumpang 40 × diameter. */
  f(v) { const T = v.L * v.n, kg = T * beratBesi(v.d), muat = Math.floor(v.s / v.L + 1e-9), tump = 40 * v.d / 1000, samb = muat ? 0 : naik((v.L - tump) / (v.s - tump)) - 1;
    const pas = muat ? naik(v.n / muat) : naik((v.L + samb * tump) * v.n / v.s), beli = naik(pas * (1 + v.x / 100)), sisa = v.s - muat * v.L;
    return { h: [beli, 'batang', `Berat terpasang ${F(kg)} kg, ${F(beratBesi(v.d), 3)} kg per meter.`], w: ['Pembesian', kg, 'kg'],
      r: [['Berat terpasang', kg, 'kg'], ['Berat dibeli', beli * v.s * beratBesi(v.d), 'kg'], ['Panjang total', T, 'm'], ...(muat ? [['Potongan per batang', muat, 'bh'], ['Sisa tiap batang', sisa, 'm']] : [['Sambungan per potong', samb, 'bh'], ['Panjang tumpang', tump, 'm']]), ['Batang tanpa cadangan', pas, 'btg']],
      l: [B(`Besi Ø${F(v.d)} mm, ${F(v.s)} m`, 'btg', beli, 1), B('Kawat bendrat', 'kg', kg * (v.jn === 'rangka' ? .028 : .015)), ...upahBesi(kg, v.d, v.jn === 'rangka', v.al === 'alat')], fig: { t: 'potong', k: muat, L: v.L, s: v.s, n: beli },
      cek: !muat ? 'Potongan lebih panjang dari batang, jadi dihitung dengan sambungan. Panjang tumpang harus mengikuti gambar struktur.' : sisa >= .5 ? `Tiap batang tersisa ${F(sisa)} m. Sisa ini bisa dipakai untuk potongan pendek lain, misalnya sengkang.` : '' }; },
  rm: 'Berat = luas penampang × 7.850 kg/m³ × panjang. Batang = jumlah potong ÷ potongan utuh yang muat per batang, dibulatkan ke atas, lalu ditambah cadangan. Potongan yang lebih panjang dari batang ditambah tumpang 40 × diameter tiap sambungan.', sb: 'Berat jenis baja 7.850 kg/m³. Tumpang 40 × diameter adalah patokan umum, bukan hasil hitungan struktur. Kawat dan upah: ' + AHSP + ', kode 2.2.1.1.1–4, hal. 5336–5339. Upah manual untuk diameter 12 mm ke atas adalah pendekatan.' },
{ id: 'bekisting', n: 'Bekisting', g: 'Struktur', d: 'Luas cetakan beton dan kebutuhan plywood, papan, serta paku.',
  i: [['j', 'Elemen', '', 'kolom', [['kolom', 'Kolom (4 sisi)'], ['balok', 'Balok (bawah + 2 sisi)'], ['pelat', 'Pelat lantai (bawah)'], ['sloof', 'Sloof (2 sisi)']]], ['L', 'Panjang / tinggi elemen', 'm', 3.5, .1, 500], ['b', 'Lebar', 'm', .3, .05, 100], ['h', 'Tinggi penampang', 'm', .3, .05, 10], ['n', 'Jumlah elemen', 'bh', 8, 1, 999]],
  f(v) { const s = { kolom: 2 * (v.b + v.h), balok: v.b + 2 * v.h, pelat: v.b, sloof: 2 * v.h }[v.j], A = v.cu === 'luas' ? v.A : s * v.L * v.n, sl = v.j === 'sloof';
    return { h: [A, 'm²', 'Luas bidang yang bersentuhan dengan beton.'], w: [`Bekisting ${v.j}`, A, 'm²'], r: v.cu === 'luas' ? [] : [['Luas per elemen', s * v.L, 'm²']],
      l: sl ? [B('Papan kayu kelas III', 'm³', A * .018), B('Paku', 'kg', A * .3), B('Minyak bekisting', 'liter', A * .1), ...upah(A, [.52, .26, .026, .009], 'Tukang kayu')]
        : [B('Plywood bekisting', 'lbr', A * .127, 1), B('Balok kayu kelas II', 'm³', A * (v.j === 'balok' ? .00558 : .00465)), B('Dolken', 'btg', A * (v.j === 'pelat' ? 1.95 : .65), 1), B('Paku', 'kg', A * .4), B('Minyak bekisting', 'liter', A * .2), ...upah(A, [.66, .33, .033, .011], 'Tukang kayu')],
      fig: v.cu === 'luas' ? { t: 'denah', p: Math.sqrt(A * 1.5), l: Math.sqrt(A / 1.5) } : { t: 'balok', p: v.L, l: v.b, h: v.j === 'pelat' ? .12 : v.h, n: v.n, tegak: v.j === 'kolom' }, cek: 'Koefisien ini untuk bekisting tiga kali pakai.' } },
  rm: 'Keliling bidang cetak × panjang × jumlah.', sb: AHSP + ', kode 2.2.1.3.2–5, hal. 5348–5349.' },
{ id: 'pondasi', n: 'Pondasi batu belah', g: 'Struktur', d: 'Pasangan batu, batu kosong, pasir urug, dan galian untuk pondasi menerus.',
  i: [['p', 'Panjang total', 'm', 36, .5, 2000], ['a', 'Lebar atas', 'm', .3, .1, 5], ['b', 'Lebar bawah', 'm', .7, .1, 8], ['t', 'Tinggi pasangan', 'm', .7, .1, 6], ['k', 'Tebal batu kosong', 'm', .2, 0, 1], ['u', 'Tebal pasir urug', 'm', .05, 0, 1], ['g', 'Lebar galian', 'm', .9, .2, 10]],
  f(v, c) { const V = (v.a + v.b) / 2 * v.t * v.p, K = v.b * v.k * v.p, U = v.b * v.u * v.p, G = v.g * (v.t + v.k + v.u) * v.p;
    return { h: [V, 'm³', 'Volume pasangan batu belah 1 semen : 4 pasir.'], w: ['Pondasi batu belah 1:4', V, 'm³'], r: [['Batu kosong', K, 'm³'], ['Pasir urug', U, 'm³'], ['Galian tanah', G, 'm³']],
      l: [B('Batu belah', 'm³', V * 1.2 + K * 1.2), zak(V * 163, c), B('Pasir pasang', 'm³', V * .52), B('Pasir urug', 'm³', K * .432 + U * 1.2), ...upah(1, [V * 1.5 + K * .78, V * .5 + K * .39, K * .039, V * .15 + K * .013])],
      fig: { t: 'pondasi', ...v }, cek: v.g < v.b ? 'Lebar galian lebih kecil dari lebar bawah pondasi.' : 'Upah galian belum termasuk. Tambahkan lewat kalkulator Galian tanah.' } },
  rm: 'Pasangan = (lebar atas + lebar bawah) ÷ 2 × tinggi × panjang.', sb: AHSP + ', kode 2.2.2.1.1 dan 2.2.2.1.6, hal. 5378–5380. Faktor padat pasir urug 1,2: kode 1.3.1.2.' },
{ id: 'galian', n: 'Galian tanah', g: 'Struktur', d: 'Volume galian, tanah gembur, dan jumlah rit truk.',
  i: [['p', 'Panjang', 'm', 10, .1, 5000], ['l', 'Lebar', 'm', 6, .1, 5000], ['t', 'Kedalaman', 'm', .5, .05, 20], ['s', 'Faktor gembur', '%', 25, 0, 80], ['k', 'Kapasitas truk', 'm³', 4, 1, 30], ['r', 'Dibuang ke luar', '%', 100, 0, 100]],
  f(v) { const V = v.p * v.l * v.t, G = V * (1 + v.s / 100) * v.r / 100; return { h: [V, 'm³', `Tanah yang dibuang menjadi ${F(G)} m³ setelah mengembang.`], w: ['Galian tanah', V, 'm³'], r: [['Volume gembur dibuang', G, 'm³'], ['Angkutan', naik(G / v.k), 'rit']],
    l: [{ ...B('Upah galian tanah', 'm³', V), w: 1 }, { ...B(`Buang tanah, truk ${F(v.k)} m³`, 'rit', G / v.k, 1), w: 1 }], fig: { t: 'balok', p: v.p, l: v.l, h: v.t, n: 1 } } },
  rm: 'Panjang × lebar × kedalaman, lalu dikali faktor gembur.', sb: 'Geometri. Faktor gembur 25% adalah asumsi umum; tanah liat bisa lebih besar.' },
/* ---------- DINDING ---------- */
{ id: 'bata', n: 'Dinding bata merah', g: 'Dinding', d: 'Bata, semen, dan pasir untuk pasangan setengah bata.',
  i: [...dinding, ['m', 'Campuran spesi', '', '4', rasioSpesi], wst(0)], contoh: [['Kamar 3×4, tinggi 3', { p: 14, t: 3, b: 3.4 }], ['Pagar 20 m', { p: 20, t: 2, b: 0 }]],
  f(v, c) { const A = bersih(v), q = A * (1 + v.x / 100), k = v.m === '3' ? [14.37, .04] : [11.5, .043];
    return { h: [naik(q * 71.91), 'bata', `Untuk ${F(A)} m² dinding bersih.`], w: [`Dinding bata merah ½ bata 1:${v.m}`, A, 'm²'], r: [['Luas bersih', A, 'm²'], ['Semen', q * k[0], 'kg'], ['Pasir pasang', q * k[1], 'm³']],
      l: [B('Bata merah', 'bh', q * 71.91, 1), zak(q * k[0], c), B('Pasir pasang', 'm³', q * k[1]), ...upah(A, [.2, .1, .01, .0033])], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'bata' }, cek: salahBukaan(v) } },
  rm: 'Luas bersih × koefisien per m²: 71,91 bata; semen 11,50 kg dan pasir 0,043 m³ untuk 1:4.', sb: AHSP + ', kode 3.6.1.7–8, hal. 5471–5472.' },
{ id: 'hebel', n: 'Dinding bata ringan', g: 'Dinding', d: 'Bata ringan dan mortar perekat untuk tebal 7,5, 10, atau 20 cm.',
  i: [...dinding, ['m', 'Tebal', '', '10', [['7.5', '7,5 cm'], ['10', '10 cm'], ['20', '20 cm']]], ['s', 'Isi sak mortar', 'kg', 40, 5, 60], wst(0)],
  f(v) { const A = bersih(v), q = A * (1 + v.x / 100), m = { '7.5': 2.571, 10: 3.429, 20: 6.857 }[v.m], k = v.m === '20' ? [.25, .125, .0125, .0042] : [.1667, .0833, .0083, .0028];
    return { h: [naik(q * 8.75), 'bata ringan', `Ukuran 60×20 cm untuk ${F(A)} m².`], w: [`Dinding bata ringan ${v.m.replace('.', ',')} cm`, A, 'm²'], r: [['Luas bersih', A, 'm²'], ['Volume bata', q * 8.75 * .12 * v.m / 100, 'm³'], ['Mortar perekat', q * m, 'kg']],
      l: [B(`Bata ringan 60×20×${v.m.replace('.', ',')} cm`, 'bh', q * 8.75, 1), B(`Mortar perekat (sak ${F(v.s)} kg)`, 'sak', q * m / v.s, 1), ...upah(A, k)], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'hebel' }, cek: salahBukaan(v) } },
  rm: 'Luas bersih × 8,75 bata per m². Mortar 3,429 kg/m² untuk tebal 10 cm.', sb: AHSP + ', kode 3.6.4.1–3, hal. 5479–5480.' },
{ id: 'plester', n: 'Plester & acian', g: 'Dinding', d: 'Semen dan pasir untuk plester 15 mm plus acian.',
  i: [...dinding, ['s', 'Sisi yang diplester', '', '2', [['1', 'Satu sisi'], ['2', 'Dua sisi']]], ['m', 'Campuran', '', '4', [...rasioSpesi, ['5', '1 semen : 5 pasir']]], ['a', 'Acian', '', 'ya', [['ya', 'Pakai acian'], ['tidak', 'Tanpa acian']]], wst(0)],
  f(v, c) { const A = bersih(v) * v.s, q = A * (1 + v.x / 100), k = { 3: [7.776, .023], 4: [6.24, .024], 5: [5.184, .026] }[v.m], ac = v.a === 'ya';
    return { h: [A, 'm²', ac ? 'Luas plester dan acian.' : 'Luas plester.'], w: [`Plester 1:${v.m} tebal 15 mm${ac ? ' + acian' : ''}`, A, 'm²'], r: [['Semen plester', q * k[0], 'kg'], ['Semen acian', ac ? q * 3.25 : 0, 'kg'], ['Pasir pasang', q * k[1], 'm³']],
      l: [zak(q * (k[0] + (ac ? 3.25 : 0)), c), B('Pasir pasang', 'm³', q * k[1]), ...upah(A * (ac ? 2 : 1), [.2, .1, .01, .0033])], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'polos' }, cek: salahBukaan(v) } },
  rm: 'Luas bersih × jumlah sisi × koefisien. Untuk 1:4: semen 6,24 kg dan pasir 0,024 m³ per m². Acian 3,25 kg semen per m².', sb: AHSP + ', kode 3.7.3–5 dan 3.7.8, hal. 5482–5485.' },
{ id: 'partisi', n: 'Partisi gypsum', g: 'Dinding', d: 'Papan dua sisi, rangka, peredam, dan compound.',
  i: [...dinding, ['j', 'Jarak rangka tegak', 'cm', 60, 20, 120], ['s', 'Panjang batang rangka', 'm', 3, 1, 6], ['k', 'Peredam rockwool', '', 'ya', [['ya', 'Pakai'], ['tidak', 'Tanpa']]]],
  f(v) { const A = bersih(v), n = naik(v.p * 100 / v.j) + 1; return { h: [naik(A * .739), 'lembar', 'Papan 120×240 cm tebal 12 mm, dua sisi.'], w: ['Partisi gypsum dua sisi', A, 'm²'], r: [['Luas bersih', A, 'm²'], ['Rangka tegak', n, 'bh'], ['Rel atas + bawah', v.p * 2, 'm']],
    l: [B('Gypsum 12 mm 120×240 cm', 'lbr', A * .739, 1), B(`Rangka metal stud ${F(v.s)} m`, 'btg', batangUtuh(n, v.t, v.s) || n * v.t / v.s, 1), B(`Rel metal track ${F(v.s)} m`, 'btg', v.p * 2 / v.s, 1), ...(v.k === 'ya' ? [B('Rockwool 50 mm', 'm²', A * 1.1)] : []), B('Sekrup gypsum', 'kg', A * .05), B('Compound', 'kg', A * .106), ...upah(A, [.2, .1, .01, .0033], 'Tukang kayu')], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'stud', j: v.j / 100 }, cek: salahBukaan(v) || 'Penguat di sekitar pintu belum dihitung.' } },
  rm: 'Luas bersih × 0,739 lembar. Rangka tegak = panjang ÷ jarak + 1, dibeli sesuai potongan utuh yang muat per batang.', sb: AHSP + ', kode 3.6.6.1, hal. 5481. Jumlah rangka dari geometri; upah pemasangan rangka belum termasuk.' },
{ id: 'kdinding', n: 'Keramik dinding', g: 'Dinding', d: 'Keramik dan perekat semen untuk kamar mandi atau dapur.',
  i: [['p', 'Keliling bidang', 'm', 7, .1, 500], ['t', 'Tinggi keramik', 'm', 2.1, .1, 20], ['b', 'Bukaan', 'm²', 1.5, 0, 500], ['a', 'Lebar keramik', 'cm', 30, 5, 200], ['c', 'Tinggi keping', 'cm', 60, 5, 320], ['s', 'Isi per dus', 'keping', 6, 1, 100], wst(10)],
  f(v, c) { const A = bersih(v), k = naik(A * (1 + v.x / 100) / (v.a * v.c / 1e4)); return { h: [naik(k / v.s), 'dus', `${k} keping termasuk cadangan ${F(v.x)}%.`], w: [`Keramik dinding ${F(v.a)}×${F(v.c)} cm`, A, 'm²'], r: [['Luas bersih', A, 'm²'], ['Keping', k, 'bh']],
    l: [B(`Keramik dinding ${F(v.a)}×${F(v.c)} cm (${F(v.s)}/dus)`, 'dus', k / v.s, 1), zak(A * 9.3, c), B('Pasir pasang', 'm³', A * .018), B('Semen nat / warna', 'kg', A * 1.94), ...upah(A, [.4, .2, .02, .007])], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'keramik', a: v.a / 100, c: v.c / 100 }, cek: salahBukaan(v) } },
  rm: 'Luas bersih × (1 + cadangan) ÷ luas satu keping, dibulatkan ke dus.', sb: AHSP + ', kode 3.10.1.4 (keramik 20×20), hal. 5548. Untuk ukuran lain semen, pasir, dan upah dipakai sebagai pendekatan; keramik besar butuh nat lebih sedikit.' },
{ id: 'wallpaper', n: 'Wallpaper', g: 'Dinding', d: 'Jumlah roll dihitung dari potongan tegak, bukan luas.',
  i: [['p', 'Panjang dinding', 'm', 8, .1, 200], ['t', 'Tinggi dinding', 'm', 2.8, .1, 10], ['a', 'Lebar roll', 'm', .53, .3, 2], ['r', 'Panjang roll', 'm', 10, 2, 60], ['u', 'Pengulangan motif', 'cm', 0, 0, 150]],
  f(v) { const u = v.u / 100, pj = v.t + .1, pot = u ? naik(pj / u) * u : pj, n = naik(v.p / v.a), k = Math.floor(v.r / pot + 1e-9); return { h: [k ? naik(n / k) : 0, 'roll', k ? `${n} lembar tegak, ${k} lembar per roll.` : ''], w: ['Wallpaper', v.p * v.t, 'm²'], r: [['Lembar tegak', n, 'bh'], ['Panjang potong', pot, 'm']],
    l: [B(`Wallpaper ${F(v.a)}×${F(v.r)} m`, 'roll', k ? n / k : 0, 1), B('Lem wallpaper', 'kg', v.p * v.t * .25), ...upah(v.p * v.t, [.35, .175, .018, .006], 'Tukang')], fig: { t: 'dinding', p: v.p, h: v.t, b: 0, m: 'stud', j: v.a }, cek: k ? '' : 'Satu roll lebih pendek dari tinggi dinding.' } },
  rm: 'Lembar = panjang ÷ lebar roll. Tiap lembar = tinggi + 10 cm, dibulatkan ke pengulangan motif.', sb: 'Geometri. Lem dan upah: ' + AHSP + ', kode 3.10.5.1, hal. 5555.' },
{ id: 'panel', n: 'Panel dinding', g: 'Dinding', d: 'Panel WPC, wainscoting, atau kisi modular.',
  i: [['p', 'Panjang dinding', 'm', 4, .1, 200], ['t', 'Tinggi dinding', 'm', 2.8, .1, 20], ['a', 'Lebar efektif panel', 'cm', 16, 2, 300], ['r', 'Panjang panel', 'm', 2.9, .2, 6], wst(5)],
  f(v) { const n = naik(v.p * 100 / v.a), k = v.r >= v.t ? Math.floor(v.r / v.t + 1e-9) : 0, q = k ? naik(n / k) : n * v.t / v.r; return { h: [naik(q * (1 + v.x / 100)), 'panel', `${n} jalur sepanjang dinding.`], w: ['Panel dinding dekoratif', v.p * v.t, 'm²'], r: [['Luas', v.p * v.t, 'm²'], ['Jalur', n, 'bh']], l: [B(`Panel dinding ${F(v.a)} cm × ${F(v.r)} m`, 'btg', q * (1 + v.x / 100), 1)], fig: { t: 'dinding', p: v.p, h: v.t, b: 0, m: 'stud', j: v.a / 100 }, cek: k ? 'Upah pasang belum termasuk.' : 'Panel lebih pendek dari dinding, jadi akan ada sambungan.' } },
  rm: 'Panjang dinding ÷ lebar efektif, lalu dikali kebutuhan panjang tiap jalur.', sb: 'Geometri.' },
/* ---------- LANTAI ---------- */
{ id: 'lantai', n: 'Lantai keramik / granit', g: 'Lantai', d: 'Jumlah dus dengan pratinjau pola pasang.',
  i: [['p', 'Panjang ruang', 'm', 5, .1, 500], ['l', 'Lebar ruang', 'm', 4, .1, 500], ['a', 'Lebar keping', 'cm', 60, 5, 200], ['c', 'Panjang keping', 'cm', 60, 5, 320], ['s', 'Isi per dus', 'keping', 4, 1, 100], ['o', 'Pola pasang', '', 'lurus', [['lurus', 'Lurus'], ['bata', 'Susun bata'], ['diagonal', 'Diagonal 45°'], ['herring', 'Herringbone']]], wst(7)],
  contoh: [['60×60', { a: 60, c: 60, s: 4, o: 'lurus', x: 7 }], ['20×120 susun bata', { a: 20, c: 120, s: 5, o: 'bata', x: 10 }], ['Herringbone 10×60', { a: 10, c: 60, s: 20, o: 'herring', x: 15 }]],
  f(v, c) { const A = v.p * v.l, k = naik(A * (1 + v.x / 100) / (v.a * v.c / 1e4)), s = { lurus: 5, bata: 10, diagonal: 15, herring: 15 }[v.o]; return { h: [naik(k / v.s), 'dus', `${k} keping termasuk cadangan ${F(v.x)}%.`], w: [`Lantai ${F(v.a)}×${F(v.c)} cm`, A, 'm²'], r: [['Luas lantai', A, 'm²'], ['Keping terbeli', naik(k / v.s) * v.s, 'bh'], ['Luas terbeli', naik(k / v.s) * v.s * v.a * v.c / 1e4, 'm²']],
    l: [B(`Keramik lantai ${F(v.a)}×${F(v.c)} cm (${F(v.s)}/dus)`, 'dus', k / v.s, 1), zak(A * 13.632, c), B('Pasir pasang', 'm³', A * .027), B('Semen nat / warna', 'kg', A * 1.5), ...upah(A, v.a >= 60 && v.c >= 60 ? [.25, .0833, .0083, .0028] : v.a <= 30 && v.c <= 30 ? [.1429, .0714, .0071, .0024] : [.1538, .0769, .0077, .0026])], fig: { t: 'lantai', p: v.p, l: v.l, a: v.a / 100, c: v.c / 100, o: v.o }, cek: v.x < s ? `Untuk pola ini cadangan yang lazim sekitar ${s}%.` : '' } },
  rm: 'Luas × (1 + cadangan) ÷ luas satu keping, dibulatkan ke keping lalu ke dus.', sb: AHSP + ', kode 3.9.8.4–6 (30×30, 30×60, 40×40), hal. 5530–5532, dan 3.9.4.3 (60×60), hal. 5514. Ukuran lain memakai angka terdekat. Cadangan per pola adalah kebiasaan lapangan.' },
{ id: 'perekat', n: 'Perekat & nat', g: 'Lantai', d: 'Semen instan dan pengisi nat dari ukuran keramik.',
  i: [['L', 'Luas', 'm²', 20, .1, 9999], ['k', 'Pakai perekat', 'kg/m²', 5, 1, 20], ['s', 'Isi sak perekat', 'kg', 25, 5, 50], ['a', 'Lebar keping', 'mm', 600, 20, 3000], ['c', 'Panjang keping', 'mm', 600, 20, 3000], ['t', 'Tebal keping', 'mm', 9, 3, 40], ['n', 'Lebar nat', 'mm', 2, 1, 20], wst(10)],
  f(v) { const p = v.L * v.k * (1 + v.x / 100), g = (v.a + v.c) / (v.a * v.c) * v.t * v.n * 1.6 * v.L * (1 + v.x / 100); return { h: [naik(p / v.s), 'sak', `Perekat ${F(p)} kg dan nat ${F(g)} kg.`], w: ['Perekat dan nat keramik', v.L, 'm²'], r: [['Perekat', p, 'kg'], ['Pengisi nat', g, 'kg']], l: [B(`Perekat keramik (sak ${F(v.s)} kg)`, 'sak', p / v.s, 1), B('Pengisi nat', 'kg', g, 1)], fig: { t: 'lantai', p: 3, l: 2, a: v.a / 1000, c: v.c / 1000, o: 'lurus' }, cek: 'Jangan digabung dengan semen dan pasir dari kalkulator lantai. Pilih salah satu cara pasang.' } },
  rm: 'Nat = (A + B) ÷ (A × B) × tebal × lebar nat × 1,6 kg/liter.', sb: 'Geometri. Daya sebar perekat harus dicocokkan dengan kemasan produk.' },
{ id: 'vinyl', n: 'Vinyl / SPC / parket', g: 'Lantai', d: 'Jumlah dus dari luas per dus di label produk.',
  i: [['p', 'Panjang ruang', 'm', 4, .1, 500], ['l', 'Lebar ruang', 'm', 3.5, .1, 500], ['s', 'Isi per dus', 'm²', 2.23, .1, 20], ['u', 'Alas (underlay)', '', 'ya', [['ya', 'Pakai'], ['tidak', 'Tanpa']]], wst(8)],
  f(v) { const A = v.p * v.l, q = A * (1 + v.x / 100); return { h: [naik(q / v.s), 'dus', `Menutup ${F(q)} m² termasuk cadangan.`], w: ['Lantai vinyl / SPC', A, 'm²'], r: [['Luas lantai', A, 'm²'], ['Luas terbeli', naik(q / v.s) * v.s, 'm²']], l: [B(`Vinyl / SPC (${F(v.s)} m²/dus)`, 'dus', q / v.s, 1), ...(v.u === 'ya' ? [B('Underlay', 'm²', A)] : [])], fig: { t: 'lantai', p: v.p, l: v.l, a: .18, c: 1.22, o: 'bata' }, cek: 'Upah pasang belum termasuk.' } },
  rm: 'Luas × (1 + cadangan) ÷ luas per dus.', sb: 'Geometri. Isi dus mengikuti label produk.' },
{ id: 'plint', n: 'Plint lantai', g: 'Lantai', d: 'Panjang plint setelah dikurangi pintu.',
  jika: { p: ['cu', 'pl'], l: ['cu', 'pl'], d: ['cu', 'pl'], M: ['cu', 'lari'] },
  i: [['cu', 'Cara ukur', '', 'pl', [['pl', 'Panjang × lebar ruang'], ['lari', 'Meter lari (m¹)']]], ['p', 'Panjang ruang', 'm', 5, .1, 500], ['l', 'Lebar ruang', 'm', 4, .1, 500], ['d', 'Total lebar pintu', 'm', .9, 0, 100], ['M', 'Meter lari bersih, tanpa pintu', 'm¹', 17.1, .1, 1e5], ['bh', 'Bahan plint', '', 'lain', [['lain', 'Kayu, SPC, lainnya'], ['keramik', 'Keramik / granit']]], ['s', 'Panjang per batang', 'm', 2.4, .1, 6], wst(8)],
  f(v, c) { const kr = v.bh === 'keramik', ku = v.s <= .2 ? [.0571, .0286, .0029, .001] : v.s <= .3 ? [.0625, .0313, .0031, .001] : v.s <= .4 ? [.0667, .0333, .0033, .0011] : [.0714, .0357, .0036, .0012], lari = v.cu === 'lari', L = lari ? v.M : Math.max(0, 2 * (v.p + v.l) - v.d); return { h: [naik(L * (1 + v.x / 100) / v.s), 'batang', `${F(L)} m¹ plint terpasang.`], w: ['Plint lantai', L, 'm¹'], r: [...(lari ? [] : [['Keliling', 2 * (v.p + v.l), 'm']]), ['Panjang bersih', L, 'm¹'], ['Panjang terbeli', naik(L * (1 + v.x / 100) / v.s) * v.s, 'm¹']], l: [B(`Plint ${kr ? 'keramik ' : ''}${F(v.s)} m`, 'btg', L * (1 + v.x / 100) / v.s, 1), ...(kr ? [zak(L * 1.704, c), B('Pasir pasang', 'm³', L * .003), B('Semen nat / warna', 'kg', L * .188), ...upah(L, ku)] : [])], fig: lari ? { t: 'plint', L } : { t: 'denah', p: v.p, l: v.l, d: v.d }, cek: kr ? (v.s > .6 ? 'Panjang batang lebih dari 0,6 m. Plint keramik biasanya 0,3–0,6 m, jadi sesuaikan panjangnya.' : '') : 'Upah pasang belum termasuk.' } },
  rm: 'Keliling ruang − lebar pintu, atau meter lari yang diisi langsung, ditambah cadangan.', sb: 'Geometri. Semen, pasir, dan upah plint keramik: ' + AHSP + ', kode 3.9.8.17–20, hal. 5538–5539.' },
{ id: 'screed', n: 'Screed lantai', g: 'Lantai', d: 'Semen dan pasir untuk lapis perata.',
  i: [['p', 'Panjang', 'm', 5, .1, 500], ['l', 'Lebar', 'm', 4, .1, 500], ['t', 'Tebal rata-rata', 'cm', 3, .5, 15], ['m', 'Campuran', '', '4', rasioSpesi], wst(5)],
  f(v, c) { const A = v.p * v.l, V = A * v.t / 100, q = V * (1 + v.x / 100), k = v.m === '3' ? [518.4, 1.533] : [416, 1.6]; return { h: [V, 'm³', `Luas ${F(A)} m², tebal ${F(v.t)} cm.`], w: [`Screed 1:${v.m} tebal ${F(v.t)} cm`, A, 'm²'], r: [['Semen', q * k[0], 'kg'], ['Pasir', q * k[1], 'm³']], l: [zak(q * k[0], c), B('Pasir pasang', 'm³', q * k[1])], fig: { t: 'balok', p: v.p, l: v.l, h: v.t / 100, n: 1 }, cek: 'Upah pasang belum termasuk.' } },
  rm: 'Volume × kebutuhan per m³ adukan, diturunkan dari koefisien plester 15 mm.', sb: 'Turunan dari ' + AHSP + ', kode 3.7.3–4, hal. 5482–5483. Bukan kode khusus screed.' },
{ id: 'paving', n: 'Paving block', g: 'Lantai', d: 'Jumlah paving dan pasir alas untuk halaman atau carport.',
  i: [['L', 'Luas area', 'm²', 40, .5, 99999], ['a', 'Lebar paving', 'cm', 10.5, 5, 60], ['c', 'Panjang paving', 'cm', 21, 5, 60], ['t', 'Tebal pasir alas', 'cm', 5, 0, 20], wst(5)],
  f(v) { const n = v.L * (1 + v.x / 100) / (v.a * v.c / 1e4); return { h: [naik(n), 'paving', `${F(1e4 / (v.a * v.c), 1)} buah per m².`], w: ['Paving block', v.L, 'm²'], r: [['Pasir alas lepas', v.L * v.t / 100 * 1.2, 'm³']], l: [B(`Paving ${F(v.a)}×${F(v.c)} cm`, 'bh', n, 1), B('Pasir urug', 'm³', v.L * v.t / 100 * 1.2)], fig: { t: 'lantai', p: 2.4, l: 1.6, a: v.a / 100, c: v.c / 100, o: 'herring' }, cek: 'Kanstin dan upah pasang belum termasuk.' } },
  rm: 'Luas × (1 + cadangan) ÷ luas satu paving.', sb: 'Geometri. Faktor padat pasir 1,2 adalah asumsi.' },
{ id: 'waterproof', n: 'Waterproofing', g: 'Lantai', d: 'Bahan pelapis untuk lantai plus naikan di dinding.',
  i: [['p', 'Panjang', 'm', 2.5, .1, 500], ['l', 'Lebar', 'm', 1.8, .1, 500], ['u', 'Naikan ke dinding', 'cm', 30, 0, 300], ['k', 'Pemakaian bahan', 'kg/m²', 1.389, .2, 6], ['s', 'Isi kemasan', 'kg', 4, .5, 50]],
  f(v) { const A = v.p * v.l + keliling(v) * v.u / 100, q = A * v.k; return { h: [A, 'm²', `${F(q)} kg bahan pelapis.`], w: ['Waterproofing lapis coating', A, 'm²'], r: [['Lantai', v.p * v.l, 'm²'], ['Naikan dinding', A - v.p * v.l, 'm²'], ['Bahan', q, 'kg']], l: [B(`Waterproofing coating (${F(v.s)} kg)`, 'kemasan', q / v.s, 1), ...upah(A, [.1, .1, .01, .0033], 'Tukang cat')], fig: { t: 'denah', p: v.p, l: v.l, d: 0 } } },
  rm: 'Luas lantai + keliling × tinggi naikan.', sb: AHSP + ', kode 3.4.2–4 (1,389 kg/m²), hal. 5458–5459. Cocokkan dengan lembar data produk.' },
/* ---------- PLAFON & ATAP ---------- */
{ id: 'plafon', n: 'Plafon gypsum', g: 'Plafon & atap', d: 'Gypsum, rangka hollow, list, dan sekrup.',
  i: [['p', 'Panjang ruang', 'm', 5, .1, 500], ['l', 'Lebar ruang', 'm', 4, .1, 500], ['k', 'Rangka hollow', 'm/m²', 4, 1, 10], ['s', 'Panjang batang hollow', 'm', 4, 1, 6], ['i', 'List gypsum', '', 'ya', [['ya', 'Pakai'], ['tidak', 'Tanpa']]]],
  f(v) { const A = v.p * v.l, L = v.i === 'ya' ? keliling(v) : 0; return { h: [naik(A * .364), 'lembar', 'Gypsum 9 mm ukuran 120×240 cm.'], w: ['Plafon gypsum + rangka hollow', A, 'm²'], r: [['Luas plafon', A, 'm²'], ['Hollow', A * v.k, 'm'], ['List', L, 'm']],
    l: [B('Gypsum 9 mm 120×240 cm', 'lbr', A * .364, 1), B(`Hollow galvanis 40×40, ${F(v.s)} m`, 'btg', A * v.k / v.s, 1), B('Sekrup gypsum', 'kg', A * .11), ...(L ? [B('List gypsum', 'm', L * 1.1)] : []), ...upah(1, [A * .1 + L * .025, A * .05 + L * .025, A * .005 + L * .0025, A * .0017 + L * .0008], 'Tukang kayu'), ...upah(A, [.35, .35, .035, .0117], 'Tukang besi')], fig: { t: 'denah', p: v.p, l: v.l, d: 0, grid: .6 }, cek: 'Gantungan rangka belum dihitung.' } },
  rm: 'Luas × 0,364 lembar, sekrup 0,11 kg, dan hollow 4 m per m² (modul 60×60).', sb: AHSP + ', kode 3.5.2.1, 3.5.2.6, dan 3.5.3.1, hal. 5461–5467.' },
{ id: 'atap', n: 'Atap miring', g: 'Plafon & atap', d: 'Luas bidang miring, penutup, nok, dan talang.',
  i: [['p', 'Panjang bangunan', 'm', 9, 1, 300], ['l', 'Lebar bangunan', 'm', 6, 1, 300], ['o', 'Overstek', 'm', .8, 0, 5], ['s', 'Sudut atap', '°', 30, 3, 70], ['j', 'Bentuk', '', 'pelana', [['pelana', 'Pelana'], ['limas', 'Limas']]], ['k', 'Penutup per m²', 'bh', 10, .1, 60], wst(5)],
  f(v) { const a = v.s * Math.PI / 180, bebas = v.cu === 'luas', P = Math.max(v.p, v.l) + 2 * v.o, Q = Math.min(v.p, v.l) + 2 * v.o, A = (bebas ? v.A : P * Q) / Math.cos(a), t = Q / 2 * Math.tan(a), nok = bebas ? v.N : v.j === 'pelana' ? P : P - Q + 4 * Math.sqrt(2 * (Q / 2) ** 2 + t * t), tl = bebas ? v.T : v.j === 'pelana' ? 2 * P : 2 * (P + Q);
    return { h: [A, 'm²', bebas ? `Luas bidang miring dari denah ${F(v.A)} m².` : `Tinggi atap ${F(t)} m dari garis talang.`], w: [bebas ? 'Penutup atap' : `Penutup atap ${v.j}`, A, 'm²'], r: [['Penutup atap', naik(A * v.k * (1 + v.x / 100)), 'bh'], [!bebas && v.j === 'pelana' ? 'Nok' : 'Nok + jurai', nok, 'm'], ['Talang', tl, 'm']], l: [B('Penutup atap (genteng/lembar)', 'bh', A * v.k * (1 + v.x / 100), 1), B('Nok', 'm', nok * 1.05), B('Talang', 'm', tl * 1.05), B('Rangka baja ringan terpasang', 'm²', A)], fig: bebas ? { t: 'denah', p: Math.sqrt(v.A * 1.5), l: Math.sqrt(v.A / 1.5) } : { t: 'atap', P, Q, s: v.s, j: v.j }, cek: v.s < 25 ? 'Sudut di bawah 25° umumnya terlalu landai untuk genteng. Cek syarat produk.' : 'Upah pasang penutup belum termasuk.' } },
  rm: 'Luas denah termasuk overstek ÷ cos sudut. Limas dengan sudut sama di semua sisi memberi luas yang sama.', sb: 'Geometri. Jumlah penutup per m² diambil dari katalog produk.' },
/* ---------- FINISHING ---------- */
{ id: 'cat', n: 'Cat tembok', g: 'Finishing', d: 'Cat dasar dan cat penutup untuk interior atau eksterior.',
  i: [...dinding, ['s', 'Sisi yang dicat', '', '1', [['1', 'Satu sisi'], ['2', 'Dua sisi']]], ['m', 'Lokasi', '', 'interior', [['interior', 'Interior'], ['eksterior', 'Eksterior']]], ['k', 'Isi kemasan cat', 'kg', 5, 1, 30]],
  f(v) { const A = bersih(v) * v.s, e = v.m === 'eksterior'; return { h: [naik(A * .26 / v.k), 'kemasan', `${F(A * .26)} kg cat penutup untuk ${F(A)} m², dua lapis.`], w: [`Cat ${v.m} 1 dasar + 2 penutup`, A, 'm²'], r: [['Luas dicat', A, 'm²'], ['Cat dasar', A * .1, 'kg'], ['Cat penutup', A * .26, 'kg']], l: [B('Cat dasar tembok', 'kg', A * .1), B(`Cat tembok ${v.m} (${F(v.k)} kg)`, 'kemasan', A * .26 / v.k, 1), ...upah(A, e ? [.0769, .0769, .0077, .0026] : [.0667, .0667, .0067, .0022], 'Tukang cat')], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'polos' }, cek: salahBukaan(v) } },
  rm: 'Luas × 0,10 kg cat dasar dan 0,26 kg cat penutup.', sb: AHSP + ', kode 3.8.10.1–2, hal. 5493–5494.' },
{ id: 'catplafon', n: 'Cat plafon', g: 'Finishing', d: 'Cat dasar dan penutup untuk plafon.',
  i: [['p', 'Panjang ruang', 'm', 5, .1, 500], ['l', 'Lebar ruang', 'm', 4, .1, 500], ['k', 'Isi kemasan cat', 'kg', 5, 1, 30]],
  f(v) { const A = v.p * v.l; return { h: [A * .18, 'kg', `Cat penutup untuk ${F(A)} m².`], w: ['Cat plafon', A, 'm²'], r: [['Cat dasar', A * .12, 'kg'], ['Kemasan', naik(A * .18 / v.k), 'bh']], l: [B('Cat dasar plafon', 'kg', A * .12), B(`Cat plafon (${F(v.k)} kg)`, 'kemasan', A * .18 / v.k, 1), ...upah(A, [.0625, .0625, .0063, .0021], 'Tukang cat')], fig: { t: 'denah', p: v.p, l: v.l, d: 0 } } },
  rm: 'Luas × 0,12 kg cat dasar dan 0,18 kg cat penutup.', sb: AHSP + ', kode 3.8.20.1, hal. 5499.' },
{ id: 'hpl', n: 'HPL', g: 'Finishing', d: 'Lembar HPL, lem, edging, dan multipleks untuk lemari, meja, atau panel.',
  jika: { p: ['cu', 'pl'], l: ['cu', 'pl'], n: ['cu', 'pl'], ed: ['cu', 'pl'], A: ['cu', 'luas'], E: ['cu', 'luas'] },
  i: [['cu', 'Cara ukur', '', 'pl', [['pl', 'Ukuran potongan'], ['luas', 'Langsung luas (m²)']]], ['p', 'Panjang potongan', 'cm', 200, 1, 1000], ['l', 'Lebar potongan', 'cm', 60, 1, 1000], ['n', 'Jumlah potongan', 'bh', 4, 1, 9999], ['A', 'Luas bidang', 'm²', 4.8, .01, 1e5], ['si', 'Sisi yang dilapisi', '', '1', [['1', 'Satu sisi'], ['2', 'Dua sisi']]], ['mo', 'Arah motif', '', 'searah', [['searah', 'Searah panjang'], ['bebas', 'Bebas diputar']]],
    ['b', 'Multipleks', '', 'tanpa', [['tanpa', 'Sudah ada'], ...['9', '12', '15', '18'].map(x => [x, x + ' mm'])]], ['ed', 'Edging', '', 'keliling', [['keliling', 'Keliling'], ['satu', 'Satu sisi panjang'], ['tanpa', 'Tanpa']]], ['E', 'Panjang edging', 'm', 20, 0, 1e5],
    ['sw', 'Lebar lembar', 'cm', 122, 30, 250], ['sh', 'Panjang lembar', 'cm', 244, 60, 500], ['g', 'Celah potong', 'cm', .5, 0, 3], ['k', 'Pemakaian lem', 'kg/m²', .35, .05, 2], ['s', 'Isi kemasan lem', 'kg', 2.5, .05, 25], wst(10)],
  contoh: [['Pintu lemari 60×200, 4 bh', { cu: 'pl', p: 200, l: 60, n: 4 }], ['Meja 120×60, 2 bh', { cu: 'pl', p: 120, l: 60, n: 2 }], ['Rak 80×30, 12 bh', { cu: 'pl', p: 80, l: 30, n: 12, si: '2' }]],
  f(v) { const luas = v.cu === 'luas', S = v.sw * v.sh / 1e4, si = +v.si, A1 = luas ? v.A : v.p * v.l * v.n / 1e4, A = A1 * si, c = 1 + v.x / 100, tata = luas ? [] : susun(v.sw, v.sh, v.l, v.p, v.g, v.mo === 'bebas'), k = tata.length;
    /* yang terbesar antara potongan utuh per lembar dan luas + cadangan */
    const beli = (n, a) => Math.max(k ? naik(n / k) : 0, naik(a * c / S)), h = beli(v.n * si, A), m = beli(v.n, A1), ed = luas ? v.E : v.ed === 'keliling' ? 2 * (v.p + v.l) * v.n / 100 : v.ed === 'satu' ? v.p * v.n / 100 : 0, bd = v.b !== 'tanpa';
    return { h: [h, 'lembar', luas ? `Untuk ${F(A)} m², termasuk cadangan ${F(v.x)}%.` : k ? `Satu lembar cukup untuk ${k} potongan.${h > naik(v.n * si / k) ? ` Pasnya ${naik(v.n * si / k)} lembar, sisanya cadangan ${F(v.x)}%.` : ''}` : 'Potongan lebih besar dari lembar, dihitung dari luas.'], w: ['Pelapisan HPL', A, 'm²'],
      r: [['Luas dilapisi', A, 'm²'], ['Luas HPL terbeli', h * S, 'm²'], ['Terpakai', A / (h * S) * 100, '%'], ['Lem', A * v.k, 'kg'], ['Edging', ed, 'm']],
      l: [B(`HPL ${F(v.sw)}×${F(v.sh)} cm`, 'lbr', h, 1), B(`Lem kontak HPL (${F(v.s)} kg)`, 'kemasan', A * v.k / v.s, 1), ...(bd ? [B(`Multipleks ${v.b} mm ${F(v.sw)}×${F(v.sh)} cm`, 'lbr', m, 1)] : []), B('Edging PVC', 'm', ed * 1.05)],
      fig: luas ? { t: 'dinding', p: Math.sqrt(A1 * 1.5), h: Math.sqrt(A1 / 1.5), b: 0, m: 'polos', luas: A1 } : { t: 'lembar', W: v.sw, H: v.sh, o: tata, n: h },
      cek: (!luas && !k ? 'Perlu sambungan. Tentukan letak garis sambungnya sebelum membeli. ' : '') + 'Upah pasang belum termasuk.' } },
  rm: 'Potongan utuh disusun di satu lembar dengan celah gergaji. Jumlah lembar diambil yang terbesar antara hasil susunan dan luas + cadangan. Edging ditambah 5%.', sb: 'Geometri. Ukuran lembar 122×244 cm lazim di pasaran. Pemakaian lem 0,35 kg/m² (dua permukaan) adalah asumsi, cocokkan dengan kemasan. AHSP 2026 tidak memuat pemasangan HPL saja; yang ada panel formika dengan rangka kayu (kode 3.14.2).' },
{ id: 'gorden', n: 'Gorden', g: 'Finishing', d: 'Panjang kain dengan kerutan dan lipatan.',
  i: [['p', 'Lebar rel', 'm', 3, .2, 50], ['t', 'Tinggi jadi', 'm', 2.7, .2, 10], ['k', 'Kerutan', '×', 2.5, 1, 4], ['a', 'Lebar kain', 'm', 1.4, .5, 4], ['h', 'Lipatan atas + bawah', 'cm', 30, 0, 100]],
  f(v) { const W = v.p * v.k, T = v.t + v.h / 100, mel = v.a >= T, n = naik(W / v.a), q = mel ? W : n * T; return { h: [q, 'm kain', mel ? 'Kain dipasang melebar, tanpa sambungan tegak.' : `${n} lembar tegak × ${F(T)} m.`], w: ['Gorden', v.p * v.t, 'm²'], r: [['Lebar setelah kerut', W, 'm']], l: [B(`Kain gorden lebar ${F(v.a)} m`, 'm', q), B('Rel gorden', 'm', v.p)], fig: { t: 'dinding', p: v.p, h: v.t, b: 0, m: 'stud', j: v.p / Math.max(4, Math.min(30, n * 4)) }, cek: 'Ongkos jahit belum termasuk.' } },
  rm: 'Lebar rel × kerutan ÷ lebar kain, lalu dikali tinggi + lipatan.', sb: 'Geometri.' },
{ id: 'kaca', n: 'Kaca & partisi kaca', g: 'Finishing', d: 'Luas dan berat kaca.',
  i: [['p', 'Lebar', 'm', 1.2, .05, 50], ['t', 'Tinggi', 'm', 2.1, .05, 20], ['n', 'Jumlah lembar', 'bh', 2, 1, 999], ['d', 'Tebal', 'mm', 10, 3, 25]],
  f(v) { const A = v.p * v.t * v.n; return { h: [A, 'm²', v.cu === 'luas' ? `Berat total ${F(A * v.d * 2.5)} kg.` : `${F(v.p * v.t * v.d * 2.5)} kg per lembar.`], w: [`Kaca ${F(v.d)} mm`, A, 'm²'], r: [['Berat total', A * v.d * 2.5, 'kg'], ...(v.cu === 'luas' ? [] : [['Keliling sealant', 2 * (v.p + v.t) * v.n, 'm']])], l: [B(`Kaca ${F(v.d)} mm`, 'm²', A)], fig: { t: 'dinding', p: v.p, h: v.t, b: 0, m: 'polos' }, cek: 'Tebal kaca harus dicek terhadap beban angin dan cara jepit.' } },
  rm: 'Berat = luas × tebal × 2,5 kg/m² per mm.', sb: 'Berat jenis kaca 2.500 kg/m³.' },
{ id: 'railing', n: 'Railing', g: 'Finishing', d: 'Jumlah jari-jari agar celah tidak melebihi batas.',
  i: [['p', 'Panjang railing', 'm', 3, .2, 500], ['t', 'Tinggi', 'm', 1, .5, 3], ['g', 'Celah maksimum', 'mm', 100, 30, 300], ['d', 'Tebal jari-jari', 'mm', 16, 5, 100]],
  f(v) { const L = v.p * 1000, n = Math.max(0, naik((L - v.g) / (v.g + v.d))), g = (L - n * v.d) / (n + 1); return { h: [n, 'jari-jari', `Celah sebenarnya ${F(g, 1)} mm.`], w: ['Railing', v.p, 'm'], r: [['Panjang jari-jari', n * v.t, 'm'], ['Jarak as ke as', g + v.d, 'mm']], l: [B(`Jari-jari railing ${F(v.d)} mm`, 'm', n * v.t), B('Pegangan + rel bawah', 'm', v.p * 2)], fig: { t: 'dinding', p: v.p, h: v.t, b: 0, m: 'stud', j: (g + v.d) / 1000 }, cek: 'Tiang utama dan sambungan belum dihitung.' } },
  rm: 'Jumlah = (panjang − celah) ÷ (celah + tebal), dibulatkan ke atas.', sb: 'Geometri. Celah 100 mm lazim dipakai untuk keamanan anak.' },
/* ---------- UTILITAS ---------- */
{ id: 'ac', n: 'Kapasitas AC', g: 'Utilitas', d: 'Beban pendinginan ruang dan pilihan PK.',
  i: [['p', 'Panjang ruang', 'm', 4, .5, 60], ['l', 'Lebar ruang', 'm', 3, .5, 60], ['t', 'Tinggi plafon', 'm', 3, 2, 10], ['k', 'Beban dasar', 'BTU/m²', 500, 300, 1000], ['m', 'Paparan matahari', '', '1.1', [['1', 'Teduh'], ['1.1', 'Sedang (+10%)'], ['1.25', 'Panas, hadap barat (+25%)']]], ['o', 'Jumlah orang', 'org', 2, 0, 200], ['w', 'Alat listrik', 'W', 100, 0, 20000]],
  /* penjelasan di bawah isian: [judul, kalimat, [[nilai, kondisi]], catatan] */
  ket: { k: ['Apa itu beban dasar?', 'Perkiraan panas yang harus dibuang AC untuk tiap m² lantai, dengan tinggi plafon 3 m. Makin besar angkanya, makin besar PK yang disarankan. Contoh: ruang 12 m² × 500 = 6.000 BTU/jam, sebelum ditambah matahari, orang, dan alat listrik.',
    [['400–450', 'Ruang teduh, plafon berinsulasi, sedikit kaca'], ['500', 'Kamar atau ruang biasa (nilai awal)'], ['600–700', 'Tepat di bawah atap tanpa insulasi, banyak kaca, atau pintu sering dibuka']],
    'Kisaran ini patokan praktis, bukan angka SNI. Panas dari matahari sudah punya isian sendiri di Paparan matahari, jadi jangan dihitung dua kali.'],
    w: ['Alat listrik diisi apa?', 'Jumlahkan watt semua alat yang menyala bersamaan di dalam ruang, karena listriknya berubah menjadi panas. AC itu sendiri tidak dihitung. Tiap 1 watt menambah 3,412 BTU/jam. Contoh: PC dan TV total 300 W menambah sekitar 1.024 BTU/jam.',
    [['10 W', 'Satu lampu LED'], ['50–100 W', 'Laptop'], ['80–150 W', 'TV LED'], ['200–400 W', 'PC dan monitor'], ['1.000 W ke atas', 'Mesin kopi, oven, atau alat pemanas lain']],
    'Angka ini perkiraan umum. Yang paling tepat adalah watt di label alat. Alat pemanas yang hanya menyala sesekali cukup dihitung sebagian. Nilai awal 100 W untuk lampu dan alat kecil.'] },
  contoh: [['Kamar 3×4', { p: 4, l: 3, o: 2, w: 100 }], ['Ruang tunggu klinik', { p: 7, l: 5, o: 15, w: 300 }], ['Kafe 6×10', { p: 10, l: 6, o: 30, w: 1500 }]],
  f(v) { const q = v.p * v.l * v.t / 3 * v.k * v.m + Math.max(0, v.o - 2) * 450 + v.w * 3.412, U = [[5e3, '½ PK'], [7e3, '¾ PK'], [9e3, '1 PK'], [12e3, '1½ PK'], [18e3, '2 PK'], [24e3, '2½ PK']], n = naik(q / 24e3), u = U.find(x => x[0] * n >= q); return { h: [n, `× ${u[1]}`, `Beban pendinginan ${F(q, 0)} BTU/jam.`], w: [`AC split ${u[1]}`, n, 'unit'], r: [['Beban ruang', q, 'BTU/jam'], ['Kapasitas terpasang', u[0] * n, 'BTU/jam'], ['Setara', q / 3412, 'kW dingin']], l: [B(`AC split ${u[1]}`, 'unit', n, 1)], fig: { t: 'denah', p: v.p, l: v.l, d: 0 }, cek: 'Estimasi awal. Ruang banyak kaca, dapur, atau ruang tindakan medis perlu hitungan beban rinci.' } },
  rm: 'Luas × (tinggi ÷ 3) × beban dasar × paparan + 450 BTU/jam per orang di atas dua + watt × 3,412.', sb: 'Aturan praktis pasar. Angka 500 BTU/m², paparan, dan tambahan per orang adalah asumsi yang bisa diubah, bukan angka SNI.' },
{ id: 'lampu', n: 'Titik lampu', g: 'Utilitas', d: 'Jumlah lampu dari target terang, dengan tata letak.',
  i: [['p', 'Panjang ruang', 'm', 6, .5, 200], ['l', 'Lebar ruang', 'm', 4, .5, 200], ['e', 'Target terang', 'lux', 250, 20, 3000], ['m', 'Lumen per lampu', 'lm', 1000, 50, 50000], ['w', 'Daya per lampu', 'W', 10, 1, 1000], ['u', 'Faktor guna cahaya', '', .6, .2, 1], ['r', 'Faktor perawatan', '', .8, .4, 1]],
  contoh: [['Kamar tidur 150 lux', { e: 150 }], ['Dapur 250 lux', { e: 250 }], ['Ruang kerja 350 lux', { e: 350 }]],
  f(v) { const A = v.p * v.l, n = naik(A * v.e / (v.m * v.u * v.r)), k = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * v.p / v.l)))), b = naik(n / k), N = k * b; return { h: [N, 'titik', `Susunan ${k} × ${b}. Kebutuhan minimum ${n} titik.`], w: ['Titik lampu', N, 'titik'], r: [['Terang rata-rata', N * v.m * v.u * v.r / A, 'lux'], ['Daya total', N * v.w, 'W'], ['Kepadatan daya', N * v.w / A, 'W/m²'], ['Jarak antar lampu', v.p / k, 'm']], l: [B(`Lampu LED ${F(v.w)} W ${F(v.m)} lm`, 'bh', N, 1)], fig: { t: 'denah', p: v.p, l: v.l, d: 0, k, b }, cek: 'Kabel, fitting, dan upah titik belum termasuk.' } },
  rm: 'Titik = luas × lux ÷ (lumen × faktor guna × faktor perawatan).', sb: 'Metode lumen. Target lux dan kedua faktor bisa diubah; cocokkan dengan SNI pencahayaan yang berlaku untuk fungsi ruang.' },
{ id: 'ledstrip', n: 'LED strip', g: 'Utilitas', d: 'Panjang strip dan kapasitas driver.',
  i: [['L', 'Panjang jalur', 'm', 14, .1, 1000], ['w', 'Daya per meter', 'W/m', 10, 1, 50], ['s', 'Panjang per roll', 'm', 5, 1, 100], ['c', 'Cadangan driver', '%', 20, 0, 100]],
  f(v) { const W = v.L * v.w; return { h: [naik(v.L / v.s), 'roll', `Driver minimal ${F(W * (1 + v.c / 100), 0)} W.`], w: ['LED strip', v.L, 'm'], r: [['Daya strip', W, 'W'], ['Driver minimal', W * (1 + v.c / 100), 'W']], l: [B(`LED strip ${F(v.w)} W/m, ${F(v.s)} m`, 'roll', v.L / v.s, 1), B('Driver LED (total daya)', 'W', W * (1 + v.c / 100))], fig: { t: 'batang', n: naik(v.L / v.s), L: v.s }, cek: 'Suplai jalur panjang dari beberapa titik agar terang merata.' } },
  rm: 'Panjang × watt per meter × (1 + cadangan).', sb: 'Hitungan daya. Ikuti panjang maksimum per suplai dari pabrikan.' },
{ id: 'tandon', n: 'Tandon air', g: 'Utilitas', d: 'Volume simpanan air bersih.',
  i: [['n', 'Jumlah pemakai', 'org', 5, 1, 9999], ['k', 'Pakai per orang', 'liter/hari', 120, 10, 1000], ['h', 'Cadangan', 'hari', 1, .25, 14], ['s', 'Ukuran tandon', 'liter', 1100, 100, 20000]],
  f(v) { const Q = v.n * v.k * v.h, n = naik(Q / v.s); return { h: [n, 'tandon', `Kebutuhan simpan ${F(Q, 0)} liter.`], w: ['Tandon air', n, 'unit'], r: [['Pakai harian', v.n * v.k, 'liter'], ['Kapasitas terpasang', n * v.s, 'liter'], ['Beban air penuh', n * v.s, 'kg']], l: [B(`Tandon ${F(v.s, 0)} liter`, 'unit', n, 1)], fig: { t: 'tandon', n, isi: Q / (n * v.s) }, cek: 'Dudukan harus sanggup menahan berat air penuh.' } },
  rm: 'Pemakai × liter per hari × hari cadangan.', sb: 'Nilai awal 120 liter/orang/hari lazim untuk rumah tinggal. Ubah sesuai fungsi bangunan dan SNI plambing yang berlaku.' },
{ id: 'listrik', n: 'Daya listrik', g: 'Utilitas', d: 'Beban total dan pilihan daya PLN.',
  i: [['a', 'Lampu', 'W', 200, 0, 1e5], ['b', 'AC', 'W', 1600, 0, 1e6], ['c', 'Pompa & alat bermotor', 'W', 400, 0, 1e6], ['d', 'Dapur & pemanas', 'W', 1200, 0, 1e6], ['e', 'Lain-lain', 'W', 500, 0, 1e6], ['s', 'Pemakaian serentak', '%', 70, 10, 100], ['f', 'Faktor daya', '', .85, .5, 1], ['r', 'Cadangan', '%', 20, 0, 100]],
  f(v) { const W = v.a + v.b + v.c + v.d + v.e, S = W * v.s / 100 / v.f * (1 + v.r / 100), D = [450, 900, 1300, 2200, 3500, 4400, 5500, 6600, 7700, 10600, 11000, 13200, 16500, 23000].find(x => x >= S); return { h: [D || S, 'VA', D ? 'Daya PLN terdekat di atas kebutuhan.' : 'Di atas 23.000 VA, konsultasikan golongan daya ke PLN.'], w: ['Beban listrik', W, 'W'], r: [['Beban terpasang', W, 'W'], ['Kebutuhan', S, 'VA'], ...(D ? [['Arus 1 fasa 220 V', D / 220, 'A']] : [])], l: [], fig: { t: 'batangdaya', d: [['Lampu', v.a], ['AC', v.b], ['Motor', v.c], ['Dapur', v.d], ['Lain', v.e]] }, cek: 'Arus awal pompa dan AC bisa jauh di atas daya jalan. Pembagian grup harus dicek instalatir.' } },
  rm: 'Total watt × pemakaian serentak ÷ faktor daya × (1 + cadangan).', sb: 'Hitungan daya. Faktor serentak dan faktor daya adalah asumsi. Pastikan pilihan daya ke PLN.' },
{ id: 'exhaust', n: 'Exhaust fan', g: 'Utilitas', d: 'Aliran udara dari pergantian udara per jam.',
  i: [['p', 'Panjang', 'm', 2, .5, 100], ['l', 'Lebar', 'm', 1.8, .5, 100], ['t', 'Tinggi', 'm', 2.8, 1, 20], ['a', 'Pergantian udara', '×/jam', 10, 1, 60], ['k', 'Kapasitas satu unit', 'm³/jam', 150, 20, 50000]],
  f(v) { const Q = v.p * v.l * v.t * v.a, n = naik(Q / v.k); return { h: [Q, 'm³/jam', `${n} unit kapasitas ${F(v.k, 0)} m³/jam.`], w: ['Exhaust fan', n, 'unit'], r: [['Volume ruang', v.p * v.l * v.t, 'm³'], ['Setara', Q * .5886, 'CFM']], l: [B(`Exhaust fan ${F(v.k, 0)} m³/jam`, 'unit', n, 1)], fig: { t: 'balok', p: v.p, l: v.l, h: v.t, n: 1 }, cek: 'Ruang medis punya syarat pergantian dan tekanan udara sendiri.' } },
  rm: 'Volume ruang × pergantian udara per jam.', sb: 'Geometri. Angka pergantian udara diisi sesuai fungsi ruang.' },
/* ---------- PERENCANAAN ---------- */
{ id: 'tangga', n: 'Tangga', g: 'Perencanaan', d: 'Jumlah anak tangga, panjang lari, dan kenyamanan.',
  i: [['h', 'Beda tinggi lantai', 'cm', 350, 30, 1500], ['r', 'Tinggi anak ideal', 'cm', 17.5, 10, 25], ['t', 'Lebar injakan', 'cm', 28, 15, 50]],
  f(v) { const n = Math.max(1, Math.round(v.h / v.r)), r = v.h / n, b = 2 * r + v.t, L = (n - 1) * v.t; return { h: [n, 'tanjakan', `Tinggi tiap anak ${F(r)} cm, ${n - 1} injakan.`], w: ['Tangga', n, 'tanjakan'], r: [['Panjang lari', L / 100, 'm'], ['Kemiringan', Math.atan(r / v.t) * 180 / Math.PI, '°'], ['2 tanjakan + injakan', b, 'cm']], l: [], fig: { t: 'tangga', n, r, i: v.t }, cek: b < 60 || b > 65 ? '2 tanjakan + injakan di luar 60–65 cm, jadi langkah terasa kurang nyaman.' : r > 18 ? 'Tanjakan cukup tinggi untuk bangunan umum.' : 'Nyaman: 2 tanjakan + injakan berada di 60–65 cm.' } },
  rm: 'Beda tinggi ÷ tinggi ideal, dibulatkan. Patokan nyaman 2T + I = 60–65 cm.', sb: 'Rumus langkah Blondel. Cek juga peraturan bangunan untuk fungsi publik.' },
{ id: 'ramp', n: 'Ramp', g: 'Perencanaan', d: 'Panjang ramp dari beda tinggi dan kelandaian.',
  i: [['h', 'Beda tinggi', 'cm', 45, 1, 1000], ['k', 'Kelandaian 1 banding', '', 12, 4, 30], ['m', 'Panjang maksimum per lari', 'm', 9, 1, 30], ['b', 'Panjang bordes', 'm', 1.5, .5, 5]],
  f(v) { const L = v.h / 100 * v.k, n = naik(L / v.m); return { h: [L, 'm', `${n} lari ramp, kemiringan ${F(100 / v.k, 1)}%.`], w: ['Ramp', L, 'm'], r: [['Bordes antara', n - 1, 'bh'], ['Panjang total', L + (n - 1) * v.b, 'm'], ['Sudut', Math.atan(1 / v.k) * 180 / Math.PI, '°']], l: [], fig: { t: 'ramp', h: v.h / 100, L }, cek: v.k < 12 ? 'Lebih curam dari 1:12. Pengguna kursi roda mandiri akan kesulitan.' : '' } },
  rm: 'Beda tinggi × angka kelandaian.', sb: 'Geometri. Syarat akses bangunan umum mengikuti peraturan Kementerian PU yang berlaku.' },
{ id: 'kdb', n: 'KDB, KLB & KDH', g: 'Perencanaan', d: 'Batas luas bangunan di atas lahan dan cek rancangan.',
  i: [['L', 'Luas lahan', 'm²', 200, 1, 1e7], ['a', 'KDB maksimum', '%', 60, 1, 100], ['b', 'KLB maksimum', '', 1.8, .1, 30], ['c', 'KDH minimum', '%', 20, 0, 100], ['d', 'Rencana lantai dasar', 'm²', 110, 0, 1e7], ['e', 'Rencana total lantai', 'm²', 210, 0, 1e7], ['f', 'Rencana ruang hijau', 'm²', 50, 0, 1e7]],
  f(v) { const D = v.L * v.a / 100, T = v.L * v.b, H = v.L * v.c / 100, s = []; v.d > D && s.push('lantai dasar melebihi KDB'); v.e > T && s.push('total lantai melebihi KLB'); v.f < H && s.push('ruang hijau di bawah KDH'); v.d + v.f > v.L && s.push('lantai dasar + ruang hijau melebihi lahan'); return { h: [D, 'm²', 'Luas lantai dasar maksimum.'], w: ['Cek intensitas lahan', v.L, 'm²'], r: [['Total lantai maksimum', T, 'm²'], ['Ruang hijau minimum', H, 'm²'], ['KDB rencana', v.d / v.L * 100, '%'], ['KLB rencana', v.e / v.L, ''], ['KDH rencana', v.f / v.L * 100, '%']], l: [], fig: { t: 'lahan', L: v.L, d: v.d, f: v.f }, cek: s.length ? 'Belum memenuhi: ' + s.join('; ') + '.' : 'Rencana memenuhi ketiga batas.' } },
  rm: 'Luas lahan × masing-masing koefisien.', sb: 'Geometri. Angka batas diambil dari KKPR atau RDTR daerah setempat.' },
{ id: 'wwr', n: 'Bukaan & jendela', g: 'Perencanaan', d: 'Rasio jendela terhadap dinding dan lantai.',
  i: [['p', 'Panjang fasad', 'm', 8, .5, 500], ['t', 'Tinggi fasad', 'm', 3.2, .5, 200], ['b', 'Luas jendela', 'm²', 6, 0, 1e5], ['l', 'Luas lantai ruang', 'm²', 32, 1, 1e5], ['h', 'Bagian yang bisa dibuka', '%', 50, 0, 100]],
  f(v) { const W = v.b / (v.p * v.t) * 100; return { h: [W, '%', 'Rasio jendela terhadap dinding (WWR).'], w: ['Cek bukaan', v.b, 'm²'], r: [['Jendela : lantai', v.b / v.l * 100, '%'], ['Ventilasi : lantai', v.b * v.h / 100 / v.l * 100, '%']], l: [], fig: { t: 'dinding', p: v.p, h: v.t, b: v.b, m: 'polos' }, cek: W > 100 ? 'Luas jendela melebihi luas fasad.' : W > 40 ? 'Jendela cukup besar. Perhatikan peneduh di sisi barat dan timur.' : v.b * v.h / 100 / v.l < .05 ? 'Ventilasi di bawah 5% luas lantai, udara bisa pengap.' : '' } },
  rm: 'Luas jendela ÷ luas dinding fasad.', sb: 'Geometri. Ambang 40% dan 5% dipakai sebagai patokan awal.' },
{ id: 'biaya', n: 'Biaya per m²', g: 'Perencanaan', d: 'Perkiraan awal sebelum gambar jadi.',
  i: [['L', 'Luas bangunan', 'm²', 54, 1, 1e6], ['h', 'Biaya bangun', 'Rp/m²', 5000000, 1000, 1e9], ['b', 'Luas teras & carport', 'm²', 15, 0, 1e6], ['k', 'Bobot teras', '%', 50, 0, 100], ['c', 'Biaya tak terduga', '%', 10, 0, 50]],
  f(v) { const E = v.L + v.b * v.k / 100, T = E * v.h; return { h: [T * (1 + v.c / 100) / 1e6, 'juta rupiah', `Setara ${F(E)} m² terbobot.`], w: ['Pekerjaan bangunan (perkiraan per m²)', E, 'm²'], r: [['Biaya bangun', T / 1e6, 'juta'], ['Tak terduga', T * v.c / 1e8, 'juta']], l: [B('Pekerjaan bangunan per m²', 'm²', E, 0, v.h), ...(v.c ? [B('Biaya tak terduga', 'ls', 1, 0, T * v.c / 100)] : [])], fig: { t: 'denah', p: Math.sqrt(v.L * 1.5), l: Math.sqrt(v.L / 1.5), d: 0 }, cek: 'Angka Rp/m² hanya contoh. Ganti dengan realisasi proyek Anda sendiri.' } },
  rm: '(Luas bangunan + luas teras × bobot) × biaya per m².', sb: 'Perkiraan. Tidak memakai data harga daerah.' }
];
/* Pilihan "Langsung luas": isian panjang/lebar diganti satu isian luas (A).
   Panjang dan lebar setara dihitung balik, jadi rumus tiap kalkulator tetap sama.
   s: isian yang disembunyikan, n: nama isian luas, x: isian tambahan khusus cara luas */
const LUAS = {};
['bata', 'hebel', 'plester', 'kdinding', 'cat'].forEach(id => LUAS[id] = { s: 'p t b', n: 'Luas bersih, tanpa pintu & jendela', c: 'Panjang × tinggi' });
LUAS.partisi = { s: 'p b', n: 'Luas bersih, tanpa pintu & jendela', c: 'Panjang × tinggi', cek: 'Panjang rel diperkirakan dari luas ÷ tinggi.' };
['wallpaper', 'panel'].forEach(id => LUAS[id] = { s: 'p', n: 'Luas dinding', c: 'Panjang × tinggi', cek: 'Jumlah lembar diperkirakan dari luas ÷ tinggi.' });
LUAS.wwr = { s: 'p t', n: 'Luas fasad', c: 'Panjang × tinggi' };
LUAS.kaca = { s: 'p t n', n: 'Luas kaca total', c: 'Lebar × tinggi' };
['lantai', 'vinyl', 'ac'].forEach(id => LUAS[id] = { s: 'p l', n: 'Luas lantai' });
LUAS.lampu = { s: 'p l', n: 'Luas ruang', cek: 'Susunan dan jarak lampu memakai anggapan ruang persegi panjang. Sesuaikan dengan bentuk ruang.' };
LUAS.catplafon = { s: 'p l', n: 'Luas plafon' };
LUAS.screed = { s: 'p l', n: 'Luas lantai', h: v => ['tebal', v.t / 100] };
LUAS.galian = { s: 'p l', n: 'Luas galian', h: v => ['dalam', v.t] };
LUAS.exhaust = { s: 'p l', n: 'Luas lantai', h: v => ['tinggi', v.t] };
LUAS.plafon = { s: 'p l', n: 'Luas plafon', x: [['K', 'Keliling ruang, untuk list', 'm', 18, 0, 5000]] };
LUAS.waterproof = { s: 'p l', n: 'Luas lantai', x: [['K', 'Keliling, untuk naikan dinding', 'm', 8.6, 0, 5000]] };
LUAS.bekisting = { s: 'L b h n', n: 'Luas bidang cetak', c: 'Ukuran elemen', A: 33.6 };
LUAS.atap = { s: 'p l o j', n: 'Luas denah atap + overstek', x: [['N', 'Panjang nok + jurai', 'm', 10.6, 0, 5000], ['T', 'Panjang talang', 'm', 21.2, 0, 5000]], A: 80.56 };
KALK.forEach(k => { const c = LUAS[k.id]; if (!c) return; const s = c.s.split(' '), d = Object.fromEntries(k.i.map(i => [i[0], i[3]])), dg = s.includes('p') && !s.includes('l'), f = k.f;
  const A0 = c.A || (dg ? d.p * d.t * (k.id === 'kaca' ? d.n : 1) - (s.includes('b') ? d.b : 0) : d.p * d.l);
  const baru = [['A', c.n, 'm²', Math.round(A0 * 100) / 100, .01, 1e6], ...(c.x || [])], akhir = Math.max(...s.map(a => k.i.findIndex(i => i[0] === a))) + 1;
  k.i = [['cu', 'Cara ukur', '', 'pl', [['pl', c.c || 'Panjang × lebar'], ['luas', 'Langsung luas (m²)']]], ...k.i.slice(0, akhir), ...baru, ...k.i.slice(akhir)];
  k.jika = { ...Object.fromEntries(s.map(a => [a, ['cu', 'pl']])), ...Object.fromEntries(baru.map(b => [b[0], ['cu', 'luas']])) };
  k.contoh?.forEach(x => { if (s.some(a => a in x[1])) x[1].cu = 'pl'; });
  k.rm += ' Pada cara ukur luas, luas yang diisi langsung dipakai.';
  k.f = (v, x) => { if (v.cu !== 'luas') return f(v, x); v = { ...v }; if (dg) { if (s.includes('t')) v.t = Math.sqrt(v.A / 2); v.p = v.A / v.t; if (s.includes('b')) v.b = 0; if (s.includes('n')) v.n = 1; } else if (s.includes('p')) { v.p = Math.sqrt(v.A * 1.5); v.l = v.A / v.p; }
    const r = f(v, x), h = c.h?.(v); r.fig = h ? { t: 'bebas', A: v.A, n: 1, kt: h[0], h: h[1] } : { ...r.fig, luas: v.A }; if (c.cek) r.cek = [r.cek, c.cek].filter(Boolean).join(' '); return r; }; });
const KELOMPOK = ['Struktur', 'Dinding', 'Lantai', 'Plafon & atap', 'Finishing', 'Utilitas', 'Perencanaan'];
function F(x, d = 2) { return Number.isFinite(x) ? x.toLocaleString('id-ID', { maximumFractionDigits: d }) : '–'; }
if (typeof module !== 'undefined') module.exports = { susun, KALK, KELOMPOK, F, naik, beratBesi };
