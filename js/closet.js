// 自分のクローゼット(登録したコーデと羽織り)を管理する係。
// コーデ = トップス+ボトムスの組み合わせ。min〜max は「これ1枚でちょうどいい気温」。
// 羽織り = カーディガンやコートなど。min〜max は「これを羽織ってちょうどいい気温」。
import { load, save } from './storage.js';

const SAMPLE = {
  coords: [
    { id: 'c1', name: 'ニット＋パンツ', top: 'knit', bottom: 'pants', min: 8, max: 16, rainOk: true },
    { id: 'c2', name: 'ブラウス＋スカート', top: 'blouse', bottom: 'skirt', min: 16, max: 23, rainOk: false },
    { id: 'c3', name: 'ブラウス＋パンツ', top: 'blouse', bottom: 'pants', min: 15, max: 23, rainOk: true },
    { id: 'c4', name: 'Tシャツ＋ワイドパンツ', top: 'tee', bottom: 'wide', min: 22, max: 32, rainOk: true },
  ],
  outers: [
    { id: 'o1', name: 'カーディガン', part: 'cardigan', min: 13, max: 19 },
    { id: 'o2', name: '薄手ジャケット', part: 'jacket', min: 8, max: 15 },
    { id: 'o3', name: '厚手コート', part: 'coat', min: -15, max: 9 },
  ],
};

let closet = load('closet', null) || structuredClone(SAMPLE);

export const getCloset = () => closet;

export function saveCloset(next) {
  closet = next;
  save('closet', closet);
}

export function resetCloset() {
  saveCloset(structuredClone(SAMPLE));
}
