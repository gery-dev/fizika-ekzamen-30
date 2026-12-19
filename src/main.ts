import './styles.css'
import { awards, byId, chapterById, chapters, levelLabel, questions, quizzes, requiredIds, requiredQuestions, sectionById, sections, sources, tasks } from './content.ts'
import { check, clean, day, daysTo, empty, exactQuestionNumber, mastered, parse, percent, plan, questionBank, record, recommend, shuffle, snapshot, storageKey, streak, xp } from './model.ts'
import type { Rating, Run, State } from './model.ts'
import type { Task } from './data/variants.ts'
import { activity, bar, btn, classForLevel, direct, e, emptyView, heroOrbit, icon, lesson, link, notes, prettyId, questionRow, readable, sectionStats, tag, time, title, url } from './ui.ts'
import { lab, moveLab } from './lab.ts'

const nav=[
 ['home','Главная','grid'],['theory','Теория','book'],['questions','Вопросы','list'],['cards','Карточки','cards'],
 ['quiz','Тестирование','test'],['oral','Устный экзамен','mic'],['exam','Пробный экзамен','clock'],['errors','Работа над ошибками','repeat'],
 ['review','Быстрое повторение','zap'],['stats','Статистика','chart'],['favorites','Избранное','star'],['settings','Настройки','settings'],
]
const app=document.querySelector<HTMLElement>('#app')!
let storageWarning='', notice='', mobile=false
function load() {
 try { const raw=localStorage.getItem(storageKey);return raw?parse(raw):clean() }
 catch {storageWarning='Хранилище недоступно или данные повреждены. Экспортируйте прогресс перед закрытием страницы.';return clean()}
}
let state=load()
function mutate(fn:(s:State)=>void) {
 if(!storageWarning)state=load()
 fn(state)
 try{localStorage.setItem(storageKey,JSON.stringify(state))}
 catch{storageWarning='Браузер не смог сохранить прогресс. Экспортируйте данные через настройки.'}
}
const route=()=> (location.hash.startsWith('#/')?location.hash.slice(2):'home').split('/')
const go=(path:string)=>{if(location.hash===url(path))render(); else location.hash=url(path)}
const applyTheme=()=>{document.documentElement.dataset.theme=state.settings.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):state.settings.theme}
const sub=(value:string)=>'<p class="muted">'+e(value)+'</p>'
const chips=(values:string[])=>'<div class="chips">'+values.map(x=>tag(x)).join('')+'</div>'
const briefView=(answer:string)=>answer.split('\\n').map(paragraph=>'<p>'+e(paragraph)+'</p>').join('')
const detailedAnswer=(q:(typeof questions)[number])=>q.prose.replace('<!--answer-diagram-->',q.diagram?lab(q.diagram,true):'')
const secOptions=(selected='')=>'<option value="">Все разделы</option>'+sections.map(s=>'<option value="'+s.id+'" '+(selected===s.id?'selected':'')+'>'+s.title+'</option>').join('')
const selectedIds=(sec:string)=>requiredQuestions.filter(q=>!sec||q.section===sec).map(q=>q.id)
const msg=(s:string)=>{notice=s;const live=document.querySelector('#notice');if(live)live.textContent=s}
const cardState={section:'',queue:[] as string[],index:0,back:false,adaptive:true}
let results:Run|null=null
let previousFocus='', lastPath='', scrollTimer=0
let catalog={search:'',section:'',level:'',status:'',sort:'number'}
let lessonSearch='', smallTheory=false
let revision=''

