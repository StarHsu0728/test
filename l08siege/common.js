// 學生與教師共用：工具函式、音效、戰場畫面
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const today=()=>{const d=new Date();return ''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
const roomPath=c=>'rooms/l08siege-'+today()+'-'+c;
const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const kName=k=>k?(/^\d+$/.test(k)?`第 ${k} 國`:k):'';
const hasText=a=>!!(a&&(a.f||[]).some(x=>String(x||'').trim()));
const faceImg=i=>`img/face${i}.png`,heroImg=i=>`img/hero${i}.png`;
const passageHTML=(ps,hl)=>ps.map(i=>{let h=esc(PASSAGE[i]);(hl||[]).forEach(w=>{h=h.split(esc(w)).join('<mark>'+esc(w)+'</mark>')});return h}).join('<br>');
$('mode').textContent=DB.demo?'示範模式：只能在這台電腦的分頁之間連線':'';
document.title=TITLE;

let ac=null,sfxOn=ls.get('pk-sfx',true);const SFX={};
const unlock=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();
  ['attack','hit','death','magic','shake'].forEach(n=>{if(SFX[n]!==undefined)return;SFX[n]=null;fetch('sfx/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((o,x)=>ac.decodeAudioData(b,o,x))).then(b=>SFX[n]=b).catch(()=>{delete SFX[n]})})}catch(e){}};
document.addEventListener('pointerdown',unlock,{once:true});
const snd=(n,v=.7)=>{if(!ac||!sfxOn||!SFX[n])return;try{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=SFX[n];g.gain.value=v;s.connect(g).connect(ac.destination);s.start()}catch(e){}};
$('sfx').onclick=()=>{sfxOn=!sfxOn;ls.set('pk-sfx',sfxOn);$('sfx').textContent='音效：'+(sfxOn?'開':'關')};$('sfx').textContent='音效：'+(sfxOn?'開':'關');

// 每座要塞換一種天色
const SKY=['none','hue-rotate(18deg) brightness(.85)','hue-rotate(-28deg) brightness(1.12)','brightness(.72) saturate(1.3)','hue-rotate(35deg) saturate(.9)','brightness(1.2) saturate(.75)','hue-rotate(-12deg) saturate(1.5)','sepia(.3) hue-rotate(-18deg) saturate(1.7) brightness(.82)'];
function Scene(el){
  el.innerHTML='<img class="bg" src="img/fort.webp" alt=""><div class="fbar" hidden><div><span class="fn"></span><span class="fv"></span></div><div class="g"><i></i><u></u></div></div>';
  const bg=el.querySelector('.bg'),bar=el.querySelector('.fbar');let hs=[],timers=[];
  const GATE={x:66,y:40},SPOT=[{x:9,y:80},{x:22,y:90},{x:36,y:99},{x:7,y:99},{x:23,y:73}];
  function fort(q,thr,label){bg.style.filter=SKY[q]||'none';bar.hidden=false;bar.querySelector('.fn').textContent=`第 ${q+1} 關　${QS[q].fort}`;bar.querySelector('u').style.left=100-thr+'%';hp(100,label)}
  function hp(v,label){bar.querySelector('i').style.width=Math.max(0,v)+'%';bar.querySelector('.fv').textContent=label??`城防 ${Math.round(v)}%`}
  function heroes(list){hs.forEach(h=>h.remove());hs=list.slice(0,5).map((p,i)=>{const d=document.createElement('div');d.className='hero';const s=SPOT[i];d.style.left=s.x+'%';d.style.top=s.y+'%';d.style.zIndex=s.y;
      d.innerHTML=`<div class="tag${p.done?' done':''}">${esc(p.tag)}</div><img src="${heroImg(p.hero)}" alt="">`;if(p.off)d.style.opacity=.35;el.append(d);return d})}
  function clear(){timers.forEach(clearTimeout);timers=[];el.classList.remove('won');el.querySelectorAll('.ban,.pop,.boom').forEach(x=>x.remove())}
  const later=(f,t)=>timers.push(setTimeout(f,t));
  function pop(x,y,t){const d=document.createElement('div');d.className='pop';d.textContent=t;d.style.left=x+'%';d.style.top=y+'%';el.append(d);setTimeout(()=>d.remove(),1100)}
  function strike(i,txt,power){const h=hs[i];if(!h)return;const w=el.clientWidth,H=el.clientHeight,s=SPOT[i],dx=(GATE.x-10-s.x)/100*w,dy=(GATE.y+15-s.y)/100*H;
    if(!power){pop(s.x+6,s.y-34,txt);return}
    snd('attack');h.animate([{transform:'translate(-50%,-100%)'},{transform:`translate(calc(-50% + ${dx}px),calc(-100% + ${dy}px)) scale(.62)`,offset:.45},{transform:`translate(calc(-50% + ${dx}px),calc(-100% + ${dy}px)) scale(.62)`,offset:.6},{transform:'translate(-50%,-100%)'}],{duration:1000,easing:'ease-in-out'});
    later(()=>{const b=document.createElement('div');b.className='boom';b.style.left=GATE.x+'%';b.style.top=GATE.y+'%';el.append(b);setTimeout(()=>b.remove(),500);snd('hit');pop(GATE.x,GATE.y-8,txt);
      bg.animate([{transform:'none'},{transform:'translate(-6px,3px)'},{transform:'translate(5px,-3px)'},{transform:'none'}],{duration:260})},470)}
  function banner(t,won){el.querySelectorAll('.ban').forEach(x=>x.remove());const d=document.createElement('div');d.className='ban';d.textContent=t;el.append(d);if(won!==undefined){el.classList.toggle('won',won);snd(won?'magic':'death')}}
  return {fort,hp,heroes,clear,strike,banner,later};
}
