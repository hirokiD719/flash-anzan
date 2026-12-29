// オープニングの4場面と、新しく始めた人の1話目の会話
(async()=>{const s={version:3,gems:0,coins:1000,mana:1000,heroes:[{id:'allen',level:1,exp:0,weaponLevel:1,awaken:0,dragon:''}],dragons:[],quests:[],party:['allen'],auto:true,muted:true,sawOpening:false,summonOpen:false};
const g=await require('./lib.js').start({save:s});await g.step(6);await g.tap(540,1000);const t=[5.2,5.4,5.0,6.4];for(let i=0;i<4;i++){await g.step(80);await g.shot('op'+i);await g.step(Math.ceil((t[i]-80/30)*30)+4)}await g.end()})()
