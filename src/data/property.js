// Core data, finishing catalogue, payment schedule, and master plan plots.

export const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem('ea_' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('ea_' + k, JSON.stringify(v));
    } catch {
      // ignore quota/private mode errors
    }
  },
  del(k) {
    try {
      localStorage.removeItem('ea_' + k);
    } catch {
      // ignore
    }
  },
};

export const ST_COL = {
  av: 0x3d8c69,
  rs: 0xc48a2c,
  sd: 0xb4513f,
};

export const PROJECTS = {
  shores: {
    id: 'shores',
    name: { en: 'Shores', ar: 'شورز' },
    sub: { en: 'Stepped terraces on the North Coast', ar: 'تراسات متدرجة على الساحل الشمالي' },
    img: '/img/shores-site1.webp',
    desc: {
      en: 'A contemporary five-storey residence of cascading terraces, glass balustrades and timber pergolas, set between a private lagoon and the shoreline.',
      ar: 'مبنى سكني عصري من خمسة أدوار بتراسات متدرجة وأسوار زجاجية وبرجولات خشبية، يطل على لاجون خاص وعلى الشاطئ.',
    },
    tags: {
      en: ['5 floors', 'Terraced balconies', 'Lagoon & pool', '3-bedroom chalets'],
      ar: ['5 أدوار', 'بلكونات متدرجة', 'لاجون ومسبح', 'شاليهات 3 غرف'],
    },
    ppm: 56000,
    floors: 5,
    buildings: ['A', 'B'],
  },
  bella: {
    id: 'bella',
    name: { en: 'Bella Mera Resort', ar: 'منتجع بيلا ميرا' },
    sub: { en: 'KM 73.5 · North Coast', ar: 'كم 73.5 · الساحل الشمالي' },
    img: '/img/bella-cover.webp',
    desc: {
      en: 'Chalets and villas around landscaped lagoons, a few steps from the beach. Chalets of 162 m² and villas of 370 m² on gardens of 470–540 m².',
      ar: 'شاليهات وفيلات حول لاجونات منسّقة على بعد خطوات من الشاطئ. شاليهات 162 م² وفيلات 370 م² بحدائق من 470 إلى 540 م².',
    },
    tags: {
      en: ['Chalets 162 m²', 'Villas 370 m²', 'Landscaped lagoons', 'Beachfront'],
      ar: ['شاليهات 162 م²', 'فيلات 370 م²', 'لاجونات منسّقة', 'على الشاطئ'],
    },
    ppm: 38000,
    floors: 3,
    buildings: ['D12', 'D13', 'D14'],
  },
};

export const FLOOR_AREAS = {
  shores: {
    1: [132, 150, 150, 132],
    2: [128, 150, 150, 150],
    3: [118, 150, 150, 118],
    4: [106, 138, 138, 106],
    5: [96, 128, 128, 96],
  },
  bella: {
    1: [150, 150, 150, 150],
    2: [170, 162, 162, 170],
    3: [170, 162, 162, 170],
  },
};

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function statusOf(id) {
  if (id === 'SH-A204' || id === 'BM-D12-201') return 'sd';
  const v = hashStr(id) % 100;
  return v < 36 ? 'sd' : v < 50 ? 'rs' : 'av';
}

export function getUnits(pid, bldg) {
  const P = PROJECTS[pid];
  const out = [];
  for (let f = 1; f <= P.floors; f++) {
    for (let n = 1; n <= 4; n++) {
      const id = pid === 'shores' ? `SH-${bldg}${f}0${n}` : `BM-${bldg}-${f}0${n}`;
      const area = FLOOR_AREAS[pid][f][n - 1];
      out.push({
        id,
        project: pid,
        bldg,
        floor: f,
        n,
        area,
        beds: area >= 140 ? 3 : 2,
        baths: 2,
        price: area * P.ppm,
        status: statusOf(id),
        view: n === 1 || n === 4 ? 'v_sea' : 'v_lagoon',
        garden: pid === 'bella' && f === 1 ? 70 : 0,
      });
    }
  }
  return out;
}

export const shortId = (u) => u.id.split('-').slice(1).join('-');

