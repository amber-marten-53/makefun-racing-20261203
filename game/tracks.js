/* Original closed circuits, sampled from hand-placed salt-island survey points. */
window.Brine = window.Brine || {};
(function (B) {
  'use strict';
  B.TAU = Math.PI * 2;
  B.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  B.angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  B.mod = (n, d) => ((n % d) + d) % d;
  B.cars = [
    { name: 'KESTREL', type: 'needle', color: '#b2f7cf', top: 340, accel: 159, grip: 7.0, turn: 2.65, description: 'Balanced · precise exits' },
    { name: 'MANTA', type: 'wing', color: '#ff9c77', top: 360, accel: 142, grip: 5.8, turn: 2.45, description: 'Fast · long, loose slides' },
    { name: 'FEN', type: 'pod', color: '#f4d77e', top: 321, accel: 181, grip: 8.2, turn: 2.95, description: 'Agile · late-braking grip' },
  ];
  const plans = [
    { name: 'SALT CROWN', subtitle: 'DUSK GRAND PRIX', width: 108, tint: '#a8f5c7', description: 'Flowing · 3.9 km · dusk',
      points: [[260,260],[20,245],[-200,330],[-460,255],[-620,65],[-570,-170],[-365,-295],[-145,-270],[30,-115],[190,-165],[320,-310],[525,-250],[635,-30],[535,160]],
      labels: [[-450,-220,'01 / SALT HOOK'],[310,-255,'02 / SPLIT CROWN'],[-180,260,'03 / TIDELINE']],
      pads: [0.13,0.56,0.85] },
    { name: 'GLASS NEEDLE', subtitle: 'BLUE HOUR SPRINT', width: 98, tint: '#8ce6f6', description: 'Technical · 4.0 km · night',
      points: [[270,280],[-20,295],[-345,280],[-590,155],[-600,-75],[-430,-265],[-200,-260],[-110,-55],[35,40],[150,-45],[185,-270],[400,-315],[610,-170],[575,65],[410,130]],
      labels: [[-470,-180,'01 / GLASS TURN'],[-55,-30,'02 / NEEDLE EYE'],[435,220,'03 / BLUE EXIT']],
      pads: [0.12,0.46,0.88] },
  ];
  function smoothPoint(a,b,c,d,t) {
    const t2=t*t,t3=t2*t;
    return [0,1].map(k => .5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3));
  }
  B.makeTrack = function makeTrack(choice=0) {
    const plan=plans[choice], points=[];
    for(let k=0;k<plan.points.length;k++) {
      for(let j=0;j<48;j++) {
        const p=smoothPoint(plan.points[B.mod(k-1,plan.points.length)],plan.points[k],plan.points[(k+1)%plan.points.length],plan.points[(k+2)%plan.points.length],j/48);
        points.push({x:p[0],y:p[1],s:0});
      }
    }
    let length=0;
    points.forEach((p,i) => {
      if(i) length+=Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y);
      p.s=length;
      const next=points[(i+1)%points.length],prev=points[B.mod(i-1,points.length)];
      p.a=Math.atan2(next.y-prev.y,next.x-prev.x);
    });
    length+=Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y);
    function at(distance,lane=0) {
      const s=B.mod(distance,length);
      let lo=0,hi=points.length-1;
      while(lo<hi){const m=Math.ceil((lo+hi)/2);if(points[m].s<=s)lo=m;else hi=m-1;}
      const p=points[lo],q=points[(lo+1)%points.length],segment=(q.s||length)-p.s;
      const t=(s-p.s)/segment,a=p.a+B.angle(q.a-p.a)*t;
      return {x:p.x+(q.x-p.x)*t-Math.sin(a)*lane,y:p.y+(q.y-p.y)*t+Math.cos(a)*lane,a,s,index:lo};
    }
    function nearest(x,y) {
      let best=Infinity,found=0;
      for(let i=0;i<points.length;i++){const p=points[i],d=(p.x-x)**2+(p.y-y)**2;if(d<best){best=d;found=i;}}
      const p=points[found];
      return {s:p.s,distance:Math.sqrt(best),a:p.a,index:found,side:(x-p.x)*-Math.sin(p.a)+(y-p.y)*Math.cos(p.a)};
    }
    return {...plan,choice,points,length,at,nearest};
  };
  B.trackPlans=plans;
  B.formatTime = function formatTime(time) {
    if(!Number.isFinite(time))return '—';
    const n=Math.max(0,Math.round(time*1000));
    return String(Math.floor(n/60000)).padStart(2,'0')+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0');
  };
})(window.Brine);
