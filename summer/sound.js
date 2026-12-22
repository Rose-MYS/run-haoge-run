/* Short original pentatonic chase variations. No streamed media or external soundfonts. */
window.SummerSound = (function() {
  'use strict';
  const clips={
    ask:'assets/audio/huaqiang-baoshu.mp3', chop:'assets/audio/huaqiang-pigua.mp3',
    gold:'assets/audio/huaqiang-jinxigua.mp3', alarm:'assets/audio/haoge-sarilang.mp3',
    grumble:'assets/audio/haoge-zhaocha.mp3', tease:'assets/audio/haoge-shengguadanzi.mp3',
    call:'assets/audio/bystander-aihuaqiang.mp3'
  };
  const patterns=[
    [0,2,4,7,9,12,9,7, 4,2,0,-3,0,2,4,7, 9,7,9,12,14,16,14,12, 9,7,4,2,4,7,2,0],
    [4,7,11,12,14,16,14,11, 9,7,4,2,0,2,4,7, 4,7,9,11,12,11,9,7, 9,7,4,0,2,4,2,-3],
    [0,3,5,7,10,12,15,12, 10,7,5,3,5,7,3,0, 12,15,17,19,17,15,12,10, 7,5,3,0,3,5,7,10]
  ];
  let ctx, mix, music, noise, active, timer, next, beat, stage, enabled=true, voiceTime=-10;
  const freq=(n)=>293.665*2**(n/12);
  function unlock() {
    if(!enabled) return;
    if(!ctx) try {
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      mix=ctx.createGain();mix.gain.value=.68;mix.connect(ctx.destination);
      music=ctx.createGain();music.gain.value=.58;music.connect(mix);
      noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.18),ctx.sampleRate);
      const a=noise.getChannelData(0);
      for(let i=0;i<a.length;i++) a[i]=2*Math.random()-1;
    } catch {ctx=null;return;}
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function note(hz,dur,level=.1,wave='sine',wait=0,end=0,bus=mix) {
    if(!ctx||!enabled) return;
    const t=ctx.currentTime+wait;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.linearRampToValueAtTime(level,t+.007);
    gain.gain.exponentialRampToValueAtTime(.00001,t+dur);
    gain.connect(bus);
    const o=wave==='noise'?ctx.createBufferSource():ctx.createOscillator();
    if(wave==='noise') {
      const filter=ctx.createBiquadFilter();
      filter.type='highpass';filter.frequency.value=hz; o.buffer=noise;
      o.connect(filter);filter.connect(gain);
    } else {
      o.type=wave; o.frequency.setValueAtTime(hz,t);
      if(end) o.frequency.exponentialRampToValueAtTime(end,t+dur*.8);
      o.connect(gain);
    }
    o.start(t); o.stop(t+dur+.01);
  }
  function voice(key,priority=false) {
    if(!enabled||!ctx||!clips[key]||(!priority&&ctx.currentTime-voiceTime<3.5)) return;
    voiceTime=ctx.currentTime;
    if(active) active.pause();
    active=new Audio(clips[key]);active.volume=.63;
    active.play().catch(()=>{});
    music.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.setTargetAtTime(.23,ctx.currentTime,.02);
    music.gain.setTargetAtTime(.58,ctx.currentTime+1.32,.24);
  }
  function sequence(keys,volume=.17,base=1) {
    keys.forEach((n,i)=>note(freq(n)*base,.31,volume,'triangle',i*.087));
  }
  function schedule() {
    if(!ctx||!enabled||!timer) return;
    if(next<ctx.currentTime-.06) next=ctx.currentTime+.02;
    const interval=30/[116,126,138][stage];
    while(next<ctx.currentTime+.14) {
      const delay=Math.max(0,next-ctx.currentTime), m=beat%8, b=Math.floor(beat/8)%8;
      const riff=patterns[stage], pitch=riff[(beat+Math.floor(beat/64)*4)%32];
      const bass=(stage===2?[0,-2,-5,-2,0,-5,-2,-5]:[0,-3,-5,-7,0,-3,-5,-5])[b];
      const n=(hz,d,v,w='sine',slide=0)=>note(hz,d,v,w,delay,slide,music);
      if(m===0||m===4||m===3&&b%2===1) n(142,.26,.47,'sine',43);
      if(m===2||m===6) {
        n(165,.135,.20,'sine',130);n(900,.13,.125,'noise');
      }
      if(m%2===1) n(6100,.068,.086,'noise');
      if([0,3,4,6].includes(m)) n(freq(bass+(m===3?7:0))*.25,.42,.24,'triangle');
      if([0,2,3,5,6].includes(m)&&b!==6 || b===6&&m<3) {
        n(freq(pitch),.36,.16,'triangle');
        n(freq(pitch)*2,.19,.055);
        n(freq(pitch)*3.02,.083,.029);
      }
      if(m===7&&b%2) n(freq(pitch+12),.28,.09,'sine');
      next+=interval; beat++;
    }
  }
  function stop() {
    if(timer) clearInterval(timer);
    timer=null;
    if(active) active.pause();
    if(ctx) {
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setTargetAtTime(0,ctx.currentTime,.016);
    }
  }
  function start(i,again=false) {
    stop();stage=i;
    if(!enabled) return;
    unlock();
    if(!ctx) return;
    music.gain.setTargetAtTime(.58,ctx.currentTime,.03);
    if(!again) beat=0;
    beat=beat||0; next=ctx.currentTime+.06;
    timer=setInterval(schedule,60); schedule();
    if(!again) voice(['ask','grumble','call'][i],true);
  }
  function mute(off) {
    enabled=!off;
    if(off) stop();
    else unlock();
    if(ctx) mix.gain.setTargetAtTime(off?0:.68,ctx.currentTime,.01);
  }
  function effect(s,e) {
    if(!enabled||!ctx) return;
    switch(e.type) {
      case 'lane': note(1550,.07,.04,'noise'); break;
      case 'jump': note(250+130*e.data,.23,.15,'triangle',0,812+140*e.data);break;
      case 'slide': note(700,.17,.08,'noise');note(178,.24,.1,'sine',0,72);break;
      case 'slice': note(freq([0,2,4,7,9,12,14,16][(s.combo-1)%8])*1.8,.16,.15);break;
      case 'gold': sequence([7,12,16,19],.14,1.42);voice('gold');break;
      case 'ready': sequence([0,4,7,12]);break;
      case 'cut': note(165,.21,.25,'triangle',0,50);note(1100,.12,.22,'noise');voice('chop',true);break;
      case 'hit': note(147,.39,.32,'triangle',0,44);note(500,.17,.14,'noise');voice('alarm');break;
      case 'select': sequence([7,12],.15,1.46);break;
      case 'turn': case 'fork': sequence([2,7,9]);break;
      case 'dash': sequence([0,4,7,12,16,19],.17);note(94,.52,.21,'sine',0,212);break;
      case 'smash': note(860,.09,.13,'noise');break;
    }
  }
  function end(won) {
    stop();
    if(won) sequence([0,4,7,12,7,12,16,19],.24);
    else {sequence([0,-3,-5,-12],.18);voice('tease',true);}
  }
  return {start,mute,stop,effect,end,unlock};
})();
