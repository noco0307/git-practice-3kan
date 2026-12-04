// 全体のつなぎ役。各機能のファイルを呼び出して画面に並べる。
import { AREA, SLOTS } from './config.js';
import { getWeather, summarize } from './weather.js';
import { renderHero } from './hero.js';
import { renderImage } from './images.js';
import { renderAvatar } from './avatar.js';
import { getCloset, renderClosetEditor } from './closet.js';
import { getPosts, toggleLike, renderPosts } from './community.js';

const $ = (id) => document.getElementById(id);

// 画面の状態(いま何を表示しているか)
const S = {
  hours: null, // 1時間ごとの天気
  time: 0, // 選んでいる時間帯(0朝 1昼 2夜)
};

function render() {
  if (!S.hours) return;
  const day = summarize(S.hours, 0, 24);
  const slots = SLOTS.map((s) => summarize(S.hours, s.from, s.to));
  renderHero($('hero'), day, slots, S.time);
  $('message').textContent = '';
  $('tabs').innerHTML = SLOTS.map((s, i) =>
    `<button type="button" data-time="${i}" aria-pressed="${i === S.time}">${s.label} ${slots[i]?.avg ?? '-'}℃` +
    `<small>${s.from}〜${s.to}時</small></button>`).join('');
  const now = slots[S.time];
  if (now) renderImage($('image'), now.avg, SLOTS[S.time].label);

  // 仮:今日のコーデは1つ目、羽織りは1日の最低気温に合うもの(段階6で判定ルールに置き換える)
  const { coords, outers } = getCloset();
  const outer = outers.find((o) => o.min <= day.lo && day.lo <= o.max) || null;
  renderAvatar($('avatar'), coords[0], outer, slots, S.time);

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
  renderClosetEditor($('closet'), render);
  const d = new Date();
  $('today').textContent = `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})`;
  // 今の時刻に近い時間帯を最初に選んでおく
  const h = d.getHours();
  S.time = h < 11 ? 0 : h < 17 ? 1 : 2;
  try {
    S.hours = await getWeather();
    render();
  } catch {
    $('message').textContent = '天気を読み込めませんでした。通信を確認して、もう一度開いてください。';
  }
}

start();
