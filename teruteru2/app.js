/* =========================================================
   てるてるクローゼット  app.js
   ========================================================= */

// ---------------------------------------------------------
// ★ Supabase 接続設定（差し替えはここだけでOK）
//   SUPABASE_URL は「Project URL」（末尾の /rest/v1/ は付けない）
// ---------------------------------------------------------
const SUPABASE_URL = 'https://roxymrcusugjfmzvprtr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_keYjaDA3PMGa8O7SWLjl_A_dTqgMbAN';

// 天気API（Open-Meteo：APIキー不要・無料）
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// ---------------------------------------------------------
// Supabase クライアント
// ---------------------------------------------------------
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// ---------------------------------------------------------
// マスターデータ
// ---------------------------------------------------------
// 都道府県（県庁所在地の緯度・経度）
const REGIONS = {
  '北海道': [43.06, 141.35], '青森県': [40.82, 140.74], '岩手県': [39.70, 141.15],
  '宮城県': [38.27, 140.87], '秋田県': [39.72, 140.10], '山形県': [38.24, 140.36],
  '福島県': [37.75, 140.47], '茨城県': [36.34, 140.45], '栃木県': [36.57, 139.88],
  '群馬県': [36.39, 139.06], '埼玉県': [35.86, 139.65], '千葉県': [35.61, 140.12],
  '東京都': [35.69, 139.69], '神奈川県': [35.45, 139.64], '新潟県': [37.90, 139.02],
  '富山県': [36.70, 137.21], '石川県': [36.59, 136.63], '福井県': [36.07, 136.22],
  '山梨県': [35.66, 138.57], '長野県': [36.65, 138.18], '岐阜県': [35.39, 136.72],
  '静岡県': [34.98, 138.38], '愛知県': [35.18, 136.91], '三重県': [34.73, 136.51],
  '滋賀県': [35.00, 135.87], '京都府': [35.02, 135.76], '大阪府': [34.69, 135.52],
  '兵庫県': [34.69, 135.18], '奈良県': [34.69, 135.83], '和歌山県': [34.23, 135.17],
  '鳥取県': [35.50, 134.24], '島根県': [35.47, 133.05], '岡山県': [34.66, 133.93],
  '広島県': [34.40, 132.46], '山口県': [34.19, 131.47], '徳島県': [34.07, 134.56],
  '香川県': [34.34, 134.04], '愛媛県': [33.84, 132.77], '高知県': [33.56, 133.53],
  '福岡県': [33.61, 130.42], '佐賀県': [33.25, 130.30], '長崎県': [32.74, 129.87],
  '熊本県': [32.79, 130.74], '大分県': [33.24, 131.61], '宮崎県': [31.91, 131.42],
  '鹿児島県': [31.56, 130.56], '沖縄県': [26.21, 127.68],
};

const TOPS = {
  tshirt: '半袖Tシャツ', longsleeve: '長袖Tシャツ', shirt: 'シャツ', knit: 'ニット', hoodie: 'パーカー',
};
const OUTERS = {
  none: 'なし', cardigan: 'カーディガン', jacket: 'ジャケット', trench: 'トレンチコート', coat: 'ウールコート', down: 'ダウン',
};
const BOTTOMS = {
  shorts: 'ショートパンツ', pants: 'ロングパンツ', skirt: 'スカート', longskirt: 'ロングスカート',
};
const MATERIALS = {
  cotton: '綿', linen: 'リネン', denim: 'デニム', knit: 'ニット', wool: 'ウール',
  fleece: 'フリース', down: 'ダウン', leather: 'レザー', nylon: 'ナイロン',
};

const DEFAULT_ITEMS = {
  skin: '#f3cfae', hair: '#4a3222', shoes: '#3b3b46',
  top: 'longsleeve', topMat: 'cotton', topColor: '#f4f1ea',
  outer: 'none', outerMat: 'cotton', outerColor: '#8b6f4e',
  bottom: 'pants', bottomMat: 'denim', bottomColor: '#3f5f8f',
  hat: false, hatColor: '#e07a5f',
  muffler: false, mufflerColor: '#c0392b',
  gloves: false, glovesColor: '#6d4c41',
};

// ---------------------------------------------------------
// アプリの状態
// ---------------------------------------------------------
const state = {
  user: null,
  profile: null,
  weather: null,   // { max, min, code, slots: { morning, day, night } }
  range: 'today',
  loadedUserId: null,
  editorItems: { ...DEFAULT_ITEMS },
};

// ---------------------------------------------------------
// ユーティリティ
// ---------------------------------------------------------
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 日本時間の日付（YYYY-MM-DD）
function jstDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(d);
}

function jstLabel() {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', weekday: 'short',
  }).format(new Date());
}

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

function showMessage(el, msg, isError = false) {
  el.textContent = msg;
  el.classList.toggle('error', isError);
  el.classList.remove('hidden');
}
function hideMessage(el) { el.classList.add('hidden'); }

