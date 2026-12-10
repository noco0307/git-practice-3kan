// 外出の予定(何時から何時まで外にいるか・今日着たいコーデ)を入力する係
import { load, save } from './storage.js';

let plan = load('outing', { from: 8, to: 20, coordId: null });

export const getOuting = () => plan;

const hours = (from, to, selected) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)
    .map((h) => `<option value="${h}"${h === selected ? ' selected' : ''}>${h}時</option>`).join('');

// el に入力欄を作る。coords は登録したコーデの一覧。変更したら onChange()
export function renderOutingForm(el, coords, onChange, dayLabel = '今日') {
  if (coords && !coords.some((c) => c.id === plan.coordId)) plan.coordId = null; // 削除されたコーデは「おまかせ」に戻す
  el.innerHTML =
    `<label>外にいる時間 <select name="from">${hours(0, 23, plan.from)}</select></label>` +
    `<label>〜 <select name="to">${hours(1, 24, plan.to)}</select></label>` +
    `<label class="wide">${dayLabel}のコーデ <select name="coordId"><option value="">おまかせ</option>` +
    coords.map((c) => `<option value="${c.id}"${c.id === plan.coordId ? ' selected' : ''}>${c.name}</option>`).join('') +
    `</select></label>`;
  el.onchange = (e) => {
    const { name, value } = e.target;
    plan = { ...plan, [name]: name === 'coordId' ? value || null : Number(value) };
    if (plan.from >= plan.to) plan = name === 'from' ? { ...plan, to: Math.min(24, plan.from + 1) } : { ...plan, from: Math.max(0, plan.to - 1) };
    save('outing', plan);
    onChange();
  };
}

// グラフのバーを指で動かしたときに、外にいる時間を変える
export function setOutingHours(from, to) {
  plan = { ...plan, from, to };
  save('outing', plan);
}
