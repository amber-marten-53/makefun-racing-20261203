/* Fixed-step vehicle dynamics, pursuit rivals, physical contacts and ordered race distance. */
(function (B) {
  'use strict';
  B.createRace = function createRace(trackChoice=0,carChoice=0) {
    const track=B.makeTrack(trackChoice);
    const names=['YOU','SABLE','VESPER','MICA','TARN','ORIEL'];
    const colors=[B.cars[carChoice].color,'#ff846e','#81d9ee','#d5afff','#f3d379','#f5efde'];
    const racers=names.map((name,i)=>{
      const distance=-32-Math.floor(i/2)*47,lane=(i%2?1:-1)*23;
      const p=track.at(distance,lane),spec=B.cars[i===0?carChoice:i%3];
      return {id:i,name,color:colors[i],spec,x:p.x,y:p.y,a:p.a,vx:0,vy:0,speed:0,steer:0,distance,previousS:p.s,lap:0,lapStart:0,lapTimes:[],best:Infinity,finished:false,finishTime:null,charge:.65,drift:0,driftTotal:0,boost:false,offroad:false,scrape:0,trail:[],lane:i===0?0:(i-3)*8,sector:0};
    });
    return {track,racers,player:racers[0],phase:'garage',clock:0,count:3.6,particles:[],skids:[],notice:'',noticeTime:0,finishOrder:[],shake:0,events:[],rank:6};
  };
  B.pursuitControls = function pursuitControls(race,car,demonstration=false) {
    const t=race.track,n=t.nearest(car.x,car.y),look=70+Math.abs(car.speed)*.30;
    const aim=t.at(n.s+look,car.lane),error=B.angle(Math.atan2(aim.y-car.y,aim.x-car.x)-car.a);
    const bend=Math.abs(B.angle(t.at(n.s+look+80).a-n.a));
    let desired=B.clamp(338-bend*153,155,330);
    if(!demonstration)desired*=B.clamp(1+(race.player.distance-car.distance)/t.length*.13,.94,1.07);
    const throttle=car.speed<desired?1:.12,brake=car.speed>desired+15?.75:0;
    return {steer:B.clamp(error*2.35,-1,1),throttle,brake,drift:bend>.26&&car.speed>175&&Math.abs(error)>.075,boost:Math.abs(error)<.10&&bend<.16&&car.charge>.32};
  };
  function spark(race,x,y,color,count=4) {
    for(let j=0;j<count;j++) {
      const a=(race.clock*8+j*2.399),v=25+j*13;
      race.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+j*.035,max:.55,color});
    }
  }
  B.recoverCar = function recoverCar(race,car) {
    const p=race.track.at(car.distance,car.id===0?0:car.lane);
    car.x=p.x;car.y=p.y;car.a=p.a;car.vx=0;car.vy=0;car.speed=0;car.previousS=p.s;car.charge=Math.max(0,car.charge-.12);car.trail.length=0;
    if(car.id===0){race.notice='BACK ON LINE · CELL −12%';race.noticeTime=2;}
  };
  function moveCar(race,c,input,dt) {
    const track=race.track,spec=c.spec,n=track.nearest(c.x,c.y);
    c.offroad=n.distance>track.width*.49;
    c.scrape=Math.max(0,c.scrape-dt*4);
    const forward=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
    let lateral=-c.vx*Math.sin(c.a)+c.vy*Math.cos(c.a);
    c.steer+=(input.steer-c.steer)*Math.min(1,dt*9);
    const sliding=input.drift&&Math.abs(forward)>90&&!c.offroad;
    c.boost=input.boost&&c.charge>.02&&forward>45&&!c.offroad;
    const top=spec.top*(c.boost?1.26:1);
    let push=input.throttle*spec.accel*(1-Math.max(0,forward)/top*.64);
    if(input.brake)push-=Math.sign(forward||1)*input.brake*260;
    push-=forward*(c.offroad?1.9:.19);
    if(c.boost){push+=185;c.charge=Math.max(0,c.charge-dt*.25);}
    const speed=B.clamp(forward+push*dt,-60,top);
    const steeringGrip=B.clamp(Math.abs(speed)/105,0,1)/(1+Math.max(0,Math.abs(speed)-190)/270);
    c.a+=c.steer*spec.turn*steeringGrip*(sliding?1.17:1)*dt*(speed>=0?1:-1);
    lateral*=Math.exp(-(sliding?1.8:spec.grip)*dt);
    lateral-=c.steer*Math.abs(speed)*(sliding?.87:.22)*dt;
    c.vx=Math.cos(c.a)*speed-Math.sin(c.a)*lateral;
    c.vy=Math.sin(c.a)*speed+Math.cos(c.a)*lateral;
    c.x+=c.vx*dt;c.y+=c.vy*dt;c.speed=speed;
    c.drift=sliding?Math.min(1,Math.abs(lateral)/65):Math.max(0,c.drift-dt*4);
    if(sliding&&Math.abs(lateral)>16){const gain=dt*(.09+c.drift*.10);c.charge=Math.min(1,c.charge+gain);c.driftTotal+=gain;}
    else if(!c.boost)c.charge=Math.min(1,c.charge+dt*.009);
    const now=track.nearest(c.x,c.y);
    let delta=now.s-c.previousS;
    if(delta>track.length/2)delta-=track.length;
    if(delta<-track.length/2)delta+=track.length;
    if(Math.abs(delta)<70&&now.distance<track.width*.74)c.distance+=delta;
    c.previousS=now.s;
    c.sector=Math.floor(B.mod(c.distance,track.length)/track.length*3);
    if(c.distance>=(c.lap+1)*track.length&&!c.finished) {
      const lapTime=race.clock-c.lapStart;c.lapTimes.push(lapTime);c.best=Math.min(c.best,lapTime);c.lapStart=race.clock;c.lap++;
      race.events.push({type:'lap',car:c.id,lap:c.lap,time:lapTime});
      if(c.id===0){race.notice=c.lap===2?'FINAL LAP · MAKE IT COUNT':'LAP '+(c.lap+1)+' · '+B.formatTime(lapTime);race.noticeTime=3;}
      if(c.lap===3){c.finished=true;c.finishTime=race.clock;race.finishOrder.push(c.id);race.events.push({type:'finish',car:c.id});}
    }
    if(now.distance>track.width*.5+20) {
      c.vx*=.985;c.vy*=.985;
      if(c.id!==0&&now.distance>track.width*1.2)B.recoverCar(race,c);
    }
    if(now.distance>track.width*.5&&now.distance<track.width*.5+9&&Math.abs(speed)>140) {
      c.scrape=1;if(Math.floor(race.clock*30)%3===0)spark(race,c.x,c.y,'#ffbb78',2);
    }
    if((sliding||input.brake>.3)&&Math.abs(speed)>90&&Math.floor(race.clock*60)%3===0) {
      const backX=c.x-Math.cos(c.a)*13,backY=c.y-Math.sin(c.a)*13;
      race.skids.push({x:backX,y:backY,a:Math.atan2(c.vy,c.vx),life:9});
      if(sliding)spark(race,backX,backY,'#b0c8c0',1);
    }
    c.trail.unshift({x:c.x,y:c.y});if(c.trail.length>14)c.trail.pop();
  }
  B.stepRace = function stepRace(race,input,dt=1/120,autopilot=false) {
    race.events=[];
    if(race.phase==='countdown'){race.count-=dt;if(race.count<=0){race.phase='racing';race.notice='GO · OWN THE TIDELINE';race.noticeTime=1.6;race.events.push({type:'go'});}return;}
    if(race.phase!=='racing'&&race.phase!=='finished')return;
    race.clock+=dt;race.noticeTime=Math.max(0,race.noticeTime-dt);race.shake=Math.max(0,race.shake-dt*8);
    for(const c of race.racers) {
      if(c.finished){c.speed*=.99;c.vx*=.99;c.vy*=.99;continue;}
      const controls=c.id===0&&!autopilot?input:B.pursuitControls(race,c,autopilot);
      moveCar(race,c,controls,dt);
    }
    for(let i=0;i<race.racers.length;i++)for(let j=i+1;j<race.racers.length;j++) {
      const a=race.racers[i],b=race.racers[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>0&&d<21&&!a.finished&&!b.finished){const nx=dx/d,ny=dy/d,p=(21-d)*.5;a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p;const relative=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(relative>0){a.vx-=nx*relative*.42;a.vy-=ny*relative*.42;b.vx+=nx*relative*.42;b.vy+=ny*relative*.42;}a.scrape=b.scrape=1;if(i===0)race.shake=.7;spark(race,(a.x+b.x)/2,(a.y+b.y)/2,'#ffd99a',3);}
    }
    for(const p of race.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
    race.particles=race.particles.filter(p=>p.life>0).slice(-180);
    for(const s of race.skids)s.life-=dt;
    race.skids=race.skids.filter(s=>s.life>0).slice(-1200);
    const order=[...race.racers].sort((a,b)=>b.distance-a.distance);
    race.rank=order.indexOf(race.player)+1;
    if(race.player.finished&&race.phase==='racing'){race.phase='finished';race.rank=race.finishOrder.indexOf(0)+1;}
  };
})(window.Brine);
