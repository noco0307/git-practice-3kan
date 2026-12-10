// 服のパーツ(形)と色の一覧、そしてアバターの絵を作る仕組み。
// 絵はファイルではなく、ここに「図形の描き方」として書いてある(SVG)。だから色を自由に変えられ、読み込みも速い。
// 服の形を増やすときは PARTS に1つ足す。どの絵も 160×212 の同じ位置に重なるように描く。

// ───── 色 ─────
// よく使う色(登録画面のボタンに並ぶ)。これ以外の色はカラーピッカーで選べる。
export const PALETTE = [
  { name: '白', hex: '#f4f1ea' },
  { name: '黒', hex: '#2b2b33' },
  { name: 'グレー', hex: '#9aa0a8' },
  { name: 'ベージュ', hex: '#d8c3a0' },
  { name: '茶', hex: '#8a5a3c' },
  { name: '紺', hex: '#2f4170' },
  { name: '水色', hex: '#9cc8ec' },
  { name: '緑', hex: '#6f8f5a' },
  { name: 'ピンク', hex: '#e9a6b8' },
  { name: '赤', hex: '#c8463d' },
];

// ボタンには出さないが、カラーピッカーで選んだ色に名前を付けるときに使う色
const MORE_NAMES = [
  { name: '紫', hex: '#7b4fa0' },
  { name: 'ラベンダー', hex: '#b9a6d9' },
  { name: '黄', hex: '#ecc94b' },
  { name: 'オレンジ', hex: '#e8853a' },
  { name: 'カーキ', hex: '#8a8a5a' },
  { name: 'ワインレッド', hex: '#7a2a3a' },
  { name: '青', hex: '#3a6fd0' },
  { name: 'ミント', hex: '#a8dcc6' },
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// 色に一番近い色の名前(カラーピッカーで選んだ色にも名前を付けるため)
export function colorName(hex) {
  const [r, g, b] = rgb(hex);
  let best = PALETTE[0], min = Infinity;
  for (const p of [...PALETTE, ...MORE_NAMES]) {
    const [pr, pg, pb] = rgb(p.hex);
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < min) [min, best] = [d, p];
  }
  return best.name;
}

// 色を少し暗くする(襟や飾りの影に使う)
function shade(hex, amount) {
  return '#' + rgb(hex).map((v) => Math.round(v * (1 - amount)).toString(16).padStart(2, '0')).join('');
}

// ───── 服の形 ─────
const LINE = 'stroke="rgba(0,0,0,.15)"';
const sleeves = (y, h, x = 41, w = 13) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><rect x="${160 - x - w}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
// 前が開いた羽織り(len:すその位置, w:前身ごろの幅)
const outerShape = (len, w) =>
  `<rect x="39" y="70" width="16" height="58" rx="7"/><rect x="105" y="70" width="16" height="58" rx="7"/>` +
  `<path d="M52 68h${w}v${len - 68}h-${w + 2}q-2 0-2-4v-${len - 80}q0-8 4-8z"/>` +
  `<path d="M108 68h-${w}v${len - 68}h${w + 2}q2 0 2-4v-${len - 80}q0-8-4-8z"/>`;

// 名前(キー)は保存データに使っているので変えないこと。表示名(label)は変えてよい。
export const PARTS = {
  bottom: {
    pants: { label: 'パンツ', color: '#2f4170', draw: (c) => `<path fill="${c}" d="M60 122h40l-2 76H82l-2-58-2 58H62z"/>` },
    skinny: { label: 'スキニーパンツ', color: '#2b2b33', draw: (c) => `<g fill="${c}"><rect x="60" y="122" width="40" height="14" rx="4"/><rect x="63.5" y="128" width="13" height="71" rx="5"/><rect x="83.5" y="128" width="13" height="71" rx="5"/></g>` },
    wide: { label: 'ワイドパンツ', color: '#b8a27a', draw: (c) => `<path fill="${c}" d="M60 122h40l7 76H84l-4-58-4 58H53z"/>` },
    shorts: { label: 'ショートパンツ', color: '#5a7fb5', draw: (c) => `<path fill="${c}" d="M60 122h40l3 34H82l-2-14-2 14H57z"/>` },
    skirt: { label: 'ひざ丈スカート', color: '#c0607a', draw: (c) => `<path fill="${c}" d="M60 122h40l9 52H51z"/>` },
    longskirt: { label: 'ロングスカート', color: '#d8c3a0', draw: (c) => `<path fill="${c}" d="M60 122h40l11 72H49z"/><path d="M80 140v52" stroke="rgba(0,0,0,.12)" stroke-width="2"/>` },
  },
  top: {
    tee: { label: '半袖Tシャツ', color: '#f4f1ea', draw: (c) => `<g fill="${c}" ${LINE}>${sleeves(72, 24)}<rect x="54" y="68" width="52" height="66" rx="12"/></g>` },
    longtee: { label: '長袖Tシャツ', color: '#9aa0a8', draw: (c) => `<g fill="${c}" ${LINE}>${sleeves(72, 54)}<rect x="54" y="68" width="52" height="66" rx="12"/></g><path d="M72 69q8 7 16 0" fill="none" stroke="${shade(c, 0.2)}" stroke-width="2"/>` },
    blouse: { label: 'ブラウス', color: '#cfe0f5', draw: (c) => `<g fill="${c}" ${LINE}>${sleeves(72, 54)}<rect x="54" y="68" width="52" height="66" rx="12"/></g><path fill="#fff" ${LINE} d="M71 68l9 9 9-9z"/>` },
    knit: { label: 'ニット', color: '#e3c08a', draw: (c) => `<g fill="${c}" ${LINE}>${sleeves(71, 57, 40, 15)}<rect x="53" y="66" width="54" height="70" rx="13"/></g><rect x="69" y="61" width="22" height="9" rx="4" fill="${shade(c, 0.12)}"/>` },
    hoodie: { label: 'パーカー', color: '#9aa0a8', draw: (c) => `<g fill="${c}" ${LINE}>${sleeves(71, 57, 40, 15)}<rect x="53" y="66" width="54" height="70" rx="13"/></g><path fill="${shade(c, 0.15)}" d="M60 64q20 16 40 0l2 8q-22 16-44 0z"/><path d="M75 74v14M85 74v14" stroke="${shade(c, 0.35)}" stroke-width="1.5"/><rect x="64" y="110" width="32" height="15" rx="5" fill="${shade(c, 0.1)}"/>` },
  },
  outer: {
    cardigan: { label: 'カーディガン', color: '#8fa36a', draw: (c) => `<g fill="${c}">${outerShape(140, 20)}</g>` },
    jacket: { label: 'ジャケット', color: '#b5895a', draw: (c) => `<g fill="${c}">${outerShape(162, 22)}</g><path d="M58 112h44" stroke="${shade(c, 0.25)}" stroke-width="4"/>` },
    coat: { label: 'コート', color: '#55505e', draw: (c) => `<g fill="${c}">${outerShape(190, 28)}</g><g fill="${shade(c, 0.4)}"><circle cx="80" cy="96" r="2.5"/><circle cx="80" cy="124" r="2.5"/><circle cx="80" cy="152" r="2.5"/></g>` },
    down: { label: 'ダウン', color: '#2f4170', draw: (c) => `<g fill="${c}"><rect x="36" y="68" width="20" height="62" rx="9"/><rect x="104" y="68" width="20" height="62" rx="9"/><rect x="49" y="64" width="62" height="96" rx="16"/></g><g stroke="${shade(c, 0.3)}" stroke-width="2"><path d="M50 88h60M50 110h60M50 132h60M37 92h18M105 92h18M37 112h18M105 112h18"/><path d="M80 66v94"/></g>` },
  },
  acc: {
    muffler: { label: 'マフラー', color: '#d9534f', draw: (c) => `<g fill="${c}"><rect x="62" y="58" width="36" height="12" rx="6"/><rect x="86" y="64" width="10" height="30" rx="4"/></g>` },
  },
};

