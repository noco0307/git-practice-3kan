// 自分のクローゼット(登録したコーデと羽織り)を管理する係。
// コーデ = トップス+ボトムスの組み合わせ。min〜max は「これ1枚でちょうどいい気温」。
// 羽織り = カーディガンやコートなど。min〜max は「これを羽織ってちょうどいい気温」。
import { load, save } from './storage.js';
import { PARTS } from './parts.js';

const SAMPLE = {
  coords: [
    { id: 'c1', name: '白のニット＋紺のパンツ', top: 'knit', topColor: '#f4f1ea', bottom: 'pants', bottomColor: '#2f4170', min: 8, max: 16, rainOk: true },
    { id: 'c2', name: '水色のブラウス＋ピンクのスカート', top: 'blouse', topColor: '#9cc8ec', bottom: 'skirt', bottomColor: '#e9a6b8', min: 16, max: 23, rainOk: false },
    { id: 'c3', name: '白のブラウス＋黒のパンツ', top: 'blouse', topColor: '#f4f1ea', bottom: 'pants', bottomColor: '#2b2b33', min: 15, max: 23, rainOk: true },
    { id: 'c4', name: '白のTシャツ＋ベージュのワイドパンツ', top: 'tee', topColor: '#f4f1ea', bottom: 'wide', bottomColor: '#d8c3a0', min: 22, max: 32, rainOk: true },
  ],
  outers: [
    { id: 'o1', name: 'グレーのカーディガン', part: 'cardigan', color: '#9aa0a8', min: 13, max: 19 },
    { id: 'o2', name: '茶のジャケット', part: 'jacket', color: '#8a5a3c', min: 8, max: 15 },
    { id: 'o3', name: '黒のコート', part: 'coat', color: '#2b2b33', min: -15, max: 9 },
  ],
};

// 色を選べるようになる前に保存したデータには、そのパーツの基本の色を付けておく
function addMissingColors(c) {
  c.coords.forEach((x) => {
    x.topColor ||= PARTS.top[x.top]?.color;
    x.bottomColor ||= PARTS.bottom[x.bottom]?.color;
  });
  c.outers.forEach((x) => { x.color ||= PARTS.outer[x.part]?.color; });
  return c;
}

let closet = addMissingColors(load('closet', null) || structuredClone(SAMPLE));

export const getCloset = () => closet;

export function saveCloset(next) {
  closet = next;
  save('closet', closet);
}

// ───── ここから登録画面 ─────

const options = (group, selected) =>
  Object.entries(PARTS[group]).map(([k, p]) => `<option value="${k}"${k === selected ? ' selected' : ''}>${p.label}</option>`).join('');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const rangeInputs = (item) =>
  `<label class="num"><input type="number" name="min" value="${item.min}" min="-30" max="40" aria-label="${esc(item.name)}の下限">℃</label>〜` +
  `<label class="num"><input type="number" name="max" value="${item.max}" min="-30" max="40" aria-label="${esc(item.name)}の上限">℃</label>`;

function row(kind, item) {
  const extra = kind === 'coords'
    ? `<label class="chk"><input type="checkbox" name="rainOk"${item.rainOk ? ' checked' : ''}>雨OK</label>`
    : '';
  return `<li class="row" data-kind="${kind}" data-id="${item.id}"><b>${esc(item.name)}</b>` +
    `<span class="row-ctl">${rangeInputs(item)}${extra}` +
    `<button type="button" class="del" data-del aria-label="${esc(item.name)}を削除">削除</button></span></li>`;
}

// el にコーデと羽織りの登録画面を作る。変更があるたびに onChange() を呼ぶ
export function renderClosetEditor(el, onChange) {
  const draw = () => {
    el.innerHTML =
      `<h3>コーデ <small>これ1枚でちょうどいい気温</small></h3><ul class="rows">${closet.coords.map((c) => row('coords', c)).join('')}</ul>` +
      `<form class="add" data-add="coords"><input name="name" placeholder="名前(例:ニット＋スカート)" required>` +
      `<select name="top" aria-label="トップス">${options('top')}</select><select name="bottom" aria-label="ボトムス">${options('bottom')}</select>` +
      `${rangeInputs({ name: '新しいコーデ', min: 15, max: 22 })}<label class="chk"><input type="checkbox" name="rainOk">雨OK</label><button>追加</button></form>` +
      `<h3>羽織り <small>これを羽織ってちょうどいい気温</small></h3><ul class="rows">${closet.outers.map((o) => row('outers', o)).join('')}</ul>` +
      `<form class="add" data-add="outers"><input name="name" placeholder="名前(例:ロングコート)" required>` +
      `<select name="part" aria-label="見た目">${options('outer')}</select>` +
      `${rangeInputs({ name: '新しい羽織り', min: 10, max: 16 })}<button>追加</button></form>` +
      `<button type="button" class="reset" data-reset>サンプルに戻す</button>`;
  };
  const commit = () => { saveCloset(closet); onChange(); };

  // 適温・雨OKを変えたとき
  el.addEventListener('change', (e) => {
    const r = e.target.closest('.row');
    if (!r) return;
    const item = closet[r.dataset.kind].find((x) => x.id === r.dataset.id);
    const f = e.target;
    if (f.name === 'rainOk') item.rainOk = f.checked;
    else if (f.value !== '') item[f.name] = Number(f.value);
    if (item.min > item.max) [item.min, item.max] = [item.max, item.min]; // 逆に入れても大丈夫にする
    commit();
    draw();
  });

  // 削除・サンプルに戻す
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-del]')) {
      const r = e.target.closest('.row');
      const list = closet[r.dataset.kind];
      if (r.dataset.kind === 'coords' && list.length === 1) return alert('コーデは1つ以上残してください');
      closet[r.dataset.kind] = list.filter((x) => x.id !== r.dataset.id);
    } else if (e.target.closest('[data-reset]')) {
      if (!confirm('登録したコーデと羽織りをサンプルに戻しますか?')) return;
      closet = structuredClone(SAMPLE);
    } else return;
    commit();
    draw();
  });

  // 追加
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const kind = e.target.dataset.add;
    let min = Number(f.get('min')), max = Number(f.get('max'));
    if (min > max) [min, max] = [max, min];
    const item = { id: kind[0] + Date.now(), name: f.get('name').trim(), min, max };
    if (kind === 'coords') Object.assign(item, { top: f.get('top'), bottom: f.get('bottom'), rainOk: f.get('rainOk') === 'on' });
    else item.part = f.get('part');
    closet[kind].push(item);
    commit();
    draw();
  });

  draw();
}
