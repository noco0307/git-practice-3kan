// 天気を取ってくる係。Open-Meteo(無料・登録不要)を使う。
// 一度取った天気は30分間ブラウザに取っておき、開いた瞬間に表示できるようにする。
import { AREA } from './config.js';
import { load, save } from './storage.js';

const MAX_AGE = 30 * 60 * 1000; // 30分(ミリ秒)

function url() {
  const p = new URLSearchParams({
    latitude: AREA.latitude,
    longitude: AREA.longitude,
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    timezone: 'Asia/Tokyo',
    forecast_days: 2, // 今日と明日
  });
  return 'https://api.open-meteo.com/v1/forecast?' + p;
}

// 天気コードが雨か雪か(WMOという国際的な決まりの番号)
const isWet = (code) => (code >= 51 && code <= 67) || (code >= 71 && code <= 86) || code >= 95;

// Open-Meteo の返事を、使いやすい形 [{day(0今日 1明日), hour, temp, rain(降水確率%), wet}] に直す
function toHours(json) {
  const h = json.hourly;
  const first = h.time[0].slice(0, 10);
  return h.time.map((t, i) => ({
    day: t.slice(0, 10) === first ? 0 : 1,
    hour: Number(t.slice(11, 13)),
    temp: Math.round(h.temperature_2m[i]),
    rain: h.precipitation_probability[i] ?? 0,
    wet: isWet(h.weather_code[i]),
  }));
}

const todayKey = () => new Date().toLocaleDateString('sv'); // 2026-12-04 の形

// 今日と明日の1時間ごとの天気を返す
export async function getWeather() {
  const cached = load('weather2', null);
  const fresh = cached && cached.day === todayKey() && Date.now() - cached.at < MAX_AGE;
  if (fresh) return cached.hours;
  try {
    const res = await fetch(url());
    if (!res.ok) throw new Error(res.status);
    const hours = toHours(await res.json());
    save('weather2', { day: todayKey(), at: Date.now(), hours });
    return hours;
  } catch (e) {
    if (cached && cached.day === todayKey()) return cached.hours; // 通信できなくても今日の分があれば使う
    throw e;
  }
}

// 今日(0)か明日(1)の分だけを取り出す
export const hoursOf = (hours, day) => hours.filter((h) => h.day === day);

// from時〜to時(toは含まない)の 最低・最高気温 と 雨の降りやすさ をまとめる
export function summarize(hours, from, to) {
  const list = hours.filter((h) => h.hour >= from && h.hour < to);
  if (!list.length) return null;
  const temps = list.map((h) => h.temp);
  const rain = Math.max(...list.map((h) => h.rain));
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  return {
    lo,
    hi,
    startTemp: list[0].temp, // 出かけるときの気温
    endTemp: list[list.length - 1].temp, // 帰るころの気温
    avg: Math.round(temps.reduce((a, b) => a + b, 0) / temps.length),
    rain,
    wet: rain >= 50 || list.some((h) => h.wet),
  };
}
