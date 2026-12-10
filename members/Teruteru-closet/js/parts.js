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
// どのアイテムか分かるように、それぞれの特徴(襟・ボタン・フード・ポケット・リブ・プリーツなど)を描き込んでいる
const LINE = 'stroke="rgba(0,0,0,.15)"';
// 色を少し明るくする(襟やひもなどに使う)
const tint = (hex, a) => '#' + rgb(hex).map((v) => Math.round(v + (255 - v) * a).toString(16).padStart(2, '0')).join('');
// 縫い目や折り目の線(服の色を暗くした色)
const seam = (c, a = 0.25, w = 1.3) => `fill="none" stroke="${shade(c, a)}" stroke-width="${w}" stroke-linecap="round"`;
// 左右対称に同じ図形を置く(x を 160-x に映す)
const mirror = (svg) => `${svg}<g transform="translate(160 0) scale(-1 1)">${svg}</g>`;
// リブ(ニットのすそや袖口の細かい縦じま)
const rib = (x, y, w, h, c) => {
  let lines = '';
  for (let i = x + 2.5; i < x + w - 1; i += 3) lines += `M${i.toFixed(1)} ${y + 1}v${h - 2}`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${shade(c, 0.1)}"/><path d="${lines}" ${seam(c, 0.25, 0.8)}/>`;
};
const sleeves = (y, h, x = 41, w = 13) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><rect x="${160 - x - w}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
const TORSO = '<rect x="54" y="68" width="52" height="66" rx="12"/>';
const crew = (c) => `<path d="M69 68.5q11 10 22 0" fill="none" stroke="${shade(c, 0.22)}" stroke-width="3"/>`;
// 前が開いた羽織り(len:すその位置, w:前身ごろの幅)
const outerShape = (len, w) =>
  `<rect x="39" y="70" width="16" height="58" rx="7"/><rect x="105" y="70" width="16" height="58" rx="7"/>` +
  `<path d="M52 68h${w}v${len - 68}h-${w + 2}q-2 0-2-4v-${len - 80}q0-8 4-8z"/>` +
  `<path d="M108 68h-${w}v${len - 68}h${w + 2}q2 0 2-4v-${len - 80}q0-8-4-8z"/>`;
const buttons = (x, ys, c, r = 2.2) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${shade(c, 0.45)}"/>`).join('');
// ロングスカートのすそ(波打つ形)
const wavyHem = (() => {
  let d = 'M60 122h40l11 70';
  for (let i = 0; i < 6; i++) d += 'q-5.17 4-10.33 0';
  return d + 'z';
})();
// ひざ丈スカートのプリーツ(ひだ)
const pleats = Array.from({ length: 7 }, (_, i) => `M${80 + (i - 3) * 6} 128L${80 + (i - 3) * 9.5} 173`).join('');

