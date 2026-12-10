// Supabase とやりとりする係(ログイン・データの読み書き)。
// 重い部品(ライブラリ)は使わず、ブラウザに入っている fetch だけで書いているので、アプリは重くならない。
import { SUPABASE } from './config.js';
import { load, save } from './storage.js';

// 鍵が入っていれば Supabase を使う(入っていなければ仮版で動く)
export const online = () => !!(SUPABASE.url && SUPABASE.anonKey);

let session = load('session', null); // ログイン中の情報 { access_token, refresh_token, expires_at, user:{id,email} }
const listeners = [];

export const currentUser = () => session?.user ?? null;
export const onAuthChange = (fn) => listeners.push(fn);

function setSession(s) {
  session = s && s.access_token
    ? {
        access_token: s.access_token,
        refresh_token: s.refresh_token,
        expires_at: s.expires_at ?? Math.floor(Date.now() / 1000) + (s.expires_in ?? 3600),
        user: { id: s.user.id, email: s.user.email },
      }
    : null;
  save('session', session);
  listeners.forEach((fn) => fn(currentUser()));
}

// Supabase の英語のエラーを、日本語にする
function jaError(msg = '') {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'メールアドレスかパスワードが違います';
  if (m.includes('already registered') || m.includes('already been registered')) return 'このメールアドレスはすでに登録されています。ログインしてください';
  if (m.includes('password should be at least')) return 'パスワードは6文字以上にしてください';
  if (m.includes('email not confirmed')) return '確認メールのリンクを押してから、ログインしてください';
  if (m.includes('invalid') && m.includes('email')) return 'メールアドレスの形が正しくありません';
  if (m.includes('rate limit')) return '短い時間に何度も送ったため、少し待ってからもう一度ためしてください';
  if (m.includes('login required') || m.includes('jwt')) return 'ログインが必要です。もう一度ログインしてください';
  if (m.includes('failed to fetch')) return '通信できませんでした。電波を確認してください';
  return 'うまくいきませんでした(' + msg + ')';
}

// 期限が近ければ、ログインを自動で延長する
async function freshToken() {
  if (!session) return null;
  if (session.expires_at * 1000 - Date.now() > 60_000) return session.access_token;
  try {
    setSession(await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token }, token: null }));
  } catch {
    setSession(null); // 延長できなければログアウトした状態にする
  }
  return session?.access_token ?? null;
}

async function raw(path, { method = 'GET', body, token, prefer } = {}) {
  const headers = { apikey: SUPABASE.anonKey, Authorization: 'Bearer ' + (token || SUPABASE.anonKey) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;
  let res;
  try {
    res = await fetch(SUPABASE.url + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw new Error(jaError(e.message));
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(jaError(data?.msg || data?.message || data?.error_description || data?.error || String(res.status)));
  return data;
}

// データの読み書き(ログイン中なら、その人として)
export async function call(path, opts = {}) {
  return raw(path, { ...opts, token: await freshToken() });
}

// ───── ログイン ─────
// 新規登録。確認メールが必要な設定のときは { needConfirm: true } を返す
export async function signUp(email, password, info) {
  const data = await raw('/auth/v1/signup', { method: 'POST', body: { email, password, data: info } });
  if (data?.access_token) {
    setSession(data);
    return { needConfirm: false };
  }
  return { needConfirm: true };
}

export async function signIn(email, password) {
  setSession(await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
}

export async function signOut() {
  const token = session?.access_token;
  setSession(null);
  if (token) raw('/auth/v1/logout', { method: 'POST', token }).catch(() => {});
}

// ───── 顧客情報(年代・地域) ─────
export async function getProfile() {
  const u = currentUser();
  if (!u) return null;
  const rows = await call(`/rest/v1/profiles?select=age_group,area&id=eq.${u.id}`);
  return rows?.[0] ?? null;
}

export async function updateProfile(fields) {
  const u = currentUser();
  if (!u) return;
  await call(`/rest/v1/profiles?id=eq.${u.id}`, { method: 'PATCH', body: fields, prefer: 'return=minimal' });
}
