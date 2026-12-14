import type { Task } from './data/variants.ts'
export type Rating = 0|1|2|3
export type EventItem = { at:number; q:string; type:'quiz'|'review'|'lesson'|'oral'; ok?:boolean; rating?:Rating; label?:string }
export type Progress = { level:number; due:number; wrong:number; right:number; unresolved:number; last:number }
export type ExamRecord = { at:number; mode:string; score:number; total:number; seconds:number; report?:Run }
export type Run = { token:string; mode:string; tasks:Task[]; index:number; started:number; deadline:number; marks:Record<string,{values:string[];ok:boolean}> }
export type OralTicket = { id:string; ticket:string[]; deadline:number; minutes:number; show:boolean; scope:string; draft:string; scored:boolean }
export type State = { version:1; settings:{date:string;goal:number;theme:'light'|'dark'|'system'}; questions:Record<string,Progress>; events:EventItem[]; lessons:Record<string,boolean>; favorites:Record<string,boolean>; notes:Record<string,string>; days:Record<string,number>; history:ExamRecord[]; last:string; reading:Record<string,number>; run:Run|null; oral:OralTicket|null }
export const DAY = 86_400_000
export const storageKey = 'fizika-atlas-v1'
export const clean = ():State => ({version:1,settings:{date:'',goal:8,theme:'light'},questions:{},events:[],lessons:{},favorites:{},notes:{},days:{},history:[],last:'',reading:{},run:null,oral:null})
export const empty = ():Progress => ({level:0,due:0,wrong:0,right:0,unresolved:0,last:0})
export const day = (t=Date.now()) => {
  const d=new Date(t)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const daysTo = (date:string,now=Date.now()) => date ? Math.round((Date.parse(date)-Date.parse(day(now)))/DAY) : null
export const percent = (part:number,total:number) => total ? Math.round(100*part/total) : 0
export function record(state:State, q:string, type:'quiz'|'review', value:boolean|Rating, at=Date.now(),label='') {
  const p={...(state.questions[q]??empty())}
  p.last=at
  const daysLeft=daysTo(state.settings.date,at)
  if (type==='quiz') {
    const ok=value===true
    if (ok) {p.right++;p.unresolved=Math.max(0,p.unresolved-1);p.level=Math.min(5,p.level+1)}
    else {p.wrong++;p.unresolved++;p.level=Math.max(0,p.level-1)}
    state.events.push({at,q,type,ok,label})
  } else {
    const rating=value as Rating
    if (rating===0) p.level=0
    if (rating===1) p.level=Math.max(0,p.level-1)
    if (rating>=2) p.level=Math.min(5,p.level+(rating===3?2:1))
    state.events.push({at,q,type,rating,label})
  }
  let interval=(type==='quiz' && value===false)||value===0 ? DAY/96 :
    value===1 ? DAY/4 : [1,1,3,7,14,30][p.level]*DAY
  if (p.unresolved>0) interval=Math.min(interval,DAY)
  if (daysLeft!==null && daysLeft>=0) interval=Math.min(interval,Math.max(DAY/96,daysLeft*DAY*.6))
  p.due=at+interval
  state.questions[q]=p
}
export function mastered(p:Progress|undefined) {return !!p && p.right>0 && p.level>=2 && p.unresolved===0}
export function recommend(state:State, ids:string[],now=Date.now()) {
  const rank=(id:string)=>{const p=state.questions[id]; return !p ? 20 : p.unresolved ? 50+Math.min(p.unresolved,10)+(p.due<=now?20:0) : p.due<=now ? 45-p.level : 12-p.level}
  return [...ids].sort((a,b)=>rank(b)-rank(a))
}
export function snapshot(state:State,ids:string[],now=Date.now()) {
  const progress=ids.map(id=>state.questions[id])
  const studied=progress.filter(mastered).length
  const quiz=state.events.filter(e=>e.type==='quiz'&&ids.includes(e.q))
  const got=quiz.filter(e=>e.ok).length
  const mastery=progress.reduce((sum,p)=>sum+(p?.right ? (p.level/5)*(p.unresolved ? .55 : 1)*(p.due<now ? .8 : 1) : 0),0)
  return {studied, remaining:ids.length-studied, accuracy:quiz.length?percent(got,quiz.length):null,
    assessed:quiz.length,correct:got,ready:percent(mastery,ids.length), due:progress.filter(p=>p&&p.due<=now).length}
}
export const streak = (state:State,now=Date.now())=>{
  const active=new Set(state.events.map(e=>day(e.at)))
  const cursor=new Date(now)
  cursor.setHours(12,0,0,0)
  if(!active.has(day(+cursor))) cursor.setDate(cursor.getDate()-1)
  let n=0
  while(active.has(day(+cursor))) {n++; cursor.setDate(cursor.getDate()-1)}
  return n
}
export const xp = (state:State)=>state.events.reduce((sum,e)=>sum+(e.type==='quiz'?(e.ok?12:3):e.type==='lesson'?20:e.type==='oral'?8:4),0)
export function shuffle<T>(input:T[],random=Math.random) {
  const a=[...input]
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
}
export function exactQuestionNumber(query:string):string|null {
  const match=/^\s*№?\s*(\d{1,2})\s*(\*)?\s*$/.exec(query)
  return match ? String(Number(match[1])).padStart(2,'0')+(match[2]??'') : null
}
export function questionBank(bank:Task[],ids:string[],kind='') {
  const selected=new Set(ids)
  return bank.filter(t=>selected.has(t.q)&&(!kind||t.kind===kind))
}
const normal=(s:string)=>s.toLowerCase().trim().replace(/[−–]/g,'-').replace(/,/g,'.').replace(/\s/g,'')
export function check(task:Task,actual:string[]) {
  const a=actual.map(normal),b=task.correct.map(normal)
  if(task.kind==='input'||task.kind==='blank') return !!a[0]&&b.some(x=>x===a[0]||(Number.isFinite(Number(x))&&Number.isFinite(Number(a[0]))&&Math.abs(Number(x)-Number(a[0]))<0.0005))
  if(a.length!==b.length)return false
  if(task.kind==='multi'){a.sort();b.sort()}
  return a.every((x,i)=>x===b[i])
}
export function plan(state:State,ids:string[],now=Date.now()) {
  const left=daysTo(state.settings.date,now)
  const pending=ids.filter(id=>!mastered(state.questions[id])).length
  const quota=Math.min(ids.length,Math.max(state.settings.goal,left!==null&&left>=0?Math.ceil(pending/Math.max(1,left)):0))
  const done=new Set(state.events.filter(e=>day(e.at)===day(now)&&(e.type==='quiz'||e.type==='review')).map(e=>e.q))
  const completed=ids.filter(i=>done.has(i)).length
  return {quota,done:completed,ids:recommend(state,ids.filter(i=>!done.has(i)),now).slice(0,Math.max(0,quota-completed))}
}

type Dict=Record<string,unknown>
const object=(x:unknown):x is Dict=>typeof x==='object'&&x!==null&&!Array.isArray(x)
const numeric=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0
const short=(x:unknown):x is string=>typeof x==='string'&&x.length<=20000
const maps=(x:unknown,guard:(v:unknown)=>boolean)=>object(x)&&Object.entries(x).every(([k,v])=>/^[a-zA-Z0-9*:_-]{1,70}$/.test(k)&&!['constructor','prototype','__proto__'].includes(k)&&guard(v))
const taskValid=(x:unknown):x is Task=>object(x)&&['single','multi','match','order','input','blank'].includes(String(x.kind))&&['id','q','prompt','why'].every(k=>short(x[k]))&&Array.isArray(x.correct)&&x.correct.every(short)&&['options','pairs'].every(k=>x[k]===undefined||(Array.isArray(x[k])&&(x[k] as unknown[]).every(short)))
const runValid=(run:unknown):run is Run=>object(run)&&short(run.token)&&short(run.mode)&&numeric(run.index)&&Number.isInteger(run.index)&&numeric(run.deadline)&&numeric(run.started)&&Array.isArray(run.tasks)&&run.tasks.length>0&&run.tasks.length<=100&&run.index<run.tasks.length&&run.tasks.every(taskValid)&&maps(run.marks,v=>object(v)&&typeof v.ok==='boolean'&&Array.isArray(v.values)&&v.values.every(short))
const oralValid=(x:unknown):x is OralTicket=>object(x)&&short(x.id)&&
  Array.isArray(x.ticket)&&x.ticket.length>=1&&x.ticket.length<=5&&
  x.ticket.every(q=>typeof q==='string'&&/^(?:0[1-9]|[1-9]\d{1,8})\*?$/.test(q))&&
  new Set(x.ticket).size===x.ticket.length&&numeric(x.deadline)&&
  numeric(x.minutes)&&Number.isInteger(x.minutes)&&x.minutes>=1&&x.minutes<=90&&
  (x.scope===''||x.scope==='mechanics'||x.scope==='waves'||x.scope==='electricity')&&
  short(x.draft)&&typeof x.show==='boolean'&&typeof x.scored==='boolean'
export function parse(text:string):State {
  const x:unknown=JSON.parse(text)
  if(!object(x)||x.version!==1||!object(x.settings)||typeof x.settings.date!=='string'||(x.settings.date!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(x.settings.date)||!Number.isFinite(Date.parse(x.settings.date))||new Date(Date.parse(x.settings.date)).toISOString().slice(0,10)!==x.settings.date))||!['light','dark','system'].includes(String(x.settings.theme))||!numeric(x.settings.goal)||!Number.isInteger(x.settings.goal)||x.settings.goal<1||x.settings.goal>55)throw Error('Неверные настройки или версия файла.')
  if(!maps(x.questions,p=>object(p)&&['level','due','wrong','right','unresolved','last'].every(k=>numeric(p[k]))&&Number(p.level)<=5)||!maps(x.favorites,v=>typeof v==='boolean')||!maps(x.notes,short)||!maps(x.lessons,v=>typeof v==='boolean')||!maps(x.days,numeric)||!maps(x.reading,numeric))throw Error('Файл содержит некорректный прогресс.')
  if(!Array.isArray(x.events)||!x.events.every(e=>object(e)&&numeric(e.at)&&short(e.q)&&['quiz','review','lesson','oral'].includes(String(e.type))&&(e.ok===undefined||typeof e.ok==='boolean')&&(e.rating===undefined||[0,1,2,3].includes(Number(e.rating)))&&(e.label===undefined||short(e.label)))||!Array.isArray(x.history)||!x.history.every(e=>object(e)&&short(e.mode)&&['at','score','total','seconds'].every(k=>numeric(e[k]))&&(e.report===undefined||runValid(e.report)))||!short(x.last))throw Error('Некорректная история обучения.')
  if(x.run!==null&&!runValid(x.run))throw Error('Некорректная сохранённая сессия.')
  const oral=x.oral??null
  if(oral!==null&&!oralValid(oral))throw Error('Некорректный сохранённый устный билет.')
  return {...x,oral} as unknown as State
}
