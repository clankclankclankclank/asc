const {chromium}=require('playwright-core');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
let p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',console.error);
await p.addInitScript(()=>{let seed=471;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})
await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2]||'../index.html')).href);await p.waitForFunction('last>0');
console.log(await p.evaluate(async()=>{
wave=5;newWave();ready=false;autofire=true;player.inv=100;player.y=cy=250;player.gun=1;
for(let i=0;i<8;i++){summon([0,1,2,4,5,6,1,0][i],450*cos(i*.785),240+300*sin(i*.785),true,true)}
for(let m of mobs){m.hp=m.max=100000;m.speed=8}
let a=[],s={};for(let n of ['renderWorld','waterField','figure','project','hud','update','actor','pose','updatePond']){let old=eval(n);s[n]=0;let proxy=(...args)=>{let t=performance.now();let r=old(...args);s[n]+=performance.now()-t;return r};eval(n+'=proxy')}
let last=performance.now();for(let i=0;i<125;i++){await new Promise(requestAnimationFrame);let t=performance.now();if(i>=25)a.push(t-last);last=t;if(i%12===0)ring(0,320,teal,225,1.8,true);keys={KeyA:i%60<30,KeyD:i%60>=30}}
a.sort((x,y)=>x-y);return [a.reduce((x,y)=>x+y)/100,a[94],a[99],Object.fromEntries(Object.entries(s).map(([k,v])=>[k,+(v/125).toFixed(2)]))]
}));}finally{await b.close()}})()
