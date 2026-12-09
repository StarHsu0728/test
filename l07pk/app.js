{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ZY=/[ㄅ-ㄩ]/;
const Q=[...P1.map(r=>({t:ZY.test(r[1])?'國字注音・選出正確讀音':'國字注音・選出正確國字',g:'snd',s:r[0],a:r[1],o:r.slice(2)})),
         ...P2.map(r=>({t:'注釋・選出「」中字詞在本課的正確解釋',g:'mean',s:r[0],a:r[1],o:r.slice(2)}))];
Q.forEach((q,i)=>q.i=i);
const today=()=>{const d=new Date();return ''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
const roomKey=code=>'l07pk-'+today()+'-'+code;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
$('mode').textContent=DB.demo?'示範模式：只能在這台電腦的多個分頁間對戰（尚未設定 Firebase）':'';
document.title=TITLE+'・全班連線版';$('gTitle').textContent=TITLE;

// 音效
let ac=null;const tone=(f,d,type='sine',v=.12,f2)=>{if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}};
const sOk=()=>{tone(660,.1,'square',.06);setTimeout(()=>tone(990,.14,'square',.06),80)},sNg=()=>tone(160,.25,'square',.06,110),sHit=()=>{tone(300,.3,'sawtooth',.12,60);tone(80,.35,'triangle',.2,40)};
const unlock=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}};

if(new URLSearchParams(location.search).has('t')) teacher(); else student();

