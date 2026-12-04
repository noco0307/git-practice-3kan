// ブラウザの中にデータを保存する係(localStorage という仕組みを使う)。
// あとでサーバー保存に変えるときは、このファイルだけ差し替えればよい。
const PREFIX = 'kionfuku:';

export function load(key, fallback) {
  try {
    const text = localStorage.getItem(PREFIX + key);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 保存できない環境(プライベートモードなど)では何もしない
  }
}
