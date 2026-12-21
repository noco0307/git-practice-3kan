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
// ファッションのジャンル（キーはDBに保存するので変えないこと。表示名は変えてよい）
const STYLES = {
  casual: 'カジュアル', kireime: 'きれいめ', street: 'ストリート', natural: 'ナチュラル',
  mode: 'モード', feminine: 'フェミニン', sporty: 'スポーティ',
};
const HAIR_STYLES = { short: 'ショート', long: 'ロング' };
const MATERIALS = {
  cotton: '綿', linen: 'リネン', denim: 'デニム', knit: 'ニット', wool: 'ウール',
  fleece: 'フリース', down: 'ダウン', leather: 'レザー', nylon: 'ナイロン',
};

const DEFAULT_ITEMS = {
  skin: '#f3cfae', hair: '#4a3222', hairStyle: 'short', shoes: '#3b3b46',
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
  posts: new Map(), // 表示中の投稿（id → 投稿＋ニックネーム・いいね情報）
  openPostId: null,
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

// ジャンルのボタン（1つだけ選べる）を作る
function renderStyleChoices(containerId, name, selected) {
  $(containerId).innerHTML = Object.entries(STYLES).map(([v, label]) => `
    <label class="chip-choice"><input type="radio" name="${name}" value="${v}" ${v === selected ? 'checked' : ''}><span>${label}</span></label>`).join('');
}
function readStyleChoice(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el && STYLES[el.value] ? el.value : null;
}
const styleTag = (style) => (STYLES[style] ? `<span class="style-tag">${STYLES[style]}</span>` : '');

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
// アバター描画（のっぺりした塗りで、襟・ボタン・リブなどを「少し濃い色の面」で表現）
//   座標は 160×212。体 → ボトムス → トップス → アウター → 小物 の順に重ねる
// ---------------------------------------------------------
let avatarSeq = 0; // SVG内パターンIDの重複防止用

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
function isDark(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 < 110;
}
const dk = (c, a) => shade(c, -a); // 暗くする
const lt = (c, a) => shade(c, a);  // 明るくする

// ---- 描画の部品 ----
const EDGE = 'stroke="rgba(0,0,0,.14)" stroke-width="1"'; // ごく薄いふち
const seam = (c, a = 0.25, w = 1.3) => `fill="none" stroke="${dk(c, a)}" stroke-width="${w}" stroke-linecap="round"`;
const mirrorSvg = (svg) => `${svg}<g transform="translate(160 0) scale(-1 1)">${svg}</g>`;
const btns = (x, ys, c, r = 2.2) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dk(c, 0.45)}"/>`).join('');
// リブ（ニットのすそ・袖口の細かい縦じま）
function rib(x, y, w, h, c) {
  let d = '';
  for (let i = x + 2.5; i < x + w - 1; i += 3) d += `M${i.toFixed(1)} ${y + 1}v${h - 2}`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${dk(c, 0.1)}"/><path d="${d}" ${seam(c, 0.25, 0.8)}/>`;
}
const sleevesR = (y, h, x = 41, w = 13) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><rect x="${160 - x - w}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
const TORSO_R = '<rect x="54" y="68" width="52" height="66" rx="12"/>';
const crewNeck = (c) => `<path d="M69 68.5q11 10 22 0" fill="none" stroke="${dk(c, 0.22)}" stroke-width="3"/>`;
// 前の開いた羽織り（len：すその位置、w：前身ごろの幅）
const openFront = (len, w) =>
  `<rect x="39" y="70" width="16" height="58" rx="7"/><rect x="105" y="70" width="16" height="58" rx="7"/>` +
  `<path d="M52 68h${w}v${len - 68}h-${w + 2}q-2 0-2-4v-${len - 80}q0-8 4-8z"/>` +
  `<path d="M108 68h-${w}v${len - 68}h${w + 2}q2 0 2-4v-${len - 80}q0-8-4-8z"/>`;
const pleatLines = Array.from({ length: 7 }, (_, i) => `M${80 + (i - 3) * 6} 128L${80 + (i - 3) * 9.5} 173`).join('');
const wavyHem = (() => { let d = 'M60 122h40l11 70'; for (let i = 0; i < 6; i++) d += 'q-5.17 4-10.33 0'; return d + 'z'; })();

