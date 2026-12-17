CREATE TABLE posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,  -- 投稿の番号(自動で振られる)
  name       TEXT NOT NULL,                      -- 投稿した人
  outerwear  TEXT,                               -- 羽織り
  temp       INTEGER,                            -- そのときの気温
  likes      INTEGER DEFAULT 0,                  -- いいね数(最初は0)
  created_at TEXT DEFAULT CURRENT_TIMESTAMP      -- 投稿した日時
);