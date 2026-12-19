import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test, expect, vi } from 'vitest'

// Exercise the same lazy controller registered with the site's player router.
const app=readFileSync('edition/static/app.js','utf8')
const cabinets=app.slice(app.indexOf('function midnightCabinet()'),app.indexOf('const pending='))

test.each([true,false])('Midnight Run opens with sound=%s and accepts messages only from the active game',enabled=>{
  const origin='https://eatmypuke.com'
  const frame={contentWindow:{},focus:vi.fn(),remove:vi.fn()}
  const dialog={append:vi.fn()}
  const empAudio={enabled,set:vi.fn()}
  const dismiss=vi.fn(),createElement=vi.fn(()=>frame)
  const listeners=new Set()
  const window={
    addEventListener(type,fn){if(type==='message')listeners.add(fn)},
    removeEventListener(type,fn){if(type==='message')listeners.delete(fn)}
  }
  const send=(data,overrides={})=>listeners.forEach(fn=>fn({origin,source:frame.contentWindow,data,...overrides}))
  const [target,assets,controller]=runInNewContext(cabinets+"\nplayers.get('midnight-run')",{
    window,empAudio,dismiss,location:{origin},document:{createElement},tvRoutes:[],
    $:selector=>selector==='#midnightRun'?dialog:null
  })
  expect(target).toBe('midnightRun')
  expect(assets).toHaveLength(0)
  expect(createElement).not.toHaveBeenCalled()
  const game=controller()
  game.launch()
  expect(createElement).toHaveBeenCalledWith('iframe')
  expect(frame.src).toBe('/midnight/index.html?sound='+Number(enabled))
  expect(dialog.append).toHaveBeenCalledWith(frame)
  expect(frame.focus).toHaveBeenCalledOnce()
  send('midnight:exit',{origin:'https://example.com'})
  send('midnight:exit',{source:{}})
  send('midnight:sound:1',{source:{}})
  send('midnight:sound:2')
  expect(dismiss).not.toHaveBeenCalled()
  expect(empAudio.set).not.toHaveBeenCalled()
  send('midnight:sound:1')
  send('midnight:sound:0')
  expect(empAudio.set.mock.calls).toEqual([[true],[false]])
  send('midnight:exit')
  game.destroy()
  send('midnight:exit')
  expect(dismiss).toHaveBeenCalledOnce()
  expect(frame.remove).toHaveBeenCalledOnce()
  expect(listeners.size).toBe(0)
})
