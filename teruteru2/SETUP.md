# てるてるクローゼット　セットアップガイド

気温差に合った服装を朝・昼・夜で提案し、同じ地域の人の服装をドット絵アバターで見られるアプリです。

---

## 1. ファイル構成

```
teruteru-closet/
├── index.html        … 画面（HTML）          ← 公開するファイル
├── style.css         … 見た目（CSS）          ← 公開するファイル
├── app.js            … 動き・Supabase接続（JS） ← 公開するファイル
├── sql/
│   ├── 01_tables.sql … テーブル作成SQL（Supabaseで実行するだけ。公開不要）
│   └── 02_rls.sql    … RLS有効化＋ポリシーSQL（Supabaseで実行するだけ。公開不要）
└── SETUP.md          … このガイド
```

- サイトとして公開するのは **index.html / style.css / app.js の3ファイルだけ** です。
- `sql/` フォルダと `SETUP.md` は手順用の資料で、Cloudflare Pagesにアップロードする必要はありません。
- 天気は **Open-Meteo**（無料・APIキー不要）から取得しています。追加の登録は不要です。

## 2. 各ファイルのコード

各ファイルのコード全文は、同じフォルダにある `index.html` / `style.css` / `app.js` を開いてください（省略なしの完成版です）。

### app.js 先頭の接続設定（差し替える場所）

```js
const SUPABASE_URL = 'https://roxymrcusugjfmzvprtr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_keYjaDA3PMGa8O7SWLjl_A_dTqgMbAN';
```

> ⚠ `SUPABASE_URL` は **Project URL**（`https://xxxx.supabase.co`）です。`/rest/v1/` は付けません（supabase-js が自動で付けます）。

### 主な機能

| 画面 | 機能 |
|---|---|
| ログイン・登録 | メール＋パスワードで登録／ログイン。登録時にニックネームと地域（47都道府県）を設定 |
| ホーム | きょうの最高・最低気温、気温差アドバイス、朝（6〜9時）・昼（12〜15時）・夜（18〜21時）のおすすめ服装をアバターで表示 |
| ホーム | 同じ地域の人の服装をアバターで一覧（きょう／7日間）、いいね（♡）、自分の投稿の削除 |
| 服装登録 | トップス・アウター・ボトムスの種類／素材／色、小物（ニット帽・マフラー・手袋）、肌・髪・靴の色、ひとこと。アバターがリアルタイムでプレビュー |
| 設定 | ニックネーム・地域の変更 |

アバターは 16×32 ドットのブロック調。素材ごとにドットの模様を変えています（ニット＝編み目、デニム＝斜めの綾織り、ダウン＝横のキルティング、リネン＝格子、ウール＝ざらっとした粒、レザー＝ツヤ、など）。

---

## 3. データベース構成

### 3-1. テーブル定義

#### profiles（ユーザーのプロフィール）

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | **主キー**／外部キー → auth.users.id（ユーザー削除時に連動削除） | Supabase Auth のユーザーID |
| nickname | text | NOT NULL、1〜20文字 | 表示名 |
| region | text | NOT NULL、47都道府県のいずれか | 住んでいる地域 |
| created_at | timestamptz | NOT NULL、既定値 now() | 作成日時 |
| updated_at | timestamptz | NOT NULL、既定値 now()（更新時自動更新） | 更新日時 |

#### outfits（服装の投稿）

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | bigint | **主キー**（自動採番） | 投稿ID |
| user_id | uuid | NOT NULL、外部キー → profiles.id | 投稿者 |
| region | text | NOT NULL（RLSで「投稿者の地域」と一致を強制） | 投稿した地域 |
| outfit_date | date | NOT NULL、既定値 日本時間のきょう | 着た日 |
| items | jsonb | NOT NULL | アバターの服装データ（種類・素材・色など） |
| comment | text | 140文字以内（NULL可） | ひとこと |
| temp_max | numeric(4,1) | NULL可 | 投稿時の最高気温 |
| temp_min | numeric(4,1) | NULL可 | 投稿時の最低気温 |
| created_at | timestamptz | NOT NULL、既定値 now() | 投稿日時 |

#### likes（いいね）

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| user_id | uuid | **複合主キー①**、NOT NULL、外部キー → profiles.id | いいねした人 |
| outfit_id | bigint | **複合主キー②**、NOT NULL、外部キー → outfits.id（投稿削除時に連動削除） | いいねされた投稿 |
| created_at | timestamptz | NOT NULL、既定値 now() | いいね日時 |

