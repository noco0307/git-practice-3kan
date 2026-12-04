// 服のパーツ(画像)の一覧。服を増やすときは img/ に透明背景のSVGかPNGを置き、ここに1行足す。
// すべての画像は同じ大きさ(160×212)で、体の画像にぴったり重なるように描いておく。
export const PARTS = {
  bottom: {
    pants: { label: 'パンツ', src: 'img/bottom-pants.svg' },
    skirt: { label: 'スカート', src: 'img/bottom-skirt.svg' },
    wide: { label: 'ワイドパンツ', src: 'img/bottom-wide.svg' },
  },
  top: {
    tee: { label: '半袖Tシャツ', src: 'img/top-tee.svg' },
    blouse: { label: '長袖ブラウス', src: 'img/top-blouse.svg' },
    knit: { label: 'ニット', src: 'img/top-knit.svg' },
  },
  outer: {
    cardigan: { label: 'カーディガン', src: 'img/outer-cardigan.svg' },
    jacket: { label: '薄手ジャケット', src: 'img/outer-jacket.svg' },
    coat: { label: '厚手コート', src: 'img/outer-coat.svg' },
  },
  acc: {
    muffler: { label: 'マフラー', src: 'img/acc-muffler.svg' },
  },
};

const BODY = 'img/body.svg';

// 体 → ボトムス → トップス → 羽織り → 小物 の順に画像を重ねたHTMLを返す
// look = { bottom:'pants', top:'knit', outer:'coat'(なくてもよい), acc:['muffler'] }
export function layersHTML(look, label = '') {
  const srcs = [BODY, PARTS.bottom[look.bottom]?.src, PARTS.top[look.top]?.src, PARTS.outer[look.outer]?.src,
    ...(look.acc || []).map((a) => PARTS.acc[a]?.src)].filter(Boolean);
  return `<div class="layers" role="img" aria-label="${label}">` +
    srcs.map((s) => `<img src="${s}" alt="" width="160" height="212">`).join('') + '</div>';
}
