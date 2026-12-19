import { num } from './ui.ts'
const model:Record<string,{title:string;label:string;min:number;max:number;step:number;start:number;solution:(x:number)=>string}> = {
 motion:{title:'Площадь под графиком скорости',label:'Конец интервала t, с',min:0,max:4,step:.25,start:3,solution:t=>{
  const positive=4*Math.min(t,2)-Math.min(t,2)**2
  const negative=Math.max(0,t-2)**2
  return 'Перемещение '+num(positive-negative)+' м. Путь '+num(positive+negative)+' м. Площадь ниже оси вычитается для перемещения и прибавляется для пути.'
 }},
 turn:{title:'Торможение на повороте',label:'Скорость v, м/с',min:3,max:18,step:1,start:12,solution:v=>'При R = 36 м: aₙ = '+num(v**2/36)+' м/с² к центру. Торможение остаётся 3 м/с², полное ускорение '+num(Math.hypot(v**2/36,3))+' м/с².'},
 lissajous:{title:'От отрезка до окружности',label:'Сдвиг фаз δ, °',min:0,max:180,step:15,start:0,solution:x=>x===90?'При 90° координаты изменяются в квадратуре. Равные амплитуды дают окружность.':x===0||x===180?'При 0° или 180° координаты пропорциональны, поэтому траектория — отрезок.':'При этом сдвиге фаз точка описывает наклонный эллипс.'},
 standing:{title:'Узлы закреплённой струны',label:'Число полуволн n',min:1,max:5,step:1,start:3,solution:x=>'При L = 0,60 м: λ = '+num(1.2/x)+' м. Отмечено узлов вместе с концами: '+num(x+1)+'. Число пучностей: '+num(x)+'.'},
 orbit:{title:'Скорость точки диска',label:'Радиус R, м',min:.1,max:2,step:.1,start:1,solution:x=>'При ω = 4 рад/с: v = '+num(4*x)+' м/с, aₙ = '+num(16*x)+' м/с².'},
 wave:{title:'Как частота влияет на форму волны',label:'Частота ν, Гц',min:1,max:8,step:.5,start:3,solution:x=>'При u = 12 м/с длина волны λ = '+num(12/x)+' м. График показывает форму струны в один момент.'},
 resonance:{title:'Амплитудный резонанс',label:'Частота воздействия ω, рад/с',min:0,max:20,step:.2,start:9.6,solution:x=>'При ω₀ = 10 и β = 2: амплитуда '+num(100/Math.sqrt((100-x*x)**2+16*x*x))+' см в выбранном масштабе.'},
 field:{title:'Поле точечного заряда',label:'Расстояние r, м',min:.2,max:3,step:.1,start:1,solution:x=>'Для заряда +1 мкКл: E ≈ '+num(8990/x**2)+' В/м. При удвоении расстояния E уменьшается в 4 раза.'},
 capacitor:{title:'Плоский конденсатор',label:'Зазор d, мм',min:1,max:8,step:.5,start:2,solution:x=>'При S = 100 см² и вакууме C ≈ '+num(88.54/x)+' пФ. Вдвое больший зазор даёт вдвое меньшую ёмкость.'},
 circuit:{title:'Нагрузка реального источника',label:'Сопротивление нагрузки, Ом',min:1,max:20,step:1,start:5,solution:x=>'При ЭДС 12 В и r = 1 Ом: I = '+num(12/(x+1))+' А, U = '+num(12*x/(x+1))+' В.'},
}
function graph(kind:string,x:number) {
 const m=model[kind]
 if(kind==='motion'){
  const sx=(t:number)=>45+100*t
  const sy=(t:number)=>63-(4-2*t)*11
  const positive=Math.min(x,2)
  const below=x>2?'<path class="lab-negative" d="M245 63L'+sx(x)+' '+sy(x)+'V63Z"/>':''
  return '<svg viewBox="0 0 500 128" role="img" aria-label="График скорости. Слева от 2 секунд площадь положительная, справа отрицательная">'+
   '<path class="lab-grid" d="M45 13v100M45 63h403"/>'+
   '<path class="lab-positive" d="M45 63V19L'+sx(positive)+' '+sy(positive)+'V63Z"/>'+below+
   '<path d="M45 19l400 88" stroke="currentColor" fill="none" stroke-width="2.5"/>'+
   '<path d="M'+sx(x)+' '+sy(x)+'V63" stroke="currentColor" stroke-dasharray="3 3"/>'+
   '<text x="5" y="12" fill="currentColor" font-size="15">vₓ, м/с</text><text x="453" y="69" fill="currentColor" font-size="15">t, с</text>'+
   '<text x="239" y="82" fill="currentColor" font-size="15">2</text></svg>'
 }
 if(kind==='turn'){
  const distance=7*x**2/36
  const arrowhead=Math.min(8,distance/2)
  const top=95-distance
  return '<svg viewBox="0 0 500 128" role="img" aria-label="Нормальная составляющая вверх, торможение влево">'+
   '<path class="lab-grid" d="M75 110h335M250 16v95"/>'+
   '<path d="M250 95V'+top+'l-5 '+arrowhead+'m5 -'+arrowhead+' 5 '+arrowhead+' M250 95h-21l8-5m-8 5 8 5" fill="none" stroke="currentColor" stroke-width="3"/>'+
   '<circle cx="250" cy="95" r="4" fill="currentColor"/>'+
   '<text x="270" y="34" fill="currentColor" font-size="18">к центру</text>'+
   '<text x="108" y="88" fill="currentColor" font-size="18">торможение</text></svg>'
 }
 if(kind==='lissajous'){
  const phase=x*Math.PI/180
  const points=Array.from({length:121},(_,i)=>{
   const t=i*Math.PI/60
   return [250+46*Math.cos(t),64-46*Math.cos(t+phase)].join(',')
  })
  return '<svg viewBox="130 0 240 128" role="img" aria-label="'+m.title+'"><path class="lab-grid" d="M175 64h150M250 8v111"/>'+
   '<text x="326" y="69" fill="currentColor" font-size="13">x</text><text x="255" y="12" fill="currentColor" font-size="13">y</text>'+
   '<polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>'
 }
 const values=Array.from({length:100},(_,i)=>m.min+(m.max-m.min)*i/99)
 const y=(z:number)=>kind==='resonance'?1/Math.sqrt((100-z*z)**2+16*z*z):kind==='field'?1/z**2:kind==='capacitor'?1/z:kind==='circuit'?12*z/(z+1):z
 const max=Math.max(...values.map(y))
 const sx=(z:number)=>24+(z-m.min)/(m.max-m.min)*450,sy=(z:number)=>108-y(z)/max*86
 const standing=kind==='standing', dynamic=kind==='wave'||standing
 const coords=values.map((z,i)=>dynamic?[24+i*450/99,65-Math.sin(i/99*x*(standing?1:2)*Math.PI)*36]:[sx(z),sy(z)])
 const dots=standing
  ?Array.from({length:x+1},(_,i)=>'<circle cx="'+(24+i*450/x)+'" cy="65" r="4" fill="currentColor"/>').join('')
  :dynamic?'':'<circle cx="'+sx(x)+'" cy="'+sy(x)+'" r="6" fill="currentColor"/>'
 return '<svg viewBox="0 0 500 128" role="img" aria-label="'+m.title+'"><path class="lab-grid" d="M24 18v90h450M24 65h450M24 29h450"/><polyline points="'+coords.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="currentColor" stroke-width="3"/>'+dots+'</svg>'
}
export const lab=(kind:string,inline=false)=>{
 const m=model[kind];if(!m)return ''
 const heading=inline?'h4':'h2'
 const css=inline?'answer-lab lab':'panel lab'
 return '<section class="'+css+'" data-lab="'+kind+'"><'+heading+'>'+m.title+'</'+heading+'><div class="lab-graph">'+graph(kind,m.start)+'</div><label>'+m.label+' <output>'+num(m.start)+'</output><input type="range" min="'+m.min+'" max="'+m.max+'" step="'+m.step+'" value="'+m.start+'"></label><p class="lab-solution" aria-live="polite">'+m.solution(m.start)+'</p></section>'
}
export function moveLab(input:HTMLInputElement) {
 const root=input.closest<HTMLElement>('[data-lab]');if(!root)return
 const kind=root.dataset.lab!,x=Number(input.value)
 root.querySelector('output')!.textContent=num(x)
 root.querySelector('.lab-graph')!.innerHTML=graph(kind,x)
 root.querySelector('.lab-solution')!.textContent=model[kind].solution(x)
}