（user_id, outfit_id）が主キーなので、同じ投稿に2回いいねすることはできません。

### 3-2. ER図

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1対1"
    PROFILES ||--o{ OUTFITS : "投稿する"
    PROFILES ||--o{ LIKES : "いいねする"
    OUTFITS ||--o{ LIKES : "いいねされる"

    AUTH_USERS {
        uuid id PK
        text email
    }
    PROFILES {
        uuid id PK, FK
        text nickname
        text region
        timestamptz created_at
        timestamptz updated_at
    }
    OUTFITS {
        bigint id PK
        uuid user_id FK
        text region
        date outfit_date
        jsonb items
        text comment
        numeric temp_max
        numeric temp_min
        timestamptz created_at
    }
    LIKES {
        uuid user_id PK, FK
        bigint outfit_id PK, FK
        timestamptz created_at
    }
```

### 3-3. テーブル作成SQL（SQL Editor にそのまま貼り付け）

会員登録時に `profiles` を自動作成するトリガーも含みます。

```sql
-- =========================================================
-- てるてるクローゼット  ① テーブル作成SQL
-- Supabase の SQL Editor にそのまま貼り付けて「Run」
-- =========================================================

-- ---------- profiles：ユーザーのプロフィール（地域） ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 20),
  region      text not null check (region in (
                '北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県',
                '茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県',
                '新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県',
                '静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県',
                '奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県',
                '徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県',
                '熊本県','大分県','宮崎県','鹿児島県','沖縄県')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- outfits：服装の投稿 ----------
create table if not exists public.outfits (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  region       text not null,
  outfit_date  date not null default (now() at time zone 'Asia/Tokyo')::date,
  items        jsonb not null,
  comment      text check (comment is null or char_length(comment) <= 140),
  temp_max     numeric(4,1),
  temp_min     numeric(4,1),
  created_at   timestamptz not null default now()
);

create index if not exists outfits_region_date_idx on public.outfits (region, outfit_date desc, created_at desc);
create index if not exists outfits_user_idx on public.outfits (user_id);

-- ---------- likes：いいね ----------
create table if not exists public.likes (
  user_id     uuid   not null references public.profiles (id) on delete cascade,
  outfit_id   bigint not null references public.outfits (id)  on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, outfit_id)   -- 同じ投稿に2回いいねできない
);

create index if not exists likes_outfit_idx on public.likes (outfit_id);

-- ---------- updated_at を自動更新 ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- 会員登録時に profiles を自動作成 ----------
-- signUp の options.data（nickname / region）を使う
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_region text := coalesce(nullif(new.raw_user_meta_data ->> 'region', ''), '東京都');
begin
  insert into public.profiles (id, nickname, region)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'nickname', ''), 'ななし'), 20),
    case when v_region in (
      '北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県',
      '茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県',
      '新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県',
      '静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県',
      '奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県',
      '徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県',
      '熊本県','大分県','宮崎県','鹿児島県','沖縄県') then v_region else '東京都' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

### 3-4. RLS（Row Level Security）SQL

