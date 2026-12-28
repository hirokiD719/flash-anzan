// 話をクリアしたあとの画面。node gateopen.js n|t [q1]
// ふつうは第2章（仲間が加わる・竜門がひらく・クリア）、q1 は第1章（竜との契約・クリア）。o_<n|t><2か1><0〜7>.png
(async()=>{const n=process.argv[2]||'n',q1=process.argv[3]=='q1',vp=n=='t'?{width:393,height:852}:undefined,lv=q1?40:60;const hv=(id,d='')=>({id,level:lv,exp:0,weaponLevel:lv>>1,awaken:0,dragon:d});
const save=q1?{heroes:[hv('allen')],dragons:[],quests:[],party:['allen'],guide:0}:{heroes:[hv('allen','vulka'),hv('mirei'),hv('fio')],dragons:[{id:'vulka',awaken:0}],quests:['q1','q1b','q1c','q1d','q1e'].map(id=>({id,stars:3,hardStars:0,clears:1})),party:['allen','mirei','fio'],guide:1};
const g=await require('./lib.js').start({vp,save:Object.assign({version:3,gems:0,coins:1000,mana:1000,pity:0,summons:0,playerName:'契約者',auto:true,muted:true,sawOpening:true,summonOpen:false,lessonsDone:true,lastLogin:0},save)});
const T0=Date.now(),H=vp?vp.height*1080/vp.width:1920,low=(x,y)=>g.tap(x,y+H-1920),S=k=>g.shot('o_'+n+(q1?1:2)+k);const bl=async n=>{await g.p.evaluate('window.__blind=true');await g.step(n,.1);await g.p.evaluate('window.__blind=false')};
const num=()=>g.p.evaluate(()=>JSON.parse(localStorage.getItem('eldrake.save')).quests.reduce((a,q)=>a+q.clears,0)),N=await num();
await g.step(6);await g.tap(540,1000);await g.step(24);await low(540,1655);await g.step(24);await low(720,1640);await g.step(40);await S(0);await g.tap(960,90);await g.step(10);await S(1);if(q1){await low(540,1690);await g.step(20)}
let i=0;for(;i<40&&await num()==N&&Date.now()-T0<70000;i++){await bl(40);if(q1&&i==10){for(let k=0;k<16;k++){await low(540,1500);await bl(4)}await g.tap(845,70)}}console.log('clear',await num()>N,i);await g.step(10);await S(2);await g.tap(960,90);await g.step(24);
for(let k=3;k<8;k++){await S(k);await low(540,1690);await g.step(24)}await g.end()})()
