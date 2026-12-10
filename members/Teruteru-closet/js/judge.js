// 寒暖差の判定ルール。AIは使わず、単純なルールで決める。
// 画面のことは何も知らない「計算だけ」のファイルなので、ほかのアプリにもそのまま持っていける。
//
// 外にいる間の 最低気温(lo)・最高気温(hi) と、コーデの「ちょうどいい気温」を比べる:
//   ・最高気温がコーデの上限より高い          → 暑すぎる → 別のコーデにして
//   ・最低気温もコーデの範囲に入っている      → 羽織りは要らない
//   ・最低気温だけ下回り、合う羽織りがある    → 〇〇を持って行って
//   ・合う羽織りがない                        → 別のコーデにして
//   ・雨の日は「雨の日OK」のコーデを優先する
//   ・コーデに「合わせたい羽織り」があり、その羽織りで足りるなら、それを優先する

// 最低気温 lo に合う羽織りのうち、いちばん薄いもの(下限がいちばん高いもの)
function outerFor(lo, outers) {
  return outers
    .filter((o) => o.min <= lo && lo <= o.max)
    .sort((a, b) => b.min - a.min)[0] || null;
}

// コーデ c で今日を過ごせるか。過ごせるなら { coord, outer }、無理なら理由を返す
function tryCoord(c, w, outers) {
  if (w.hi > c.max) return { ok: false, reason: 'hot' };
  if (w.lo >= c.min) return { ok: true, coord: c, outer: null };
  // 「合わせたい羽織り」が決めてあり、その羽織りで今日の最低気温に合うなら、それを優先する
  const pair = outers.find((o) => o.id === c.outerId);
  const outer = pair && pair.min <= w.lo && w.lo <= pair.max ? pair : outerFor(w.lo, outers);
  return outer ? { ok: true, coord: c, outer } : { ok: false, reason: 'cold' };
}

// 登録したコーデの中から、今日いちばん合うものを選ぶ
function best(w, coords, outers) {
  const fits = coords.map((c) => tryCoord(c, w, outers)).filter((r) => r.ok);
  const mid = (w.lo + w.hi) / 2;
  const score = (r) =>
    (w.wet && !r.coord.rainOk ? 100 : 0) + // 雨の日に雨NGは後回し
    (r.outer ? 10 : 0) + // 羽織りなしで済むほうがよい
    Math.abs((r.coord.min + r.coord.max) / 2 - mid) / 10; // 気温の真ん中に近いほどよい
  return fits.sort((a, b) => score(a) - score(b))[0] || null;
}

// w: 外にいる間のまとめ { lo, hi, wet }
// closet: { coords, outers }
// chosenId: 自分で選んだ今日のコーデ(おまかせなら null)
// 返り値: { type: 'none' | 'carry' | 'change', coord, outer, reason, chosen }
export function judge(w, closet, chosenId = null) {
  const { coords, outers } = closet;
  const chosen = coords.find((c) => c.id === chosenId) || null;
  const pick = best(w, coords, outers);

  if (chosen) {
    const r = tryCoord(chosen, w, outers);
    const rainNg = w.wet && !chosen.rainOk && pick && pick.coord.rainOk;
    if (r.ok && !rainNg) return { type: r.outer ? 'carry' : 'none', coord: chosen, outer: r.outer, reason: null, chosen };
    return { type: 'change', coord: pick?.coord || null, outer: pick?.outer || null, reason: r.ok ? 'rain' : r.reason, chosen };
  }
  if (pick) return { type: pick.outer ? 'carry' : 'none', coord: pick.coord, outer: pick.outer, reason: null, chosen: null };
  return { type: 'change', coord: null, outer: null, reason: w.hi > Math.max(...coords.map((c) => c.max)) ? 'hot' : 'cold', chosen: null };
}
