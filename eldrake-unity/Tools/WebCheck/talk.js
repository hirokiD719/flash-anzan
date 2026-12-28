// 仲間の物語で、人の次に竜が話すところ。t を付けると縦長のスマホ
(async()=>{const tall=process.argv[2]=='t',H=tall?1080*852/393:1920,B=y=>H-(1920-y);const hv=(id,d='')=>({id,level:30,exp:0,weaponLevel:12,awaken:0,dragon:d,bond:200,read:0,charm:0});
const s={version:3,gems:300,coins:20000,mana:20000,playerName:'契約者',heroes:[hv('allen','vulka'),hv('mirei')],dragons:[{id:'vulka',awaken:0}],quests:[1,2,3,4,5,6].map(i=>({id:'q'+i,stars:3,hardStars:0,clears:1})),party:['allen','mirei'],auto:true,muted:true,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2};
const g=await require('./lib.js').start({save:s,vp:tall?{width:393,height:852}:undefined});const n=tall?'t':'';
const tap=async(x,y)=>{const k=g.p.viewportSize().width/1080;await g.p.mouse.move(x*k,y*k);await g.p.mouse.down();await g.step(1);await g.p.mouse.up();await g.step(2)};
await g.step(6);await tap(540,1000);await g.step(30);await tap(660,B(1840));await g.step(24);await tap(160,780);await g.step(24);await tap(176,450);await g.step(30);await g.shot('k_list'+n);await tap(540,B(1360));await g.step(60);
for(let i=0;i<4;i++){await g.step(70);await g.shot('k_'+n+i);await tap(540,B(1000));await g.step(6)}
await g.end()})()
