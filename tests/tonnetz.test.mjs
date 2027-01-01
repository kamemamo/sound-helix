import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* tonnetz.html の計算部分だけを取り出して試す */
const html = readFileSync(new URL('../tonnetz.html', import.meta.url), 'utf8');
const code = html.slice(html.indexOf('const NN='), html.indexOf('/* ---- 画面 ---- */'));
const M = new Function(code + ';return{KEY,rel,EX,example,homeKey,palette,phrase,backing,score,midi,RHY,ACC,pcsOf,triAt,ahead,role,NN,KINDS,pc12,pcAt,keyOf,near,flat,far,mid,lookup,faces,edges,placeAt,settle,turned,moves,spell,title,stack,lead,voices}')();
const { KINDS, pc12, pcAt, keyOf } = M;
const J = s => KINDS.findIndex(k => k.s === s);
const pcs = P => P.map(p => pcAt(...p));

test('どの種類も、網の上の場所と音程が同じ順で一致する', () => {
  for (const k of KINDS) assert.deepEqual(pcs(k.p), k.i.map(pc12), k.s);
});

test('形はひと続きで、三角形の数と辺の数は取りうる最大', () => {
  for (const k of KINDS) {
    const C = k.i.map((i, n) => { if (!n) return [[0, 0]]; const o = []; for (let q = -4; q <= 4; q++) for (let r = -3; r <= 3; r++) if (pcAt(q, r) === pc12(i)) o.push([q, r]); return o; });
    let best = [-1, -1];
    const go = (n, P) => {
      if (n < C.length) { for (const c of C[n]) go(n + 1, [...P, c]); return; }
      const s = [M.faces(P).length, M.edges(P).length];
      if (s[0] > best[0] || (s[0] === best[0] && s[1] > best[1])) best = s;
    };
    go(0, []);
    assert.deepEqual([M.faces(k.p).length, M.edges(k.p).length], best, k.s);
    const seen = new Set([0]), st = [0];
    while (st.length) { const a = st.pop(); k.p.forEach((b, i) => { if (!seen.has(i) && M.near(k.p[a], b)) { seen.add(i); st.push(i); } }); }
    assert.equal(seen.size, k.p.length, k.s);
  }
});

test('説明に書いた、中に入っている三和音', () => {
  const inside = s => M.faces(KINDS[J(s)].p).map(f => M.NN[pcAt(...f.at)] + (f.up ? '' : 'm')).sort();
  assert.deepEqual(inside('7'), ['C']);
  assert.deepEqual(inside('maj7'), ['C', 'Em']);
  assert.deepEqual(inside('m7'), ['Cm', 'E♭']);
  assert.deepEqual(inside('m7b5'), ['E♭m']);
  assert.deepEqual(inside('6'), ['Am', 'C']);
  assert.deepEqual(inside('9'), ['C', 'Gm']);
  assert.deepEqual(inside('maj9'), ['C', 'Em', 'G']);
  assert.deepEqual(inside('m9'), ['Cm', 'E♭', 'Gm']);
  for (const s of ['dim', 'aug', 'sus4', 'sus2', 'dim7', '7sus4']) assert.equal(inside(s).length, 0, s);
});

test('まっすぐと説明した形は、1つの向きに並ぶ', () => {
  for (const s of ['dim', 'aug', 'sus4', 'sus2', 'dim7', '7sus4']) {
    const P = KINDS[J(s)].p.map(M.flat).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 2; i < P.length; i++) assert.ok(Math.abs((P[i][0] - P[0][0]) * (P[1][1] - P[0][1]) - (P[i][1] - P[0][1]) * (P[1][0] - P[0][0])) < 1e-9, s);
  }
  assert.equal(pcAt(0, 3), 0);
  assert.equal(pcAt(4, -4), 0);
});