// ================= 學生 =================
function student(){
  let hero=ls.get('pk-hero',0),room=null,pid=null,me=null,meta=null,un=[],bun=[],cur=null;
  const box=$('jHeroes');
  box.innerHTML=HEROES.map(h=>`<button type="button" class="hero" data-h="${h.id}"><canvas></canvas>${h.title}</button>`).join('');
  box.querySelectorAll('.hero').forEach(b=>{drawPortrait(b.querySelector('canvas'),HEROES[+b.dataset.h]);b.onclick=()=>{hero=+b.dataset.h;mark()}});
  const mark=()=>box.querySelectorAll('.hero').forEach(b=>b.classList.toggle('sel',+b.dataset.h===hero));mark();
  const last=ls.get('pk-me',{});$('jSeat').value=last.seat||'';$('jName').value=last.nm||'';$('jCode').value=last.code||'';
  show('join');
  $('fJoin').onsubmit=async e=>{e.preventDefault();unlock();
    const code=$('jCode').value.trim(),seat=$('jSeat').value.trim(),nm=$('jName').value.trim();
    if(!/^\d{4}$/.test(code))return $('jErr').textContent='房號是 4 位數字。';
    $('jErr').textContent='連線中……';
    room='rooms/'+roomKey(code);
    let m=null;try{m=await Promise.race([DB.get(room+'/meta'),new Promise((_,r)=>setTimeout(()=>r('t'),8000))])}catch(e){return $('jErr').textContent='連不上伺服器，請確認網路後再試一次。'}
    if(!m)return $('jErr').textContent='找不到這個房號，請再看一次老師的畫面。';
    const pk='pk-pid-'+code+today()+'-'+seat;pid=ls.get(pk,null)||('p'+seat.padStart(2,'0')+Math.random().toString(36).slice(2,7));ls.set(pk,pid);
    me={nm,seat:+seat||0,hero,on:true};ls.set('pk-me',{seat,nm,code});ls.set('pk-hero',hero);
    await DB.update(room+'/pl/'+pid,me);DB.onDis(room+'/pl/'+pid+'/on',false);
    $('jErr').textContent='';enterRoom();
  };
  $('wLeave').onclick=()=>{un.forEach(f=>f());un=[];if(room&&pid)DB.set(room+'/pl/'+pid+'/on',false);show('join')};

  function enterRoom(){
    show('wait');drawPortrait($('wPor'),HEROES[hero]);$('wName').textContent=me.nm;
    un.push(DB.on(room+'/meta',m=>{if(!m)return;const ch=!meta||meta.rd!==m.rd;meta=m;if(ch)watchRound()}));
    un.push(DB.on(room+'/pl',pl=>{const n=Object.values(pl||{}).filter(p=>p.on).length;$('wStat').textContent=`房間裡目前有 ${n} 位同學在線。`}));
  }
  let mtUn=null;
  function watchRound(){mtUn&&mtUn();
    mtUn=DB.on(room+'/mt/'+meta.rd,mt=>{if(!mt)return;
      const mine=Object.keys(mt).sort().filter(k=>mt[k].a===pid||mt[k].b===pid).pop();
      if(mine&&(!cur||cur.mid!==mine||cur.rd!==meta.rd))startBattle(meta.rd,mine,mt[mine]);});
  }
  // ---- 戰鬥 ----
  let sc=null,st=null;
  async function startBattle(rd,mid,m){
    bun.forEach(f=>f());bun=[];stopBot();
    const oppId=m.a===pid?m.b:m.a,bot=oppId==='bot';
    const opp=bot?{nm:'電腦武將',hero:(mid.charCodeAt(mid.length-1)+1)%4}:(await DB.get(room+'/pl/'+oppId))||{nm:'對手',hero:1};
    cur={rd,mid,oppId,bot,amA:m.a===pid};
    const base=room+'/bt/'+rd+'/'+mid;
    const hits=meta.hits||4,dmg=100/hits;
    st={base,hits,dmg,pen:meta.pen!==false,deck:shuf(pool()),q:null,lock:false,busy:false,
        mine:{atk:0,en:0,ok:0,ng:0},opp:{atk:0,en:0},seenOpp:null,done:false,opp_:opp};
    const exist=await DB.get(base+'/'+pid);if(exist)Object.assign(st.mine,exist);else await DB.set(base+'/'+pid,st.mine);
    show('battle');$('bOver').hidden=true;
    if(!sc){sc=Scene3D($('arena'));sc.onFrame=placeTags}
    sc.setHeroes(hero,opp.hero);
    drawPortrait($('mePor'),HEROES[hero]);drawPortrait($('foePor'),HEROES[opp.hero]);
    drawPortrait($('tag0').querySelector('canvas'),HEROES[hero]);drawPortrait($('tag1').querySelector('canvas'),HEROES[opp.hero]);
    $('meName').textContent=me.nm;$('foeName').textContent=opp.nm;$('tag0').querySelector('b').textContent=me.nm;$('tag1').querySelector('b').textContent=opp.nm;
    $('bRound').textContent=`第 ${rd} 輪・擊倒需 ${hits} 次攻擊`;
    say('對手：'+opp.nm,1400);
    bun.push(DB.on(base,v=>{v=v||{};const o=v[oppId]||{atk:0,en:0};
      if(st.seenOpp===null)st.seenOpp=o.atk||0;
      const newHits=(o.atk||0)-st.seenOpp;st.opp=o;
      if(newHits>0&&!st.done){st.seenOpp=o.atk;oppAttack()}
      draw()}));
    bun.push(DB.on(room+'/res/'+rd+'/'+mid,w=>{if(w)finish(w)}));
    if(!bot)bun.push(DB.on(room+'/pl/'+oppId+'/on',on=>{$('foeOff').textContent=on===false?'對手離線':''}));else $('foeOff').textContent='';
    if(bot&&cur.amA)startBot();
    deal();draw();
  }
  const pool=()=>Q.filter(q=>!meta||meta.pool==='all'||!meta.pool||q.g===meta.pool);
  const myHp=()=>Math.max(0,100-(st.opp.atk||0)*st.dmg),foeHp=()=>Math.max(0,100-st.mine.atk*st.dmg);
  function draw(){if(!st)return;const a=myHp(),b=foeHp();
    $('meHp').style.width=a+'%';$('meHpN').textContent=Math.round(a)+'/100';$('foeHp').style.width=b+'%';$('foeHpN').textContent=Math.round(b)+'/100';
    $('tag0').querySelector('i').style.width=a+'%';$('tag1').querySelector('i').style.width=b+'%';
    [...$('meQi').children].forEach((e,k)=>e.classList.toggle('on',k<st.mine.en));[...$('foeQi').children].forEach((e,k)=>e.classList.toggle('on',k<(st.opp.en||0)))}
  function placeTags(){[0,1].forEach(i=>{const p=sc.anchor(i),t=$('tag'+i);if(p){t.style.left=p.x+'px';t.style.top=p.y+'px'}})}
  function say(t,ms){const b=$('banner');b.textContent=t;b.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>b.classList.remove('on'),ms)}
  function pop(i,txt){const p=sc.anchor(i);if(!p)return;const d=document.createElement('div');d.className='pop';d.textContent=txt;d.style.left=p.x+'px';d.style.top=(p.y+20)+'px';$('arena').append(d);setTimeout(()=>d.remove(),1000)}
  function deal(){if(!st.deck.length)st.deck=shuf(pool());const q=st.deck.pop(),opts=shuf([0,1,2,3]);st.q={q,opts};st.lock=false;
    $('qKind').textContent=q.t;$('qStem').innerHTML=esc(q.s).replace(/「([^」]*)」/g,'「<em>$1</em>」');
    $('qOpts').innerHTML=opts.map((k,n)=>`<button class="opt" data-n="${n}"><span class="n">${'ABCD'[n]}</span><span>${esc(k?q.o[k-1]:q.a)}</span></button>`).join('');
    $('qMsg').textContent='';$('qMsg').className='msg';$('qbox').classList.remove('lock')}
  $('qOpts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(b)answer(+b.dataset.n)});
  function answer(n){if(!st||st.lock||st.busy||st.done)return;st.lock=true;$('qbox').classList.add('lock');
    const {q,opts}=st.q,k=opts[n],ok=k===0,btn=$('qOpts').children;
    DB.inc(room+'/qs/'+q.i+'/'+(ok?'ok':'x'+k));DB.inc(room+'/pl/'+pid+'/'+(ok?'ok':'ng'));
    if(ok){st.mine.ok++;st.mine.en++;btn[n].classList.add('ok');$('qMsg').textContent='答對！';$('qMsg').className='msg ok';sOk();
      if(st.mine.en>=3){st.mine.en=0;st.mine.atk++;save();draw();myAttack()}else{save();draw();setTimeout(deal,550)}}
    else{st.mine.ng++;if(st.pen&&st.mine.en>0)st.mine.en--;save();draw();btn[n].classList.add('ng');btn[opts.indexOf(0)].classList.add('ok');
      $('qMsg').textContent='答錯，2 秒後換題';$('qMsg').className='msg ng';sNg();setTimeout(()=>{if(!st.done)deal()},2000)}
  }
  const save=()=>DB.set(st.base+'/'+pid,st.mine);
  function myAttack(){st.busy=true;say(me.nm+' 出招！',900);
    if(foeHp()<=0)DB.tx(room+'/res/'+cur.rd+'/'+cur.mid,w=>w?undefined:pid).then(r=>{if(r.ok&&r.val===pid)DB.inc(room+'/pl/'+pid+'/w')});
    sc.attack(0,()=>{sc.hit(1);sHit();pop(1,'−'+Math.round(st.dmg));draw()});
    setTimeout(()=>{st.busy=false;if(!st.done)deal()},900)}
  function oppAttack(){if(st.busy){setTimeout(oppAttack,400);return}st.busy=true;say(st.opp_.nm+' 出招！',900);
    if(myHp()<=0&&cur.bot)DB.tx(room+'/res/'+cur.rd+'/'+cur.mid,w=>w?undefined:'bot');
    sc.attack(1,()=>{sc.hit(0);sHit();pop(0,'−'+Math.round(st.dmg));draw()});
    setTimeout(()=>{st.busy=false},900)}
  function finish(w){if(st.done)return;st.done=true;stopBot();const win=w===pid;
    setTimeout(()=>{sc.ko(win?1:0);sc.win(win?0:1);
      if(win)[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.25,'square',.07),i*160));else tone(220,.6,'triangle',.12,110);
      setTimeout(()=>{$('oBig').textContent=win?'勝利！':'敗北';const n=st.mine.ok+st.mine.ng;
        $('oTxt').textContent=`本場答對 ${st.mine.ok} 題、答錯 ${st.mine.ng} 題，正確率 ${n?Math.round(st.mine.ok/n*100):0}%。`;$('bOver').hidden=false},1400)},700)}
  // 電腦武將（只在人數單數時出現，由 A 方的裝置代為運算）
  let botT=null;
  function startBot(){const b={atk:0,en:0,...(st.opp||{})};let next=Date.now()+4000;
    botT=setInterval(()=>{if(st.done)return stopBot();if(Date.now()<next)return;next=Date.now()+3500+Math.random()*3500;
      if(Math.random()<.7){b.en++;if(b.en>=3){b.en=0;b.atk++}}else if(b.en>0)b.en--;
      DB.set(st.base+'/bot',b)},500)}
  function stopBot(){clearInterval(botT);botT=null}
}

