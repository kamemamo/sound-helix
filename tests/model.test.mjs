// index.html の計算部分をそのまま取り出して検証する
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const a=html.indexOf('const NN='),b=html.indexOf('/* ---- 螺旋 ---- */');
assert.ok(a>0&&b>a,'計算部分の目印が index.html に見つからない');
const M=new Function('matchMedia',html.slice(a,b)+`
return{midi,zip,RHY,ACC,FORM,keyOf,palette,phrase,backing,score,PG,ch,KIND,build,ahead,course,chord,flipOf,wrap,TILES,STRIP,tile,UNTIE,TLO,THI,lift,lead,VLO,VHI,locate,core,role,goals,mid,low,tune,fill,lattice,at:net12,tri,moves,voice,triad,place,gap,TB,pair,UNIT,PRE,hz,fr,rough,label,spell,count(v,tb=0){S.v=v;S.tb=tb;analyse();S.tb=0;return[HIT.length,BAD.length]},weak(v,tb=0){S.v=v;S.tb=tb;analyse();S.tb=0;return WEAK.map(q=>q.a.k+'-'+q.b.k).sort()}}`)(()=>({matches:true}));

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
const LOOP=[[0,0],[0,1],[8,0],[8,1],[4,0],[4,1]].reduce((a,t)=>[...a,M.voice(t,a.at(-1)??[60,64,67])],[]);
test('1音ずつ動いて一周する例',()=>{LOOP.forEach((c,i)=>{const n=LOOP[(i+1)%6],d=c.map((m,j)=>Math.abs(m-n[j]));assert.deepEqual(d.sort(),[0,0,1],`${i}番目`)});
  assert.deepEqual(M.tune(LOOP).map(n=>n%12),[0,3,8,11,4,7])}); // C E♭ A♭ B E G
test('下書きの旋律',()=>{const sets=[LOOP,[4,5,6,7].map(i=>M.PRE[i].v),[[60,64,67]],[[59,62,65,67],[59,62,67]],[[60,64,67],[60,64,67]],[4,8,9,0,1,2,3].map(i=>M.PRE[i].v)];
  for(const cs of sets){const t=M.tune(cs);assert.equal(t.length,cs.length);
    cs.forEach((c,i)=>{const pc=c.map(n=>n%12),old=cs.at(i-1).map(n=>n%12),mv=pc.filter(p=>!old.includes(p));
      assert.ok(t[i]>=67&&t[i]<=84);assert.ok((mv.length?mv:pc).includes(t[i]%12));
      const to=t[(i+1)%t.length],f=M.fill(t[i],to,c);assert.ok(f.length===1||f.length===2);assert.ok(f.every(n=>pc.includes(n%12)));assert.notEqual(f[0],t[i])})}
  assert.deepEqual(M.tune([]),[]);assert.deepEqual(M.fill(72,79,[60,64,67]),[76]);assert.deepEqual(M.fill(84,72,[60,64,67]),[79,76])});
const TRI=(k,n)=>M.goals(k,n).to.map(z=>z.t.join()+(z.go?'!':''));
test('調の働き',()=>{for(let key=0;key<12;key++){const c=ALL.filter(t=>M.role(t,key));assert.equal(c.length,6);
    const mj=[0,2,4,5,7,9,11].map(d=>(d+key)%12);for(const t of ALL)assert.equal(!!M.role(t,key),M.tri(t).every(p=>mj.includes(p)))} // 長音階の音だけでできた三和音
  assert.deepEqual([[0,0],[5,0],[7,0]].map(t=>M.role(t,0)),[['主'],['下'],['属']]);assert.deepEqual(M.role([2,0],7),['属'])});
test('行き先の例',()=>{const v=t=>M.voice(t,[60,64,67]);
  assert.deepEqual(TRI(v([7,0]),0),['0,0!','9,1']);assert.deepEqual(TRI([59,62,65,67],0),['0,0!','9,1']); // G と G7
  assert.deepEqual(TRI(v([5,0]),0),['7,0','2,1','0,0']);assert.deepEqual(TRI(v([4,0]),0),['9,1!']);assert.deepEqual(TRI(v([2,0]),0),['7,0!']);assert.deepEqual(TRI([60,64,67,70],0),['5,0!']); // E→Am、D→G、C7→F
  assert.deepEqual(TRI(v([8,0]),0),[]);assert.deepEqual(TRI([60,64,68],0),[]);assert.deepEqual(TRI([],0),[]);
  for(const t of ALL)for(let key=0;key<12;key++)for(const z of M.goals(v(t),key).to){assert.ok(M.role(z.t,key),'行き先が調の外');if(z.go)assert.equal((t[0]+5)%12,z.t[0],'解決は五度下')}});
