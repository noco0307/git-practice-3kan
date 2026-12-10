// ログイン・新規登録・顧客情報(年代)の画面を作る係
import { online, currentUser, signIn, signUp, signOut, getProfile, updateProfile } from './supa.js';
import { AREA } from './config.js';

export const AGES = ['10代', '20代', '30代', '40代', '50代以上'];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ageOptions = (sel) => `<option value="">答えない</option>` +
  AGES.map((a) => `<option${a === sel ? ' selected' : ''}>${a}</option>`).join('');

let mode = 'login'; // 'login' か 'signup'
let profile = null; // { age_group, area }

export const getMyProfile = () => profile;

// el: 画面を出す場所, onChange(): ログイン状態や年代が変わったとき
export async function renderAccount(el, onChange, message = '') {
  if (!online()) {
    el.innerHTML = '<p class="note">ログイン機能は準備中です(js/config.js に Supabase の鍵を入れると使えます)。今は、このスマホの中だけで動いています。</p>';
    return;
  }
  const user = currentUser();
  const msg = message ? `<p class="acc-msg">${esc(message)}</p>` : '';

  if (user) {
    if (!profile) {
      try { profile = await getProfile(); } catch (e) { profile = null; }
    }
    el.innerHTML =
      `<div class="acc-in"><p><small>ログイン中</small><b>${esc(user.email)}</b></p>` +
      `<label>年代<select data-acc="age">${ageOptions(profile?.age_group ?? '')}</select></label>` +
      `<p class="note">投稿には名前ではなく年代(答えないときは「ゲスト」)が表示されます。地域:${AREA.name}</p>${msg}` +
      `<button type="button" class="acc-sub" data-acc="logout">ログアウト</button></div>`;
    el.onchange = async (e) => {
      if (e.target.dataset.acc !== 'age') return;
      try {
        await updateProfile({ age_group: e.target.value });
        profile = { ...profile, age_group: e.target.value };
        renderAccount(el, onChange, '年代を保存しました');
        onChange();
      } catch (err) {
        renderAccount(el, onChange, err.message);
      }
    };
    el.onclick = async (e) => {
      if (e.target.dataset.acc !== 'logout') return;
      await signOut();
      profile = null;
      renderAccount(el, onChange, 'ログアウトしました');
      onChange();
    };
    return;
  }

  const signup = mode === 'signup';
  el.innerHTML =
    `<div class="acc-tabs" role="group"><button type="button" data-mode="login" aria-pressed="${!signup}">ログイン</button>` +
    `<button type="button" data-mode="signup" aria-pressed="${signup}">新規登録</button></div>` +
    `<form class="acc-form">` +
    `<label>メールアドレス<input name="email" type="email" autocomplete="email" required></label>` +
    `<label>パスワード(6文字以上)<input name="password" type="password" minlength="6" autocomplete="${signup ? 'new-password' : 'current-password'}" required></label>` +
    (signup ? `<label>年代<select name="age">${ageOptions('')}</select></label>` : '') +
    msg +
    `<button type="submit">${signup ? '登録する' : 'ログインする'}</button></form>` +
    `<p class="note">ログインすると、投稿といいねができます。メールアドレスとパスワードは Supabase が安全に保管し、ほかの人には見えません。</p>`;

  el.onclick = (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) {
      mode = m.dataset.mode;
      renderAccount(el, onChange);
    }
  };
  el.onchange = null;
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      if (signup) {
        const r = await signUp(f.get('email'), f.get('password'), { age_group: f.get('age'), area: AREA.name });
        if (r.needConfirm) {
          mode = 'login';
          return renderAccount(el, onChange, '確認メールを送りました。メールのリンクを押してから、ログインしてください');
        }
      } else {
        await signIn(f.get('email'), f.get('password'));
      }
      profile = null;
      await renderAccount(el, onChange, signup ? '登録しました' : 'ログインしました');
      onChange();
    } catch (err) {
      btn.disabled = false;
      const p = el.querySelector('.acc-msg') || document.createElement('p');
      p.className = 'acc-msg';
      p.textContent = err.message;
      btn.before(p);
    }
  };
}
