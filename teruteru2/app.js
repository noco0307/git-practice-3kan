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
// アバター描画（のっぺりした塗り＋輪郭線で服の形と素材を表現）
//   viewBox 100×200 のSVG。服の形は輪郭線、素材は薄い模様で表す
// ---------------------------------------------------------
const OUTLINE = '#3d3548';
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
// 色が暗いかどうか（模様の線を白にするか黒にするかの判定）
function isDark(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 < 110;
}

// 素材ごとの模様（SVGパターン）。ink は線の色
function materialPattern(id, mat, ink) {
  const w = ink === '#ffffff' ? 0.35 : 0.22; // 線の濃さ
  const line = (d, sw = 0.8) => `<path d="${d}" stroke="${ink}" stroke-opacity="${w}" stroke-width="${sw}" fill="none"/>`;
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" fill-opacity="${w}"/>`;
  let size = 6; let body = '';
  switch (mat) {
    case 'knit':    size = 4;  body = line('M2,0 V4', 1.1); break;                               // 縦のリブ編み
    case 'denim':   size = 4;  body = line('M0,4 L4,0') + line('M-1,1 L1,-1') + line('M3,5 L5,3'); break; // 綾織りの斜線
    case 'linen':   size = 5;  body = line('M0,2.5 H5', 0.5) + line('M2.5,0 V5', 0.5); break;   // ざっくりした格子
    case 'wool':    size = 7;  body = dot(1.5, 2, 0.7) + dot(5, 5.5, 0.6) + dot(4.5, 1, 0.4); break; // 粒感
    case 'fleece':  size = 6;  body = `<circle cx="3" cy="3" r="1.6" fill="none" stroke="${ink}" stroke-opacity="${w}" stroke-width="0.6"/>`; break; // もこもこ
    case 'down':    size = 12; body = line('M0,11 Q6,13 12,11', 0.9); break;                    // キルティング
    case 'leather': size = 16; body = line('M2,14 L8,4', 1.6); break;                           // ツヤの反射
    case 'nylon':   size = 6;  body = line('M0,3 H6', 0.5); break;                             // 光沢の筋
    default: return ''; // 綿：無地
  }
  return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${body}</pattern>`;
}

function renderAvatar(raw, size = 'md') {
  const a = normalizeItems(raw);
  const uid = 'av' + (++avatarSeq);
  const defs = [];
  const patternFor = (mat, color) => {
    const ink = isDark(color) ? '#ffffff' : '#000000';
    const id = `${uid}-${mat}-${ink === '#ffffff' ? 'w' : 'k'}`;
    if (!defs.some((d) => d.includes(`id="${id}"`))) {
      const p = materialPattern(id, mat, ink);
      if (!p) return null;
      defs.push(p);
    }
    return id;
  };

  // 塗り → 素材の模様 → 輪郭線 の順で重ねる
  const shape = (d, color, mat, sw = 1.8) => {
    const pid = mat ? patternFor(mat, color) : null;
    return `<path d="${d}" fill="${color}"/>` +
      (pid ? `<path d="${d}" fill="url(#${pid})"/>` : '') +
      `<path d="${d}" fill="none" stroke="${OUTLINE}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  };
  const detail = (d, sw = 1.2, color = OUTLINE) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const button = (x, y, color) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${color}" stroke="${OUTLINE}" stroke-width="0.8"/>`;
  const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${100 - Number(x)},${y}`);
  const both = (d, color, mat, sw) => shape(d, color, mat, sw) + shape(mirror(d), color, mat, sw);
  const bothDetail = (d, sw, color) => detail(d, sw, color) + detail(mirror(d), sw, color);

  const skin = a.skin;
  let s = '';

  // ---- 脚・靴 ----
  s += shape('M35,118 L49,118 L49,178 L35,178 Z', skin);
  s += shape('M51,118 L65,118 L65,178 L51,178 Z', skin);
  s += shape('M33,176 L49,176 Q50,176 50,180 L50,186 Q50,188 48,188 L31,188 Q29,188 29,185 Q29,178 33,176 Z', a.shoes);
  s += shape(mirror('M33,176 L49,176 Q50,176 50,180 L50,186 Q50,188 48,188 L31,188 Q29,188 29,185 Q29,178 33,176 Z'), a.shoes);

  // ---- ボトムス ----
  const B = a.bottomColor; const bm = a.bottomMat;
  if (a.bottom === 'pants') {
    s += shape('M33,114 L67,114 L67,177 L51,177 L50,132 L49,177 L33,177 Z', B, bm);
    s += detail('M33,121 H67');
    if (bm === 'denim') s += detail('M37,125 Q40,131 44,130', 0.9, '#e8c26a') + detail(mirror('M37,125 Q40,131 44,130'), 0.9, '#e8c26a');
  } else if (a.bottom === 'shorts') {
    s += shape('M33,114 L67,114 L69,144 L51,144 L50,128 L49,144 L31,144 Z', B, bm);
    s += detail('M33,121 H67');
  } else if (a.bottom === 'skirt') {
    s += shape('M34,114 L66,114 L75,150 L25,150 Z', B, bm);
    s += detail('M42,121 L38,150') + detail('M50,121 V150') + detail('M58,121 L62,150');
  } else if (a.bottom === 'longskirt') {
    s += shape('M34,114 L66,114 L74,172 L26,172 Z', B, bm);
    s += detail('M43,121 L39,172') + detail('M57,121 L61,172');
  }

  // ---- 腕（素肌）・首 ----
  const ARM = 'M31,69 L23,72 Q18,74 17,81 L14,121 L25,122 L28,86 Z';
  s += both(ARM, skin);
  s += shape('M45,54 L55,54 L55,68 L45,68 Z', skin);

  // ---- トップス ----
  const T = a.topColor; const tm = a.topMat;
  const TORSO = 'M30,71 Q30,66 36,66 L43,66 Q50,72 57,66 L64,66 Q70,66 70,71 L68,122 L32,122 Z';
  const SHORT = 'M31,69 L23,72 Q18,74 17,81 L16,93 L28,94 L29,86 Z';
  const longSleeve = a.top !== 'tshirt';
  s += both(longSleeve ? ARM : SHORT, T, tm);
  s += shape(TORSO, T, tm);
  if (a.top === 'tshirt' || a.top === 'longsleeve') {
    s += detail('M43,66 Q50,75 57,66', 1.4);
    if (longSleeve) s += bothDetail('M15,115 L25,116', 1.1);
  } else if (a.top === 'shirt') {
    const light = shade(T, 0.35);
    s += shape('M43,66 L50,77 L41,73 Z', light) + shape('M57,66 L50,77 L59,73 Z', light);
    s += detail('M50,77 V122', 1.1);
    s += button(50, 88, light) + button(50, 100, light) + button(50, 112, light);
    s += bothDetail('M15,114 L25,115', 1.1);
  } else if (a.top === 'knit') {
    s += detail('M42,66 Q50,76 58,66', 1.4) + detail('M44,66 Q50,73 56,66', 1);
    s += detail('M32,115 H68', 1.1);
    s += bothDetail('M15,114 L25,115', 1.1);
  } else if (a.top === 'hoodie') {
    s += shape('M38,66 Q50,84 62,66 Q56,62 50,62 Q44,62 38,66 Z', shade(T, -0.12));
    s += detail('M46,74 V90', 1) + detail('M54,74 V90', 1);
    s += shape('M38,98 L62,98 L65,114 L35,114 Z', T, tm, 1.2);
    s += detail('M32,115 H68', 1.1);
    s += bothDetail('M15,114 L25,115', 1.1);
  }

  // ---- アウター ----
  if (a.outer !== 'none') {
    const O = a.outerColor; const om = a.outerMat;
    const dark = shade(O, -0.18);
    if (a.outer === 'down') {
      const PUFF = 'M32,68 L21,71 Q14,74 14,83 L12,121 L26,123 L29,88 Z';
      s += both(PUFF, O, om);
      s += bothDetail('M13,96 Q20,99 28,97', 1) + bothDetail('M12,110 Q19,113 27,111', 1);
      s += shape('M28,70 Q28,64 36,63 L64,63 Q72,64 72,70 L73,128 Q50,132 27,128 Z', O, om);
      [82, 96, 110].forEach((y) => { s += detail(`M28,${y} Q50,${y + 5} 72,${y}`, 1.1); });
      s += shape('M39,57 L61,57 L62,68 L38,68 Z', O, null, 1.6);
      s += detail('M50,68 V130', 1.1);
    } else {
      s += both(ARM, O, om);
      s += bothDetail('M15,113 L25,114', 1.1);
      if (a.outer === 'cardigan') {
        s += shape('M30,71 Q30,66 36,66 L43,66 L47,122 L32,122 Z', O, om);
        s += shape(mirror('M30,71 Q30,66 36,66 L43,66 L47,122 L32,122 Z'), O, om);
        s += button(45, 88, shade(O, 0.45)) + button(45.6, 100, shade(O, 0.45)) + button(46.2, 112, shade(O, 0.45));
      } else if (a.outer === 'jacket') {
        const PANEL = 'M30,71 Q30,66 36,66 L43,66 L48,96 L46,123 L32,123 Z';
        s += shape(PANEL, O, om) + shape(mirror(PANEL), O, om);
        s += shape('M43,66 L37,67 L46,88 L48,96 Z', dark, null, 1.2);
        s += shape(mirror('M43,66 L37,67 L46,88 L48,96 Z'), dark, null, 1.2);
        s += detail('M34,108 H43', 1) + detail('M57,108 H66', 1);
        s += button(46.5, 104, dark);
      } else if (a.outer === 'trench' || a.outer === 'coat') {
        const len = a.outer === 'trench' ? 152 : 158;
        s += shape(`M30,71 Q30,66 36,66 L64,66 Q70,66 70,71 L73,${len} L27,${len} Z`, O, om);
        s += shape('M36,66 L43,66 L50,82 L42,90 Z', dark, null, 1.2);
        s += shape(mirror('M36,66 L43,66 L50,82 L42,90 Z'), dark, null, 1.2);
        if (a.outer === 'trench') {
          s += detail(`M55,82 V${len}`, 1.1);
          s += shape('M29,103 L71,103 L71,110 L29,110 Z', dark, null, 1.2);
          s += `<rect x="52" y="102" width="7" height="9" rx="1" fill="none" stroke="#d7b46a" stroke-width="1.4"/>`;
          [[44, 90], [60, 90], [44, 120], [60, 120]].forEach(([x, y]) => { s += button(x, y, dark); });
        } else {
          s += detail(`M50,82 V${len}`, 1.1);
          [92, 108, 124, 140].forEach((y) => { s += button(54, y, dark); });
          s += detail('M33,126 H42', 1) + detail('M58,126 H67', 1);
        }
      }
    }
  }

  // ---- 手（手袋） ----
  const hand = a.gloves ? a.glovesColor : skin;
  s += `<circle cx="19.5" cy="125" r="5.5" fill="${hand}" stroke="${OUTLINE}" stroke-width="1.6"/>`;
  s += `<circle cx="80.5" cy="125" r="5.5" fill="${hand}" stroke="${OUTLINE}" stroke-width="1.6"/>`;

  // ---- マフラー ----
  if (a.muffler) {
    const M = a.mufflerColor;
    s += shape('M52,66 L61,66 L62,96 L53,96 Z', M, 'knit', 1.6);
    s += detail('M54,96 V100', 1) + detail('M57.5,96 V100', 1) + detail('M61,96 V100', 1);
    s += shape('M36,58 Q50,64 64,58 L65,68 Q50,74 35,68 Z', M, 'knit', 1.6);
  }

  // ---- 頭・顔 ----
  s += `<ellipse cx="50" cy="36" rx="23" ry="23" fill="${skin}" stroke="${OUTLINE}" stroke-width="1.8"/>`;
  s += `<path d="M27,40 Q25,12 50,12 Q75,12 73,40 Q68,26 54,26 Q44,27 40,32 Q34,30 27,40 Z" fill="${a.hair}" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>`;
  s += `<ellipse cx="41" cy="41" rx="2.3" ry="2.8" fill="${OUTLINE}"/><ellipse cx="59" cy="41" rx="2.3" ry="2.8" fill="${OUTLINE}"/>`;
  const blush = mix(skin, '#ff7a8a', 0.45);
  s += `<ellipse cx="36" cy="48" rx="3.6" ry="2.2" fill="${blush}"/><ellipse cx="64" cy="48" rx="3.6" ry="2.2" fill="${blush}"/>`;
  s += detail('M47,49 Q50,52 53,49', 1.3);

  // ---- ニット帽 ----
  if (a.hat) {
    const H = a.hatColor;
    s += shape('M26,34 Q26,9 50,9 Q74,9 74,34 Z', H, 'knit', 1.8);
    s += shape('M25,29 L75,29 L75,37 L25,37 Z', shade(H, -0.12), 'knit', 1.6);
    s += `<circle cx="50" cy="7" r="6" fill="${shade(H, 0.5)}" stroke="${OUTLINE}" stroke-width="1.6"/>`;
  }

  return `<div class="avatar avatar-${size}"><svg viewBox="0 0 100 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="服装アバター">` +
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
    sb.from('profiles').select('id, nickname').in('id', userIds),
    sb.from('likes').select('outfit_id, user_id').in('outfit_id', ids),
  ]);
  if (profRes.error) console.error(profRes.error);
  if (likeRes.error) console.error(likeRes.error);

  const names = new Map((profRes.data || []).map((p) => [p.id, p.nickname]));
  state.posts = new Map();
  posts.forEach((p) => {
    const likes = (likeRes.data || []).filter((l) => l.outfit_id === p.id);
    state.posts.set(p.id, {
      ...p,
      nickname: names.get(p.user_id) || 'ななし',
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
        <div class="post-name detail-name">${escapeHtml(p.nickname)}${p.mine ? '（自分）' : ''}</div>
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
