// 仲間の札のイラスト（p）、声の設定（v）、戦闘で鳴る声（b）、ヴァルド戦（k）。鳴った声の名前を順に出す
(async()=>{const w=process.argv[2];const hv=(id,l,d='')=>({id,level:l,exp:0,weaponLevel:Math.min(20,l*.4|0)||1,awaken:0,dragon:d});const L=w=='k'?48:20;
const ids=['allen','mirei','fio','gald','riese','toto','igna','nox','valerie','celes','luxia','shion'];
const base={version:3,gems:300,coins:20000,mana:20000,playerName:'契約者',heroes:ids.map((x,i)=>hv(x,L,i?'':'vulka')),dragons:[{id:'vulka',awaken:0}],quests:Array.from({length:w=='k'?6:4},(_,i)=>({id:'q'+(i+1),stars:3,hardStars:0,clears:1})),party:w=='b'?['allen','mirei','fio','gald']:['allen','nox','valerie','celes'],auto:true,muted:false,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2,tower:w=='k'?24:0};
if(w=='o')base.voiceOff=true; // 声をオフにしたセーブ
const g=await require('./lib.js').start({save:base});const p=g.p;const S=n=>g.shot('v_'+w+n);
// 声のファイルが鳴り始めた順を記録する
const log=()=>p.evaluate(()=>window.__said||[]);
await p.evaluate(()=>{window.__said=[];const len=new Map(),f=window.fetch;window.fetch=async(...a)=>{const r=await f(...a);const m=/voice\/(\w+)\.mp3/.exec(String(a[0]));if(m){if(!r.ok)window.__said.push('ない:'+m[1]);const ab=r.arrayBuffer.bind(r);r.arrayBuffer=async()=>{const d=await ab();len.set(d,m[1]);return d}}return r};
const D=BaseAudioContext.prototype.decodeAudioData;BaseAudioContext.prototype.decodeAudioData=function(d,ok,ng){const n=len.get(d);return D.call(this,d,b=>{if(n)b.__n=n;ok&&ok(b)},ng)};const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&this.buffer.__n)window.__said.push(this.buffer.__n);return st.apply(this,a)}});
const save=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eldrake.save'));return [s.voiceOff,s.voiceDown,s.muted]});
await g.step(6);await g.tap(540,1000);await g.step(24);await p.waitForTimeout(300);
if(w=='p'){await S(0);await g.tap(660,1840);await g.step(30);await S(1);await g.tap(400,1840);await g.step(20);await g.tap(540,700);await g.step(24);await S(2)}
if(w=='v'){await g.tap(996,176);await g.step(10);await S(0);const y0=960-635;await g.tap(488,y0+568);await g.step(6);await g.tap(488,y0+568);await g.step(6);await S(1);console.log('小さく2回',await save());await g.tap(808,y0+568);await g.step(6);console.log('大きく1回',await save());await g.tap(540,y0+428);await g.step(6);await S(2);console.log('オフ',await save());const n=(await log()).length;await g.tap(540,y0+1140);await g.step(10);await g.tap(130,1840);await g.step(900);await p.waitForTimeout(300);console.log('オフの間に鳴った数',(await log()).length-n)}
if(w=='b'||w=='k'||w=='o'){await g.tap(w=='k'||w=='o'?400:540,w=='k'||w=='o'?1840:1600);await g.step(20);if(w=='k'){await g.tap(880,300);await g.step(24)}if(w=='o'){await g.tap(540,500);await g.step(24)}await g.tap(720,1640);await g.step(40);if(w=='b'){await g.tap(960,90);await g.step(20)}await S(0);
 for(let i=0;i<(w=='o'?40:110);i++){await p.evaluate('window.__blind=true');await g.step(12,.1);await p.evaluate('window.__blind=false');await p.waitForTimeout(25);if(w=='b'&&i%12==5)await g.tap(930,1780);if(i==20)await S(1)}await g.step(40);await S(2)}
await p.waitForTimeout(300);const s=await log();console.log(s.length,'回',s.join(' '));await g.end()})()
