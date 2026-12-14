import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

const code = readFileSync('edition/static/wurst.js','utf8')
const { newGame, mild, spicy, clean, article } = runInNewContext(
  code.split('// The Alpine stage')[0]+'return {newGame,mild,spicy,clean,article}})();wurstWords'
)

test('the dictionary has distinct matchable words and answers', () => {
  const all=[...mild,...spicy]
  assert.equal(mild.length,48)
  assert.equal(spicy.length,12)
  assert.equal(new Set(all.map(w=>clean(w[0]))).size,60)
  assert.equal(new Set(all.map(w=>w[1])).size,60)
  assert.equal(article('Liebestöter'),'der')
  assert.equal(article('Arschbombe'),'die')
  assert.equal(article('Sitzfleisch'),'das')
  for(const [word,answer,joke] of all)assert.ok(word && answer && joke)
})

function solve(game,reverse=false){
  const {de,en}=game.board
  de.forEach((word,i)=>{
    const j=en.indexOf(word)
    assert.ok(j>=0)
    game.pick(reverse?'en':'de',reverse?j:i)
    const {link}=game.pick(reverse?'de':'en',reverse?i:j)
    assert.equal(link.word,word)
    assert.equal(link.de,i)
    assert.equal(link.en,j)
    assert.equal(game.pick('de',i),undefined)
    assert.equal(game.pick('en',j),undefined)
  })
  assert.equal(game.done,true)
}

test('different shuffles and both menu settings always give 12 solvable, fresh pairs', () => {
  let seen=[]
  for(let i=0;i<250;i++){
    const dirty=i%2===0
    const game=newGame(dirty,seen)
    assert.equal(new Set([...seen,...game.seen]).size,seen.length+12)
    seen=game.seen
    for(let round=0;round<3;round++){
      const {de,en}=game.board
      assert.equal(de.filter(w=>spicy.includes(w)).length,dirty?1:0)
      assert.ok(de.some((w,j)=>w!==en[j]))
      assert.equal(game.next(),false)
      solve(game,round===1)
      assert.equal(game.next(),round!==2)
    }
    assert.equal(game.history.length,12)
    assert.equal(game.errors,0)
    assert.equal(game.points,2150)
  }
})

test('switching cards or cancelling costs nothing and errors reset the bonus', () => {
  const g=newGame(true)
  g.pick('de',0)
  g.pick('de',1)
  assert.equal(g.first.row,1)
  g.pick('de',1)
  assert.equal(g.first,null)
  assert.equal(g.errors,0)
  const {de,en}=g.board
  g.pick('en',en.indexOf(de[2]))
  assert.equal(g.pick('de',1).type,'miss')
  assert.equal(g.first,null)
  assert.equal(g.errors,1)
  assert.equal(g.links.length,0)
  solve(g)
  assert.equal(g.points,525)
  assert.ok(g.next())
  const second=g.board
  g.pick('de',1)
  g.pick('en',second.en.indexOf(second.de[3]))
  g.pick('de',2)
  assert.equal(g.pick('en',second.en.indexOf(second.de[2])).link.award,75)
})