function fillSelect(select, options, selected) {
  select.innerHTML = Object.entries(options)
    .map(([v, label]) => `<option value="${escapeHtml(v)}">${escapeHtml(label)}</option>`)
    .join('');
  if (selected !== undefined) select.value = selected;
}

function regionOptions() {
  const o = {};
  Object.keys(REGIONS).forEach((r) => { o[r] = r; });
  return o;
}

// Supabase のエラーを日本語に
function translateError(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/Invalid login credentials/i.test(m)) return 'メールアドレスまたはパスワードが違います。';
  if (/Email not confirmed/i.test(m)) return 'メールアドレスの確認が完了していません。届いた確認メールのリンクを開いてください。';
  if (/already registered|already exists/i.test(m)) return 'このメールアドレスは既に登録されています。ログインしてください。';
  if (/Password should be at least/i.test(m)) return 'パスワードは6文字以上にしてください。';
  if (/rate limit|too many/i.test(m)) return '短時間に操作が集中しました。少し待ってからもう一度お試しください。';
  if (/row-level security/i.test(m)) return '権限がありません（RLSにより拒否されました）。';
  if (/Failed to fetch|NetworkError/i.test(m)) return '通信に失敗しました。ネット接続とSupabaseの設定を確認してください。';
  return 'エラーが発生しました：' + m;
}

