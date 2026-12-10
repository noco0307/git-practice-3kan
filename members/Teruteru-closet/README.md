# てるてるクローゼット(仮版)

天気アプリの気温の数字を、ひと目で「今日何を着るか」に変えるWebアプリです。
HTML・CSS・JavaScriptだけで作っています(ライブラリなし・ビルド不要・全体で約40KB)。

## 主要機能
1. **朝・昼・夜の気温に合ったイメージ画像** … `js/images.js`
2. **同じ地域のみんなの服装(いいね数順)** … `js/community.js` ※仮版はサンプルデータ
3. **アバター**(体の上に ボトムス → トップス → 羽織り の画像を重ねる) … `js/avatar.js`

そのほか:外出時間の入力、寒暖差の判定(羽織りは要らない/〇〇を持って行って/別のコーデにして)、
一番上の一言コメント、雨の日の優先、コーデと羽織りの登録。

## 届け方(チームの振り返り「予報を見ないのは面倒だから」への対応)
- **開いた瞬間に気温と一言コメント**(一番上)
- **前の日の夜に準備**:18時以降に開くと、明日の天気と服を最初に表示(今日・明日は切り替え可)
- **🔊 読み上げ**:一言コメントを声で読み上げる(スマホに入っている読み上げ機能を使用)
- **LINEで送る**:一言コメントをLINEの送信画面に入れて開く(自分や友だちに送れる)
- **ホーム画面に追加**:アイコンから1タップで開ける(ウィジェットの代わり)
- プッシュ通知・アラーム・LINEの自動送信は、今は作っていない(サーバーやスマホアプリが必要)

## ファイル構成
| ファイル | 役割 |
| --- | --- |
| `index.html` | 画面の骨組み |
| `style.css` | 見た目 |
| `js/main.js` | 全体のつなぎ役(各ファイルを呼んで画面に並べる) |
| `js/config.js` | 設定(地域=札幌、朝昼夜の時間帯) |
| `js/storage.js` | ブラウザへの保存(localStorage) |
| `js/weather.js` | Open-Meteo から天気を取得し、時間帯ごとにまとめる |
| `js/hero.js` | 一番上の最高・最低・寒暖差とグラフ |
| `js/outing.js` | 外にいる時間・今日のコーデの入力 |
| `js/judge.js` | 寒暖差の判定ルール(計算だけ。画面と無関係) |
| `js/comment.js` | 一言コメントの文を作る(通知・LINE・読み上げにも使い回せる) |
| `js/parts.js` | 服パーツ画像の一覧と、画像を重ねる仕組み |
| `js/images.js` | 主要機能① お手本コーデ(気温帯ごと) |
| `js/avatar.js` | 主要機能③ アバター |
| `js/community.js` | 主要機能② みんなの服装といいね |
| `js/post.js` | 「今日の服装を投稿する」の入力画面 |
| `js/supa.js` | Supabase とのやりとり(ログイン・データの読み書き) |
| `js/account.js` | ログイン・新規登録・年代の画面 |
| `supabase.sql` | Supabase に作る表と守りの設定(SQL Editor で実行) |
| `js/share.js` | 読み上げ・LINEで送る |
| `js/install.js` | ホーム画面に追加の案内 |
| `manifest.webmanifest`・`icon*` | ホーム画面に追加したときの名前とアイコン |
| `js/closet.js` | コーデと羽織りのデータと、登録したものをアバターのカードで並べる画面 |
| `js/editor.js` | 形と色を選ぶ編集画面(よく使う10色＋カラーピッカー) |
| (画像ファイルなし) | 体と服の絵は `js/parts.js` の中に図形として書いてあり、色を自由に変えられる |

## よくある変更
- **地域を変える** … `js/config.js` の `AREA`
- **服の形を増やす** … `js/parts.js` の `PARTS` に描き方を1つ足す(160×212 の同じ位置に重なるように)
- **よく使う色を変える** … `js/parts.js` の `PALETTE`
- **お手本コーデの気温の区切りを変える** … `js/images.js` の `BANDS`
- **みんなの服装を本物のデータにする** … `js/community.js` の `getPosts` と `toggleLike` の中身だけをサーバーとのやりとりに差し替える

## 手元で動かす方法
`js/` は「モジュール」という形式なので、ファイルをダブルクリックで開くと動きません。
VS Code の拡張機能「Live Server」で `index.html` を開くか、このフォルダで次のコマンドを使います。

```
python -m http.server 8123
```
その後、ブラウザで http://localhost:8123 を開きます。

## ログイン機能(Supabase)を使うには
1. Supabase の SQL Editor で `supabase.sql` を全部貼って Run する
2. Supabase の Settings → API にある「anon public」の鍵を、`js/config.js` の `anonKey` に貼る(service_role の鍵は貼らない)
3. 試すあいだは、Authentication → Sign In / Providers → Email の「Confirm email」をオフにすると、確認メールなしですぐログインできる
4. 顧客と投稿の集計は、SQL Editor で `select * from public.stats_by_area_age order by area, age_group;` を実行すると見られる

`anonKey` が空のあいだは、ログインなしの仮版(このスマホの中だけに保存)で動く。
