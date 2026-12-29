// 物語の会話。「物語を読む」から読み返す。story.js 章 話 [n|t|s] [とばす行数…]
(async()=>{const [c,e,vpn='n',...stops]=process.argv.slice(2);const vp={n:undefined,t:{width:393,height:852},s:{width:375,height:667}}[vpn];const hv=(id,d='')=>({id,level:40,exp:0,weaponLevel:12,awaken:0,dragon:d,bond:0,read:0,charm:0});
const ids=[1,2,3,4,5,6].flatMap(i=>['','b','c','d','e'].map(x=>'q'+i+x));const s={version:3,gems:300,coins:20000,mana:20000,heroes:[hv('allen','vulka'),hv('mirei'),hv('fio'),hv('gald')],dragons:[{id:'vulka',awaken:0}],quests:ids.map(id=>({id,stars:3,hardStars:0,clears:1})),party:['allen','mirei','fio','gald'],auto:true,muted:true,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2};
const g=await require('./lib.js').start({save:JSON.stringify(s)&&s,vp});const H=vp?vp.height*1080/vp.width:1920,n=`st${c}${e}${vpn}`;
await g.step(6);await g.tap(540,1000);await g.step(24);await g.tap(400,1840+H-1920);await g.step(24);await g.tap(250,400);await g.step(24);await g.tap(20+(c-1)*174+85,520);await g.step(24);await g.tap(540,592+8+232*(e-1)+111);await g.step(24);await g.shot(n+'q');
await g.tap(920,270);await g.step(40);let at=0;const go=async k=>{for(;at<k;at++){await g.tap(540,1100);await g.step(1);await g.tap(540,1100);await g.step(3)}await g.step(80)};
for(const k of stops){await go(+k);await g.shot(n+'_'+k)}await g.end()})()
