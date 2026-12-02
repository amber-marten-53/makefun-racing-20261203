import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

globalThis.window={};
for(const file of ['tracks.js','physics.js'])vm.runInThisContext(readFileSync(new URL('../game/'+file,import.meta.url),'utf8'));
const B=window.Brine,report=[];
for(let t=0;t<2;t++)for(let c=0;c<3;c++){
  const r=B.createRace(t,c);r.phase='countdown';
  for(let i=0;i<430;i++)B.stepRace(r,{},1/120,true);
  assert.equal(r.clock,0,'Grid must hold until lights out');
  let count=0,boostFrames=0,driftFrames=0,lapEvents=0;
  for(;count<120*150&&r.phase!=='finished';count++){
    B.stepRace(r,{},1/120,true);
    if(r.player.boost)boostFrames++;if(r.player.drift>.1)driftFrames++;
    lapEvents+=r.events.filter(e=>e.type==='lap'&&e.car===0).length;
    assert.ok(Number.isFinite(r.player.x)&&Number.isFinite(r.player.y));
  }
  assert.equal(r.phase,'finished','All car / circuit pairings must finish');
  assert.equal(r.player.lap,3);assert.equal(lapEvents,3);assert.equal(r.player.lapTimes.length,3);
  assert.ok(r.player.lapTimes.every(n=>n>8));assert.ok(boostFrames>0);assert.ok(driftFrames>0);
  assert.ok(r.player.driftTotal>0,'Drifting must genuinely recharge the cell');
  assert.ok(r.player.charge>=0&&r.player.charge<=1);
  report.push({circuit:r.track.name,car:r.player.spec.name,time:+r.clock.toFixed(3),rank:r.rank,laps:r.player.lapTimes.map(n=>+n.toFixed(3)),driftFrames,boostFrames});
}
const reverse=B.createRace();reverse.phase='racing';
for(let i=0;i<120*6;i++)B.stepRace(reverse,{steer:0,throttle:0,brake:1,drift:false,boost:false});
assert.equal(reverse.player.lap,0,'Reversing across the line cannot award a lap');
const recovery=B.createRace();recovery.phase='racing';recovery.player.distance=480;recovery.player.x=900;recovery.player.y=900;
B.recoverCar(recovery,recovery.player);assert.equal(recovery.player.distance,480);assert.ok(recovery.track.nearest(recovery.player.x,recovery.player.y).distance<5);
const a=B.createRace(),b=B.createRace();a.phase=b.phase='racing';
for(let i=0;i<1000;i++){B.stepRace(a,{},1/120,true);B.stepRace(b,{},1/120,true);}
assert.deepEqual(a.player,b.player,'Same fixed-step inputs must produce identical vehicle state');
console.log(JSON.stringify({status:'PASS',pairings:report,reverseGate:'PASS',recovery:'PASS',deterministicSimulation:'PASS'},null,2));