const BODY =
  '<g fill="#f2c9a5"><rect x="65" y="128" width="11" height="74" rx="5"/><rect x="84" y="128" width="11" height="74" rx="5"/><rect x="41" y="74" width="13" height="58" rx="6"/><rect x="106" y="74" width="13" height="58" rx="6"/><rect x="56" y="68" width="48" height="66" rx="12"/><circle cx="47.5" cy="133" r="7"/><circle cx="112.5" cy="133" r="7"/><rect x="74" y="56" width="12" height="14"/><circle cx="80" cy="42" r="18"/></g>' +
  '<g fill="#2b2b33"><rect x="59" y="198" width="20" height="9" rx="4"/><rect x="81" y="198" width="20" height="9" rx="4"/><circle cx="73.5" cy="44" r="2"/><circle cx="86.5" cy="44" r="2"/></g>' +
  '<path fill="#4a3428" d="M61 44q-1-24 19-24q20 0 19 24q-4-12-19-13q-15 1-19 13zM61 42q-3 22 3 34l6-2q-5-14-3-30zM99 42q3 22-3 34l-6-2q5-14 3-30z"/>' +
  '<path d="M75 51q5 4 10 0" stroke="#b5654a" stroke-width="2" fill="none" stroke-linecap="round"/>';

// 1つのパーツを描く(色の指定がなければ、そのパーツの基本の色)
const part = (group, key, color) => {
  const p = PARTS[group][key];
  return p ? p.draw(color || p.color) : '';
};

// 体 → ボトムス → トップス → 羽織り → 小物 の順に重ねた絵(SVG)を返す
// look = { top:'knit', topColor:'#..', bottom:'pants', bottomColor:'#..', outer:'coat', outerColor:'#..', acc:['muffler'] }
export function layersHTML(look, label = '') {
  return `<svg class="layers" viewBox="0 0 160 212" role="img" aria-label="${label}">` +
    BODY + part('bottom', look.bottom, look.bottomColor) + part('top', look.top, look.topColor) +
    part('outer', look.outer, look.outerColor) + (look.acc || []).map((a) => part('acc', a)).join('') +
    '</svg>';
}

// 服の名前の一覧(例:紺のパンツ・白のニット)。色の指定がない(お手本)ときは形の名前だけ
export function lookNames(look) {
  const name = (group, key, color) => {
    const p = PARTS[group][key];
    if (!p) return null;
    return color ? `${colorName(color)}の${p.label}` : p.label;
  };
  return [name('top', look.top, look.topColor), name('bottom', look.bottom, look.bottomColor),
    name('outer', look.outer, look.outerColor), ...(look.acc || []).map((a) => name('acc', a))].filter(Boolean);
}

// 羽織りだけを見せるときに、中に着せておく服
export const UNDER = { top: 'blouse', topColor: '#f4f1ea', bottom: 'pants', bottomColor: '#cfd6e0' };

// 登録したコーデと羽織りから、アバター用の look を作る
export const lookOf = (coord, outer = null) => ({
  top: coord.top, topColor: coord.topColor, bottom: coord.bottom, bottomColor: coord.bottomColor,
  outer: outer?.part, outerColor: outer?.color,
});