// ---------------------------------------------------------
// ドット絵アバター描画
// ---------------------------------------------------------
const AV_W = 16;
const AV_H = 34;
const AV_OY = 2; // 帽子のポンポン用に上へ2マス余白

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
// amt > 0 で明るく、amt < 0 で暗く
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  if (amt >= 0) return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  return rgbToHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
}
function mix(a, b, t) {
  const A = hexToRgb(a); const B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
// 座標から決まる疑似乱数（0〜1）
function hash(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// 素材ごとの「質感」パターン
function tex(mat, c, x, y) {
  const h = hash(x, y);
  switch (mat) {
    case 'linen':   return (x % 3 === 0 || y % 3 === 0) ? shade(c, 0.1) : (h > 0.8 ? shade(c, -0.05) : c);
    case 'denim':   return ((x + y) % 3 === 0) ? shade(c, -0.14) : (h > 0.9 ? shade(c, 0.2) : c);
    case 'knit':    return ((x + (y % 2)) % 2 === 0) ? shade(c, -0.12) : shade(c, 0.04);
    case 'wool':    return h < 0.22 ? shade(c, -0.12) : (h > 0.85 ? shade(c, 0.12) : c);
    case 'fleece':  return h > 0.55 ? shade(c, 0.14) : shade(c, 0.04);
    case 'down':    return y % 3 === 0 ? shade(c, -0.22) : (y % 3 === 1 ? shade(c, 0.14) : c);
    case 'leather': return h > 0.92 ? shade(c, 0.3) : ((x + y * 2) % 7 === 0 ? shade(c, 0.12) : shade(c, -0.06));
    case 'nylon':   return y % 2 === 0 ? (x % 4 === 1 ? shade(c, 0.22) : shade(c, 0.08)) : c;
    case 'hair':    return x % 3 === 0 ? shade(c, 0.1) : c;
    case 'cotton':
    default:        return h > 0.86 ? shade(c, 0.06) : c;
  }
}

// DBから来たデータを安全な値に正規化（色や種類を検証）
function normalizeItems(raw) {
  const r = (raw && typeof raw === 'object') ? raw : {};
  const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  const pick = (v, dict, def) => (Object.prototype.hasOwnProperty.call(dict, v) ? v : def);
  const out = {};
  for (const k of Object.keys(DEFAULT_ITEMS)) {
    const def = DEFAULT_ITEMS[k];
    if (k.endsWith('Color') || ['skin', 'hair', 'shoes'].includes(k)) out[k] = isColor(r[k]) ? r[k] : def;
    else if (typeof def === 'boolean') out[k] = r[k] === true;
    else out[k] = def;
  }
  out.top = pick(r.top, TOPS, DEFAULT_ITEMS.top);
  out.outer = pick(r.outer, OUTERS, DEFAULT_ITEMS.outer);
  out.bottom = pick(r.bottom, BOTTOMS, DEFAULT_ITEMS.bottom);
  out.topMat = pick(r.topMat, MATERIALS, DEFAULT_ITEMS.topMat);
  out.outerMat = pick(r.outerMat, MATERIALS, DEFAULT_ITEMS.outerMat);
  out.bottomMat = pick(r.bottomMat, MATERIALS, DEFAULT_ITEMS.bottomMat);
  return out;
}

function renderAvatar(raw, size = 'md') {
  const a = normalizeItems(raw);
  const g = Array.from({ length: AV_H }, () => Array(AV_W).fill(null));
  const put = (x, y, c) => {
    const yy = y + AV_OY;
    if (x >= 0 && x < AV_W && yy >= 0 && yy < AV_H) g[yy][x] = c;
  };
  const fill = (x0, y0, x1, y1, c) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, typeof c === 'function' ? c(x, y) : c);
  };

  const skin = a.skin;
  const skinD = shade(skin, -0.14);

  // --- 頭・顔 ---
  fill(4, 0, 11, 7, skin);
  fill(4, 0, 11, 1, (x, y) => tex('hair', a.hair, x, y));
  [[4, 2], [5, 2], [10, 2], [11, 2], [4, 3], [11, 3], [7, 2]].forEach(([x, y]) => put(x, y, a.hair));
  put(5, 4, '#ffffff'); put(6, 4, '#2b2b3a');
  put(9, 4, '#2b2b3a'); put(10, 4, '#ffffff');
  const blush = mix(skin, '#ff7a8a', 0.4);
  put(5, 5, blush); put(10, 5, blush);
  put(7, 6, skinD); put(8, 6, skinD);

  // --- 腕・脚（素肌） ---
  fill(0, 8, 3, 19, skin);
  fill(12, 8, 15, 19, skin);
  fill(4, 20, 11, 29, skin);
  put(7, 25, skinD); put(8, 25, skinD);

  // --- 靴 ---
  const sh = (x, y) => (y === 31 ? shade(a.shoes, -0.25) : a.shoes);
  fill(4, 30, 7, 31, sh); fill(8, 30, 11, 31, sh);
  put(5, 30, shade(a.shoes, 0.2)); put(9, 30, shade(a.shoes, 0.2));

  // --- ボトムス ---
  const bc = (x, y) => tex(a.bottomMat, a.bottomColor, x, y);
  const bD = shade(a.bottomColor, -0.2);
  if (a.bottom === 'shorts') {
    fill(4, 20, 11, 23, bc);
    fill(4, 20, 11, 20, bD);
    put(7, 22, bD); put(7, 23, bD);
  } else if (a.bottom === 'pants') {
    fill(4, 20, 11, 29, bc);
    fill(4, 20, 11, 20, bD);
    for (let y = 22; y <= 29; y++) put(7, y, shade(a.bottomColor, -0.12));
    fill(4, 29, 7, 29, bD); fill(8, 29, 11, 29, bD);
  } else if (a.bottom === 'skirt') {
    fill(4, 20, 11, 24, bc);
    put(3, 24, bc(3, 24)); put(12, 24, bc(12, 24));
    fill(3, 24, 12, 24, (x) => shade(a.bottomColor, x % 2 ? -0.12 : 0));
  } else if (a.bottom === 'longskirt') {
    fill(4, 20, 11, 28, bc);
    fill(3, 24, 3, 28, bc); fill(12, 24, 12, 28, bc);
    for (let y = 22; y <= 28; y++) { put(6, y, shade(a.bottomColor, -0.1)); put(9, y, shade(a.bottomColor, -0.1)); }
  }

  // --- トップス ---
  const T = a.topColor;
  const tc = (x, y) => tex(a.topMat, T, x, y);
  const tD = shade(T, -0.18);
  const sleeveEnd = a.top === 'tshirt' ? 10 : 18;
  fill(4, 8, 11, 19, tc);
  fill(0, 8, 3, sleeveEnd, tc);
  fill(12, 8, 15, sleeveEnd, tc);
  if (a.top === 'tshirt' || a.top === 'longsleeve') {
    put(7, 8, skin); put(8, 8, skin); put(6, 8, tD); put(9, 8, tD);
    fill(0, sleeveEnd, 3, sleeveEnd, tD); fill(12, sleeveEnd, 15, sleeveEnd, tD);
  } else if (a.top === 'shirt') {
    const light = shade(T, 0.35);
    put(5, 8, light); put(6, 8, light); put(9, 8, light); put(10, 8, light);
    put(7, 8, skin); put(8, 8, skin);
    for (let y = 9; y <= 19; y++) put(7, y, shade(T, 0.12));
    [11, 14, 17].forEach((y) => put(7, y, '#f6f6f6'));
    fill(0, 18, 3, 18, light); fill(12, 18, 15, 18, light);
  } else if (a.top === 'knit') {
    fill(5, 8, 10, 8, tD);
    fill(4, 19, 11, 19, tD);
    fill(0, 18, 3, 18, tD); fill(12, 18, 15, 18, tD);
  } else if (a.top === 'hoodie') {
    fill(4, 8, 11, 8, tD);
    put(6, 9, '#f4f4f4'); put(6, 10, '#f4f4f4'); put(9, 9, '#f4f4f4'); put(9, 10, '#f4f4f4');
    fill(5, 15, 10, 15, tD); put(5, 16, tD); put(10, 16, tD); put(5, 17, tD); put(10, 17, tD);
    fill(4, 19, 11, 19, tD);
    fill(0, 18, 3, 18, tD); fill(12, 18, 15, 18, tD);
  }

  // --- アウター ---
  if (a.outer !== 'none') {
    const O = a.outerColor;
    const oc = (x, y) => tex(a.outerMat, O, x, y);
    const oD = shade(O, -0.22);
    fill(0, 8, 3, 18, oc); fill(12, 8, 15, 18, oc);
    fill(0, 18, 3, 18, oD); fill(12, 18, 15, 18, oD);

    if (a.outer === 'cardigan') {
      fill(4, 8, 6, 19, oc); fill(9, 8, 11, 19, oc);
      [10, 13, 16].forEach((y) => put(6, y, shade(O, 0.4)));
      fill(4, 19, 6, 19, oD); fill(9, 19, 11, 19, oD);
    } else if (a.outer === 'jacket') {
      fill(4, 8, 6, 19, oc); fill(9, 8, 11, 19, oc);
      for (let y = 8; y <= 10; y++) { put(6, y, oD); put(9, y, oD); }
      put(5, 16, oD); put(10, 16, oD);
      put(6, 14, shade(O, 0.4));
    } else if (a.outer === 'trench') {
      fill(4, 8, 11, 25, oc);
      fill(5, 8, 10, 8, oD); put(7, 8, tc(7, 8)); put(8, 8, tc(8, 8));
      fill(4, 15, 11, 15, shade(O, -0.3)); put(7, 15, '#c9a46a'); put(8, 15, '#c9a46a');
      [[6, 10], [9, 10], [6, 12], [9, 12]].forEach(([x, y]) => put(x, y, shade(O, -0.35)));
      for (let y = 16; y <= 25; y++) put(8, y, oD);
    } else if (a.outer === 'coat') {
      fill(4, 8, 11, 25, oc);
      fill(5, 8, 10, 8, oD);
      for (let y = 9; y <= 25; y++) put(7, y, shade(O, -0.14));
      [11, 14, 17, 20].forEach((y) => put(8, y, shade(O, -0.4)));
    } else if (a.outer === 'down') {
      fill(4, 8, 11, 21, oc);
      fill(4, 8, 11, 8, shade(O, -0.1));
      for (let y = 9; y <= 21; y++) put(7, y, shade(O, -0.3));
      fill(4, 21, 11, 21, oD);
    }
  }

  // --- 小物 ---
  if (a.muffler) {
    const M = a.mufflerColor;
    fill(4, 8, 11, 9, (x, y) => tex('knit', M, x, y));
    fill(9, 10, 10, 13, (x, y) => tex('knit', M, x, y));
    put(9, 14, shade(M, 0.3)); put(10, 14, shade(M, 0.3));
  }
  if (a.gloves) {
    fill(0, 19, 3, 19, a.glovesColor); fill(12, 19, 15, 19, a.glovesColor);
  }
  if (a.hat) {
    const H = a.hatColor;
    fill(3, 0, 12, 2, (x, y) => tex('knit', H, x, y));
    fill(3, 2, 12, 2, shade(H, -0.2));
    const pom = shade(H, 0.55);
    fill(7, -2, 8, -1, pom);
  }

  // 端に軽い陰影（立体感）
  for (let y = 0; y < AV_H; y++) {
    if (g[y][0]) g[y][0] = shade(g[y][0], -0.08);
    if (g[y][15]) g[y][15] = shade(g[y][15], -0.08);
  }

  // SVG化（同じ色が横に続く部分はまとめる）
  let rects = '';
  for (let y = 0; y < AV_H; y++) {
    let x = 0;
    while (x < AV_W) {
      const c = g[y][x];
      if (!c) { x++; continue; }
      let w = 1;
      while (x + w < AV_W && g[y][x + w] === c) w++;
      rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;
      x += w;
    }
  }
  return `<div class="avatar avatar-${size}"><svg viewBox="0 0 ${AV_W} ${AV_H}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="服装アバター">${rects}</svg></div>`;
}