test('180°回すと種類が対になり、2回で元に戻る', () => {
  const pair = { maj: 'min', min: 'maj', 7: 'm7b5', m7b5: '7', maj9: 'm9', m9: 'maj9', maj7: 'maj7', 9: '9', dim: 'dim', aug: 'aug', dim7: 'dim7', 69: '69' };
  KINDS.forEach((k, j) => {
    for (let r = 0; r < 12; r++) {
      const P = M.settle(j, r, [[0, 0]]), t = M.turned(P, r);
      if (['mM7', 'add9'].includes(k.s)) { assert.equal(t, null, k.s); continue; }
      assert.ok(t, k.s);
      assert.equal(keyOf(pcs(t.N)), keyOf(KINDS[t.j].i.map(i => i + t.r)));
      if (pair[k.s]) assert.equal(KINDS[t.j].s, pair[k.s]);
      assert.equal(keyOf(pcs(M.turned(t.N, t.r).N)), keyOf(pcs(P)), `${k.s} ${r}`);
    }
  });
});

test('1音だけ動かす候補は、どれも1音だけ違い、半音か全音の動き', () => {
  KINDS.forEach((k, j) => {
    for (let r = 0; r < 12; r++) {
      const A = k.i.map(i => pc12(i + r)), L = M.moves(A, r);
      assert.ok(L.length >= 2, k.s);
      for (const x of L) {
        const B = KINDS[x.j].i.map(i => pc12(i + x.r));
        assert.equal(B.length, A.length);
        assert.equal(A.filter(p => !B.includes(p)).length, 1);
        assert.ok(B.includes(pc12(A[x.i] + x.step)) && [1, 2].includes(Math.abs(x.step)));
      }
    }
  });
  const n = M.moves([0, 4, 7], 0).map(x => M.title(x.j, x.r));
  for (const t of ['Cm', 'Am', 'Em']) assert.ok(n.includes(t), t);
});

test('次の形は、共通する音の場所をなるべく残す', () => {
  const C7 = M.placeAt(J('7'), [0, 0]), same = (A, B) => A.filter(p => B.some(q => String(p) === String(q))).length;
  assert.equal(same(C7, M.settle(J('maj7'), 0, C7)), 3);
  assert.equal(same(C7, M.settle(J('m7'), 0, C7)), 3);
  for (let r = 0; r < 12; r++) assert.equal(pcAt(...M.settle(J('7'), r, C7)[0]), r);
});

test('音名は度数に合わせる', () => {
  const n = (s, r) => KINDS[J(s)].i.map(i => M.spell(J(s), r, i)).join(' ');
  assert.equal(n('7', 0), 'C E G B♭');
  assert.equal(n('aug', 0), 'C E G♯');
  assert.equal(n('m7b5', 0), 'C E♭ G♭ B♭');
  assert.equal(n('7', 2), 'D F♯ A C');
  assert.equal(n('dim7', 0), 'C E♭ G♭ A');
  assert.equal(n('maj9', 2), 'D F♯ A C♯ E');
  assert.equal(n('m9', 7), 'G B♭ D F A');
});

test('通して鳴らす高さは、音を欠かさず、共通の音を動かさない', () => {
  const L = [['maj7', 0], ['m7', 9], ['m7', 2], ['7', 7], ['maj9', 0], ['dim7', 1], ['p5', 4]].map(([s, r]) => ({ j: J(s), r }));
  const V = M.voices(L);
  V.forEach((v, n) => {
    assert.equal(keyOf(v), keyOf(KINDS[L[n].j].i.map(i => i + L[n].r)));
    assert.equal(v.length, KINDS[L[n].j].i.length);
    assert.ok(Math.min(...v) >= 50 && Math.max(...v) <= 72);
  });
  /* Cmaj7 → Am7 は B→A の1音だけ */
  assert.equal(V[1].filter(m => !V[0].includes(m)).length, 1);
});

test('三角形の中を押すと、そこに書いた三和音になる', () => {
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) for (const s of ['maj', 'min']) {
    const P = M.placeAt(J(s), [q, r]), t = M.triAt(M.mid(P));
    assert.deepEqual(t, { up: s === 'maj', at: [q, r] });
    assert.equal(keyOf(pcs(P)), keyOf(KINDS[J(s)].i.map(i => i + pcAt(q, r))));
  }
});

