// 全体のつなぎ役。各機能のファイルを呼び出して画面に並べる。
import { AREA, SLOTS } from './config.js';
import { getWeather, summarize } from './weather.js';
import { renderHero } from './hero.js';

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
}

async function start() {
  $('place').textContent = AREA.name;
  const d = new Date();
  $('today').textContent = `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})`;
  try {
    S.hours = await getWeather();
    render();
  } catch {
    $('message').textContent = '天気を読み込めませんでした。通信を確認して、もう一度開いてください。';
  }
}

start();