// 素材ごとの模様（SVGパターン）。服の形の上にうっすら重ねる
function materialPattern(id, mat, ink) {
  const o = ink === '#ffffff' ? 0.14 : 0.11;
  const line = (d, sw = 0.8) => `<path d="${d}" stroke="${ink}" stroke-opacity="${o}" stroke-width="${sw}" fill="none"/>`;
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" fill-opacity="${o}"/>`;
  let size = 6; let body = '';
  switch (mat) {
    case 'knit':    size = 4;  body = line('M2,0 V4', 1.1); break;                                   // 縦の編み目
    case 'denim':   size = 4;  body = line('M0,4 L4,0') + line('M-1,1 L1,-1') + line('M3,5 L5,3'); break; // 綾織りの斜線
    case 'linen':   size = 5;  body = line('M0,2.5 H5', 0.5) + line('M2.5,0 V5', 0.5); break;       // ざっくりした格子
    case 'wool':    size = 7;  body = dot(1.5, 2, 0.7) + dot(5, 5.5, 0.6) + dot(4.5, 1, 0.4); break; // 粒感
    case 'fleece':  size = 6;  body = `<circle cx="3" cy="3" r="1.6" fill="none" stroke="${ink}" stroke-opacity="${o}" stroke-width="0.6"/>`; break;
    case 'leather': size = 18; body = line('M3,15 L10,4', 1.8); break;                              // ツヤ
    case 'nylon':   size = 6;  body = line('M0,3 H6', 0.6); break;                                  // 光沢の筋
    default: return ''; // 綿・ダウン：無地（ダウンは形で表現）
  }
  return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${body}</pattern>`;
}

function renderAvatar(raw, size = 'md') {
  const a = normalizeItems(raw);
  const uid = 'av' + (++avatarSeq);
  const defs = [];
  // 服の形（fill指定なしの図形）を、色＋素材の模様で塗る
  const wear = (shapes, color, mat, edge = true) => {
    let out = `<g fill="${color}" ${edge ? EDGE : ''}>${shapes}</g>`;
    const ink = isDark(color) ? '#ffffff' : '#000000';
    const id = `${uid}-${mat}-${ink === '#ffffff' ? 'w' : 'k'}`;
    if (!defs.some((d) => d.includes(`id="${id}"`))) {
      const p = materialPattern(id, mat, ink);
      if (p) defs.push(p);
    }
    if (defs.some((d) => d.includes(`id="${id}"`))) out += `<g fill="url(#${id})">${shapes}</g>`;
    return out;
  };

  const skin = a.skin; const hair = a.hair;
  let s = '';

  // ---- 後ろ髪（ロング） ----
  if (a.hairStyle === 'long') {
    s += `<path fill="${dk(hair, 0.12)}" d="M59 42q0-24 21-24q21 0 21 24v42q0 5-5 5H64q-5 0-5-5z"/>`;
  }

  // ---- 体 ----
  s += `<g fill="${skin}">` +
    '<rect x="65" y="128" width="11" height="74" rx="5"/><rect x="84" y="128" width="11" height="74" rx="5"/>' +
    '<rect x="41" y="74" width="13" height="58" rx="6"/><rect x="106" y="74" width="13" height="58" rx="6"/>' +
    '<rect x="56" y="68" width="48" height="66" rx="12"/>' +
    '<circle cx="47.5" cy="133" r="7"/><circle cx="112.5" cy="133" r="7"/>' +
    '<rect x="74" y="56" width="12" height="14"/><circle cx="80" cy="42" r="18"/></g>';
  s += `<g fill="${a.shoes}"><rect x="59" y="198" width="20" height="9" rx="4"/><rect x="81" y="198" width="20" height="9" rx="4"/></g>`;
  s += `<g fill="${lt(a.shoes, 0.25)}"><rect x="61" y="199.5" width="7" height="2" rx="1"/><rect x="83" y="199.5" width="7" height="2" rx="1"/></g>`;

  // ---- 顔・前髪 ----
  s += '<g fill="#2b2b33"><circle cx="73.5" cy="44" r="2"/><circle cx="86.5" cy="44" r="2"/></g>';
  s += `<g fill="${mix(skin, '#ff7a8a', 0.35)}" opacity=".7"><ellipse cx="69" cy="50" rx="3" ry="1.8"/><ellipse cx="91" cy="50" rx="3" ry="1.8"/></g>`;
  s += `<path d="M75 51q5 4 10 0" stroke="${dk(skin, 0.4)}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  s += `<path fill="${hair}" d="M61 44q-1-24 19-24q20 0 19 24q-4-12-19-13q-15 1-19 13z"/>`;
  if (a.hairStyle === 'long') {
    s += `<path fill="${hair}" d="M61 42q-3 26 2 40l7-1q-5-16-3-35zM99 42q3 26-2 40l-7-1q5-16 3-35z"/>`;
  } else {
    s += `<path fill="${hair}" d="M61 42q-2 9 1 15l4-1q-2-6-1-13zM99 42q2 9-1 15l-4-1q2-6 1-13z"/>`;
  }

  // ---- ボトムス ----
  const B = a.bottomColor; const bm = a.bottomMat;
  if (a.bottom === 'pants') {
    s += wear('<path d="M60 122h40l-2 76H82l-2-58-2 58H62z"/>', B, bm, false);
    s += `<rect x="60" y="122" width="40" height="6" fill="${dk(B, 0.18)}"/>`;
    s += `<g fill="${dk(B, 0.35)}"><rect x="65" y="122" width="2" height="6"/><rect x="93" y="122" width="2" height="6"/></g>`;
    if (bm === 'denim') {
      s += '<path d="M62 129q7 1 9 9M98 129q-7 1-9 9M80 128v9q0 2-3 3M66 142v52M94 142v52" fill="none" stroke="#d9a441" stroke-width=".9" stroke-dasharray="2 1.5"/>';
      s += '<circle cx="80" cy="125" r="1.6" fill="#d9a441"/>';
    } else {
      s += `<path d="M80 128v13M62 129q7 1 9 9M98 129q-7 1-9 9" ${seam(B)}/><path d="M70 146v50M90 146v50" stroke="${lt(B, 0.18)}" stroke-width="1.2"/>`;
    }
  } else if (a.bottom === 'shorts') {
    s += wear('<path d="M60 122h40l3 34H82l-2-14-2 14H57z"/>', B, bm, false);
    s += `<rect x="60" y="122" width="40" height="6" fill="${dk(B, 0.18)}"/>`;
    s += `<g fill="${dk(B, 0.15)}"><rect x="56.5" y="150" width="22" height="6.5" rx="2"/><rect x="81.5" y="150" width="22" height="6.5" rx="2"/></g>`;
    s += `<path d="M80 128v10M62 129q6 1 8 8M98 129q-6 1-8 8" ${seam(B)}/>`;
  } else if (a.bottom === 'skirt') {
    s += wear('<path d="M60 122h40l9 52H51z"/>', B, bm, false);
    s += `<rect x="60" y="122" width="40" height="6" fill="${dk(B, 0.15)}"/><path d="${pleatLines}" ${seam(B, 0.2, 1.1)}/>`;
  } else if (a.bottom === 'longskirt') {
    s += wear(`<path d="${wavyHem}"/>`, B, bm, false);
    s += `<rect x="60" y="122" width="40" height="6" fill="${dk(B, 0.15)}"/>`;
    s += `<path d="M66 128q-6 30-12 62M73 128q-3 30-6 64M80 128v64M87 128q3 30 6 64M94 128q6 30 12 62" ${seam(B, 0.14, 1.1)}/>`;
  }

  // ---- トップス ----
  const T = a.topColor; const tm = a.topMat;
  if (a.top === 'tshirt') {
    s += wear(sleevesR(72, 24) + TORSO_R, T, tm) + crewNeck(T);
    s += `<path d="M42 91h11M107 91h11M57 129h46" ${seam(T, 0.15)}/>`;
  } else if (a.top === 'longsleeve') {
    s += wear(sleevesR(72, 54) + TORSO_R, T, tm) + crewNeck(T);
    s += `<g fill="${dk(T, 0.14)}"><rect x="41" y="119" width="13" height="7" rx="3"/><rect x="106" y="119" width="13" height="7" rx="3"/></g>`;
    s += `<path d="M57 129h46" ${seam(T, 0.15)}/>`;
  } else if (a.top === 'shirt') {
    s += wear(sleevesR(72, 54) + TORSO_R, T, tm);
    s += `<g fill="${dk(T, 0.1)}"><rect x="41" y="118" width="13" height="8" rx="3"/><rect x="106" y="118" width="13" height="8" rx="3"/></g>`;
    s += `<path d="M80 76v56" ${seam(T, 0.2)}/>` + btns(80, [86, 99, 112, 125], T, 1.6);
    s += `<g fill="${lt(T, 0.55)}" ${EDGE}>${mirrorSvg('<path d="M65 67q7-1 15 9l-5 8q-8-6-10-17z"/>')}</g>`;
  } else if (a.top === 'knit') {
    const cable = (x) => `M${x} 75` + 'q4 4 0 8q-4 4 0 8'.repeat(3);
    s += wear(sleevesR(71, 57, 40, 15) + '<rect x="53" y="66" width="54" height="70" rx="13"/>', T, tm);
    s += rib(69, 61, 22, 9, T) + rib(53, 125, 54, 11, T) + rib(40, 118, 15, 10, T) + rib(105, 118, 15, 10, T);
    s += `<path d="${cable(73)}${cable(87)}" ${seam(T, 0.22, 1.4)}/>`;
  } else if (a.top === 'hoodie') {
    s += wear(sleevesR(71, 57, 40, 15) + '<rect x="53" y="66" width="54" height="70" rx="13"/>', T, tm);
    s += `<path fill="${dk(T, 0.15)}" ${EDGE} d="M58 74q-6-14 4-20q18 12 36 0q10 6 4 20q-22 12-44 0z"/>`;
    s += `<path d="M75 67v20M85 67v22" stroke="${lt(T, 0.7)}" stroke-width="1.6"/>`;
    s += `<g fill="${lt(T, 0.7)}"><rect x="73.8" y="86" width="2.4" height="4" rx="1"/><rect x="83.8" y="88" width="2.4" height="4" rx="1"/></g>`;
    s += `<path fill="${dk(T, 0.07)}" ${EDGE} d="M63 106h34l4 20H59z"/><path d="M63 106q2 10-4 20M97 106q-2 10 4 20" ${seam(T, 0.25)}/>`;
    s += rib(53, 128, 54, 8, T) + rib(40, 120, 15, 8, T) + rib(105, 120, 15, 8, T);
  }

  // ---- アウター ----
  const O = a.outerColor; const om = a.outerMat;
  if (a.outer === 'cardigan') {
    s += wear(openFront(140, 20), O, om, false);
    s += `<g fill="${dk(O, 0.14)}"><rect x="68" y="68" width="4" height="72"/><rect x="88" y="68" width="4" height="72"/></g>`;
    s += btns(70, [82, 96, 110, 124], O, 1.8) + rib(50, 133, 22, 7, O) + rib(88, 133, 22, 7, O) + rib(39, 120, 16, 8, O) + rib(105, 120, 16, 8, O);
  } else if (a.outer === 'jacket') {
    s += wear(openFront(162, 22), O, om, false);
    s += `<g fill="${dk(O, 0.12)}" ${EDGE}>${mirrorSvg('<path d="M74 68L59 70l4 8-4 4 15 24z"/>')}</g>`;
    s += `<path d="M57 94h10" stroke="${dk(O, 0.3)}" stroke-width="2"/>`;
    s += `<g fill="${dk(O, 0.2)}"><rect x="55" y="132" width="15" height="4" rx="1"/><rect x="90" y="132" width="15" height="4" rx="1"/></g>`;
    s += btns(72, [120], O, 2.5) + btns(47, [123], O, 1.2) + btns(113, [123], O, 1.2);
  } else if (a.outer === 'trench') {
    s += wear(openFront(190, 28), O, om, false);
    s += `<g fill="${dk(O, 0.12)}" ${EDGE}>${mirrorSvg('<path d="M80 72L57 68l4 12-6 6 21 24z"/>')}</g>`;
    s += `<path d="M80 110v80" ${seam(O, 0.3)}/>` + btns(72, [100, 150, 168], O) + btns(88, [100, 150, 168], O);
    s += `<rect x="50" y="128" width="60" height="8" fill="${dk(O, 0.22)}"/>`;
    s += `<rect x="75" y="126.5" width="10" height="11" rx="1.5" fill="none" stroke="${lt(O, 0.45)}" stroke-width="1.8"/>`;
    s += `<path d="M40 116h14M106 116h14" stroke="${dk(O, 0.25)}" stroke-width="3"/>`;
  } else if (a.outer === 'coat') {
    s += wear(openFront(184, 28), O, om, false);
    s += `<g fill="${dk(O, 0.12)}" ${EDGE}>${mirrorSvg('<path d="M80 74L60 67l3 9-5 5 22 19z"/>')}</g>`;
    s += `<path d="M80 100v84" ${seam(O, 0.3)}/>` + btns(85, [108, 128, 148, 168], O, 2.4);
    s += `<g fill="${dk(O, 0.18)}"><rect x="54" y="146" width="16" height="4" rx="1"/><rect x="90" y="146" width="16" height="4" rx="1"/></g>`;
    s += `<path d="M40 118h14M106 118h14" stroke="${dk(O, 0.22)}" stroke-width="2.5"/>`;
  } else if (a.outer === 'down') {
    s += wear('<rect x="36" y="68" width="20" height="62" rx="9"/><rect x="104" y="68" width="20" height="62" rx="9"/><rect x="49" y="64" width="62" height="96" rx="16"/>', O, om, false);
    s += `<g stroke="${dk(O, 0.3)}" stroke-width="2"><path d="M50 88h60M50 110h60M50 132h60M37 92h18M105 92h18M37 112h18M105 112h18"/></g>`;
    s += '<g stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".28" fill="none"><path d="M56 78q5-5 12-5M56 100q5-5 12-5M56 122q5-5 12-5M56 144q5-5 12-5M40 80q3-4 8-4M108 80q3-4 8-4"/></g>';
    s += `<rect x="63" y="60" width="34" height="15" rx="6" fill="${dk(O, 0.08)}" ${EDGE}/>`;
    s += `<path d="M80 62v97" stroke="${dk(O, 0.5)}" stroke-width="2"/><rect x="78" y="74" width="4" height="7" rx="1.5" fill="${lt(O, 0.6)}"/>`;
  }

  // ---- 手袋 ----
  if (a.gloves) {
    s += `<g fill="${a.glovesColor}"><circle cx="47.5" cy="133" r="7.5"/><circle cx="112.5" cy="133" r="7.5"/></g>`;
    s += `<g fill="${dk(a.glovesColor, 0.18)}"><rect x="40" y="126" width="15" height="3.5" rx="1.5"/><rect x="105" y="126" width="15" height="3.5" rx="1.5"/></g>`;
  }

  // ---- マフラー（首に巻いて前に垂らす） ----
  if (a.muffler) {
    const M = a.mufflerColor;
    s += wear('<rect x="62" y="58" width="36" height="12" rx="6"/><rect x="85" y="64" width="11" height="34" rx="4"/>', M, 'knit', false);
    s += `<path d="M70 58.5v11M78 58.5v11M85.5 76h10M85.5 86h10" stroke="${lt(M, 0.6)}" stroke-width="2"/>`;
    s += `<path d="M87 97v6M89.7 97v6M92.4 97v6M95 97v6" stroke="${M}" stroke-width="1.3" stroke-linecap="round"/>`;
  }

  // ---- ニット帽 ----
  if (a.hat) {
    const H = a.hatColor;
    s += wear('<path d="M61 37q-1-20 19-20q20 0 19 20z"/>', H, 'knit', false);
    s += rib(59, 33, 42, 8, H);
    s += `<circle cx="80" cy="15" r="5.5" fill="${lt(H, 0.5)}"/>`;
  }

  // 少し余白を削って表示（帽子のポンポンが入る範囲）
  return `<div class="avatar avatar-${size}"><svg viewBox="28 8 104 202" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="服装アバター">` +
    (defs.length ? `<defs>${defs.join('')}</defs>` : '') + s + '</svg></div>';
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
  out.hairStyle = Object.prototype.hasOwnProperty.call(HAIR_STYLES, r.hairStyle) ? r.hairStyle : DEFAULT_ITEMS.hairStyle;
  out.top = pick(r.top, TOPS, DEFAULT_ITEMS.top);
  out.outer = pick(r.outer, OUTERS, DEFAULT_ITEMS.outer);
  out.bottom = pick(r.bottom, BOTTOMS, DEFAULT_ITEMS.bottom);
  out.topMat = pick(r.topMat, MATERIALS, DEFAULT_ITEMS.topMat);
  out.outerMat = pick(r.outerMat, MATERIALS, DEFAULT_ITEMS.outerMat);
  out.bottomMat = pick(r.bottomMat, MATERIALS, DEFAULT_ITEMS.bottomMat);
  return out;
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
// みんなの服装（フィード）・自分の投稿・投稿の詳細
// ---------------------------------------------------------
// 投稿・ニックネーム・いいねを別々に取得して組み合わせる
// （テーブル同士の結合に頼らないので、つながり方の設定に左右されない）
async function loadFeed() {
  const feed = $('feed');
  feed.innerHTML = '<p class="muted">読み込み中…</p>';

  let q = sb.from('outfits')
    .select('id, user_id, region, outfit_date, items, comment, temp_max, temp_min, created_at')
    .order('created_at', { ascending: false })
    .limit(60);

  if (state.range === 'mine') q = q.eq('user_id', state.user.id);
  else {
    q = q.eq('region', state.profile.region);
    q = state.range === 'today' ? q.eq('outfit_date', jstDate()) : q.gte('outfit_date', jstDate(-6));
  }

  const { data: posts, error } = await q;
  if (error) {
    console.error(error);
    feed.innerHTML = `<p class="muted">投稿を読み込めませんでした：${escapeHtml(translateError(error))}</p>`;
    return;
  }
  if (!posts.length) {
    feed.innerHTML = state.range === 'mine'
      ? '<p class="muted">まだ服装を登録していません。右下の「＋ 服装を登録」から登録してみよう！</p>'
      : `<p class="muted">${state.range === 'today' ? 'きょうは' : 'この7日間は'}まだ投稿がありません。右下の「＋ 服装を登録」から最初の投稿をしてみよう！</p>`;
    return;
  }

  // ニックネームといいねをまとめて取得
  const ids = posts.map((p) => p.id);
  const userIds = [...new Set(posts.map((p) => p.user_id))];
  const [profRes, likeRes] = await Promise.all([
    sb.from('profiles').select('id, nickname, style').in('id', userIds)
      .then((r) => (r.error ? sb.from('profiles').select('id, nickname').in('id', userIds) : r)),
    sb.from('likes').select('outfit_id, user_id').in('outfit_id', ids),
  ]);
  if (profRes.error) console.error(profRes.error);
  if (likeRes.error) console.error(likeRes.error);

  const names = new Map((profRes.data || []).map((p) => [p.id, p.nickname]));
  const styles = new Map((profRes.data || []).map((p) => [p.id, p.style]));
  state.posts = new Map();
  posts.forEach((p) => {
    const likes = (likeRes.data || []).filter((l) => l.outfit_id === p.id);
    state.posts.set(p.id, {
      ...p,
      nickname: names.get(p.user_id) || 'ななし',
      style: styles.get(p.user_id) || null,
      likeCount: likes.length,
      liked: likes.some((l) => l.user_id === state.user.id),
      mine: p.user_id === state.user.id,
    });
  });

  feed.innerHTML = posts.map((p) => postCard(state.posts.get(p.id))).join('');
}

function postTime(p) {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(p.created_at));
}

