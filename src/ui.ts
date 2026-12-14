import { chapters, questions, sectionById, levelLabel } from './content.ts'
import { day, percent, snapshot } from './model.ts'
import type { State } from './model.ts'

const paths:Record<string,string>={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 book:'<path d="M12 7c-3-3-7-3-9-2v14c3-1 6-1 9 2 3-3 6-3 9-2V5c-2-1-6-1-9 2zm0 0v14"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 cards:'<rect x="6" y="6" width="15" height="15" rx="3"/><path d="M3 16V6a3 3 0 0 1 3-3h10m-5 10h6m-6 4h3"/>',
 check:'<path d="m5 12 4 4L19 6"/>', test:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2m6 2V2m-6 11 2 2 4-4"/>',
 mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', repeat:'<path d="M20 10a8 8 0 1 0-1 7m1-12v5h-5"/>',
 zap:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
 chart:'<path d="M3 3v18h18M8 17v-5m5 5V7m5 10v-8"/>',
 star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.8 2.6-2 .9-2.5-1.1L3 8l2 1.8v2.4L3 14l1.7 2.6 2.5-1.1 2 .9L10 19h4l.8-2.6 2-.9 2.5 1.1L21 14l-2-1.8V9.8L21 8l-1.7-2.6-2.5 1.1-2-.9L14 3z"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>', moon:'<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', chevron:'<path d="m9 6 6 6-6 6"/>',
 back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
 waves:'<path d="M2 7c3 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 12c3 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 17c3 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2"/>',
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="1"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 flame:'<path d="M12 22c4 0 7-3 7-7 0-3-2-6-4-7 0 3-1 4-2 4 1-5-3-9-4-10 0 4-2 7-4 9-3 4 0 11 7 11Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.01"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
 bookmark:'<path d="M6 4h12v17l-6-4-6 4Z"/>',
 trophy:'<path d="M8 4h8v6a4 4 0 1 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
}
export const icon=(name:string,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]??paths.help)+'</svg>'
export const e=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
export const url=(route:string)=>'#/'+route
export const link=(route:string,label:string,cls='button quiet',glyph='')=>'<a class="'+cls+'" href="'+url(route)+'">'+e(label)+(glyph?icon(glyph,17):'')+'</a>'
export const btn=(action:string,label:string,cls='button',data='')=>'<button type="button" class="'+cls+'" data-act="'+action+'" '+data+'>'+label+'</button>'
export const title=(name:string,sub:string='',eyebrow:string='')=>'<header class="page-title">'+(eyebrow?'<p class="eyebrow">'+e(eyebrow)+'</p>':'')+'<h1>'+e(name)+'</h1>'+(sub?'<p>'+e(sub)+'</p>':'')+'</header>'
export const bar=(n:number)=>'<div class="meter" role="progressbar" aria-valuenow="'+n+'" aria-valuemin="0" aria-valuemax="100" aria-label="Прогресс"><span style="width:'+n+'%"></span></div>'
export const tag=(text:string,theme='')=>'<span class="tag '+theme+'">'+e(text)+'</span>'
export const emptyView=(heading:string,detail:string,to='',cta='')=>'<div class="empty">'+icon('orbit',30)+'<h3>'+e(heading)+'</h3><p>'+e(detail)+'</p>'+(to?link(to,cta,'button primary','arrow'):'')+'</div>'
export const readable=(n:number)=>new Intl.DateTimeFormat('ru',{day:'numeric',month:'long'}).format(n)
export const time=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export const prettyId=(id:string)=>id.replace(/^0/,'')
export const num=(value:number)=>value.toLocaleString('ru',{maximumFractionDigits:2})
export const classForLevel=(n:number)=>['','mint','amber','rose'][n]
export const direct=(id:string)=>'questions/'+id
export const lesson=(id:string,q?:string)=>'theory/'+id+(q?'/'+q:'')
export function notes(key:string,state:State) {
 return '<section class="panel notes"><h2>Личные заметки</h2><label for="notes">Запишите формулу или мысль, которую хотите повторить.</label><textarea id="notes" data-note="'+key+'" maxlength="20000" rows="4" placeholder="Например, при каких условиях применима формула?">'+e(state.notes[key])+'</textarea><small>Сохраняются в этом браузере</small></section>'
}
export function questionRow(q:(typeof questions)[number],state:State) {
 const p=state.questions[q.id], sec=sectionById.get(q.section)!
 return '<a class="question-row" href="'+url(direct(q.id))+'"><span class="qidx">'+prettyId(q.id)+'</span><span class="row-grow"><strong>'+e(q.original)+'</strong><small>'+sec.title+(p?.wrong?' · ошибок: '+p.wrong:'')+(q.optional?' · вне экзамена':'')+'</small></span>'+tag(levelLabel[q.level],classForLevel(q.level))+icon('chevron',17)+'</a>'
}
export function activity(state:State,count=7,metric='activity') {
 const d=new Date();d.setHours(12,0,0,0)
 const rows=Array.from({length:count},(_,i)=>{
   const at=new Date(d);at.setDate(at.getDate()-(count-1-i))
   const es=state.events.filter(x=>day(x.at)===day(+at)), tests=es.filter(x=>x.type==='quiz')
   return {label:new Intl.DateTimeFormat('ru',{weekday:count===7?'short':undefined,day:count===7?undefined:'numeric'}).format(at),n:metric==='accuracy'?(tests.length?percent(tests.filter(x=>x.ok).length,tests.length):null):es.length, at, tests:tests.length}
 })
 const max=metric==='accuracy'?100:Math.max(4,...rows.map(r=>r.n??0))
 return '<div class="activity-chart" style="--cols:'+count+'" aria-label="'+(metric==='accuracy'?'Динамика правильных ответов':'Действия по дням')+'"><div class="chart-lines"></div>'+rows.map(r=>'<div class="chart-col"><button type="button" class="chart-point" style="--h:'+Math.max(3,percent(r.n??0,max))+'%" aria-label="'+e(readable(+r.at)+': '+(r.n===null?'нет ответов':r.n+(metric==='accuracy'?'%':' действий')))+'"><span>'+e(readable(+r.at)+': '+(r.n===null?'нет ответов':r.n+(metric==='accuracy'?'%':' действий')))+'</span></button><small>'+e(r.label)+'</small></div>').join('')+'</div>'
}
export function sectionStats(state:State) {
 return [...sectionById.values()].map(s=>{
 const qs=questions.filter(q=>q.section===s.id&&!q.optional)
 const stat=snapshot(state,qs.map(q=>q.id))
 const covered=chapters.filter(c=>c.section===s.id&&state.lessons[c.id]).length
 return '<a class="section-stat" href="'+url('theory/'+s.id)+'"><span class="badge-icon '+s.color+'">'+icon(s.icon,19)+'</span><span><strong>'+s.title+'</strong><small>'+stat.studied+' из '+qs.length+' освоено · '+covered+' тем прочитано</small>'+bar(percent(stat.studied,qs.length))+'</span><b>'+percent(stat.studied,qs.length)+'%</b></a>'
 }).join('')
}
export function heroOrbit() {
 return '<svg class="hero-orbit" viewBox="0 0 480 310" fill="none" aria-hidden="true"><defs><radialGradient id="core"><stop stop-color="#f8eaff"/><stop offset=".37" stop-color="#b999ff"/><stop offset="1" stop-color="#6543b5"/></radialGradient><linearGradient id="rim"><stop stop-color="#e4b7ff" stop-opacity=".85"/><stop offset="1" stop-color="#877ed4" stop-opacity=".22"/></linearGradient><pattern id="grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" stroke="#cfc5ff" stroke-opacity=".13"/></pattern><radialGradient id="wash"><stop stop-color="#b888ff" stop-opacity=".36"/><stop offset="1" stop-color="#984eff" stop-opacity="0"/></radialGradient></defs><rect width="480" height="310" fill="url(#grid)"/><ellipse cx="277" cy="151" rx="193" ry="142" fill="url(#wash)"/><circle cx="282" cy="154" r="89" stroke="#c4b8ff" stroke-dasharray="3 7" opacity=".42"/><circle cx="282" cy="154" r="114" stroke="#d3bbff" opacity=".19"/><g stroke="url(#rim)" stroke-width="1.35"><ellipse cx="282" cy="154" rx="158" ry="53" transform="rotate(-22 282 154)"/><ellipse cx="282" cy="154" rx="149" ry="51" transform="rotate(32 282 154)"/><ellipse cx="282" cy="154" rx="138" ry="47" transform="rotate(85 282 154)"/></g><circle cx="282" cy="154" r="28" fill="url(#core)"/><circle cx="382" cy="92" r="9" fill="#dbbfff"/><circle cx="170" cy="182" r="6" fill="#e1caff"/><circle cx="330" cy="249" r="5" fill="#b3a5ff"/><path d="M418 185v16m-8-8h16M125 95v12m-6-6h12M374 33v10m-5-5h10" stroke="#e0cfff" opacity=".66"/><g fill="#e6d9ff" opacity=".68"><circle cx="442" cy="84" r="2"/><circle cx="203" cy="54" r="2"/><circle cx="403" cy="260" r="2"/><circle cx="115" cy="239" r="2"/><circle cx="237" cy="251" r="2"/></g></svg>'
}
