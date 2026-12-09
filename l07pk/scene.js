// 像素風等角 3D 戰場（three.js r128）。所有武將與場景皆為程式繪製的原創體素造型。
const HEROES=[
 {id:0,title:'赤焰槍將',c1:0xc0392b,c2:0x7d1d14,c3:0xf2c230,c4:0xffa040,hair:0x2a1a12,w:'spear'},
 {id:1,title:'蒼浪劍客',c1:0x2c5fb8,c2:0x18306a,c3:0xdfe8f5,c4:0x6fd0ff,hair:0x1a1a2a,w:'sword'},
 {id:2,title:'玄岳斧將',c1:0x40404c,c2:0x1d1d24,c3:0xd9a521,c4:0xe0503a,hair:0x111111,w:'axe'},
 {id:3,title:'青嵐軍師',c1:0x2e8b6e,c2:0x1d4f40,c3:0xf3efe0,c4:0xa8e063,hair:0x24160e,w:'fan'}
];
const hex=c=>'#'+c.toString(16).padStart(6,'0');

// 像素頭像（16×16）畫在 canvas 上
function drawPortrait(cv,h){
  const g=cv.getContext('2d');cv.width=16;cv.height=16;g.clearRect(0,0,16,16);
  const P=(c,x,y,w=1,hh=1)=>{g.fillStyle=typeof c==='number'?hex(c):c;g.fillRect(x,y,w,hh)};
  P('#2b2440',0,0,16,16);P('#3d3560',0,10,16,6);
  P(h.c2,3,12,10,4);P(h.c1,4,12,8,4);P(h.c3,7,12,2,4);       // 肩甲
  P('#f1c9a0',5,5,6,7);P('#e0b088',5,10,6,2);                 // 臉
  P(h.hair,4,4,1,5);P(h.hair,11,4,1,5);
  P('#1a1010',6,7,1,2);P('#1a1010',9,7,1,2);P('#ffffff',6,7);P('#ffffff',9,7);
  P('#a0503a',7,10,2,1);
  P(h.c1,4,2,8,3);P(h.c3,4,4,8,1);P(h.c3,7,1,2,2);            // 頭盔
  P(h.c4,8,0,2,1);P(h.c4,10,0,2,2);P(h.c4,12,1,1,2);         // 盔纓
  if(h.w==='fan'){P(h.c3,4,2,8,2);P(h.c1,7,1,2,1)}
}