function likeButton(p, big = false) {
  return `<button class="like-btn ${p.liked ? 'liked' : ''} ${big ? 'like-btn-lg' : ''}" data-like="${p.id}" type="button"
    ${p.mine ? 'disabled title="自分の投稿にはいいねできません"' : ''} aria-pressed="${p.liked}"
    aria-label="いいね">${p.liked ? '♥' : '♡'} <span>${p.likeCount}</span>${big && !p.mine ? (p.liked ? ' いいね済み' : ' いいね') : ''}</button>`;
}

function postCard(p) {
  const tempText = (p.temp_max != null && p.temp_min != null) ? `${p.temp_min}〜${p.temp_max}℃` : '';
  return `
    <article class="post ${p.mine ? 'mine' : ''}" data-open="${p.id}" tabindex="0" role="button" aria-label="${escapeHtml(p.nickname)}さんの服装を見る">
      <div class="post-avatar">${renderAvatar(p.items, 'md')}</div>
      <div class="post-name">${escapeHtml(p.nickname)}${p.mine ? '（自分）' : ''}</div>
      ${styleTag(p.style)}
      <div class="post-meta">${escapeHtml(postTime(p))} ${escapeHtml(tempText)}${state.range === 'mine' ? `<br>${escapeHtml(p.region)}` : ''}</div>
      ${p.comment ? `<p class="post-comment clamp">${escapeHtml(p.comment)}</p>` : ''}
      <div class="post-actions">
        ${likeButton(p)}
        <span class="post-more">くわしく ›</span>
      </div>
    </article>`;
}