// 名前(キー)は保存データに使っているので変えないこと。表示名(label)は変えてよい。
export const PARTS = {
  bottom: {
    // ベルト通し・前のファスナー・ポケット・折り目
    pants: { label: 'パンツ', color: '#2f4170', draw: (c) =>
      `<path fill="${c}" d="M60 122h40l-2 76H82l-2-58-2 58H62z"/><rect x="60" y="122" width="40" height="6" fill="${shade(c, 0.18)}"/>` +
      `<g fill="${shade(c, 0.35)}"><rect x="65" y="122" width="2" height="6"/><rect x="93" y="122" width="2" height="6"/></g>` +
      `<path d="M80 128v13M62 129q7 1 9 9M98 129q-7 1-9 9" ${seam(c)}/><path d="M70 146v50M90 146v50" stroke="${tint(c, 0.18)}" stroke-width="1.2"/>` },
    // ジーンズのような金色のステッチとボタン・すその折り返し
    skinny: { label: 'スキニーパンツ', color: '#2b2b33', draw: (c) =>
      `<g fill="${c}"><rect x="60" y="122" width="40" height="14" rx="4"/><rect x="63.5" y="128" width="13" height="71" rx="5"/><rect x="83.5" y="128" width="13" height="71" rx="5"/></g>` +
      `<rect x="60" y="122" width="40" height="5" rx="2" fill="${shade(c, 0.2)}"/><circle cx="80" cy="124.5" r="1.6" fill="#d9a441"/>` +
      `<path d="M62 129q6 1 8 7M98 129q-6 1-8 7M80 128v9q0 2-3 3M65.5 140v52M94.5 140v52" fill="none" stroke="#d9a441" stroke-width=".9" stroke-dasharray="2 1.5"/>` +
      `<g fill="${shade(c, 0.18)}"><rect x="63.5" y="192" width="13" height="5" rx="2"/><rect x="83.5" y="192" width="13" height="5" rx="2"/></g>` },
    // すそに向かって広がる形と、ウエストのタック(つまみ)
    wide: { label: 'ワイドパンツ', color: '#b8a27a', draw: (c) =>
      `<path fill="${c}" d="M60 122h40l7 76H84l-4-58-4 58H53z"/><rect x="60" y="122" width="40" height="6" fill="${shade(c, 0.15)}"/>` +
      `<path d="M71 128l-4 68M89 128l4 68M80 128v12" ${seam(c, 0.2)}/>` },
    // すその折り返し(ロールアップ)
    shorts: { label: 'ショートパンツ', color: '#5a7fb5', draw: (c) =>
      `<path fill="${c}" d="M60 122h40l3 34H82l-2-14-2 14H57z"/><rect x="60" y="122" width="40" height="6" fill="${shade(c, 0.18)}"/>` +
      `<g fill="${shade(c, 0.15)}"><rect x="56.5" y="150" width="22" height="6.5" rx="2"/><rect x="81.5" y="150" width="22" height="6.5" rx="2"/></g>` +
      `<path d="M80 128v10M62 129q6 1 8 8M98 129q-6 1-8 8" ${seam(c)}/>` },
    // プリーツ(ひだ)
    skirt: { label: 'ひざ丈スカート', color: '#c0607a', draw: (c) =>
      `<path fill="${c}" d="M60 122h40l9 52H51z"/><rect x="60" y="122" width="40" height="6" fill="${shade(c, 0.15)}"/>` +
      `<path d="${pleats}" ${seam(c, 0.2, 1.1)}/>` },
    // 波打つすそと、ウエストのギャザー
    longskirt: { label: 'ロングスカート', color: '#d8c3a0', draw: (c) =>
      `<path fill="${c}" d="${wavyHem}"/><rect x="60" y="122" width="40" height="6" fill="${shade(c, 0.15)}"/>` +
      `<path d="M66 128q-6 30-12 62M73 128q-3 30-6 64M80 128v64M87 128q3 30 6 64M94 128q6 30 12 62" ${seam(c, 0.14, 1.1)}/>` },
  },
  top: {
    // 半袖・丸首・すそのステッチ
    tee: { label: '半袖Tシャツ', color: '#f4f1ea', draw: (c) =>
      `<g fill="${c}" ${LINE}>${sleeves(72, 24)}${TORSO}</g>${crew(c)}<path d="M42 91h11M107 91h11M57 129h46" ${seam(c, 0.15)}/>` },
    // 長袖・丸首・袖口のリブ
    longtee: { label: '長袖Tシャツ', color: '#9aa0a8', draw: (c) =>
      `<g fill="${c}" ${LINE}>${sleeves(72, 54)}${TORSO}</g>${crew(c)}` +
      `<g fill="${shade(c, 0.14)}"><rect x="41" y="119" width="13" height="7" rx="3"/><rect x="106" y="119" width="13" height="7" rx="3"/></g><path d="M57 129h46" ${seam(c, 0.15)}/>` },
    // とがった襟・前のボタン・袖口のカフス
    blouse: { label: 'ブラウス', color: '#cfe0f5', draw: (c) =>
      `<g fill="${c}" ${LINE}>${sleeves(72, 54)}${TORSO}</g>` +
      `<g fill="${shade(c, 0.1)}"><rect x="41" y="118" width="13" height="8" rx="3"/><rect x="106" y="118" width="13" height="8" rx="3"/></g>` +
      `<path d="M80 76v56" ${seam(c, 0.2)}/>${buttons(80, [86, 99, 112, 125], c, 1.6)}` +
      `<g fill="${tint(c, 0.55)}" ${LINE}>${mirror('<path d="M65 67q7-1 15 9l-5 8q-8-6-10-17z"/>')}</g>` },
    // リブの首・すそ・袖口と、まん中の縄編み模様
    knit: { label: 'ニット', color: '#e3c08a', draw: (c) => {
      const cable = (x) => `M${x} 75` + 'q4 4 0 8q-4 4 0 8'.repeat(3);
      return `<g fill="${c}" ${LINE}>${sleeves(71, 57, 40, 15)}<rect x="53" y="66" width="54" height="70" rx="13"/></g>` +
        rib(69, 61, 22, 9, c) + rib(53, 125, 54, 11, c) + rib(40, 118, 15, 10, c) + rib(105, 118, 15, 10, c) +
        `<path d="${cable(73)}${cable(87)}" ${seam(c, 0.22, 1.4)}/>`;
    } },
    // フード・ひも・前のポケット(カンガルーポケット)・リブ
    hoodie: { label: 'パーカー', color: '#9aa0a8', draw: (c) =>
      `<g fill="${c}" ${LINE}>${sleeves(71, 57, 40, 15)}<rect x="53" y="66" width="54" height="70" rx="13"/></g>` +
      `<path fill="${shade(c, 0.15)}" ${LINE} d="M58 74q-6-14 4-20q18 12 36 0q10 6 4 20q-22 12-44 0z"/>` +
      `<path d="M75 67v20M85 67v22" stroke="${tint(c, 0.7)}" stroke-width="1.6"/><g fill="${tint(c, 0.7)}"><rect x="73.8" y="86" width="2.4" height="4" rx="1"/><rect x="83.8" y="88" width="2.4" height="4" rx="1"/></g>` +
      `<path fill="${shade(c, 0.07)}" ${LINE} d="M63 106h34l4 20H59z"/><path d="M63 106q2 10-4 20M97 106q-2 10 4 20" ${seam(c, 0.25)}/>` +
      rib(53, 128, 54, 8, c) + rib(40, 120, 15, 8, c) + rib(105, 120, 15, 8, c) },
  },
  outer: {
    // 前立て(前のふち)にボタン・リブのすそと袖口
    cardigan: { label: 'カーディガン', color: '#8fa36a', draw: (c) =>
      `<g fill="${c}">${outerShape(140, 20)}</g>` +
      `<g fill="${shade(c, 0.14)}"><rect x="68" y="68" width="4" height="72"/><rect x="88" y="68" width="4" height="72"/></g>` +
      buttons(70, [82, 96, 110, 124], c, 1.8) + rib(50, 133, 22, 7, c) + rib(88, 133, 22, 7, c) + rib(39, 120, 16, 8, c) + rib(105, 120, 16, 8, c) },
    // 折り返した襟(ラペル)・胸ポケット・ふた付きポケット・ボタン
    jacket: { label: 'ジャケット', color: '#b5895a', draw: (c) =>
      `<g fill="${c}">${outerShape(162, 22)}</g>` +
      `<g fill="${shade(c, 0.12)}" ${LINE}>${mirror('<path d="M74 68L59 70l4 8-4 4 15 24z"/>')}</g>` +
      `<path d="M57 94h10" stroke="${shade(c, 0.3)}" stroke-width="2"/>` +
      `<g fill="${shade(c, 0.2)}"><rect x="55" y="132" width="15" height="4" rx="1"/><rect x="90" y="132" width="15" height="4" rx="1"/></g>` +
      buttons(72, [120], c, 2.5) + buttons(47, [123], c, 1.2) + buttons(113, [123], c, 1.2) },
    // 大きな襟・2列のボタン・ベルトとバックル
    coat: { label: 'コート', color: '#55505e', draw: (c) =>
      `<g fill="${c}">${outerShape(190, 28)}</g>` +
      `<g fill="${shade(c, 0.12)}" ${LINE}>${mirror('<path d="M80 72L57 68l4 12-6 6 21 24z"/>')}</g>` +
      `<path d="M80 110v80" ${seam(c, 0.3)}/>` + buttons(72, [100, 150, 168], c) + buttons(88, [100, 150, 168], c) +
      `<rect x="50" y="128" width="60" height="8" fill="${shade(c, 0.22)}"/><rect x="75" y="126.5" width="10" height="11" rx="1.5" fill="none" stroke="${tint(c, 0.45)}" stroke-width="1.8"/>` +
      `<path d="M40 116h14M106 116h14" stroke="${shade(c, 0.25)}" stroke-width="3"/>` },
    // ふくらんだキルティング・高い襟・まん中のファスナー・つや
    down: { label: 'ダウン', color: '#2f4170', draw: (c) =>
      `<g fill="${c}"><rect x="36" y="68" width="20" height="62" rx="9"/><rect x="104" y="68" width="20" height="62" rx="9"/><rect x="49" y="64" width="62" height="96" rx="16"/></g>` +
      `<g stroke="${shade(c, 0.3)}" stroke-width="2"><path d="M50 88h60M50 110h60M50 132h60M37 92h18M105 92h18M37 112h18M105 112h18"/></g>` +
      `<g stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".28" fill="none"><path d="M56 78q5-5 12-5M56 100q5-5 12-5M56 122q5-5 12-5M56 144q5-5 12-5M40 80q3-4 8-4M108 80q3-4 8-4"/></g>` +
      `<rect x="63" y="60" width="34" height="15" rx="6" fill="${shade(c, 0.08)}" ${LINE}/>` +
      `<path d="M80 62v97" stroke="${shade(c, 0.5)}" stroke-width="2"/><rect x="78" y="74" width="4" height="7" rx="1.5" fill="${tint(c, 0.6)}"/>` },
  },
  acc: {
    // しま模様と、すそのフリンジ(房)
    muffler: { label: 'マフラー', color: '#d9534f', draw: (c) =>
      `<g fill="${c}"><rect x="62" y="58" width="36" height="12" rx="6"/><rect x="86" y="64" width="10" height="30" rx="4"/></g>` +
      `<path d="M70 58.5v11M78 58.5v11M86 74h10M86 82h10" stroke="${tint(c, 0.6)}" stroke-width="2"/>` +
      `<path d="M87.5 93v6M90 93v6M92.5 93v6M95 93v6" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>` },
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
// view を指定すると、絵の一部を拡大して見せられる(アバターを大きく見せるときに使う)
export function layersHTML(look, label = '', view = '0 0 160 212') {
  return `<svg class="layers" viewBox="${view}" role="img" aria-label="${label}">` +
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
