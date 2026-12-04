// 一番上の表示(今日の最高・最低・寒暖差と、朝・昼・夜の気温グラフ)を作る係
import { SLOTS } from './config.js';

// day: 1日分のまとめ, slots: 朝昼夜それぞれのまとめ, current: 選んでいる時間帯の番号
export function renderHero(el, day, slots, current) {
  el.querySelector('#max').textContent = day.hi + '℃';
  el.querySelector('#min').textContent = day.lo + '℃';
  el.querySelector('#gap').textContent = `寒暖差 ${day.hi - day.lo}℃`;
  el.querySelector('#chart').innerHTML = chart(slots, current);
}

// 朝・昼・夜の3点を線でつなぐ小さなグラフ(SVG)
function chart(slots, current) {
  const temps = slots.map((s) => s?.avg ?? 0);
  const lo = Math.min(...temps) - 3;
  const hi = Math.max(...temps) + 3;
  const xs = [50, 150, 250];
  const y = (t) => 70 - ((t - lo) / (hi - lo)) * 44;
  const pts = temps.map((t, i) => [xs[i], y(t)]);
  const line = 'M' + pts.map((p) => p.join(' ')).join(' L');
  return (
    `<path d="${line}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>` +
    pts.map(([x, py], i) => {
      const on = i === current;
      return `<circle cx="${x}" cy="${py}" r="${on ? 7 : 5}" fill="${on ? '#ffb627' : '#fff'}"/>` +
        `<text x="${x}" y="${py - 12}" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">${temps[i]}℃</text>` +
        `<text x="${x}" y="88" text-anchor="middle" fill="#fff" font-size="12">${SLOTS[i].label}</text>`;
    }).join('')
  );
}