// 投稿の詳細モーダル
function itemRows(raw) {
  const a = normalizeItems(raw);
  const row = (label, name, mat, color) => `
    <li><span class="item-label">${label}</span>
      <span class="swatch" style="background:${color}"></span>
      <span>${escapeHtml(name)}${mat ? `<span class="muted">（${escapeHtml(mat)}）</span>` : ''}</span></li>`;
  let html = '';
  if (a.outer !== 'none') html += row('アウター', OUTERS[a.outer], MATERIALS[a.outerMat], a.outerColor);
  html += row('トップス', TOPS[a.top], MATERIALS[a.topMat], a.topColor);
  html += row('ボトムス', BOTTOMS[a.bottom], MATERIALS[a.bottomMat], a.bottomColor);
  if (a.hat) html += row('小物', 'ニット帽', '', a.hatColor);
  if (a.muffler) html += row('小物', 'マフラー', '', a.mufflerColor);
  if (a.gloves) html += row('小物', '手袋', '', a.glovesColor);
  html += row('靴', '靴', '', a.shoes);
  return `<ul class="item-list">${html}</ul>`;
}

function openPost(id) {
  const p = state.posts.get(id);
  if (!p) return;
  state.openPostId = id;
  const tempText = (p.temp_max != null && p.temp_min != null) ? `この日の気温 ${p.temp_min}〜${p.temp_max}℃` : '';
  $('post-detail').innerHTML = `
    <div class="detail">
      <div class="detail-avatar">${renderAvatar(p.items, 'lg')}</div>
      <div class="detail-body">
        <div class="post-name detail-name">${escapeHtml(p.nickname)}${p.mine ? '（自分）' : ''} ${styleTag(p.style)}</div>
        <div class="post-meta">${escapeHtml(p.region)}・${escapeHtml(postTime(p))}</div>
        ${tempText ? `<div class="post-meta">${escapeHtml(tempText)}</div>` : ''}
        ${itemRows(p.items)}
        ${p.comment ? `<p class="detail-comment">${escapeHtml(p.comment)}</p>` : ''}
        <div class="detail-actions">
          ${likeButton(p, true)}
          ${p.mine ? `<button class="btn btn-ghost btn-sm del-btn-lg" data-del="${p.id}" type="button">この投稿を削除</button>` : ''}
        </div>
      </div>
    </div>`;
  openModal('modal-post');
}

