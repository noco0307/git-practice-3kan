// 一番上の表示(最高・最低・寒暖差と、気温の折れ線グラフ)を作る係。
// グラフには「外にいる時間」を、うすい帯と黄色いバーで重ねて、どの時間帯の気温を気にすればいいか分かるようにする。
import { SLOTS } from './config.js';

// day: 1日分のまとめ, slots: 朝昼夜のまとめ, current: 選んでいる時間帯, hours: 1時間ごとの天気, outing: {from, to}
export function renderHero(el, day, slots, current, hours, outing) {
  el.querySelector('#max').textContent = day.hi + '℃';
  el.querySelector('#min').textContent = day.lo + '℃';
  el.querySelector('#gap').textContent = `寒暖差 ${day.hi - day.lo}℃`;
  const svg = el.querySelector('#chart');
  svg.innerHTML = chart(slots, current, hours, outing);
  svg.setAttribute('aria-label', `1時間ごとの気温。外にいる時間は${outing.from}時から${outing.to}時`);
}

function chart(slots, current, hours, outing) {
  // 横軸:朝5時(外出がもっと早ければその時刻)〜24時
  const h0 = Math.min(5, outing.from);
  const h1 = 24;
  const x = (h) => 14 + ((h - h0) / (h1 - h0)) * 272;
  const list = hours.filter((h) => h.hour >= h0);
  const temps = list.map((h) => h.temp);
  const lo = Math.min(...temps) - 2;
  const hi = Math.max(...temps) + 3;
  const y = (t) => 74 - ((t - lo) / (hi - lo || 1)) * 46;

  // ① 外にいる時間の帯(グラフの後ろ)
  const bx = x(outing.from), bw = x(outing.to) - x(outing.from);
  let g = `<rect x="${bx}" y="14" width="${bw}" height="66" rx="8" fill="#fff" opacity=".16"/>`;

  // ② 1時間ごとの気温の折れ線
  g += `<path d="M${list.map((h) => `${x(h.hour).toFixed(1)} ${y(h.temp).toFixed(1)}`).join(' L')}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;

  // ③ 朝・昼・夜の点と気温(選んでいる時間帯は黄色)
  g += SLOTS.map((s, i) => {
    if (!slots[i]) return '';
    const cx = x((s.from + s.to) / 2), cy = y(slots[i].avg), on = i === current;
    return `<circle cx="${cx}" cy="${cy}" r="${on ? 6.5 : 4.5}" fill="${on ? '#ffb627' : '#fff'}"/>` +
      `<text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">${slots[i].avg}℃</text>` +
      `<text x="${cx}" y="92" text-anchor="middle" fill="#fff" font-size="12">${s.label}</text>`;
  }).join('');

  // ④ 外にいる時間のバー(何時から何時まで)
  const label = `${outing.from}時〜${outing.to}時 外にいる`;
  // バーが短いときは文字をバーの外に出す(右に入らなければ左に)
  const inside = bw >= 110;
  const right = bx + bw + 6 + 100 <= 298;
  const tx = inside ? bx + bw / 2 : right ? bx + bw + 6 : bx - 6;
  const anchor = inside ? 'middle' : right ? 'start' : 'end';
  g += `<rect x="${bx}" y="98" width="${bw}" height="16" rx="8" fill="#ffb627"/>` +
    `<text x="${tx}" y="110" text-anchor="${anchor}" fill="${inside ? '#14213d' : '#fff'}" font-size="11.5" font-weight="700">${label}</text>`;

  // ⑤ 時刻の目盛り
  g += [6, 12, 18, 24].filter((h) => h >= h0).map((h) =>
    `<text x="${x(h)}" y="126" text-anchor="middle" fill="#fff" font-size="10" opacity=".75">${h}時</text>`).join('');
  return g;
}
