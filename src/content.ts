import material from './data/answers.json'
import sources from './data/sources.json'
import titles from './data/questions.txt?raw'
import checks from './data/checks.txt?raw'
import guidesText from './data/guides.txt?raw'
import { chapters, sections } from './data/lessons.ts'
import { variants } from './data/variants.ts'
import type {Task} from './data/variants.ts'
export {chapters,sections,sources}
const headers = new Map(titles.trim().split('\n').map(line=>line.split('|') as [string,string]))
const guides=new Map(guidesText.trim().split('\n').map(line=>{
 const [id,brief,outline,mistake]=line.split('|')
 return [id,{brief,outline:outline.split(';'),mistake}] as const
}))
const difficulty=new Set('04 08 12 13 14 15 16 17 18 19 20 21 22 24 25 26 29 30 31 32 33 34* 35 36 36* 37 39 40 43 44 45 47 50 52'.split(' '))
const advanced=new Set('18 22 24 25 26 30 32 33 36* 40 45 47 50 52'.split(' '))
export const quizzes:Task[] = checks.trim().split('\n').map(line=>{
 const [q,prompt,answer,...rest]=line.split('|')
 const why=rest.pop()!
 return {id:q+'-single',q,kind:'single',prompt,options:[answer,...rest],correct:[answer],why}
})
export const tasks=[...quizzes,...variants]
export const questions=material.flatMap(part=>part.questions).map(q=>{
 const chapter=chapters.find(c=>c.ids.includes(q.id))!
 const quiz=quizzes.find(t=>t.q===q.id)!
 return {...q, guide:guides.get(q.id)!, original:headers.get(q.id)!,chapter:chapter.id,section:chapter.section,
   optional:q.id==='37', level:advanced.has(q.id)?3:difficulty.has(q.id)?2:1, quiz,
   supplemental:Number(q.id.replace('*',''))>=43||q.id==='40'||q.id==='37'}
})
export const byId=new Map(questions.map(q=>[q.id,q]))
export const requiredQuestions=questions.filter(q=>!q.optional)
export const requiredIds=requiredQuestions.map(q=>q.id)
export const chapterById=new Map(chapters.map(c=>[c.id,c]))
export const sectionById=new Map<string,(typeof sections)[number]>(sections.map(c=>[c.id,c]))
export const levelLabel=['','Базовый','Средний','Сложный']
export const awards=[
 {id:'start',title:'Первый шаг',detail:'Первый правильный ответ',test:(a:number,_b:number,_c:number)=>a>=1},
 {id:'ten',title:'Уверенный старт',detail:'10 освоенных вопросов',test:(_a:number,b:number,_c:number)=>b>=10},
 {id:'streak',title:'В ритме',detail:'Три дня занятий подряд',test:(_a:number,_b:number,c:number)=>c>=3},
 {id:'all',title:'Полный курс',detail:'Освоены все обязательные вопросы',test:(_a:number,b:number,_c:number)=>b>=requiredIds.length},
]