// いいねボタンの表示を一覧・詳細の両方で更新
function refreshLike(id) {
  const p = state.posts.get(id);
  document.querySelectorAll(`[data-like="${id}"]`).forEach((btn) => {
    const big = btn.classList.contains('like-btn-lg');
    btn.outerHTML = likeButton(p, big);
  });
}

async function toggleLike(id) {
  const p = state.posts.get(id);
  if (!p || p.mine || p.busy) return;
  p.busy = true;

  const { error } = p.liked
    ? await sb.from('likes').delete().eq('outfit_id', id).eq('user_id', state.user.id)
    : await sb.from('likes').insert({ outfit_id: id, user_id: state.user.id });

  p.busy = false;
  if (error) { showToast(translateError(error)); return; }
  p.liked = !p.liked;
  p.likeCount += p.liked ? 1 : -1;
  refreshLike(id);
}

async function deletePost(id) {
  if (!confirm('この投稿を削除しますか？')) return;
  const { error } = await sb.from('outfits').delete().eq('id', id).eq('user_id', state.user.id);
  if (error) { showToast(translateError(error)); return; }
  closeModal('modal-post');
  showToast('削除しました');
  loadFeed();
}

// ---------------------------------------------------------
// 服装登録エディタ
// ---------------------------------------------------------
const ED_FIELDS = ['top', 'topMat', 'topColor', 'outer', 'outerMat', 'outerColor',
  'bottom', 'bottomMat', 'bottomColor', 'hat', 'hatColor', 'muffler', 'mufflerColor',
  'gloves', 'glovesColor', 'skin', 'hair', 'hairStyle', 'shoes'];

