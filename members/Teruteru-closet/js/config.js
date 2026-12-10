// アプリ全体の設定。地域を変えたいときはここだけ直せばよい。
export const AREA = {
  name: '札幌',
  latitude: 43.0642,
  longitude: 141.3469,
};

// 朝・昼・夜を何時から何時までとみなすか(終わりの時刻は含まない)
export const SLOTS = [
  { key: 'morning', label: '朝', from: 7, to: 10 },
  { key: 'noon', label: '昼', from: 12, to: 16 },
  { key: 'night', label: '夜', from: 18, to: 22 },
];
