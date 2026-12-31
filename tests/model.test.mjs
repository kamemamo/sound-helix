// index.html の計算部分をそのまま取り出して検証する
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const a=html.indexOf('const NN='),b=html.indexOf('/* ---- 螺旋 ---- */');
assert.ok(a>0&&b>a,'計算部分の目印が index.html に見つからない');
const M=new Function('matchMedia',html.slice(a,b)+`
return{lattice,at:net12,tri,moves,voice,triad,place,gap,TB,pair,UNIT,PRE,hz,fr,rough,label,spell,count(v,tb=0){S.v=v;S.tb=tb;analyse();S.tb=0;return[HIT.length,BAD.length]},weak(v,tb=0){S.v=v;S.tb=tb;analyse();S.tb=0;return WEAK.map(q=>q.a.k+'-'+q.b.k).sort()}}`)(()=>({matches:true}));

const near=(x,y,e=.06)=>assert.ok(Math.abs(x-y)<=e,`${x} が ${y} と合わない`);
const WANT={'五度 C–G':[16.8,14.2],'長三度 C–E':[50.6,43.7],'三全音 C–F♯':[49.6,49.6],'半音 C–C♯':[100,96.6],
  C:[37.8,32],Am:[35.7,30.5],F:[35.1,29.7],G7:[48.9,47.2],Caug:[46.8,45.8],Cdim7:[44.9,43.1]};

test('周波数',()=>{near(M.hz(69),440);near(M.hz(60),261.63);near(M.hz(72),523.25)});
test('ざらつきの基準値',()=>{assert.equal(M.PRE.length,Object.keys(WANT).length);
  for(const p of M.PRE){near(M.rough(M.fr(p.v,false)),WANT[p.n][0]);near(M.rough(M.fr(p.v,true)),WANT[p.n][1])}});
test('倍音の重なりとぶつかり',()=>{assert.deepEqual(M.count([60,67]),[2,0]);assert.deepEqual(M.count([60,64,67]),[4,5])});
test('和音の名前',()=>{for(const [v,n] of [[[60,64,67],'C'],[[60,64,69],'Am'],[[59,62,65,67],'G7'],[[60,64,68],'Caug'],[[60,67],'完全五度']])assert.equal(M.label(v),n)});
test('和音に合わせた音名',()=>{const sp=v=>{const o=M.spell(v);return v.map(m=>o[m%12]).join(' ')};
  for(const [v,n] of [[[60,64,68],'C E G♯'],[[64,68,71],'E G♯ B'],[[59,63,66],'B D♯ F♯'],[[60,63,67],'C E♭ G'],[[60,63,66,69],'C E♭ G♭ A'],
    [[66,69,72,75],'F♯ A C E♭'],[[56,60,63],'A♭ C E♭'],[[59,62,65,67],'B D F G'],[[53,58,60],'F B♭ C'],[[64,68],'E G♯'],[[60,66],'C F♯'],[[60,61],'C C♯']])assert.equal(sp(v),n)});
test('音色ごとの谷',()=>{const at=(t,c)=>M.pair(M.hz(60),M.hz(60)*2**(c/1200),t.p)/M.UNIT;
  assert.deepEqual(M.TB.map(t=>t.n),['標準','倍音なし','奇数倍音だけ','倍音を広げる']);
  for(const t of M.TB){const low=[];for(let c=5;c<=1300;c++)if(at(t,c)<at(t,c-1)&&at(t,c)<=at(t,c+1))low.push(c);
    if(!t.v.length)assert.deepEqual(low,[]);
    for(const [c,n] of t.v)assert.ok(low.some(x=>Math.abs(x-c)<=3),`${t.n} の ${n}（${c}セント）に谷がない`);
    for(let c=0;c<=1300;c+=4)assert.ok(at(t,c)<=108,'縦軸からはみ出す')}
  for(const [i,five,oct] of [[0,14.3,1.3],[1,1.4,0],[2,27.9,7.7],[3,42.2,48.5]]){near(at(M.TB[i],702),five);near(at(M.TB[i],1200),oct)}
  near(at(M.TB[3],1284),1.6)});
// 並びは M.PRE と同じ。[平均律, 純正律]
const TIMBRE=[null,
  [[1.4,1.4],[9.8,10.6],[2.8,2.7],[22.5,23.2],[7.9,7.8],[4.4,4.7],[3.9,4.2],[9.8,9.6],[5.7,5.6],[7.5,7.7]],
  [[27.8,27.9],[41.5,42.3],[22.1,25],[86.3,80.7],[34.6,34.8],[33.1,30],[32.7,29.5],[34.5,35.3],[36.4,34.5],[29.2,27.6]],
  [[42.6,42.2],[45.5,49.8],[42.1,42.5],[96.3,92.3],[43.9,44.6],[40,42.4],[39.2,41.6],[46.6,46.3],[42.1,43.9],[42.3,41.9]]];