export const DEMO_UNITS = {
  'SH-A204': {
    code: 'SH-A204',
    project: 'shores',
    bldg: 'A',
    floor: 2,
    n: 4,
    name: { en: 'Shores – North Coast — 3-Bedroom Chalet', ar: 'شورز – الساحل الشمالي — شاليه 3 غرف' },
    area: 150,
    beds: 3,
    baths: 2,
    price: 8400000,
    zone: 'A',
    prog: { struct: 100, ext: 90, int: 60, util: 40, land: 20 },
    handover: '2027-06-01',
  },
  'BM-D12-201': {
    code: 'BM-D12-201',
    project: 'bella',
    bldg: 'D12',
    floor: 2,
    n: 1,
    name: { en: 'Bella Mera Resort — 3-Bedroom Chalet', ar: 'منتجع بيلا ميرا — شاليه 3 غرف' },
    area: 162,
    beds: 3,
    baths: 2,
    price: 6156000,
    zone: 'B',
    prog: { struct: 100, ext: 85, int: 45, util: 35, land: 25 },
    handover: '2027-09-01',
  },
};

export const DEMO_USER = {
  email: 'demo@elamar.com',
  password: 'Demo@1234',
  name: 'Demo Client',
  units: ['SH-A204', 'BM-D12-201'],
};

/* ---- finishing catalogue ---- */
export const FLOORS = [
  { id: 'titanic', n: { en: 'Cleopatra Titanic 60×60', ar: 'كليوباترا تيتانيك 60×60' }, k: { en: 'Porcelain', ar: 'بورسلين' }, p: 0, c: '#d6cdbf' },
  { id: 'celyne', n: { en: 'Cleopatra Celyne', ar: 'كليوباترا سيلين' }, k: { en: 'Porcelain', ar: 'بورسلين' }, p: 15000, c: '#e6dfc7' },
  { id: 'dina', n: { en: 'Cleopatra Dina', ar: 'كليوباترا دينا' }, k: { en: 'Ceramic', ar: 'سيراميك' }, p: 0, c: '#c9bfae' },
  { id: 'sky', n: { en: 'Cleopatra Sky Ivory', ar: 'كليوباترا سكاي آيفوري' }, k: { en: 'Porcelain', ar: 'بورسلين' }, p: 18500, c: '#f0ece4' },
  { id: 'oak', n: { en: 'Natural Oak Parquet', ar: 'باركيه بلوط طبيعي' }, k: { en: 'Engineered wood', ar: 'خشب هندسي' }, p: 32000, c: '#b88c5c', wood: 1 },
];

export const PAINTS = [
  { id: 'ivory', n: { en: 'Jotun Fenomastic Ivory', ar: 'جوتن فينوماستك آيفوري' }, k: { en: 'Matte Silk', ar: 'مطفي حريري' }, p: 0, c: '#f1ecdf' },
  { id: 'sand', n: { en: 'Jotun Warm Sand', ar: 'جوتن وورم ساند' }, k: { en: 'Matte Silk', ar: 'مطفي حريري' }, p: 6500, c: '#e3d5bb' },
  { id: 'modern-grey', n: { en: 'Jotun Modern Grey', ar: 'جوتن مودرن جراي' }, k: { en: 'Washable', ar: 'قابل للغسل' }, p: 8000, c: '#d2d0cb' },
  { id: 'sage', n: { en: 'Jotun Soft Sage', ar: 'جوتن سوفت سيج' }, k: { en: 'Matte Silk', ar: 'مطفي حريري' }, p: 6500, c: '#cfd8c6' },
  { id: 'mist', n: { en: 'Jotun Misty Blue', ar: 'جوتن ميستي بلو' }, k: { en: 'Matte Silk', ar: 'مطفي حريري' }, p: 8000, c: '#c9d8df' },
  { id: 'blush', n: { en: 'Jotun Terracotta Blush', ar: 'جوتن تيراكوتا بلاش' }, k: { en: 'Matte Silk', ar: 'مطفي حريري' }, p: 8000, c: '#e4c5b2' },
];