function setupEditorOptions() {
  fillSelect($('ed-top'), TOPS);
  fillSelect($('ed-outer'), OUTERS);
  fillSelect($('ed-bottom'), BOTTOMS);
  fillSelect($('ed-topMat'), MATERIALS);
  fillSelect($('ed-outerMat'), MATERIALS);
  fillSelect($('ed-bottomMat'), MATERIALS);
  fillSelect($('ed-hairStyle'), HAIR_STYLES);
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
  return { ...s.items, skin: cur.skin, hair: cur.hair, hairStyle: cur.hairStyle, shoes: cur.shoes };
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
  renderStyleChoices('set-style', 'set-style', state.profile.style);
  openModal('modal-settings');
}

async function submitSettings(e) {
  e.preventDefault();
  const msg = $('settings-message');
  const nickname = $('set-nickname').value.trim();
  const region = $('set-region').value;
  const style = readStyleChoice('set-style');
  if (!nickname) { showMessage(msg, 'ニックネームを入力してください。', true); return; }

  const { data, error } = await sb.from('profiles')
    .update({ nickname, region, style })
    .eq('id', state.user.id)
    .select()
    .single();
  if (error) {
    const noColumn = /style/.test(error.message || '');
    showMessage(msg, noColumn ? 'ジャンルを保存する準備ができていません。Supabaseで sql/03_style.sql を実行してください。' : translateError(error), true);
    return;
  }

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
function closeModal(id) {
  $(id).classList.add('hidden');
  // ほかのモーダルがまだ開いていれば、背景のスクロール止めは続ける
  if (!document.querySelector('.modal:not(.hidden)')) document.body.style.overflow = '';
}
// ---------------------------------------------------------
// スポイト：写真をタップして服の色を取る
//   写真は端末の中だけで使い、どこにも送らない・保存しない
// ---------------------------------------------------------
const PICK_TARGETS = {
  topColor: 'トップス', outerColor: 'アウター', bottomColor: 'ボトムス',
  hatColor: 'ニット帽', mufflerColor: 'マフラー', glovesColor: '手袋',
  shoes: '靴', hair: '髪', skin: '肌',
};
const picker = { target: null, img: null, color: null, point: null };

// 各色ボタンの横に 📷 ボタンを付ける
function setupPickerButtons() {
  Object.entries(PICK_TARGETS).forEach(([key, label]) => {
    const input = $('ed-' + key);
    if (!input) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pick-btn';
    btn.textContent = '📷';
    btn.title = `写真から${label}の色を取る`;
    btn.setAttribute('aria-label', `写真から${label}の色を取る`);
    btn.addEventListener('click', () => openPicker(key));
    input.insertAdjacentElement('afterend', btn);
  });
}

function openPicker(key) {
  picker.target = key;
  picker.color = null;
  picker.point = null;
  $('picker-title').textContent = `写真から${PICK_TARGETS[key]}の色を取る`;
  $('picker-use').disabled = true;
  $('picker-swatch').style.background = 'transparent';
  $('picker-hex').textContent = '写真をタップしてください';
  if (!picker.img) {
    $('picker-canvas').classList.add('hidden');
    $('picker-empty').classList.remove('hidden');
  } else {
    drawPicker();
  }
  openModal('modal-picker');
}

// 写真を読み込む（大きすぎる写真は縮小して扱う）
function loadPickerFile(file) {
  if (!file || !file.type.startsWith('image/')) { showToast('画像ファイルを選んでください'); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    picker.img = img;
    picker.color = null;
    picker.point = null;
    $('picker-use').disabled = true;
    $('picker-swatch').style.background = 'transparent';
    $('picker-hex').textContent = '色を取りたい場所をタップしてください';
    $('picker-empty').classList.add('hidden');
    $('picker-canvas').classList.remove('hidden');
    drawPicker();
  };
  img.onerror = () => { URL.revokeObjectURL(url); showToast('写真を読み込めませんでした'); };
  img.src = url;
}

function drawPicker() {
  const canvas = $('picker-canvas');
  const img = picker.img;
  const max = 900; // 処理を軽くするため長い辺を900pxまでに縮小
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (picker.point) {
    // タップした場所に目印
    const r = Math.max(10, canvas.width / 40);
    ctx.lineWidth = Math.max(2, r / 4);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(picker.point.x, picker.point.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1, r / 8);
    ctx.strokeStyle = '#2b3440';
    ctx.beginPath(); ctx.arc(picker.point.x, picker.point.y, r + ctx.lineWidth, 0, Math.PI * 2); ctx.stroke();
  }
}

// タップした周り（約9×9px）の平均の色を取る（1点だけだとブレやすいため）
function pickAt(clientX, clientY) {
  const canvas = $('picker-canvas');
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((clientX - rect.left) * (canvas.width / rect.width));
  const y = Math.round((clientY - rect.top) * (canvas.height / rect.height));
  picker.point = null;
  drawPicker(); // 目印を消した状態で色を読む
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const half = 4;
  const sx = Math.max(0, x - half); const sy = Math.max(0, y - half);
  const w = Math.min(canvas.width - sx, half * 2 + 1); const h = Math.min(canvas.height - sy, half * 2 + 1);
  if (w <= 0 || h <= 0) return;
  const data = ctx.getImageData(sx, sy, w, h).data;
  let r = 0; let g = 0; let b = 0; let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 10) continue; // 透明部分は除く
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  if (!n) return;
  picker.color = rgbToHex(r / n, g / n, b / n);
  picker.point = { x, y };
  drawPicker();
  $('picker-swatch').style.background = picker.color;
  $('picker-hex').textContent = `取れた色：${picker.color}`;
  $('picker-use').disabled = false;
}

