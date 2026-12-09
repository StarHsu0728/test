// 像素風等角 3D 戰場（three.js r128）。場景、材質與武將全部由程式繪製，原創設計。
const HEROES=[
 {id:0,title:'赤焰槍將',c1:0xc0392b,c2:0x7d1d14,c3:0xf2c230,c4:0xffa040,hair:0x2a1a12,w:'spear'},
 {id:1,title:'蒼浪劍客',c1:0x2c5fb8,c2:0x18306a,c3:0xdfe8f5,c4:0x6fd0ff,hair:0x1a1a2a,w:'sword'},
 {id:2,title:'玄岳斧將',c1:0x4a4a58,c2:0x22222a,c3:0xd9a521,c4:0xe0503a,hair:0x111111,w:'axe'},
 {id:3,title:'青嵐軍師',c1:0x2e8b6e,c2:0x1d4f40,c3:0xf3efe0,c4:0xa8e063,hair:0x24160e,w:'fan'}
];
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const shade=(c,k)=>{const r=Math.min(255,Math.max(0,((c>>16)&255)*k))|0,g=Math.min(255,Math.max(0,((c>>8)&255)*k))|0,b=Math.min(255,Math.max(0,(c&255)*k))|0;return (r<<16)|(g<<8)|b};

// 像素頭像（24×24）
function drawPortrait(cv,h){
  const g=cv.getContext('2d');cv.width=24;cv.height=24;g.clearRect(0,0,24,24);
  const P=(c,x,y,w=1,hh=1)=>{g.fillStyle=typeof c==='number'?hex(c):c;g.fillRect(x,y,w,hh)};
  P('#2b2440',0,0,24,24);P('#3a3360',0,15,24,9);
  P(h.c2,3,18,18,6);P(h.c1,5,18,14,6);P(shade(h.c1,1.25),6,18,12,1);P(h.c3,11,18,2,6);P(h.c3,3,17,5,2);P(h.c3,16,17,5,2);
  P('#e8b88c',9,15,6,3);
  P('#f4cfa6',7,7,10,10);P('#e3b48a',7,14,10,3);P('#f9dcb8',8,8,3,2);
  P(h.hair,6,6,2,8);P(h.hair,16,6,2,8);
  P('#3a2416',8,9,3,1);P('#3a2416',13,9,3,1);
  P('#ffffff',9,11,2,2);P('#ffffff',13,11,2,2);P('#1a1010',10,11,1,2);P('#1a1010',13,11,1,2);
  P('#e89a8a',8,14,1,1);P('#e89a8a',15,14,1,1);P('#a0503a',11,15,2,1);
  if(h.w==='fan'){P(h.c3,6,3,12,4);P(h.c1,10,1,4,3);P(h.c4,11,0,2,1)}
  else{P(h.c1,6,3,12,4);P(shade(h.c1,1.3),7,3,10,1);P(h.c3,6,6,12,1);P(h.c3,11,1,2,3);P(h.c4,12,0,3,1);P(h.c4,14,0,2,3);P(h.c4,16,2,1,2)}
}