export const DOORS = [
  { id: 'oak', n: { en: 'Natural Oak Veneer', ar: 'قشرة بلوط طبيعي' }, k: { en: 'Standard', ar: 'أساسي' }, p: 0, c: '#a9815b' },
  { id: 'walnut', n: { en: 'Dark Walnut Flush', ar: 'جوز داكن فلات' }, k: { en: 'Upgrade', ar: 'ترقية' }, p: 12000, c: '#5e4034' },
  { id: 'coastal', n: { en: 'Coastal White Lacquer', ar: 'أبيض ساحلي لاكيه' }, k: { en: 'Upgrade', ar: 'ترقية' }, p: 14000, c: '#e9e7e1' },
];

export const BFLOOR = [
  { id: 'grey', n: { en: 'Grey Stone Porcelain', ar: 'بورسلين رمادي حجري' }, k: { en: 'Floor tile', ar: 'بلاط أرضيات' }, p: 0, c: '#b9b7b0' },
  { id: 'carrara', n: { en: 'Carrara Marble Look', ar: 'شكل رخام كرارا' }, k: { en: 'Floor tile', ar: 'بلاط أرضيات' }, p: 22000, c: '#e6e4e0' },
  { id: 'terrazzo', n: { en: 'Terrazzo Sand', ar: 'تيرازو رملي' }, k: { en: 'Floor tile', ar: 'بلاط أرضيات' }, p: 27000, c: '#d8cfc3' },
];

export const BWALL = [
  { id: 'white', n: { en: 'White Gloss', ar: 'أبيض لامع' }, k: { en: 'Wall tile', ar: 'سيراميك حوائط' }, p: 0, c: '#f4f4f2' },
  { id: 'sandm', n: { en: 'Sand Matte', ar: 'رملي مطفي' }, k: { en: 'Wall tile', ar: 'سيراميك حوائط' }, p: 9000, c: '#e7dcc8' },
  { id: 'zellige', n: { en: 'Sea Green Zellige', ar: 'زليج أخضر بحري' }, k: { en: 'Wall tile', ar: 'سيراميك حوائط' }, p: 14500, c: '#a9c7c0' },
];

export const VANITY = [
  { id: 'walnut', n: { en: 'Walnut', ar: 'جوز' }, k: { en: 'Vanity', ar: 'وحدة الحوض' }, p: 0, c: '#7a5a3e' },
  { id: 'oakv', n: { en: 'White Oak', ar: 'بلوط أبيض' }, k: { en: 'Vanity', ar: 'وحدة الحوض' }, p: 6000, c: '#cdb48c' },
  { id: 'black', n: { en: 'Matte Black', ar: 'أسود مطفي' }, k: { en: 'Vanity', ar: 'وحدة الحوض' }, p: 7500, c: '#2b2f35' },
];

export const CAB = [
  { id: 'white', n: { en: 'Matte White', ar: 'أبيض مطفي' }, k: { en: 'Cabinets', ar: 'الدواليب' }, p: 0, c: '#eeeae2' },
  { id: 'navy', n: { en: 'Navy Blue', ar: 'كحلي' }, k: { en: 'Cabinets', ar: 'الدواليب' }, p: 38000, c: '#25415e' },
  { id: 'sagec', n: { en: 'Sage Green', ar: 'أخضر سيج' }, k: { en: 'Cabinets', ar: 'الدواليب' }, p: 34000, c: '#8ea08a' },
  { id: 'walnutc', n: { en: 'Walnut Veneer', ar: 'قشرة جوز' }, k: { en: 'Cabinets', ar: 'الدواليب' }, p: 42000, c: '#7a5a3e' },
];

export const TOPS = [
  { id: 'quartz', n: { en: 'Quartz White', ar: 'كوارتز أبيض' }, k: { en: 'Countertop', ar: 'سطح العمل' }, p: 0, c: '#ecebe7' },
  { id: 'granite', n: { en: 'Granite Black', ar: 'جرانيت أسود' }, k: { en: 'Countertop', ar: 'سطح العمل' }, p: 21000, c: '#2c2c30' },
  { id: 'calacatta', n: { en: 'Calacatta Marble', ar: 'رخام كالاكاتا' }, k: { en: 'Countertop', ar: 'سطح العمل' }, p: 48000, c: '#efece6' },
];

