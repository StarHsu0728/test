// 像素圖片版戰場：背景與武將皆為 AI 生成的原創像素圖（img/），動畫用 Web Animations。
const HEROES=[
 {id:0,title:'赤焰槍將',foot:.33},
 {id:1,title:'蒼浪劍客',foot:.66},
 {id:2,title:'玄岳斧將',foot:.42},
 {id:3,title:'青嵐軍師',foot:.5},
 {id:4,title:'緋羽劍姬',foot:.49},
 {id:5,title:'紫電弓姬',foot:.44},
 {id:6,title:'霜月戟姬',foot:.59},
 {id:7,title:'碧竹軍師',foot:.5}
];
const heroImg=i=>'img/hero'+i+'.png', faceImg=i=>'img/face'+i+'.png';
function drawPortrait(img,h){img.src=faceImg(h.id);img.alt=h.title}

function Scene3D(el){ // 沿用舊名稱，供 app.js 呼叫；可放 2 或 3 位武將（索引 0 是自己）
  const stage=document.createElement('div');stage.className='stage';
  stage.innerHTML='<img class="field" src="img/field.webp" alt=""><div class="tile t0"></div><div class="tile t1"></div><div class="tile t2"></div><div class="hero h0"><img alt=""></div><div class="hero h1"><img alt=""></div><div class="hero h2"><img alt=""></div>';
  el.prepend(stage);
  const POS2=[{x:35,y:61},{x:67,y:46}],POS3=[{x:33,y:59},{x:66,y:43},{x:65,y:70}],H=22; // 腳底位置（%）、身高（%）
  let POS=POS2,ids=[0,1];
  const hs=[0,1,2].map(i=>stage.querySelector('.h'+i)),ts=[0,1,2].map(i=>stage.querySelector('.t'+i));
  const right=i=>POS[i].x>50;
  function layout(){POS=ids.length===3?POS3:POS2;
    ts.forEach((t,i)=>{t.style.display=i<ids.length?'':'none';if(POS[i]){t.style.left=POS[i].x+'%';t.style.top=POS[i].y+'%'}});
    hs.forEach((h,i)=>h.style.display=i<ids.length?'':'none')}
  const foot=i=>right(i)?1-HEROES[ids[i]].foot:HEROES[ids[i]].foot;
  function place(i){if(i>=ids.length)return;const h=hs[i],im=h.querySelector('img');
    const ar=(im.naturalWidth||300)/(im.naturalHeight||420),wPct=H*ar;
    h.style.height=H+'%';h.style.width=wPct+'%';h.style.left=(POS[i].x-wPct*foot(i))+'%';h.style.top=(POS[i].y-H)+'%';
    im.style.transform=right(i)?'scaleX(-1)':'none';h.style.zIndex=Math.round(POS[i].y)}
  function setHeroes(...a){ids=a.slice(0,3);layout();ids.forEach((id,i)=>{const h=hs[i];h.getAnimations().forEach(x=>x.cancel());h.className='hero h'+i;const im=h.querySelector('img');im.onload=()=>place(i);im.src=heroImg(id);place(i)})}
  function resize(){const w=el.clientWidth,h=el.clientHeight,s=Math.min(Math.max(w,h),Math.min(w,h)*1.12);
    stage.style.width=stage.style.height=s+'px';stage.style.left=(w-s)/2+'px';stage.style.top=(h-s)/2+'px'}
  new ResizeObserver(resize).observe(el);resize();
  const dist=(i,j)=>{const r0=hs[i].getBoundingClientRect(),r1=hs[j].getBoundingClientRect();
    return {dx:(r1.left+r1.width*foot(j))-(r0.left+r0.width*foot(i)),dy:r1.bottom-r0.bottom}};
  function attack(i,onImpact,j){if(j===undefined)j=i?0:1;const h=hs[i],{dx,dy}=dist(i,j),k=.7,rt=right(i)?-8:8;
    h.animate([{transform:'translate(0,0)'},{transform:`translate(${dx*k*.5}px,${dy*k*.5-40}px)`,offset:.22},{transform:`translate(${dx*k}px,${dy*k}px)`,offset:.38},
      {transform:`translate(${dx*k}px,${dy*k}px) rotate(${rt}deg)`,offset:.5},{transform:`translate(${dx*k}px,${dy*k}px)`,offset:.6},{transform:'translate(0,0)'}],{duration:900,easing:'ease-in-out'});
    setTimeout(()=>{slash(j,i);onImpact&&onImpact()},420)}
  function slash(j,from){const s=document.createElement('div');s.className='slash'+(from===undefined||POS[j].x>POS[from].x?' r':'');const r=hs[j];['left','top','width','height'].forEach(k=>s.style[k]=r.style[k]);stage.append(s);setTimeout(()=>s.remove(),450)}
  function hit(i){const h=hs[i],k=right(i)?1:-1;h.classList.add('hurt');
    h.animate([{transform:'translate(0,0)'},{transform:`translate(${k*-14}px,0)`},{transform:`translate(${k*10}px,0)`},{transform:`translate(${k*-6}px,0)`},{transform:'translate(0,0)'}],{duration:420});
    setTimeout(()=>h.classList.remove('hurt'),420)}
  function ko(i){hs[i].animate([{transform:'rotate(0deg)',opacity:1},{transform:`rotate(${right(i)?78:-78}deg) translateY(10%)`,opacity:.65}],{duration:700,fill:'forwards',easing:'ease-in'})}
  function win(i){hs[i].animate([{transform:'translateY(0)'},{transform:'translateY(-14%)'}],{duration:360,iterations:Infinity,direction:'alternate',easing:'ease-out'})}
  function setBuff(i,on){hs[i].classList.toggle('buff',!!on)}
  function anchor(i){if(i>=ids.length)return null;const r=hs[i].getBoundingClientRect(),e=el.getBoundingClientRect();return {x:r.left-e.left+r.width*foot(i),y:r.top-e.top-4}}
  let onFrame=null;(function loop(){requestAnimationFrame(loop);onFrame&&onFrame()})();
  return {setHeroes,attack,slash,hit,ko,win,setBuff,anchor,resize,get count(){return ids.length},set onFrame(f){onFrame=f}};
}