function itemsSummary(raw) {
  const a = normalizeItems(raw);
  const parts = [];
  if (a.outer !== 'none') parts.push(`${OUTERS[a.outer]}(${MATERIALS[a.outerMat]})`);
  parts.push(`${TOPS[a.top]}(${MATERIALS[a.topMat]})`);
  parts.push(`${BOTTOMS[a.bottom]}(${MATERIALS[a.bottomMat]})`);
  if (a.hat) parts.push('ニット帽');
  if (a.muffler) parts.push('マフラー');
  if (a.gloves) parts.push('手袋');
  return parts.join('・');
}

// ---------------------------------------------------------
// 気温 → 服装のおすすめ
// ---------------------------------------------------------
function suggestFor(temp) {
  const base = { ...DEFAULT_ITEMS };
  if (temp >= 28) return { text: '半袖＋リネンや綿の薄手で。日差し対策も忘れずに。', items: { ...base, top: 'tshirt', topMat: 'linen', topColor: '#ffffff', bottom: 'shorts', bottomMat: 'cotton', bottomColor: '#c8b48a' } };
  if (temp >= 25) return { text: '半袖Tシャツ1枚でOK。薄手のパンツがおすすめ。', items: { ...base, top: 'tshirt', topMat: 'cotton', topColor: '#7fb3d5', bottom: 'pants', bottomMat: 'cotton', bottomColor: '#d8cbb0' } };
  if (temp >= 21) return { text: '長袖シャツ1枚。暑ければ袖をまくって。', items: { ...base, top: 'shirt', topMat: 'cotton', topColor: '#cfe3f2', bottom: 'pants', bottomMat: 'denim', bottomColor: '#3f5f8f' } };
  if (temp >= 17) return { text: '長袖＋薄手のカーディガン。脱ぎ着しやすく。', items: { ...base, top: 'longsleeve', topMat: 'cotton', topColor: '#f4f1ea', outer: 'cardigan', outerMat: 'knit', outerColor: '#9cb380', bottom: 'pants', bottomMat: 'denim', bottomColor: '#3f5f8f' } };
  if (temp >= 13) return { text: 'ニット＋ジャケット。風があると肌寒い気温。', items: { ...base, top: 'knit', topMat: 'knit', topColor: '#e8d9b5', outer: 'jacket', outerMat: 'wool', outerColor: '#5b6b7f', bottom: 'pants', bottomMat: 'cotton', bottomColor: '#4a4a52' } };
  if (temp >= 9) return { text: 'ニット＋トレンチコート。首元が冷えやすい。', items: { ...base, top: 'knit', topMat: 'knit', topColor: '#d9c7a7', outer: 'trench', outerMat: 'cotton', outerColor: '#c4a574', bottom: 'pants', bottomMat: 'wool', bottomColor: '#4a4a52' } };
  if (temp >= 5) return { text: 'ウールコート＋マフラー。しっかり防寒を。', items: { ...base, top: 'knit', topMat: 'knit', topColor: '#f0e6d6', outer: 'coat', outerMat: 'wool', outerColor: '#6b4f3a', bottom: 'pants', bottomMat: 'wool', bottomColor: '#3b3b46', muffler: true, mufflerColor: '#b03a2e' } };
  return { text: 'ダウン＋マフラー＋手袋＋帽子。真冬の装備で。', items: { ...base, top: 'knit', topMat: 'knit', topColor: '#f0e6d6', outer: 'down', outerMat: 'down', outerColor: '#2f4a6d', bottom: 'pants', bottomMat: 'wool', bottomColor: '#3b3b46', muffler: true, mufflerColor: '#d9a441', gloves: true, glovesColor: '#6d4c41', hat: true, hatColor: '#e07a5f' } };
}