test('網の上の向き',()=>{let n=0;const G=M.lattice(5.9),mv=(a,b)=>{const p=M.place(M.tri(a),G,[.5,.29]),q=M.place(M.tri(b),G,M.mid(p),M.low(p));return[M.mid(q)[0]-M.mid(p)[0],M.low(q)-M.low(p)].map(n=>Math.round(n*10)/10).join()};
  for(let k=0;k<12;k++){const t=(d,q)=>[(d+k)%12,q];assert.equal(mv(t(7,0),t(0,0)),'-1,0');assert.equal(mv(t(5,0),t(7,0)),'2,0');assert.equal(mv(t(0,0),t(5,0)),'-1,0');assert.equal(mv(t(9,1),t(2,1)),'-1,0')}
  const at=v=>{let a=null,o=[];for(const c of v){a=M.core(c,M.locate(c,G,a?M.mid(a):[.5,.29],a?M.low(a):null));o.push(Math.round(M.mid(a)[0]*10)/10+','+M.low(a))}return o};
  assert.deepEqual(at([4,5,6,7,4].map(i=>M.PRE[i].v)),['0.5,0','0,0','-0.5,0','1.5,0','0.5,0']); // C→Am→F→G7→C が1つの段の中で動く
  for(const t of ALL)for(const z of M.moves(t)){const p=M.place(M.tri(t),G,[.5,.29]),q=M.place(M.tri(z.t),G,M.mid(p),M.low(p));const keep=p.filter(b=>b.p!==z.from);
    if(G.some(b=>b.p===z.to&&keep.every(k=>M.gap(b,k)<1.01))){n++;assert.equal(q.filter(b=>p.includes(b)).length,2,'枠内に隣があるのに選ばない')}}assert.ok(n>=48,`${n}`)});
test('螺旋で1周動かす',()=>{assert.deepEqual(M.lift([60,64,67],1,1),[60,67,76]);assert.deepEqual(M.lift([60,64,67],0,-1),[48,64,67]);assert.deepEqual(M.lift([60,64,67],2,1),[60,64,79]);
  assert.equal(M.lift([76,79,84],0,1),null);assert.equal(M.lift([59,64,67],0,-1),null);assert.equal(M.lift([60,72],0,1),null); // 範囲の外と、もうある音
  const all=[...ALL.map(t=>M.voice(t,[60,64,67])),...M.PRE.map(p=>p.v)],seen=new Set();
  while(all.length){const v=all.pop();if(seen.has(v.join()))continue;seen.add(v.join());
    v.forEach((m,j)=>[-1,1].forEach(d=>{const u=M.lift(v,j,d);if(!u)return;all.push(u);
      assert.equal(new Set(u).size,v.length);assert.ok(u.every((n,i)=>n>=M.VLO&&n<=M.VHI&&(!i||n>u[i-1])));
      assert.deepEqual([...new Set(u.map(n=>n%12))].sort(),[...new Set(v.map(n=>n%12))].sort()); // 音名は変わらない
      assert.deepEqual(M.lift(u,u.indexOf(m+12*d),-d),v)}))}assert.ok(seen.size>150,`${seen.size}`)}); // 逆に動かせば戻る
test('高さでざらつきが変わる',()=>{for(const [v,z] of [[[60,64,67],38],[[60,67,76],18],[[48,64,67],27],[[48,52,55],70],[[59,62,65,67],49],[[55,65,71,74],28]])assert.equal(Math.round(M.rough(M.fr(v,false))),z)});
test('前の和音からの動き',()=>{const n=(a,b)=>M.lead(a,b).reduce((s,[x,y])=>s+Math.abs(x-y),0);
  assert.equal(n([60,64,67],[60,64,69]),2);assert.equal(n([60,64,67],[60,64,67]),0);assert.deepEqual(M.lead([59,62,65,67],[60,64,67]),[[59,60],[65,64],[67,67]]);assert.deepEqual(M.lead([60,65,69],[59,62,65,67]),[[60,59],[60,62],[65,65],[65,67]])});
