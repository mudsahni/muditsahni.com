import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test, expect } from 'vitest'

const routes = readFileSync('edition/routes.js', 'utf8')
const lineup = JSON.parse(readFileSync('edition/lineup.json', 'utf8'))
const entries = [
  {id:'middlemarch', kind:'Essay', topic:'Books', book:'Middlemarch', author:'George Eliot'},
  {id:'another-review', kind:'Essay', topic:'History', book:'SPQR', author:'Mary Beard'},
  {id:'libraries', kind:'Essay', topic:'Books'},
  {id:'2026-09-05', kind:'Note', topic:'Books'},
  {id:'prototype', kind:'Essay', topic:'Technology', project:'In progress'},
  ...lineup.filter(e => e.kind === 'Project')
]
const {sectionOf, groupOf, inSection, hrefFor, pageAt} = runInNewContext(
  routes + '\n;({sectionOf, groupOf, inSection, hrefFor, pageAt})', {entries}
)
const groups = {
  read: ['essays', 'notes', 'book-reviews'],
  experience: ['arcade-list', 'videos', 'projects']
}

test('review and project metadata determine placement independently of the writing topic', () => {
  const byId = Object.fromEntries(entries.map(e => [e.id, sectionOf(e)]))
  expect(byId).toMatchObject({
    middlemarch: 'book-reviews',
    'another-review': 'book-reviews',
    libraries: 'essays',
    '2026-09-05': 'notes',
    prototype: 'projects',
    umbra: 'projects',
    'double-shot': 'arcade-list',
    'event-horizon': 'videos',
    'last-light': 'videos',
    'emp-tv': 'projects'
  })
})

test('each entry belongs to exactly one collection and one parent', () => {
  expect(new Set(entries.map(e => e.id)).size).toBe(entries.length)
  for (const [parent, children] of Object.entries(groups)) {
    expect(groupOf(parent)).toBe(parent)
    for (const child of children) expect(groupOf(child)).toBe(parent)
  }
  const sections = Object.values(groups).flat()
  for (const entry of entries) {
    const section = sectionOf(entry)
    expect(sections.filter(id => inSection(entry, id)), entry.id).toEqual([section])
    expect(Object.keys(groups).filter(id => inSection(entry, id)), entry.id).toEqual([groupOf(section)])
  }
})

test('collection pages round-trip with and without a trailing slash or index.html', () => {
  for (const id of [...Object.keys(groups), ...Object.values(groups).flat()]) {
    const path = id === 'arcade-list' ? '/games/' : '/' + id + '/'
    expect(hrefFor(id)).toBe(path)
    for (const variant of [path, path.slice(0, -1), path + 'index.html']) {
      expect(pageAt(new URL(variant, 'https://eatmypuke.com'))).toBe(id)
    }
  }
})

test('the arcade modal, individual experiences and existing writing retain their original links', () => {
  const links = {
    umbra: '/projects/umbra/',
    games: '/#games',
    'double-shot': '/#double-shot',
    'event-horizon': '/#event-horizon',
    'emp-tv': '/#emp-tv',
    middlemarch: '/essays/middlemarch/',
    libraries: '/essays/libraries/',
    prototype: '/essays/prototype/',
    '2026-09-05': '/notes/#2026-09-05'
  }
  for (const [id, path] of Object.entries(links)) {
    expect(hrefFor(id)).toBe(path)
    expect(pageAt(new URL(path, 'https://eatmypuke.com'))).toBe(id)
  }
})
