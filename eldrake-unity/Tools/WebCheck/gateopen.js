// 第2章をクリアして、竜門がひらく画面（o_n2〜5）
(async()=>{const vp=process.argv[2]=='t'?{width:393,height:852}:undefined;const hv=(id,d='')=>({id,level:60,exp:0,weaponLevel:30,awaken:3,dragon:d});
const g=await require('./lib.js').start({vp,save:{version:3,gems:0,coins:1000,mana:1000,pity:0,summons:0,playerName:'契約者',heroes:[hv('allen','vulka'),hv('mirei'),hv('fio')],dragons:[{id:'vulka',awaken:0}],quests:['q1','q1b','q1c','q1d','q1e'].map(id=>({id,stars:3,hardStars:0,clears:1})),party:['allen','mirei','fio'],auto:true,muted:true,sawOpening:true,summonOpen:false,lessonsDone:true,guide:1,lastLogin:0}});
const T0=Date.now(),n=process.argv[2]||'n';const bl=async n=>{await g.p.evaluate('window.__blind=true');await g.step(n,.1);await g.p.evaluate('window.__blind=false')};const open=()=>g.p.evaluate(()=>JSON.parse(localStorage.getItem('eldrake.save')).summonOpen);
await g.step(6);await g.tap(540,1000);await g.step(24);await g.tap(540,1655);await g.step(24);await g.shot('o_q');await g.tap(720,1640);await g.step(40);await g.shot('o_'+n+'0');
if(true){await g.tap(960,90);await g.step(10)}await g.shot('o_'+n+'1');
let i=0;for(;i<40&&!await open()&&Date.now()-T0<75000;i++)await bl(40);console.log('open',await open(),i);await g.step(10);
await g.shot('o_'+n+2);await g.tap(960,90);await g.step(24);await g.shot('o_'+n+3);await g.tap(540,1690);await g.step(24);await g.shot('o_'+n+4);await g.tap(540,1690);await g.step(24);await g.shot('o_'+n+5);await g.end()})()
