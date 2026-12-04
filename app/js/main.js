// 全体のつなぎ役。各機能のファイルを呼び出して画面に並べる。
import { AREA } from './config.js';

const $ = (id) => document.getElementById(id);

function start() {
  $('place').textContent = AREA.name;
  const d = new Date();
  $('today').textContent = `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})`;
}

start();
