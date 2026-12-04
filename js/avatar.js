// 主要機能③:アバター。自分のコーデを着たアバターを表示し、時間帯ごとに羽織りを着たり脱いだりする。
import { SLOTS } from './config.js';
import { layersHTML } from './parts.js';

// その時間帯に羽織りを着るか:気温がコーデの「ちょうどいい」より低ければ着る
export const needsOuter = (coord, temp) => temp < coord.min;

// coord: 今日のコーデ, outer: 持っていく羽織り(なければ null), slots: 朝昼夜のまとめ, current: 選んでいる時間帯
export function renderAvatar(el, coord, outer, slots, current) {
  const temp = slots[current]?.avg ?? 0;
  const wear = outer && needsOuter(coord, temp);
  const look = { top: coord.top, bottom: coord.bottom, outer: wear ? outer.part : null };
  const plan = SLOTS.map((s, i) => {
    if (!slots[i]) return '';
    const on = outer && needsOuter(coord, slots[i].avg);
    return `<li${i === current ? ' class="now"' : ''}><b>${s.label}</b> ${on ? outer.name + 'を着る' : '羽織りなし'}</li>`;
  }).join('');
  el.innerHTML = layersHTML(look, `${SLOTS[current].label}のあなたのアバター`) +
    `<div><span class="badge" style="background:var(--sky)">${coord.name}</span>` +
    `<ul class="items">${plan}</ul></div>`;
}