```sql
-- =========================================================
-- てるてるクローゼット  ② RLS（Row Level Security）SQL
-- ①のテーブル作成SQLを実行した「後」に、SQL Editor で実行
-- =========================================================

-- ---------- RLS を有効化 ----------
alter table public.profiles enable row level security;
alter table public.outfits  enable row level security;
alter table public.likes    enable row level security;

-- 再実行しても大丈夫なよう、既存ポリシーを削除
drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_insert_own"           on public.profiles;
drop policy if exists "profiles_update_own"           on public.profiles;
drop policy if exists "profiles_delete_own"           on public.profiles;
drop policy if exists "outfits_select_authenticated"  on public.outfits;
drop policy if exists "outfits_insert_own"            on public.outfits;
drop policy if exists "outfits_update_own"            on public.outfits;
drop policy if exists "outfits_delete_own"            on public.outfits;
drop policy if exists "likes_select_authenticated"    on public.likes;
drop policy if exists "likes_insert_own"              on public.likes;
drop policy if exists "likes_delete_own"              on public.likes;

-- =========================================================
-- profiles
-- =========================================================
-- 閲覧：ログイン済みユーザーなら誰でも（投稿者のニックネーム表示に必要）
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- 作成：自分のIDの行だけ
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

-- 更新：自分の行だけ（IDを他人に書き換えることも不可）
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 削除：自分の行だけ
create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using (id = (select auth.uid()));

-- =========================================================
-- outfits（服装の投稿）
-- =========================================================
-- 閲覧：ログイン済みユーザーなら誰でも
create policy "outfits_select_authenticated"
  on public.outfits for select
  to authenticated
  using (true);

-- 投稿：自分の user_id で、かつ「自分のプロフィールの地域」にだけ投稿できる
create policy "outfits_insert_own"
  on public.outfits for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and region = (select p.region from public.profiles p where p.id = (select auth.uid()))
  );

-- 更新：自分の投稿だけ
create policy "outfits_update_own"
  on public.outfits for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and region = (select p.region from public.profiles p where p.id = (select auth.uid()))
  );

-- 削除：自分の投稿だけ
create policy "outfits_delete_own"
  on public.outfits for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- =========================================================
-- likes（いいね）
-- =========================================================
-- 閲覧：ログイン済みユーザーなら誰でも（いいね数の表示に必要）
create policy "likes_select_authenticated"
  on public.likes for select
  to authenticated
  using (true);

-- いいね：自分の user_id でのみ。自分の投稿にはいいねできない
create policy "likes_insert_own"
  on public.likes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and not exists (
      select 1 from public.outfits o
      where o.id = outfit_id and o.user_id = (select auth.uid())
    )
  );

-- いいね取り消し：自分のいいねだけ
create policy "likes_delete_own"
  on public.likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ※ likes には update ポリシーを作らない＝誰も更新できない
-- ※ anon（未ログイン）向けのポリシーは作らない＝未ログインでは一切読み書き不可
```

### 3-5. ロールとアクセス制御のまとめ

このアプリのロールは **一般ユーザー（ログイン済み＝authenticated）** のみです。管理ユーザーは存在せず、「管理者だけができる操作」もありません。

| テーブル | 閲覧 | 作成 | 更新 | 削除 |
|---|---|---|---|---|
| profiles | ログイン済み全員 | 自分の行のみ | 自分の行のみ | 自分の行のみ |
| outfits | ログイン済み全員 | 自分＆自分の地域のみ | 自分の投稿のみ | 自分の投稿のみ |
| likes | ログイン済み全員 | 自分として・自分以外の投稿にのみ | 不可 | 自分のいいねのみ |
| （未ログイン） | 不可 | 不可 | 不可 | 不可 |

- 権限はすべて **Supabase の RLS で判定** しています。ブラウザの開発者ツールで app.js を書き換えても、他人のデータの編集・削除や、他人になりすました投稿・いいねはデータベース側で拒否されます。
- 「管理ユーザーかどうか」をフロントエンドで判定する箇所はありません。将来管理者機能を追加する場合も、`profiles` に `is_admin` 列を作るのではなく（自分で書き換えられてしまうため）、別テーブル＋RLSで判定してください。

---

## 4. デプロイ手順

### 4-1. Supabase の設定

#### 1) 新規プロジェクトを作成する
1. https://supabase.com を開き、「Start your project」からGitHubアカウントなどでサインアップ／ログインします。
2. ダッシュボードで「**New project**」をクリックします。
3. Organization を選び、以下を入力します。
   - **Project name**：`teruteru-closet` など
   - **Database Password**：強いパスワード（「Generate a password」でOK。メモしておく）
   - **Region**：`Northeast Asia (Tokyo)` を推奨
4. 「**Create new project**」をクリックし、1〜2分待ちます（準備中の表示が消えるまで）。

> すでにプロンプトに記載のプロジェクト（`roxymrcusugjfmzvprtr`）を使う場合、この手順は不要です。

#### 2) SQL Editor でテーブル作成SQLを実行する
1. 左メニューの「**SQL Editor**」を開きます。
2. 「**+ New query**」（または「New SQL snippet」）をクリックします。
3. 上の **3-3 テーブル作成SQL**（`sql/01_tables.sql` の中身）を全部コピーして貼り付けます。
4. 右下の「**Run**」（または Ctrl+Enter）をクリックします。
5. 下の結果欄に「**Success. No rows returned**」と出れば成功です。
   - 「destructive operation」の確認ダイアログが出たら「Run this query」を押してください（`drop trigger if exists` を含むため表示されることがあります）。

