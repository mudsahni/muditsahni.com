'use strict';
// Coordinates are in hundredths of the distance to the apparition.
// Reuse the silhouettes at either resolution and mirror the whole rig for left strikes.
window.drawIron=(()=>{
 const paths=new Map();
 const ink='#090611',gold='#ffb341',glint='#fff0be',plum='#523477';
 function shape(d){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  return paths.get(d)
 }
 function paint(c,color,d){
  c.fillStyle=color;
  c.fill(shape(d))
 }
 function sleeve(c,angle,wrist,pixel){
  c.save();
  c.rotate(angle);
  paint(c,ink,'M-2-6 Q4-9 8-7 L10-7.6 14-6.3 20-6 Q24-1 20 6 L14 6.2 11 7.2 6 6.3 Q-8 8-2-6');
  paint(c,pixel?plum:'#362031','M-2-6 Q5-9 8-7 L10-7.6 14-6.3 20-6 19-3 13-4 11-1 8-4 8-1 5-4 0-2Z');
  paint(c,pixel?gold:'#bb6027','M-2-6 Q4-9 8-7 L5-6.6 1-5 M8-7 10-7.6 15-6 11-6 10-4 M16-6 20-6 20-5Z');
  paint(c,pixel?plum:'#251b23','M1 4 7 5 11 2 9 5 15 3 20 4 20 5 10 6Z');
  if(!pixel){
   paint(c,glint,'M0-6.6 3-7.4 5-7.2 2-6.4 M8-6 9-6 8-4 M13-4 16-4 14-3 M2-3 3-3 3-2Z');
   paint(c,'#6f402d','M4-5 8-6 7-4 M12-6 14-5 9-2 M1 2 4 1 3 2Z')
  }
  if(wrist){
   paint(c,ink,'M14-6.5 21-6 21 6 14 6.5Z');
   paint(c,pixel?gold:'#683216','M14-6.5 15.5-6.4 16 6.2 14.5 6.4 M17-6.2 18-6 18.5 6 17.5 6Z');
   c.fillStyle='#2a1322a6';c.fillRect(14,0,5,6)
  }
  c.restore()
 }
 function iron(c,len,pixel){
  const r=pixel?1.92:1.13;
  c.fillStyle=ink;c.fillRect(-2,-r-.5,len+2,2*r+1);
  c.fillStyle=pixel?'#9a4f49':'#733728';c.fillRect(2,-r,len-2,r*1.5);
  c.fillStyle=gold;c.fillRect(2,-r,len-2,pixel?1.5:.75);
  c.fillStyle=glint;c.fillRect(len*.63,-r,len*.20,1);
  c.fillStyle=pixel?'#b38bea':'#b5a4b3';c.fillRect(5,r-.7,len-5,.7);
  if(!pixel){
   c.fillStyle='#3c211d';
   for(let i=8;i<len-2;i+=5.8+Math.cos(i)*3)c.fillRect(i,-r,.35,.36*r);
   c.fillStyle=glint;c.fillRect(7,-r,9,.5)
  }
  c.fillStyle=glint;c.fillRect(len-1.5,-r,1.5,2*r);
  // Knuckles wrap over the shaft. The thumb crosses the index finger.
  paint(c,ink,'M-6-4 -4-6 -1-5 1-6 5-5 7-2 5 4 2 5-3 4-6 3Z');
  paint(c,pixel?plum:'#56303c','M-5-4 -4-6 -1-5 1-6 5-5 6-2 3-3 1-2-2-3-4 1Z');
  paint(c,pixel?gold:'#9c511f','M-5-4 -4-6 -1-5 -4-4 M0-5 1-6 5-5 6-2 4-4 2-3Z');
  paint(c,pixel?plum:'#271a23','M-4 2 2 4 5 2 3 4 1 4.5-3 4Z');
  if(!pixel)paint(c,'#b06642','M-3-3 -2-4-3 1 M0-3 1-4 0 0 M2-2 5-4 4-2 1 1Z')
 }
 return function drawIron(c,x,y,dx,dy,progress,pixel){
  const size=Math.hypot(dx,dy)/100;
  if(!(size>0&&progress>0&&progress<1))return;
  const t=Math.min(1,progress/.26,(1-progress)/.40);
  const reach=t*t*(3-2*t),fold=1-reach;
  // Two 20-unit bones solve toward a wrist sliding out of the side window.
  const wrist=39.5-28*fold,theta=Math.acos(wrist/40);
  const elbow=wrist/2,drop=20*Math.sin(theta);
  c.save();
  c.translate(x,y);
  c.scale(dx<0?-size:size,size);
  // Keep the tucked elbow behind the door and clear of the rear glass.
  c.clip(shape('M-5-120H120V120H-5Z'));
  c.rotate(Math.atan2(dy,Math.abs(dx)));
  c.translate(-16*fold,0);
  // A rod initially pointing out of the picture plane swings into profile.
  c.scale(1,(pixel?.85:.64)*Math.min(1,t*4));
  sleeve(c,theta,false,pixel);
  c.translate(elbow,drop);
  sleeve(c,-theta,true,pixel);
  c.translate(elbow+4.5,-drop);
  c.rotate(-.31*fold);
  iron(c,Math.max(6,64*reach),pixel);
  c.restore()
 }
})();