test('行き先は、音の数をそろえ、調の音だけでできる', () => {
  const go = (s, r, key = 0) => M.ahead(J(s), r, key).to.map(x => M.title(x.j, x.r) + (x.go ? '!' : '')).join(' ');
  assert.equal(go('7', 7), 'Cmaj7! Am7');
  assert.equal(go('maj', 7), 'C! Am');
  assert.equal(go('9', 7), 'Cmaj9! Am9');
  assert.equal(go('maj7', 0), 'Fmaj7 G7 Am7');
  assert.equal(go('m7', 2), 'G7');
  assert.equal(go('m7', 4), 'Am7 Fmaj7');
  assert.equal(go('7', 4), 'Am7!');
  assert.equal(go('7', 0), 'Fmaj7!');
  assert.equal(go('9', 2), 'G9!');
  assert.equal(go('m7b5', 11), 'Cmaj7');
  assert.equal(go('m7b5', 2), 'G7 E♭');
  assert.equal(go('dim7', 1), 'Dm7');
  assert.equal(go('aug', 7), 'C');
  assert.equal(go('sus4', 7), 'G');
  assert.equal(go('sus2', 0), 'G');
  assert.equal(go('7sus4', 7), 'G7');
  assert.equal(go('m7', 5), 'B♭7');
  assert.equal(go('p5', 0), '');
  assert.equal(go('7', 7, -1), '');
  const scale = [0, 2, 4, 5, 7, 9, 11];
  KINDS.forEach((k, j) => { for (let key = 0; key < 12; key++) for (let r = 0; r < 12; r++) {
    const A = M.ahead(j, r, key);
    if (k.i.length > 2) assert.ok(A.to.length, k.s);
    for (const x of A.to) { assert.ok(KINDS[x.j], k.s);
      const B = KINDS[x.j], q = B.i.includes(3) ? 1 : 0;
      if (A.o && M.role(x.r, q, key)) for (const i of B.i) assert.ok(scale.includes(pc12(x.r + i - key)), `${k.s} ${r} ${key}`); }
    assert.equal(new Set(A.to.map(x => x.j + ',' + x.r)).size, A.to.length);
  } });
});

const LIST = [['maj7', 0], ['m7', 9], ['9', 2], ['7', 7], ['maj9', 5], ['dim7', 6], ['7sus4', 7], ['69', 0]].map(([s, r]) => ({ j: J(s), r }));

test('旋律は、要の音が和音の音で、残りは音階か和音の音', () => {
  assert.equal(M.homeKey(LIST), 0);
  M.RHY.forEach(([, P], r) => {
    const B = M.phrase(LIST, r);
    assert.equal(B.length, LIST.length);
    B.forEach((b, i) => {
      const pc = M.pcsOf(LIST[i]), end = i % 4 === 3 || i === LIST.length - 1;
      assert.equal(b.length, end ? 1 : P.length);
      b.forEach((x, n) => {
        assert.ok(x.m >= 65 && x.m <= 88);
        assert.ok(x.t + x.d <= 8);
        if (end || P[n][1]) assert.ok(x.c, `${r} ${i} ${n}`);
        assert.ok(M.palette(pc, 0).includes(x.m % 12));
      });
    });
  });
});

test('手で直した音は、和音と一緒に動き、リズムごとに覚える', () => {
  const L = LIST.map(x => ({ ...x })); L[1].e = { 1: { 2: 76, 3: 0 } };
  const B = M.phrase(L, 1);
  assert.equal(B[1][2].m, 76); assert.ok(B[1][2].own); assert.equal(B[1][3].m, 0);
  assert.ok(M.phrase(L, 2)[1].every(x => !x.own));
  [L[1], L[2]] = [L[2], L[1]];
  assert.equal(M.phrase(L, 1)[2][2].m, 76);
});

test('伴奏は小節に収まり、和音のどの音も鳴る', () => {
  KINDS.forEach((k, j) => M.ACC.forEach((_, a) => {
    const [v] = M.voices([{ j, r: 3 }]), B = M.backing(v, 3, a);
    assert.ok(B.every(x => x.t + x.d <= 8 && x.m.every(Number.isInteger)));
    assert.equal(keyOf(B.filter(x => !x.b).flatMap(x => x.m)), keyOf(v), k.s + a);
    assert.ok(B.filter(x => x.b).every(x => x.m[0] === 39));
  }));
});