#### 3) Table Editor でテーブルを確認する
1. 左メニューの「**Table Editor**」を開きます。
2. schema が `public` になっていることを確認し、`profiles` / `outfits` / `likes` の3つが並んでいることを確認します。
3. それぞれクリックして、3-1 の表と同じカラムがあるか確認します。
   - 例：`likes` に `user_id` `outfit_id` `created_at` があり、`user_id` と `outfit_id` に鍵マーク（主キー）が付いている。
4. この時点では各テーブルに「**UNRESTRICTED**」や「RLS disabled」と表示されますが、次の手順で解消します。

#### 4) RLS有効化SQLとポリシーSQLを実行する
1. 再び「**SQL Editor**」→「**+ New query**」を開きます。
2. 上の **3-4 RLS SQL**（`sql/02_rls.sql` の中身）を全部貼り付けて「**Run**」します。
3. 「Success」と出たら、左メニュー「**Authentication**」→「**Policies**」（または Table Editor で各テーブルの「RLS policies」）を開きます。
4. `profiles` に4つ、`outfits` に4つ、`likes` に3つのポリシーがあり、各テーブルが「RLS enabled」になっていることを確認します。

#### 5) メール＋パスワード認証が有効か確認する
1. 左メニュー「**Authentication**」→「**Sign In / Providers**」（表記が「Providers」の場合もあります）を開きます。
2. 「**Email**」が **Enabled** になっていることを確認します（初期状態で有効です）。
3. 「**Confirm email**」について：
   - ON（初期値）：登録後に確認メールのリンクを開くまでログインできません。本番向け。
   - OFF：登録直後にログインされます。動作確認だけしたいときに便利です。
4. 「**Authentication**」→「**URL Configuration**」を開き、**Site URL** に公開後のURL（例：`https://teruteru-closet.pages.dev`）を設定して保存します。
   - 確認メールのリンクはこのURLに戻ってきます。デプロイ後に設定すればOKです。
   - ローカルで試す場合は「Redirect URLs」に `http://localhost:8000` なども追加しておきます。

> ⚠ Supabase標準のメール送信は「1時間あたり数通」程度の上限があります。テスト中に「rate limit」エラーが出たら、しばらく待つか Confirm email を OFF にしてください。

#### 6) Project URL と Publishable key を app.js に設定する
1. 左下の歯車「**Project Settings**」を開きます。
2. 「**Data API**」（または「API」）で **Project URL**（`https://xxxx.supabase.co`）をコピーします。
3. 「**API Keys**」を開き、**Publishable key**（`sb_publishable_...`。旧画面では「anon public」キー）をコピーします。
   - ⚠ `secret` / `service_role` キーは **絶対にapp.jsに書かないでください**（RLSを無視できる管理者キーです）。
4. `app.js` の先頭を開き、2つの定数を書き換えて保存します。

```js
const SUPABASE_URL = 'https://xxxx.supabase.co';          // ← Project URL
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_xxxx';   // ← Publishable key
```

（今回のプロジェクト用の値は設定済みです。）

---

### 4-2. Cloudflare Pages へのデプロイ

どちらの方法を選んでも、**公開されるサイトの内容はまったく同じ**です。手軽さ重視なら①、更新が多いなら②がおすすめです。

#### ① Git を使わず zip を直接アップロードする方法

**zip の作り方（重要）**

`index.html` / `style.css` / `app.js` の **3ファイル自体を選択して** zip にします。フォルダごと zip にしないでください。

- **Windows**：エクスプローラーで3ファイルを Ctrl を押しながらクリックして選択 → 右クリック →「圧縮先」→「ZIP ファイル」（Windows 10は「送る」→「圧縮（zip形式）フォルダー」）。
- **Mac**：Finderで3ファイルを ⌘ を押しながら選択 → 右クリック →「3項目を圧縮」。

zip を開いたときに、いきなり `index.html` が見える状態（zipのルート直下に index.html）が正解です。

```
✅ 正しい                         ❌ 間違い
site.zip                          site.zip
├── index.html                    └── teruteru-closet/
├── style.css                         ├── index.html
└── app.js                            ├── style.css
                                      └── app.js
```

間違った形だと、公開URLを開いたときに 404（ページが見つからない）になります。

**公開手順**

