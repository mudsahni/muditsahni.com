import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, test, vi } from 'vitest'

const source=readFileSync('edition/static/midnight/steering.js','utf8')

function target(name=''){
  const handlers=new Map()
  return {
    addEventListener(type,fn){handlers.set(type,fn)},
    closest(selector){return selector.split(',').includes(name)?this:null},
    fire(type,props={}){
      const event={type,target:this,cancelable:true,preventDefault:vi.fn(),...props}
      handlers.get(type)(event)
      return event
    }
  }
}

function controls(){
  const window=target(),document=target(),root=target(),action=vi.fn()
  const knob={style:{},offsetWidth:40}
  const stick={
    contains:t=>t===stick||t===knob,
    getBoundingClientRect:()=>({left:30,width:100}),
    toggleAttribute:vi.fn(),
    setAttribute:vi.fn()
  }
  Object.assign(root,{
    setPointerCapture:vi.fn(),releasePointerCapture:vi.fn(),hasPointerCapture:()=>true
  })
  let playing=true
  runInNewContext(source,{window,document})
  const wheel=window.midnightSteering(root,stick,knob,()=>playing,action)
  function pointer(type,clientX,props={}){
    const surface=type==='pointerdown'||type==='lostpointercapture'?root:window
    return surface.fire(type,{clientX,pointerId:0,pointerType:'touch',button:0,buttons:1,...props})
  }
  const key=(type,code,props)=>window.fire(type,{code,...props})
  return {window,root,document,stick,knob,action,pointer,key,play:b=>playing=b,...wheel}
}

test('pad responds on touch down and tracks horizontal distance even well outside its circle',()=>{
  const {root,knob,stick,pointer,axis}=controls()
  expect(pointer('pointerdown',31,{target:stick}).preventDefault).toHaveBeenCalledOnce()
  expect(root.setPointerCapture).toHaveBeenCalledWith(0)
  expect(axis()).toBe(-1)
  expect(knob.style.transform).toBe('translate3d(-30.00px,0,0)')
  pointer('pointermove',78,{clientY:1900})
  expect(axis()).toBe(0)
  pointer('pointermove',102.5,{clientY:-25})
  expect(axis()).toBeCloseTo(.5)
  expect(stick.setAttribute).toHaveBeenLastCalledWith('aria-valuenow','50')
  pointer('pointermove',190)
  expect(axis()).toBe(1)
  pointer('pointerup',190)
  expect(axis()).toBe(0)
  expect(stick.toggleAttribute).toHaveBeenLastCalledWith('data-steering',false)
})

test('dragging the road uses the finger position as neutral and works if capture fails',()=>{
  const {root,pointer,axis}=controls()
  root.setPointerCapture.mockImplementation(()=>{throw new Error('Lost capture')})
  pointer('pointerdown',241)
  expect(axis()).toBe(0)
  pointer('pointermove',242)
  expect(axis()).toBe(0)
  pointer('pointermove',212)
  expect(axis()).toBeCloseTo(-2/3)
  for(let i=0;i<120;i++)expect(axis()).toBeCloseTo(-2/3)
  pointer('pointermove',322)
  expect(axis()).toBe(1)
  pointer('pointerup',322)
  expect(axis()).toBe(0)
})

test('another finger can trigger Flare without taking or releasing steering',()=>{
  const {root,pointer,axis,stick}=controls()
  const button=target('button')
  expect(pointer('pointerdown',370,{target:button}).preventDefault).not.toHaveBeenCalled()
  pointer('pointerdown',10,{target:stick,pointerId:1,isPrimary:false})
  pointer('pointerup',370)
  pointer('pointerdown',370,{pointerId:2,target:button})
  pointer('pointermove',200,{pointerId:2})
  pointer('pointerdown',300,{pointerId:3})
  pointer('pointercancel',255,{pointerId:3})
  expect(root.setPointerCapture).toHaveBeenCalledOnce()
  expect(axis()).toBe(-1)
  pointer('pointerup',10,{pointerId:1})
  expect(axis()).toBe(0)
})

test('implicit child capture loss is harmless, actual capture loss and cancellation stop the car turning',()=>{
  const {pointer,axis,knob}=controls()
  pointer('pointerdown',135,{target:knob})
  pointer('lostpointercapture',130,{target:knob})
  expect(axis()).toBe(1)
  pointer('lostpointercapture',130)
  expect(axis()).toBe(0)
  pointer('pointerdown',135,{target:knob})
  pointer('pointercancel',135)
  expect(axis()).toBe(0)
})

