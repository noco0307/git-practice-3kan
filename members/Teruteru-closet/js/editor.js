// コーデ・羽織りの「形と色を選ぶ」編集画面。選ぶたびにアバターがすぐ着替わる。
// closet.js から呼ばれる。保存・削除はここではせず、結果を onSave / onDelete で返す。
import { PARTS, PALETTE, layersHTML, colorName, lookOf, UNDER } from './parts.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 形のボタンに描く絵の切り抜き範囲(SVGの viewBox)
const CROP = { top: '34 56 92 84', bottom: '46 118 68 84', outer: '34 62 92 132' };
const GROUP_LABEL = { top: 'トップス', bottom: 'ボトムス', outer: '羽織り' };

// 自動で付ける名前(例:白のニット＋紺のパンツ)
function autoName(d) {
  const n = (group, key, color) => `${colorName(color)}の${PARTS[group][key].label}`;
  return d.kind === 'coords'
    ? `${n('top', d.top, d.topColor)}＋${n('bottom', d.bottom, d.bottomColor)}`
    : n('outer', d.part, d.color);
}

// 形の選択欄と色の選択欄(group: top / bottom / outer, key: 選んでいる形, color: 選んでいる色)
function picker(group, key, color) {
  const shapes = Object.entries(PARTS[group]).map(([k, p]) =>
    `<button type="button" class="shape" data-shape="${group}:${k}" aria-pressed="${k === key}" aria-label="${p.label}">` +
    `<svg viewBox="${CROP[group]}" aria-hidden="true">${p.draw(color)}</svg><span>${p.label}</span></button>`).join('');
  const current = color.toLowerCase();
  const swatches = PALETTE.map((c) =>
    `<button type="button" class="swatch" data-color="${group}:${c.hex}" style="background:${c.hex}" ` +
    `aria-pressed="${c.hex === current}" aria-label="${c.name}"></button>`).join('');
  const custom = !PALETTE.some((c) => c.hex === current);
  return `<fieldset class="pick"><legend>${GROUP_LABEL[group]}</legend><div class="shapes">${shapes}</div>` +
    `<div class="swatches">${swatches}<label class="swatch picker${custom ? ' on' : ''}" title="ほかの色">` +
    `<input type="color" data-pick="${group}" value="${current}" aria-label="ほかの色を選ぶ"></label></div></fieldset>`;
}

// コーデに「合わせたい羽織り」を選ぶ欄。今のコーデにそれぞれの羽織りを重ねた絵を並べる
function outerChoice(d, outers) {
  const opt = (id, label, svg) =>
    `<button type="button" class="shape" data-outer="${id}" aria-pressed="${(d.outerId || '') === id}" aria-label="${esc(label)}">` +
    `${svg}<span>${esc(label)}</span></button>`;
  return `<fieldset class="pick"><legend>合わせたい羽織り <small>寒い日に優先して提案します</small></legend><div class="shapes">` +
    opt('', 'おまかせ', `<span class="omakase" aria-hidden="true">自動</span>`) +
    outers.map((o) => opt(o.id, o.name, layersHTML(lookOf(d, o)))).join('') + `</div></fieldset>`;
}

// el: 編集画面を出す場所, item: 編集するもの(新しく作るときは null), kind: 'coords' か 'outers'
// outers: 登録してある羽織り(コーデの「合わせたい羽織り」の選択肢)
export function openEditor(el, kind, item, { outers = [], onSave, onCancel, onDelete }) {
  const d = item
    ? { kind, ...structuredClone(item), nameTouched: item.name !== autoName({ kind, ...item }) }
    : kind === 'coords'
      ? { kind, top: 'knit', topColor: '#f4f1ea', bottom: 'pants', bottomColor: '#2f4170', min: 10, max: 18, rainOk: false, outerId: null, nameTouched: false }
      : { kind, part: 'cardigan', color: '#9aa0a8', min: 12, max: 18, nameTouched: false };
  if (!d.nameTouched) d.name = autoName(d);

  const look = () => (kind === 'coords' ? lookOf(d) : lookOf(UNDER, { part: d.part, color: d.color }));
  const field = (group) => (group === 'outer' ? ['part', 'color'] : [group, group + 'Color']);

  const draw = () => {
    el.innerHTML =
      `<div class="editor"><h3>${item ? '編集' : kind === 'coords' ? 'コーデを追加' : '羽織りを追加'}</h3>` +
      `<div class="ed-preview">${layersHTML(look(), 'プレビュー')}</div>` +
      (kind === 'coords' ? picker('top', d.top, d.topColor) + picker('bottom', d.bottom, d.bottomColor) : picker('outer', d.part, d.color)) +
      `<label class="ed-row">名前 <input name="name" value="${esc(d.name)}" maxlength="40"></label>` +
      `<div class="ed-row">${kind === 'coords' ? 'これ1枚で' : 'これを羽織って'}ちょうどいい気温 ` +
      `<span><input type="number" name="min" value="${d.min}" min="-30" max="40" aria-label="下限">℃〜` +
      `<input type="number" name="max" value="${d.max}" min="-30" max="40" aria-label="上限">℃</span></div>` +
      (kind === 'coords' ? `<label class="ed-row chk"><input type="checkbox" name="rainOk"${d.rainOk ? ' checked' : ''}> 雨の日OK</label>` : '') +
      (kind === 'coords' && outers.length ? outerChoice(d, outers) : '') +
      `<div class="ed-btns"><button type="button" class="primary" data-ed="save">保存</button>` +
      `<button type="button" data-ed="cancel">やめる</button>` +
      (item ? `<button type="button" class="del" data-ed="delete">削除</button>` : '') + `</div></div>`;
  };

  // カラーピッカーで色を動かしている間は、絵と名前だけを変える(全体を作り直すとピッカーが閉じてしまうため)
  const refresh = () => {
    el.querySelector('.ed-preview').innerHTML = layersHTML(look(), 'プレビュー');
    if (!d.nameTouched) el.querySelector('[name=name]').value = d.name = autoName(d);
  };

  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.outer !== undefined) {
      d.outerId = b.dataset.outer || null;
      draw();
    } else if (b.dataset.shape || b.dataset.color) {
      const [group, value] = (b.dataset.shape || b.dataset.color).split(':');
      d[field(group)[b.dataset.shape ? 0 : 1]] = value;
      if (!d.nameTouched) d.name = autoName(d);
      draw();
    } else if (b.dataset.ed === 'save') {
      const out = { ...d, name: d.name.trim() || autoName(d) };
      if (out.min > out.max) [out.min, out.max] = [out.max, out.min]; // 逆に入れても大丈夫にする
      delete out.kind;
      delete out.nameTouched;
      onSave(out);
    } else if (b.dataset.ed === 'cancel') onCancel();
    else if (b.dataset.ed === 'delete') onDelete();
  };

  el.oninput = (e) => {
    const f = e.target;
    if (f.dataset.pick) {
      d[field(f.dataset.pick)[1]] = f.value;
      refresh();
    } else if (f.name === 'name') {
      d.name = f.value;
      d.nameTouched = true;
    } else if (f.name === 'min' || f.name === 'max') {
      if (f.value !== '') d[f.name] = Number(f.value);
    } else if (f.name === 'rainOk') d.rainOk = f.checked;
  };
  el.onchange = (e) => {
    if (e.target.name === 'rainOk') d.rainOk = e.target.checked;
    if (e.target.dataset.pick) draw(); // ピッカーを閉じたら、色のボタンの選択状態も描き直す
  };

  draw();
  el.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