1. https://dash.cloudflare.com にログイン（アカウントがなければ無料で作成）します。
2. 左メニュー「**Workers & Pages**」（または「Compute (Workers)」→「Workers & Pages」）を開きます。
3. 「**Create**」（Create application）をクリックし、「**Pages**」タブを選びます。
4. 「**Upload assets**」（Use direct upload）の「**Get started**」をクリックします。
5. **Project name** に `teruteru-closet` などを入力し「**Create project**」をクリックします（これがURL `https://teruteru-closet.pages.dev` になります）。
6. 「**Upload your project assets**」の欄に作った zip をドラッグ＆ドロップ（または「select from computer」→「Upload zip」で選択）します。
7. アップロードされたファイル一覧に `index.html` `style.css` `app.js` が並んでいることを確認し、「**Deploy site**」をクリックします。
8. 「Success!」と表示されたら、表示されたURL（`https://<project>.pages.dev`）を開いて確認します。
9. Supabase の「Authentication」→「URL Configuration」の **Site URL** にこのURLを設定します（4-1 の5)）。

**ファイルを更新したとき**

zip アップロード方式は自動更新されません。ファイルを直したら **もう一度 3ファイルを zip にし直し**、Cloudflare の該当プロジェクト →「**Deployments**」→「**Create deployment**」（または「Upload new version」）から同じ手順でアップロードしてください。

#### ② GitHub リポジトリと連携してデプロイする方法

**GitHub にファイルを置く**

1. https://github.com にログインし、右上「＋」→「**New repository**」を開きます。
2. **Repository name** に `teruteru-closet`、Public/Private はどちらでもOK、「**Create repository**」をクリックします。
3. ファイルを push します。どちらかの方法で：
   - **ブラウザだけで**：作成したリポジトリの画面で「**uploading an existing file**」をクリック → `index.html` `style.css` `app.js`（必要なら `sql` フォルダや `SETUP.md` も）をドラッグ＆ドロップ →「**Commit changes**」。
   - **Git コマンドで**（ファイルのあるフォルダで実行）：

```powershell
git init
```
```powershell
git add index.html style.css app.js sql SETUP.md
```
```powershell
git commit -m "first commit"
```
```powershell
git branch -M main
```
```powershell
git remote add origin https://github.com/<あなたのユーザー名>/teruteru-closet.git
```
```powershell
git push -u origin main
```

   リポジトリのトップ（ルート）に `index.html` があることを確認してください。

**Cloudflare Pages と連携する**

1. Cloudflare ダッシュボード →「**Workers & Pages**」→「**Create**」→「**Pages**」タブを開きます。
2. 「**Connect to Git**」（Import an existing Git repository）の「**Get started**」をクリックします。
3. 「**GitHub**」を選び、「Connect GitHub」で Cloudflare に GitHub へのアクセスを許可します（対象リポジトリを選んで許可する画面が出ます）。
4. 一覧から `teruteru-closet` リポジトリを選び「**Begin setup**」をクリックします。
5. ビルド設定を次のように入力します。

| 項目 | 設定値 |
|---|---|
| Project name | `teruteru-closet`（URLになる） |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | **空欄のまま**（何も入力しない） |
| Build output directory | **空欄**（または `/`）＝リポジトリのルート |
| Root directory | 空欄（初期値のまま） |

6. 「**Save and Deploy**」をクリックします。1分ほどで完了し、`https://<project>.pages.dev` が発行されます。
7. Supabase の **Site URL** にこのURLを設定します（4-1 の5)）。

**以降の更新**

GitHub の `main` ブランチに push（またはブラウザでファイルを編集して Commit）するたびに、Cloudflare Pages が **自動で再デプロイ** します。進行状況は Cloudflare の「Deployments」タブで確認できます。

---

## 5. 動作確認とよくあるエラー対処

### 5-1. 動作確認チェックリスト

**ログイン・登録画面**
- [ ] 公開URLを開くと「ログイン／新規登録」のタブが表示される
- [ ] 「新規登録」でニックネーム・地域・メール・パスワードを入れて登録できる
- [ ] Confirm email ON の場合「確認メールを送信しました」と表示され、メールのリンクを開くとサイトに戻る
- [ ] Supabase の「Authentication」→「Users」に登録したユーザーが表示される
- [ ] Table Editor の `profiles` に、そのユーザーの行（ニックネーム・地域）ができている
- [ ] 間違ったパスワードでは「メールアドレスまたはパスワードが違います」と出る

**ホーム画面**
- [ ] 「○○県 のきょう」と最高・最低・気温差が表示される
- [ ] 朝・昼・夜の3つのアバターとおすすめ文が表示される
- [ ] 「⚙ 設定」で地域を変えると、気温と「みんなの服装」が切り替わる
- [ ] スマホ幅（DevToolsのデバイス表示など）でも崩れずに操作できる

