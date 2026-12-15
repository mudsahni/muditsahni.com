import { test } from 'vitest'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Exercise the production game clocks and collisions. No browser or audio
// device is needed. Each case gets a fresh game, controller and high score.
function play(file,body) {
  const nodes = {}
  const document = {
    addEventListener() {},
    getElementById(id) {
      return nodes[id] ??= {
        style:{setProperty(){}},classList:{toggle(){}},
        focus(){},setAttribute(){},getContext(){return {}},
        querySelector(selector){return document.getElementById(id+selector)}
      }
    }
  }
  const source=readFileSync('edition/static/'+file+'.js','utf8')
  const start=file==='arcade'?'return {launch(r)':'return {launch,destroy}'
  const i=source.indexOf(start)
  assert(i>0)
  runInNewContext(source.slice(0,i)+'paint=()=>{};\n'+body+'\n})()', {
    document,assert,localStorage:{},window:{addEventListener(){}},setLabel(){},
    performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
    ResizeObserver:class {observe(){}}
  },{timeout:4000})
}

test('Meteor Dash • portals, 16 reachable stars, acid priority and one-use protection',()=>{
  play('arcade',`
    for(const width of [230,444]){
      W=width;X=.19*W;fresh();mode='running'
      wave=4;spawn()
      assert(gate)
      gate.x=X;Y=gate.y
      charge();update(.008)
      assert(rift);assert(!gate)
      const dose=acid,elapsed=runningTime
      show('paused');const before=rift.time;loop(80)
      assert.equal(rift.time,before);start()
      for(let i=0;i<910&&rift;i++){
        if(i%9===0){
          const target=rift.nodes.find(n=>n.arrival>=rift.time+.18)
          held=Y+V*.19>120+rift.flip*(target?.height||0)
        }
        update(1/120)
        assert.equal(objects.length,0)
      }
      assert(!rift);assert(wing)
      assert.equal(stars,16);assert.equal(bonus,16*50+400+800)
      assert.equal(runningTime,elapsed);assert.equal(acid,dose)
      function rock(){objects=[{x:X,y:Y,r:17,rot:0}];update(.007)}
      rock();assert.equal(acid,0);assert(wing)
      rock();assert.equal(saves,1);assert(!wing);assert.equal(lives,3)
      hurt=0;rock();assert.equal(lives,2)
      fresh();assert.equal(saves,0);assert(!gate&&!rift&&!wing&&!banner)
    }
  `)
})

test('Meteor Dash • flying past a gate or missing the target resumes regular waves',()=>{
  play('arcade',`
    fresh();mode='running';wave=4;spawn()
    Y=H-26
    for(let i=0;i<380;i++)update(.008)
    assert(!gate&&!rift);assert(wave>4);assert(objects.length)
    gate={y:120};enterRift()
    for(let i=0;i<900;i++)update(.008)
    assert(!rift&&!wing);assert(objects.length);assert.equal(lives,3)
    for(const cue of ['warp','hatch','twinkle','portal','save']){
      const pcm=soundArt(cue)
      assert(pcm.some(x=>x>.02));assert(pcm.every(x=>Math.abs(x)<1))
    }
  `)
})

const show=`
  mode='ready';go()
  function advance(seconds){for(let i=0;i<seconds*120;i++)tick(1/120)}
  function openJam(){mob=[];index=sets[wave].length;tick(1/120);assert(jam)}
`
test('Riff Mortis • listen, pause, ace a riff, keep solo and protect simultaneous hits',()=>{
  play('riff',show+`
    meter(8);openJam()
    strum(jam.notes[0]);unleash()
    assert.equal(jam.step,0);assert.equal(charge,8)
    advance(jam.answer-run);assert(jam.yourTurn)
    const now=run;pause();advance(2);assert.equal(run,now);pause()
    for(const side of jam.notes){strum(side);advance(beat)}
    assert(jam.won);assert.equal(duets,1);assert.equal(backup,5);assert.equal(points,1000)
    advance(1);assert.equal(wave,1);assert.equal(charge,8)
    assert(!jam);assert(!el('rSolo').disabled)
    combo=7;backbeat=run;playBackup(.01);assert.equal(backup,5)
    spawn('l');spawn('r');mob[0].d=.22;backbeat=run;playBackup(.01)
    assert.equal(mob[0].hp,0);assert.equal(mob[1].hp,1);assert.equal(backup,4)
    strum(-1);assert.equal(combo,7)
    advance(.32);strum(-1);assert.equal(combo,0)
    unleash();assert.equal(charge,0)
  `)
})

test('Riff Mortis • mistakes are recoverable, timeouts are harmless and a retry resets the band',()=>{
  play('riff',show+`
    openJam();advance(jam.answer-run)
    strum(-jam.notes[0]);assert.equal(jam.errors,1);assert.equal(jam.step,0)
    advance(.25);for(const d of jam.notes){strum(d);advance(.2)}
    assert(jam.won);assert.equal(backup,3)
    advance(1.15);openJam();assert.equal(jam.notes.length,5)
    advance(jam.deadline-run+.1);assert(jam.done&&!jam.won);assert.equal(backup,0)
    assert.equal(hearts,3);advance(1.3);assert.equal(wave,2)
    openJam();assert.equal(jam.notes.length,6);advance(jam.deadline-run+2.6)
    assert.equal(wave,3);assert(mob.some(a=>a.type===3))
    advance(20);assert.equal(mode,'over')
    go();assert.equal(wave,0);assert.equal(backup+duets+points,0);assert(!jam&&!echoShot)
  `)
})