test('MIDIは、画面で鳴る音と同じ高さ・位置・長さになる', () => {
  const read = b => { /* 書き出したバイト列を読み直す */
    const n = (p, k) => { let v = 0; for (let i = 0; i < k; i++) v = v * 256 + b[p + i]; return v; }, T = [];
    assert.equal(String.fromCharCode(...b.slice(0, 4)), 'MThd'); assert.equal(n(12, 2), 480);
    let p = 14;
    for (let c = n(10, 2); c--;) {
      assert.equal(String.fromCharCode(...b.slice(p, p + 4)), 'MTrk');
      const end = p + 8 + n(p + 4, 4); p += 8; let t = 0; const on = {}, tr = { notes: [], text: [] };
      while (p < end) {
        let d = 0; do d = d * 128 + (b[p] & 127); while (b[p++] & 128); t += d;
        const s = b[p++];
        if (s === 255) { const k = b[p++], l = b[p++], x = b.slice(p, p + l); p += l; if (k === 3 || k === 6) tr.text.push(new TextDecoder().decode(x)); if (k === 81) tr.tempo = x[0] * 65536 + x[1] * 256 + x[2]; if (k === 47) tr.end = t; }
        else { const m = b[p++], v = b[p++]; if (s >> 4 === 9) { assert.ok(!(m in on)); on[m] = [t, v]; } else { tr.notes.push([on[m][0], m, t - on[m][0]].join()); delete on[m]; } }
      }
      assert.equal(p, end); assert.equal(Object.keys(on).length, 0); T.push(tr);
    }
    assert.equal(p, b.length); return T;
  };
  for (const r of [-1, 0, 1, 2, 3]) for (const a of [0, 1, 2, 3]) {
    const S = M.score(LIST, r, a), T = read(M.midi(S, 96));
    assert.deepEqual(T.map(t => t.text[0]), r < 0 ? ['Song', 'Chords', 'Bass'] : ['Song', 'Melody', 'Chords', 'Bass']);
    assert.equal(T[0].tempo, 625000);
    assert.deepEqual(T[0].text.slice(1, 5), ['Cmaj7', 'Am7', 'D9', 'G7']);
    assert.ok(T.every(t => t.end === LIST.length * 1920));
    const want = f => S.flatMap((b, i) => f(b).map(([t, m, d]) => [i * 1920 + t * 240, m, d * 240].join())).sort();
    if (r >= 0) assert.deepEqual(T[1].notes.sort(), want(b => b.mel.map(x => [x.t, x.m, x.d])));
    assert.deepEqual(T.at(-2).notes.sort(), want(b => b.acc.filter(x => !x.b).flatMap(x => x.m.map(m => [x.t, m, x.d]))));
    assert.deepEqual(T.at(-1).notes.sort(), want(b => b.acc.filter(x => x.b).flatMap(x => x.m.map(m => [x.t, m, x.d]))));
  }
});