test('secondary mouse clicks are ignored and an unreported release is recovered on hover',()=>{
  const {pointer,axis,knob}=controls()
  pointer('pointerdown',140,{target:knob,pointerType:'mouse',button:2})
  expect(axis()).toBe(0)
  pointer('pointerdown',140,{target:knob,pointerType:'mouse'})
  expect(axis()).toBe(1)
  pointer('pointermove',140,{buttons:0,pointerType:'mouse'})
  expect(axis()).toBe(0)
})

test('a pad tap or key press between slow frames is preserved',()=>{
  const {pointer,key,stick,axis}=controls()
  pointer('pointerdown',30,{target:stick})
  pointer('pointerup',30)
  expect(axis()).toBe(-1)
  expect(axis()).toBe(0)
  key('keydown','KeyD')
  key('keyup','KeyD')
  expect(axis()).toBe(1)
  expect(axis()).toBe(0)
})

test('an unsampled road flick uses its full extent, while returning to centre cancels it',()=>{
  const {pointer,axis}=controls()
  pointer('pointerdown',160)
  pointer('pointermove',164)
  pointer('pointermove',230)
  pointer('pointerup',230)
  expect(axis()).toBe(1)
  expect(axis()).toBe(0)
  pointer('pointerdown',160)
  pointer('pointermove',100)
  pointer('pointermove',159)
  pointer('pointerup',159)
  expect(axis()).toBe(0)
})

test('keys stay held independently and releasing one direction restores the other',()=>{
  const {key,axis,pointer,knob}=controls()
  expect(key('keydown','ArrowLeft').preventDefault).toHaveBeenCalledOnce()
  expect(key('keydown','ArrowLeft',{repeat:true}).preventDefault).toHaveBeenCalledOnce()
  key('keydown','KeyA')
  key('keyup','ArrowLeft')
  expect(axis()).toBe(-1)
  key('keydown','ArrowRight')
  expect(axis()).toBe(0)
  key('keyup','KeyA')
  expect(axis()).toBe(1)
  pointer('pointerdown',20,{target:knob})
  expect(axis()).toBe(-1)
  pointer('pointerup',20)
  expect(axis()).toBe(1)
  key('keyup','ArrowRight',{ctrlKey:true})
  expect(axis()).toBe(0)
})

test('Space activates once per press without disturbing steering or hijacking buttons',()=>{
  const {key,axis,action}=controls()
  key('keydown','',{key:'a'})
  expect(key('keydown','Space',{target:target('button')}).preventDefault).not.toHaveBeenCalled()
  expect(key('keydown','Space',{ctrlKey:true}).preventDefault).not.toHaveBeenCalled()
  expect(key('keydown','Space').preventDefault).toHaveBeenCalledOnce()
  key('keydown','Space',{repeat:true})
  key('keydown','Space')
  expect(action).toHaveBeenCalledOnce()
  key('keyup','Space')
  key('keydown','Unidentified',{key:' '})
  expect(action).toHaveBeenCalledTimes(2)
  expect(axis()).toBe(-1)
})

test.each(['blur','pagehide','visibilitychange','menu'])('%s clears captured pointers, pending taps and held keys',reason=>{
  const {window,document,root,pointer,axis,stick,key,action,reset,play}=controls()
  key('keydown','ArrowLeft')
  pointer('pointerdown',130,{target:stick})
  if(reason==='visibilitychange'){
    document.hidden=true
    document.fire('visibilitychange')
  }else if(reason==='menu'){
    play(false)
    reset()
    expect(key('keydown','ArrowRight').preventDefault).not.toHaveBeenCalled()
    expect(pointer('pointerdown',30,{target:stick}).preventDefault).not.toHaveBeenCalled()
    key('keydown','Space')
    expect(action).not.toHaveBeenCalled()
    play(true)
  }else window.fire(reason)
  expect(root.releasePointerCapture).toHaveBeenCalledWith(0)
  pointer('pointermove',12)
  key('keydown','ArrowLeft',{repeat:true})
  expect(axis()).toBe(0)
})

test.each([30,60,120])('a quick steering tap at %i Hz is felt, but a reversal takes priority',fps=>{
  const {pointer,axis,key,stick}=controls()
  const dt=1/fps
  key('keydown','ArrowRight')
  key('keyup','ArrowRight')
  let time=0
  for(let i=0;i<fps;i++)time+=axis(dt)*dt
  expect(time).toBeGreaterThanOrEqual(.068)
  expect(time).toBeLessThan(.068+dt)
  pointer('pointerdown',30,{target:stick})
  pointer('pointerup',30)
  expect(axis(dt)).toBe(-1)
  key('keydown','ArrowRight')
  expect(axis(dt)).toBe(1)
  pointer('pointerdown',30,{target:stick})
  pointer('pointercancel',30)
  key('keyup','ArrowRight')
  expect(axis(dt)).toBe(0)
})