function usePickedColor() {
  if (!picker.color || !picker.target) return;
  const input = $('ed-' + picker.target);
  input.value = picker.color;
  // 小物の色なら、その小物を着けた状態にする
  const acc = { hatColor: 'ed-hat', mufflerColor: 'ed-muffler', glovesColor: 'ed-gloves' }[picker.target];
  if (acc) $(acc).checked = true;
  // アウターの色なら、アウター「なし」のときはカーディガンにする
  if (picker.target === 'outerColor' && $('ed-outer').value === 'none') $('ed-outer').value = 'cardigan';
  updateEditorPreview();
  closeModal('modal-picker');
  showToast(`${PICK_TARGETS[picker.target]}の色を写真の色にしました`);
}

function setupPicker() {
  setupPickerButtons();
  const onFile = (e) => { loadPickerFile(e.target.files[0]); e.target.value = ''; };
  $('picker-camera').addEventListener('change', onFile);
  $('picker-file').addEventListener('change', onFile);
  $('picker-canvas').addEventListener('click', (e) => pickAt(e.clientX, e.clientY));
  $('picker-use').addEventListener('click', usePickedColor);
}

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
  const style = readStyleChoice('signup-style');
  if (!style) { showMessage(msg, 'ファッションのジャンルを1つ選んでください。', true); btn.disabled = false; return; }
  const { data, error } = await sb.auth.signUp({
    email: $('signup-email').value.trim(),
    password: $('signup-password').value,
    options: {
      // DBトリガーがこの値を使って profiles を作成する
      data: { nickname, region, style },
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
    // 登録時に選んだジャンルがプロフィールに入っていなければ入れておく（失敗しても続行）
    const metaStyle = (session.user.user_metadata || {}).style;
    if (!state.profile.style && STYLES[metaStyle]) {
      const { data } = await sb.from('profiles').update({ style: metaStyle })
        .eq('id', session.user.id).select().maybeSingle();
      if (data) state.profile = data;
    }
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
  renderStyleChoices('signup-style', 'signup-style', null);
  setupEditorOptions();
  setupPicker();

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
    if (e.key !== 'Escape') return;
    // いちばん上に開いているモーダルだけ閉じる
    const open = document.querySelectorAll('.modal:not(.hidden)');
    if (open.length) closeModal(open[open.length - 1].id);
  });

  // 期間切り替え
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.range = b.dataset.range;
      document.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
      loadFeed();
    });
  });

  // いいね・削除・詳細を開く（一覧と詳細モーダルでイベント委譲）
  const onPostClick = (e) => {
    const likeBtn = e.target.closest('[data-like]');
    if (likeBtn) { if (!likeBtn.disabled) toggleLike(Number(likeBtn.dataset.like)); return; }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) { deletePost(Number(delBtn.dataset.del)); return; }
    const card = e.target.closest('[data-open]');
    if (card) openPost(Number(card.dataset.open));
  };
  $('feed').addEventListener('click', onPostClick);
  $('post-detail').addEventListener('click', onPostClick);
  $('feed').addEventListener('keydown', (e) => {
    const card = e.target.closest('[data-open]');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPost(Number(card.dataset.open)); }
  });

  // 認証状態の監視（コールバック内で直接awaitしないよう setTimeout で逃がす）
  sb.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => onSessionChange(session), 0);
  });
}

document.addEventListener('DOMContentLoaded', init);
