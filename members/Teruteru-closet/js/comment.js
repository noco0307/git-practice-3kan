// 一番上に出す「服の一言コメント」を作る係。
// 文だけを作るので、あとで LINE で送る・読み上げる などの届け方を足すときも、この文をそのまま使える。
import { bandOf } from './images.js';

// 気温の動きを一言で(例:昼は暖かいけど夜は冷える)
function trend(w) {
  const up = w.hi >= 15 ? '暖かい' : '少し上がる';
  // 出かけるとき(帰るころ)が、いちばん暖かいときより4℃以上低く、しかも18℃未満なら「冷える」
  const coldStart = w.startTemp <= w.hi - 4 && w.startTemp < 18;
  const coldEnd = w.endTemp <= w.hi - 4 && w.endTemp < 18;
  if (coldStart && coldEnd) return `朝晩は冷えるけど昼は${up}`;
  if (coldStart) return `出かけるときは冷えるけど昼は${up}`;
  if (coldEnd) return `昼は${up}けど夜は冷える`;
  return `1日中${bandOf(w.lo).name}`;
}

// 判定を短い言葉に(一番上の色付きの印に使う)
export function verdictLabel(r, allDay) {
  if (r.type === 'none') return '羽織りは要らない';
  if (r.type === 'carry') return allDay ? `${r.outer.name}を着て行って` : `${r.outer.name}を持って行って`;
  return '別のコーデにして';
}

// w: 外にいる間のまとめ, r: judge() の結果, allDay: 外にいる間ずっと羽織りが要るか
export function makeComment(w, r, allDay) {
  const parts = [];
  if (w.wet) parts.push(`雨か雪が降りそう(降水確率${w.rain}%)`);
  parts.push(trend(w));
  if (r.type !== 'change') parts.push(r.type === 'none' ? '羽織りなしでOK' : verdictLabel(r, allDay));
  else if (!r.coord) parts.push('登録したコーデでは合うものがありません。適温を見直すか、コーデを足して');
  else {
    const why = { hot: 'だと暑いので', cold: 'だと寒いので', rain: 'は雨の日向きではないので' }[r.reason];
    const from = r.chosen ? `「${r.chosen.name}」${why}、` : '';
    parts.push(`${from}今日は「${r.coord.name}」${r.outer ? `＋${r.outer.name}` : ''}にして`);
  }
  return parts.join('。');
}