function diffAdvice(diff) {
  if (diff >= 12) return '🌡 寒暖差がとても大きい日。朝晩用の上着は必須、昼は脱いで持ち歩ける服を。';
  if (diff >= 8) return '🌡 寒暖差が大きめ。カーディガンなど脱ぎ着しやすい羽織りがあると安心。';
  if (diff >= 5) return '🌡 やや寒暖差あり。薄手の羽織りを1枚あると便利。';
  return '🌡 一日を通して気温は安定。朝の服装のままで過ごせそう。';
}

function weatherIcon(code) {
  if (code === 0) return '☀';
  if (code <= 3) return '⛅';
  if (code <= 48) return '🌫';
  if (code <= 67) return '☔';
  if (code <= 77) return '❄';
  if (code <= 82) return '☔';
  if (code <= 86) return '❄';
  return '⛈';
}

// ---------------------------------------------------------
// 天気取得
// ---------------------------------------------------------
async function loadWeather() {
  const region = state.profile.region;
  const [lat, lon] = REGIONS[region] || REGIONS['東京都'];
  $('home-region').textContent = region;
  $('today-label').textContent = jstLabel();
  $('suggest-list').innerHTML = '<p class="muted">天気を取得中…</p>';

  try {
    const url = `${WEATHER_API}?latitude=${lat}&longitude=${lon}` +
      '&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min,weather_code' +
      '&timezone=Asia%2FTokyo&forecast_days=1';
    const res = await fetch(url);
    if (!res.ok) throw new Error('天気APIエラー ' + res.status);
    const data = await res.json();

    const temps = data.hourly.temperature_2m; // 0時〜23時
    const avg = (from, to) => {
      const arr = temps.slice(from, to + 1);
      return Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10;
    };
    const max = Math.round(data.daily.temperature_2m_max[0] * 10) / 10;
    const min = Math.round(data.daily.temperature_2m_min[0] * 10) / 10;

    state.weather = {
      max, min, code: data.daily.weather_code[0],
      slots: { morning: avg(6, 9), day: avg(12, 15), night: avg(18, 21) },
    };
    renderWeather();
  } catch (e) {
    console.error(e);
    state.weather = null;
    $('temp-max').textContent = '--';
    $('temp-min').textContent = '--';
    $('temp-diff').textContent = '--';
    $('diff-advice').textContent = '天気を取得できませんでした。時間をおいて再読み込みしてください。';
    $('suggest-list').innerHTML = '<p class="muted">天気が取得できないため、おすすめを表示できません。</p>';
  }
}

