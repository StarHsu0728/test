// 像素圖片版戰場：背景與武將皆為 AI 生成的原創像素圖（img/），動畫用 Web Animations。
const HEROES=[
 {id:0,title:'赤焰槍將',foot:.33},
 {id:1,title:'蒼浪劍客',foot:.66},
 {id:2,title:'玄岳斧將',foot:.42},
 {id:3,title:'青嵐軍師',foot:.5}
];
const heroImg=i=>'img/hero'+i+'.png', faceImg=i=>'img/face'+i+'.png';
function drawPortrait(img,h){img.src=faceImg(h.id);img.alt=h.title}

function Scene3D(el){ // 沿用舊名稱，供 app.js 呼叫
  const stage=document.createElement('div');stage.className='stage';
  stage.innerHTML='<img class="field" src="img/field.webp" alt=""><div class="tile t0"></div><div class="tile t1"></div><div class="hero h0"><img alt=""></div><div class="hero h1"><img alt=""></div>';
  el.prepend(stage);
  const POS=[{x:35,y:61},{x:67,y:46}],H=22; // 腳底位置（%）、身高（%）
  const hs=[stage.querySelector('.h0'),stage.querySelector('.h1')],ts=[stage.querySelector('.t0'),stage.querySelector('.t1')];
  ts.forEach((t,i)=>{t.style.left=POS[i].x+'%';t.style.top=POS[i].y+'%'});
  let ids=[0,1];
  const foot=i=>i?1-HEROES[ids[i]].foot:HEROES[ids[i]].foot;
  function place(i){const h=hs[i],im=h.querySelector('img');
    const ar=(im.naturalWidth||300)/(im.naturalHeight||420),wPct=H*ar;
    h.style.height=H+'%';h.style.width=wPct+'%';h.style.left=(POS[i].x-wPct*foot(i))+'%';h.style.top=(POS[i].y-H)+'%';
    im.style.transform=i?'scaleX(-1)':'none';h.style.zIndex=i?2:3}
  function setHeroes(a,b){ids=[a,b];hs.forEach((h,i)=>{h.getAnimations().forEach(x=>x.cancel());h.className='hero h'+i;const im=h.querySelector('img');im.onload=()=>place(i);im.src=heroImg(ids[i]);place(i)})}
  function resize(){const w=el.clientWidth,h=el.clientHeight,s=Math.min(Math.max(w,h),Math.min(w,h)*1.12);
    stage.style.width=stage.style.height=s+'px';stage.style.left=(w-s)/2+'px';stage.style.top=(h-s)/2+'px'}
  new ResizeObserver(resize).observe(el);resize();
  const dist=i=>{const r0=hs[i].getBoundingClientRect(),r1=hs[1-i].getBoundingClientRect();
    return {dx:(r1.left+r1.width*foot(1-i))-(r0.left+r0.width*foot(i)),dy:r1.bottom-r0.bottom}};
  function attack(i,onImpact){const h=hs[i],{dx,dy}=dist(i),k=.7;
    h.animate([{transform:'translate(0,0)'},{transform:`translate(${dx*k*.5}px,${dy*k*.5-40}px)`,offset:.22},{transform:`translate(${dx*k}px,${dy*k}px)`,offset:.38},
      {transform:`translate(${dx*k}px,${dy*k}px) rotate(${i?-8:8}deg)`,offset:.5},{transform:`translate(${dx*k}px,${dy*k}px)`,offset:.6},{transform:'translate(0,0)'}],{duration:900,easing:'ease-in-out'});
    setTimeout(()=>{slash(1-i);onImpact&&onImpact()},420)}
  function slash(i){const s=document.createElement('div');s.className='slash'+(i?' r':'');const r=hs[i];['left','top','width','height'].forEach(k=>s.style[k]=r.style[k]);stage.append(s);setTimeout(()=>s.remove(),450)}
  function hit(i){const h=hs[i],k=i?1:-1;h.classList.add('hurt');
    h.animate([{transform:'translate(0,0)'},{transform:`translate(${k*-14}px,0)`},{transform:`translate(${k*10}px,0)`},{transform:`translate(${k*-6}px,0)`},{transform:'translate(0,0)'}],{duration:420});
    setTimeout(()=>h.classList.remove('hurt'),420)}
  function ko(i){hs[i].animate([{transform:'rotate(0deg)',opacity:1},{transform:`rotate(${i?78:-78}deg) translateY(10%)`,opacity:.65}],{duration:700,fill:'forwards',easing:'ease-in'})}
  function win(i){hs[i].animate([{transform:'translateY(0)'},{transform:'translateY(-14%)'}],{duration:360,iterations:Infinity,direction:'alternate',easing:'ease-out'})}
  function setBuff(i,on){hs[i].classList.toggle('buff',!!on)}
  function anchor(i){const r=hs[i].getBoundingClientRect(),e=el.getBoundingClientRect();return {x:r.left-e.left+r.width*foot(i),y:r.top-e.top-4}}
  let onFrame=null;(function loop(){requestAnimationFrame(loop);onFrame&&onFrame()})();
  return {setHeroes,attack,hit,ko,win,setBuff,anchor,resize,set onFrame(f){onFrame=f}};
}
