// 主要機能③:アバター。自分のコーデを着たアバターを表示し、時間帯ごとに羽織りを着たり脱いだりする。
import { SLOTS } from './config.js';
import { layersHTML, lookOf, PARTS } from './parts.js';

// その時間帯に羽織りを着るか:気温がコーデの「ちょうどいい」より低ければ着る
export const needsOuter = (coord, temp) => temp < coord.min;

// coord: 今日のコーデ, outer: 持っていく羽織り(なければ null), slots: 朝昼夜のまとめ, current: 選んでいる時間帯
export function renderAvatar(el, coord, outer, slots, current) {
  const temp = slots[current]?.avg ?? 0;
  const wear = outer && needsOuter(coord, temp);
  const look = lookOf(coord, wear ? outer : null);
  // 朝・昼・夜それぞれ:気温と、羽織りを着るか(着るなら羽織りの色つき)
  const plan = SLOTS.map((s, i) => {
    if (!slots[i]) return '';
    const on = outer && needsOuter(coord, slots[i].avg);
    // 色は丸で見せるので、文字は服の種類だけ(長い名前で切れないように)
    const what = on
      ? `<span class="chip"><i class="dot" style="background:${outer.color}"></i>${PARTS.outer[outer.part]?.label ?? outer.name}</span>`
      : '<span class="chip off">1枚でOK</span>';
    return `<li${i === current ? ' class="now"' : ''}><b>${s.label}</b><span class="t">${slots[i].avg}℃</span>${what}</li>`;
  }).join('');
  el.innerHTML = layersHTML(look, `${SLOTS[current].label}のあなたのアバター`, '28 14 104 198') +
    `<div class="info">` +
    `<p class="info-label">着ていくコーデ</p><p class="coord-name">${coord.name}</p>` +
    `<p class="coord-sub">1枚で ${coord.min}〜${coord.max}℃${coord.rainOk ? '・☔雨OK' : ''}</p>` +
    `<ul class="timeline">${plan}</ul></div>`;
}
