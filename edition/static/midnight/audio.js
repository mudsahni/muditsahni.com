'use strict';
// Original score and effects. One game owns one context. No audio is opened
// until the player opts in, and the entire score follows the audio clock.
window.midnightSound=function(){
 let ctx,mix,noise,rainSample,engineWave,pickWave;
 let enabled=false,paused=false,racing=false,disposed=false;
 let step=0;
 const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
 const pitch=m=>440*2**((m-69)/12);
 const beat=60/82;
 const flames=[62,69,74];
 // Eight bars. Leave the downbeats open for the engine, bend up into
 // the flattened second, then answer from the bottom string.
 const bass=[38,38,34,33,38,41,31,33];
 const melody=[
  [50,null,null,57,65,null,64,62],[null,null,57,null,null,53,52,null],
  [58,null,null,65,null,62,null,null],[61,null,64,null,58,null,57,null],
  [null,50,null,57,62,null,63,null],[65,null,null,60,null,57,null,53],
  [55,null,null,null,58,62,null,65],[64,null,61,null,57,null,null,null]
 ];
 function samples(){
  const rate=ctx.sampleRate;
  noise=ctx.createBuffer(1,rate*2,rate);
  const n=noise.getChannelData(0);
  for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
  rainSample=ctx.createBuffer(2,rate*4,rate);
  for(let ch=0;ch<2;ch++){
   const channel=rainSample.getChannelData(ch);
   // Diffuse rain plus small drops striking metal and glass.
   for(let j=0;j<channel.length;j++)channel[j]=.13*n[(j+ch*3173)%n.length];
   for(let j=0;j<750;j++){
    const pos=Math.floor(Math.random()*(channel.length-1400));
    const a=.06+.3*Math.random()**4,w=(850+4200*Math.random())*Math.PI*2/rate;
    // Damped sinusoid by recurrence, avoiding a million trig calls on tap.
    const coeff=2*.9955*Math.cos(w);
    let last=0,current=a*Math.sin(w);
    for(let k=0;k<1300;k++){
     channel[pos+k]+=current;
     const next=coeff*current-.9955*.9955*last;
     last=current;current=next
    }
   }
  }
  // One complete four-stroke cycle. Two banks with unequal exhaust
  // peaks give a cross-plane V8 its characteristic low, uneven burble.
  const re=new Float32Array(55),im=new Float32Array(55);
  const firing=[1,.45,1,.95,.4,1,.48,.42];
  for(let h=1;h<re.length;h++)firing.forEach((power,k)=>{
   const phase=h*(k*Math.PI/4+.019*Math.sin(7*k));
   const amp=power/(1+(h/9)**1.5);
   re[h]+=amp*Math.cos(phase);im[h]-=amp*Math.sin(phase)
  });
  engineWave=ctx.createPeriodicWave(re,im);
  const bridge=new Float32Array(21);
  for(let i=1;i<bridge.length;i++)bridge[i]=Math.sin(.39*i)*Math.sin(1.28*i)/i;
  pickWave=ctx.createPeriodicWave(new Float32Array(21),bridge)
 }
 function gain(out,level){
  const v=ctx.createGain();v.gain.value=level;v.connect(out);return v
 }
 function filter(out,type,hz,q=.7){
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out);return f
 }
 function pan(out,x){
  if(!ctx.createStereoPanner)return out;
  const p=ctx.createStereoPanner();p.pan.value=x;p.connect(out);return p
 }
 function osc(out,wave,hz){
  const o=ctx.createOscillator();
  if(typeof wave==='string')o.type=wave;else o.setPeriodicWave(wave);
  o.frequency.value=hz;o.connect(out);return o
 }
 function hiss(out,buffer=noise){
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(out);return src
 }
 function play(src,t,length){
  const group=mix.sources;group.add(src);
  src.onended=()=>{group.delete(src);src.disconnect()};
  src.start(t);
  if(length)src.stop(t+length+.02);
  return src
 }
 function envelope(out,t,duration,peak,attack){
  const v=gain(out,0),p=v.gain;
  p.setValueAtTime(0,t);p.linearRampToValueAtTime(peak,t+attack);
  p.exponentialRampToValueAtTime(.00001,t+duration);return v
 }
 function tone(out,t,hz,end,duration,peak,type='sine',attack=.009){
  const o=osc(envelope(out,t,duration,peak,attack),type,hz);
  if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,t+duration);
  play(o,t,duration);return o
 }
 function rush(out,t,from,to,duration,level,attack=.015,q=1){
  const f=filter(envelope(out,t,duration,level,attack),'bandpass',from,q);
  f.frequency.exponentialRampToValueAtTime(to,t+duration);
  play(hiss(f),t,duration)
 }
 function openMix(){
  const t=ctx.currentTime;
  const master=gain(ctx.destination,0);
  master.gain.linearRampToValueAtTime(.84,t+.035);
  const limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-12;limit.knee.value=6;limit.ratio.value=5;limit.attack.value=.003;limit.release.value=.17;
  limit.connect(master);
  const road=gain(limit,1),music=gain(limit,1);
  mix={master,limit,road,music,sources:new Set(),next:t+.16,last:-1,gear:0,lastSkid:-1,
   lastFlame:-1,flame:0};
  const engineVolume=gain(road,.13);
  mix.rpm=play(osc(engineVolume,engineWave,9),t).frequency;
  mix.engine=engineVolume.gain;
  // A little crankshaft instability keeps a sustained speed alive.
  play(osc(gain(mix.rpm,.2),'sine',3.7),t);
  const loop=(source,volume)=>{
   mix[volume]=source.gain;
   play(hiss(source,volume==='rain'?rainSample:noise),t)
  };
  loop(gain(filter(road,'lowpass',660),0),'wind');
  loop(gain(filter(road,'bandpass',1780,.85),0),'tire');
  loop(gain(filter(road,'lowpass',7200),0),'rain');
  // A single moving source for the low beat, breath and strike. Stereo
  // follows the ghost. On mono speakers distance still shapes the timbre.
  const ghost=pan(road,0);
  mix.position=ghost.pan;mix.side=0;
  const tension=gain(ghost,0);mix.danger=tension.gain;
  for(const hz of [109.6,114.1])play(osc(tension,'sine',hz),t);
  const breath=filter(ghost,'bandpass',380,5);
  mix.formant=breath.frequency;
  loop(gain(breath,0),'breath');
  mix.surge=false;
  // Slow amp tremolo and two discrete filtered tape delays. No feedback
  // loop, so killing the mixer also kills echoes on a fast restart.
  mix.guitar=gain(music,.8);
  play(osc(gain(mix.guitar.gain,.19),'sine',5.1),t);
  for(const [time,level,side] of [[.108,.31,-.54],[beat*.75,.2,.54]]){
   const echo=ctx.createDelay(1);echo.delayTime.value=time;
   mix.guitar.connect(echo);echo.connect(filter(gain(pan(music,side),level),'lowpass',1800))
  }
 }
 function silence(){
  if(!mix)return;
  const previous=mix;mix=null;
  clearTimeout(previous.release);
  const t=ctx.currentTime;
  previous.master.gain.cancelScheduledValues(t);
  previous.master.gain.setTargetAtTime(0,t,.004);
  for(const src of previous.sources)src.stop(t+.025);
  setTimeout(()=>previous.master.disconnect(),45)
 }
 function resume(){
  if(!ctx||disposed||paused||!enabled)return;
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(racing&&!mix)openMix()
 }
 function enable(on){
  if(disposed)return;
  enabled=!!on;
  if(!enabled){silence();if(ctx)ctx.suspend().catch(()=>{});return}
  try{
   if(!ctx||ctx.state==='closed'){
    const Audio=window.AudioContext||Reflect.get(window,'webkitAudioContext');
    ctx=new Audio();samples()
   }
   resume()
  }catch{enabled=false;silence()}
 }
 function pause(on){
  if(disposed)return;
  paused=!!on;
  if(paused){if(ctx&&enabled)ctx.suspend().catch(()=>{})}
  else resume()
 }
 function destroy(){
  disposed=true;silence();
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  ctx=noise=rainSample=engineWave=pickWave=null
 }
 function pluck(out,t,m,duration,level){
  const hz=pitch(m),f=filter(out,'lowpass',4200,1);
  f.frequency.setValueAtTime(4200,t);f.frequency.exponentialRampToValueAtTime(810,t+.26);
  const string=tone(f,t,hz*1.022,hz*1.022,duration,level,pickWave,.003);
  string.frequency.setTargetAtTime(hz,t+.012,.039);
  rush(f,t,3700,1350,.072,.047,.002)
 }
 function score(t){
  const index=Math.floor(step/8)%bass.length,i=step%8,root=bass[index];
  const out=mix.music;
  if(i===0||i===5){
   const hz=pitch(root+(i===5?7:0));
   tone(out,t,hz,hz,i===0?2.3:1.1,.115,'triangle',.02);
   tone(out,t,125,48,.32,.115)
  }
  if(i===4){
   rush(out,t,1650,490,.43,.072,.005);
   tone(out,t,263,198,.14,.042,'triangle',.003)
  }
  // Open up the rhythm section in Rush without restarting the bar.
  if(mix.surge){
   rush(out,t,7300,4500,.089,.049,.003,1.6);
   if(i%2)pluck(mix.guitar,t,root+(i===7?7:0),.24,.079)
  }
  // The second pass answers on lower strings, with short tremolo pickups.
  const reply=step%128>=64;
  const m=melody[index][i];
  if(m){
   const note=reply&&index%2===0?m-12:m;
   pluck(mix.guitar,t,note,melody[index][i+1]?1.05:2.35,.137);
   if(reply&&i===4&&index%2===1)pluck(mix.guitar,t+beat/4,note,1.2,.079)
  }
  step++
 }
 function tick(state){
  if(!racing||!mix||!enabled||paused||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(t-mix.last<.027)return;
  mix.last=t;
  const speed=clamp(state.speed),rain=clamp(state.rain),steer=clamp(Math.abs(state.steer)),danger=clamp(state.danger);
  mix.surge=!!state.rush;
  const boost=mix.surge?1:0;
  // Shift with hysteresis so a small speed wobble cannot chatter gears.
  const shifts=[0,.28,.52,.76];
  while(mix.gear<3&&speed>shifts[mix.gear+1])mix.gear++;
  while(mix.gear>0&&speed<shifts[mix.gear]-.045)mix.gear--;
  const rpm=(mix.gear?17:8)+(speed-shifts[mix.gear])*(mix.gear?47:73);
  mix.rpm.setTargetAtTime(rpm+boost*3.2,t,.105);
  mix.engine.setTargetAtTime(.11+.062*speed,t,.09);
  mix.wind.setTargetAtTime(.029+.17*speed+boost*.075,t,.12);
  mix.tire.setTargetAtTime(speed*(.013+steer*.038+rain*.022),t,.082);
  mix.rain.setTargetAtTime(.4*rain,t,.19);
  const near=danger*danger;
  if(danger){
   mix.side=Math.max(-1,Math.min(1,Number(state.side)||0))*(.15+.71*danger);
   mix.position?.setTargetAtTime(mix.side,t,.061)
  }
  const tension=(state.cruise||mix.surge) ? .012 : .039;
  mix.danger.setTargetAtTime(tension*danger,t,.085);
  mix.formant.setTargetAtTime(380+near*925,t,danger ? .086 : .046);
  mix.breath.setTargetAtTime((state.cruise ? .075 : .128)*near,t,danger ? .067 : .109);
  // Do not burst through missed music events on a slow or backgrounded tab.
  if(mix.next<t)mix.next=t+.01;
  if(mix.next<t+.17){score(mix.next);mix.next+=beat/2}
 }
 function chime(out,t,m,level){
  // Short, slightly inharmonic tine over a soft fundamental. Leave space
  // between flames, even in a three-note run, without ducking the score.
  const hz=pitch(m);
  tone(out,t,hz,hz,.62,level,'sine',.006);
  tone(out,t,hz*2.014,hz*2,.27,level*.32,'sine',.003)
 }
 function duck(t,hold,level=.12){
  for(const p of [mix.music.gain,mix.road.gain]){
   p.cancelScheduledValues(t);p.setTargetAtTime(level,t,.008);
   if(hold)p.setTargetAtTime(1,t+hold,.15);
   else p.setTargetAtTime(0,t+.08,.11)
  }
 }
 function cue(name){
  if(disposed)return;
  if(name==='start'){
   silence();step=0;racing=true;resume()
  }
  if(name==='over'||name==='win')racing=false;
  if(!enabled||!mix||paused)return;
  const t=ctx.currentTime+.004,out=mix.limit;
  switch(name){
   case 'start':
    rush(out,t,1150,200,.46,.25);
    tone(out,t,49,141,.8,.135,'triangle',.18);break;
   case 'swing':
    rush(out,t,370,4900,.29,.36,.066);
    tone(out,t,493,104,.22,.084,'triangle',.052);break;
   case 'miss':
    rush(out,t,1860,230,.51,.16,.07);
    tone(out,t,340,151,.46,.043,'sine',.032);break;
   case 'perfect':
   case 'hit':{
    const impact=pan(out,mix.side*.73);
    if(!mix.surge)duck(t,.079,.48);
    tone(out,t,145,37,.48,mix.surge ? .19 : .26);
    rush(impact,t,4300,410,.39,mix.surge ? .29 : .42,.004);
    for(const [i,hz] of [887,1429,2401,3570].entries())tone(impact,t+i*.009,hz,hz*.96,.78-i*.12,.085/(1+i),'sine',.002);
    pluck(mix.guitar,t+.07,74,1.4,mix.surge ? .079 : .13);
    if(name==='perfect'){
     // The fifth rings out before resolving to the octave.
     tone(impact,t+.051,pitch(81),pitch(81),.58,.058,'triangle',.004);
     tone(impact,t+.132,pitch(86),pitch(86),.85,.049,'sine',.003)
    }
    break
   }
   case 'pickup':{
    if(t-mix.lastFlame>beat*1.25)mix.flame=0;
    const i=mix.flame;
    mix.lastFlame=Math.max(t,mix.lastFlame+.073);
    chime(out,mix.lastFlame,flames[i],.099-.011*i);
    mix.flame=(i+1)%flames.length;break
   }
   case 'charged':{
    const at=Math.max(t+.068,mix.lastFlame+.095);
    chime(out,at,81,.061);
    pluck(mix.guitar,at+.097,74,1.48,.11);
    mix.flame=0;break
   }
   case 'rush':
    rush(out,t+.081,240,4150,.77,.185,.27,.93);
    [50,57,62,69].forEach((m,i)=>pluck(mix.guitar,t+.154+i*beat/8,m,.97,.111));break;
   case 'haunt':
    duck(t,.36);
    rush(out,t,400,2200,1.25,.21,.38,2);
    for(const hz of [383,395,570])tone(out,t,hz,hz*.37,1.7,.051,'sine',.29);break;
   case 'hurt':
    duck(t,.17);rush(out,t,1310,120,.36,.41);
    tone(out,t,132,28,.57,.27,'triangle');
    tone(out,t+.18,78,34,.31,.16);break;
   case 'skid':
    if(t-mix.lastSkid<.3)return;
    mix.lastSkid=t;rush(out,t,1630,640,.59,.28,.037,2);
    tone(out,t,963,491,.36,.048,'triangle',.049);break;
   case 'thunder':
    rush(out,t,650,86,1.36,.49);
    rush(out,t+.21,138,50,3.6,.92,.31,.7);
    tone(out,t+.1,68,31,2.4,.134,'sine',.23);break;
   case 'milestone':
    [62,69,74,77].forEach((m,i)=>pluck(mix.guitar,t+i*.093,m,1.63,.126));break;
   case 'win':
   case 'over':{
    duck(t,0);
    const end=mix;
    if(name==='win'){
     // Bring back the flame motif, then resolve D minor into a major chord.
     flames.forEach((m,i)=>chime(out,t+i*beat/6,m,.083));
     const at=t+beat/2;
     tone(out,at,pitch(38),pitch(38),1.92,.137,'triangle',.027);
     [50,57,62,66,69,74].forEach((m,i)=>pluck(out,at+i*.029,m,1.87,.087))
    }else{
     tone(out,t,136,29,1.52,.184,'triangle',.035);
     [50,57,61,65].forEach((m,i)=>pluck(out,t+i*.074,m,2.18,.115))
    }
    end.release=setTimeout(()=>{if(mix===end)silence()},2500);break
   }
  }
 }
 return {enable,pause,tick,cue,destroy}
};
