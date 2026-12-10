// 届け方の係:一言コメントを「読み上げる」「LINEで送る」。
// どちらもスマホのブラウザに最初から入っている機能を使うので、アプリは重くならない。
// あとで本物のLINE連携(毎朝自動で送るなど)を作るときも、送る文はここで作ったものを使い回せる。

// 読み上げ・送信に使う文(例:明日の札幌は、最高3℃、最低-2℃。朝晩は冷えるけど…)
export function spokenText({ dayLabel, area, hi, lo, comment }) {
  return `${dayLabel}の${area}は、最高${hi}℃、最低${lo}℃。${comment}`;
}

// 声で読み上げる(Googleホームのように音で知らせる)。読み上げ中にもう一度押すと止める
export function speak(text) {
  const s = window.speechSynthesis;
  if (!s) return false;
  if (s.speaking) {
    s.cancel();
    return true;
  }
  const u = new SpeechSynthesisUtterance(text.replace(/℃/g, '度').replace(/-(\d)/g, 'マイナス$1'));
  u.lang = 'ja-JP';
  u.rate = 1.05;
  s.speak(u);
  return true;
}

export const canSpeak = () => 'speechSynthesis' in window;

// LINEで送る(自分あてや友だちに)。LINEの「送る」画面が開き、文が入った状態になる
export function sendLine(text) {
  const body = `【てるてるクローゼット】\n${text}\n${location.href.split('#')[0]}`;
  window.open('https://line.me/R/share?text=' + encodeURIComponent(body), '_blank', 'noopener');
}
