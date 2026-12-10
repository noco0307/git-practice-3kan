// 投稿の係:「今日の服装を投稿する」の入力画面を作る。
// 登録したコーデと羽織りから選ぶだけで、アバターの絵つきで投稿できる。
import { load, save } from './storage.js';
import { layersHTML, lookOf } from './parts.js';
import { addPost } from './community.js';
import { online } from './supa.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// el: 入力画面を出す場所, closet: 登録したコーデと羽織り, coordId・outerId: 最初に選んでおくもの,
// temp: 今の時間帯の気温, area: 地域, onDone(): 投稿・キャンセルのあと
export function openPostForm(el, { closet, coordId, outerId, temp, area, onDone, onError }) {
  const d = { coordId: coordId || closet.coords[0]?.id, outerId: outerId || '', temp, who: load('who', ''), note: '' };
  if (!d.coordId) {
    el.innerHTML = '<p class="empty">先に下の「コーデと羽織りを登録・編集する」でコーデを登録してください。</p>';
    return;
  }

  const look = () => lookOf(closet.coords.find((c) => c.id === d.coordId), closet.outers.find((o) => o.id === d.outerId));
  const opt = (list, sel) => list.map((x) => `<option value="${x.id}"${x.id === sel ? ' selected' : ''}>${esc(x.name)}</option>`).join('');

  el.hidden = false;
  el.innerHTML =
    `<form class="card post-form">` +
    `<div class="pf-preview">${layersHTML(look(), '投稿する服装')}</div>` +
    `<div class="pf-fields">` +
    `<label>コーデ<select name="coordId">${opt(closet.coords, d.coordId)}</select></label>` +
    `<label>羽織り<select name="outerId"><option value="">なし</option>${opt(closet.outers, d.outerId)}</select></label>` +
    `<label>その日の気温<span class="pf-temp"><input name="temp" type="number" inputmode="numeric" min="-30" max="45" value="${d.temp}" required>℃</span></label>` +
    // ログイン版では名前の代わりに年代が出るので、名前の入力はなし
    (online() ? '' : `<label>名前<input name="who" maxlength="10" placeholder="例:大学2年" value="${esc(d.who)}" required></label>`) +
    `</div>` +
    `<label class="pf-note">ひとこと<textarea name="note" maxlength="60" rows="2" placeholder="例:昼は暑くてコートを手に持ってた"></textarea><small><span id="pfCount">0</span>/60</small></label>` +
    `<div class="ed-btns"><button type="submit">投稿する</button><button type="button" class="pf-cancel">やめる</button></div>` +
    `</form>`;

  const form = el.querySelector('form');
  // 選び直したら、絵だけを描き直す
  form.oninput = (e) => {
    const { name, value } = e.target;
    d[name] = value;
    if (name === 'coordId' || name === 'outerId') el.querySelector('.pf-preview').innerHTML = layersHTML(look(), '投稿する服装');
    if (name === 'note') el.querySelector('#pfCount').textContent = value.length;
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const who = d.who.trim();
    if (!online()) save('who', who); // 名前は次回のために覚えておく
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await addPost({ area, who, temp: Math.round(Number(d.temp)), look: look(), note: d.note.trim() });
      close();
    } catch (err) {
      btn.disabled = false;
      if (onError) onError(err);
    }
  };
  form.querySelector('.pf-cancel').onclick = close;

  function close() {
    el.hidden = true;
    el.innerHTML = '';
    onDone();
  }
}