export const FIN_GROUPS = {
  general: {
    rooms: ['living', 'master', 'bed2', 'bed3'],
    cats: [
      { id: 'floor', t: { en: 'Main Flooring', ar: 'الأرضيات الرئيسية' }, o: FLOORS },
      { id: 'wall', t: { en: 'Wall Paint', ar: 'دهان الحوائط' }, o: PAINTS },
    ],
  },
  bathrooms: {
    rooms: ['bath1', 'bath2', 'bath3'],
    cats: [
      { id: 'bfloor', t: { en: 'Floor Tiles', ar: 'بلاط الأرضيات' }, o: BFLOOR },
      { id: 'bwall', t: { en: 'Wall Tiles', ar: 'سيراميك الحوائط' }, o: BWALL },
      { id: 'vanity', t: { en: 'Vanity Unit', ar: 'وحدة الحوض' }, o: VANITY },
    ],
  },
  kitchen: {
    rooms: ['kitchen'],
    cats: [
      { id: 'cab', t: { en: 'Cabinets', ar: 'الدواليب' }, o: CAB },
      { id: 'top', t: { en: 'Countertop', ar: 'سطح العمل' }, o: TOPS },
      { id: 'floor', t: { en: 'Kitchen Flooring', ar: 'أرضية المطبخ' }, o: FLOORS },
    ],
  },
};

export function defaultSel() {
  const s = {};
  Object.values(FIN_GROUPS).forEach((g) =>
    g.rooms.forEach((r) => {
      s[r] = {};
      g.cats.forEach((c) => {
        s[r][c.id] = c.o[0].id;
      });
    })
  );
  s.living.door = DOORS[0].id;
  return s;
}

export function makeSel(o) {
  const s = defaultSel();
  ['living', 'master', 'bed2', 'bed3'].forEach((r) => {
    s[r].floor = o.floor;
    s[r].wall = o.wall;
  });
  ['bath1', 'bath2', 'bath3'].forEach((r) => {
    s[r].bfloor = o.bf;
    s[r].bwall = o.bw;
    s[r].vanity = o.van;
  });
  s.kitchen = { cab: o.cab, top: o.top, floor: o.kf };
  return s;
}

export const THEMES = {
  sand: makeSel({ floor: 'titanic', wall: 'sand', bf: 'grey', bw: 'sandm', van: 'oakv', cab: 'white', top: 'quartz', kf: 'titanic' }),
  sage: makeSel({ floor: 'celyne', wall: 'sage', bf: 'carrara', bw: 'zellige', van: 'walnut', cab: 'sagec', top: 'calacatta', kf: 'celyne' }),
  blue: makeSel({ floor: 'sky', wall: 'mist', bf: 'terrazzo', bw: 'white', van: 'black', cab: 'navy', top: 'granite', kf: 'oak' }),
};

export function finOpt(room, cat) {
  if (room === 'living' && cat === 'door') return DOORS;
  for (const g of Object.values(FIN_GROUPS)) {
    if (g.rooms.includes(room)) {
      const c = g.cats.find((x) => x.id === cat);
      if (c) return c.o;
    }
  }
  return [];
}

export function finTotal(sel) {
  let tot = 0;
  Object.keys(sel).forEach((r) =>
    Object.keys(sel[r]).forEach((c) => {
      const o = finOpt(r, c).find((x) => x.id === sel[r][c]);
      if (o) tot += o.p;
    })
  );
  return tot;
}

export function roomGroup(r) {
  return Object.keys(FIN_GROUPS).find((g) => FIN_GROUPS[g].rooms.includes(r));
}

export function getSavedFinishes(code) {
  const s = LS.get('fin_' + code, null);
  const d = defaultSel();
  if (!s) return d;
  Object.keys(d).forEach((r) => {
    d[r] = Object.assign(d[r], s[r] || {});
  });
  return d;
}

export const overallOf = (u) =>
  u.code === 'SH-A204'
    ? 68
    : Math.round(u.prog.struct * 0.3 + u.prog.ext * 0.2 + u.prog.int * 0.25 + u.prog.util * 0.15 + u.prog.land * 0.1);

