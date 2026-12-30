// 画面確認の土台。dist/wwwroot を開き、時間を手で進め、1080x1920 の座標で押し、out/ に撮る
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../WebPreview/dist/wwwroot'),out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});const mt={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm','.json':'application/json','.woff2':'font/woff2'};
exports.start=async(opt={})=>{const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:opt.vp||{width:432,height:768}});const errs=[];p.on('console',m=>{if(m.type()==='error'||/warn/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PE '+e.message));
// 日付は opt.day（2024年1月1日からの日数）で決める。ふだんはイベントのない日。イベントの日は、お年玉も受けとり済みにする
const day=opt.day||1085,shift=new Date(2024,0,1+day,12).getTime()-Date.now();await p.addInitScript(ms=>{const R=Date,now=R.now.bind(R);class D extends R{constructor(...a){a.length?super(...a):super(now()+ms)}static now(){return now()+ms}}globalThis.Date=D},shift);
if(opt.save&&opt.save.loginDay===undefined)opt.save.loginDay=day;if(opt.save&&opt.save.fesGift===undefined&&opt.day){opt.save.fes=opt.save.fes||(day>=1138?'carnival27':day>=1124?'oni27':day>=1110?'snowlight27':'newyear27');opt.save.fesGift=day;opt.save.fesLogin=1}if(opt.save)await p.addInitScript(s=>{localStorage.setItem('eldrake.save',s)},JSON.stringify(opt.save));
await p.goto('http://localhost:'+srv.address().port+'/');try{await p.waitForFunction('window.__all',null,{timeout:40000})}catch(e){console.log('NOTREADY',errs);process.exit(1)}
await p.evaluate(()=>{window.__manual=true});const W=()=>p.viewportSize();
const o={p,b,errs,step:(n,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)window.__step(dt)},[n,dt]),
tap:async(x,y)=>{// 1080x1920基準, 左上原点
 const v=W(),k=Math.min(v.width/1080,v.height/1920),X=v.width/2+(x-540)*k,Y=y*k;await p.mouse.move(X,Y);await p.mouse.down();await o.step(1);await p.mouse.up();await o.step(2)},
shot:async n=>{for(let i=0;i<4;i++){await o.step(1,.001);await p.waitForFunction('!window.__busy()',null,{timeout:60000});}await o.step(1);await p.screenshot({path:path.join(out,n+'.png')})},end:async()=>{console.log('stats',await p.evaluate('window.__stats'));console.log('errors',errs.slice(0,6));await b.close();srv.close()}};return o};
