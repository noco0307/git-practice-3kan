// 全体のつなぎ役。各機能のファイルを呼び出して画面に並べる。
// 各ファイルは自分の担当の部分だけを作るので、機能ごとに差し替えたり、ほかのアプリに持っていったりできる。
import { AREA, SLOTS } from './config.js';
import { getWeather, summarize } from './weather.js';
import { renderHero } from './hero.js';
import { getOuting, renderOutingForm } from './outing.js';
import { judge } from './judge.js';
import { makeComment, verdictLabel } from './comment.js';
import { renderImage } from './images.js';
import { renderAvatar, needsOuter } from './avatar.js';
import { getCloset, renderClosetEditor } from './closet.js';
import { getPosts, toggleLike, renderPosts } from './community.js';

const $ = (id) => document.getElementById(id);

// 画面の状態(いま何を表示しているか)
const S = {
  hours: null, // 1時間ごとの天気
  time: 0, // 選んでいる時間帯(0朝 1昼 2夜)
};

function render() {
  const closet = getCloset();
  renderOutingForm($('outing'), closet.coords, render);
  if (!S.hours) return;

  // 天気のまとめ
  const day = summarize(S.hours, 0, 24);
  const slots = SLOTS.map((s) => summarize(S.hours, s.from, s.to));
  const outing = getOuting();
  const w = summarize(S.hours, outing.from, outing.to) || day;

  // 判定と一言コメント
  const r = judge(w, closet, outing.coordId);
  const wearCoord = r.coord || r.chosen || closet.coords[0];
  const inOuting = SLOTS.map((s, i) => (s.from < outing.to && s.to > outing.from ? slots[i] : null)).filter(Boolean);
  const allDay = !!r.outer && inOuting.length > 0 && inOuting.every((s) => needsOuter(wearCoord, s.avg));
  $('message').textContent = makeComment(w, r, allDay);
  $('verdict').innerHTML = `<b class="v-${r.type}">${verdictLabel(r, allDay)}</b>` +
    `外にいる間 ${w.lo}〜${w.hi}℃・降水確率${w.rain}%`;

  // 一番上・朝昼夜タブ
  renderHero($('hero'), day, slots, S.time);
  $('tabs').innerHTML = SLOTS.map((s, i) =>
    `<button type="button" data-time="${i}" aria-pressed="${i === S.time}">${s.label} ${slots[i]?.avg ?? '-'}℃` +
    `<small>${s.from}〜${s.to}時</small></button>`).join('');

  // 主要機能 ①イメージ画像 ③アバター ②みんなの服装
  const now = slots[S.time];
  if (now) renderImage($('image'), now.avg, SLOTS[S.time].label);
  renderAvatar($('avatar'), wearCoord, r.outer, slots, S.time);
  if (now) getPosts(AREA.name, now.avg).then((posts) => renderPosts($('posts'), posts));
}

document.addEventListener('click', async (e) => {
  // 朝昼夜タブを押したとき
  const t = e.target.closest('[data-time]');
  if (t) {
    S.time = Number(t.dataset.time);
    render();
  }
  // いいねを押したとき
  const l = e.target.closest('[data-like]');
  if (l) {
    await toggleLike(l.dataset.like);
    render();
  }
});

async function start() {
  $('place').textContent = AREA.name;
  $('postArea').textContent = `(${AREA.name})`;
  const d = new Date();
  $('today').textContent = `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})`;
  // 今の時刻に近い時間帯を最初に選んでおく
  const h = d.getHours();
  S.time = h < 11 ? 0 : h < 17 ? 1 : 2;
  renderClosetEditor($('closet'), render);
  render();
  try {
    S.hours = await getWeather();
    render();
  } catch {
    $('message').textContent = '天気を読み込めませんでした。通信を確認して、もう一度開いてください。';
  }
}

start();
