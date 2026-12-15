'use strict';
const arcadeGame=(()=>{
 const el=id=>document.getElementById(id), canvas=el('flight'), ctx=canvas.getContext('2d');
 const field=el('playfield'), overlay=el('overlay'), action=el('startGame'), pause=el('pauseGame'), sound=el('soundToggle');
 let frame=0,time=0,last=0,held=false,mode='off',lives,score,bonus,stars=0,hurt,run,runningTime,Y,V,objects,parts,next,wave,reduced;
 let best=0,sfx=true,audio=null,W=450,H=240,X=90;
 try{sfx=localStorage.empArcadeMuted!=='yes'}catch{}
 const cream='#fff2ca',gold='#ffce49',flame='#fa5327',black='#100e20';
 // The head has its own pivot. The mouth anchor is shared by both the art
 // and emission, so the trail stays attached through a change of direction.
 const cap=[
 '       kkkkkkkkk',
 '     kkgggggggggkk',
 '   kkggghhhgggggggk',
 '  krrrrrrrrrrrrrrrrk',
 ' krrrooooooooooorrrok',
 ' kggrgggggggggggggggkkk',
 ' kggkkkkkkkkkkkkkkgggggkk',
 'kgggkwwbkkkbwwbkkkgggggggk',
 'kgggkbbkkkkbbkkkkgggggkkgk',
 'kgaagkkkkggkkkkkaggggggggk',
 'kggaagggggggggggggghhhhhhk',
 'kaaggggghhhhhhkkkkkkkkkkk',
 ' kaagggghhhhhhkwkwkkwkwk',
 '  kaagggghhhahkkkkkkk',
 '   kkaaaaghhakkrkk',
 '     kkkkkkkkkkk'];
 const suit=[
 '      kkkkkkkkk',
 '    kkwwwwwwwwwkk',
 '   kwccrrrrrrrccwk',
 '   kbwwwccccccwwwk',
 '  kwmbbwwwwwwwccwk',
 '  kcmwwcccrrrwwwk',
 '  kbcwccwccccccwk',
 '   kbccccwwwwcck',
 '    kkbbcccccbk',
 '      kkkkkkkk'];
 const boot=[' kccck','kwwwwk','krrrrok','kkkkkkk'];
 const palette={k:'#101025',a:'#26765e',g:'#76cc70',h:'#c3ef87',b:'#5795b3',c:'#abc5ce',w:'#fff9d7',r:'#ef3e25',o:'#ff9b57',m:'#48516d'};
 const slime={edge:'#142d34',low:'#10ba70',body:'#91fc21',light:'#deff45',glint:'#ffffba'};
 // Store the opaque runs rather than drawing one rectangle per pixel.
 function pixels(rows){
  const runs=[];
  rows.forEach((row,y)=>{for(let x=0;x<row.length;){
   let end=x+1;while(row[end]===row[x])end++;
   if(row[x]!==' ')runs.push([x,y,end-x,palette[row[x]]]);x=end
  }});
  return (x,y)=>{for(const [dx,dy,len,col] of runs)rect(x+dx,y+dy,len+.26,1.24,col)}
 }
 const head=pixels(cap),jacket=pixels(suit),foot=pixels(boot);
 const saucer=pixels([
 '         kkkkk','       kkccccckk','      kcwwbmbmbck','      kwbgwggwgbk',
 '     kcmggaggaggmk','    kkkbbbbbbbbbkkk','  kkwwwwwwwwwwwwwwwkk',
 ' kccrrcccrrcccrrccccck','kmmmmmmmmmmmmmmmmmmmmmk',' kkkbbbbbbbbbbbbbbbkkk',
 '    kkkkkkkkkkkkkkk','        ooowooo'
 ]);
 const rainbow=['#26234c','#9b54fe','#47e5fd','#75f85e','#ffee60','#ff9820','#ff3064'];
 let streak,fever,callout,compact=false;
 // A five-pointed star with a cut-out drop. Unlike the four-point gold
 // sparks, this one charges both the dino and the new parcels of its jet.
 const toxin=['#102928','#04a886','#75ff51','#d5ff19','#ffffbd'];
 const potency=4;
 let acid=0,melting=[],chargeId=0,chargeReadout=-1;
 function acidStar(o){
  ctx.save();ctx.translate(o.x,o.y);
  const breath=reduced?0:Math.sin(time*6+o.trio);
  ctx.rotate(.1*breath);
  const outline=[];
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5,r=(j%2?6.7:13.1)+breath*.7;
   outline.push([r*Math.sin(a),-r*Math.cos(a)])
  }
  circle(0,0,15,'#33ffbc29');
  poly(outline,black);ctx.scale(.83,.83);poly(outline,toxin[2]);
  ctx.scale(.78,.78);poly(outline,toxin[3]);
  circle(0,1,4.4,black);poly([[-4,1],[0,-6],[4,1]],black);
  rect(-2,.5,2,2,cream);
  ctx.restore();
  if(reduced)return;
  for(let i=0;i<3;i++){
   const a=time*2+i*Math.PI*2/3;
   rect(o.x+Math.sin(a)*13-1,o.y+Math.cos(a)*13-1,2,2,i?toxin[2]:cream)
  }
 }
 function charge(){
  chargeId++;acid=potency;
  playCue('charge')
 }
 function fieldGlow(p){
  ctx.save();ctx.translate(p.x,p.y);
  const r=22+(reduced?0:Math.sin(time*8)*1.2);
  circle(0,0,r,'#80ff502b');
  for(let j=0;j<3;j++){
   const a=(reduced?0:time*3.2)+j*2*Math.PI/3;
   ctx.beginPath();ctx.arc(0,0,r,a,a+1.32);
   ctx.strokeStyle='#135851';ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle=acid<.8?cream:toxin[2];ctx.lineWidth=1.6;ctx.stroke();
   const x=r*Math.cos(a),y=r*Math.sin(a);
   circle(x,y,2.7,black);circle(x,y,1.85,toxin[3])
  }
  ctx.restore()
 }
 function melt(o){
  acid=0;
  melting.push({x:o.x,y:o.y,r:o.r,rot:o.rot,t:0});
  burst(o.x,o.y,toxin[2]);o.x=-100;
  playCue('fizz')
 }
 // The rock visibly dissolves from the outside in. Hot flecks rise,
 // heavy syrup falls. The whole effect is decorative after first contact.
 function fizz(o){
  const u=o.t/.63,d=1-u;
  ctx.save();ctx.translate(o.x,o.y);
  const core=o.r*Math.max(0,1-u*1.84);
  if(core>.3){
   ctx.save();ctx.rotate(o.rot+o.t*5);ctx.scale(core,core);
   poly(rockShape,toxin[2]);ctx.scale(.78,.78);poly(rockShape,u<.24?'#54213a':toxin[1]);
   circle(.33,-.2,.28,toxin[3]);circle(-.38,.4,.16,toxin[3]);ctx.restore()
  }
  if(!reduced){
   for(let j=0;j<10;j++){
    const x=(j-4.5)*o.r*.22,y=o.r*(-.48+noise(j)*.58+4.8*u*u);
    const h=(7+11*noise(j*3))*d;
    rect(x,y,2.4*d,h,toxin[1]);rect(x,y+h*.34,1.6*d,h*.7,toxin[3]);
    const a=j*2.4,r=2+u*34;
    circle(r*Math.sin(a),r*Math.cos(a)-14*u,3*d,toxin[2])
   }
  }
  ctx.globalAlpha=Math.min(1,d*3);
  ctx.font='700 13px Cond, sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
  ctx.strokeStyle=black;ctx.fillStyle=toxin[3];ctx.rotate(-.16);
  const y=o.y<53?31:-19-u*10;
  ctx.strokeText('FSSST!',2,y);ctx.fillText('FSSST!',2,y);
  ctx.restore()
 }

 // A perfect trio powers a short rainbow burst, without changing the handling.
 function perfect(){
  fever=3.8;bonus+=100;callout={x:X+9,y:Y<67?Y+46:Y-21,t:0};
  playCue('trio')
 }
 function burp(){
  if(!callout||callout.t>1.08)return;
  const {x,y,t}=callout;
  ctx.save();ctx.translate(x+14*t,y-19*t);
  const pop=1+.28*Math.sin(Math.min(1,t/.3)*Math.PI);
  ctx.scale(pop,pop);ctx.rotate(-.12);
  ctx.globalAlpha=Math.min(1,(1.08-t)*4);
  ctx.lineWidth=3;ctx.lineJoin='round';ctx.font='700 17px Cond, sans-serif';
  ctx.strokeStyle=black;ctx.fillStyle=gold;ctx.strokeText('BURP!',0,0);ctx.fillText('BURP!',0,0);
  ctx.fillStyle=cream;ctx.font='700 9px DM, sans-serif';ctx.strokeText('+100',6,10);ctx.fillText('+100',6,10);
  ctx.restore()
 }
 let jet=[],spray=[],pressure=0,streamId=0,spitting=false,bubble=0;
 function pose(){
  const ready=mode==='ready',small=compact;
  const x=ready?W*(small? .135 : .14):X;
  const y=ready?(small?H*.181:Y)+Math.sin(time*2)*4:Y;
  const s=ready?(small?1.01:1.45):1;
  const pitch=.03+pressure*.36+Math.max(-.16,Math.min(.28,V*.0016));
  // The snout turns down before the first bright pixels clear the jaw.
  return {x,y,s,pitch,mx:x+s*(10*Math.cos(pitch)+Math.sin(pitch)),my:y+s*(10*Math.sin(pitch)-Math.cos(pitch))}
 }
 function dino(p){
  const {x,y,s,pitch}=p, wave=Math.sin(time*13);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(s,s);
  if(hurt>0&&Math.floor(hurt*12)%2===1)ctx.globalAlpha=.46;
  // Squash the legs up into the suit at the top of each kick.
  for(const side of [-1,1]){
   const knee=-5.5+4.5*side,kick=Math.round(1.75*side*wave);
   rect(knee+1,6,5,6-kick,black);
   rect(knee+2,7,3,4-kick,palette.b);
   foot(knee,10-kick)
  }
  const tail=5+Math.sin(time*7)*2;
  poly([[-6,5],[-14,5],[-22,tail-6],[-18,tail+3],[-14,10],[-5,10]],black);
  poly([[-6,6],[-15,6],[-20,tail-3],[-17,tail+2],[-12,9],[-6,9]],palette.g);
  jacket(-12,0);
  ctx.save();ctx.rotate(pitch);
  // Red ties trail the wake independently of the jaw.
  for(let i=0;i<2;i++){
   const dy=i*3-10,tip=dy+Math.sin(time*10+i*3)*2.1+i*2;
   poly([[-5,dy],[-13,dy-1],[-20-i*3,tip],[-16,tip+1.5],[-20-i*2,tip+3],[-11,dy+2],[-7,dy+2]],i?palette.r:palette.o)
  }
  head(-9,-14);
  const gape=Math.round(pressure*4.5);
  poly([[3,-2],[14,-2],[13,1+gape],[4,2]],black);
  rect(6,-1,6,1+gape,palette.r);
  rect(3,1+gape,12,3,black);rect(4,1+gape,10,2,palette.g);
  for(let i=6;i<15;i+=3)rect(i,0+gape,1,1,cream);
  for(let i=6;i<16;i+=4){rect(i,-2,2,1,cream);rect(i,-1,1,1,cream)}
  if(time%4<.16)star(4,-6,3,cream);
  if(pressure>.02){
   rect(7,0,6,2+gape,acid?toxin[3]:fever>0?gold:slime.body);
   rect(8,-.5,2,3+gape,slime.glint);
  }
  ctx.restore();
  // Tiny arm
  rect(-8,4,6,4,black);rect(-7,4,4,3,cream);rect(-5,6,4,2,palette.c);
  ctx.restore()
 }
 function fire(dt,active,preview=false){
  if(active&&!spitting){
   streamId++;bubble=0;pressure=.63;
   if(!preview)playCue('thrust',acid?1.44:1)
  }
  spitting=active;
  pressure=active?Math.min(1,pressure+dt*7):Math.max(0,pressure-14*dt);
  if(!active)return 0;
  const flow=pressure*(.99+.045*Math.sin(time*41)+.036*Math.sin(time*73));
  const p=pose();
  bubble-=dt;
  if(bubble<0){
   bubble=.13+Math.random()*.075;
   if(!preview)playCue(acid?'spray':'puff',1-.00047*V+.048*Math.sin(time*18))
  }
  // The pressure pulse changes jet width. A steady exit speed keeps the leading edge ahead of the spray.
  jet.push({x:p.mx,y:p.my,charge:acid?chargeId:0,rainbow:fever>0,vx:(preview&&compact?-106:-18)+11*Math.sin(time*29),vy:(preview?0:V)+410+7*Math.sin(time*19),age:0,id:streamId,r:(3.4+Math.sin(43*time)*.42)*p.s*flow});
  return flow
 }
 function splash(x,y,vx,vy,r){
  spray.push({x,y,vx,vy,r,color:acid?toxin[2]:fever>0?rainbow[1+Math.floor(6*Math.random())]:slime.body,age:0,life:.21+Math.random()*.16})
 }
 function drift(dt){
  for(let b of jet){
   b.age+=dt;b.vx-=dt*1260;b.vy+=dt*335;
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(Math.random()<dt*9&&!reduced)splash(b.x,b.y,b.vx+(Math.random()-.5)*204,b.vy*.63,.65+Math.random()*1.45);
   if(b.y>=H-11){
    b.y=H-10;
    if(!reduced&&b.x>0)for(let i=0;i<2;i++)splash(b.x,b.y,-125+Math.random()*210,-35-Math.random()*122,Math.random()*1.95+1);
    b.dead=true
   }
  }
  for(const d of spray){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx-=dt*370;d.vy+=dt*760;d.age+=dt}
  jet=jet.filter(b=>!b.dead&&b.age<.47&&b.x>-8);
  spray=spray.filter(d=>d.age<d.life&&d.y<H-7&&d.x>0)
 }
 // A ribbon of time-ordered parcels. A new squeeze gets its own trail.
 function plume(p){
  if(jet.length){
   const chain=jet.slice();
   if(spitting)chain.push({x:p.mx,y:p.my,age:0,id:streamId,r:3.3*p.s});
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   for(const [color,offset,weight,rain]of [[slime.edge,0,2.34,0],[slime.low,0,1.99,1],[slime.body,.15,1.54,2],[slime.light,.25,.91,3],[slime.glint,.48,.31,4],[null,0,0,5],[null,0,0,6]]){
    let lastInk;
    for(let i=1;i<chain.length;i++){
     const a=chain[i-1],b=chain[i];
     if(a.id!==b.id||(!a.rainbow&&!color))continue;
     const isRainbow=a.rainbow;
     const paint=a.charge&&rain<=4?toxin[rain]:isRainbow?rainbow[rain]:color;
     if(lastInk!==paint){lastInk=paint;ctx.strokeStyle=paint}
     const lane=isRainbow&&rain?(rain-3.5)*.39:offset;
     const ra=a.r*(1+Math.sin(a.age*31)*.08+a.age*1.68),rb=b.r*(1+Math.sin(b.age*31)*.08+b.age*1.68);
     if(!isRainbow&&weight<.4&&Math.sin(a.age*56-time*25)<-.2)continue;
     ctx.lineWidth=ra*(a.charge?1.55:1)*(isRainbow?(rain ? .61 : 2.8):weight);ctx.beginPath();
     ctx.moveTo(a.x+ra*lane,a.y);ctx.lineTo(b.x+rb*lane,b.y);ctx.stroke()
    }
   }
   ctx.restore()
  }
  for(const d of spray){
   let r=d.r*(1-d.age/d.life);
   if(r>.5){
    circle(d.x,d.y,r+.6,slime.edge);circle(d.x,d.y,r,d.color);
    if(r>1.4)rect(d.x,d.y-1,1,1,slime.glint)
   }
  }
 }
 const scenery=Array.from({length:124},(_,i)=>[Math.random(),Math.random()*.88,.16+Math.random(),i%11]);
 const rockShape=[[-.4,-1],[.32,-.91],[.95,-.46],[.86,.41],[.48,.91],[-.14,1],[-.9,.58],[-1,-.38]];
 function noise(x){let a=Math.sin(x*123+441)*4357;return a-Math.floor(a)}
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fill()}
 function star(x,y,r,col){poly([[x,y-r],[x+.25*r,y-.25*r],[x+.83*r,y],[x+.25*r,y+.25*r],[x,y+r],[x-.25*r,y+.25*r],[x-.83*r,y],[x-.25*r,y-.25*r]],col)}
 // A small synthesizer prints a mono sample the first time a cue is
 // played. A held jet uses quiet, overlapping puffs instead of an endless
 // oscillator. No audio work runs in the attract screen.
 const samples=new Map(),voices=new Set(),rate=24000;
 const tau=2*Math.PI;
 function soundArt(cue){
  // Cues are layered from a tuned oscillator and filtered noise. The
  // amplitude follows a short attack, a soft tail and an exponential fall.
  const samples=new Float32Array(rate);
  let count=0,seed=104729;
  function layer(at,duration,hz,to,level,shape='sine',decay=3){
   const n=Math.floor(duration*rate),start=Math.round(at*rate);
   count=Math.max(count,start+n);
   const ratio=Math.pow(to/hz,1/n);
   let phase=0,low=0,high=0;
   for(let j=0;j<n;j++){
    const t=j/n;
    phase=(phase+hz/rate)%1;
    let v;
    if(shape==='air'){
     seed=seed*16807%2147483647;
     low+=Math.min(.95,tau*hz/rate)*(seed/1073741824-1-low);
     high+=Math.min(.9,tau*hz*.24/rate)*(low-high);
     v=(low-high)*1.85
    }else if(shape==='chip'){
     const tri=1-4*Math.abs(phase-.5);
     v=.75*tri+.25*Math.max(-1,Math.min(1,tri*5))
    }else v=Math.sin(tau*phase);
    const env=Math.min(1,j/90,(n-1-j)/260)*Math.exp(-decay*t);
    samples[start+j]+=v*env*level;hz*=ratio
   }
  }
  const ping=(t,hz,len=.22,v=.112)=>{
   layer(t,len,hz,hz*.995,v,'chip',4);
   layer(t,.09,hz*2,hz*2,.32*v)
  };
  switch(cue){
   case 'portal':layer(0,.42,153,593,.11,'chip');ping(.2,740);ping(.3,988);break;
   case 'warp':
    layer(0,.78,280,5800,.15,'air',1.7);
    layer(0,.64,92,988,.115,'chip',1.5);
    [494,740,988,1480].forEach((f,i)=>ping(.22+i*.059,f,.23,.095));break;
   case 'twinkle':ping(0,494,.18);ping(.038,988,.14,.061);break;
   case 'hatch':
    [659,784,988,1319,1568].forEach((f,i)=>ping(.087*i,f,.31,.12));
    layer(.48,.19,654,1644,.11,'chip');break;
   case 'save':layer(0,.4,253,38,.16,'chip');ping(.1,1047);ping(.15,784);ping(.22,1319);break;
   case 'launch':
    [330,494,659,988].forEach((hz,i)=>ping(i*.057,hz,.25,.125));break;
   case 'gold':ping(0,784);ping(.045,1175,.155,.074);break;
   case 'gold2':ping(0,988);ping(.045,1480,.155,.066);break;
   case 'trio':
    [784,988,1175,1568].forEach((hz,i)=>ping(.062*i,hz,.25,.101));break;
   case 'charge':
    layer(0,.24,215,990,.124,'chip',1.75);
    [523,784,1047].forEach((hz,i)=>layer(i*.069,.17,hz,hz*1.5,.104));
    ping(.18,1319,.28);break;
   case 'off':layer(0,.18,587,293,.083,'chip');layer(.094,.16,294,147,.075);break;
   case 'thrust':
    layer(0,.13,238,70,.096,'chip');
    layer(.011,.104,118,370,.09);layer(0,.129,550,1400,.057,'air');break;
   case 'puff': case 'spray':{
    const hot=cue==='spray';
    layer(0,.24,hot?3350:1410,hot?1800:600,hot?.041:.032,'air',1.65);
    layer(0,.13,hot?275:154,hot?390:198,.035,'chip',2);
    for(let i=0;i<4;i++){
     const f=[286,183,385,212][i]*(hot?1.67:1);
     layer(.037*i,.069,f,f*2.88,.065)
    }
    break
   }
   case 'fizz':
    layer(0,.26,264,48,.195,'chip');
    layer(0,.48,3570,660,.146,'air',2);
    for(let i=0;i<11;i++){
     const f=297+(i*269)%616;
     layer(.008+i*i*.004,.072,f,f*2.51,.1-i*.004)
    }
    break;
   case 'impact':
    layer(0,.235,1670,86,.168,'air');layer(.006,.27,228,49,.176,'chip');
    layer(.05,.14,91,36,.144);layer(.066,.12,3120,710,.11,'air');break;
   case 'extinct':
    [392,330,294,196].forEach((hz,i)=>layer(.13+i*.123,.31,hz,hz*(i===3?.39:.949),.148,'chip',2.6));break;
   case 'ready':ping(0,659);ping(.077,988);break;
  }
  return samples.subarray(0,count)
 }
 function enableAudio(){
  if(!sfx)return;
  try{
   if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running')audio.resume().catch(()=>{silence();sfx=false;labelAudio()})
  }catch{sfx=false;labelAudio()}
 }
 function playCue(cue,pitch=1){
  if(!sfx||!audio||voices.size>=16)return;
  if(!samples.has(cue)){
   const pcm=soundArt(cue),buffer=audio.createBuffer(1,pcm.length,rate);
   buffer.getChannelData(0).set(pcm);
   samples.set(cue,buffer)
  }
  const source=audio.createBufferSource(),volume=audio.createGain();
  source.buffer=samples.get(cue);source.playbackRate.value=pitch;
  source.connect(volume).connect(audio.destination);
  const voice={source,volume};voices.add(voice);
  source.onended=()=>{voices.delete(voice);source.disconnect();volume.disconnect()};
  source.start()
 }
 function silence(){
  for(const {source,volume} of voices){
   volume.gain.setTargetAtTime(0,audio.currentTime,.003);
   source.stop(audio.currentTime+.019)
  }
  voices.clear()
 }
 function labelAudio(){
  setLabel(sound,sfx?'sound':'quiet',sfx?'Mute sound':'Turn on sound')
 }

 function background(){
  const grad=ctx.createLinearGradient(0,0,0,H);
  for(let [v,c] of [[0,'#0c1024'],[.43,'#302440'],[.66,'#a73f41'],[.81,'#ff7c3b'],[1,'#33172c']])grad.addColorStop(v,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  for(let [u,v,b,i]of scenery){
   let x=(u*W-run*(.008+.021*b)%W+W)%W,y=v*H;
   ctx.globalAlpha=.55+Math.sin(time*2.2+i*3.7)*.36;
   if(i===0)star(x,y,2.85*b,cream);else rect(x,y,b>.85?1.45:1,1,cream)
  }
  ctx.globalAlpha=1;
  const mx=W*.76,my=H*.52,mr=H*.3;
  const sun=ctx.createLinearGradient(0,my-mr,0,my+mr);
  sun.addColorStop(0,'#fff2a2');sun.addColorStop(.44,'#ff9653');sun.addColorStop(1,'#ed3323');
  circle(mx,my,mr,sun);
  ctx.save();ctx.clip();
  for(let i=0;i<10;i++)rect(mx-mr,my-12+i*8,mr*2,i*.6,'#ac4142');
  ctx.restore();
  // The pilot from the cover occasionally tries to catch up in the distance.
  const sx=(time*29+W*.41)%(W+268)-144,sy=49+9*Math.sin(time*2.18);
  if(sx>-21&&sx<W+20){
   ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.cos(time*2.18)*.14);
   ctx.globalAlpha=.82;
   if(Math.sin(time*1.57)>.15){
    const haze=ctx.createLinearGradient(0,4,0,82);
    haze.addColorStop(0,'#fff3948c');haze.addColorStop(1,'#ffcd4011');
    poly([[-3,5],[4,5],[23,82],[-33,80]],haze)
   }
   saucer(-11,-6);
   rect(-7+Math.floor(time*7)%4*5,1,2,1,cream);ctx.restore()
  }
  for(let j=0;j<3;j++){
   let col=['#813345','#49243a','#291b31'][j];
   for(let i=0;i<W;i+=2){
    let k=Math.floor((i+run*(j+1)*.055)/2);
    let h=Math.round(H*(.72+j*.09)+Math.sin(k*.096+j)*9+Math.sin(k*.026+2*j)*15+Math.sin(k*.216)*3+noise(k)*3);
    rect(i,h,2,H-h,col)
   }
   if(j===1){
    for(let origin=W-run*.17%(W+120);origin>-105;origin-=W+120){
     let y=H*.69;
     rect(origin,y+35,92,30,col);
     for(let i=0;i<6;i++){
      let a=origin+5+i*14,height=[0,13,23,0,0,0][i];
      rect(a,y+height,7,37-height,col);rect(a-2,y+height,11,3,col);rect(a-2,y+31,11,4,col)
     }
     rect(origin+44,y-4,40,4,col);rect(origin+50,y-6,31,2,col)
    }
   }
  }
  for(let i=0;i<W;i+=2){let k=Math.floor((i+run*.56)*.5),y=H-11+Math.round(4*Math.sin(k*.045)+noise(k)*2);rect(i,y,2,18,black);rect(i,y,2,1,'#cd6048')}
 }
 function meteor(o){
  ctx.save();ctx.translate(o.x,o.y);ctx.scale(o.r,o.r);
  const flicker=.34*Math.sin(time*19+o.rot);
  for(let i=0;i<11;i++){
   const t=(time*2.3+i*.291)%1,track=Math.sin(i*713+o.rot)*.84;
   ctx.fillStyle=i%2?'#ff873c':'#ffd280';ctx.globalAlpha=1-t;
   ctx.fillRect(.67+t*3.85,track,.15+.21*t,.095)
  }
  ctx.globalAlpha=1;
  poly([[.1,-.93],[3.3,-.52],[1.72,-.21],[4.05+flicker,.04],[1.52,.37],[2.31,.62],[.1,.97]],'#ee5027');
  poly([[0,-.81],[2.45,-.42],[1,-.23],[2.97+flicker,0],[1.41,.5],[0,.93]],'#ffbd53');
  ctx.rotate(o.rot+time*1.65);poly(rockShape,'#ffd07d');ctx.scale(.89,.89);poly(rockShape,'#984b47');
  poly([[-1,-.38],[-.4,-1],[.3,-.89],[.08,-.49],[.58,.12],[.48,.91],[-.14,.99],[-.9,.58]],'#52243a');
  for(const [x,y,r] of [[-.22,-.38,.26],[.33,.31,.22],[-.53,.37,.13]]){
   circle(x+.07,y+.06,r,'#ba5f48');circle(x,y,r,'#321e34')
  }
  ctx.restore()
 }
 // A black hole replaces a whole wave so the approach is always clear.
 const cyan='#6afff8',gum='#ff5199',violet='#8640ee';
 let gate,gateWave,rift,wing,saves,banner;
 const trail=Array.from({length:16},(_,i)=>({
  arrival:1.05+i*.33, height:49*Math.sin(i*.46)
 }));
 const hatchAt=8,riftLength=trail[trail.length-1].arrival+.88;
 function notice(text,color,duration){
  banner={text,color,life:duration};
  el('flightStatus').textContent=text
 }
 function title(text,x,y,size,color){
  ctx.save();ctx.font='700 '+size+'px Cond,sans-serif';ctx.textAlign='center';
  ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle=black;ctx.fillStyle=color;
  ctx.strokeText(text,x,y);ctx.fillText(text,x,y);ctx.restore()
 }
 function oval(x,y,w,h,c){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fillStyle=c;ctx.fill()
 }
 function orbit(x,y,w,h,a,b,c,s){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,a,b);ctx.strokeStyle=c;ctx.lineWidth=s;ctx.stroke()
 }
 function hungry(){
  const {x,y}=gate, t=reduced?0:time, size=1+.045*Math.sin(t*6);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size);
  for(let i=0;i<3;i++)circle(0,0,53-i*6,i===2?'#da6ffe6e':'#9047ec42');
  ctx.save();ctx.rotate(-.28);
  orbit(0,0,54,11,0,tau,black,9);
  orbit(0,0,54,11,0,tau,gum,5);
  orbit(0,0,54,11,0,tau,cream,2);
  ctx.restore();
  circle(0,0,39,black);circle(0,0,36,cyan);circle(0,0,33,violet);circle(0,0,29,'#0c0821');
  for(let i=0;i<4;i++){
   let a=i*tau/4+t*2;
   orbit(0,0,34,34,a,a+.86,i%2?cream:gum,3);
   orbit(0,0,31,31,a+.47,a+1.01,cyan,1);
   star(43*Math.cos(a),43*Math.sin(a),4,i%2?cyan:cream)
  }
  const gape=1+.09*Math.cos(t*6);
  ctx.save();ctx.scale(1,gape);
  oval(0,7,21,17,'#aa2557');oval(0,6,20,15,'#290e31');
  oval(-5,17,11,4,gum);rect(-11,15,6,1,'#ffabbd');
  for(let i=-1;i<2;i++)poly([[i*9-4,-7],[i*9+4,-7],[i*9,-1]],cream);
  ctx.restore();
  for(const side of [-1,1]){
   const u=side*8;
   oval(u,-14,9,11,black);oval(u,-14,7,9,cream);
   oval(u-2,-12,4,6,black);rect(u-5,-15,2,2,cream)
  }
  ctx.rotate(-.28);orbit(0,1,54,22,.01,Math.PI-.01,black,8);
  orbit(0,1,54,22,.01,Math.PI-.01,gum,5);orbit(0,1,54,22,.01,Math.PI-.01,cream,2);
  ctx.restore();
  if(x>X+36&&x<W-14)title('FLY IN!',Math.min(W-25,x),y-47,14,cyan)
 }
 // The rift uses a separate clock, so the difficulty curve, acid and jet
 // power all resume exactly where the player left them.
 function enterRift(){
  rift={time:0,hits:0,flip:gate.y>120?-1:1,earned:false,nodes:trail.map(node=>({...node}))};
  gate=null;objects=[];callout=banner=null;playCue('warp');
  el('flightStatus').textContent='Collect 8 stars to hatch a wingman!';
  burst(X,Y,cyan)
 }
 function starRoad(dt){
  rift.time+=dt;
  if(rift.time>=riftLength){
   if(!rift.earned)notice(rift.hits+' / 8  ·  TRY NEXT PORTAL!',cream,1.55);
   else if(rift.hits===trail.length){bonus+=800;notice('CLEAN SWEEP!  +800',gold,1.7);playCue('hatch')}
   rift=null;objects=[];next=.1;
   return
  }
  for(const node of rift.nodes){
   const x=X+(node.arrival-rift.time)*Math.min(196,W*.49);
   const y=120+rift.flip*node.height;
   if(node.taken)continue;
   if((X-x)**2+(Y-y)**2<=24**2){
    node.taken=true;stars++;rift.hits++;bonus+=50;burst(x,y,gold);
    if(rift.hits===hatchAt){
     rift.earned=true;bonus+=400;
     if(wing){
      if(lives<3){lives++;notice('EXTRA HEART!  +400',gum,1.65)}
      else{bonus+=400;notice('DOUBLE HATCH!  +800',gold,1.65)}
     }else{
      wing={y:Y,age:0};
      notice('HATCHED!  1 FREE HIT',cyan,2.1)
     }
     playCue('hatch')
    }else playCue('twinkle',2**([0,3,5,7,10,12,15,17][(rift.hits-1)%8]/12))
   }
  }
 }
 function nebula(){
  const u=rift.time, t=reduced?0:u;
  const grad=ctx.createLinearGradient(0,0,0,H);
  for(const [p,col]of [[0,'#090d32'],[.4,'#30145c'],[.68,'#812ba4'],[.92,'#2276b1'],[1,'#152853']])grad.addColorStop(p,col);
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  for(let i=0;i<95;i++){
   let [a,b,s,j]=scenery[i];
   const x=(a*(W+55)-t*(12+s*s*123)%(W+55)+W+55)%(W+55)-28;
   if(j===1)star(x,b*H,3*s,cream);
   else rect(x,b*H,1+Math.floor(s*s*11),1,j%3===1?'#de98f7':j%3===2?'#44bfeb':'#fff0d0')
  }
  // Candy-striped ice giant, with a moon and an eclipsing ring.
  const x=W*.81-t*W*.053;
  ctx.save();ctx.translate(x,86);ctx.rotate(-.39);
  orbit(0,0,79,15,0,tau,'#48e6f4',4);
  circle(0,0,51,'#4f45c1');ctx.save();ctx.clip();
  circle(-12,-17,58,'#327cde');circle(-16,-33,54,'#45ccdf');
  for(const [y,w,col]of [[-31,5,'#aaffee'],[-24,2,'#aaffee'],[-14,8,'#30a0d5'],[-5,2,'#327cd5'],[10,6,'#5157d5'],[28,4,'#5143b5']]){
   rect(-55,y,110,w,col)
  }
  ctx.restore();orbit(0,0,77,15,0,Math.PI,'#fc62ab',7);
  orbit(0,0,80,16,0,Math.PI,'#ffcaac',2);
  orbit(0,0,87,20,0,Math.PI,'#aa74ff',1);
  circle(-66,-30,8,gum);circle(-68,-32,6,'#ffbc96');ctx.restore();
  for(let i=0;i<W;i+=3){
   let h=178+Math.round(8*Math.sin((i+t*19)/40)+3*Math.sin((i+t*19)/11));
   rect(i,h,3,70,'#331974')
  }
  for(let i=0;i<11;i++){
   let y=192+.45*i*i;rect(0,y,W,1,'#824de7')
  }
  for(let i=-10;i<10;i++){
   const k=i-(t*1.9%1);
   poly([[W*.55+k*14,192],[W*.55+k*45,240],[W*.55+k*45+2,240]],'#8a45e2')
  }
  for(const a of rift.nodes){
   const x=X+(a.arrival-u)*Math.min(196,W*.49),y=120+rift.flip*a.height;
   if(a.taken||x>W+14||x<-14)continue;
   circle(x,y,13,'#ffbf4b44');star(x,y,12,black);
   star(x,y,10,gold);star(x,y,5,cream)
  }
 }
 const chick=pixels([
 '       kkkk',
 '  kk  krrrrkk',
 '  krkkroooorokkk',
 '  kroorkwkwkrrrrkkk',
 '   krorkwkwkooooookk',
 '    krrkkkkooooook',
 '  kkkrooowwwkkkkk',
 '   krroowwwk',
 '   kkrkkkkk',
 '     kk']);
 function wingman(){
  const flap=Math.sin(time*21), s=1+(reduced?0:.23*Math.max(0,1-wing.age*3));
  ctx.save();ctx.translate(Math.round(X-28),Math.round(wing.y));ctx.scale(s,s);
  circle(0,0,13,'#27ffa842');
  orbit(0,0,13,13,0,tau,cyan,1);
  star(-12,-6,3,cream);
  if(wing.age<.48&&!reduced){
   ctx.rotate(.18*Math.sin(wing.age*40));oval(0,0,8,10,black);oval(0,0,7,9,cream);
   circle(2,-4,3,palette.g);circle(-5,-1,2,palette.g);circle(1,5,2,palette.g);
   if(wing.age>.18)poly([[-7,-2],[-3,1],[0,-3],[4,1],[7,-2],[3,4],[0,0],[-2,3]],black);
   ctx.restore();return
  }
  chick(-9,-4);
  ctx.scale(1,.35+flap*.73);
  poly([[-3,0],[-11,-11],[-11,-3],[-6,4],[0,4]],black);
  poly([[-4,0],[-10,-8],[-9,-3],[-6,2],[-2,2]],palette.o);ctx.restore()
 }
 function flightInfo(){
  if(banner)title(banner.text,W/2,43,14,banner.color);
  else if(rift&&rift.time>.25&&rift.time<riftLength-.22){
   title(rift.earned?'STAR FEAST   '+rift.hits+' / 16':'HATCH A WINGMAN   '+rift.hits+' / 8',W/2,39,14,rift.earned?gold:cyan);
   for(let j=0;j<8;j++){
    const x=W/2-39+j*10;
    rect(x,44,9,5,black);rect(x+1,45,7,3,j<rift.hits-(rift.earned?hatchAt:0)?gold:'#634987')
   }
  }
 }
 function paint(){
  if(!rift)background();else{
   const edge=Math.min(rift.time,riftLength-rift.time);
   if(reduced||edge>=.42)nebula();
   else{
    // Expand the portal around the pilot, then close on the way out.
    const r=35+Math.hypot(W,H)*(edge/.42)**2;
    background();ctx.save();circle(X,Y,r,black);ctx.clip();nebula();ctx.restore();
    orbit(X,Y,r,r,0,tau,violet,8);orbit(X,Y,r,r,0,tau,cyan,3);
    orbit(X,Y,r+8,r+8,0,tau,gum,1)
   }
  }
  if(gate)hungry();
  const player=pose();if(mode!=='over')plume(player);
  for(const o of objects){
   if(o.acid)acidStar(o);
   else if(o.star){
    const r=9+Math.sin(time*7)*1.1;
    star(o.x,o.y,r+2.6,black);star(o.x,o.y,r,gold);star(o.x,o.y,5,cream)
   }
   else meteor(o)
  }
  for(let p of parts){ctx.globalAlpha=Math.min(1,p.life*4);rect(p.x,p.y,p.s,p.s,p.color)}
  ctx.globalAlpha=1;
  if(mode!=='over'){if(acid)fieldGlow(player);dino(player);if(mode==='running')burp()}
  if(wing&&mode!=='over')wingman();
  for(const o of melting)fizz(o);
  if(mode==='running')flightInfo()
 }
 function burst(x,y,c){
  for(let i=0;i<18;i++)parts.push({x,y,vx:Math.random()*160-104,vy:Math.random()*164-82,s:1+Math.random()*3,life:.25+Math.random()*.47,color:i%3?c:cream})
 }
 function hud(){
  const deci=Math.ceil(acid*10);
  if(deci!==chargeReadout){
   chargeReadout=deci;
   const badge=el('acidClock');
   badge.hidden=!deci;
   if(deci){
    badge.style.setProperty('--charge',deci/(10*potency));
    el('acidTime').textContent=(deci/10).toFixed(1)+'s'
   }
  }
  score=Math.floor(run/6)+bonus;
  const digits=String(score).padStart(5,'0'),hearts='♥'.repeat(lives)+'♡'.repeat(3-lives);
  if(el('score').textContent!==digits)el('score').textContent=digits;
  if(el('hearts').textContent!==hearts){
   el('hearts').textContent=hearts;
   el('hearts').setAttribute('aria-label',lives+(lives===1?' life':' lives'));
  }
 }
 function spawn(){
  if(wave===gateWave){
   gate={x:W+54,y:gateWave===4?124:Math.random()<.5?98:151};
   gateWave+=8;playCue('portal');
   el('flightStatus').textContent='Black hole ahead. Fly into its mouth!';
   return
  }
  let gap=Math.max(.69,1.34-runningTime*.012);
  const h=H-48,which=wave%6;
  let mid=which===0?h*.68:which===1?H-29:which===3?35:32+Math.random()*(h-36);
  const r=which===1||which===3?19:13+Math.random()*7;
  objects.push({x:W+24,y:mid,rot:Math.random()*7,r});
  let sy=Math.max(35,Math.min(H-39,mid+(mid>H*.42?-1:1)*(56+Math.random()*30)));
  if(runningTime>14&&wave%3===0)objects.push({x:W+24,y:sy>H*.49?31:H-30,rot:0,r:16});
  for(let j=0;j<3;j++)objects.push({x:W+10+j*20,y:sy+Math.sin(j*1.57)*7,r:8,star:true,acid:wave%4===0&&j===1,trio:wave});
  wave++;next=gap;
 }
 function update(dt){
  const speed=Math.min(1.14,.53+runningTime*.009)*Math.min(287,W*.87);
  run+=speed*dt;
  if(banner&&(banner.life-=dt)<=0)banner=null;
  hurt=Math.max(0,hurt-dt);
  if(!rift){
   runningTime+=dt;
   if(acid>0&&acid<=dt)playCue('off');
   acid=Math.max(0,acid-dt);fever=Math.max(0,fever-dt)
  }
  for(const o of melting){o.t+=dt;o.x-=speed*.22*dt}
  melting=melting.filter(o=>o.t<.63);
  if(callout)callout.t+=dt;
  const thrust=fire(dt,held);
  V=Math.max(-165,Math.min(165,V+(383-902*thrust)*dt));Y+=V*dt;
  drift(dt);
  if(Y>H-26||Y<25){Y=Math.max(25,Math.min(H-26,Y));V=0}
  if(wing){
   wing.age+=dt;
   wing.y+=(Math.max(20,Math.min(H-18,Y-15+Math.sin(time*5)*5))-wing.y)*dt*9
  }
  if(gate){
   gate.x-=(W*.49+24)*dt;
   if((gate.x-X)**2+(gate.y-Y)**2<42**2)enterRift();
   else if(gate.x<-56){gate=null;next=.05}
  }
  if(rift)starRoad(dt);
  else if(!gate){next-=dt;if(next<=0)spawn()}
  for(let o of objects){
   o.x-=speed*dt;
   const contact=(o.x-X)**2+(o.y-Y)**2<=(o.r+(o.star?12:8))**2;
   // Only the current dose is active. Old droplets can't spend a later star.
   if(!o.star&&acid>0&&(contact||jet.some(p=>p.charge===chargeId&&
     (o.x-p.x)**2+(o.y-p.y)**2<=(o.r+1.52*p.r)**2))){melt(o);continue}
   if(!contact)continue;
   if(o.star){
    if(o.acid)charge();
    if(streak.id!==o.trio)streak={id:o.trio,count:0};
    stars++;bonus+=25;streak.count++;
    if(streak.count===3)perfect();else if(!o.acid)playCue(streak.count===1?'gold':'gold2');
    burst(o.x,o.y,o.acid?toxin[2]:gold);o.x=-100
   }
   else if(!hurt&&wing){
    burst(o.x,o.y,cyan);burst(X-28,wing.y,gum);
    saves++;wing=null;hurt=1.1;o.x=-100;
    playCue('save');notice('WINGMAN SAVE!',cyan,1.15)
   }
   else if(!hurt){lives--;hurt=1.42;playCue('impact');burst(X,Y,flame);o.x=-100}
  }
  objects=objects.filter(o=>o.x>-86);
  for(let p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
  parts=parts.filter(p=>p.life>0);
  if(!lives){
    hud();best=Math.max(score,best);try{localStorage.empBest=best}catch{}
    playCue('extinct');show('over')
  }
 }
 function loop(now){
  if(mode==='off')return;
  let dt=Math.min(.06,Math.max(0,(now-last)*.001));last=now;
  if(mode==='running'){while(dt>0&&mode==='running'){let d=Math.min(.009,dt);time+=d;update(d);dt-=d}hud();paint()}
  else if(mode==='ready'&&!reduced){while(dt>0){let d=Math.min(.009,dt);time+=d;run+=d*17;fire(d,time%2.64<1.94,true);drift(d);dt-=d}paint()}
  frame=requestAnimationFrame(loop)
 }
 function fresh(){
  gate=rift=wing=banner=null;gateWave=4;saves=0;el('flightStatus').textContent='';
  lives=3;acid=0;melting=[];fever=0;callout=null;streak={};stars=bonus=run=runningTime=hurt=V=wave=time=0;spitting=false;pressure=0;jet=[];spray=[];Y=H*.445;objects=[];parts=[];next=.07;held=false;hud()}
 function show(state){
  field.classList.toggle('demo',state==='ready');
  mode=state;held=false;overlay.hidden=state==='running';field.classList.toggle('playing',state==='running');
  pause.disabled=state==='over'||state==='ready';
  setLabel(pause,state==='paused'?'play':'pause',state==='paused'?'Resume game':'Pause game');
  if(state==='paused'){silence();paint()}
  if(state==='running'){el('gameTitle').textContent='Meteor Dash';last=performance.now();canvas.focus({preventScroll:true});return}
  el('gStatus').textContent='High score · '+String(best).padStart(5,'0');
  el('gameTitle').textContent=state==='ready'?'Meteor Dash':state==='paused'?'Paused':'Extinct. Again.';
  el('gameText').textContent=state==='ready'?'Green stars melt one rock. Fly into the black hole to hatch a wingman.':
   state==='paused'&&rift?'Catch 8 stars in one trip. Your wingman blocks one hit.':
   score+' points · '+stars+(stars===1?' star':' stars')+(saves?' · '+saves+(saves===1?' save':' saves'):'');
  action.textContent=state==='paused'?'Resume':state==='over'?'Play again':'Start game';
  action.focus({preventScroll:true});
 }
 function start(){
  enableAudio();silence();
  if(mode!=='paused'){fresh();playCue('launch')}
  show('running')
 }
 function toggle(){if(mode==='running')show('paused');else if(mode==='paused')start()}
 function resize(){
  compact=field.clientWidth<805;
  let w=Math.max(230,Math.round(240*field.clientWidth/field.clientHeight));
  if(w!==W){if(gate)gate.x*=w/W;objects?.forEach(o=>o.x*=w/W);jet=[];spray=[]}W=w;X=W*.19;
  canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false
 }
 canvas.tabIndex=-1;
 action.onclick=start;pause.onclick=toggle;
 sound.onclick=()=>{
  sfx=!sfx;
  if(sfx){enableAudio();playCue('ready')}else silence();
  try{localStorage.empArcadeMuted=sfx?'no':'yes'}catch{}
  labelAudio();
  if(mode==='running')canvas.focus({preventScroll:true})
 };
 canvas.onpointerdown=e=>{if(mode==='running'){e.preventDefault();canvas.setPointerCapture(e.pointerId);held=true}};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>held=false;
 canvas.oncontextmenu=e=>e.preventDefault();
 document.addEventListener('keydown',e=>{
  if(mode==='off')return;
  if(e.code==='KeyP'&&!e.repeat){e.preventDefault();toggle();return}
  if(!['Space','ArrowUp'].includes(e.code)||e.target.tagName==='BUTTON'&&e.target!==action)return;
  e.preventDefault();if(e.repeat)return;
  if(mode!=='running')start();held=true
 });
 document.addEventListener('keyup',e=>{if(['Space','ArrowUp'].includes(e.code))held=false});
 function suspend(){if(mode==='running')show('paused');else silence()}
 window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 new ResizeObserver(()=>{if(mode!=='off'){resize();paint()}}).observe(field);
 return {launch(r){labelAudio();reduced=r;try{best=Number(localStorage.empBest)||0}catch{}resize();fresh();show('ready');for(let i=0;i<34;i++){fire(.007,true,true);drift(.007)}paint();last=performance.now();frame=requestAnimationFrame(loop)},destroy(){silence();cancelAnimationFrame(frame);mode='off';held=false}}
})();
