// 期間限定イベントの画面。 node fes.js home|gift|hub|shop|gate|quest|end|fight|top（絶級） [n|t|s] [day]（1096〜 謹賀新年、1110〜 雪灯りの祭典、1124〜 鬼灯りの節分祭、1138〜 チョコと花のカーニバル）
(async()=>{const [w='home',vpn='n',d='1098']=process.argv.slice(2);const hv=(id,o={})=>({id,level:50,exp:0,weaponLevel:20,awaken:3,dragon:'',...o});const vp={n:undefined,t:{width:393,height:852},s:{width:375,height:667}}[vpn];
const n3=+d>=1138?3:+d>=1124?2:+d>=1110?1:0,fid=['newyear27-','snowlight27-','oni27-','carnival27-'][n3];const own=w=='fight'||w=='top'?[['amane','shishiri','mei','allen'],['sylvie','lumie','cocotte','allen'],['kureha','momoha','komame','allen'],['rosetta','gateau','celes','allen']][n3]:['allen','mirei','fio','gald'];const save={version:3,gems:6000,coins:48000,mana:20000,summons:5,tama:w=='shop'?1240:80,bought:w=='shop'?[1,3,0,10]:[],heroes:[...new Set([...own,'celes'])].map((id,i)=>hv(id,i?{}:{dragon:n3>2?'miel':'vulka'})),dragons:[{id:'vulka',awaken:3}].concat(n3>2?[{id:'miel',awaken:2}]:[]),quests:Array.from({length:6},(_,i)=>({id:'q'+(i+1),stars:3,hardStars:0,clears:1})).concat(w=='fight'||w=='top'?[1,2,3,4].slice(0,w=='top'?4:1).map(i=>({id:fid+i,stars:2,hardStars:0,clears:1})):[]),party:own,auto:true,muted:false,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2,tower:12};
if(w=='gift')save.fesGift=0,save.fes='';const g=await require('./lib.js').start({save,vp,day:+d});const S=x=>g.shot('f_'+['','y','o','c'][n3]+w+vpn+x);const H=vp?vp.height*1080/vp.width:1920;const T=async(x,y,k=26)=>{await g.tap(x,y>950?y+(H-1920):y);await g.step(k)};
await g.step(6);await T(540,1000,40);await S(0);const hub=()=>T(300,1185,40);
if(w=='gift'){await T(540,1395-(H-1920)/2,40);await S(1)}
if(w=='hub'||w=='shop'||w=='quest'||w=='fight'||w=='top'){await hub();await S(1)}
if(w=='shop'){await T(280,1655);await S(2);await T(920,470);await S(3)}
if(w=='gate'){await T(920,1840,40);await S(1);await T(770,1560,90);await S(2);await g.step(60);await g.step(60);await S(3)}
if(w=='quest'){await T(540,1000,40);await S(2);await T(720,1640,40);await S(3)}
if(w=='top'){await T(540,1505,40);await S(2);await T(720,1640,60);await S('a');for(let i=0;i<10;i++){await g.p.evaluate('window.__blind=true');await g.step(40,.05);await g.p.evaluate('window.__blind=false');await g.step(1);await S('b'+i)}}
if(w=='fight'){await T(540,1255,40);await S(2);await T(720,1640,60);await S('a');for(let i=0;i<14;i++){await g.p.evaluate('window.__blind=true');await g.step(60,.05);await g.p.evaluate('window.__blind=false');await g.step(1);await S('b'+i)}}
await g.end()})()
