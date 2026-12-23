export const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
export function reveals(){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});document.querySelectorAll('.reveal').forEach(el=>io.observe(el))}
export function lit(){document.querySelectorAll('.lit').forEach(el=>{const t=el.textContent.trim().split(/\s+/);el.setAttribute('aria-label',el.textContent.trim());el.innerHTML=t.map(w=>`<span class="w" aria-hidden="true">${w}</span>`).join(' ');});
 const upd=()=>document.querySelectorAll('.lit').forEach(el=>{const r=el.getBoundingClientRect();const p=Math.min(1,Math.max(0,(innerHeight*.85-r.top)/(r.height+innerHeight*.35)));const ws=el.querySelectorAll('.w');const n=reduce?ws.length:Math.round(p*ws.length);if(el._n===n)return;el._n=n;ws.forEach((w,i)=>w.classList.toggle('on',i<n))});addEventListener('scroll',upd,{passive:true});upd()}
export function concept(name){const d=document.createElement('div');d.className='concept';d.innerHTML=`<img src="../owl.png" alt=""><span><b>${name}</b> is a concept by PixelWise<span class="x"> · fictional brand</span></span><a class="c" href="https://wa.me/917070049763?text=${encodeURIComponent('Hi PixelWise, I saw the '+name+' demo and want a site like this.')}" target="_blank" rel="noopener">Want one?</a>`;document.body.appendChild(d)}
export function scrollP(el){const r=el.getBoundingClientRect();return Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-innerHeight)))}
export function loop(fn){let last=performance.now();const f=t=>{fn(t/1000,(t-last)/1000);last=t;requestAnimationFrame(f)};requestAnimationFrame(f)}
export function webglOK(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}

/* draws only when the canvas is on screen, and lowers its resolution on slow devices instead of dropping frames */
export function gate(r,cv){let pr=Math.min(devicePixelRatio||1,1.5),on=true,last=performance.now(),ema=16,skip=20;r.setPixelRatio(pr);
 new IntersectionObserver(es=>{on=es[es.length-1].isIntersecting},{rootMargin:'80px'}).observe(cv);
 return()=>{const n=performance.now(),d=n-last;last=n;if(!on||document.hidden){skip=20;return false}
  if(skip>0)skip--;else if(d<250)ema+=(Math.min(d,100)-ema)*.08;
  if(ema>21&&pr>.7){pr=Math.max(.7,pr*.8);r.setPixelRatio(pr);ema=16;skip=20}return true}}
