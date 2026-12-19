/* Horizontal, spring-centred steering. Treat the road itself as a second
   place to put the steering thumb, so either hand can drive. */
'use strict';
window.midnightSteering=function(root,stick,knob,active,act){
 const held=new Set()
 const directions=['ArrowLeft','ArrowRight','KeyA','KeyD']
 let pointer=null,origin=0,deflection=0,radius=40,travel=30
 let value=0,tap=0,remaining=0

 function measure(){
  const box=stick.getBoundingClientRect()
  radius=box.width?Math.min(42,box.width*.42):40
  travel=Math.min(radius,Math.max(0,(box.width-knob.offsetWidth)/2))
  return box.left+box.width/2
 }
 function update(released=false){
  const right=held.has('ArrowRight')||held.has('KeyD')
  const left=held.has('ArrowLeft')||held.has('KeyA')
  const next=pointer===null?Number(right)-Number(left):deflection
  // A light tap should give the same small nudge at 120 Hz as at 30 Hz.
  // An explicit return to neutral, reversal or cancellation takes priority.
  if(released&&next){
   remaining=0
  }else if(!released){
   if(!next||Math.sign(next)!==Math.sign(value)){
    tap=next
    remaining=next ? .068 : 0
   }else if(remaining>0)tap=next
  }
  value=next
  stick.toggleAttribute('data-steering',pointer!==null||!!value)
  knob.style.transform='translate3d('+(value*travel).toFixed(2)+'px,0,0)'
  stick.setAttribute('aria-valuenow',String(Math.round(value*100)))
 }
 function axis(dt=.1){
  if(!active())return 0
  const turn=value||(remaining>0?tap:0)
  remaining=Math.max(0,remaining-dt)
  return turn
 }
 function reset(){
  held.clear()
  const id=pointer
  pointer=null
  tap=deflection=0
  update()
  if(id!==null&&root.hasPointerCapture?.(id))root.releasePointerCapture(id)
 }
 function drag(e){
  if(e.pointerId!==pointer)return
  if(!active()||e.pointerType==='mouse'&&!(e.buttons&1)){reset();return}
  if(e.cancelable)e.preventDefault()
  const dx=e.clientX-origin
  // Ignore a few pixels of tremor, retaining the full range either side.
  const amount=Math.max(0,Math.abs(dx)-3)/Math.max(1,radius-3)
  deflection=amount?Math.sign(dx)*Math.min(1,amount):0
  update()
 }
 function release(e){
  if(e.pointerId!==pointer)return
  pointer=null
  if(e.type!=='pointerup')remaining=tap=0
  update(true)
 }

 root.addEventListener('pointerdown',e=>{
  if(!active()||pointer!==null||e.button!==0)return
  const pad=stick.contains(e.target)
  if(!pad&&e.target.closest('button,a,input,select,textarea,[role="button"],header,#controls,#veil'))return
  // A steering touch can be the second finger while Flare is held.
  const center=measure()
  origin=pad?center:e.clientX
  pointer=e.pointerId
  try{root.setPointerCapture(pointer)}catch{/* Window listeners still receive uncaptured events. */}
  drag(e)
 },{passive:false})
 window.addEventListener('pointermove',drag,{passive:false})
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 root.addEventListener('lostpointercapture',e=>{
  // A child can lose implicit touch capture as we transfer it to the root.
  if(e.target===root)release(e)
 })
 root.addEventListener('contextmenu',e=>{if(pointer!==null)e.preventDefault()})

 function code(e){
  if(e.code&&e.code!=='Unidentified')return e.code
  if(e.key==='a'||e.key==='A')return 'KeyA'
  if(e.key==='d'||e.key==='D')return 'KeyD'
  return e.key===' '?'Space':e.key
 }
 window.addEventListener('keydown',e=>{
  if(!active()||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  const key=code(e)
  if(!directions.includes(key)&&key!=='Space')return
  // Native controls keep their normal Space activation when tab-focused.
  if(key==='Space'&&e.target.closest?.('button,a'))return
  e.preventDefault()
  if(e.repeat||held.has(key))return
  held.add(key)
  if(key==='Space'){act();return}
  if(pointer===null){measure();update()}
 })
 window.addEventListener('keyup',e=>{
  const key=code(e)
  if(!held.delete(key))return
  if(active())e.preventDefault()
  if(key!=='Space'&&pointer===null)update(true)
 })
 window.addEventListener('blur',reset)
 window.addEventListener('pagehide',reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 return {axis,reset}
}
