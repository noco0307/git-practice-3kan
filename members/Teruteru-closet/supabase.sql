-- てるてるクローゼット:ログイン・顧客情報・投稿・いいね 用の表(Supabase の SQL Editor に全部貼って Run)
-- 説明はすべて -- の行に書いてある。空白はふつうの半角スペースだけを使っている。
-- 何度実行してもよいように、最初に前の版の表を消してから作り直す(前の版の投稿・いいねは消える)。

drop view if exists public.posts_with_likes;
drop function if exists public.toggle_like(bigint, uuid);
drop function if exists public.delete_post(bigint, uuid);
drop function if exists public.toggle_like(bigint);
drop table if exists public.likes;
drop table if exists public.posts;
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.profiles;

-- ===== 顧客情報(ログインした人1人につき1行) =====
-- メールアドレスとパスワードは Supabase が auth.users に安全に保存するので、ここには入れない
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  age_group text not null default '' check (age_group in ('', '10代', '20代', '30代', '40代', '50代以上')),
  area text not null default '札幌' check (char_length(area) <= 20),
  created_at timestamptz not null default now()
);

-- 新規登録したら、そのとき選んだ年代で顧客情報の行を自動で作る
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, age_group, area)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'age_group', ''), ''),
    coalesce(nullif(new.raw_user_meta_data->>'area', ''), '札幌')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== 投稿 =====
create table public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  area text not null check (char_length(area) <= 20),
  temp smallint not null check (temp between -30 and 45),
  look jsonb not null,
  note text not null default '' check (char_length(note) <= 60),
  created_at timestamptz not null default now()
);
create index posts_area_temp_idx on public.posts (area, temp);

-- ===== いいね(1人1投稿につき1回まで) =====
create table public.likes (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ===== 守りの設定(RLS):最初は何もできないようにして、許すことだけ足す =====
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;

-- 顧客情報:自分の行だけ読めて、年代と地域だけ直せる
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (age_group, area) on public.profiles to authenticated;

-- 投稿:ログインした人が、自分の名前で投稿・削除できる(一覧は下のビューから読む)
create policy "add own posts" on public.posts for insert to authenticated with check (user_id = auth.uid());
create policy "delete own posts" on public.posts for delete to authenticated using (user_id = auth.uid());
-- 削除するときに投稿の番号で探せるように、自分の投稿の番号だけは読める
create policy "read own posts" on public.posts for select to authenticated using (user_id = auth.uid());
revoke all on public.posts from anon, authenticated;
grant select (id, user_id) on public.posts to authenticated;
grant insert (area, temp, look, note) on public.posts to authenticated;
grant delete on public.posts to authenticated;

-- いいね:直接はさわらせず、下の toggle_like だけで押す/取り消す
revoke all on public.likes from anon, authenticated;

-- ===== アプリが読む投稿一覧 =====
-- だれの投稿かは見せず、年代・いいね数・自分の投稿か・自分がいいねしたか だけを出す
create view public.posts_with_likes as
  select p.id, p.area, p.temp, p.look, p.note, p.created_at,
    coalesce(nullif(pr.age_group, ''), 'ゲスト') as who,
    count(l.user_id)::int as likes,
    coalesce(bool_or(l.user_id = auth.uid()), false) as liked,
    (p.user_id = auth.uid()) as mine
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  left join public.likes l on l.post_id = p.id
  group by p.id, pr.age_group;
grant select on public.posts_with_likes to anon, authenticated;

-- いいねを押す/取り消す(押したら true、取り消したら false が返る)
create function public.toggle_like(p_post bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;
  delete from likes where post_id = p_post and user_id = auth.uid();
  if found then
    return false;
  end if;
  insert into likes (post_id, user_id) values (p_post, auth.uid());
  return true;
end $$;
revoke all on function public.toggle_like(bigint) from public;
grant execute on function public.toggle_like(bigint) to authenticated;

-- ===== 管理する人用:顧客と投稿の集計(アプリからは読めない。SQL Editor で実行して見る) =====
create view public.stats_by_area_age with (security_invoker = true) as
  select pr.area, coalesce(nullif(pr.age_group, ''), '未回答') as age_group,
    count(distinct pr.id) as customers,
    count(distinct p.id) as posts,
    count(l.post_id) as likes_received
  from public.profiles pr
  left join public.posts p on p.user_id = pr.id
  left join public.likes l on l.post_id = p.id
  group by pr.area, pr.age_group;
revoke all on public.stats_by_area_age from anon, authenticated;
-- 見るとき: select * from public.stats_by_area_age order by area, age_group;
