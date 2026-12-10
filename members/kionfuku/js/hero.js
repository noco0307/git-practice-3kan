// 一番上の表示(最高・最低・寒暖差と、気温の折れ線グラフ)を作る係。
// グラフには「外にいる時間」を、うすい帯と黄色いバーで重ねて、どの時間帯の気温を気にすればいいか分かるようにする。
import { SLOTS } from './config.js';

// グラフの横軸(時刻 ⇔ 横の位置)。左端 X0 から幅 W に、h0時〜24時を並べる
const X0 = 14, W = 272, H1 = 24;
const toX = (h, h0) => X0 + ((h - h0) / (H1 - h0)) * W;
const toH = (x, h0) => h0 + ((x - X0) / W) * (H1 - h0);
let view = null; // いま描いているグラフの {h0, from, to}
let frozenH0 = null; // ドラッグ中は横軸がずれないように固定する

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
  const h0 = frozenH0 ?? Math.min(5, outing.from);
  const x = (h) => toX(h, h0);
  view = { h0, from: outing.from, to: outing.to };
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

  // ④ 外にいる時間のバー。両端のつまみのそばに、それぞれ「○時」と書く
  const ex = bx + bw;
  const txt = (tx, anchor, body, dark) =>
    `<text x="${tx}" y="110" text-anchor="${anchor}" fill="${dark ? '#14213d' : '#fff'}" font-size="11.5" font-weight="700">${body}</text>`;
  let labels;
  if (bw >= 80) {
    // バーの中:左のつまみの右に出かける時刻、右のつまみの左に帰る時刻
    labels = txt(bx + 12, 'start', `${outing.from}時`, true) + txt(ex - 12, 'end', `${outing.to}時`, true);
    if (bw >= 150) labels += txt(bx + bw / 2, 'middle', '外にいる', true);
  } else if (bx >= 44 && ex <= 256) {
    // バーが短いとき:左のつまみの外側と、右のつまみの外側
    labels = txt(bx - 12, 'end', `${outing.from}時`) + txt(ex + 12, 'start', `${outing.to}時`);
  } else if (bx < 44) {
    labels = txt(ex + 12, 'start', `${outing.from}時〜${outing.to}時`); // 左に余白がないときは右にまとめる
  } else {
    labels = txt(bx - 12, 'end', `${outing.from}時〜${outing.to}時`); // 右に余白がないときは左にまとめる
  }
  g += `<rect x="${bx}" y="98" width="${bw}" height="16" rx="8" fill="#ffb627"/>` + labels +
    // 両端のつまみ(指でつまんで、出かける時刻・帰る時刻を変えられる)
    [bx, ex].map((cx) => `<circle class="knob" cx="${cx}" cy="106" r="8" fill="#fff" stroke="#ffb627" stroke-width="3"/>`).join('');

  // ⑤ 時刻の目盛り
  g += [6, 12, 18, 24].filter((h) => h >= h0).map((h) =>
    `<text x="${x(h)}" y="126" text-anchor="middle" fill="#fff" font-size="10" opacity=".75">${h}時</text>`).join('');
  return g;
}

// バーを指(マウス)で動かせるようにする。最初に1回だけ呼ぶ。
// 端のつまみ → その時刻だけ変える / バーの真ん中 → 長さはそのままで丸ごと移動。1時間ずつ動く。
// onMove(from, to) は時刻が変わったときに呼ばれる
export function enableChartDrag(svg, onMove) {
  let drag = null;
  const pt = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());

  svg.addEventListener('pointerdown', (e) => {
    if (!view) return;
    const p = pt(e);
    const { h0, from, to } = view;
    const ds = Math.abs(p.x - toX(from, h0));
    const de = Math.abs(p.x - toX(to, h0));
    let mode = null;
    if (Math.min(ds, de) <= 16) mode = ds <= de ? 'from' : 'to';
    else if (p.x > toX(from, h0) && p.x < toX(to, h0)) mode = 'move';
    if (!mode) return; // バーの外は、ふつうに画面をスクロールできるようにする
    drag = { mode, start: toH(p.x, h0), from, to, h0 };
    frozenH0 = h0;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('dragging');
    e.preventDefault();
  });

  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const d = Math.round(toH(pt(e).x, drag.h0) - drag.start);
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    let { from, to } = drag;
    if (drag.mode === 'from') from = clamp(from + d, drag.h0, to - 1);
    else if (drag.mode === 'to') to = clamp(to + d, from + 1, 24);
    else {
      const len = to - from;
      from = clamp(from + d, drag.h0, 24 - len);
      to = from + len;
    }
    if (from !== view.from || to !== view.to) onMove(from, to);
  });

  const end = () => {
    if (!drag) return;
    drag = null;
    frozenH0 = null;
    svg.classList.remove('dragging');
    onMove(view.from, view.to); // 横軸の固定を外して描き直す
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}
