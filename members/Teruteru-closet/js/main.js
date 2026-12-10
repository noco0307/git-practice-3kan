// 全体のつなぎ役。各機能のファイルを呼び出して画面に並べる。
// 各ファイルは自分の担当の部分だけを作るので、機能ごとに差し替えたり、ほかのアプリに持っていったりできる。
import { AREA, SLOTS } from './config.js';
import { getWeather, summarize, hoursOf } from './weather.js';
import { renderHero, enableChartDrag } from './hero.js';
import { getOuting, renderOutingForm, setOutingHours } from './outing.js';
import { judge } from './judge.js';
import { makeComment, verdictLabel } from './comment.js';
import { renderImage } from './images.js';
import { renderAvatar, needsOuter } from './avatar.js';
import { getCloset, renderClosetEditor } from './closet.js';
import { getPosts, toggleLike, renderPosts, deletePost, NeedLogin } from './community.js';
import { online, onAuthChange, currentUser } from './supa.js';
import { renderAccount } from './account.js';
import { openPostForm } from './post.js';
import { spokenText, speak, canSpeak, sendLine } from './share.js';
import { setupInstall } from './install.js';

const $ = (id) => document.getElementById(id);

// 画面の状態(いま何を表示しているか)
const S = {
  hours: null, // 1時間ごとの天気(今日と明日)
  day: 0, // 見ている日(0今日 1明日)
  time: 0, // 選んでいる時間帯(0朝 1昼 2夜)
  text: '', // 読み上げ・LINEで送る文
};

const DAY_LABEL = ['今日', '明日'];

// 見ている日の日付(例:12/11(金))
function dateLabel(day) {
  const d = new Date();
  d.setDate(d.getDate() + day);
  return `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})`;
}

function render() {
  const closet = getCloset();
  renderOutingForm($('outing'), closet.coords, render, DAY_LABEL[S.day]);
  $('today').textContent = dateLabel(S.day);
  $('days').innerHTML = DAY_LABEL.map((l, i) => `<button type="button" data-day="${i}" aria-pressed="${i === S.day}">${l}</button>`).join('');
  if (!S.hours) return;

  // 天気のまとめ(見ている日の分だけ)
  const hours = hoursOf(S.hours, S.day);
  const day = summarize(hours, 0, 24);
  const slots = SLOTS.map((s) => summarize(hours, s.from, s.to));
  const outing = getOuting();
  const w = summarize(hours, outing.from, outing.to) || day;

  // 判定と一言コメント
  const r = judge(w, closet, outing.coordId);
  const wearCoord = r.coord || r.chosen || closet.coords[0];
  const inOuting = SLOTS.map((s, i) => (s.from < outing.to && s.to > outing.from ? slots[i] : null)).filter(Boolean);
  const allDay = !!r.outer && inOuting.length > 0 && inOuting.every((s) => needsOuter(wearCoord, s.avg));
  const comment = makeComment(w, r, allDay);
  $('message').textContent = (S.day === 1 ? '【明日】' : '') + comment;
  S.text = spokenText({ dayLabel: DAY_LABEL[S.day], area: AREA.name, hi: day.hi, lo: day.lo, comment });
  $('verdict').innerHTML = `<b class="v-${r.type}">${verdictLabel(r, allDay)}</b>` +
    `外にいる間 ${w.lo}〜${w.hi}℃・降水確率${w.rain}%`;

  // 一番上・朝昼夜タブ
  renderHero($('hero'), day, slots, S.time, hours, outing);
  $('tabs').innerHTML = SLOTS.map((s, i) =>
    `<button type="button" data-time="${i}" aria-pressed="${i === S.time}">${s.label} ${slots[i]?.avg ?? '-'}℃` +
    `<small>${s.from}〜${s.to}時</small></button>`).join('');

  // 主要機能 ①イメージ画像 ③アバター ②みんなの服装
  const now = slots[S.time];
  if (now) renderImage($('image'), now.avg, SLOTS[S.time].label);
  renderAvatar($('avatar'), wearCoord, r.outer, slots, S.time);
  if (now) getPosts(AREA.name, now.avg).then((posts) => renderPosts($('posts'), posts))
    .catch((err) => { $('posts').innerHTML = `<p class="empty">投稿を読み込めませんでした。${err.message}</p>`; });
  // 投稿画面を開いたときに最初に選んでおく服と気温
  S.postDefaults = { coordId: wearCoord?.id, outerId: r.outer && now && needsOuter(wearCoord, now.avg) ? r.outer.id : '', temp: now?.avg ?? day.avg };
}