test('網を巻いた筒',()=>{
  const sub=(p,q)=>p.map((x,i)=>x-q[i]),dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0),cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const hit=(p,q,[A,B,C])=>{const d=sub(q,p),e1=sub(B,A),e2=sub(C,A),h=cr(d,e2),z=dot(e1,h);if(Math.abs(z)<1e-9)return false;const s=sub(p,A),u=dot(s,h)/z,k=cr(s,e1),v=dot(d,k)/z,x=dot(e2,k)/z,e=1e-6;return u>e&&v>e&&u+v<1-e&&x>e&&x<1-e};
  const cross=w=>{const P=M.TILES.map(t=>t.map(m=>M.wrap(m,w)));let n=0;P.forEach((a,i)=>P.slice(i+1).forEach((b,j)=>{if(M.TILES[i].filter(m=>M.TILES[i+1+j].includes(m)).length>1)return;
    const E=(x,y)=>[[0,1],[1,2],[0,2]].some(([k,l])=>hit(x[k],x[l],y));if(E(a,b)||E(b,a))n++}));return n};
  for(let w=20;w<=80;w++)assert.equal(cross(w/20)===0,w/20>M.UNTIE,`${w/20}周`); // つまみの1目盛りごと。1周はもつれ、UNTIE から4周までは突き抜けない
  const E={};for(const t of M.TILES)for(const [i,j] of [[0,1],[1,2],[0,2]])(E[t[i]+'-'+t[j]]??=[]).push(t);
  for(const k in E){const [a,b]=k.split('-').map(Number);assert.ok(E[k].length<=2);if(a>=M.TLO+4&&b<=M.THI-4)assert.equal(E[k].length,2,`${k} に隣がない`)} // 端を除き、どの辺も2枚で分け合う
  const xz=(m,w)=>{const [x,,z]=M.wrap(m,w);return[x,z].map(n=>Math.round(n*1e6)/1e6+0).join()};
  for(const [w,n] of [[1,12],[3,4],[4,3]]){assert.equal(new Set([...Array(12)].map((_,i)=>xz(60+i,w))).size,n);assert.equal(xz(60,w),xz(72,w))} // 柱の数と、真上に来るオクターブ
  assert.equal(xz(60,3),xz(64,3));assert.notEqual(xz(60,3.4),xz(72,3.4));
  assert.ok(M.wrap(61,3)[1]>M.wrap(60,3)[1]);
  assert.deepEqual(M.STRIP.map(M.label),['G','Em','C','Am','F','Dm']);
  M.STRIP.forEach((v,i)=>{assert.deepEqual(M.tile(v),v);if(i)assert.equal(v.filter(m=>M.STRIP[i-1].includes(m)).length,2)});
  const flat=M.STRIP.flat(),top=Math.max(...flat),low=Math.min(...flat);assert.deepEqual([top,low],[74,50]);assert.equal(xz(top,3),xz(low,3));
  const way=[74,...M.STRIP.map(v=>v[0])].map(m=>m*90);let sum=0;for(let i=1;i<way.length;i++)sum+=((way[i]-way[i-1]+180)%360+360)%360-180;assert.equal(Math.abs(sum),360); // ちょうど1周
  assert.deepEqual(M.tile([60,64,69]),[57,60,64]);assert.deepEqual(M.tile([60,67,76]),[60,64,67]);assert.equal(M.tile([60,64,68]),null);assert.equal(M.tile([]),null)});
test('隣の和音は鏡に映した形',()=>{let n=0;for(const t of ALL){const a=M.tri(t);for(const z of M.moves(t)){const b=M.tri(z.t),f=M.flipOf(a,b);n++;
    assert.deepEqual([f.from,f.to],[z.from,z.to]);assert.equal(f.keep.length,2);
    assert.deepEqual(a.map(p=>(2*f.axis-p+24)%12).sort(),[...b].sort());assert.equal(t[1]+z.t[1],1); // 軸で折り返すと重なり、長短が入れ替わる
    const d=Math.abs(f.to-f.from);assert.ok(Math.min(d,12-d)<=2)}}assert.equal(n,72);
  assert.equal(M.flipOf([0,4,7],[0,4,8]),null);assert.equal(M.flipOf([0,4,7],[5,9,0]),null);assert.equal(M.flipOf([0,4,7],[0,4,7]),null)}); // 増三和音、2音動く和音、同じ和音は対象外