test('例は、見どころの文のとおりに動く', () => {
  const at = name => { const n = M.EX.findIndex(x => x[0] === name), x = M.example(n, 0, [[0, 0]]); x.step = x.L.slice(1).map((c, i) => [0, 1].map(k => c.P[0][k] - x.L[i].P[0][k]).join()); x.pc = x.L.map(M.pcsOf); return x; };
  const left = '-1,0', right = '1,0', same = (a, b) => a.filter(p => b.includes(p)).length;
  M.EX.forEach((x, n) => { for (let k = 0; k < 12; k++) { const e = M.example(n, k, [[2, -1]]); assert.ok(!/[{}]|undefined|  /.test(e.say), e.say);
    e.L.forEach(c => { assert.ok(c.j >= 0); assert.equal(keyOf(pcs(c.P)), keyOf(M.pcsOf(c))); assert.equal(pcAt(...c.P[0]), c.r); }); } });
  let x = at('離れて戻る'); assert.deepEqual(x.step.slice(1), [left, left]); assert.equal(pc12(x.L[3].r + 5), x.L[0].r);
  x = at('5音で左へ'); assert.deepEqual(x.step, [left, left, '0,0']);
  x = at('左へ歩き続ける'); x.step.forEach((s, i) => i === 4 ? assert.ok(M.far(M.flat(x.L[4].P[0]), M.flat(x.L[5].P[0])) > 1.9) : assert.equal(s, left));
  x = at('王道進行'); assert.ok(x.L.every(c => c.r !== 0)); assert.match(x.say, /Cmaj7/);
  x = at('カノン進行'); for (const i of [0, 2, 4]) assert.equal(x.step[i], right);
  x = at('短調の流れ'); assert.equal(KINDS[M.turned(x.L[2].P, x.L[2].r).j].s, KINDS[x.L[3].j].s);
  x = at('1音ずつ下がる'); assert.ok(x.step.every(s => s === '0,0'));
  for (const i of [1, 2]) { const a = x.pc[i].find(p => !x.pc[i + 1].includes(p)), b = x.pc[i + 1].find(p => !x.pc[i].includes(p)); assert.equal(pc12(a - b), 1); assert.equal(same(x.pc[i], x.pc[i + 1]), 3); }
  x = at('寄り道する'); for (const i of [1, 3, 5]) { assert.equal(x.step[i], left); assert.equal(M.ahead(x.L[i].j, x.L[i].r, 0).to[0].r, x.L[i + 1].r); assert.ok(M.ahead(x.L[i].j, x.L[i].r, 0).lead); }
  x = at('減七でつなぐ'); for (const i of [1, 3]) { assert.equal(x.L[i + 1].r, x.L[i].r + 1); assert.equal(same(x.pc[i], x.pc[i + 1]), 0); }
  x = at('線から三角へ'); for (const i of [0, 2, 4, 6]) { assert.equal(x.step[i], '0,0'); assert.equal(M.faces(x.L[i].P).length, 0); assert.equal(M.faces(x.L[i + 1].P).length, 1); assert.equal(same(x.pc[i], x.pc[i + 1]), 2); }
  x = at('長三度で巡る'); for (const i of [0, 2]) assert.deepEqual([0, 1].map(k => x.L[i + 2].P[0][k] - x.L[i].P[0][k]), [0, -1]);
});

/* 短調の調番号は 12＋主音。イ短調は 21 */
test('短調の行き先は、調の音と導音だけでできる', () => {
  const go = (s, r, key = 21) => M.ahead(J(s), r, key).to.map(x => M.title(x.j, x.r) + (x.go ? '!' : '')).join(' ');
  assert.equal(M.KEY.length, 24); assert.match(M.KEY[21], /イ短調/); assert.equal(M.rel(21), 0); assert.equal(M.rel(5), 5);
  assert.equal(go('min', 9), 'Dm E C');
  assert.equal(go('m7', 9), 'Dm7 E7 Cmaj7');
  assert.equal(go('7', 4), 'Am7! Fmaj7');
  assert.equal(go('maj', 4), 'Am! F');
  assert.equal(go('9', 4), 'Am9! Fmaj9');
  assert.equal(go('m7', 4), 'E7 Dm7 G7');
  assert.equal(go('m9', 2), 'E7 Fmaj9 Am9');
  assert.equal(go('maj7', 0), 'Fmaj7 Dm7');
  assert.equal(go('maj7', 5), 'E7');
  assert.equal(go('7', 7), 'Cmaj7 Dm7');
  assert.equal(go('m7b5', 11), 'E7');
  assert.equal(go('dim7', 8), 'Am7');
  assert.equal(go('aug', 0), 'F');
  assert.equal(go('sus4', 4), 'E');
  assert.equal(go('7', 9), 'Dm7!');
  assert.equal(go('7', 11), 'E7!');
  assert.deepEqual(M.ahead(J('m7b5'), 11, 21).o, ['下', 1]);
  assert.deepEqual(M.ahead(J('min'), 4, 21).o, ['属', 2]);
  /* どの短調でも、イ短調を平行に移した結果になる */
  KINDS.forEach((k, j) => { for (let t = 0; t < 12; t++) for (let r = 0; r < 12; r++) {
    const A = M.ahead(j, r, 12 + t), B = M.ahead(j, pc12(r - t + 9), 21);
    assert.deepEqual(A.to.map(x => [x.j, pc12(x.r - t), x.w, x.go]), B.to.map(x => [x.j, pc12(x.r - 9), x.w, x.go]), `${k.s} ${r} ${t}`);
    if (k.i.length > 2) assert.ok(A.to.length, k.s);
    assert.equal(new Set(A.to.map(x => x.j + ',' + x.r)).size, A.to.length);
    for (const x of A.to) { const q = KINDS[x.j].i.includes(3) ? 1 : 0, f = M.role(x.r, q, 12 + t);
      if (A.o && f) for (const i of KINDS[x.j].i) assert.ok([0, 2, 3, 5, 7, 8, 10, ...(f.join() === '属' ? [11] : [])].includes(pc12(x.r + i - t)), `${k.s} ${r} ${t}`); }
  } });
});