document.addEventListener('click', async (e) => {
  // 今日・明日を切り替えたとき
  const dy = e.target.closest('[data-day]');
  if (dy) {
    S.day = Number(dy.dataset.day);
    render();
  }
  // 読み上げ・LINEで送る
  if (e.target.closest('#speak') && S.text) speak(S.text);
  if (e.target.closest('#line') && S.text) sendLine(S.text);
  // 朝昼夜タブを押したとき
  const t = e.target.closest('[data-time]');
  if (t) {
    S.time = Number(t.dataset.time);
    render();
  }
  // いいねを押したとき
  // 投稿する
  if (e.target.closest('#postOpen') && S.postDefaults && online() && !currentUser()) {
    askLogin(new NeedLogin());
  } else if (e.target.closest('#postOpen') && S.postDefaults) {
    $('postOpen').hidden = true;
    openPostForm($('postForm'), {
      closet: getCloset(), area: AREA.name, ...S.postDefaults,
      onDone: () => { $('postOpen').hidden = false; render(); },
      onError: (err) => askLogin(err),
    });
  }
  // 自分の投稿を削除する
  const dp = e.target.closest('[data-delpost]');
  if (dp && confirm('この投稿を削除しますか?')) {
    try {
      await deletePost(dp.dataset.delpost);
      render();
    } catch (err) {
      askLogin(err);
    }
  }
  const l = e.target.closest('[data-like]');
  if (l) {
    try {
      await toggleLike(l.dataset.like);
      render();
    } catch (err) {
      askLogin(err);
    }
  }
});

// ログインが必要なとき(またはエラーのとき)は、アカウントの欄を開いて知らせる
function askLogin(err) {
  const box = $('accountBox');
  box.open = true;
  const msg = err instanceof NeedLogin ? '投稿といいねには、ログインが必要です' : err.message;
  renderAccount($('account'), render, msg);
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// 「みんなの服装」の下の説明文(ログイン版か仮版か)
function postNote() {
  $('postNote').textContent = online()
    ? `※${AREA.name}の投稿だけを表示しています。` + (currentUser() ? '' : '投稿といいねは、ログインするとできます。')
    : '※仮版のため、ほかの人の投稿はサンプルです。あなたの投稿は、このスマホの中にだけ保存されます。';
}

async function start() {
  $('place').textContent = AREA.name;
  $('postArea').textContent = `(${AREA.name})`;
  // 夜(18時以降)に開いたら、明日の準備ができるように明日の朝を最初に出す。それ以外は今の時刻に近い時間帯
  const h = new Date().getHours();
  S.day = h >= 18 ? 1 : 0;
  S.time = S.day === 1 ? 0 : h < 11 ? 0 : h < 17 ? 1 : 2;
  $('speak').hidden = !canSpeak();
  setupInstall($('install'));
  // グラフの外出バーを指で動かしたら、外にいる時間を変えて描き直す
  enableChartDrag($('chart'), (from, to) => {
    setOutingHours(from, to);
    render();
  });
  renderClosetEditor($('closet'), render);
  // ログイン・ログアウトしたら、投稿一覧(自分の投稿・いいね)を描き直す
  renderAccount($('account'), render);
  postNote();
  onAuthChange(() => { postNote(); render(); });
  render();
  try {
    S.hours = await getWeather();
    render();
  } catch {
    $('message').textContent = '天気を読み込めませんでした。通信を確認して、もう一度開いてください。';
  }
}

start();
