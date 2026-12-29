// 技・攻撃のエフェクトを撮る。 node spark.js リーダー [竜=なし] [画面 n t] [章=6] ／ 技の出る瞬間を細かく写し、出ている数も調べる
(async()=>{const [who='shion',dr='',vpn='n',ch='6',n='40',lv='20',wait='420']=process.argv.slice(2);const ids=[who,...['mirei','fio','gald','allen'].filter(x=>x!=who)].slice(0,4);
const save={version:3,gems:0,coins:0,mana:0,playerName:'契約者',heroes:ids.map(id=>({id,level:+lv,exp:0,weaponLevel:5,awaken:3,dragon:id==who?dr:''})),dragons:dr?[{id:dr,awaken:3}]:[],quests:[1,2,3,4,5,6].map(i=>({id:'q'+i,stars:3,hardStars:0,clears:1})),party:ids,auto:true,muted:false,sawOpening:true,summonOpen:true,lessonsDone:true,guide:2};
const vp=vpn=='t'?{width:393,height:852}:undefined;const g=await require('./lib.js').start({save,vp});const said=[];g.p.on('response',r=>{const m=/voice\/(\w+)/.exec(r.url());if(m)said.push(m[1]+(r.ok()?'':'×'))});const H=vp?vp.height*1080/vp.width:1920,T=async(x,y,k=24)=>{await g.tap(x,y>950?y+H-1920:y);await g.step(k)};
const blind=async(n,dt=.05)=>{await g.p.evaluate('window.__blind=true');await g.step(n,dt);await g.p.evaluate('window.__blind=false')};
await g.step(6);await T(540,1000);await T(400,1840);if('hc'.includes(ch)){await T(750,290);await T(190,874);await T(720,1640,20)}else{await T(20+(ch-1)*174+85,418);await T(540,609);await T(720,1640,20)}if(ch>'1'&&!'hc'.includes(ch))await g.tap(960,90);await g.step(4);
const L=async(tag,k,d)=>{for(let i=0;i<k;i++){await g.step(d);await g.shot('fx_'+who+dr+'_'+tag+i)}};
await blind(+n);
if(ch=='c'){const v=g.p.viewportSize();for(let k=0;k<2;k++){await g.p.mouse.move(v.width/2,v.height*.55);await g.p.mouse.down();await blind(22);await g.shot('fx_'+who+'_c'+k+'0');await g.p.mouse.up();for(let i=1;i<5;i++){await g.step(3);await g.shot('fx_'+who+'_c'+k+i)}await blind(30)}console.log('声',said.join(' '));await g.end();return}
for(let i=0;i<(dr?1:14);i++){await g.tap(960,i%8<5?1545:1335);await g.step(4);await g.shot('fx_'+who+dr+'_'+String(i).padStart(2,'0'))}
if(dr){await blind(+wait);await g.tap(930,1780);await L('d',5,5);await blind(24);await L('e',6,4)}
console.log('声',said.join(' '));await g.end()})()