function Scene3D(el){
  const R=new THREE.WebGLRenderer({antialias:false,alpha:true});
  R.setPixelRatio(1);el.appendChild(R.domElement);R.domElement.className='px3d';
  const S=new THREE.Scene();
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0.1,100);
  S.add(new THREE.HemisphereLight(0xfff4e0,0x5a4a6a,0.75));
  const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(6,12,4);S.add(sun);
  const M={};const mat=c=>M[c]||(M[c]=new THREE.MeshLambertMaterial({color:c}));
  const G=new THREE.BoxGeometry(1,1,1);
  function box(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(G,Array.isArray(c)?c:(c.isMaterial?c:mat(c)));m.scale.set(w,h,d);m.position.set(x,y,z);(parent||S).add(m);return m}

  // ---- 浮島地形 ----
  const W=10,D=8,H=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let x=0;x<W;x++){H[x]=[];for(let z=0;z<D;z++){let h=1;if(x<4&&z<3)h=2;if(x===4&&z<2)h=1.5;if(x>7&&z>5)h=0;if(x===9&&z>3)h=0;if(x===0&&z===7)h=0;H[x][z]=h}}
  const tops=[0xd6a85e,0xcc9c52,0xdcb26a,0xc89650],stone=[0x9c978c,0xa8a296,0x8f8a80];
  const sideA=mat(0xb45a34),sideB=mat(0x93462a),under=mat(0x6e3a26);
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){const h=H[x][z];if(!h)continue;
    const path=Math.abs(x-z*1.15-1.2)<0.9&&h===1;
    const top=mat(path?stone[(x*3+z)%3]:tops[(x*7+z*5)%4]);
    box(1,h,1,[sideA,sideA,top,under,sideB,sideB],x,h/2,z);
    box(0.92,0.5+rnd()*0.7,0.92,under,x,-0.3,z);
    if(!path&&rnd()<0.35){const g=box(0.08,0.14,0.08,0xb8c25a,x+rnd()*0.6-0.3,h+0.07,z+rnd()*0.6-0.3);g.rotation.y=rnd()}
    if(!path&&rnd()<0.12)box(0.18,0.1,0.14,0x8a857a,x+rnd()*0.5-0.25,h+0.05,z+rnd()*0.5-0.25);
  }
  // 瞭望臺
  const tw=new THREE.Group();tw.position.set(1,2,0.8);S.add(tw);
  [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]].forEach(([a,b])=>box(0.1,1.4,0.1,0x6b4423,a,0.7,b,tw));
  box(1.0,0.1,1.0,0x8a5a2e,0,1.4,0,tw);[[0,-.45,1,.06],[0,.45,1,.06]].forEach(([a,b,w,d])=>box(w,0.3,d,0x7a4c26,a,1.6,b,tw));
  box(0.06,0.3,1,0x7a4c26,-.47,1.6,0,tw);box(0.06,0.3,1,0x7a4c26,.47,1.6,0,tw);
  box(0.9,0.06,0.06,0x5a3a1e,0,0.7,-.4,tw).rotation.z=0.6;box(0.9,0.06,0.06,0x5a3a1e,0,0.7,.4,tw).rotation.z=-0.6;
  // 拒馬
  for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(8.3,1,2.5+i*0.9);S.add(g);
    box(0.06,0.06,0.8,0x5a3a1e,0,0.15,0,g);[-.3,0,.3].forEach(z=>{const a=box(0.05,0.7,0.05,0x7a4c26,0,0.25,z,g);a.rotation.x=0.5;const b=box(0.05,0.7,0.05,0x7a4c26,0,0.25,z,g);b.rotation.x=-0.5})}
  // 樹叢
  [[0,5],[1,7],[6,0],[3,7]].forEach(([x,z])=>{if(H[x][z]){box(0.6,0.5,0.6,0x4e7a3a,x,H[x][z]+0.25,z);box(0.4,0.3,0.4,0x5f9446,x,H[x][z]+0.6,z)}});

  // ---- 武將 ----
  const POS=[new THREE.Vector3(2.5,1,5),new THREE.Vector3(6.5,1,2)];
  const tiles=[];
  [0x5cff7a,0xff5a4a].forEach((c,i)=>{const m=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.55});
    const t=box(0.96,0.03,0.96,m,POS[i].x,POS[i].y+0.02,POS[i].z);const e=box(1.04,0.02,1.04,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9}),POS[i].x,POS[i].y+0.01,POS[i].z);tiles.push([t,e])});
  const heroes=[null,null];
  function makeHero(h){
    const own={};const hm=c=>own[c]||(own[c]=new THREE.MeshLambertMaterial({color:c}));
    const root=new THREE.Group(),b=new THREE.Group();root.add(b);root.userData={b,mats:own};
    const B=(w,hh,d,c,x,y,z,p)=>box(w,hh,d,hm(c),x,y,z,p||b);
    B(.14,.3,.14,0x3b2a22,-.1,.15,0);B(.14,.3,.14,0x3b2a22,.1,.15,0);
    B(.16,.08,.2,0x1d1612,-.1,.04,.03);B(.16,.08,.2,0x1d1612,.1,.04,.03);
    B(.46,.2,.32,h.c2,0,.36,0);B(.44,.36,.27,h.c1,0,.62,0);B(.3,.2,.02,h.c3,0,.64,.14);B(.46,.05,.29,h.c3,0,.46,0);
    B(.4,.52,.03,h.c2,0,.56,-.16);
    B(.17,.1,.3,h.c3,-.28,.78,0);B(.17,.1,.3,h.c3,.28,.78,0);
    B(.1,.3,.12,h.c1,-.28,.6,0);B(.1,.08,.1,0xf1c9a0,-.28,.42,0);
    const arm=new THREE.Group();arm.position.set(.28,.74,0);b.add(arm);root.userData.arm=arm;
    B(.1,.3,.12,h.c1,0,-.14,0,arm);B(.1,.08,.1,0xf1c9a0,0,-.32,.0,arm);
    const wp=new THREE.Group();wp.position.set(0,-.32,0.02);wp.rotation.x=0.35;arm.add(wp);
    if(h.w==='spear'){B(.04,1.3,.04,0x5a3b22,0,.25,0,wp);B(.08,.18,.04,0xdfe6ea,0,.98,0,wp);B(.1,.06,.06,h.c4,0,.86,0,wp)}
    if(h.w==='sword'){B(.05,.6,.02,0xe6eef2,0,.42,0,wp);B(.18,.04,.06,h.c3,0,.12,0,wp);B(.04,.12,.04,0x3a2a1a,0,.04,0,wp)}
    if(h.w==='axe'){B(.05,1.0,.05,0x4a2f1a,0,.3,0,wp);B(.04,.26,.24,0xc8d0d4,0,.72,.12,wp);B(.05,.08,.08,h.c3,0,.62,0,wp)}
    if(h.w==='fan'){B(.04,.16,.04,0x4a2f1a,0,.06,0,wp);B(.02,.3,.3,h.c3,0,.3,0,wp);B(.025,.06,.32,h.c4,0,.44,0,wp)}
    B(.12,.08,.12,0xe8b88c,0,.82,0);B(.3,.28,.28,0xf1c9a0,0,.98,0);
    B(.05,.06,.01,0x1a1010,-.07,.99,.141);B(.05,.06,.01,0x1a1010,.07,.99,.141);
    B(.08,.02,.01,0xa0503a,0,.9,.141);
    B(.34,.12,.32,h.c1,0,1.15,-.01);B(.36,.04,.34,h.c3,0,1.09,0);B(.04,.18,.3,h.c1,-.17,1.0,-.02);B(.04,.18,.3,h.c1,.17,1.0,-.02);
    if(h.w==='fan'){B(.2,.1,.2,h.c3,0,1.24,0)}else{B(.06,.18,.06,h.c4,0,1.3,0);B(.06,.06,.22,h.c4,0,1.36,-.1)}
    return root;
  }
  function setHeroes(a,b){
    heroes.forEach(h=>h&&S.remove(h));
    [a,b].forEach((hid,i)=>{const r=makeHero(HEROES[hid]||HEROES[0]);r.position.copy(POS[i]);r.rotation.set(0,0,0);r.scale.setScalar(1.7);r.lookAt(POS[1-i].x,POS[i].y,POS[1-i].z);r.userData.base=POS[i].clone();r.userData.state='idle';S.add(r);heroes[i]=r});
  }
  // ---- 動畫 ----
  const tw_=[];const tween=(dur,fn,done)=>tw_.push({t0:performance.now(),dur,fn,done});
  const ease=p=>p<.5?2*p*p:1-(-2*p+2)**2/2;
  function flash(r,on){Object.values(r.userData.mats).forEach(m=>m.emissive.setHex(on?0xff3020:0))}
  function attack(i,onImpact){
    const a=heroes[i],t=heroes[1-i];if(!a||!t)return onImpact&&onImpact();
    const p0=a.userData.base,dir=t.userData.base.clone().sub(p0);const len=dir.length();dir.normalize();
    const p1=p0.clone().add(dir.clone().multiplyScalar(len-1.1));a.userData.state='atk';
    tween(260,p=>{const e=ease(p);a.position.lerpVectors(p0,p1,e);a.position.y=p0.y+Math.sin(e*Math.PI)*0.45},()=>{
      tween(180,p=>{a.userData.arm.rotation.x=-2.2+p*3.2},()=>{onImpact&&onImpact();
        tween(320,p=>{const e=ease(p);a.position.lerpVectors(p1,p0,e);a.position.y=p0.y+Math.sin(e*Math.PI)*0.3;a.userData.arm.rotation.x=1*(1-e)},()=>{a.userData.arm.rotation.x=0;a.userData.state='idle'})})});
    tween(120,p=>{a.userData.arm.rotation.x=-2.2*p});
  }
  function hit(i){const r=heroes[i];if(!r)return;const b0=r.userData.base,dir=b0.clone().sub(heroes[1-i].userData.base).normalize();flash(r,true);
    tween(420,p=>{const k=Math.sin(p*Math.PI)*0.35*(1-p*0.3);r.position.set(b0.x+dir.x*k+Math.sin(p*40)*0.03,b0.y,b0.z+dir.z*k)},()=>{flash(r,false);r.position.copy(b0)})}
  function ko(i){const r=heroes[i];if(!r)return;r.userData.state='ko';flash(r,false);const b=r.userData.b;
    tween(650,p=>{b.rotation.x=-ease(p)*Math.PI/2;b.position.y=ease(p)*0.14},()=>{});}
  function win(i){const r=heroes[i];if(r)r.userData.state='win'}
  function anchor(i){const r=heroes[i];if(!r)return null;const v=r.position.clone();v.y+=3.0;v.project(cam);
    const w=box_.clientWidth,h=box_.clientHeight;return {x:(v.x+1)/2*w,y:(1-v.y)/2*h}}
  const box_=el;let PX=3;
  function resize(){const w=el.clientWidth||300,h=el.clientHeight||200;PX=w>900?3.2:w>560?2.6:2.2;
    R.setSize(Math.max(1,Math.round(w/PX)),Math.max(1,Math.round(h/PX)),false);
    const asp=w/h,half=Math.max(4.8,8.2/asp);cam.left=-half*asp;cam.right=half*asp;cam.top=half;cam.bottom=-half;
    cam.position.set(4.5+10,11.2,3.6+10);cam.lookAt(4.5,1.3,3.6);cam.zoom=1;cam.updateProjectionMatrix()}
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let onFrame=null;
  (function loop(now){requestAnimationFrame(loop);
    for(let k=tw_.length-1;k>=0;k--){const t=tw_[k],p=Math.min(1,(now-t.t0)/t.dur);t.fn(p);if(p>=1){tw_.splice(k,1);t.done&&t.done()}}
    const s=now/1000;heroes.forEach((r,i)=>{if(!r)return;const st=r.userData.state;
      if(st==='idle')r.userData.b.position.y=Math.abs(Math.sin(s*2.2+i*1.7))*0.03;
      if(st==='win')r.userData.b.position.y=Math.abs(Math.sin(s*5))*0.35});
    tiles.forEach(([t])=>t.material.opacity=.35+Math.sin(s*3)*.15);
    R.render(S,cam);onFrame&&onFrame();
  })(performance.now());
  return {setHeroes,attack,hit,ko,win,anchor,resize,set onFrame(f){onFrame=f}};
}
