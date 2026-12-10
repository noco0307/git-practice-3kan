// 主要機能②:同じ地域のみんなの服装(いいね数順)
// Supabase の鍵があれば、ログインした人の投稿・いいねを Supabase に保存して、みんなで見られる。
// 鍵がないあいだは仮版(サンプル+自分の投稿をこのスマホの中にだけ保存)で動く。
import { load, save } from './storage.js';
import { online, call, currentUser } from './supa.js';

// ログインが必要なときに出すエラー(画面側で受け取って、ログイン画面に案内する)
export class NeedLogin extends Error {}
import { layersHTML, lookNames } from './parts.js';

const SAMPLE_POSTS = [
  { id: 'p1', area: '札幌', who: '大学2年', temp: 2, likes: 124, look: { top: 'knit', topColor: '#f4f1ea', bottom: 'pants', bottomColor: '#2b2b33', outer: 'coat', outerColor: '#d8c3a0', acc: ['muffler'] }, note: 'コートの下は薄手で、室内で暑くならないように' },
  { id: 'p2', area: '札幌', who: '大学3年', temp: 6, likes: 98, look: { top: 'knit', topColor: '#9aa0a8', bottom: 'skirt', bottomColor: '#2f4170', outer: 'coat', outerColor: '#2b2b33' }, note: 'タイツを厚めにすればスカートもいける' },
  { id: 'p3', area: '札幌', who: '大学1年', temp: 12, likes: 76, look: { top: 'blouse', topColor: '#f4f1ea', bottom: 'wide', bottomColor: '#d8c3a0', outer: 'jacket', outerColor: '#6f8f5a' }, note: '昼は脱いで手に持てる薄さに' },
  { id: 'p4', area: '札幌', who: '大学4年', temp: -1, likes: 61, look: { top: 'knit', topColor: '#c8463d', bottom: 'wide', bottomColor: '#2b2b33', outer: 'coat', outerColor: '#8a5a3c', acc: ['muffler'] }, note: 'ワイドパンツは足元が冷えにくい' },
  { id: 'p5', area: '札幌', who: '大学2年', temp: 18, likes: 55, look: { top: 'blouse', topColor: '#9cc8ec', bottom: 'skirt', bottomColor: '#f4f1ea', outer: 'cardigan', outerColor: '#e9a6b8' }, note: '朝晩だけカーディガン' },
  { id: 'p6', area: '札幌', who: '大学3年', temp: 24, likes: 40, look: { top: 'tee', topColor: '#f4f1ea', bottom: 'wide', bottomColor: '#2f4170' }, note: '日差しが強い日は帽子も' },
];

// 自分がいいねした投稿・自分の投稿(ブラウザに保存)
let liked = load('liked', {});
let mine = load('myposts', []);

// 入力された文字を、画面にそのまま安全に出すための変換(< や > を記号として表示する)
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 投稿する。post = { area, who, temp, look, note }
export async function addPost(post) {
  if (online()) {
    if (!currentUser()) throw new NeedLogin();
    const { area, temp, look, note } = post;
    await call('/rest/v1/posts', { method: 'POST', body: { area, temp, look, note }, prefer: 'return=minimal' });
    return;
  }
  mine = [{ ...post, id: 'my' + Date.now(), likes: 0, at: Date.now() }, ...mine];
  save('myposts', mine);
}

export async function deletePost(id) {
  if (online()) {
    await call(`/rest/v1/posts?id=eq.${Number(id)}`, { method: 'DELETE', prefer: 'return=minimal' });
    return;
  }
  mine = mine.filter((p) => p.id !== id);
  save('myposts', mine);
}

// area の投稿のうち、temp に近い(±range℃)気温の日のものを、いいね数の多い順に返す
export async function getPosts(area, temp, range = 6) {
  if (online()) {
    const q = new URLSearchParams({ select: '*', area: 'eq.' + area, order: 'likes.desc,created_at.desc', limit: '20' });
    q.append('temp', 'gte.' + (temp - range));
    q.append('temp', 'lte.' + (temp + range));
    return call('/rest/v1/posts_with_likes?' + q);
  }
  return [...mine.map((p) => ({ ...p, mine: true })), ...SAMPLE_POSTS]
    .filter((p) => p.area === area && Math.abs(p.temp - temp) <= range)
    .map((p) => ({ ...p, likes: p.likes + (liked[p.id] ? 1 : 0), liked: !!liked[p.id] }))
    .sort((a, b) => b.likes - a.likes);
}

export async function toggleLike(id) {
  if (online()) {
    if (!currentUser()) throw new NeedLogin();
    await call('/rest/v1/rpc/toggle_like', { method: 'POST', body: { p_post: Number(id) } });
    return;
  }
  liked = { ...liked, [id]: !liked[id] };
  save('liked', liked);
}

export function renderPosts(el, posts) {
  el.innerHTML = posts.length
    ? posts.map((p) => `<article class="post${p.mine ? ' mine' : ''}">${p.mine ? '<span class="mine-tag">あなたの投稿</span>' : ''}` +
        `${layersHTML(p.look, `${p.temp}℃の日の${esc(p.who)}さんの服装`)}` +
        `<p class="post-meta"><b>${p.temp}℃の日</b> ${esc(p.who)}</p>` +
        `<p class="post-items">${lookNames(p.look).join('・')}</p>` +
        `<p class="post-note">${esc(p.note)}</p>` +
        `<div class="post-btns"><button type="button" class="like" data-like="${p.id}" aria-pressed="${p.liked}" aria-label="いいね ${p.likes}件">` +
        `${p.liked ? '♥' : '♡'} ${p.likes}</button>` +
        (p.mine ? `<button type="button" class="post-del" data-delpost="${p.id}">削除</button>` : '') +
        `</div></article>`).join('')
    : '<p class="empty">近い気温の日の投稿はまだありません。</p>';
}
