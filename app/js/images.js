// 主要機能①:朝・昼・夜の気温に合ったイメージ画像
// 気温帯ごとの「お手本コーデ」。気温の区切りや服を変えたいときはこの表を直す。
import { PARTS, layersHTML } from './parts.js';

const BANDS = [
  { min: 25, name: '暑い', color: '#e8573b', look: { top: 'tee', bottom: 'skirt' } },
  { min: 20, name: 'ちょうどいい', color: '#e3a826', look: { top: 'blouse', bottom: 'wide' } },
  { min: 16, name: '少し肌寒い', color: '#58b368', look: { top: 'blouse', bottom: 'skirt', outer: 'cardigan' } },
  { min: 11, name: '肌寒い', color: '#3aa6a0', look: { top: 'knit', bottom: 'pants', outer: 'jacket' } },
  { min: 5, name: '寒い', color: '#3b82d6', look: { top: 'knit', bottom: 'pants', outer: 'coat' } },
  { min: -99, name: 'とても寒い', color: '#23305e', look: { top: 'knit', bottom: 'pants', outer: 'coat', acc: ['muffler'] } },
];

export const bandOf = (temp) => BANDS.find((b) => temp >= b.min);

// 服の名前の一覧(例:ニット・パンツ・厚手コート)
export function lookNames(look) {
  return [PARTS.top[look.top], PARTS.bottom[look.bottom], PARTS.outer[look.outer], ...(look.acc || []).map((a) => PARTS.acc[a])]
    .filter(Boolean).map((p) => p.label);
}

export function renderImage(el, temp, slotLabel) {
  const b = bandOf(temp);
  el.innerHTML = layersHTML(b.look, `${slotLabel}${temp}℃のお手本コーデ`) +
    `<div><span class="badge" style="background:${b.color}">${temp}℃・${b.name}</span>` +
    `<ul class="items">${lookNames(b.look).map((n) => `<li>${n}</li>`).join('')}</ul></div>`;
}
