/* Procedural salt architecture, cached circuit art and live vehicle / drift rendering. */
(function (B) {
  'use strict';
  B.createRenderer = function createRenderer(canvas) {
    const g=canvas.getContext('2d',{alpha:false});
    let w=1280,h=800,ratio=1,scenery=null,cachedTrack=-1;
    const view={x:0,y:0,scale:1,tilt:.80,follow:false};
    function resize(){w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
    addEventListener('resize',resize);resize();
    function line(c,points,color,width=1,close=false){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    function poly(c,points,color,stroke){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
    function text(c,value,x,y,size,color,align='left',weight=400){c.fillStyle=color;c.font=weight+' '+size+'px Arial';c.textAlign=align;c.fillText(value,x,y);}
    function hash(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
    function roadPath(c,track){c.beginPath();track.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();}
    function strokeRoad(c,track,color,width){roadPath(c,track);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.stroke();}
    function reservoir(c,x,y,rx,ry,pink=false){
      c.save();c.translate(x,y);
      const edge=pink?'#987f8b':'#426e71',fill=pink?'#6e596e':'#305f67';
      c.fillStyle='#0b202a66';c.beginPath();c.ellipse(9,12,rx+9,ry+9,0,0,B.TAU);c.fill();
      c.fillStyle=edge;c.beginPath();c.ellipse(0,0,rx+7,ry+7,0,0,B.TAU);c.fill();
      c.fillStyle=fill;c.beginPath();c.ellipse(0,0,rx,ry,0,0,B.TAU);c.fill();
      c.save();c.beginPath();c.ellipse(0,0,rx-3,ry-3,0,0,B.TAU);c.clip();
      for(let i=-ry;i<ry;i+=9)line(c,[[-rx,i],[rx,i]],pink?'#b494a844':'#87c9bd33',1);
      for(let i=0;i<4;i++)line(c,[[-rx+i*rx*.55,-ry],[rx+i*rx*.55,ry]],'#d7eee522',1);
      c.restore();line(c,[[-rx,0],[rx,0]],'#b1cfc577',3);line(c,[[0,-ry],[0,ry]],'#b1cfc577',3);
      c.fillStyle='#b4cfbd';c.fillRect(-5,-5,10,10);c.restore();
    }
    function building(c,x,y,width,height,label,accent='#9bc5bc'){
      c.save();c.translate(x,y);
      poly(c,[[6,10],[width+12,10],[width+12,height+18],[6,height+18]],'#071c2955');
      poly(c,[[0,0],[width,0],[width,height],[0,height]],'#223e47','#73918e');
      poly(c,[[width,0],[width+7,8],[width+7,height+8],[width,height]],'#142c39');
      poly(c,[[0,height],[width,height],[width+7,height+8],[7,height+8]],'#132b37');
      for(let i=9;i<width-4;i+=9)line(c,[[i,4],[i,height-4]],'#8eb4aa22',2);
      c.fillStyle=accent;c.fillRect(3,height-4,width-6,3);
      if(label)text(c,label,width/2,height/2+3,8,'#b1d4cc','center',700);
      c.restore();
    }
    function windmill(c,x,y,s=1){
      c.save();c.translate(x,y);c.scale(s,s);line(c,[[0,0],[27,23]],'#0c263c77',5);line(c,[[0,0],[0,-55]],'#b7cbc0',4);
      c.translate(0,-55);for(let i=0;i<3;i++){c.save();c.rotate(i*B.TAU/3+.3);poly(c,[[0,-2],[43,-7],[53,-4],[9,3]],'#abc5ba');c.restore();}c.fillStyle='#d4e0cd';c.beginPath();c.arc(0,0,4,0,B.TAU);c.fill();c.restore();
    }
    function saltCrystal(c,x,y,s,a){c.save();c.translate(x,y);c.rotate(a);poly(c,[[0,-s],[s*.7,0],[0,s*.7],[-s*.7,0]],'#b1bba2');poly(c,[[0,-s],[0,s*.7],[-s*.7,0]],'#849b91');line(c,[[0,-s],[s*.7,0]],'#e7e6c2',1);c.restore();}
    function drawFinish(c,t){
      const p=t.at(0);c.save();c.translate(p.x,p.y);c.rotate(p.a);
      for(let y=-t.width/2;y<t.width/2;y+=12)for(let x=-10;x<11;x+=10){c.fillStyle=(Math.round(y/12)+Math.round(x/10))%2?'#182c35':'#e7e5cb';c.fillRect(x,y,10,12);}
      c.fillStyle='#a8f5c7';c.fillRect(-26,-t.width/2-4,3,t.width+8);
      text(c,'START / FINISH',-37,-t.width/2-18,9,'#d2e5d3','center',700);
      for(let y of [-t.width/2-13,t.width/2+13]){c.fillStyle='#172b39';c.fillRect(-10,y-7,20,14);c.fillStyle='#d1e4cc';c.fillRect(-5,y-4,10,8);}
      c.restore();
    }
    function createScenery(t){
      const layer=document.createElement('canvas');layer.width=1800;layer.height=1200;
      const c=layer.getContext('2d');c.translate(900,600);
      // Survey grid and tidally cut salt shelves.
      for(let x=-900;x<900;x+=80)line(c,[[x,-600],[x,600]],'#7bafbb0a',1);
      for(let y=-600;y<600;y+=80)line(c,[[-900,y],[900,y]],'#7bafbb0a',1);
      const shore=[[-760,-65],[-705,-285],[-500,-420],[-180,-415],[75,-270],[220,-410],[570,-400],[760,-180],[745,140],[550,320],[235,365],[-110,465],[-530,395],[-745,210]];
      c.save();c.translate(12,22);poly(c,shore,'#061b2e');c.restore();poly(c,shore,'#334a50','#527476');
      c.save();c.translate(-8,-8);line(c,shore,'#91b4a62a',2,true);c.restore();
      // Deterministic original surface marks, rejected wherever they would touch the road.
      for(let i=0;i<740;i++){
        const x=hash(i*3)*1460-730,y=hash(i*3+1)*810-380;
        if(t.nearest(x,y).distance<t.width*.65)continue;
        const s=hash(i*3+2)*9+2;
        c.fillStyle=i%3?'#91a49c13':'#d3d0ab17';c.fillRect(x,y,s,1.4);
        if(i%17===0)saltCrystal(c,x,y,s*.85,i);
      }
      // An abstract working salt refinery gives the infield its own geography.
      poly(c,[[-375,-138],[-170,-126],[-65,-25],[-100,132],[-335,147],[-432,34]],'#78928619','#86ada92a');
      reservoir(c,-282,-40,89,68);reservoir(c,-261,98,66,32,true);
      reservoir(c,340,-33,89,79,true);reservoir(c,451,7,30,53);
      building(c,-73,125,145,49,'BRINE WORKS');building(c,-92,193,92,25,'07 / FILTER');
      building(c,102,118,66,62,'PUMP');building(c,187,132,42,29,'E-2');
      for(let i=0;i<5;i++)building(c,-34+i*28,82,20,22,'','#ffbfa3');
      line(c,[[-282,28],[-282,166],[-116,166],[-116,149],[-75,149]],'#acc7b366',5);
      line(c,[[341,48],[341,103],[199,103],[199,130]],'#a5bcb466',4);
      for(const [x,y] of [[-110,-160],[35,105],[475,-125],[-470,130]])windmill(c,x,y,.65);
      text(c,'07',-45,13,78,'#bed1be20','center',900);
      text(c,'T I D A L   R E S E R V E',-242,-142,11,'#b2c6b565','center',700);
      text(c,'S A L T  /  W O R K S',80,228,9,'#b2c6b565','center',700);
      // Roadbed, luminous retaining walls, tarmac and hand-painted kerbs.
      strokeRoad(c,t,'#06172666',t.width+30);
      strokeRoad(c,t,'#1c333d',t.width+20);
      strokeRoad(c,t,'#82aea7',t.width+8);
      strokeRoad(c,t,'#142936',t.width+3);
      strokeRoad(c,t,'#304451',t.width);
      for(let s=0;s<t.length;s+=16){const p=t.at(s);c.save();c.translate(p.x,p.y);c.rotate(p.a);for(const side of [-1,1]){c.fillStyle=Math.floor(s/16)%2?'#c6ccbb':'#e48f7e';c.fillRect(-8,side*t.width/2-3,16,6);}c.restore();}
      // Racing rubber is decorative only; the live simulation lays down its own skid marks too.
      for(let s=0;s<t.length;s+=7){const p=t.at(s,Math.sin(s*.004)*12);c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle='#14283322';c.fillRect(-5,-10,10,2);c.fillRect(-5,10,10,2);c.restore();}
      c.setLineDash([13,23]);strokeRoad(c,t,'#c5d4c329',1);c.setLineDash([]);
      for(let s=70;s<250;s+=45){for(let lane of [-23,23]){const p=t.at(-s,lane);c.save();c.translate(p.x,p.y);c.rotate(p.a);line(c,[[-15,-14],[-15,14],[15,14]],'#d5e5d14d',1.6);c.restore();}}
      for(const frac of t.pads){const p=t.at(frac*t.length);c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle='#9bf2c516';c.fillRect(-28,-t.width*.39,56,t.width*.78);for(let j=-15;j<=15;j+=15)line(c,[[j-6,-16],[j+6,0],[j-6,16]],'#a5f4c48a',3);c.restore();}
      drawFinish(c,t);
      for(let i=0;i<3;i++){
        const p=t.at(t.length*(i+1)/3);c.save();c.translate(p.x,p.y);c.rotate(p.a);line(c,[[0,-t.width/2],[0,t.width/2]],'#d1edc64d',1);text(c,'S'+(i+1),0,-t.width/2-17,11,'#b6dfc3','center',700);c.restore();
      }
      // Low walls, bleachers, solar banks and route markers outside the driving surface.
      for(let i=0;i<75;i++){
        const p=t.at(i/75*t.length,(i%2?1:-1)*(t.width/2+20));
        c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle='#d6e4c0';c.fillRect(-2,-3,4,6);c.fillStyle=t.tint;c.fillRect(-2,-3,4,2);c.restore();
      }
      for(let i=0;i<4;i++)building(c,115+i*37,365,29,18,'','#84c5bb');
      building(c,345,325,149,30,'T I D E L I N E','#a8f5c7');
      for(let i=0;i<4;i++){c.save();c.translate(-650+i*35,-335);c.rotate(-.3);c.fillStyle='#152c3b';c.fillRect(0,0,27,37);for(let j=1;j<4;j++)line(c,[[j*7,0],[j*7,37]],'#91c4cc55',1);c.restore();}
      for(const [x,y,label] of t.labels)text(c,label,x,y,10,'#e3e7caa3','center',700);
      text(c,'N',-742,-375,12,'#91adb1','center',700);line(c,[[-742,-365],[-742,-330]],'#91adb1',1);poly(c,[[-742,-379],[-746,-369],[-738,-369]],'#91adb1');
      cachedTrack=t.choice;scenery=layer;
    }
    function carShape(c,r){
      const type=r.spec.type;
      c.fillStyle='#07131c';for(const x of [-11,9]){c.fillRect(-13,x,9,5);c.fillRect(7,x,8,5);}
      if(type==='wing')poly(c,[[21,0],[7,-11],[-14,-12],[-19,-6],[-19,6],[-14,12],[7,11]],r.color);
      else if(type==='pod'){c.beginPath();c.roundRect(-18,-10,36,20,9);c.fillStyle=r.color;c.fill();}
      else poly(c,[[23,0],[9,-9],[-16,-9],[-19,-5],[-19,5],[-16,9],[9,9]],r.color);
      c.fillStyle='#102e3a';c.fillRect(-6,-7,13,14);poly(c,[[10,-5],[16,0],[10,5]],'#d4f2df');
      c.fillStyle='#dff7e9';c.fillRect(-3,-2,8,4);
      c.fillStyle='#f1ffe0';c.fillRect(14,-7,5,2);c.fillRect(14,5,5,2);
      c.fillStyle='#fd7159';c.fillRect(-18,-7,3,4);c.fillRect(-18,3,3,4);
      if(type!=='pod'){c.fillStyle='#172e38';c.fillRect(-16,-14,4,28);}
      line(c,[[-11,-9],[5,-9]],'#ffffff77',1);
    }
    function drawCar(race,r){
      const speed=Math.hypot(r.vx,r.vy);
      if(r.boost&&r.trail.length>2){g.beginPath();r.trail.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.strokeStyle=r.id===0?'#c2ffe944':'#a3f5ff22';g.lineWidth=14;g.stroke();}
      g.save();g.translate(r.x+4,r.y+7);g.rotate(r.a);g.fillStyle='#04132299';g.beginPath();g.ellipse(0,0,22,13,0,0,B.TAU);g.fill();g.restore();
      g.save();g.translate(r.x,r.y);g.rotate(r.a);
      if(r.boost){const fire=20+Math.sin(race.clock*80)*9;poly(g,[[-16,-6],[-16-fire,0],[-16,6]],'#95ffd944');poly(g,[[-17,-3],[-21-fire*.65,0],[-17,3]],'#c9ffe4');}
      carShape(g,r);
      if(r.drift>.18){g.strokeStyle='#e3ebe077';g.lineWidth=1.5;g.beginPath();g.arc(-18,0,20+r.drift*5,.5,2.7);g.stroke();}
      g.restore();
      if(r.id===0){
        g.save();g.translate(r.x,r.y);g.strokeStyle=r.color+'88';g.lineWidth=1.5;g.setLineDash([4,7]);g.beginPath();g.ellipse(0,0,30,27,0,0,B.TAU);g.stroke();g.restore();
        const labelY=r.y-42;text(g,'YOU',r.x,labelY,11,r.color,'center',900);poly(g,[[r.x-4,labelY+5],[r.x+4,labelY+5],[r.x,labelY+10]],r.color);
      }else if(speed>10)text(g,String(r.id+1).padStart(2,'0'),r.x,r.y-25,8,r.color,'center',700);
    }
    function drawWater(time){
      const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#142334');sky.addColorStop(.50,'#193442');sky.addColorStop(1,'#102232');g.fillStyle=sky;g.fillRect(0,0,w,h);
      const light=g.createRadialGradient(w*.7,h*.45,10,w*.7,h*.45,w*.7);light.addColorStop(0,'#62aba415');light.addColorStop(1,'#07132100');g.fillStyle=light;g.fillRect(0,0,w,h);
      for(let i=0;i<115;i++){
        const x=hash(i)*w,y=110+hash(i+157)*(h-150),len=3+hash(i+61)*20;
        const alpha=.025+hash(i+80)*.04;g.strokeStyle='rgba(143,204,199,'+alpha+')';g.lineWidth=1;g.beginPath();g.moveTo(x+Math.sin(time*.2+i)*3,y);g.lineTo(x+len,y);g.stroke();
      }
      text(g,'EST. 2086     /     26° 07′ N',w-30,h-30,8,'#77939d','right',400);
    }
    function draw(race,time=0){
      if(cachedTrack!==race.track.choice)createScenery(race.track);
      g.setTransform(ratio,0,0,ratio,0,0);drawWater(time);
      const baseScale=Math.min((w-255)/1460,(h-180)/(900*view.tilt));
      view.scale=baseScale*(view.follow?1.52:1);view.x=w*.565+28;view.y=h*.49+24;
      const offsetX=view.follow?-race.player.x*.62:0,offsetY=view.follow?-race.player.y*.62:0;
      const shake=race.shake*2;
      g.save();g.translate(view.x+Math.sin(time*95)*shake,view.y+Math.cos(time*73)*shake);g.scale(view.scale,view.scale*view.tilt);g.translate(offsetX,offsetY);
      g.drawImage(scenery,-900,-600);
      for(const s of race.skids){g.save();g.translate(s.x,s.y);g.rotate(s.a);g.globalAlpha=Math.min(.38,s.life*.08);g.fillStyle='#071924';g.fillRect(-5,-10,10,2);g.fillRect(-5,8,10,2);g.restore();}
      for(const p of race.particles){g.globalAlpha=B.clamp(p.life/p.max,0,.65);g.fillStyle=p.color;g.fillRect(p.x-2,p.y-2,p.color==='#b0c8c0'?6:3,p.color==='#b0c8c0'?6:3);}g.globalAlpha=1;
      [...race.racers].sort((a,b)=>a.y-b.y).forEach(r=>drawCar(race,r));
      // Gantry is drawn after cars, so its lintel naturally passes over the start grid.
      const p=race.track.at(0);g.save();g.translate(p.x,p.y);g.rotate(p.a);
      g.fillStyle='#071a2499';g.fillRect(16,-race.track.width/2-15,10,race.track.width+30);
      g.fillStyle='#17313d';g.fillRect(-9,-race.track.width/2-15,10,race.track.width+30);
      g.fillStyle='#b6e9ca';g.fillRect(-11,-race.track.width/2-15,3,race.track.width+30);
      for(let y=-42;y<=42;y+=14){g.fillStyle=race.phase==='countdown'?'#ff795e':race.phase==='finished'?'#f7f4d8':'#a8f5c7';g.fillRect(-7,y,5,7);}g.restore();
      g.restore();
      if(race.player.boost&&race.phase==='racing'){
        g.strokeStyle='#c7ffed33';g.lineWidth=1;
        for(let i=0;i<24;i++){const a=hash(i)*B.TAU,rad=Math.max(w,h)*.48,x=view.x+Math.cos(a)*rad,y=view.y+Math.sin(a)*rad*.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(15+hash(i+2)*35),y+Math.sin(a)*20);g.stroke();}
      }
      // Discreet map caption / scale bar stays in the water under the island.
      text(g,race.track.name+' / '+(race.track.length/1000).toFixed(2)+' KM',w*.55,h-82,9,'#88a7aa','center',700);
      line(g,[[w*.55-38,h-69],[w*.55+38,h-69]],'#88a7aa66',1);line(g,[[w*.55-38,h-73],[w*.55-38,h-65]],'#88a7aa66');line(g,[[w*.55+38,h-73],[w*.55+38,h-65]],'#88a7aa66');
      text(g,'250 m',w*.55,h-53,7,'#88a7aa','center');
    }
    function pointerWorld(x,y,race){return{x:(x-view.x)/view.scale+(view.follow?race.player.x*.62:0),y:(y-view.y)/(view.scale*view.tilt)+(view.follow?race.player.y*.62:0)};}
    return{draw,view,pointerWorld};
  };
})(window.Brine);
