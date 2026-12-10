// 自分のクローゼット(登録したコーデと羽織り)を管理する係。
// コーデ = トップス+ボトムスの組み合わせ。min〜max は「これ1枚でちょうどいい気温」。
// 羽織り = カーディガンやコートなど。min〜max は「これを羽織ってちょうどいい気温」。
import { load, save } from './storage.js';
import { PARTS } from './parts.js';
import { openEditor } from './editor.js';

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
      `<button type="button" class="add-btn" data-new="coords">＋ コーデを追加</button>` +
      `<h3>羽織り <small>これを羽織ってちょうどいい気温</small></h3><ul class="rows">${closet.outers.map((o) => row('outers', o)).join('')}</ul>` +
      `<button type="button" class="add-btn" data-new="outers">＋ 羽織りを追加</button>` +
      `<button type="button" class="reset" data-reset>サンプルに戻す</button>`;
  };
  const commit = () => { saveCloset(closet); onChange(); };

  // 形と色を選ぶ編集画面を開く(item が null なら新しく追加)
  const edit = (kind, item) => {
    el.onclick = el.oninput = el.onchange = null;
    openEditor(el, kind, item, {
      onSave: (saved) => {
        if (item) closet[kind] = closet[kind].map((x) => (x.id === item.id ? { ...saved, id: item.id } : x));
        else closet[kind].push({ ...saved, id: kind[0] + Date.now() });
        back(true);
      },
      onCancel: () => back(false),
      onDelete: () => {
        if (kind === 'coords' && closet.coords.length === 1) return alert('コーデは1つ以上残してください');
        if (!confirm(`「${item.name}」を削除しますか?`)) return;
        closet[kind] = closet[kind].filter((x) => x.id !== item.id);
        back(true);
      },
    });
  };
  // 編集画面から一覧に戻る
  const back = (changed) => {
    el.onclick = el.oninput = el.onchange = null;
    if (changed) commit();
    draw();
  };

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

  // 追加・削除・サンプルに戻す
  el.addEventListener('click', (e) => {
    if (!el.querySelector('.rows')) return; // 編集画面を開いている間は何もしない
    const add = e.target.closest('[data-new]');
    if (add) return edit(add.dataset.new, null);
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

  draw();
}
