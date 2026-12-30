// 1人をじっくり見る画面（立ち絵と、戦闘用の3D）と、キャラストーリーの1話め。 node look.js 仲間のid
(async()=>{const id=process.argv[2];const hv=(id,d='')=>({id,level:50,exp:0,weaponLevel:20,awaken:0,dragon:d,bond:300,read:0,charm:0});
const s={version:3,gems:300,coins:20000,mana:20000,playerName:'契約者',heroes:[hv(id,'vulka')],dragons:[{id:'vulka',awaken:0}],quests:[1,2,3,4,5,6].map(i=>({id:'q'+i,stars:3,hardStars:0,clears:1})),party:[id],auto:true,muted:true,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2};
const g=await require('./lib.js').start({save:s});await g.step(6);await g.tap(540,1000);await g.step(30);await g.shot('l_'+id+'_home');await g.tap(660,1840);await g.step(24);await g.tap(160,980);await g.step(24);await g.tap(170,330);await g.step(24);await g.tap(885,1820);await g.step(40);await g.shot('l_'+id+'_3d');
await g.tap(190,1820);await g.step(24);await g.tap(176,450);await g.step(30);await g.tap(540,1360);await g.step(130);await g.shot('l_'+id+'_talk');await g.end()})()