function Scene3D(el){
  const R=new THREE.WebGLRenderer({antialias:false,alpha:true});
  R.setPixelRatio(1);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
  el.prepend(R.domElement);R.domElement.className='px3d';
  const S=new THREE.Scene();
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0.1,100);
  S.add(new THREE.HemisphereLight(0xfff1dc,0x6a5a7a,0.62));
  const sun=new THREE.DirectionalLight(0xfff4e0,0.85);sun.position.set(9,14,5);sun.target.position.set(4.5,0,3.5);S.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-0.002;

  // ---- 像素材質 ----
  let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  function tex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,(col,x,y,ww=1,hh=1)=>{g.fillStyle=typeof col==='number'?hex(col):col;g.fillRect(x,y,ww,hh)});
    const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
  const dirtTop=v=>tex(32,32,(g,P)=>{P(v?0xd8ab62:0xd0a058,0,0,32,32);
    for(let i=0;i<70;i++)P(rnd()<.5?0xc29048:0xe2b976,rnd()*32|0,rnd()*32|0,1+(rnd()*2|0),1);
    for(let i=0;i<4;i++){const x=rnd()*28|0,y=rnd()*28|0;P(0x9a948a,x,y,3,2);P(0xbab4a8,x,y,2,1);P(0x6e6a62,x+1,y+2,2,1)}
    for(let i=0;i<5;i++){const x=rnd()*30|0,y=rnd()*28|0;P(0xb7b04a,x,y,1,3);P(0xd6cc62,x+1,y+1,1,2)}
    P(0xe8c584,0,0,32,1);P(0xe8c584,0,0,1,32);P(0xb8884a,0,31,32,1);P(0xb8884a,31,0,1,32)});
  const stoneTop=()=>tex(32,32,(g,P)=>{P(0x8a857a,0,0,32,32);
    const sl=[[0,0,15,10],[16,0,16,14],[0,11,10,10],[11,11,5,10],[16,15,16,8],[0,22,18,10],[19,24,13,8]];
    sl.forEach(([x,y,w,h],i)=>{P(i%2?0xb0aa9e:0x9e988c,x+1,y+1,w-1,h-1);P(0xc4beb2,x+1,y+1,w-1,1);P(0x7a756c,x+1,y+h-1,w-1,1)});
    for(let i=0;i<30;i++)P(0x8e897e,rnd()*32|0,rnd()*32|0)});
  const cliff=()=>tex(32,32,(g,P)=>{P(0xb65d34,0,0,32,32);
    for(let y=6;y<32;y+=7){P(0x8f4426,0,y,32,1);for(let x=0;x<32;x+=rnd()*6+3|0)P(0xa04e2c,x,y+1,3,2)}
    for(let i=0;i<40;i++)P(rnd()<.5?0xc86e40:0x9e4a2a,rnd()*32|0,rnd()*32|0,2,1);
    for(let i=0;i<3;i++){let x=rnd()*30|0;for(let y=8+rnd()*10|0,k=0;k<8;k++,y++){P(0x7a3820,x,y);x+=rnd()<.5?1:0}}
    P(0xe0a060,0,0,32,2);P(0xc8783e,0,2,32,1)},true);
  const rock=()=>tex(32,32,(g,P)=>{P(0x6e3a26,0,0,32,32);for(let i=0;i<60;i++)P(rnd()<.5?0x5a2e1e:0x7e4630,rnd()*32|0,rnd()*32|0,2,2)},true);
  const wood=()=>tex(16,16,(g,P)=>{P(0x7a4c26,0,0,16,16);for(let x=0;x<16;x+=4){P(0x5e3a1c,x,0,1,16);P(0x8e5c30,x+1,0,1,16)}for(let i=0;i<8;i++)P(0x6a4020,rnd()*16|0,rnd()*16|0,1,2)});
  const roofT=()=>tex(32,32,(g,P)=>{P(0x4a4e5c,0,0,32,32);for(let y=0;y<32;y+=4){P(0x30323c,0,y+3,32,1);P(0x5e6272,0,y,32,1)}for(let x=0;x<32;x+=4)P(0x3a3d4a,x,0,1,32)},true);
  const wall=()=>tex(32,32,(g,P)=>{P(0xd8cdb8,0,0,32,32);for(let i=0;i<20;i++)P(0xc8bca6,rnd()*32|0,rnd()*32|0,2,1);P(0x6b4423,0,0,32,3);P(0x6b4423,0,29,32,3);P(0x6b4423,0,0,3,32);P(0x6b4423,29,0,3,32);P(0x6b4423,14,0,3,32)});
  const grassBlade=()=>tex(16,16,(g,P)=>{[[3,0xb7b04a],[6,0xd6cc62],[9,0xa89a40],[12,0xc8be58]].forEach(([x,c])=>{const h=6+rnd()*9|0;for(let y=16-h;y<16;y++)P(c,x+(y<10&&x<8?-1:(y<10?1:0)),y,1,1)})});

  const M={},mat=(c,map)=>{const k=c+'_'+(map?map.uuid:'');return M[k]||(M[k]=new THREE.MeshLambertMaterial({color:c,map:map||null}))};
  const G=new THREE.BoxGeometry(1,1,1);
  function box(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(G,Array.isArray(c)||(c&&c.isMaterial)?c:mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(parent||S).add(m);return m}

  // ---- 浮島地形 ----
  const W=10,D=8,H=[];
  for(let x=0;x<W;x++){H[x]=[];for(let z=0;z<D;z++){let h=1;if(x<4&&z<3)h=2;if(x===4&&z<2)h=1.5;if(x>7&&z>5)h=0;if(x===9&&z>3)h=0;if(x===0&&z===7)h=0;if(x>6&&z<2)h=1.5;H[x][z]=h}}
  const onPath=(x,z)=>Math.abs(x-z*1.15-1.2)<0.9&&H[x][z]===1;
  const dT=[dirtTop(0),dirtTop(1),dirtTop(0)],sT=stoneTop(),cT=cliff(),rT=rock(),white=0xffffff;
  const cliffMat={};const cm=h=>cliffMat[h]||(cliffMat[h]=(()=>{const t=cT.clone();t.needsUpdate=true;t.repeat.set(1,h);return new THREE.MeshLambertMaterial({map:t})})());
  const under=new THREE.MeshLambertMaterial({map:rT});
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){const h=H[x][z];if(!h)continue;
    const top=mat(white,onPath(x,z)?sT:dT[(x*7+z*5)%3]);
    box(1,h,1,[cm(h),cm(h),top,under,cm(h),cm(h)],x,h/2,z);
    const u=box(0.9,0.6+rnd()*0.9,0.9,under,x,-0.35,z);u.castShadow=false;
  }
  // 乾草叢（十字面片）
  const gm=new THREE.MeshLambertMaterial({map:grassBlade(),transparent:true,alphaTest:.5,side:THREE.DoubleSide});const PG=new THREE.PlaneGeometry(1,1);
  const tuft=(x,y,z,s)=>{for(let k=0;k<2;k++){const m=new THREE.Mesh(PG,gm);m.scale.set(s,s,s);m.position.set(x,y+s/2,z);m.rotation.y=k*Math.PI/2+0.4;S.add(m)}};
  // 瞭望臺
  const wm=mat(white,wood());
  const tw=new THREE.Group();tw.position.set(1.2,2,0.9);S.add(tw);
  [[-.42,-.42],[.42,-.42],[-.42,.42],[.42,.42]].forEach(([a,b])=>box(0.12,1.5,0.12,wm,a,0.75,b,tw));
  box(1.08,0.12,1.08,wm,0,1.5,0,tw);box(1.08,0.3,0.08,wm,0,1.7,-.5,tw);box(1.08,0.3,0.08,wm,0,1.7,.5,tw);box(0.08,0.3,1.08,wm,-.5,1.7,0,tw);box(0.08,0.3,1.08,wm,.5,1.7,0,tw);
  box(1.1,0.07,0.07,0x5a3a1e,0,0.75,-.42,tw).rotation.z=0.75;box(1.1,0.07,0.07,0x5a3a1e,0,0.75,.42,tw).rotation.z=-0.75;
  box(0.07,0.07,1.1,0x5a3a1e,-.42,0.75,0,tw).rotation.x=0.75;
  // 小屋（右後方）
  const hut=new THREE.Group();hut.position.set(8.2,1.5,0.7);S.add(hut);const wl=mat(white,wall()),rf=new THREE.MeshLambertMaterial({map:roofT()});
  box(1.5,0.9,1.1,wl,0,0.45,0,hut);
  const r1=box(1.7,0.08,0.75,rf,0,1.07,-.28,hut);r1.rotation.x=0.62;const r2=box(1.7,0.08,0.75,rf,0,1.07,.28,hut);r2.rotation.x=-0.62;
  box(1.75,0.1,0.1,0x30323c,0,1.3,0,hut);box(0.3,0.5,0.04,0x4a2f1a,0.3,0.25,0.56,hut);
  // 拒馬
  for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(8.4,1,2.9+i*0.85);S.add(g);
    box(0.07,0.07,0.8,0x5a3a1e,0,0.15,0,g);[-.3,0,.3].forEach(z=>{[0.55,-0.55].forEach(r=>{const a=box(0.05,0.8,0.05,0x8a5a2e,0,0.28,z,g);a.rotation.x=r})})}
  // 石階
  const st=mat(white,sT);box(0.9,0.25,0.35,st,4,1.62,2.18);box(0.9,0.25,0.35,st,4,1.37,2.5);box(0.9,0.25,0.35,st,4,1.12,2.82);
  // 樹叢與石頭
  [[0,5],[1,7],[6,0],[3,7],[9,3]].forEach(([x,z])=>{if(H[x]&&H[x][z]){const y=H[x][z];box(0.62,0.45,0.62,0x4e7a3a,x,y+0.22,z);box(0.46,0.3,0.46,0x5f9446,x+0.05,y+0.55,z-0.03);box(0.24,0.16,0.24,0x76ac56,x+0.1,y+0.75,z-0.05)}});
  for(let i=0;i<50;i++){const x=rnd()*10|0,z=rnd()*8|0,h=H[x][z];if(!h||onPath(x,z))continue;if((x===2&&z===5)||(x===6&&z===2))continue;tuft(x+rnd()*.7-.35,h,z+rnd()*.7-.35,0.22+rnd()*0.18)}
  for(let i=0;i<14;i++){const x=rnd()*10|0,z=rnd()*8|0,h=H[x][z];if(!h)continue;box(0.16+rnd()*.1,0.08,0.13,0x8f8a80,x+rnd()*.6-.3,h+0.04,z+rnd()*.6-.3)}

  // ---- 武將 ----
  const POS=[new THREE.Vector3(2.5,1,5),new THREE.Vector3(6.5,1,2.6)];
  const tiles=[];
  [0x5cff7a,0xff5a4a].forEach((c,i)=>{const m=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.45});
    const t=box(0.92,0.02,0.92,m,POS[i].x,POS[i].y+0.015,POS[i].z);t.castShadow=false;
    const fr=new THREE.MeshBasicMaterial({color:c});[[0,.47,0.96,.06],[0,-.47,0.96,.06],[.47,0,.06,0.96],[-.47,0,.06,0.96]].forEach(([dx,dz,w,d])=>{const e=box(w,0.03,d,fr,POS[i].x+dx,POS[i].y+0.02,POS[i].z+dz);e.castShadow=false});tiles.push(t)});
  const heroes=[null,null];
  const faceTex=h=>tex(16,16,(g,P)=>{P(0xf4cfa6,0,0,16,16);P(0xe3b48a,0,12,16,4);P(h.hair,0,0,2,9);P(h.hair,14,0,2,9);
    P(0x3a2416,3,4,4,1);P(0x3a2416,9,4,4,1);P(0xffffff,4,6,2,3);P(0xffffff,10,6,2,3);P(0x1a1010,5,6,1,3);P(0x1a1010,10,6,1,3);
    P(0xe89a8a,2,10,2,1);P(0xe89a8a,12,10,2,1);P(0xe0a888,7,9,2,1);P(0x9a4a36,6,12,4,1)});
  const armorTex=h=>tex(16,16,(g,P)=>{P(h.c1,0,0,16,16);for(let y=1;y<16;y+=4)for(let x=(y%8===1?0:2);x<16;x+=4){P(shade(h.c1,.7),x,y+2,4,1);P(shade(h.c1,1.25),x+1,y,2,1)}P(h.c3,7,0,2,16)});
  const clothTex=c=>tex(16,16,(g,P)=>{P(c,0,0,16,16);for(let x=1;x<16;x+=3)P(shade(c,.78),x,0,1,16);P(shade(c,1.2),0,0,16,1)});
  function makeHero(h){
    const own={};const hm=(c,map)=>{const k=c+'_'+(map?map.uuid:'');return own[k]||(own[k]=new THREE.MeshLambertMaterial({color:map?0xffffff:c,map:map||null}))};
    const root=new THREE.Group(),b=new THREE.Group();root.add(b);root.userData={b,mats:own};
    const B=(w,hh,d,c,x,y,z,p)=>box(w,hh,d,typeof c==='number'?hm(c):c,x,y,z,p||b);
    const skin=hm(0xf4cfa6),hair=hm(h.hair),face=hm(0,faceTex(h)),arm=hm(0,armorTex(h)),cloth=hm(0,clothTex(h.c2)),c1=hm(h.c1);
    B(.14,.3,.14,0x3b2a22,-.1,.15,0);B(.14,.3,.14,0x3b2a22,.1,.15,0);
    B(.17,.09,.22,0x1d1612,-.1,.045,.03);B(.17,.09,.22,0x1d1612,.1,.045,.03);B(.18,.03,.2,h.c3,-.1,.1,.02);B(.18,.03,.2,h.c3,.1,.1,.02);
    B(.48,.22,.34,cloth,0,.36,0);B(.5,.05,.36,h.c3,0,.26,0);
    B(.44,.36,.28,[arm,arm,c1,c1,arm,arm],0,.63,0);
    B(.2,.16,.02,h.c3,0,.66,.15);B(.08,.08,.025,h.c4,0,.66,.16);
    B(.47,.06,.3,0x3b2a22,0,.47,0);B(.1,.08,.02,h.c3,0,.47,.155);
    B(.42,.56,.035,cloth,0,.55,-.17);
    [-1,1].forEach(s=>{B(.2,.08,.32,h.c3,.28*s,.8,0);B(.18,.08,.3,h.c1,.29*s,.74,0)});
    B(.1,.3,.12,arm,-.29,.58,0);B(.1,.08,.1,skin,-.29,.4,0);
    const armG=new THREE.Group();armG.position.set(.29,.76,0);b.add(armG);root.userData.arm=armG;
    B(.1,.3,.12,arm,0,-.15,0,armG);B(.1,.08,.1,skin,0,-.33,0,armG);
    const wp=new THREE.Group();wp.position.set(0,-.33,0.02);wp.rotation.x=0.35;armG.add(wp);
    if(h.w==='spear'){B(.045,1.35,.045,0x5a3b22,0,.25,0,wp);B(.09,.2,.035,0xe6eef2,0,1.0,0,wp);B(.05,.1,.03,0xbfc8cc,0,1.13,0,wp);B(.12,.07,.07,h.c4,0,.86,0,wp);B(.06,.12,.06,h.c4,0,.78,0,wp)}
    if(h.w==='sword'){B(.06,.62,.025,0xe6eef2,0,.44,0,wp);B(.02,.6,.03,0xbfc8cc,.02,.44,0,wp);B(.2,.05,.07,h.c3,0,.12,0,wp);B(.045,.13,.045,0x3a2a1a,0,.04,0,wp);B(.06,.04,.06,h.c4,0,-.04,0,wp)}
    if(h.w==='axe'){B(.055,1.05,.055,0x4a2f1a,0,.32,0,wp);B(.04,.3,.26,0xc8d0d4,0,.74,.13,wp);B(.045,.3,.04,0x9aa4a8,0,.74,.26,wp);B(.06,.1,.1,h.c3,0,.62,0,wp)}
    if(h.w==='fan'){B(.04,.18,.04,0x4a2f1a,0,.06,0,wp);B(.02,.32,.34,h.c3,0,.32,0,wp);B(.025,.06,.36,h.c4,0,.47,0,wp);B(.026,.2,.02,0xb8b0a0,0,.28,0,wp)}
    B(.13,.08,.13,0xe8b88c,0,.83,0);
    B(.3,.28,.28,[skin,skin,hair,skin,face,hair],0,.99,0);
    B(.32,.1,.1,hair,0,1.06,-.12);
    if(h.w==='fan'){B(.32,.06,.3,h.c3,0,1.15,0);B(.18,.14,.18,h.c1,0,1.24,-.02);B(.04,.04,.3,h.c3,0,1.3,-.02)}
    else{B(.34,.12,.32,h.c1,0,1.17,-.01);B(.36,.04,.34,h.c3,0,1.11,0);B(.04,.2,.28,h.c1,-.17,1.02,-.03);B(.04,.2,.28,h.c1,.17,1.02,-.03);B(.12,.05,.02,h.c3,0,1.15,.17);
      B(.06,.16,.06,h.c3,0,1.29,0);B(.07,.22,.07,h.c4,0,1.42,-.03);B(.06,.06,.24,h.c4,0,1.5,-.13);B(.05,.14,.05,h.c4,0,1.44,-.24)}
    return root;
  }
  // 旗幟
  const flags=[];[[1.6,5.7],[7.3,1.9]].forEach(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,1,z);S.add(g);box(0.05,1.6,0.05,0x5a3a1e,0,0.8,0,g);
    const f=box(0.03,0.5,0.4,new THREE.MeshLambertMaterial({color:0xffffff}),0,1.3,0.2,g);flags.push(f)});
  function setHeroes(a,b){
    heroes.forEach(h=>h&&S.remove(h));
    [a,b].forEach((hid,i)=>{const hh=HEROES[hid]||HEROES[0];const r=makeHero(hh);r.position.copy(POS[i]);r.scale.setScalar(1.9);r.lookAt(POS[1-i].x+3,POS[i].y,POS[1-i].z+3);r.userData.base=POS[i].clone();r.userData.state='idle';S.add(r);heroes[i]=r;flags[i].material.color.setHex(hh.c1)});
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
  function anchor(i){const r=heroes[i];if(!r)return null;const v=r.position.clone();v.y+=3.25;v.project(cam);
    return {x:(v.x+1)/2*el.clientWidth,y:(1-v.y)/2*el.clientHeight}}
  function resize(){const w=el.clientWidth||300,h=el.clientHeight||200;const PX=Math.max(1.25,Math.min(2,w/560));
    R.setSize(Math.max(1,Math.round(w/PX)),Math.max(1,Math.round(h/PX)),false);
    const asp=w/h,half=Math.max(3.9,5.9/asp);cam.left=-half*asp;cam.right=half*asp;cam.top=half;cam.bottom=-half;
    cam.position.set(4.6+10,11.2,3.6+10);cam.lookAt(4.6,1.0,3.6);cam.updateProjectionMatrix()}
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let onFrame=null;
  (function loop(now){requestAnimationFrame(loop);
    for(let k=tw_.length-1;k>=0;k--){const t=tw_[k],p=Math.min(1,(now-t.t0)/t.dur);t.fn(p);if(p>=1){tw_.splice(k,1);t.done&&t.done()}}
    const s=now/1000;heroes.forEach((r,i)=>{if(!r)return;const st=r.userData.state;
      if(st==='idle')r.userData.b.position.y=Math.abs(Math.sin(s*2.2+i*1.7))*0.03;
      if(st==='win')r.userData.b.position.y=Math.abs(Math.sin(s*5))*0.35});
    tiles.forEach(t=>t.material.opacity=.32+Math.sin(s*3)*.13);flags.forEach((f,i)=>f.rotation.y=Math.sin(s*2+i)*0.25);
    R.render(S,cam);onFrame&&onFrame();
  })(performance.now());
  return {setHeroes,attack,hit,ko,win,anchor,resize,set onFrame(f){onFrame=f}};
}
