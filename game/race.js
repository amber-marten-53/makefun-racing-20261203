/* Browser controller. Classic scripts deliberately keep file:// launch fully offline. */
(function (B) {
  'use strict';
  const $=id=>document.getElementById(id),keys=new Set(),renderer=B.createRenderer($('race')),sound=B.createSound();
  const query=new URLSearchParams(location.search);
  let chosenCar=0,chosenTrack=query.get('track')==='1'?1:0,race=B.createRace(chosenTrack,chosenCar);
  let lastFrame=0,accumulator=0,uiClock=0,resultShown=false,frozen=false,mouseMode=false,mouse={x:0,y:0,left:false,right:false},storedBest={};
  try{storedBest=JSON.parse(localStorage.getItem('brine-vector-records')||'{}');}catch{storedBest={};}
  const nodes={position:$('position'),clock:$('clock'),lap:$('lap'),speed:$('speed'),gear:$('gear'),charge:$('charge'),best:$('best'),last:$('last'),state:$('drive-state'),callout:$('callout'),count:$('countdown')};
  function makeChoices(){
    $('car-choices').replaceChildren();B.cars.forEach((c,i)=>{const b=document.createElement('button');b.className=i===chosenCar?'active':'';b.innerHTML='<i class="car-swatch" style="background:'+c.color+'"></i>'+c.name+'<small>'+c.description+'</small>';b.onclick=()=>{chosenCar=i;race=B.createRace(chosenTrack,chosenCar);makeChoices();};$('car-choices').append(b);});
    $('track-choices').replaceChildren();B.trackPlans.forEach((t,i)=>{const b=document.createElement('button');b.className=i===chosenTrack?'active':'';b.innerHTML=t.name+'<small>'+t.description+'</small>';b.onclick=()=>{chosenTrack=i;race=B.createRace(chosenTrack,chosenCar);makeChoices();};$('track-choices').append(b);});
    $('event-name').textContent=race.track.name+' / '+race.track.subtitle;
  }
  function start(){
    race=B.createRace(chosenTrack,chosenCar);race.phase='countdown';resultShown=false;frozen=false;accumulator=0;keys.clear();
    $('garage').classList.add('hidden');$('finish-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');
    $('event-name').textContent=race.track.name+' / '+race.track.subtitle;
    sound.tone(220,.12);updateUI();
  }
  function garage(){
    race=B.createRace(chosenTrack,chosenCar);frozen=false;resultShown=false;keys.clear();mouse.left=mouse.right=false;
    $('garage').classList.remove('hidden');$('finish-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');makeChoices();updateUI();
  }
  let previousPhase='racing';
  function pause(){
    if(race.phase==='paused'){race.phase=previousPhase;$('pause-screen').classList.add('hidden');}
    else if(race.phase==='racing'||race.phase==='countdown'){previousPhase=race.phase;race.phase='paused';keys.clear();mouse.left=mouse.right=false;$('pause-screen').classList.remove('hidden');}
    sound.update(race);
  }
  function toggleSound(){$('sound').textContent=sound.toggle()?'SOUND ON':'SOUND OFF';}
  function input(){
    const p=race.player;
    let steer=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);
    let throttle=keys.has('ArrowUp')||keys.has('KeyW')?1:0,brake=keys.has('ArrowDown')||keys.has('KeyS')?1:0;
    if(mouseMode){const target=renderer.pointerWorld(mouse.x,mouse.y,race),a=Math.atan2(target.y-p.y,target.x-p.x);if(Math.hypot(target.x-p.x,target.y-p.y)>25)steer=B.clamp(B.angle(a-p.a)*2,-1,1);throttle=mouse.left?1:throttle;brake=mouse.right?1:brake;}
    return{steer,throttle,brake,drift:keys.has('Space'),boost:keys.has('ShiftLeft')||keys.has('ShiftRight')};
  }
  function showResults(){
    if(resultShown)return;resultShown=true;
    const p=race.player,position=race.finishOrder.indexOf(0)+1,key=chosenTrack+'-'+chosenCar;
    const previous=storedBest[key]||Infinity,record=p.finishTime<previous;
    if(record){storedBest[key]=p.finishTime;try{localStorage.setItem('brine-vector-records',JSON.stringify(storedBest));}catch{}}
    $('result-title').textContent=position===1?'THE SALT IS YOURS.':'LINE CROSSED.';
    $('result-subtitle').textContent='P'+position+' / 6 · '+race.track.name+' · '+p.spec.name+(record?' · PERSONAL RECORD':' · RECORD '+B.formatTime(previous));
    $('result-time').textContent=B.formatTime(p.finishTime);$('result-best').textContent=B.formatTime(p.best);$('result-drift').textContent=Math.round(p.driftTotal*100)+'%';
    const finished=race.finishOrder.map(id=>race.racers[id]);const unfinished=race.racers.filter(c=>!c.finished).sort((a,b)=>b.distance-a.distance);const order=[...finished,...unfinished];
    $('results').replaceChildren();order.forEach((c,i)=>{const row=document.createElement('div');row.className=c.id===0?'you':'';const status=c.finished?B.formatTime(c.finishTime):'RUNNING · LAP '+Math.min(3,c.lap+1);row.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span><span style="color:'+c.color+'">'+c.name+'</span><b>'+status+'</b>';$('results').append(row);});
    $('finish-screen').classList.remove('hidden');sound.tone(880,.35);
  }
  function updateUI(){
    const p=race.player,active=race.phase!=='garage';
    const order=[...race.racers].sort((a,b)=>(a.finished&&b.finished)?a.finishTime-b.finishTime:b.distance-a.distance);
    $('standings').replaceChildren();order.forEach((c,i)=>{const row=document.createElement('div');row.className=c.id===0?'you':'';const gap=c.id===0?'YOU':c.finished?'FLAG':Math.abs(c.distance-p.distance)<12?'BATTLE':(c.distance>p.distance?'−':'+')+(Math.abs(c.distance-p.distance)/230).toFixed(1);row.innerHTML='<span class="rank">'+String(i+1).padStart(2,'0')+'</span><i class="driver-color" style="background:'+c.color+'"></i><span>'+c.name+'</span><span class="driver-gap">'+gap+'</span>';$('standings').append(row);});
    nodes.position.textContent=String(order.indexOf(p)+1).padStart(2,'0');nodes.clock.textContent=B.formatTime(race.clock);nodes.lap.innerHTML=String(Math.min(3,p.lap+1)).padStart(2,'0')+'<span> / 03</span>';
    const kmh=Math.round(Math.abs(p.speed)*.72);nodes.speed.textContent=String(kmh).padStart(3,'0');nodes.gear.textContent=kmh<5?'N':String(Math.min(6,Math.floor(kmh/43)+1));
    nodes.charge.textContent=Math.round(p.charge*100)+'%';$('energy-track').firstElementChild.style.width=(p.charge*100)+'%';$('rev-track').firstElementChild.style.width=Math.min(100,kmh/2.6)+'%';
    nodes.best.textContent=B.formatTime(p.best);nodes.last.textContent=p.lapTimes.length?B.formatTime(p.lapTimes.at(-1)):'—';
    nodes.state.textContent=p.offroad?'SALT DRAG · RECOVER [R]':p.boost?'VECTOR DISCHARGE':p.drift>.15?'DRIFT / CELL CHARGING':race.phase==='countdown'?'GRID HOLD':active?'RACING LINE':'READY TO RACE';
    nodes.state.style.color=p.offroad?'#ff9c77':'#a8f5c7';nodes.callout.textContent=race.noticeTime>0?race.notice:'';
    [...$('sector-bars').children].forEach((n,i)=>n.classList.toggle('done',p.finished||i<=p.sector));
    nodes.count.textContent=race.phase==='countdown'?(race.count>3?'READY':String(Math.ceil(race.count))):'';
    if(race.phase==='finished')showResults();
  }
  $('start').onclick=start;$('again').onclick=start;$('garage-return').onclick=garage;$('exit').onclick=garage;$('resume').onclick=pause;$('pause').onclick=pause;$('sound').onclick=toggleSound;
  $('mouse-drive').onchange=e=>{mouseMode=e.target.checked;};
  addEventListener('keydown',e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
    if(e.repeat){keys.add(e.code);return;}
    if(e.code==='Enter'){if(race.phase==='garage'||race.phase==='finished')start();else if(race.phase==='paused')pause();}
    if(e.code==='KeyP'||e.code==='Escape')pause();
    if(e.code==='KeyM')toggleSound();
    if(e.code==='KeyC')renderer.view.follow=!renderer.view.follow;
    if(e.code==='KeyR'&&race.phase==='racing')B.recoverCar(race,race.player);
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{keys.clear();mouse.left=mouse.right=false;if(race.phase==='racing'||race.phase==='countdown')pause();});
  $('race').addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
  $('race').addEventListener('pointerdown',e=>{if(e.button===0)mouse.left=true;if(e.button===2)mouse.right=true;});
  addEventListener('pointerup',e=>{if(e.button===0)mouse.left=false;if(e.button===2)mouse.right=false;});
  $('race').addEventListener('contextmenu',e=>e.preventDefault());
  function frame(ms){
    const seconds=Math.min(.1,(ms-lastFrame)/1000||0);lastFrame=ms;
    if(!frozen){accumulator+=seconds;while(accumulator>=1/120){const prev=Math.ceil(race.count);B.stepRace(race,input(),1/120);if(race.phase==='countdown'&&Math.ceil(race.count)!==prev)sound.tone(440,.09);for(const event of race.events){if(event.type==='go')sound.tone(880,.2);if(event.type==='lap'&&event.car===0)sound.tone(660,.16);}accumulator-=1/120;}}
    uiClock+=seconds;if(uiClock>.06){updateUI();uiClock=0;}renderer.draw(race,ms/1000);sound.update(race);requestAnimationFrame(frame);
  }
  function stageShot(name){
    race=B.createRace(chosenTrack,chosenCar);race.phase='racing';$('garage').classList.add('hidden');resultShown=false;
    let steps=0;
    for(;steps<120*180;steps++){
      B.stepRace(race,{},1/120,true);
      if(name==='grid'&&race.clock>=.6)break;
      if(name==='play'&&race.clock>=8)break;
      if(name==='drift'&&race.player.lap>=1&&race.player.drift>.3)break;
      if(name==='final'&&race.player.lap>=2&&race.clock-race.player.lapStart>3)break;
      if(race.phase==='finished')break;
    }
    frozen=true;updateUI();renderer.draw(race,0);
    return{steps,phase:race.phase,lap:race.player.lap,time:race.clock};
  }
  makeChoices();updateUI();
  if(query.has('shot'))stageShot(query.get('shot'));
  // Transparent inspection hook: tests and photographs use exactly the playable simulation.
  B.inspect=()=>({phase:race.phase,clock:race.clock,rank:race.rank,track:race.track.name,player:{x:race.player.x,y:race.player.y,speed:race.player.speed,lap:race.player.lap,distance:race.player.distance,charge:race.player.charge,drift:race.player.drift,finishTime:race.player.finishTime,lapTimes:[...race.player.lapTimes]},racers:race.racers.map(c=>({id:c.id,lap:c.lap,distance:c.distance,finished:c.finished})),frozen});
  B.stageShot=stageShot;
  requestAnimationFrame(frame);
})(window.Brine);