test('音色ごとのざらつき',()=>{for(const t of [1,2,3])M.PRE.forEach((p,i)=>[false,true].forEach((ji,j)=>near(M.rough(M.fr(p.v,ji),t),TIMBRE[t][i][j])))});
test('音色ごとの重なりとぶつかり',()=>{const C=[60,64,67];assert.deepEqual([0,1,2,3].map(t=>M.count(C,t)),[[4,5],[0,2],[0,6],[1,7]])});
test('標準以外では和音の順番が変わる',()=>{const ord=(t,ji)=>M.PRE.filter(p=>p.v.length>2).sort((a,b)=>M.rough(M.fr(a.v,ji),t)-M.rough(M.fr(b.v,ji),t)).map(p=>p.n).join(' ');
  for(const ji of [false,true]){assert.equal(ord(0,ji),'F Am C Cdim7 Caug G7');for(const t of [1,2,3])assert.notEqual(ord(t,ji),ord(0,ji))}});
test('弱いぶつかり',()=>{assert.deepEqual(M.weak([60,67],2),['5-3','7-5']);assert.equal(M.weak([60,64,67]).length,2);assert.equal(M.weak([59,62,65,67]).length,7)});
const ALL=[...Array(24)].map((_,i)=>[i%12,i>11?1:0]),GRID=M.lattice(2.5); // 幅360pxのときの広さ
test('トネッツの並び',()=>{const p=M.at(0,0);assert.equal(M.at(1,0),(p+7)%12);assert.equal(M.at(0,1),(p+4)%12);assert.equal(M.at(1,-1),(p+3)%12);
  assert.deepEqual(new Set(GRID.map(q=>q.p)).size,12)});
test('隣の三角形へは2音を残して1音だけ動く',()=>{assert.deepEqual(M.moves([0,0]).map(z=>z.t.join()),['0,1','4,1','9,1']);
  for(const t of ALL)for(const z of M.moves(t)){const a=M.tri(t),b=M.tri(z.t);assert.equal(a.filter(p=>b.includes(p)).length,2);
    const d=(z.to-z.from+12)%12;assert.ok(Math.min(d,12-d)<=2);assert.ok(M.moves(z.t).some(q=>q.t.join()===t.join()),'来た道を戻れない')}});
test('三和音の置き方',()=>{assert.deepEqual(M.voice([9,1],[60,64,67]),[60,64,69]);assert.deepEqual(M.voice([5,0],[60,64,69]),[60,65,69]);assert.deepEqual(M.voice([4,1],[60,64,67]),[59,64,67]);
  for(const t of ALL)for(const v of [[60,64,67],[52,55,60],[64,67,72],[60,67],[]]){const c=M.voice(t,v);assert.equal(c.length,3);assert.ok(c[0]>=48&&c[2]<=72);assert.equal(M.triad(c).join(),t.join())}});
test('網の上のまとまり',()=>{const sp=(pc,near=[.5,.29])=>{const a=M.place(pc,GRID,near);let n=0;a.forEach((q,i)=>a.slice(i+1).forEach(b=>{if(M.gap(q,b)<1.01)n++}));return n};
  for(const t of ALL)assert.equal(sp(M.tri(t)),3,`${t} が三角形にならない`);
  assert.equal(sp([0,4,8]),2);assert.equal(sp([0,3,6,9]),3);assert.equal(sp([11,2,5,7]),4)}); // 直線、直線、三角形＋1音
test('押した三角形がそのまま光る',()=>{let n=0;for(const half of [2.5,4.4,5.9]){const G=M.lattice(half),f=(x,y)=>G.find(q=>q.x===x&&q.y===y);
  for(const q of G)for(const c of [[q,f(q.x+1,q.y),f(q.x,q.y+1)],[f(q.x+1,q.y),f(q.x,q.y+1),f(q.x+1,q.y+1)]]){if(!c.every(Boolean))continue;n++;
    const at=[c.reduce((s,b)=>s+b.x+b.y/2,0)/3,c.reduce((s,b)=>s+b.y*.866,0)/3],key=a=>a.map(b=>b.x+','+b.y).sort().join(' ');
    assert.equal(key(M.place(c.map(b=>b.p),G,at)),key(c))}}assert.ok(n>100)});