function shell(main:string,key:string) {
 const links=(start:number,end:number)=>nav.slice(start,end).map(([id,label,glyph])=>'<a href="'+url(id)+'" '+(key===id?'class="active" aria-current="page"':'')+'>'+icon(glyph,19)+e(label)+'</a>').join('')
 return '<aside class="sidebar '+(mobile?'shown':'')+'" id="sidebar"><a class="brand" href="#/home"><span class="brand-mark">'+icon('orbit',24)+'</span><span>Атлас<small>ФИЗИКА К ЭКЗАМЕНУ</small></span></a><nav aria-label="Основная навигация"><p>ОБУЧЕНИЕ</p>'+links(0,5)+'<p>ПОДГОТОВКА</p>'+links(5,9)+'<p>МОЁ</p>'+links(9,12)+'</nav><div class="sidebar-foot"><span class="badge-icon violet">'+icon('trophy',17)+'</span><div><strong>Уровень '+(1+Math.floor(xp(state)/120))+'</strong><small>'+xp(state)+' XP</small></div></div></aside><div class="layout"><header class="topbar"><div class="crumb"><button class="icon-button mobile-toggle" data-act="menu" aria-label="Меню" aria-controls="sidebar" aria-expanded="'+mobile+'">'+icon('menu')+'</button><span>Подготовка</span>'+icon('chevron',14)+'<b>'+e(nav.find(n=>n[0]===key)?.[1]??'Главная')+'</b></div><div class="top-actions"><button class="top-search" data-act="search">'+icon('search',17)+'<span>Поиск вопросов</span><kbd>/</kbd></button><button class="icon-button" data-act="theme" aria-label="Переключить тему">'+icon(document.documentElement.dataset.theme==='dark'?'sun':'moon',19)+'</button><a class="profile" href="#/settings" aria-label="Настройки профиля">А</a></div></header><main id="content" tabindex="-1">'+(storageWarning?'<p role="alert" class="warning">'+e(storageWarning)+'</p>':'')+main+'</main><p id="notice" class="notice" role="status">'+e(notice)+'</p></div>'
}
function dashboard() {
 const s=snapshot(state,requiredIds), p=plan(state,requiredIds), left=daysTo(state.settings.date)
 const due=requiredIds.filter(id=>state.questions[id]?.due<=Date.now())
 const resume=state.last&&/^theory\/[a-z-]+(?:\/[\d*]+)?$/.test(state.last)?state.last:state.run?'session':'theory/kinematics'
 const any=state.events.length>0, str=streak(state)
 const kpi=[
 ['target','Готовность',any?s.ready+'%':'0%','Обязательная подготовка · '+requiredIds.length+' вопросов','violet'],
 ['book','Освоено',s.studied+' / '+requiredIds.length,s.remaining+' ещё предстоит освоить','mint'],
 ['check','Точность',s.accuracy===null?'—':s.accuracy+'%',s.assessed?s.correct+' из '+s.assessed+' верно':'Нет ответов в тестах','blue'],
 ['calendar','До экзамена',left===null?'—':left<0?'Прошёл':String(left),left===null?'Укажите дату в настройках':left<0?'Изменить дату в настройках':'Дней по календарю','amber'],
 ]
 return '<div class="dashboard-title">'+title('Главная','Ваш план подготовки к экзамену по физике')+'<a class="streak" href="#/stats">'+icon('flame',17)+' '+str+' '+(str===1?'день':'дней')+' подряд</a></div>'+
 '<section class="hero">'+heroOrbit()+'<div class="hero-copy"><p class="hero-kicker">ПОДГОТОВКА К ЭКЗАМЕНУ</p><h2>Физика в вашем<br>темпе</h2><p>Разберите теорию, проверьте себя и повторите темы, которые ещё вызывают вопросы.</p>'+link(resume,any?'Продолжить обучение':'Начать обучение','button hero-button','arrow')+'</div></section>'+
 '<div class="metrics">'+kpi.map(([glyph,name,val,hint,color],i)=>'<'+(i===3?'a href="#/settings"':'div')+' class="metric panel"><div><span class="badge-icon '+color+'">'+icon(glyph,19)+'</span><span>'+name+'</span></div><strong>'+val+'</strong><small>'+hint+'</small></'+(i===3?'a':'div')+'>').join('')+'</div>'+
 '<div class="dash-grid"><section class="panel"><div class="panel-head"><div><h2>План на сегодня</h2><p>'+p.done+' из '+p.quota+' вопросов</p></div>'+btn('start-plan','По плану '+icon('arrow',16),'button primary',''+(p.ids.length?'':'disabled'))+'</div>'+bar(percent(p.done,p.quota))+p.ids.slice(0,3).map(i=>questionRow(byId.get(i)!,state)).join('')+(!p.ids.length?sub('Цель на сегодня выполнена. Можно перейти к карточкам или отдохнуть.'):'')+'</section>'+
 '<section class="panel"><div class="panel-head"><div><h2>К повторению</h2><p>'+due.length+' по расписанию</p></div>'+link('cards','Карточки','text-link','chevron')+'</div>'+(due.length?recommend(state,due).slice(0,3).map(id=>questionRow(byId.get(id)!,state)).join(''):emptyView('На сегодня всё спокойно','Здесь появятся вопросы после первой проверки или оценки карточки.'))+'</section></div>'+
 '<div class="dash-grid"><section class="panel"><div class="panel-head"><div><h2>Активность</h2><p>Последние 7 дней</p></div>'+link('stats','Статистика','text-link','chevron')+'</div>'+activity(state)+'</section><section class="panel"><div class="panel-head"><div><h2>Прогресс по разделам</h2><p>Вопросы курса</p></div></div>'+sectionStats(state)+'</section></div>'+strengths()
}
function strengths() {
 const tests=sections.map(sec=>({sec,stat:snapshot(state,selectedIds(sec.id))})).filter(x=>x.stat.accuracy!==null)
 const weak=tests.filter(x=>x.stat.accuracy!<75).sort((a,b)=>a.stat.accuracy!-b.stat.accuracy!)
 const strong=tests.filter(x=>x.stat.accuracy!>=75).sort((a,b)=>b.stat.accuracy!-a.stat.accuracy!)
 const rows=(arr:typeof tests,fallback:string)=>arr.length?arr.map(x=>link('theory/'+x.sec.id,x.sec.title+' · '+x.stat.accuracy+'%','simple-link','chevron')).join(''):sub(fallback)
 return '<div class="dash-grid"><section class="panel"><h2>Темы для усиления</h2>'+rows(weak,'После тестов здесь появятся разделы с точностью ниже 75%.')+'</section><section class="panel"><h2>Сильные темы</h2>'+rows(strong,'Для оценки сильных тем нужны проверенные ответы.')+'</section></div>'
}
const plain=(html:string)=>{const template=document.createElement('template');template.innerHTML=html;return template.content.textContent??''}
const searchable=new Map(questions.map(q=>[q.id,(q.original+' '+q.title+' '+plain(q.prose)).toLocaleLowerCase('ru')]))
function questionResults() {
 const key=catalog.search.toLocaleLowerCase('ru').trim()
 const number=exactQuestionNumber(key)
 if(number!==null){
  const found=byId.get(number)
  return '<p class="result-count" aria-live="polite">Найдено: '+(found?1:0)+'</p>'+
   (found?questionRow(found,state):emptyView('Вопрос № '+prettyId(number)+' не найден','Проверьте номер в экзаменационном перечне.'))
 }
 const list=questions.filter(q=>{
  const p=state.questions[q.id],status=mastered(p)?'known':p?'seen':'new'
  return (!key||key.split(/\s+/).every(word=>searchable.get(q.id)?.includes(word)))&&(!catalog.section||catalog.section===q.section)&&(!catalog.level||Number(catalog.level)===q.level)&&(!catalog.status||catalog.status===status)
 }).sort((a,b)=>catalog.sort==='errors'?(state.questions[b.id]?.wrong??0)-(state.questions[a.id]?.wrong??0):catalog.sort==='level'?a.level-b.level:0)
 return '<p class="result-count" aria-live="polite">Найдено: '+list.length+'</p>'+(list.length?list.map(q=>questionRow(q,state)).join(''):emptyView('Подходящих вопросов нет','Проверьте запрос или измените фильтры.'))
}
const options=(items:string[][],val:string)=>items.map(([k,t])=>'<option value="'+e(k)+'" '+(k===val?'selected':'')+'>'+e(t)+'</option>').join('')
function catalogView() {
 return title('Экзаменационные вопросы','52 вопроса и 3 пункта со звёздочкой. Формулировки сохранены из списка.')+
 '<section class="panel"><div class="filters"><label>Поиск<input id="catalog-search" type="search" placeholder="Например, № 24 или теорема Штейнера" value="'+e(catalog.search)+'" data-filter="search"></label><label>Раздел<select data-filter="section">'+secOptions(catalog.section)+'</select></label><label>Сложность<select data-filter="level">'+options([['','Любая'],['1','Базовая'],['2','Средняя'],['3','Сложная']],catalog.level)+'</select></label><label>Статус<select data-filter="status">'+options([['','Любой'],['new','Не начато'],['seen','В работе'],['known','Освоено']],catalog.status)+'</select></label><label>Сортировка<select data-filter="sort">'+options([['number','По номеру'],['level','По сложности'],['errors','По ошибкам']],catalog.sort)+'</select></label></div><div id="catalog-results">'+questionResults()+'</div></section>'
}
function qView(id:string) {
 const q=byId.get(id);if(!q)return missing()
 const c=chapterById.get(q.chapter)!,p=state.questions[id]
 const progress=mastered(p)?'Освоено':p?'В работе':'Не начато'
 const past=state.events.filter(x=>x.q===id).reverse().slice(0,20)
 return link('questions','К списку вопросов','text-link')+title(q.original,'Вопрос '+prettyId(q.id)+' · '+sectionById.get(q.section)!.title)+
 '<div class="chips">'+tag(levelLabel[q.level],classForLevel(q.level))+tag(progress)+(q.optional?tag('Зачёркнут в перечне · вне экзамена','amber'):'')+btn('favorite',icon('star',17)+(state.favorites['q:'+id]?' В избранном':' В избранное'),'button quiet','data-key="q:'+id+'" aria-pressed="'+!!state.favorites['q:'+id]+'"')+'</div>'+
 '<div class="study-grid"><article class="panel prose"><h2>Развёрнутый ответ</h2>'+detailedAnswer(q)+'<details><summary>Происхождение материала</summary><p>'+ (q.supplemental?'Дополнение по учебникам, указанным в разделе источников.':'Основа — конспекты лекций 1–14. Проверочные примеры и пояснения добавлены при подготовке сборника.')+'</p>'+link('theory/sources','Источники','text-link')+'</details></article>'+
 '<aside class="stack"><section class="panel"><h2>Краткий ответ для экзамена</h2><div class="prose">'+briefView(q.guide.brief)+'</div><h3>План устного ответа</h3><ol>'+q.guide.outline.map(x=>'<li>'+e(x)+'</li>').join('')+'</ol><h3>Ключевые понятия</h3>'+chips(c.terms.map(([n])=>n))+'<h3>Типичная ошибка</h3><p>'+e(q.guide.mistake)+'</p>'+link(lesson(c.id,q.id),'Фрагмент теории','button quiet','arrow')+btn('check-question','Проверить себя','button primary','data-q="'+q.id+'"')+'</section>'+
 '<section class="panel"><h2>История ответов</h2>'+(past.length?past.map(x=>'<p class="history-line"><span>'+readable(x.at)+'</span><strong>'+e(x.type==='quiz'?(x.ok?'Верно':'Ошибка'):x.type==='oral'?'Устный ответ':ratings[x.rating??0])+'</strong></p>').join(''):sub('Пока нет проверенных попыток.'))+'</section></aside></div>'+
 notes('q:'+id,state)+'<section class="panel"><h2>Связанные вопросы</h2>'+c.ids.filter(x=>x!==id).slice(0,4).map(x=>questionRow(byId.get(x)!,state)).join('')+'</section>'
}
function sourceView() {
 return link('theory','К теории','text-link')+title('Источники','Учебная база и внешние материалы для сверки')+
 '<section class="panel"><h2>Лекции и экзаменационный перечень</h2><p>Вопросы 1–26 опираются на лекции 1–10, вопросы 27–36 — на лекции 11–14, основы электростатики — на лекцию 14. Конденсаторы, диэлектрики и постоянный ток дополнены по учебникам. Формулировки сверены с двумя фотографиями перечня, № 37 отмечен как зачёркнутый.</p></section>'+
 '<section class="panel"><h2>Открытые учебники</h2>'+sources.map(([n,name,href])=>'<p><b>№ '+e(n)+'</b> · <a class="inline" href="'+e(href)+'" target="_blank" rel="noopener noreferrer">'+e(name)+'</a></p>').join('')+'</section>'
}
function theoryResults(section='') {
 const words=lessonSearch.toLocaleLowerCase('ru').trim().split(/\s+/).filter(Boolean)
 const found=chapters.filter(c=>(!section||section===c.section)&&(!words.length||words.every(w=>([c.title,c.intro,...c.ids.map(i=>searchable.get(i))].join(' ').toLocaleLowerCase('ru')).includes(w))))
 return found.length?found.map(c=>{
 const s=sectionById.get(c.section)!;const group=c.ids.filter(id=>!byId.get(id)?.optional), done=snapshot(state,group).studied
 return '<a class="panel lesson-card" href="'+url(lesson(c.id))+'"><span class="badge-icon '+s.color+'">'+icon(s.icon)+'</span><h2>'+e(c.title)+'</h2><p>'+e(c.intro)+'</p><div>'+tag(c.ids.length+' вопросов')+(state.lessons[c.id]?tag('Прочитано','mint'):'')+'</div>'+bar(percent(done,group.length))+'<small>'+done+' из '+group.length+' освоено</small></a>'
 }).join(''):emptyView('Темы не найдены','Попробуйте формулу, термин или название главы.')
}
function theory(section='') {
 return title('Теория','Изучайте главы последовательно или найдите нужный термин.')+
 '<div class="chips"><a href="#/theory" class="button '+(!section?'primary':'quiet')+'">Все разделы</a>'+sections.map(s=>link('theory/'+s.id,s.title,'button '+(s.id===section?'primary':'quiet'))).join('')+link('theory/glossary','Словарь','button quiet')+link('theory/sources','Источники','button quiet')+'</div>'+
 '<label class="sr" for="lesson-search">Поиск по теории</label><input id="lesson-search" class="wide-search" type="search" placeholder="Поиск по урокам, определениям и формулам" value="'+e(lessonSearch)+'"><div id="theory-results" class="lesson-grid">'+theoryResults(section)+'</div>'
}
function glossary() {
 return link('theory','К теории','text-link')+title('Словарь терминов','Определения из всех глав курса.')+'<section class="panel glossary">'+chapters.flatMap(c=>c.terms.map(([name,definition])=>({name,definition,c}))).sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>'<details><summary>'+e(x.name)+'</summary><p>'+e(x.definition)+'</p>'+link(lesson(x.c.id),x.c.title,'text-link','chevron')+'</details>').join('')+'</section>'
}
function lessonView(id:string,focus='') {
 const c=chapterById.get(id);if(!c)return missing()
 const index=chapters.indexOf(c)
 return link('theory/'+c.section,'К главам','text-link')+title(c.title,c.intro,sectionById.get(c.section)!.title)+
 '<div class="chips">'+btn('theory-mode',smallTheory?'Подробное изложение':'Краткое изложение','button quiet','aria-pressed="'+smallTheory+'"')+
 btn('favorite',icon('bookmark',17)+(state.favorites['l:'+id]?' В избранном':' В избранное'),'button quiet','data-key="l:'+id+'" aria-pressed="'+!!state.favorites['l:'+id]+'"')+
 btn('lesson-done',icon('check',16)+(state.lessons[id]?' Прочитано':' Отметить прочитанным'),'button quiet','data-lesson="'+id+'" aria-pressed="'+!!state.lessons[id]+'"')+'</div>'+
 '<div class="study-grid"><div class="stack"><section class="panel"><h2>Цели урока</h2><ul>'+c.goals.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>'+(c.prerequisite?'<p class="muted">Перед началом: '+link(lesson(c.prerequisite),chapterById.get(c.prerequisite)!.title,'text-link')+'</p>':'')+'</section>'+
 (!smallTheory&&!byId.get(focus)?.diagram&&c.simulation?lab(c.simulation):'')+
 c.ids.map(qid=>{const q=byId.get(qid)!;return '<article class="panel prose" id="fragment-'+qid+'"><h2>'+prettyId(qid)+'. '+e(q.title)+'</h2>'+
 (smallTheory&&focus!==qid?briefView(q.guide.brief):detailedAnswer(q))+link(direct(qid),'Экзаменационная формулировка','text-link','chevron')+'</article>'}).join('')+
 '<section class="panel"><h2>Проверка после урока</h2><p>Проверьте понимание формул и условий их применения.</p>'+btn('chapter-quiz','Начать мини-тест '+icon('arrow',17),'button primary','data-lesson="'+id+'"')+'</section></div>'+
 '<aside class="stack aside-study"><section class="panel"><h2>Краткий конспект</h2><p>'+e(c.summary)+'</p><h3>Что важно запомнить</h3><ul>'+c.goals.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul><h3>Термины</h3>'+c.terms.map(([n,d])=>'<details><summary>'+e(n)+'</summary><p>'+e(d)+'</p></details>').join('')+
 '<h3>Типичные ошибки</h3><ul>'+c.mistakes.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul><h3>Содержание урока</h3>'+c.ids.map(x=>link(lesson(id,x),prettyId(x)+'. '+byId.get(x)!.title,'simple-link')).join('')+'</section></aside></div>'+
 notes('l:'+id,state)+'<div class="between">'+(index?link(lesson(chapters[index-1].id),'Предыдущая глава'):'<span></span>')+(index<chapters.length-1?link(lesson(chapters[index+1].id),'Следующая глава','button primary','arrow'):'')+'</div>'
}

