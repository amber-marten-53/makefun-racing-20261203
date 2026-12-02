/* All sound is synthesized locally after a gesture; no samples or network assets. */
(function (B) {
  'use strict';
  B.createSound = function createSound() {
    let context=null,master=null,engine=null,engineGain=null,slide=null,slideGain=null,enabled=false;
    function initialize(){
      if(context)return;
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      context=new Audio();master=context.createGain();master.gain.value=.18;master.connect(context.destination);
      engine=context.createOscillator();engine.type='sawtooth';engineGain=context.createGain();engineGain.gain.value=0;
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=410;
      engine.connect(filter);filter.connect(engineGain);engineGain.connect(master);engine.start();
      slide=context.createOscillator();slide.type='triangle';slide.frequency.value=620;slideGain=context.createGain();slideGain.gain.value=0;slide.connect(slideGain);slideGain.connect(master);slide.start();
    }
    function tone(frequency,duration=.12){
      if(!enabled||!context)return;
      const o=context.createOscillator(),a=context.createGain();o.type='sine';o.frequency.value=frequency;a.gain.setValueAtTime(.23,context.currentTime);a.gain.exponentialRampToValueAtTime(.001,context.currentTime+duration);o.connect(a);a.connect(master);o.start();o.stop(context.currentTime+duration);
    }
    function toggle(){initialize();enabled=!enabled;if(context){context.resume().catch(()=>{});master.gain.setTargetAtTime(enabled?.18:0,context.currentTime,.06);}return enabled;}
    function update(race){
      if(!context)return;
      const p=race.player,active=race.phase==='racing'&&enabled;
      engine.frequency.setTargetAtTime(36+Math.abs(p.speed)*.33+(p.boost?35:0),context.currentTime,.05);
      engineGain.gain.setTargetAtTime(active?.14+Math.abs(p.speed)/1800:0,context.currentTime,.05);
      slide.frequency.setTargetAtTime(450+Math.abs(p.speed)*.9,context.currentTime,.04);
      slideGain.gain.setTargetAtTime(active?p.drift*.12:0,context.currentTime,.08);
    }
    return{toggle,tone,update,get enabled(){return enabled;}};
  };
})(window.Brine);
