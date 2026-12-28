// 物語30話・装備・終わりのない塔・週替わりの強敵（story foes gear hunt deep fight win）と画面の種類（n t i s）
(async()=>{const [w,vpn='n',arg='']=process.argv.slice(2);const day=1085;const hv=(id,l,o={})=>({id,level:l,exp:0,weaponLevel:l>40?20:Math.max(1,l*.4|0),awaken:l>40?3:0,dragon:'',...o});
const ch=(uid,slot,rarity,land,kind,value,plus=0)=>({uid,slot,rarity,land,kind,value,plus});const L=w=='story'?22:50;
const charms=[ch(1,1,5,2,[0,1,2],[18,8,7],7),ch(2,2,4,2,[1,6],[14,3],2),ch(3,0,5,0,[3,0,2],[11,6,9],0),ch(4,1,3,1,[0],[7],0),ch(5,1,4,4,[2,3],[13,4],0),ch(6,1,5,6,[5,0,6],[28,7,5],10),ch(7,2,3,3,[6],[4],0),ch(8,0,3,0,[1],[8],0)];
const n=w=='story'?4:6;const base={version:3,gems:300,coins:48000,mana:20000,pity:0,summons:0,playerName:'契約者',heroes:[hv('allen',L,{dragon:'vulka',arms:1,charm:3}),hv('mirei',L,{arms:6}),hv('fio',L),hv('gald',L)],dragons:[{id:'vulka',awaken:3}],quests:Array.from({length:n},(_,i)=>({id:'q'+(i+1),stars:3,hardStars:0,clears:1})),party:['allen','mirei','fio','gald'],auto:true,muted:false,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2,lastLogin:0,tower:w=='deep'?33:12,charms,charmNo:20};
const vp={n:undefined,t:{width:393,height:852},s:{width:375,height:667}}[vpn];const g=await require('./lib.js').start({save:base,vp});const S=x=>g.shot('m_'+w+vpn+x);const H=vp?vp.height*1080/vp.width:1920,low=y=>g.tap.bind(g,0)&&y+(H-1920);const T=async(x,y,k=24)=>{await g.tap(x,y>950?low(y):y);await g.step(k)};
await g.step(6);await T(540,1000);await T(400,1840);
if(w=='story'){await S(0);await T(20+0*174+85,418);await S(1);await T(540,490+8+232*4+111);await S(2);await T(195,1640);await T(1000,170);await S(3)}
if(w=='foes'){for(let i=0;i<5;i++){await T(20+(i%5)*174+85,418);await T(540,490+8+232*(arg?+arg-1:4)+111,30);await S(i);await T(195,1640)}}
if(w=='gear'){await T(660,1840);await T(160,780);await S(0);await T(177,581);await S(1);await T(952,890);await S(2);await T(740,1225-0,10);await S(3)}
if(w=='hunt'){await T(22+3*260+127,290);await S(0);await T(18+350*2+172,874);await S(1)}
if(w=='deep'){await T(22+2*260+127,290);await S(0)}
// fight 画面 章.話: 会話をとばして、オートで最後まで戦う
if(w=='fight'){const [c,e]=(arg||'1.1').split('.').map(Number);const blind=async(n,dt=.05)=>{await g.p.evaluate('window.__blind=true');await g.step(n,dt);await g.p.evaluate('window.__blind=false')};await T(20+(c-1)*174+85,418);await g.tap(540,490+8+232*(e-1)+111);await g.step(24);await g.tap(720,low(1640));await g.step(14);await S('a');await g.tap(960,90);await g.step(6);
for(let i=0;i<5;i++){await blind([50,130,130,110,110][i]);await g.step(2);await S('b'+i)}for(let i=0;i<40;i++){await blind(100);if(await g.p.evaluate(q=>JSON.parse(localStorage.getItem('eldrake.save')).quests.length>q,n))break}await blind(60);await S('c');await g.tap(960,90);await g.step(60);await S('d')}
if(w=='win'){await T(22+3*260+127,290);await T(18+172,874);await g.tap(720,low(1640));await g.step(30);await S('a');for(let i=0;i<34;i++){await g.p.evaluate('window.__blind=true');await g.step(100,.05);await g.p.evaluate('window.__blind=false');if(await g.p.evaluate(()=>JSON.parse(localStorage.getItem('eldrake.save')).huntWins>0))break}await g.step(110);await S('b');await g.tap(780,1800);await g.step(30);await S('c');console.log(await g.p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eldrake.save'));return JSON.stringify([s.huntWins,s.huntDone,s.huntWeek,s.charms.length,s.gems])}))}
await g.end()})()