// ================= 教師 =================
function teacher(){
  let room=null,code=null,meta=null,pl={},mt={},bt={},res={},qs={},un=[],rdUn=[],idleSince=null,mcL=0,lastW=0;
  $('tTitle').textContent=TITLE+'（共 '+Q.length+' 題）';
  const prev=ls.get('pk-teacher',null);if(prev&&prev.day===today())$('tResume').hidden=false;
  $('tResume').onclick=()=>open(prev.code);
  show('tsetup');
  $('fRoom').onsubmit=async e=>{e.preventDefault();const c=String(1000+Math.random()*9000|0);
    await DB.set('rooms/'+roomKey(c)+'/meta',{st:'lobby',rd:0,mc:0,hits:+$('sHits').value,pool:$('sPool').value,pen:$('sPen').checked,ts:Date.now()});
    ls.set('pk-teacher',{code:c,day:today()});open(c)};
  $('tNew').onclick=()=>{un.forEach(f=>f());rdUn.forEach(f=>f());show('tsetup')};
  function open(c){code=c;room='rooms/'+roomKey(c);show('teacher');
    $('tCode').textContent=c;$('tCode2').textContent=c;
    const url=location.href.split(/[?#]/)[0];$('tUrl').textContent=url;
    try{const qr=qrcode(0,'M');qr.addData(url);qr.make();$('tQr').innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){$('tQr').textContent=''}
    un.push(DB.on(room+'/meta',m=>{if(!m)return;const ch=!meta||meta.rd!==m.rd;meta=m;if(ch)watchRd();$('tPair').textContent=m.rd?'全班重新配對（第 '+(m.rd+1)+' 輪）':'開始配對（第 1 輪）'}));
    un.push(DB.on(room+'/pl',v=>{pl=v||{};render()}));
    un.push(DB.on(room+'/qs',v=>{qs=v||{};renderMiss()}));
  }
  function watchRd(){rdUn.forEach(f=>f());rdUn=[];mt={};bt={};res={};if(!meta.rd)return render();
    rdUn.push(DB.on(room+'/mt/'+meta.rd,v=>{mt=v||{};render()}));
    rdUn.push(DB.on(room+'/bt/'+meta.rd,v=>{bt=v||{};render()}));
    rdUn.push(DB.on(room+'/res/'+meta.rd,v=>{res=v||{};render()}))}
  const nm=id=>id==='bot'?'電腦武將':(pl[id]?`${pl[id].seat}號 ${pl[id].nm}`:'?');
  function busyIds(){const s=new Set();Object.entries(mt).forEach(([k,m])=>{if(!res[k]){s.add(m.a);s.add(m.b)}});return s}
  function pairs(ids){ids=shuf(ids);const prev={};Object.keys(mt).sort().forEach(k=>{const m=mt[k];prev[m.a]=m.b;prev[m.b]=m.a});
    const out=[];while(ids.length>1){const a=ids.pop();let j=ids.findIndex(x=>prev[a]!==x);if(j<0)j=0;out.push({a,b:ids.splice(j,1)[0]})}
    if(ids.length)out.push({a:ids.pop(),b:'bot'});return out}
  async function writeMatches(rd,list,reset){lastW=Date.now();let mc=reset?0:Math.max(meta.mc||0,mcL);const o={};list.forEach(m=>{mc++;o['m'+String(mc).padStart(4,'0')]=m});mcL=mc;
    if(reset){await DB.set(room+'/mt/'+rd,o);await DB.update(room+'/meta',{rd,mc,st:'play'})}
    else{await DB.update(room+'/mt/'+rd,o);await DB.update(room+'/meta',{mc})}}
  $('tPair').onclick=async()=>{const ids=Object.keys(pl).filter(k=>pl[k].on);if(!ids.length)return alertBox('還沒有同學在線上。');
    await writeMatches((meta.rd||0)+1,pairs(ids),true)};
  function alertBox(t){$('tMatches').innerHTML=`<p class="small">${esc(t)}</p>`}
  // 自動配對：空閒同學 2 人以上就配對；只剩 1 人等超過 15 秒則與電腦對戰
  setInterval(()=>{if(!meta||!meta.rd||!$('tAuto').checked||Date.now()-lastW<4000)return;const busy=busyIds();
    const idle=Object.keys(pl).filter(k=>pl[k].on&&!busy.has(k));
    if(idle.length>=2){const last={};Object.keys(mt).sort().forEach(k=>{last[mt[k].a]=mt[k].b;last[mt[k].b]=mt[k].a});
      if(idle.length===2&&last[idle[0]]===idle[1]){idleSince=idleSince||Date.now();if(Date.now()-idleSince<10000)return}
      idleSince=null;writeMatches(meta.rd,pairs(idle.length%2?idle.slice(0,-1):idle))}
    else if(idle.length===1){idleSince=idleSince||Date.now();if(Date.now()-idleSince>15000){idleSince=null;writeMatches(meta.rd,[{a:idle[0],b:'bot'}])}}
    else idleSince=null},3000);
  function render(){if(!meta)return;const hits=meta.hits||4,dmg=100/hits;
    const ids=Object.keys(mt).sort().reverse();const live=ids.filter(k=>!res[k]),done=ids.filter(k=>res[k]);
    $('tMhd').textContent=meta.rd?`第 ${meta.rd} 輪・對戰中 ${live.length} 組・已完成 ${done.length} 場`:'對戰中';
    if(meta.rd)$('tMatches').innerHTML=[...live,...done.slice(0,12)].map(k=>{const m=mt[k],b=bt[k]||{},w=res[k];
      const side=(id,o)=>{const hp=Math.max(0,100-((b[o]||{}).atk||0)*dmg);return `<div class="side"><span>${w===id?'<span class="w">勝 </span>':''}${esc(nm(id))}</span><div class="gauge"><i style="width:${hp}%"></i></div></div>`};
      return `<div class="mt ${w?'done':''}">${side(m.a,m.b)}${side(m.b,m.a)}</div>`}).join('')||'<p class="small">目前沒有對戰。</p>';
    const rows=Object.entries(pl).map(([k,p])=>({k,...p,n:(p.ok||0)+(p.ng||0)})).sort((x,y)=>(y.w||0)-(x.w||0)||(y.ok||0)-(x.ok||0)||x.seat-y.seat);
    $('tCount').textContent=`（在線 ${rows.filter(r=>r.on).length}／共 ${rows.length} 人）`;
    $('tRank').innerHTML=rows.map((r,i)=>`<tr><td>${i+1}</td><td><span class="dot ${r.on?'':'no'}"></span>${esc(r.seat)}號 ${esc(r.nm)}</td><td class="r">${r.w||0}</td><td class="r">${r.ok||0}</td><td class="r">${r.ng||0}</td><td class="r">${r.n?Math.round((r.ok||0)/r.n*100)+'%':'—'}</td></tr>`).join('')||'<tr><td colspan="6" class="small">等待同學加入……</td></tr>'}
  function renderMiss(){const L=Object.entries(qs).map(([i,v])=>{const q=Q[i];if(!q)return null;const x=[1,2,3].map(k=>v['x'+k]||0),ng=x.reduce((a,b)=>a+b,0),n=ng+(v.ok||0);
      const top=x.indexOf(Math.max(...x));return {q,ng,n,top:q.o[top],tc:x[top]}}).filter(r=>r&&r.ng>0).sort((a,b)=>b.ng/b.n-a.ng/a.n||b.ng-a.ng).slice(0,8);
    $('tMiss').innerHTML=L.map(r=>`<li><b>${esc(r.q.s)}</b>　正解：${esc(r.q.a)}<br><span class="small">答錯 ${r.ng}/${r.n} 次（${Math.round(r.ng/r.n*100)}%），最多人誤選「${esc(r.top)}」${r.tc} 次</span></li>`).join('')||'<li class="small">還沒有人答錯。</li>'}
}
}
