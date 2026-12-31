// index.html の計算部分をそのまま取り出して検証する
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const a=html.indexOf('const NN='),b=html.indexOf('/* ---- 螺旋 ---- */');
assert.ok(a>0&&b>a,'計算部分の目印が index.html に見つからない');
const M=new Function('matchMedia',html.slice(a,b)+`
return{PRE,hz,fr,rough,label,spell,count(v){S.v=v;analyse();return[HIT.length,BAD.length]}}`)(()=>({matches:true}));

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
