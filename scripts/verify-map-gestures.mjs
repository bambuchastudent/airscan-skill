import fs from 'node:fs/promises';
import fs0 from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
const state=process.argv[2],root=process.argv[3];
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json'};
const srv=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/api/v1/sync-status'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({from:'2026-12-13',to:'2026-12-26',capturedAt:new Date().toISOString()}));}
  if(u.pathname.startsWith('/api/v1/')){const r=await fetch('http://127.0.0.1:19480'+u.pathname+u.search);res.writeHead(r.status,{'content-type':r.headers.get('content-type')||'application/json'});return res.end(await r.text());}
  if(!/^\/airscan-(?:map|day)\/[a-z0-9.-]+$/.test(u.pathname)){res.writeHead(404);return res.end();}
  const f=path.join(root,u.pathname.slice(1));res.setHeader('content-type',types[path.extname(f)]||'text/plain');res.end(await fs.readFile(f));
 }catch(e){if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const chrome=spawn(process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+state+'/browser','--no-first-run','--no-default-browser-check','--disable-background-networking','about:blank'],{stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let file=state+'/browser/DevToolsActivePort';for(let i=0;i<60&&!fs0.existsSync(file);i++)await wait(100);
 const port=(await fs.readFile(file,'utf8')).split('\n')[0];
 const tab=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true});});
 let id=0;const m=new Map();const call=(method,params={})=>new Promise((ok,fail)=>{const i=++id;m.set(i,[ok,fail]);ws.send(JSON.stringify({id:i,method,params}));});
 ws.addEventListener('message',e=>{const x=JSON.parse(e.data);if(x.method==='Runtime.exceptionThrown') console.log('browser exception',x.params.exceptionDetails.exception?.description);if(m.has(x.id)){const [ok,fail]=m.get(x.id);m.delete(x.id);x.error?fail(Error(x.error.message)):ok(x.result);}});
 const ev=async expression=>{const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text);return x.result.value;};
 await call('Runtime.enable');
 const until=async e=>{for(let i=0;i<100;i++){if(await ev(e))return;await wait(40);}throw Error('Not ready: '+e+' '+await ev('document.body?.innerText.slice(0,800)')+' camera='+await ev('typeof window.AirScanMapCamera'));};
 const capture=async (name)=>{const p=await call('Page.captureScreenshot',{format:'png'});await fs.writeFile(state+'/'+name+'.png',Buffer.from(p.data,'base64'));};
 const url='http://127.0.0.1:'+srv.address().port+'/airscan-map/index.html?day=2026-12-17';
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await call('Page.navigate',{url});
 await until('document.querySelectorAll("#destinations li").length>20 && !!window.AirScanMapCamera');
 assert(await ev('document.documentElement.scrollWidth===innerWidth'),'mobile page horizontally overflows'); 
 await capture('mobile-home');
 const box1=await ev('document.getElementById("map").getAttribute("viewBox")');
 await ev('document.getElementById("map-zoom-in").click()');
 assert.notEqual(await ev('document.getElementById("map").getAttribute("viewBox")'),box1);
 await ev('document.getElementById("map-reset").click()');
 const frame=await ev('(()=>{const r=document.getElementById("map").getBoundingClientRect();return {x:r.x+r.width*.45,y:r.y+r.height*.5}})()');
 const touch=(type,pts)=>call('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});
 await touch('touchStart',[[frame.x-25,frame.y,0],[frame.x+25,frame.y,1]]);
 await touch('touchMove',[[frame.x-56,frame.y-5,0],[frame.x+56,frame.y+5,1]]);
 await touch('touchEnd',[]);
 assert.notEqual(await ev('document.getElementById("map").getAttribute("viewBox")'),box1,'pinch did not zoom');
 const beforePan=await ev('document.getElementById("map").getAttribute("viewBox")');
 await touch('touchStart',[[frame.x,frame.y,0]]);
 await touch('touchMove',[[frame.x+45,frame.y+20,0]]);
 await touch('touchEnd',[]);
 const afterPan=await ev('document.getElementById("map").getAttribute("viewBox")');
 assert.notEqual(beforePan,afterPan,'drag did not pan');
 assert(await ev('document.getElementById("map-detail").hidden'),'gesture accidentally selected a flight');
 await ev('document.getElementById("map-reset").click()');
 const n=await ev('(()=>{let f=document.getElementById("filter");f.value="Бильбао";f.dispatchEvent(new Event("input"));return document.querySelectorAll("#quick-routes button").length;})()');
 assert.equal(n,1);
 await ev('document.querySelector("#quick-routes button").click()');
 await until('document.getElementById("map-detail-body").textContent.includes("VLG1715") && /40\\s*€/.test(document.getElementById("map-detail-body").textContent)');
 await ev('(()=>{const el=document.querySelector("#map-detail select");el.value="3";el.dispatchEvent(new Event("change"))})()');
 await until('/23\\s*€/.test(document.getElementById("map-detail-body").textContent)');
 await capture('mobile-card');
 const urlBefore=await ev('location.href');
 await ev('document.querySelector("#map-detail .panel-control").click()');
 await until('document.querySelectorAll("#map-detail-body li").length===56');
 assert.equal(await ev('location.href'),urlBefore);
 await fs.writeFile(state+'/passenger.txt',await ev('document.querySelector("main").innerText.split("\\n").slice(0,39).join("\\n")'));
 await call('Emulation.setTouchEmulationEnabled',{enabled:false});
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url});await until('document.querySelectorAll("#destinations li").length>20');
 await capture('desktop-home');
 console.log('PASS real Chromium: 390px mobile with pinch, pan, no accidental click, Cyrillic quick result, inline fares ±3, onward in-place; 1366px desktop. Screenshots '+state);
}finally{ws?.close();chrome.kill();srv.close();}