function renderWeather() {
  const w = state.weather;
  $('temp-max').textContent = `${w.max}℃`;
  $('temp-min').textContent = `${w.min}℃`;
  const diff = Math.round((w.max - w.min) * 10) / 10;
  $('temp-diff').textContent = `${diff}℃`;
  $('diff-advice').textContent = diffAdvice(diff);
  $('weather-icon').textContent = weatherIcon(w.code);

  const slots = [
    ['morning', '朝', '6〜9時'],
    ['day', '昼', '12〜15時'],
    ['night', '夜', '18〜21時'],
  ];
  $('suggest-list').innerHTML = slots.map(([key, label, hours]) => {
    const t = w.slots[key];
    const s = suggestFor(t);
    return `
      <div class="suggest slot-${key}">
        <div class="suggest-slot">${label} <span class="muted small">${hours}</span></div>
        <div class="suggest-temp">${t}℃</div>
        ${renderAvatar(s.items, 'md')}
        <p class="suggest-text">${escapeHtml(s.text)}</p>
      </div>`;
  }).join('');
}

// ---------------------------------------------------------
// みんなの服装（フィード）
// ---------------------------------------------------------
async function loadFeed() {
  const feed = $('feed');
  feed.innerHTML = '<p class="muted">読み込み中…</p>';

  let q = sb.from('outfits')
    .select('id, user_id, region, outfit_date, items, comment, temp_max, temp_min, created_at, profiles(nickname), likes(count)')
    .eq('region', state.profile.region)
    .order('created_at', { ascending: false })
    .limit(60);

  q = state.range === 'today' ? q.eq('outfit_date', jstDate()) : q.gte('outfit_date', jstDate(-6));

  const { data: posts, error } = await q;
  if (error) {
    console.error(error);
    feed.innerHTML = `<p class="muted">${escapeHtml(translateError(error))}</p>`;
    return;
  }
  if (!posts.length) {
    feed.innerHTML = '<p class="muted">まだ投稿がありません。右下の「＋ 服装を登録」から最初の投稿をしてみよう！</p>';
    return;
  }

  // 自分がいいね済みの投稿を取得
  const ids = posts.map((p) => p.id);
  const { data: myLikes } = await sb.from('likes')
    .select('outfit_id')
    .eq('user_id', state.user.id)
    .in('outfit_id', ids);
  const likedSet = new Set((myLikes || []).map((l) => l.outfit_id));

  feed.innerHTML = posts.map((p) => {
    const mine = p.user_id === state.user.id;
    const liked = likedSet.has(p.id);
    const count = (p.likes && p.likes[0] && p.likes[0].count) || 0;
    const name = (p.profiles && p.profiles.nickname) || 'ななし';
    const time = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(p.created_at));
    const tempText = (p.temp_max != null && p.temp_min != null) ? `${p.temp_min}〜${p.temp_max}℃` : '';
    return `
      <article class="post ${mine ? 'mine' : ''}" data-id="${p.id}">
        <div class="post-avatar">${renderAvatar(p.items, 'md')}</div>
        <div class="post-name">${escapeHtml(name)}${mine ? '（自分）' : ''}</div>
        <div class="post-meta">${escapeHtml(time)} ${escapeHtml(tempText)}</div>
        <p class="post-items">${escapeHtml(itemsSummary(p.items))}</p>
        ${p.comment ? `<p class="post-comment">${escapeHtml(p.comment)}</p>` : ''}
        <div class="post-actions">
          <button class="like-btn ${liked ? 'liked' : ''}" data-like="${p.id}" data-liked="${liked}" data-count="${count}" type="button"
            ${mine ? 'disabled title="自分の投稿にはいいねできません"' : ''} aria-pressed="${liked}">
            ${liked ? '♥' : '♡'} <span>${count}</span>
          </button>
          ${mine ? `<button class="del-btn" data-del="${p.id}" type="button">削除</button>` : ''}
        </div>
      </article>`;
  }).join('');
}

async function toggleLike(btn) {
  const id = Number(btn.dataset.like);
  const liked = btn.dataset.liked === 'true';
  let count = Number(btn.dataset.count);
  btn.disabled = true;

  const { error } = liked
    ? await sb.from('likes').delete().eq('outfit_id', id).eq('user_id', state.user.id)
    : await sb.from('likes').insert({ outfit_id: id, user_id: state.user.id });

  btn.disabled = false;
  if (error) { showToast(translateError(error)); return; }

  count += liked ? -1 : 1;
  btn.dataset.liked = String(!liked);
  btn.dataset.count = String(count);
  btn.classList.toggle('liked', !liked);
  btn.setAttribute('aria-pressed', String(!liked));
  btn.innerHTML = `${!liked ? '♥' : '♡'} <span>${count}</span>`;
}