test('旋律の調は、長調と短調を聞き分け、導音を使う', () => {
  const L = t => t.split(',').map(w => { const [s, r] = w.split(' '); return { j: J(s), r: +r }; });
  assert.equal(M.homeKey(L('m7 9,m7 2')), 21);
  assert.equal(M.homeKey(L('m7 2,7 4,m7 9')), 21);
  assert.equal(M.homeKey(L('m7 2,7 7,maj7 0')), 0);
  assert.equal(M.homeKey(L('maj 1,maj 6,min 10')), 1);
  /* 例は、長調・短調の分け方と、旋律の調が一致する（sus2で始まる例と、調を移っていく例は除く） */
  M.EX.forEach((x, n) => { for (let k = 0; k < 12; k++) { if (['線から三角へ', '長三度で巡る'].includes(x[0])) continue; assert.equal(M.homeKey(M.example(n, k, [[0, 0]]).L), x[3] ? 12 + pc12(k + 9) : k, x[0]); } });
  /* E7 の上では G を使わず、主音の A は残す。Am7 の上では G♯ を使わない */
  assert.deepEqual(M.palette(M.pcsOf({ j: J('7'), r: 4 }), 21), [0, 2, 4, 5, 8, 9, 11]);
  assert.deepEqual(M.palette(M.pcsOf({ j: J('m7'), r: 9 }), 21), [0, 2, 4, 5, 7, 9, 11]);
  let six = 0;
  M.EX.forEach((x, n) => { if (!x[3]) return; for (let k = 0; k < 12; k++) { const e = M.example(n, k, [[0, 0]]).L, t = pc12(k + 9);
    M.RHY.forEach(([, P], r) => M.phrase(e, r).forEach((b, i) => { const pc = M.pcsOf(e[i]), pal = M.palette(pc, 12 + t);
      b.forEach((y, j) => { assert.ok(y.m >= 65 && y.m <= 88); if (pal.includes(y.m % 12)) return;
        /* 音階の外に出るのは、5番目の音と導音の間の、半音上げた6番目の音だけ */
        six++; assert.equal(pc12(y.m - t), 9); assert.ok(!y.c && pc.includes(pc12(t + 11)));
        const next = b[j + 1]?.m ?? M.phrase(e, r)[(i + 1) % e.length][0].m; assert.deepEqual([b[j - 1].m, next].map(m => pc12(m - t)).sort((a, c) => a - c), [7, 11]); }); })); } });
  assert.ok(six > 0);
});

test('短調の例は、見どころの文のとおりに動く', () => {
  const ex = name => M.example(M.EX.findIndex(x => x[0] === name), 0, [[0, 0]]);
  let x = ex('階段を下りる'); assert.deepEqual(x.L.slice(1).map((c, i) => pc12(x.L[i].r - c.r)), [2, 2, 1]);
  let A = M.ahead(x.L[3].j, x.L[3].r, 21); assert.ok(A.to[0].go && A.to[0].r === x.L[0].r && A.to[0].j === x.L[0].j);
  x = ex('解決をかわす'); assert.equal(KINDS[x.L[2].j].s + x.L[2].r, KINDS[x.L[6].j].s + x.L[6].r);
  A = M.ahead(x.L[2].j, x.L[2].r, 21); assert.ok(A.to[0].go && A.to[0].r === x.L[7].r); assert.ok(!A.to[1].go && A.to[1].r === x.L[3].r);
});
