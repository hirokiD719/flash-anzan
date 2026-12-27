// 仲間が加わる画面（a b c）
(async()=>{const w=process.argv[2];const hv=(id,l,d='')=>({id,level:l,exp:0,weaponLevel:Math.max(1,l>>1),awaken:0,dragon:d});
const base={version:2,gems:0,coins:1000,mana:1000,pity:0,summons:0,playerName:'契約者',heroes:[hv('allen',1,'vulka')],dragons:[{id:'vulka',awaken:0}],quests:[],party:['allen'],auto:true,muted:false,sawOpening:true,summonOpen:false,lastLogin:0};
if(w!='a')base.sum=0;delete base.sum;if(w=='b'){base.heroes=[hv('allen',40,'vulka'),hv('mirei',40)];base.party=['allen','mirei'];}
if(w=='c'){base.heroes=[hv('allen',40,'vulka'),hv('mirei',40),hv('fio',40)];base.party=['allen','mirei','fio'];base.quests=[{id:'q1',stars:3,hardStars:0,clears:1}]}
const g=await require('./lib.js').start({save:base});const bl=async n=>{await g.p.evaluate('window.__blind=true');await g.step(n,.1);await g.p.evaluate('window.__blind=false')};
await g.step(6);await g.tap(540,1000);await g.step(24);
if(w=='a'){await g.shot('s_home');await g.tap(930,1840);await g.step(6);await g.shot('s_lock');await g.tap(660,1840);await g.step(24);await g.shot('s_party');await g.tap(400,1840);await g.step(24)}else{await g.tap(400,1840);await g.step(24)}
await g.tap(540,357+(w=='c'?232:0));await g.step(20);if(w=='a')await g.shot('s_quest');await g.tap(720,1640);await g.step(40);
if(w=='a'){await g.tap(540,900);await g.step(2);await g.tap(540,900);await g.step(50);await g.shot('s_talk');await g.tap(960,90);await g.step(30);await g.shot('s_join1');await g.tap(540,1690);await bl(30);await g.step(4);await g.shot('s_bt')}
else{if(w=='c')await g.step(20),await g.shot('s_talk2');await g.tap(960,90);await bl(600);await g.step(4);await g.shot('s_'+w+'0');await g.tap(960,90);await g.step(30);await g.shot('s_'+w+'1');await g.tap(540,1690);await g.step(40);await g.shot('s_'+w+'2');if(w=='c'){await g.tap(540,1690);await g.step(50);await g.shot('s_c3')}}
await g.end()})()
