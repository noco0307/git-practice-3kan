// 自分のクローゼット(登録したコーデと羽織り)を管理する係。
// コーデ = トップス+ボトムスの組み合わせ。min〜max は「これ1枚でちょうどいい気温」。
// 羽織り = カーディガンやコートなど。min〜max は「これを羽織ってちょうどいい気温」。
import { load, save } from './storage.js';
import { PARTS, layersHTML, lookOf, UNDER } from './parts.js';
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


// ───── ここから登録画面(登録したものをアバターのカードで並べる) ─────

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 1枚のカード(押すと編集画面が開く)
function card(kind, item) {
  const look = kind === 'coords' ? lookOf(item) : lookOf(UNDER, item);
  const pair = kind === 'coords' && closet.outers.find((o) => o.id === item.outerId); // 合わせたい羽織り
  return `<button type="button" class="item-card" data-edit="${kind}:${item.id}" aria-label="${esc(item.name)}を編集">` +
    layersHTML(look) +
    `<span class="ic-name">${esc(item.name)}</span>` +
    `<span class="ic-temp">${item.min}〜${item.max}℃${kind === 'coords' && item.rainOk ? ' ☔OK' : ''}</span>` +
    (pair ? `<span class="ic-temp">＋${esc(pair.name)}</span>` : '') + `</button>`;
}

// el にコーデと羽織りの登録画面を作る。変更があるたびに onChange() を呼ぶ
export function renderClosetEditor(el, onChange) {
  const draw = () => {
    el.innerHTML =
      `<h3>コーデ <small>これ1枚でちょうどいい気温</small></h3>` +
      `<div class="cards">${closet.coords.map((c) => card('coords', c)).join('')}` +
      `<button type="button" class="item-card add-card" data-new="coords">＋<span>コーデを追加</span></button></div>` +
      `<h3>羽織り <small>これを羽織ってちょうどいい気温</small></h3>` +
      `<div class="cards">${closet.outers.map((o) => card('outers', o)).join('')}` +
      `<button type="button" class="item-card add-card" data-new="outers">＋<span>羽織りを追加</span></button></div>` +
      `<p class="note">カードを押すと、形・色・気温を変えたり削除したりできます。</p>` +
      `<button type="button" class="reset" data-reset>サンプルに戻す</button>`;
  };
  const commit = () => { saveCloset(closet); onChange(); };

  // 形と色を選ぶ編集画面を開く(item が null なら新しく追加)
  const edit = (kind, item) => {
    openEditor(el, kind, item, {
      outers: closet.outers,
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
        // 消した羽織りを「合わせたい羽織り」にしていたコーデは、おまかせに戻す
        if (kind === 'outers') closet.coords.forEach((c) => { if (c.outerId === item.id) c.outerId = null; });
        back(true);
      },
    });
  };

  // 一覧に戻る
  const back = (changed) => {
    el.onclick = el.oninput = el.onchange = null;
    if (changed) commit();
    draw();
    el.addEventListener('click', onListClick);
    el.closest('details')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  // 一覧で押したとき:追加・編集・サンプルに戻す
  function onListClick(e) {
    const add = e.target.closest('[data-new]');
    const ed = e.target.closest('[data-edit]');
    if (!add && !ed && !e.target.closest('[data-reset]')) return;
    el.removeEventListener('click', onListClick); // 編集画面の間は一覧の操作を止める
    if (add) return edit(add.dataset.new, null);
    if (ed) {
      const [kind, id] = ed.dataset.edit.split(':');
      return edit(kind, closet[kind].find((x) => x.id === id));
    }
    if (confirm('登録したコーデと羽織りをサンプルに戻しますか?')) {
      closet = structuredClone(SAMPLE);
      commit();
    }
    back(false);
  }

  draw();
  el.addEventListener('click', onListClick);
}
