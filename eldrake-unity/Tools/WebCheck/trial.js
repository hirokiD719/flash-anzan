// 属性の試練と、リーダーの竜の追加スキル。 trial.js [n|s] [a 竜のid] … a を付けると、戦って竜が力を貸す所をつづけて撮る（out/ty_…）
(async()=>{const hv=(id,d='')=>({id,level:50,exp:0,weaponLevel:20,awaken:5,dragon:d,bond:0,read:0,charm:0});const one=[1,2,3,4,5,6].flatMap(i=>(i==6?['b','c','d','e','']:['','b','c','d','e']).map(x=>'q'+i+x));
const vp=process.argv[2]=='s'?{width:375,height:667}:undefined;
const s={version:3,gems:300,coins:20000,mana:20000,heroes:[hv('celes',process.argv[4]||'melvie'),hv('mirei'),hv('kai'),hv('coral'),hv('allen','vulka'),hv('nerine','nidra')],dragons:['vulka','melvie','nidra','zephyr','solaris','miel'].map(id=>({id,awaken:5})),quests:one.map(id=>({id,stars:3,hardStars:0,clears:1})),party:['celes','mirei','kai','coral'],auto:true,muted:true,sawOpening:true,lessonsDone:true,guide:9,summonOpen:true};
const g=await require('./lib.js').start({save:s,vp});const H=vp?vp.height*1080/vp.width:1920,low=y=>y+H-1920;const T=async(x,y,k=24)=>{await g.tap(x,y);await g.step(k)};const n='tr'+(process.argv[2]||'n');
await g.step(6);await T(540,1000);await T(660,low(1840),40);if(!process.argv[3])await g.shot(n+'_party');await T(400,low(1840),30);await T(340,330,40);await T(500,540,40);await T(500,560,50);await g.shot(n+'_q');
if(process.argv[3]){await T(720,low(1640),14);await g.p.evaluate('window.__blind=true');await g.step(70,.05);await g.p.evaluate('window.__blind=false');for(let i=1;i<=16;i++){await g.step(9);await g.shot('ty_'+(process.argv[4]||'')+i)}}
await g.end()})()