test('すべての和音が選べて、行き先がある',()=>{const seen=new Set();assert.equal(M.KIND.length,11);
  for(let r=0;r<12;r++)for(const [n,,k] of M.KIND){const v=M.build(r,k),name=M.label(v);seen.add(name);
    assert.deepEqual(M.chord(v),{r,k});assert.ok(v[0]>=50&&v.at(-1)<=72,name);assert.ok(name.endsWith(n));
    assert.equal(M.ahead(v,-1).length,0);
    for(let key=0;key<12;key++){const A=M.ahead(v,key);assert.ok(A.length>=1&&A.length<=3,name+key);
      for(const z of A){const [a,b]=M.course(v,z.a);assert.ok(v.includes(a)&&a%12===z.a[0]&&b%12===z.a[1]);assert.ok(b>=M.VLO&&a!==b&&Math.abs(b-a)<=11,name+key);assert.ok(M.tri(z.t).includes(z.a[1]))}
      const g=M.goals(v,key).to;if(g.length)assert.deepEqual(A.map(z=>z.t),g.map(z=>z.t))}}
  assert.equal(seen.size,132);
  const to=(r,k,key=0)=>M.ahead(M.build(r,k),key).map(z=>z.t.join());
  assert.deepEqual(to(11,'0,3,6'),['0,0']);assert.deepEqual(to(7,'0,4,7,10'),['0,0','9,1']);assert.deepEqual(to(2,'0,5,7'),['2,1']);assert.deepEqual(to(5,'0,3,7'),['10,0']); // Bdim→C、G7→C・Am、Dsus4→Dm、Fm→B♭
  assert.deepEqual(to(0,'0,2,7'),['7,0']);assert.deepEqual(M.ahead(M.build(0,'0,2,7'),0)[0].a,[0,11]); // Csus2＝Gsus4→G。動くのは C→B
  assert.deepEqual(to(11,'0,3,6,10'),['0,0']);assert.deepEqual(to(2,'0,3,6'),['7,0','3,0']);assert.deepEqual(to(6,'0,3,6,10'),['11,0','7,0']); // 導音の上では主和音だけ。ほかは短調の読み方も
  assert.deepEqual(to(4,'0,4,8'),['9,1']);assert.deepEqual(to(11,'0,3,6,9'),['0,0'])});
test('働きとざらつきの突き合わせ',()=>{const z=v=>M.rough(M.fr(v,false)),c=n=>M.PRE.find(p=>p.n===n).v;
  for(const g of M.PG){const cs=g.c.map(M.ch),hi=cs.reduce((a,b)=>z(b.v)>z(a.v)?b:a);assert.equal(M.goals(hi.v,0).o[0],'属',g.n)}
  assert.deepEqual(['C','Am','F'].map(n=>Math.round(z(c(n)))),[38,36,35])});
test('ページは音、理論、突き合わせの順に並ぶ',()=>{const at=['hero"','ladder"','curve"','net"','shapes"','prog"','hist"','lim"'].map(k=>html.indexOf('<section class="band '+k));
  assert.ok(at.every((x,i)=>x>0&&(!i||x>at[i-1])),at.join())});
/* 曲にする：24の三和音と11種類の和音を混ぜた並びでも、決まりを守る */
const LINES=[[[60,64,67],[60,64,69],[60,65,69],[59,62,65,67]],[[60,64,67],[59,64,68],[60,64,69],[57,62,65],[60,65,69]],...Array.from({length:12},(_,r)=>M.KIND.map(z=>M.build(r,z[2])))];
test('曲の旋律',()=>{for(const c of LINES)M.RHY.forEach(([n],r)=>{const k=M.keyOf(c),N=M.phrase(c,r);assert.equal(N.length,c.length);
  N.forEach((b,i)=>{const pc=c[i].map(m=>m%12);assert.equal(b[0].t,0);assert.ok(b[0].c,'小節の頭は和音の音');
    b.forEach((x,j)=>{assert.ok(x.m>=62&&x.m<=88);assert.ok(x.d>0&&x.t+x.d<=(b[j+1]?.t??8),'音が重なる');assert.equal(x.c,pc.includes(x.m%12));
      if(!x.c)assert.ok(M.palette(c[i],k).includes(x.m%12),'つなぐ音は音階から');if(j)assert.notEqual(x.m,b[j-1].m,n+'で同じ音が続く')});
    if(i%4===3||i===c.length-1)assert.deepEqual([b.length,b[0].d],[1,6],'息をつく小節')})});
  assert.equal(M.keyOf(LINES[0]),0);assert.equal(M.keyOf([[57,60,64],[53,57,60],[55,59,62]]),0);assert.equal(M.keyOf([[55,59,62],[57,62,66]]),7);
  assert.ok(!M.palette([59,64,68],0).includes(7)&&M.palette([59,64,68],0).includes(8),'E の上では G を外して G♯ を使う')});