**服装登録**
- [ ] 「＋ 服装を登録」でエディタが開き、種類・素材・色を変えるとアバターが即座に変わる
- [ ] 「おすすめを反映」で昼の気温向けの服装に切り替わる
- [ ] 「登録する」で一覧に自分の投稿（「（自分）」付き）が表示される
- [ ] Table Editor の `outfits` に行が増えている

**いいね・削除（2アカウントで確認）**
- [ ] 別のブラウザ（またはシークレットウィンドウ）で同じ地域の別ユーザーを作る
- [ ] 相手の投稿の ♡ を押すと ♥ と数字が増え、もう一度押すと取り消せる
- [ ] 自分の投稿の ♡ は押せない
- [ ] 自分の投稿だけに「削除」が表示され、削除できる

**RLS の確認（任意）**
- [ ] SQL Editor で次を実行し、全テーブルの `rowsecurity` が `true` であること

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
```

### 5-2. よくあるエラーと対処

| 症状・エラー | 原因 | 対処 |
|---|---|---|
| 「メールアドレスまたはパスワードが違います」（Invalid login credentials） | 入力ミス、または未登録 | 入力を確認。登録済みか「Authentication」→「Users」で確認 |
| 「メールアドレスの確認が完了していません」（Email not confirmed） | Confirm email ON で確認リンク未クリック | 届いたメールのリンクを開く。迷惑メールフォルダも確認。テスト中なら Confirm email を OFF |
| 確認メールのリンクを開くと localhost に飛ぶ／開けない | Site URL が未設定・初期値のまま | 「Authentication」→「URL Configuration」の Site URL を公開URLにする |
| 「短時間に操作が集中しました」（rate limit exceeded） | 標準メール送信の上限 | 1時間ほど待つ、または Confirm email を OFF。本番は独自SMTPを設定 |
| 登録はできたが「プロフィールの読み込みに失敗」 | 01_tables.sql（トリガー）を実行していない | 3-3 のSQLを実行。既存ユーザーはログインし直すと自動作成される |
| 一覧が空・投稿できない「権限がありません（RLSにより拒否）」（new row violates row-level security policy） | ポリシー未作成、または他地域への投稿 | 3-4 のSQLを実行。設定で地域を変えた直後なら再読み込み |
| データが0件で返る（エラーなし） | RLS有効だがSELECTポリシーがない | 3-4 のSQLを再実行し、Policies画面で select ポリシーがあるか確認 |
| relation "public.outfits" does not exist | テーブル未作成、または別プロジェクトに接続 | 3-3 を実行。app.js の URL/キーが同じプロジェクトのものか確認 |
| Invalid API key／401 Unauthorized | app.js のキーの貼り間違い、secret キーを使った | Project Settings → API Keys の **Publishable key** を貼り直す |
| 404 Not Found（公開URLが表示されない） | zip にフォルダごと入れた／Git連携の出力ディレクトリ誤り | zip のルート直下に index.html を置く。Git連携は Build output directory を空欄（ルート）に |
| 画面は出るがデザインが崩れる・ボタンが動かない | style.css / app.js がアップロードされていない、ファイル名の大文字小文字違い | 3ファイルが同じ階層にあり、名前が完全一致しているか確認 |
| CORSエラー（blocked by CORS policy） | ①URLに `/rest/v1/` を付けた ②URLのタイプミス ③ HTMLファイルをダブルクリックで開いた（file://） | ① SUPABASE_URL は `https://xxxx.supabase.co` のみ ② コピーし直す ③ Cloudflare Pagesの公開URL、またはローカルサーバー（例：`npx serve` や `python -m http.server`）で開く |
| 「天気を取得できませんでした」 | Open-Meteo への通信失敗・一時障害 | 時間をおいて再読み込み。社内ネットワーク等で外部APIがブロックされていないか確認 |
| supabase is not defined | CDN のスクリプトが読み込めていない | index.html の supabase-js の `<script>` が app.js より前にあるか、ネット接続を確認 |
| 修正したのにサイトが変わらない | ブラウザキャッシュ／再デプロイしていない | zip方式は再アップロード、Git方式は push。Ctrl+Shift+R で強制再読み込み |

> 困ったときは、ブラウザの開発者ツール（F12）→「Console」タブと「Network」タブの赤いエラーを見ると原因がわかりやすいです。
