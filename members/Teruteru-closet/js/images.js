// 主要機能①:朝・昼・夜の気温に合ったイメージ画像
// 気温帯ごとの「お手本コーデ」。気温の区切りや服を変えたいときはこの表を直す。
import { layersHTML, PARTS } from './parts.js';

const BANDS = [
  { min: 25, name: '暑い', tip: '汗をかきやすい日。風を通す服で、日差しにも気をつけて', color: '#e8573b', look: { top: 'tee', bottom: 'skirt' } },
  { min: 20, name: 'ちょうどいい', tip: '1枚で過ごしやすい日。夕方の冷えだけ気にしておくと安心', color: '#e3a826', look: { top: 'blouse', bottom: 'wide' } },
  { min: 16, name: '少し肌寒い', tip: '朝晩はひんやり。さっと羽織れるものがあると便利', color: '#58b368', look: { top: 'blouse', bottom: 'skirt', outer: 'cardigan' } },
  { min: 11, name: '肌寒い', tip: '風が冷たく感じる日。風を通さないジャケットが活躍', color: '#3aa6a0', look: { top: 'knit', bottom: 'pants', outer: 'jacket' } },
  { min: 5, name: '寒い', tip: 'コートが主役。中の服の厚さで調整しよう', color: '#3b82d6', look: { top: 'knit', bottom: 'pants', outer: 'coat' } },
  { min: -99, name: 'とても寒い', tip: '首・手首・足首を温めると、体感がぐっと上がる', color: '#23305e', look: { top: 'knit', bottom: 'pants', outer: 'coat', acc: ['muffler'] } },
];

export const bandOf = (temp) => BANDS.find((b) => temp >= b.min);

// お手本の服を「種類・色・名前」の一覧にする
const GROUPS = [['top', 'トップス'], ['bottom', 'ボトムス'], ['outer', '羽織り'], ['acc', '小物']];
function itemList(look) {
  return GROUPS.flatMap(([g, label]) => {
    const keys = g === 'acc' ? look.acc || [] : look[g] ? [look[g]] : [];
    return keys.map((k) => `<li><i class="dot" style="background:${PARTS[g][k].color}"></i>` +
      `<span>${PARTS[g][k].label}</span><small>${label}</small></li>`);
  }).join('');
}

export function renderImage(el, temp, slotLabel) {
  const b = bandOf(temp);
  el.innerHTML = layersHTML(b.look, `${slotLabel}${temp}℃のお手本コーデ`, '28 14 104 198') +
    `<div class="info">` +
    `<p class="big-temp" style="color:${b.color}">${temp}<small>℃</small></p>` +
    `<span class="badge" style="background:${b.color}">${slotLabel}・${b.name}</span>` +
    `<ul class="tag-list">${itemList(b.look)}</ul>` +
    `<p class="tip">💡 ${b.tip}</p></div>`;
}
