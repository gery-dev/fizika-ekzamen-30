import test from 'node:test'
import assert from 'node:assert/strict'
import { check,clean,daysTo,mastered,parse,plan,record,recommend,snapshot,streak,DAY } from '../src/model.ts'
import { variants } from '../src/data/variants.ts'
test('opening a lesson does not increase question mastery',()=>{
 const state=clean();state.last='theory/kinematics';state.lessons.kinematics=true
 assert.equal(snapshot(state,['01']).ready,0)
 assert.equal(snapshot(state,['01']).accuracy,null)
})
test('right, wrong, resolved and review interval',()=>{
 const now=Date.now(),state=clean()
 record(state,'01','quiz',true,now);assert.equal(mastered(state.questions['01']),false)
 record(state,'01','quiz',true,now);assert.equal(mastered(state.questions['01']),true)
 assert.equal(state.questions['01'].due,now+3*DAY)
 record(state,'01','quiz',false,now);assert.equal(mastered(state.questions['01']),false)
 assert.equal(state.questions['01'].unresolved,1)
 record(state,'01','quiz',true,now);assert.equal(state.questions['01'].unresolved,0)
 assert.equal(mastered(state.questions['01']),true)
 record(state,'02','review',3,now);assert.equal(mastered(state.questions['02']),false)
 assert.equal(snapshot(state,['01','02']).accuracy,75)
})
test('daily plan prefers previously missed topics and uses exam date',()=>{
 const now=new Date('2026-12-14T12:00:00Z').valueOf(),state=clean()
 state.settings.date='2026-12-15';state.settings.goal=1
 record(state,'03','quiz',false,now-86400000)
 assert.equal(recommend(state,['01','02','03'],now)[0],'03')
 assert.equal(daysTo('2026-12-15',now),1)
 assert.equal(plan(state,['01','02','03'],now).quota,3)
 record(state,'01','quiz',true,now);assert.equal(plan(state,['01','02','03'],now).done,1)
 assert.equal(streak(state,now),2)
})
test('grading modes reject incomplete or incorrect answers',()=>{
 for (const t of variants) {
  assert.ok(check(t,t.correct),t.id)
  assert.equal(check(t,[]),false,t.id)
  assert.equal(check(t,['невозможный ответ']),false,t.id)
 }
 const multi=variants.find(t=>t.kind==='multi')!
 const ordered=variants.find(t=>t.kind==='order')!
 assert.ok(check(multi,[...multi.correct].reverse()))
 assert.ok(!check(ordered,[...ordered.correct].reverse()))
 assert.ok(check(variants.find(t=>t.q==='31')!,['0,69']))
 assert.ok(!check(variants.find(t=>t.q==='31')!,['1,7']))
})
test('progress import validates version, maps and a suspended session',()=>{
 const state=clean(),t=variants[0]
 state.run={token:'sample',mode:'exam',tasks:[t],index:0,started:1,deadline:60000,marks:{}}
 record(state,'01','quiz',true,10)
 assert.deepEqual(parse(JSON.stringify(state)),JSON.parse(JSON.stringify(state)))
 assert.throws(()=>parse('{"version":42}'))
 assert.throws(()=>parse(JSON.stringify({...state,questions:{'02':{level:'a'}}})))
 assert.throws(()=>parse(JSON.stringify({...state,run:{...state.run,index:12}})))
 assert.throws(()=>parse(JSON.stringify({...state,settings:{...state.settings,date:'2026-02-31'}})))
})