const ratings=['Не знаю','Сложно','Знаю','Отлично знаю']
function cards(reset=false) {
 if(reset||!cardState.queue.length){
  const pool=selectedIds(cardState.section)
  cardState.queue=cardState.adaptive?recommend(state,pool):shuffle(pool)
  cardState.index=0;cardState.back=false
 }
 const q=byId.get(cardState.queue[cardState.index])
 const due=cardState.queue.filter(x=>state.questions[x]?.due<=Date.now()).length
 return title('Карточки','Сначала сформулируйте ответ, затем переверните карточку и оцените себя.')+
 '<section class="panel control-row"><label>Раздел<select id="cards-section">'+secOptions(cardState.section)+'</select></label><label>Порядок<select id="cards-order">'+options([['adaptive','По интервальному плану'],['random','Случайный']],cardState.adaptive?'adaptive':'random')+'</select></label>'+tag('К повторению: '+due)+'</section>'+
 (!q?'<section class="panel">'+emptyView('Колода пройдена','Можно повторить вопросы в другом порядке.')+btn('restart-cards','Начать заново','button primary')+'</section>':
 '<section class="panel flash '+(cardState.back?'flipped':'')+'"><div class="between">'+tag('Карточка '+(cardState.index+1)+' / '+cardState.queue.length)+tag(sectionById.get(q.section)!.title)+'</div><h2>'+e(q.original)+'</h2>'+
 (cardState.back?'<div class="prose">'+briefView(q.guide.brief)+'<details><summary>Показать развёрнутый ответ</summary>'+detailedAnswer(q)+'</details></div>':sub('Подумайте, какой закон использовать и какие условия нужно назвать.'))+
 btn('flip',cardState.back?'Скрыть ответ':'Перевернуть карточку '+icon('repeat',17),'button '+(cardState.back?'quiet':'primary'))+
 (cardState.back?'<div class="rating">'+ratings.map((r,i)=>btn('rate',e(r),'button '+(i===3?'primary':'quiet'),'data-rate="'+i+'"')).join('')+'</div>':'')+
 '<div class="between card-nav">'+btn('card-prev',icon('back',17)+' Назад','button quiet',cardState.index===0?'disabled':'')+link(direct(q.id),'Открыть вопрос','text-link')+btn('card-next','Пропустить '+icon('arrow',17),'button quiet')+'</div></section>')
}
const availableTasks=(section='',kind='')=>new Set(questionBank(tasks,selectedIds(section),kind).map(t=>t.q)).size
const taskPlural=new Intl.PluralRules('ru')
const taskCountLabel=(count:number)=>'Доступно '+count+' '+(
 {zero:'заданий',one:'задание',two:'задания',few:'задания',many:'заданий',other:'заданий'}[taskPlural.select(count)]
)
function updateSessionLimit(form:HTMLFormElement) {
 const values=new FormData(form)
 const available=availableTasks(String(values.get('section')??''),String(values.get('kind')??''))
 const count=form.querySelector<HTMLInputElement>('input[name="count"]')!
 count.max=String(available)
 count.disabled=available===0
 if(available>0&&Number(count.value)>available)count.value=String(available)
 if(available>0&&count.value==='')count.value=String(Math.min(form.dataset.mode==='exam'?15:8,available))
 form.querySelector('#available-tasks')!.textContent=taskCountLabel(available)
 form.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled=available===0
}
function sessionSetup(mode:string) {
 const exam=mode==='exam'
 const available=availableTasks()
 const history=state.history.filter(h=>h.mode===mode).slice(-8).reverse()
 return title(exam?'Пробный экзамен':'Тестирование',exam?'Задания перемешиваются. Результаты и объяснения появятся после завершения.':'Проверяйте знания в разных форматах и сразу разбирайте ответы.')+
 (state.run?'<section class="panel"><h2>Есть незавершённая попытка</h2>'+link('session','Продолжить','button primary','arrow')+'</section>':'')+
 '<form class="panel setup" id="start-session" data-mode="'+mode+'"><h2>Настройки задания</h2><div class="filters"><label>Раздел<select name="section">'+secOptions()+'</select></label><label>Количество вопросов<input type="number" name="count" min="1" max="'+available+'" value="'+Math.min(available,exam?15:8)+'" aria-describedby="available-tasks" required></label>'+
 (exam?'<label>Минуты<input type="number" name="minutes" min="1" max="180" value="25" required></label>':'<label>Формат<select name="kind">'+options([['','Все форматы'],['single','Один ответ'],['multi','Несколько ответов'],['match','Соответствия'],['order','Последовательность'],['input','Ввод ответа'],['blank','Пропуск']],'')+'</select></label>')+'</div><p id="available-tasks" class="muted task-availability" role="status">'+taskCountLabel(available)+'</p><button class="button primary" type="submit">'+(exam?'Начать экзамен':'Начать тест')+icon('arrow',17)+'</button></form>'+
 '<section class="panel"><h2>История прохождений</h2>'+historyRows(history)+'</section>'
}
function historyRows(h:State['history']) {
 return h.length?h.map(x=>'<div class="history-line"><span>'+readable(x.at)+' · '+(x.mode==='exam'?'пробный экзамен':x.mode==='oral'?'устный экзамен':'тест')+'</span><b>'+x.score+' / '+x.total+'</b><small>'+time(x.seconds)+'</small>'+(x.report?btn('past-report','Разбор','button quiet','data-token="'+e(x.report.token)+'"'):'')+'</div>').join(''):sub('Завершённых попыток пока нет.')
}
function choose(idsWanted:string[],kind='',adaptive=false) {
 const mixes=shuffle(questionBank(tasks,idsWanted,kind))
 if(adaptive)return idsWanted.flatMap(q=>{const items=mixes.filter(t=>t.q===q);const alternative=items.find(t=>t.kind!=='single');return items.length?[alternative??items[0]]:[]})
 const seen=new Set<string>()
 return mixes.filter(t=>{if(seen.has(t.q))return false;seen.add(t.q);return true})
}
function start(mode:string, chosen:Task[],mins=0) {
 if(!chosen.length){msg('В этом наборе нет заданий. Выберите другой раздел или формат.');return}
 if(state.run&&!confirm('Заменить текущую незавершённую попытку?'))return
 const now=Date.now()
 const prepared=chosen.map(t=>({...t,options:t.kind==='order'?shuffle(t.correct):t.options?shuffle(t.options):undefined}))
 mutate(s=>{s.run={token:crypto.randomUUID?.()??String(now),mode,tasks:prepared,index:0,started:now,deadline:mins?now+mins*60000:0,marks:{}}})
 results=null
 go('session')
}
function answerHTML(t:Task,saved?:{values:string[];ok:boolean},reveal=true) {
 const value=saved?.values??[],lock=saved?' disabled':''
 if(t.kind==='single'||t.kind==='multi')return '<fieldset'+lock+'><legend class="sr">Варианты ответа</legend>'+t.options!.map((item,i)=>'<label class="choice '+(saved&&reveal&&t.correct.includes(item)?'correct':'')+'"><input type="'+(t.kind==='single'?'radio':'checkbox')+'" name="choice" value="'+e(item)+'" '+(value.includes(item)?'checked':'')+(i===0&&t.kind==='single'?' required':'')+'><span>'+e(item)+'</span></label>').join('')+'</fieldset>'
 if(t.kind==='match'||t.kind==='order')return (t.pairs??t.correct.map((_,i)=>'Шаг '+(i+1))).map((label,i)=>'<label class="match">'+e(label)+'<select name="sequence" required'+lock+'><option value="">Выберите</option>'+options((t.options??[]).map(x=>[x,x]),value[i]??'')+'</select></label>').join('')
 return '<label class="answer-input">'+(t.kind==='blank'?'Ответ для пропуска':'Ваш ответ')+'<input type="text" name="written" inputmode="decimal" autocomplete="off" required maxlength="200" value="'+e(value[0])+'"'+lock+'></label>'
}
const kindLabel:Record<string,string>={single:'Один правильный ответ',multi:'Несколько правильных ответов',match:'Установите соответствие',order:'Восстановите порядок',input:'Введите ответ',blank:'Заполните пропуск'}
function feedback(t:Task,mark:{values:string[];ok:boolean}|undefined,full=false) {
 const q=byId.get(t.q)
 return '<div class="feedback '+(mark?.ok?'good':'wrong')+'"><strong>'+ (mark?.ok?'Верно':mark?'Нужно повторить':'Без ответа')+'</strong>'+
 (full&&mark?'<p>Ваш ответ: '+e(mark.values.join('; '))+'</p>':'')+'<p>Ответ: '+e(t.correct.join('; '))+'</p><p>'+e(t.why)+'</p>'+
 (q?link(lesson(q.chapter,q.id),'К фрагменту теории','text-link','chevron'):'')+'</div>'
}
function sessionView() {
 if(!state.run)return results?resultView(results):title('Тестирование')+emptyView('Подготовьте набор заданий','Начните тест или пробный экзамен.','quiz','К тестам')
 const run=state.run, i=run.index, t=run.tasks[i], mark=run.marks[t.id], exam=run.mode==='exam'
 const q=byId.get(t.q)
 return '<div class="between">'+title(exam?'Пробный экзамен':'Тренировка','Задание '+(i+1)+' из '+run.tasks.length)+
 (run.deadline?'<span class="time-pill">'+icon('clock',20)+' <b data-timer="exam">'+time(Math.max(0,Math.ceil((run.deadline-Date.now())/1000)))+'</b></span>':'')+'</div>'+
 '<section class="panel session"><div class="panel-head"><div class="chips">'+tag(kindLabel[t.kind])+(q?tag('Вопрос '+prettyId(q.id)):'')+'</div>'+tag(Object.keys(run.marks).length+' отвечено')+'</div>'+bar(percent(Object.keys(run.marks).length,run.tasks.length))+
 '<h2>'+e(t.prompt)+'</h2><form id="answer-form">'+answerHTML(t,mark,!exam)+(!mark?'<button class="button primary" type="submit">'+(exam?'Сохранить ответ':'Проверить ответ')+icon('check',16)+'</button>':'')+'</form>'+
 (mark?(exam?sub('Ответ сохранён. Разбор будет после сдачи.'):feedback(t,mark)):'')+
 '<div class="between session-nav">'+btn('prev-task',icon('back',17)+' Назад','button quiet',i===0?'disabled':'')+
 btn('finish','Завершить','button quiet')+(i<run.tasks.length-1?btn('next-task','Дальше '+icon('arrow',17),'button primary'):btn('finish','К результатам '+icon('arrow',17),'button primary'))+'</div></section>'
}
function resultView(run:Run) {
 const yes=Object.values(run.marks).filter(x=>x.ok).length
 const rate=percent(yes,run.tasks.length), mark=rate>=90?'5':rate>=75?'4':rate>=60?'3':'2'
 return title('Результат',run.mode==='exam'?'Пробный экзамен завершён':'Тренировка завершена')+
 '<section class="panel result-summary"><span class="badge-icon violet">'+icon('trophy',22)+'</span><h2>'+yes+' из '+run.tasks.length+' верно · '+rate+'%</h2>'+
 (run.mode==='exam'?'<p>Тренировочная оценка: <strong>'+mark+'</strong>. Шкала: 60% — 3, 75% — 4, 90% — 5.</p>':'')+
 '<div class="chips">'+btn('repeat-run','Повторить попытку','button primary')+link('errors','К работе над ошибками','button quiet','arrow')+'</div></section>'+
 '<section class="panel"><h2>Разбор заданий</h2>'+run.tasks.map((t,i)=>'<details '+(!run.marks[t.id]?.ok?'open':'')+'><summary>'+ (i+1)+'. '+e(t.prompt)+'</summary>'+feedback(t,run.marks[t.id],true)+'</details>').join('')+'</section>'
}
function finish(expired=false) {
 const run=state.run;if(!run)return
 if(!expired&&Object.keys(run.marks).length<run.tasks.length&&!confirm('Остались вопросы без ответа. Завершить попытку?'))return
 let committed=false
 mutate(s=>{
  if(s.run?.token!==run.token)return
  const finished=s.run
  if(finished.mode==='exam'){
   for(const t of finished.tasks)record(s,t.q,'quiz',finished.marks[t.id]?.ok??false,Date.now(),t.prompt)
  }
  s.history.push({at:Date.now(),mode:finished.mode,score:Object.values(finished.marks).filter(x=>x.ok).length,total:finished.tasks.length,seconds:Math.round((Math.min(Date.now(),finished.deadline||Infinity)-finished.started)/1000),report:finished})
  s.run=null;results=finished;committed=true
 })
 if(committed){if(expired)msg('Время истекло. Попытка завершена.');go('session')}
}
function oralView() {
 const oral=state.oral
 const opts=oral?.ticket.flatMap(id=>{const q=byId.get(id);return q?[q]:[]})??[]
 return title('Устный экзамен','Получите билет, подготовьте ответ и сравните его с критериями.')+
 '<form class="panel control-row" id="oral-form"><label>Раздел<select name="section">'+secOptions(oral?.scope)+'</select></label><label>Вопросов <input name="count" type="number" min="1" max="5" value="'+(oral?.ticket.length??2)+'" required></label><label>Минут на подготовку <input name="minutes" type="number" min="1" max="90" value="'+(oral?.minutes??7)+'" required></label><button class="button primary">Новый билет '+icon('arrow',17)+'</button></form>'+
 (!oral||!opts.length?'<div class="panel">'+emptyView('Билет ещё не создан','Выберите раздел или весь курс. Вопросы в билете не повторяются.')+'</div>':
 '<section class="panel"><div class="panel-head"><h2>Ваш билет</h2><span class="time-pill">'+icon('clock',18)+' <b data-timer="oral">'+time(Math.max(0,Math.ceil((oral.deadline-Date.now())/1000)))+'</b></span></div>'+
 opts.map(q=>'<p><b>'+prettyId(q.id)+'. </b>'+e(q.original)+'</p>').join('')+
 '<label for="oral-draft">Черновик ответа</label><textarea rows="7" id="oral-draft" maxlength="20000" data-ticket="'+e(oral.id)+'" placeholder="Напишите ход рассуждений или ответьте вслух.">'+e(oral.draft)+'</textarea><small>Черновик и время подготовки сохраняются в этом браузере.</small>'+
 btn('oral-show',oral.show?'Скрыть ответы':'Показать эталон и критерии','button quiet')+
 (oral.show?'<div class="stack">'+opts.map(q=>'<details open><summary>'+prettyId(q.id)+'. '+e(q.title)+'</summary><div class="prose"><h3>Краткий ответ для экзамена</h3>'+briefView(q.guide.brief)+'<details><summary>Развёрнутый ответ</summary>'+detailedAnswer(q)+'</details></div></details>').join('')+
 '<form id="oral-assess"><h3>Самооценка ответа</h3><fieldset '+(oral.scored?'disabled':'')+'><legend class="sr">Критерии устного ответа</legend>'+['Дал точное определение и обозначил величины','Правильно записал основной закон и условия его применимости','Объяснил вывод или решённый пример','Упомянул частный случай либо типичную ошибку'].map((r,i)=>'<label class="choice"><input name="criterion" value="'+i+'" type="checkbox"> '+r+'</label>').join('')+'<button class="button primary">Записать самооценку</button></fieldset><p id="oral-recommendation" class="muted" aria-live="polite">'+(oral.scored?'Самооценка уже сохранена в истории.':'')+'</p></form></div>':'')+'</section>')
}
function errors() {
 const list=requiredQuestions.filter(q=>state.questions[q.id]?.wrong)
 const open=list.filter(q=>state.questions[q.id].unresolved>0)
 return title('Работа над ошибками','Повторяйте темы с ошибками и проверяйте, удалось ли их устранить.')+
 '<section class="panel"><div class="panel-head"><h2>К повторению · '+open.length+'</h2>'+btn('start-errors','Повторить ошибки '+icon('arrow',17),'button primary',open.length?'':'disabled')+'</div>'+
 (open.length?recommend(state,open.map(q=>q.id)).map(id=>{const q=byId.get(id)!;return '<details><summary>'+prettyId(id)+'. '+e(q.title)+'</summary><p>'+e(q.quiz.why)+'</p><div class="chips">'+link(lesson(q.chapter,id),'Фрагмент теории','button quiet')+btn('check-question','Проверить снова','button primary','data-q="'+id+'" data-variant="true"')+btn('related-drill','Другое задание по главе','button quiet','data-q="'+id+'"')+'</div></details>'}).join(''):emptyView('Нет неустранённых ошибок','Неправильные ответы из тестов и экзаменов появятся здесь.','quiz','К тестированию'))+'</section>'+
 '<section class="panel"><h2>Исправлено · '+(list.length-open.length)+'</h2>'+list.filter(q=>state.questions[q.id].unresolved===0).map(q=>questionRow(q,state)).join('')+(!list.some(q=>state.questions[q.id].unresolved===0)?sub('Соответствующее число правильных ответов снимает вопрос с повторения.'):'')+'</section>'
}
function reviewView() {
 return title('Быстрое повторение','Конспекты глав, ключевые определения и трудные места.')+
 '<section class="panel"><div class="panel-head"><div><h2>Экспресс-тест</h2><p>Пять вопросов из личного списка рекомендаций.</p></div>'+btn('start-express','Начать '+icon('zap',17),'button primary')+'</div></section>'+
 '<label class="review-filter">Раздел<select id="review-section">'+secOptions(revision)+'</select></label><div class="lesson-grid review-grid">'+chapters.filter(c=>!revision||revision===c.section).map(c=>'<div class="panel"><h2>'+e(c.title)+'</h2><p>'+e(c.summary)+'</p><details><summary>Термины и частые ошибки</summary>'+c.terms.map(([n,d])=>'<p><b>'+e(n)+'</b> · '+e(d)+'</p>').join('')+'<ul>'+c.mistakes.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul></details>'+link(lesson(c.id),'Открыть главу','text-link','chevron')+'</div>').join('')+'</div>'+
 '<section class="panel"><h2>Сложные вопросы</h2>'+recommend(state,questions.filter(q=>q.level===3).map(q=>q.id)).slice(0,6).map(id=>questionRow(byId.get(id)!,state)).join('')+'</section>'
}
function stats() {
 const s=snapshot(state,requiredIds), study=Object.values(state.days).reduce((a,b)=>a+b,0)
 const correct=state.events.filter(x=>x.ok).length
 const done=chapters.filter(c=>state.lessons[c.id]).length
 return title('Статистика','Показатели рассчитываются по вашим проверенным ответам и времени занятий.')+
 '<div class="metrics">'+[['Готовность',s.ready+'%'],['Точность',s.accuracy===null?'—':s.accuracy+'%'],['Время занятий',Math.floor(study/60)+' мин'],['Теория',done+' / '+chapters.length]].map(([k,v])=>'<div class="panel metric"><div>'+e(k)+'</div><strong>'+e(v)+'</strong></div>').join('')+'</div>'+
 '<div class="dash-grid"><section class="panel"><h2>Активность за 14 дней</h2>'+activity(state,14)+'</section><section class="panel"><h2>Динамика точности</h2>'+activity(state,7,'accuracy')+'<small>Процент верных ответов за день. Точки без ответов не оцениваются.</small></section></div>'+
 '<div class="dash-grid"><section class="panel"><h2>Успеваемость по разделам</h2>'+sectionStats(state)+'</section><section class="panel"><h2>Где чаще ошибаетесь</h2>'+
 requiredQuestions.filter(q=>state.questions[q.id]?.wrong).sort((a,b)=>state.questions[b.id].wrong-state.questions[a.id].wrong).slice(0,5).map(q=>questionRow(q,state)).join('')+
 (!requiredQuestions.some(q=>state.questions[q.id]?.wrong)?sub('Пока нет записанных ошибочных ответов.'):'')+'</section></div>'+
 '<div class="dash-grid"><section class="panel"><h2>Достижения</h2>'+awards.map(a=>'<div class="achievement"><span class="badge-icon '+(a.test(correct,s.studied,streak(state))?'amber':'neutral')+'">'+icon('trophy',18)+'</span><div><strong>'+a.title+'</strong><small>'+a.detail+'</small></div></div>').join('')+sections.map(sec=>{const group=selectedIds(sec.id), stats=snapshot(state,group);return '<div class="achievement">'+icon(stats.remaining===0?'check':'target',18)+' '+sec.title+': '+(stats.remaining===0?'раздел освоен':stats.studied+' / '+group.length)+'</div>'}).join('')+'</section>'+
 '<section class="panel"><h2>История экзаменов и тестов</h2>'+historyRows(state.history.slice(-12).reverse())+'</section></div>'+
 '<section class="panel"><h2>Усвоение по главам</h2>'+chapters.map(c=>{const group=c.ids.filter(id=>!byId.get(id)?.optional), a=snapshot(state,group);return '<a class="section-stat" href="'+url(lesson(c.id))+'"><span class="badge-icon violet">'+icon('book',17)+'</span><span><strong>'+e(c.title)+'</strong><small>'+a.studied+' / '+group.length+' освоено · точность '+(a.accuracy===null?'—':a.accuracy+'%')+'</small>'+bar(percent(a.studied,group.length))+'</span></a>'}).join('')+'</section>'+strengths()
}
function favoriteView() {
 const qs=questions.filter(q=>state.favorites['q:'+q.id]), ls=chapters.filter(c=>state.favorites['l:'+c.id])
 return title('Избранное','Сохранённые вопросы и уроки.')+
 '<section class="panel"><h2>Вопросы</h2>'+ (qs.length?qs.map(q=>questionRow(q,state)).join(''):emptyView('Нет сохранённых вопросов','Откройте вопрос и добавьте его в избранное.','questions','К вопросам'))+'</section>'+
 '<section class="panel"><h2>Уроки</h2>'+ (ls.length?ls.map(c=>link(lesson(c.id),c.title,'simple-link','chevron')).join(''):sub('Закладки уроков появятся здесь.'))+'</section>'
}
function settings() {
 return title('Настройки','Дата экзамена, ежедневная цель и локальный прогресс.')+
 '<form id="settings-form" class="panel setup"><h2>Личный план</h2><div class="filters"><label>Дата экзамена<input name="date" type="date" value="'+e(state.settings.date)+'"></label><label>Вопросов в день<input name="goal" type="number" min="1" max="55" value="'+state.settings.goal+'" required></label><label>Тема<select name="theme">'+options([['light','Светлая'],['dark','Тёмная'],['system','Как в системе']],state.settings.theme)+'</select></label></div><button class="button primary">Сохранить настройки</button></form>'+
 '<section class="panel"><h2>Прогресс на этом устройстве</h2><p>Прогресс хранится в браузере. Для переноса на другое устройство экспортируйте JSON и импортируйте его там.</p><div class="chips">'+btn('export',icon('download',17)+' Экспорт JSON','button quiet')+btn('import','Импорт JSON','button quiet')+'<input class="sr" id="import-file" type="file" accept=".json,application/json">'+btn('reset','Сбросить прогресс','button danger')+'</div></section>'+
 '<section class="panel"><h2>Как считается готовность</h2><p>Освоение требует правильного ответа, второго подтверждения уровня и устранения ошибок. Открытие страницы даёт только место чтения. Готовность учитывает уровни подтверждённых вопросов, ошибки и просроченные повторения. Это оценка приложения.</p><p>Интервалы растут после удачных проверок. При ошибке вопрос назначается повторно, а дата экзамена ограничивает дальность повторения. Время учёбы считается в активной вкладке при недавнем взаимодействии.</p>'+link('theory/sources','Источники','text-link')+'</section>'
}
const missing=()=>title('Страница не найдена')+emptyView('Ссылка не ведёт к материалу','Вернитесь на главную или найдите вопрос через каталог.','home','На главную')

function render() {
 applyTheme()
 let [key,subroute,fragment]=route()
 if(!key)key='home'
 const path=route().join('/'), changed=path!==lastPath
 let view=''
 if(key==='home')view=dashboard()
 else if(key==='theory')view=subroute==='sources'?sourceView():subroute==='glossary'?glossary():subroute&&chapterById.has(subroute)?lessonView(subroute,fragment):theory(subroute)
 else if(key==='questions')view=subroute?qView(subroute):catalogView()
 else if(key==='cards')view=cards()
 else if(key==='quiz'||key==='exam')view=sessionSetup(key)
 else if(key==='session')view=sessionView()
 else if(key==='result'){const past=state.history.find(x=>x.report?.token===subroute)?.report;if(past){results=past;view=resultView(past)}else view=missing()}
 else if(key==='oral')view=oralView()
 else if(key==='errors')view=errors()
 else if(key==='review')view=reviewView()
 else if(key==='stats')view=stats()
 else if(key==='favorites')view=favoriteView()
 else if(key==='settings')view=settings()
 else view=missing()
 const active=document.activeElement as HTMLElement|null
 const priorScroll=window.scrollY
 app.innerHTML=shell(view,key==='session'?(state.run?.mode==='exam'||results?.mode==='exam'?'exam':'quiz'):key)
 document.title=(nav.find(n=>n[0]===key)?.[1]??'Тренировка')+' · Атлас'
 if(changed){
  lastPath=path
  const isLesson=key==='theory'&&chapterById.has(subroute)
  window.scrollTo(0,isLesson&&!fragment?(state.reading[subroute]??0):0)
  if(fragment&&isLesson)requestAnimationFrame(()=>document.getElementById('fragment-'+fragment)?.scrollIntoView({block:'start'}))
  if(isLesson&&state.last!==path)mutate(s=>{s.last=path})
  if(previousFocus==='search'){document.querySelector<HTMLInputElement>('#catalog-search')?.focus();previousFocus=''}
  else document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
 }else {
  window.scrollTo(0,priorScroll)
  const target=active?.id?document.getElementById(active.id):active?.dataset.act?[...document.querySelectorAll<HTMLElement>('[data-act]')].find(el=>el.dataset.act===active.dataset.act&&el.dataset.key===active.dataset.key):undefined
  target?.focus({preventScroll:true})
 }
}

document.addEventListener('click',ev=>{
 const el=(ev.target as HTMLElement).closest<HTMLElement>('[data-act]')
 if(!el)return
 const d=el.dataset,act=d.act
 if(act==='menu'){mobile=!mobile;render();document.querySelector<HTMLElement>('.mobile-toggle')?.focus();return}
 if(act==='search'){previousFocus='search';go('questions');document.querySelector<HTMLInputElement>('#catalog-search')?.focus();return}
 if(act==='theme'){const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';mutate(s=>{s.settings.theme=theme});render();document.querySelector<HTMLElement>('[data-act="theme"]')?.focus();return}
 if(act==='favorite'){mutate(s=>{s.favorites[d.key!]=!s.favorites[d.key!]});msg(state.favorites[d.key!]?'Добавлено в избранное':'Удалено из избранного');render()}
 if(act==='theory-mode'){smallTheory=!smallTheory;render()}
 if(act==='lesson-done'){mutate(s=>{const key=d.lesson!,was=s.lessons[key];s.lessons[key]=!was;if(!was&&!s.events.some(a=>a.type==='lesson'&&a.q===key))s.events.push({at:Date.now(),q:key,type:'lesson'})});render()}
 if(act==='flip'){cardState.back=!cardState.back;render();document.querySelector<HTMLElement>('[data-act="flip"]')?.focus()}
 if(act==='card-next'||act==='card-prev'){cardState.index+=act==='card-next'?1:-1;cardState.back=false;render()}
 if(act==='restart-cards'){cards(true);render()}
 if(act==='rate'){
  const id=cardState.queue[cardState.index];if(!id||!cardState.back)return
  mutate(s=>record(s,id,'review',Number(d.rate) as Rating))
  cardState.index++;cardState.back=false;msg('Карточка оценена. Следующее повторение назначено.');render()
  document.querySelector<HTMLElement>('[data-act="flip"]')?.focus()
 }
 if(act==='start-plan')start('quiz',choose(plan(state,requiredIds).ids,'',true))
 if(act==='start-express')start('quiz',choose(recommend(state,requiredIds),'',true).slice(0,5))
 if(act==='start-errors')start('quiz',choose(recommend(state,requiredIds.filter(q=>state.questions[q]?.unresolved>0)),'',true).slice(0,15))
 if(act==='chapter-quiz')start('quiz',choose(chapterById.get(d.lesson!)!.ids.filter(i=>!byId.get(i)?.optional)))
 if(act==='related-drill'){const q=byId.get(d.q!);if(q)start('quiz',choose(chapterById.get(q.chapter)!.ids.filter(i=>i!==q.id&&!byId.get(i)?.optional)).slice(0,1))}
 if(act==='check-question'){
  const q=d.q!,task=d.variant?tasks.find(t=>t.q===q&&t.kind!=='single')??quizzes.find(t=>t.q===q):quizzes.find(t=>t.q===q)
  if(task)start('quiz',[task])
 }
 if(act==='prev-task'||act==='next-task'){
  mutate(s=>{if(s.run)s.run.index=Math.min(s.run.tasks.length-1,Math.max(0,s.run.index+(act==='next-task'?1:-1)))})
  render();document.querySelector<HTMLElement>('.session h2')?.scrollIntoView({block:'nearest'})
 }
 if(act==='finish')finish()
 if(act==='past-report'){const past=state.history.find(x=>x.report?.token===d.token)?.report;if(past)go('result/'+past.token)}
 if(act==='repeat-run'&&results){
  const past=results
  const allowed=past.mode==='exam'?past.tasks.filter(t=>!byId.get(t.q)?.optional):past.tasks
  if(allowed.length)start(past.mode,shuffle(allowed),past.deadline?Math.round((past.deadline-past.started)/60000):0)
  else go('exam')
 }
 if(act==='oral-show'){mutate(s=>{if(s.oral)s.oral.show=!s.oral.show});render()}
 if(act==='export'){
  const a=document.createElement('a');const file=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
  a.href=file;a.download='atlas-fizika-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(file),1000);msg('Файл прогресса подготовлен.')
 }
 if(act==='import')document.querySelector<HTMLInputElement>('#import-file')?.click()
 if(act==='reset'&&confirm('Сбросить все ответы, заметки и настройки в этом браузере?')){
  state=clean();results=null;cardState.queue=[]
  try{localStorage.removeItem(storageKey);storageWarning=''}catch{storageWarning='Браузер заблокировал сброс хранилища.'}
  msg('Локальный прогресс сброшен.');render()
 }
})

document.addEventListener('submit',ev=>{
 const form=ev.target as HTMLFormElement
 if(!['settings-form','start-session','answer-form','oral-form','oral-assess'].includes(form.id))return
 ev.preventDefault()
 const values=new FormData(form)
 if(form.id==='settings-form'){
  mutate(s=>{s.settings={date:String(values.get('date')??''),goal:Math.min(55,Math.max(1,Number(values.get('goal'))||8)),theme:values.get('theme') as State['settings']['theme']}});msg('Настройки сохранены.');render()
 }
 if(form.id==='start-session'){
  const mode=form.dataset.mode!
  const group=selectedIds(String(values.get('section')??''))
  const kind=String(values.get('kind')??''), all=choose(group,kind)
  const count=Number(values.get('count'))
  if(!Number.isInteger(count)||count<1||count>all.length){msg(taskCountLabel(all.length)+'. Укажите допустимое количество.');return}
  start(mode,all.slice(0,count),mode==='exam'?Number(values.get('minutes')):0)
 }
 if(form.id==='answer-form'){
  const run=state.run
  if(!run)return
  if(run.deadline&&Date.now()>=run.deadline){finish(true);return}
  const t=run.tasks[run.index]
  const v=(t.kind==='single'||t.kind==='multi'?values.getAll('choice'):t.kind==='match'||t.kind==='order'?values.getAll('sequence'):[values.get('written')]).map(x=>String(x??'').trim())
  if(!v.length||v.some(x=>!x)){msg('Дайте ответ перед проверкой.');return}
  if((t.kind==='order'||t.kind==='match')&&new Set(v).size!==v.length){msg('Используйте каждый вариант только один раз.');return}
  const ok=check(t,v)
  mutate(s=>{
   if(s.run?.token!==run.token||s.run.marks[t.id])return
   s.run.marks[t.id]={values:v,ok}
   if(s.run.mode!=='exam')record(s,t.q,'quiz',ok,Date.now(),t.prompt)
  })
  msg(run.mode==='exam'?'Ответ сохранён.':ok?'Верно!':'Проверьте объяснение.')
  render()
 }
 if(form.id==='oral-form'){
  const scope=String(values.get('section')??''),minutes=Number(values.get('minutes'))
  if(state.oral?.draft&&!state.oral.scored&&!confirm('Заменить текущий билет и черновик новым билетом?'))return
  const now=Date.now()
  mutate(s=>{
   s.oral={id:crypto.randomUUID?.()??String(now),ticket:shuffle(selectedIds(scope)).slice(0,Number(values.get('count'))),scope,minutes,deadline:now+minutes*60000,show:false,draft:'',scored:false}
  })
  render()
 }
 if(form.id==='oral-assess'&&state.oral&&!state.oral.scored){
  const id=state.oral.id, n=values.getAll('criterion').length
  const tips=['Начните с точного определения и одного закона.','Проверьте обозначения и условия применимости.','Добавьте вывод и короткий расчёт.','Проверьте частный случай или распространённую ошибку.','Сформулируйте ответ без опоры на конспект и переходите к следующему билету.']
  const total=4
  mutate(s=>{
   const oral=s.oral
   if(!oral||oral.id!==id||oral.scored)return
   s.history.push({at:Date.now(),mode:'oral',score:n,total,seconds:Math.round((Date.now()-(oral.deadline-oral.minutes*60000))/1000)})
   for(const q of oral.ticket)s.events.push({at:Date.now(),q,type:'oral',label:n+'/'+total})
   oral.scored=true
  })
  render()
  const live=document.querySelector('#oral-recommendation')
  if(live)live.textContent='Самооценка: '+n+'/'+total+'. '+tips[n]
 }
})
let noteTimer=0
document.addEventListener('input',ev=>{
 const el=ev.target as HTMLInputElement
 if(el.id==='catalog-search'){catalog.search=el.value;document.querySelector('#catalog-results')!.innerHTML=questionResults()}
 if(el.id==='lesson-search'){lessonSearch=el.value;document.querySelector('#theory-results')!.innerHTML=theoryResults(route()[1]??'')}
 if(el.id==='oral-draft'){
  const id=el.dataset.ticket
  mutate(s=>{if(s.oral&&s.oral.id===id)s.oral.draft=el.value.slice(0,20000)})
 }
 if(el.dataset.note){
  const k=el.dataset.note,val=el.value;clearTimeout(noteTimer)
  noteTimer=window.setTimeout(()=>mutate(s=>{s.notes[k]=val}),130)
 }
 if(el.closest('[data-lab]'))moveLab(el)
})
document.addEventListener('change',async ev=>{
 const el=ev.target as HTMLInputElement
 const setup=el.closest<HTMLFormElement>('#start-session')
 if(setup&&(el.name==='kind'||el.name==='section'))updateSessionLimit(setup)
 if(el.dataset.note)mutate(s=>{s.notes[el.dataset.note!]=el.value})
 if(el.dataset.filter&&el.dataset.filter!=='search'){
  catalog[el.dataset.filter as keyof typeof catalog]=el.value
  document.querySelector('#catalog-results')!.innerHTML=questionResults()
 }
 if(el.id==='review-section'){revision=el.value;render();document.querySelector<HTMLElement>('#review-section')?.focus()}
 if(el.id==='cards-section'){cardState.section=el.value;cards(true);render()}
 if(el.id==='cards-order'){cardState.adaptive=el.value==='adaptive';cards(true);render()}
 if(el.id==='import-file'){
  const file=el.files?.[0];if(!file)return
  try{
   if(file.size>15_000_000)throw Error('Размер файла превышает 15 МБ.')
   const next=parse(await file.text())
   if(!confirm('Заменить текущий локальный прогресс данными из файла?')){el.value='';return}
   localStorage.setItem(storageKey,JSON.stringify(next));state=next;storageWarning='';results=null;cardState.queue=[];msg('Прогресс импортирован.');render()
  }catch(error){msg(error instanceof Error?error.message:'Не удалось прочитать файл.');el.value=''}
 }
})

document.addEventListener('keydown',ev=>{
 if((ev.target as HTMLElement).closest('input,textarea,select,button,a')||ev.metaKey||ev.ctrlKey)return
 if(ev.key==='/'){ev.preventDefault();previousFocus='search';go('questions');document.querySelector<HTMLInputElement>('#catalog-search')?.focus()}
 if(ev.key==='Escape'&&mobile){mobile=false;render()}
})
addEventListener('hashchange',()=>{mobile=false;notice='';render()})
addEventListener('storage',ev=>{if(ev.key!==storageKey)return;state=load();if(!document.activeElement?.matches('input, textarea, select'))render()})
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(state.settings.theme==='system')render()})
addEventListener('scroll',()=>{
 const [key,id]=route()
 if(key!=='theory'||!chapterById.has(id))return
 clearTimeout(scrollTimer)
 const top=window.scrollY
 scrollTimer=window.setTimeout(()=>mutate(s=>{s.reading[id]=top}),250)
},{passive:true})
let lastAction=Date.now(), tick=Date.now()
for(const event of ['pointerdown','keydown','scroll','input'])addEventListener(event,()=>{lastAction=Date.now()},{passive:true})
setInterval(()=>{
 const now=Date.now()
 if(state.run?.deadline&&now>=state.run.deadline)finish(true)
 for(const node of document.querySelectorAll<HTMLElement>('[data-timer]')){
  const deadline=node.dataset.timer==='exam'?state.run?.deadline:state.oral?.deadline
  if(deadline)node.textContent=time(Math.max(0,Math.ceil((deadline-now)/1000)))
 }
},500)
setInterval(()=>{
 const now=Date.now(),elapsed=Math.min(15,Math.floor((now-tick)/1000));tick=now
 if(document.visibilityState==='visible'&&document.hasFocus()&&now-lastAction<120000&&['theory','questions','cards','session','oral','review','errors'].includes(route()[0])){
  mutate(s=>{s.days[day(now)]=(s.days[day(now)]??0)+elapsed})
 }
},15000)
document.querySelector('.skip')?.addEventListener('click',ev=>{ev.preventDefault();document.querySelector<HTMLElement>('#content')?.focus()})
render()
if(import.meta.env.PROD&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Офлайн-кеш недоступен:',err.message))
}
