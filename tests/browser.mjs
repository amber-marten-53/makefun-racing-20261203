import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url));
const browser=spawn('/usr/bin/chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--no-first-run','--no-default-browser-check','--disable-breakpad','--remote-debugging-port=0','--user-data-dir=/tmp/brine-vector-chromium-'+process.pid,'--window-size=1280,800','--hide-scrollbars','about:blank'],{stdio:['ignore','ignore','pipe']});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
  const address=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(new Error('Chromium startup timed out')),15000);browser.stderr.on('data',chunk=>{log+=chunk;const found=log.match(/DevTools listening on (ws:\/\/\S+)/);if(found){clearTimeout(timer);resolve(found[1]);}});browser.on('error',reject);});
  socket=new WebSocket(address);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let serial=0;const pending=new Map(),errors=[],remoteRequests=[];
  socket.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}}else{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))remoteRequests.push(m.params.request.url);}};
  function call(method,params={},sessionId){const id=++serial;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(new Error('CDP timeout: '+method));}},10000).unref();});}
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const tab=(method,params={})=>call(method,params,sessionId);
  const evaluate=async expression=>{const r=await tab('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  await tab('Runtime.enable');await tab('Page.enable');await tab('Network.enable');
  await tab('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  async function open(query=''){
    await tab('Page.navigate',{url:pathToFileURL(root+'game/index.html').href+query});
    for(let i=0;i<100;i++){await delay(40);if(await evaluate('Boolean(window.Brine && Brine.inspect)'))break;}
    assert.ok(await evaluate('Boolean(window.Brine && Brine.inspect)'),'Game must load as local files');await delay(100);
  }
  async function key(code,type='keyDown'){await tab('Input.dispatchKeyEvent',{type,code,key:({Enter:'Enter',KeyW:'w',KeyS:'s',KeyD:'d',KeyP:'p',KeyR:'r',KeyM:'m',KeyC:'c',Space:' '})[code]||code});}
  await open();assert.equal((await evaluate('Brine.inspect()')).phase,'garage');
  await key('Enter');await key('Enter','keyUp');assert.equal((await evaluate('Brine.inspect()')).phase,'countdown');
  await delay(3900);await key('KeyW');await delay(1600);await key('KeyW','keyUp');
  const accelerated=await evaluate('Brine.inspect()');assert.ok(accelerated.player.speed>100,'W must accelerate the actual browser simulation');
  await key('KeyD');await delay(350);await key('KeyD','keyUp');
  await key('KeyP');await key('KeyP','keyUp');const paused=await evaluate('Brine.inspect()');await delay(250);assert.equal((await evaluate('Brine.inspect()')).clock,paused.clock,'Pause must freeze race time');
  await key('KeyP');await key('KeyP','keyUp');await key('KeyR');await key('KeyR','keyUp');assert.ok(Math.abs((await evaluate('Brine.inspect()')).player.speed)<30);
  await key('KeyM');await key('KeyM','keyUp');assert.equal(await evaluate('document.getElementById("sound").textContent'),'SOUND ON');await key('KeyM');await key('KeyM','keyUp');
  await evaluate('document.getElementById("exit").click()');
  await evaluate('document.getElementById("mouse-drive").click();document.getElementById("start").click()');await delay(3900);
  await tab('Input.dispatchMouseEvent',{type:'mouseMoved',x:730,y:550});await tab('Input.dispatchMouseEvent',{type:'mousePressed',x:730,y:550,button:'left',clickCount:1});await delay(1100);await tab('Input.dispatchMouseEvent',{type:'mouseReleased',x:730,y:550,button:'left',clickCount:1});assert.ok((await evaluate('Brine.inspect()')).player.speed>60,'Mouse throttle must drive');
  mkdirSync(root+'screenshots',{recursive:true});
  const photographs=[['1-salt-crown.jpg','?shot=play'],['2-drift-charge.jpg','?shot=drift'],['3-glass-final.jpg','?track=1&shot=final'],['4-classification.jpg','?shot=end']];
  const scenes=[];
  for(const [name,query] of photographs){
    await open(query);const state=await evaluate('Brine.inspect()');
    if(name.startsWith('2'))assert.ok(state.player.lap>=1&&state.player.drift>.3,'Drift image must come from a real charged slide');
    if(name.startsWith('3'))assert.equal(state.player.lap,2,'Final lap image must genuinely reach lap three');
    if(name.startsWith('4')){assert.equal(state.phase,'finished');assert.equal(state.player.lapTimes.length,3);assert.equal(await evaluate('document.getElementById("finish-screen").classList.contains("hidden")'),false);}
    const image=await tab('Page.captureScreenshot',{format:'jpeg',quality:86,fromSurface:true,captureBeyondViewport:false});
    const buffer=Buffer.from(image.data,'base64');assert.ok(buffer.length<=262144,'Screenshot must stay inside kit size cap');writeFileSync(root+'screenshots/'+name,buffer);
    scenes.push({file:name,bytes:buffer.length,state});
  }
  await tab('Emulation.setDeviceMetricsOverride',{width:1024,height:768,deviceScaleFactor:1,mobile:false});await open();assert.equal(await evaluate('document.documentElement.scrollWidth'),1024);
  await tab('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await open('?shot=play');assert.equal(await evaluate('document.documentElement.scrollWidth'),1440);
  assert.deepEqual(errors,[],'Browser must have no exceptions or console errors');assert.deepEqual(remoteRequests,[],'Game must not request any HTTP/S resources');
  const report={status:'PASS',browser:'Chromium 154',entry:'file:// game/index.html',keyboard:'accelerate / steer / pause / recover / sound',mouse:'steer / throttle',viewports:['1280x800','1024x768','1440x900'],errors,remoteRequests,scenes};
  mkdirSync(root+'validation',{recursive:true});writeFileSync(root+'validation/browser.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{if(socket)socket.close();browser.kill('SIGTERM');}