test('曲の伴奏',()=>{for(const c of LINES.flat())M.ACC.forEach((_,a)=>{for(const w of [true,false]){const o=M.backing(c,a,w);assert.equal(o.some(x=>x.b),w);
  for(const x of o){assert.ok(x.t>=0&&x.t+x.d<=8);if(x.b)assert.ok(x.m[0]>=36&&x.m[0]<=47&&c.some(m=>m%12===x.m[0]%12));else x.m.forEach(m=>assert.ok(c.includes(m)))}}})});
test('曲の構成と、手で直した音',()=>{const P=(c,r,e={})=>({c:c.map(v=>({v,at:null})),a:2,w:true,r,e:M.RHY.map((_,i)=>i===r?e:{})}),A=P(LINES[0],2,{'0.1':0,'1.0':76}),B=P(LINES[1],0);
  const o=M.score({p:[A,B],f:'AABA',z:true});assert.equal(o.map(b=>b.l).join(''),'AAAA'+'AAAA'+'BBBBB'+'AAAA'+'A');assert.equal(o.at(-1).i,-1);assert.deepEqual(o.at(-1).v,LINES[0][0]);assert.equal(o.at(-1).mel[0].m%12,0);
  assert.equal(o[0].mel[1].m,0,'休み');assert.equal(o[5].mel[0].m,76,'くり返しにも効く');assert.equal(M.score({p:[A,null],f:'ABA',z:false}).length,8);assert.equal(M.score({p:[null,null],f:'A',z:true}).length,0)});
/* 書き出したMIDIを読み直し、曲の音と全部一致するかを見る */
const readMidi=b=>{let p=8;const u=n=>{let x=0;while(n--)x=x*256+b[p++];return x},vl=()=>{let x=0,c;do{c=b[p++];x=x*128+(c&127)}while(c&128);return x};
  const head=[u(2),u(2),u(2)],out=[];while(p<b.length){assert.equal(String.fromCharCode(...b.slice(p,p+4)),'MTrk');p+=4;const len=u(4),end=p+len,on={},n=[];let t=0,name='',tempo=0;
    while(p<end){t+=vl();const c=b[p++];if(c===255){const k=b[p++],l=vl(),d=b.slice(p,p+l);p+=l;if(k===3)name=String.fromCharCode(...d);if(k===81)tempo=d[0]*65536+d[1]*256+d[2]}
      else{const m=b[p++],vel=b[p++];if(c>>4===9&&vel){assert.ok(!(m in on),'同じ音が重なっている');on[m]=t}else{n.push([on[m],t-on[m],m]);delete on[m]}}}
    assert.equal(p,end);assert.deepEqual(on,{},'鳴り続ける音がある');out.push({name,tempo,n,end:t})}return{head,out}};
test('MIDIの書き出し',()=>{for(const c of LINES)for(let a=0;a<4;a++)for(const w of [true,false]){const q={c:c.map(v=>({v,at:null})),a,w,r:a,e:M.RHY.map(()=>({'0.0':0}))},bars=M.score({p:[q,null],f:'AA',z:true}),{head,out}=readMidi(M.midi(bars,120));
    assert.deepEqual(head,[1,w?4:3,480]);assert.deepEqual(out.map(t=>t.name),['Song','Melody','Chords','Bass'].slice(0,w?4:3));assert.equal(out[0].tempo,500000);assert.ok(out.every(t=>t.end===bars.length*1920));
    const S=x=>x.map(y=>y.join()).sort(),want=f=>S(bars.flatMap((b,i)=>f(b).map(([t,d,m])=>[i*1920+t*240,d*240,m])));
    assert.deepEqual(S(out[1].n),want(b=>b.mel.filter(x=>x.m).map(x=>[x.t,x.d,x.m])));[false,true].slice(0,w?2:1).forEach((l,k)=>assert.deepEqual(S(out[2+k].n),want(b=>b.acc.filter(x=>x.b===l).flatMap(x=>x.m.map(m=>[x.t,x.d,m])))))}});
test('zip の検査値',()=>{const z=M.zip('a.mid',new TextEncoder().encode('123456789')),v=new DataView(z.buffer);assert.equal(v.getUint32(14,true),0xCBF43926);assert.equal(v.getUint32(z.length-6,true),30+5+9)});