async function deletePost(id) {
  if (!confirm('この投稿を削除しますか？')) return;
  const { error } = await sb.from('outfits').delete().eq('id', id).eq('user_id', state.user.id);
  if (error) { showToast(translateError(error)); return; }
  showToast('削除しました');
  loadFeed();
}

// ---------------------------------------------------------
// 服装登録エディタ
// ---------------------------------------------------------
const ED_FIELDS = ['top', 'topMat', 'topColor', 'outer', 'outerMat', 'outerColor',
  'bottom', 'bottomMat', 'bottomColor', 'hat', 'hatColor', 'muffler', 'mufflerColor',
  'gloves', 'glovesColor', 'skin', 'hair', 'shoes'];

function setupEditorOptions() {
  fillSelect($('ed-top'), TOPS);
  fillSelect($('ed-outer'), OUTERS);
  fillSelect($('ed-bottom'), BOTTOMS);
  fillSelect($('ed-topMat'), MATERIALS);
  fillSelect($('ed-outerMat'), MATERIALS);
  fillSelect($('ed-bottomMat'), MATERIALS);
}

function writeEditor(items) {
  ED_FIELDS.forEach((k) => {
    const el = $('ed-' + k);
    if (el.type === 'checkbox') el.checked = !!items[k];
    else el.value = items[k];
  });
  updateEditorPreview();
}

function readEditor() {
  const items = {};
  ED_FIELDS.forEach((k) => {
    const el = $('ed-' + k);
    items[k] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return normalizeItems(items);
}

function updateEditorPreview() {
  state.editorItems = readEditor();
  $('editor-avatar').outerHTML = renderAvatar(state.editorItems, 'lg').replace('class="avatar', 'id="editor-avatar" class="avatar');
  const noOuter = $('ed-outer').value === 'none';
  $('ed-outerMat').disabled = noOuter;
  $('ed-outerColor').disabled = noOuter;
}

function currentSuggestItems() {
  if (!state.weather) return null;
  const s = suggestFor(state.weather.slots.day);
  // 肌・髪・靴は今の設定を引き継ぐ
  const cur = readEditor();
  return { ...s.items, skin: cur.skin, hair: cur.hair, shoes: cur.shoes };
}

function openOutfitModal() {
  hideMessage($('outfit-message'));
  $('ed-comment').value = '';
  writeEditor(state.editorItems);
  openModal('modal-outfit');
}

async function submitOutfit(e) {
  e.preventDefault();
  const msg = $('outfit-message');
  const btn = e.submitter || e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  hideMessage(msg);

  const row = {
    user_id: state.user.id,
    region: state.profile.region,
    outfit_date: jstDate(),
    items: readEditor(),
    comment: $('ed-comment').value.trim() || null,
    temp_max: state.weather ? state.weather.max : null,
    temp_min: state.weather ? state.weather.min : null,
  };
  const { error } = await sb.from('outfits').insert(row);
  btn.disabled = false;
  if (error) { showMessage(msg, translateError(error), true); return; }

  closeModal('modal-outfit');
  showToast('服装を登録しました！');
  state.range = 'today';
  document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.range === 'today'));
  loadFeed();
}

// ---------------------------------------------------------
// 設定（ニックネーム・地域変更）
// ---------------------------------------------------------
function openSettings() {
  hideMessage($('settings-message'));
  $('set-nickname').value = state.profile.nickname;
  $('set-region').value = state.profile.region;
  openModal('modal-settings');
}

async function submitSettings(e) {
  e.preventDefault();
  const msg = $('settings-message');
  const nickname = $('set-nickname').value.trim();
  const region = $('set-region').value;
  if (!nickname) { showMessage(msg, 'ニックネームを入力してください。', true); return; }

  const { data, error } = await sb.from('profiles')
    .update({ nickname, region })
    .eq('id', state.user.id)
    .select()
    .single();
  if (error) { showMessage(msg, translateError(error), true); return; }

  state.profile = data;
  closeModal('modal-settings');
  showToast('保存しました');
  loadWeather();
  loadFeed();
}