/* payment schedule: 10% down, 16 quarterly instalments of 5%, 10% on handover */
export function schedule(unit, upg) {
  const base = unit.price;
  const tot = base + upg;
  const rows = [];
  const down = Math.round(tot * 0.1);
  const inst = Math.round(tot * 0.05);
  const hand = Math.round(tot * 0.1);
  if (unit.code === 'SH-A204') {
    rows.push(
      { k: 'down', date: '2025-03-15', amt: down },
      { k: 'inst', q: 2, yr: 2025, date: '2025-06-15', amt: inst },
      { k: 'inst', q: 3, yr: 2025, date: '2025-09-15', amt: inst },
      { k: 'inst', q: 4, yr: 2026, date: '2026-12-15', amt: inst },
      { k: 'hand', date: unit.handover, amt: hand }
    );
    const today = new Date().toISOString().slice(0, 10);
    let upDone = false;
    rows.forEach((r, i) => {
      r.no = i;
      if (r.date < today) r.st = 'paid';
      else if (!upDone) {
        r.st = 'up';
        upDone = true;
      } else r.st = 'pend';
    });
    return { rows, tot, base, upg };
  }
  rows.push({ k: 'down', date: '2025-03-15', amt: down });
  let d = new Date(Date.UTC(2025, 5, 15));
  for (let i = 0; i < 16; i++) {
    const iso = d.toISOString().slice(0, 10);
    const q = Math.floor(d.getUTCMonth() / 3) + 1;
    rows.push({ k: 'inst', q, yr: d.getUTCFullYear(), date: iso, amt: inst });
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 3, 15));
  }
  rows.push({ k: 'hand', date: unit.handover, amt: hand });
  rows.sort((a, b) => (a.date < b.date ? -1 : 1));
  const today = new Date().toISOString().slice(0, 10);
  let upDone = false;
  rows.forEach((r, i) => {
    r.no = i;
    if (r.date < today) r.st = 'paid';
    else if (!upDone) {
      r.st = 'up';
      upDone = true;
    } else {
      r.st = 'pend';
    }
  });
  return { rows, tot, base, upg };
}

/* Bella Mera Master Plan plots */
export function planPlots() {
  const P = [];
  const add = (id, type, x, y, w, h) => P.push({ id, type, x, y, w, h });
  for (let i = 0; i < 7; i++) {
    add('A' + (i + 1), 'villa', 428 - i * 26, 112, 24, 46);
    add('A' + (i + 8), 'villa', 204 - i * 26, 112, 24, 46);
  }
  for (let i = 0; i < 6; i++) {
    add('B' + (6 - i), 'villa', 278 + i * 30, 198, 28, 40);
    add('B' + (7 + i), 'villa', 204 - i * 30, 198, 28, 40);
  }
  [
    ['B18', 142],
    ['B17', 172],
    ['B16', 202],
    ['B15', 270],
    ['B14', 300],
    ['B13', 330],
  ].forEach(([id, x]) => add(id, 'villa', x, 288, 26, 36));
  const col = (ids, x, y0, st, w, h) => ids.forEach((id, i) => add(id, 'chalet', x, y0 + i * st, w, h));
  col(['DE', 'DF', ...Array.from({ length: 10 }, (_, i) => 'D' + (31 + i))], 96, 336, 32, 50, 26);
  col(Array.from({ length: 10 }, (_, i) => 'D' + (21 + i)), 216, 346, 37, 50, 28);
  col(Array.from({ length: 10 }, (_, i) => 'D' + (11 + i)), 282, 346, 37, 50, 28);
  col(['DG', ...Array.from({ length: 10 }, (_, i) => 'D' + (1 + i))], 356, 336, 32, 50, 26);
  for (let i = 0; i < 5; i++) {
    add('D' + (41 + i), 'chalet', 130 + i * 44, 772, 40, 26);
    add('D' + (46 + i), 'chalet', 130 + i * 44, 862, 40, 26);
  }
  col(['D66', 'D65', 'D64', 'D63'], 60, 926, 38, 52, 28);
  col(['D59', 'D60', 'D61', 'D62'], 190, 926, 38, 52, 28);
  col(['D51', 'D52', 'D53', 'D54'], 392, 926, 38, 50, 28);
  col(['D58', 'D57', 'D56', 'D55'], 290, 926, 38, 52, 28);
  for (let i = 0; i < 5; i++) {
    add('D' + (76 - i), 'chalet', 62 + i * 50, 1060, 44, 26);
    add('D' + (71 - i), 'chalet', 284 + i * 50, 1060, 44, 26);
  }
  return P;
}
