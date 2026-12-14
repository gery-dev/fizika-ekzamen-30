import { num } from './ui.ts'
const model:Record<string,{title:string;label:string;min:number;max:number;step:number;start:number;solution:(x:number)=>string}> = {
 orbit:{title:'Скорость точки диска',label:'Радиус R, м',min:.1,max:2,step:.1,start:1,solution:x=>'При ω = 4 рад/с: v = '+num(4*x)+' м/с, aₙ = '+num(16*x)+' м/с².'},
 wave:{title:'Как частота влияет на форму волны',label:'Частота ν, Гц',min:1,max:8,step:.5,start:3,solution:x=>'При u = 12 м/с длина волны λ = '+num(12/x)+' м. График показывает форму струны в один момент.'},
 resonance:{title:'Амплитудный резонанс',label:'Частота воздействия ω, рад/с',min:0,max:20,step:.2,start:9.6,solution:x=>'При ω₀ = 10 и β = 2: амплитуда '+num(100/Math.sqrt((100-x*x)**2+16*x*x))+' см в выбранном масштабе.'},
 field:{title:'Поле точечного заряда',label:'Расстояние r, м',min:.2,max:3,step:.1,start:1,solution:x=>'Для заряда +1 мкКл: E ≈ '+num(8990/x**2)+' В/м. При удвоении расстояния E уменьшается в 4 раза.'},
 capacitor:{title:'Плоский конденсатор',label:'Зазор d, мм',min:1,max:8,step:.5,start:2,solution:x=>'При S = 100 см² и вакууме C ≈ '+num(88.54/x)+' пФ. Вдвое больший зазор даёт вдвое меньшую ёмкость.'},
 circuit:{title:'Нагрузка реального источника',label:'Сопротивление нагрузки, Ом',min:1,max:20,step:1,start:5,solution:x=>'При ЭДС 12 В и r = 1 Ом: I = '+num(12/(x+1))+' А, U = '+num(12*x/(x+1))+' В.'},
}
function graph(kind:string,x:number) {
 const m=model[kind], values=Array.from({length:100},(_,i)=>m.min+(m.max-m.min)*i/99)
 const y=(z:number)=>kind==='resonance'?1/Math.sqrt((100-z*z)**2+16*z*z):kind==='field'?1/z**2:kind==='capacitor'?1/z:kind==='circuit'?12*z/(z+1):z
 const max=Math.max(...values.map(y))
 const sx=(z:number)=>24+(z-m.min)/(m.max-m.min)*450,sy=(z:number)=>108-y(z)/max*86
 const dynamic=kind==='wave'
 const coords=values.map((z,i)=>dynamic?[24+i*450/99,65-Math.sin(i/99*x*2*Math.PI)*36]:[sx(z),sy(z)])
 return '<svg viewBox="0 0 500 128" role="img" aria-label="'+m.title+'"><path class="lab-grid" d="M24 18v90h450M24 65h450M24 29h450"/><polyline points="'+coords.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="currentColor" stroke-width="3"/>'+(!dynamic?'<circle cx="'+sx(x)+'" cy="'+sy(x)+'" r="6" fill="currentColor"/>':'')+'</svg>'
}
export const lab=(kind:string)=>{
 const m=model[kind];if(!m)return ''
 return '<section class="panel lab" data-lab="'+kind+'"><h2>'+m.title+'</h2><div class="lab-graph">'+graph(kind,m.start)+'</div><label>'+m.label+' <output>'+num(m.start)+'</output><input type="range" min="'+m.min+'" max="'+m.max+'" step="'+m.step+'" value="'+m.start+'"></label><p class="lab-solution" aria-live="polite">'+m.solution(m.start)+'</p></section>'
}
export function moveLab(input:HTMLInputElement) {
 const root=input.closest<HTMLElement>('[data-lab]');if(!root)return
 const kind=root.dataset.lab!,x=Number(input.value)
 root.querySelector('output')!.textContent=num(x)
 root.querySelector('.lab-graph')!.innerHTML=graph(kind,x)
 root.querySelector('.lab-solution')!.textContent=model[kind].solution(x)
}
