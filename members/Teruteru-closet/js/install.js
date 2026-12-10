// 「ホーム画面に追加」の係。ウィジェットの代わりに、ホーム画面のアイコンから1タップで開けるようにする。
// Android(Chrome)は追加ボタンを出し、iPhone(Safari)は追加のしかたを案内する。すでに追加済みなら何も出さない。

const standalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export function setupInstall(el) {
  if (standalone()) return;
  let prompt = null;

  // Androidなど:ブラウザが「追加できます」と知らせてきたらボタンを出す
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    prompt = e;
    el.hidden = false;
    el.innerHTML = '<button type="button" class="install-btn">📲 ホーム画面に追加して、すぐ開けるようにする</button>';
  });
  el.addEventListener('click', async (e) => {
    if (!e.target.closest('.install-btn') || !prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    prompt = null;
    el.hidden = true;
  });

  // iPhone:追加ボタンは出せないので、やり方を案内する
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (ios) {
    el.hidden = false;
    el.innerHTML = '📲 下の共有ボタン <b>⬆︎</b> →「ホーム画面に追加」で、アプリのようにすぐ開けます';
  }
}
