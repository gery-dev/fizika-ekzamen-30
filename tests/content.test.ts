import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chapters,sections} from '../src/data/lessons.ts'
import {variants} from '../src/data/variants.ts'
const src=(name:string)=>readFileSync(new URL('../src/data/'+name,import.meta.url),'utf8')
const rows=(name:string)=>src(name).trim().split('\n').map(line=>line.split('|'))
const titles=rows('questions.txt')
const originalIds=titles.map(([id])=>id)
test('55 questions, original numbers, 13 lessons and complete answers',()=>{
 assert.deepEqual(originalIds.filter(x=>!x.includes('*')).map(Number),Array.from({length:52},(_,i)=>i+1))
 assert.deepEqual(originalIds.filter(x=>x.includes('*')),['23*','34*','36*'])
 const raw=JSON.parse(src('answers.json')) as {questions:{id:string;title:string;prose:string}[]}[]
 const answers=raw.flatMap(x=>x.questions)
 assert.deepEqual(answers.map(x=>x.id),originalIds)
 assert.equal(chapters.length,13)
 const covered=chapters.flatMap(c=>c.ids)
 assert.equal(covered.length,new Set(covered).size)
 assert.deepEqual([...covered].sort(),[...originalIds].sort())
 for(const q of answers) assert.ok(q.prose.length>420&&q.prose.includes('<p>'),q.id)
 for(const c of chapters) {
   assert.ok(c.intro.length>75&&c.terms.length>1&&c.goals.length===3&&c.mistakes.length===2)
   assert.ok(sections.some(s=>s.id===c.section))
   if(c.prerequisite)assert.ok(chapters.findIndex(p=>p.id===c.prerequisite)<chapters.indexOf(c))
 }
})
test('every question has a knowledge check with distinct options',()=>{
 const checks=rows('checks.txt')
 assert.deepEqual(checks.map(([id])=>id),originalIds)
 for(const [id,prompt,answer,...rest] of checks) {
  assert.ok(prompt.length>10&&rest.length===4&&rest[3].length>20,id)
  assert.equal(new Set([answer,...rest.slice(0,3)]).size,4,id)
 }
 assert.ok(variants.every(v=>originalIds.includes(v.q)))
 assert.equal(new Set(['single',...variants.map(v=>v.kind)]).size,6)
})

test('all questions have tailored summaries and oral plans',()=>{const guides=rows('guides.txt');assert.deepEqual(guides.map(r=>r[0]),originalIds);for(const [id,brief,outline,mistake] of guides){assert.ok(brief.length>35&&outline.split(';').length===3&&mistake.length>25,id)}})