// ---------------------------------------------------------
// モーダル共通
// ---------------------------------------------------------
function openModal(id) { $(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { $(id).classList.add('hidden'); document.body.style.overflow = ''; }

// ---------------------------------------------------------
// 認証
// ---------------------------------------------------------
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  $('tab-login').classList.toggle('active', isLogin);
  $('tab-signup').classList.toggle('active', !isLogin);
  $('form-login').classList.toggle('hidden', !isLogin);
  $('form-signup').classList.toggle('hidden', isLogin);
  hideMessage($('auth-message'));
}

async function handleLogin(e) {
  e.preventDefault();
  const msg = $('auth-message');
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  hideMessage(msg);
  const { error } = await sb.auth.signInWithPassword({
    email: $('login-email').value.trim(),
    password: $('login-password').value,
  });
  btn.disabled = false;
  if (error) showMessage(msg, translateError(error), true);
}

async function handleSignup(e) {
  e.preventDefault();
  const msg = $('auth-message');
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  hideMessage(msg);

  const nickname = $('signup-nickname').value.trim();
  const region = $('signup-region').value;
  const { data, error } = await sb.auth.signUp({
    email: $('signup-email').value.trim(),
    password: $('signup-password').value,
    options: {
      // DBトリガーがこの値を使って profiles を作成する
      data: { nickname, region },
      emailRedirectTo: window.location.origin,
    },
  });
  btn.disabled = false;
  if (error) { showMessage(msg, translateError(error), true); return; }

  if (!data.session) {
    showMessage(msg, '確認メールを送信しました。メール内のリンクを開いてから、ログインしてください。');
    switchAuthTabKeepMessage();
  }
  // セッションがある場合（メール確認OFF）は onAuthStateChange でホームへ
}

function switchAuthTabKeepMessage() {
  $('tab-login').classList.add('active');
  $('tab-signup').classList.remove('active');
  $('form-login').classList.remove('hidden');
  $('form-signup').classList.add('hidden');
}

async function handleLogout() {
  await sb.auth.signOut();
}

// プロフィール取得（無ければ作成）
async function loadProfile(user) {
  let { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  if (!data) {
    const meta = user.user_metadata || {};
    const ins = await sb.from('profiles').insert({
      id: user.id,
      nickname: (meta.nickname || 'ななし').slice(0, 20),
      region: REGIONS[meta.region] ? meta.region : '東京都',
    }).select().single();
    if (ins.error) throw ins.error;
    data = ins.data;
  }
  return data;
}

// ---------------------------------------------------------
// 画面切り替え
// ---------------------------------------------------------
function showScreen(name) {
  ['loading', 'auth', 'home'].forEach((s) => $('screen-' + s).classList.toggle('hidden', s !== name));
  const home = name === 'home';
  $('header-user').classList.toggle('hidden', !home);
  $('btn-new-outfit').classList.toggle('hidden', !home);
}

async function onSessionChange(session) {
  if (!session) {
    state.user = null;
    state.profile = null;
    state.loadedUserId = null;
    showScreen('auth');
    return;
  }
  if (state.loadedUserId === session.user.id) return; // 二重読み込み防止
  state.loadedUserId = session.user.id;
  state.user = session.user;
  showScreen('loading');
  try {
    state.profile = await loadProfile(session.user);
    showScreen('home');
    await loadWeather();
    // 初回はエディタをおすすめで初期化
    const sug = state.weather ? suggestFor(state.weather.slots.day).items : DEFAULT_ITEMS;
    state.editorItems = normalizeItems(sug);
    loadFeed();
  } catch (e) {
    console.error(e);
    state.loadedUserId = null;
    showScreen('auth');
    showMessage($('auth-message'), 'プロフィールの読み込みに失敗しました：' + translateError(e), true);
  }
}

// ---------------------------------------------------------
// 初期化
// ---------------------------------------------------------
function init() {
  fillSelect($('signup-region'), regionOptions(), '東京都');
  fillSelect($('set-region'), regionOptions());
  setupEditorOptions();

  $('tab-login').addEventListener('click', () => switchAuthTab('login'));
  $('tab-signup').addEventListener('click', () => switchAuthTab('signup'));
  $('form-login').addEventListener('submit', handleLogin);
  $('form-signup').addEventListener('submit', handleSignup);
  $('btn-logout').addEventListener('click', handleLogout);
  $('btn-settings').addEventListener('click', openSettings);
  $('form-settings').addEventListener('submit', submitSettings);
  $('btn-new-outfit').addEventListener('click', openOutfitModal);
  $('form-outfit').addEventListener('submit', submitOutfit);
  $('btn-apply-suggest').addEventListener('click', () => {
    const items = currentSuggestItems();
    if (items) writeEditor(items); else showToast('天気が取得できていません');
  });

  // エディタの入力が変わったらプレビュー更新
  ED_FIELDS.forEach((k) => {
    const el = $('ed-' + k);
    el.addEventListener('input', updateEditorPreview);
    el.addEventListener('change', updateEditorPreview);
  });

  // モーダルを閉じる（✕ボタン・背景クリック・Escキー）
  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-close]')) closeModal(m.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal:not(.hidden)').forEach((m) => closeModal(m.id));
  });

  // 期間切り替え
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.range = b.dataset.range;
      document.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
      loadFeed();
    });
  });

  // いいね・削除（イベント委譲）
  $('feed').addEventListener('click', (e) => {
    const likeBtn = e.target.closest('[data-like]');
    if (likeBtn && !likeBtn.disabled) { toggleLike(likeBtn); return; }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) deletePost(Number(delBtn.dataset.del));
  });

  // 認証状態の監視（コールバック内で直接awaitしないよう setTimeout で逃がす）
  sb.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => onSessionChange(session), 0);
  });
}

document.addEventListener('DOMContentLoaded', init);
