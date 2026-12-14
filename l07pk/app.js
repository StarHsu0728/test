{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ZY=/[ㄅ-ㄩ]/;
// 預設題庫（data.js 的第七課）
const DEF_BANK=[...P1.map(r=>({t:'mc',k:ZY.test(r[1])?'國字注音・選出正確讀音':'國字注音・選出正確國字',s:r[0],a:r[1],o:r.slice(2)})),
  ...P2.map(r=>({t:'mc',k:'注釋・選出「」中字詞在本課的正確解釋',s:r[0],a:r[1],o:r.slice(2)}))];
const today=()=>{const d=new Date();return ''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
const roomKey=code=>'l07pk-'+today()+'-'+code;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
const LV=['A','B','C'];
const BUFF_HP=1.2,BUFF_ATK=1.3;
// 答案比對：去空白、全形轉半形、去一聲符號
const norm=s=>String(s??'').normalize('NFKC').replace(/[\sˉ　]/g,'').toLowerCase();
const answersOf=q=>String(q.a).split(/[／\/|｜]/).map(norm).filter(Boolean);
$('mode').textContent=DB.demo?'示範模式：只能在這台電腦的多個分頁間對戰（尚未設定 Firebase）':'';
document.title=TITLE;$('gTitle').textContent=TITLE;

let ac=null;const tone=(f,d,type='sine',v=.12,f2)=>{if(!ac||!sfxOn)return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}};
const sOk=()=>{tone(660,.1,'square',.06);setTimeout(()=>tone(990,.14,'square',.06),80)},sNg=()=>tone(160,.25,'square',.06,110),sHit=()=>snd('hit',.8,()=>{tone(300,.3,'sawtooth',.12,60);tone(80,.35,'triangle',.2,40)});
let sfxOn=ls.get('pk-sfx',true);const sWhoosh=()=>snd('attack',.8,()=>tone(900,.18,'sawtooth',.05,200)),sEnd=()=>[784,659,523,392].forEach((f,i)=>setTimeout(()=>tone(f,.3,'square',.07),i*180));
const SFX={},sfxLoad=()=>{['attack','hit','death','magic','shake'].forEach(n=>{if(SFX[n]!==undefined)return;SFX[n]=null;
  fetch('sfx/'+n+'.mp3?v=1').then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).then(buf=>SFX[n]=buf).catch(()=>{delete SFX[n]})})};
const snd=(n,v=.8,fb)=>{if(!ac||!sfxOn)return;const buf=SFX[n];if(!buf){fb&&fb();return}try{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;g.gain.value=v;s.connect(g).connect(ac.destination);s.start()}catch(e){}};
const unlock=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();sfxLoad()}catch(e){}};
document.addEventListener('pointerdown',unlock,{once:true});

if(new URLSearchParams(location.search).has('t')) teacher(); else student();

// ================= 學生 =================
function student(){
  let hero=ls.get('pk-hero',0),room=null,pid=null,me=null,meta=null,bank=DEF_BANK,un=[],bun=[],cur=null;
  const box=$('jHeroes');
  box.innerHTML=HEROES.map(h=>`<button type="button" class="hero-pick" data-h="${h.id}"><img alt="">${h.title}</button>`).join('');
  box.querySelectorAll('.hero-pick').forEach(b=>{drawPortrait(b.querySelector('img'),HEROES[+b.dataset.h]);b.onclick=()=>{hero=+b.dataset.h;mark()}});
  const mark=()=>box.querySelectorAll('.hero-pick').forEach(b=>b.classList.toggle('sel',+b.dataset.h===hero));mark();
  const last=ls.get('pk-me',{});$('jSeat').value=last.seat||'';$('jName').value=last.nm||'';$('jCode').value=last.code||'';
  show('join');
  $('fJoin').onsubmit=async e=>{e.preventDefault();unlock();
    const code=$('jCode').value.trim(),seat=String(+$('jSeat').value.trim()||'');let nm=$('jName').value.trim();
    if(!/^\d{4}$/.test(code))return $('jErr').textContent='房號是 4 位數字。';
    if(!seat)return $('jErr').textContent='請輸入座號。';
    $('jErr').textContent='連線中……';room='rooms/'+roomKey(code);
    let m=null,ro=null;try{[m,ro]=await Promise.race([Promise.all([DB.get(room+'/meta'),DB.get(room+'/roster')]),new Promise((_,r)=>setTimeout(()=>r('t'),8000))])}catch(e){return $('jErr').textContent='連不上伺服器，請確認網路後再試一次。'}
    if(!m)return $('jErr').textContent='找不到這個房號，請再看一次老師的畫面。';
    const r=ro&&ro[seat];if(r)nm=r.nm;
    if(ro&&!r)return $('jErr').textContent='名單裡沒有這個座號，請確認或請老師幫忙。';
    if(!nm)return $('jErr').textContent='請輸入姓名。';
    const pk='pk-pid-'+code+today()+'-'+seat;pid=ls.get(pk,null)||('p'+seat.padStart(2,'0')+Math.random().toString(36).slice(2,7));ls.set(pk,pid);
    me={nm,seat:+seat,hero,on:true,k:r?(r.k||''):'',g:r?r.g:'',lv:r?r.lv:''};ls.set('pk-me',{seat,nm:r?'':nm,code});ls.set('pk-hero',hero);
    await DB.update(room+'/pl/'+pid,me);DB.onDis(room+'/pl/'+pid+'/on',false);
    $('jErr').textContent='';enterRoom();
  };
  $('wLeave').onclick=()=>{un.forEach(f=>f());un=[];if(room&&pid)DB.set(room+'/pl/'+pid+'/on',false);show('join')};
  function enterRoom(){
    show('wait');drawPortrait($('wPor'),HEROES[hero]);$('wName').textContent=me.nm;
    $('wGrp').textContent=[me.k?kName(me.k):'',me.g?`第 ${me.g} 組`:'',me.lv?me.lv+' 級':''].filter(Boolean).join('・');
    un.push(DB.on(room+'/bank',b=>{bank=Array.isArray(b)&&b.length?b:DEF_BANK;if(st)st.deck=[]}));
    un.push(DB.on(room+'/meta',m=>{if(!m)return;const ch=!meta||meta.rd!==m.rd,wasOver=meta&&meta.st==='over';meta=m;
      if(m.st==='over'&&!wasOver)timeUp();else if(m.st!=='over'&&wasOver)resume();if(ch&&m.st!=='over')watchRound()}));
    $('sfx').hidden=false;$('sfx').textContent='音效：'+(sfxOn?'開':'關');$('sfx').onclick=()=>{sfxOn=!sfxOn;ls.set('pk-sfx',sfxOn);$('sfx').textContent='音效：'+(sfxOn?'開':'關')};
    un.push(DB.on(room+'/pl',pl=>{const n=Object.values(pl||{}).filter(p=>p.on).length;$('wStat').textContent=`房間裡目前有 ${n} 位同學在線。`}));
  }
  async function timeUp(){mtUn&&mtUn();mtUn=null;stopBot();if(st)st.done=true;sEnd();
    const r=(await DB.get(room+'/pl/'+pid))||{};const n=(r.ok||0)+(r.ng||0);
    $('oBig').textContent='時間到！';$('oTxt').textContent=`你今天共 ${r.w||0} 勝 ${r.l||0} 敗，答對 ${r.ok||0} 題，正確率 ${n?Math.round((r.ok||0)/n*100):0}%。`;
    $('oNext').textContent='請看老師畫面上的各組成績。';
    const lg=Object.values((await DB.get(room+'/log/'+pid))||{}),W={};lg.filter(x=>!x.ok).forEach(x=>{const s=x.s||(bank[x.i]||{}).s;if(!s)return;W[s]=W[s]||{q:{s,a:x.c||(bank[x.i]||{}).a||''},n:0,my:x.a};W[s].n++});
    const wl=Object.values(W);$('oWrong').innerHTML=wl.length?'<b>你的錯題（共 '+wl.length+' 題）</b><ol>'+wl.map(w=>`<li>${esc(w.q.s)}　你答：${esc(w.my)}　正解：<span class="okc">${esc(w.q.a)}</span></li>`).join('')+'</ol>':'<b>今天沒有答錯的題目，太厲害了！</b>';$('oWrong').hidden=false;
    if(document.getElementById('battle').classList.contains('on'))$('bOver').hidden=false;else{$('wMsg').textContent='時間到！'+$('oTxt').textContent}}
  function resume(){$('oWrong').hidden=true;$('oNext').textContent='等老師幫你配對下一位對手……';$('bOver').hidden=true;$('wMsg').textContent='已加入房間，等待老師配對對手……';cur=null;watchRound()}
  let mtUn=null;
  function watchRound(){mtUn&&mtUn();
    mtUn=DB.on(room+'/mt/'+meta.rd,mt=>{if(!mt)return;
      const mine=Object.keys(mt).sort().filter(k=>mt[k].a===pid||mt[k].b===pid).pop();
      if(mine&&(!cur||cur.mid!==mine||cur.rd!==meta.rd))startBattle(meta.rd,mine,mt[mine]);});
  }
  // ---- 戰鬥 ----
  let sc=null,st=null;
  async function startBattle(rd,mid,m){if(meta&&meta.st==='over')return;
    bun.forEach(f=>f());bun=[];stopBot();
    const oppId=m.a===pid?m.b:m.a,bot=oppId==='bot';
    const opp=bot?{nm:'電腦武將',hero:(mid.charCodeAt(mid.length-1)+1)%4}:(await DB.get(room+'/pl/'+oppId))||{nm:'對手',hero:1};
    const myRec=(await DB.get(room+'/pl/'+pid))||{};
    cur={rd,mid,oppId,bot,amA:m.a===pid};
    const base=room+'/bt/'+rd+'/'+mid,hits=meta.hits||4;
    st={base,dmg:100/hits,pen:meta.pen!==false,deck:[],q:null,lock:false,busy:false,
        mine:{atk:0,en:0,ok:0,ng:0,buff:!!myRec.buff},opp:{atk:0,en:0},seenOpp:null,done:false,opp_:opp};
    const exist=await DB.get(base+'/'+pid);if(exist)Object.assign(st.mine,exist);else await DB.set(base+'/'+pid,st.mine);
    show('battle');$('bOver').hidden=true;
    if(!sc){sc=Scene3D($('arena'));sc.onFrame=placeTags}
    sc.setHeroes(hero,opp.hero);sc.setBuff(0,st.mine.buff);sc.setBuff(1,false);
    drawPortrait($('mePor'),HEROES[hero]);drawPortrait($('foePor'),HEROES[opp.hero]);
    drawPortrait($('tag0').querySelector('img'),HEROES[hero]);drawPortrait($('tag1').querySelector('img'),HEROES[opp.hero]);
    $('meName').textContent=me.nm;$('foeName').textContent=opp.nm;$('tag0').querySelector('b').textContent=me.nm;$('tag1').querySelector('b').textContent=opp.nm;
    $('meBuff').hidden=!st.mine.buff;
    $('bRound').textContent=`第 ${rd} 輪・擊倒需 ${hits} 次攻擊`;
    say((st.mine.buff?'逆境加成！':'')+'對手：'+opp.nm,1600);
    snd('shake',.7);if(st.mine.buff)setTimeout(()=>snd('magic',.8),1300);
    bun.push(DB.on(base,v=>{v=v||{};const o=v[oppId]||{atk:0,en:0};
      if(st.seenOpp===null)st.seenOpp=o.atk||0;
      const newHits=(o.atk||0)-st.seenOpp;st.opp=o;
      $('foeBuff').hidden=!o.buff;sc.setBuff(1,o.buff);
      if(newHits>0&&!st.done){st.seenOpp=o.atk;oppAttack()}
      draw()}));
    bun.push(DB.on(room+'/res/'+rd+'/'+mid,w=>{if(w)finish(w)}));
    if(!bot)bun.push(DB.on(room+'/pl/'+oppId+'/on',on=>{$('foeOff').textContent=on===false?'對手離線':''}));else $('foeOff').textContent='';
    if(bot&&cur.amA)startBot();
    deal();draw();
  }
  const maxHp=s=>s&&s.buff?100*BUFF_HP:100, dmgOf=s=>(st.dmg)*(s&&s.buff?BUFF_ATK:1);
  const myHp=()=>Math.max(0,maxHp(st.mine)-(st.opp.atk||0)*dmgOf(st.opp)),foeHp=()=>Math.max(0,maxHp(st.opp)-st.mine.atk*dmgOf(st.mine));
  function draw(){if(!st)return;const a=myHp(),b=foeHp(),am=maxHp(st.mine),bm=maxHp(st.opp);
    $('meHp').style.width=a/am*100+'%';$('meHpN').textContent=Math.round(a)+'/'+am;$('foeHp').style.width=b/bm*100+'%';$('foeHpN').textContent=Math.round(b)+'/'+bm;
    $('tag0').querySelector('i').style.width=a/am*100+'%';$('tag1').querySelector('i').style.width=b/bm*100+'%';
    [...$('meQi').children].forEach((e,k)=>e.classList.toggle('on',k<st.mine.en));[...$('foeQi').children].forEach((e,k)=>e.classList.toggle('on',k<(st.opp.en||0)))}
  function placeTags(){if(!sc)return;[0,1].forEach(i=>{const p=sc.anchor(i),t=$('tag'+i);if(p){t.style.left=p.x+'px';t.style.top=p.y+'px'}})}
  function say(t,ms){const b=$('banner');b.textContent=t;b.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>b.classList.remove('on'),ms)}
  function pop(i,txt){const p=sc.anchor(i);if(!p)return;const d=document.createElement('div');d.className='pop';d.textContent=txt;d.style.left=p.x+'px';d.style.top=(p.y+30)+'px';$('arena').append(d);setTimeout(()=>d.remove(),1000)}
  function deal(){if(!st.deck.length)st.deck=shuf(bank.map((q,i)=>i));const qi=st.deck.pop(),q=bank[qi]||bank[0];st.lock=false;
    $('qKind').textContent=q.k||(q.t==='fill'?'填充題':'選擇題');$('qStem').innerHTML=esc(q.s).replace(/「([^」]*)」/g,'「<em>$1</em>」');
    $('qMsg').textContent='';$('qMsg').className='msg';$('qAns').textContent='';$('qbox').classList.remove('lock');
    if(q.t==='fill'){st.q={q,qi};$('qOpts').hidden=true;$('qOpts').innerHTML='';$('qFill').hidden=false;$('qIn').value='';$('qIn').disabled=false;setTimeout(()=>$('qIn').focus(),50)}
    else{const opts=shuf([0,1,2,3].slice(0,1+(q.o||[]).length));st.q={q,qi,opts};$('qFill').hidden=true;$('qOpts').hidden=false;
      $('qOpts').innerHTML=opts.map((k,n)=>`<button class="opt" data-n="${n}"><span class="n">${'ABCD'[n]}</span><span>${esc(k?q.o[k-1]:q.a)}</span></button>`).join('')}}
  $('qOpts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(b)answer(+b.dataset.n)});
  $('qFill').onsubmit=e=>{e.preventDefault();if(!$('qIn').value.trim())return;answer(null,$('qIn').value)};
  function answer(n,text){if(!st||st.lock||st.busy||st.done||(meta&&meta.st==='over'))return;st.lock=true;$('qbox').classList.add('lock');
    const {q,qi,opts}=st.q;let ok;
    if(q.t==='fill'){ok=answersOf(q).includes(norm(text));$('qIn').disabled=true;
      if(!ok){const key=norm(text).slice(0,20).replace(/[.#$\[\]\/]/g,'_')||'_';DB.inc(room+'/qs/'+qi+'/f/'+key)}}
    else{const k=opts[n];ok=k===0;if(!ok)DB.inc(room+'/qs/'+qi+'/x'+k);
      const btn=$('qOpts').children;btn[n].classList.add(ok?'ok':'ng');if(!ok)btn[opts.indexOf(0)].classList.add('ok')}
    if(ok)DB.inc(room+'/qs/'+qi+'/ok');else DB.inc(room+'/qs/'+qi+'/ng');
    {const my=q.t==='fill'?String(text).trim().slice(0,30):(opts[n]===0?q.a:q.o[opts[n]-1]);
     DB.set(room+'/log/'+pid+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),{i:qi,s:q.s,c:q.a,ok:ok?1:0,a:my||'',t:Date.now()})}
    DB.inc(room+'/pl/'+pid+'/'+(ok?'ok':'ng'));
    if(ok){st.mine.ok++;st.mine.en++;$('qMsg').textContent='答對！';$('qMsg').className='msg ok';sOk();
      if(st.mine.en>=3){st.mine.en=0;st.mine.atk++;save();draw();myAttack()}else{save();draw();setTimeout(deal,550)}}
    else{st.mine.ng++;if(st.pen&&st.mine.en>0)st.mine.en--;save();draw();
      if(q.t==='fill')$('qAns').textContent='正確答案：'+String(q.a).split(/[／\/|｜]/)[0];
      $('qMsg').textContent='答錯，2 秒後換題';$('qMsg').className='msg ng';sNg();setTimeout(()=>{if(!st.done)deal()},q.t==='fill'?2600:2000)}
  }
  const save=()=>DB.set(st.base+'/'+pid,st.mine);
  function myAttack(){st.busy=true;say(me.nm+' 出招！',900);sWhoosh();
    if(foeHp()<=0)DB.tx(room+'/res/'+cur.rd+'/'+cur.mid,w=>w?undefined:pid);
    sc.attack(0,()=>{sc.hit(1);sHit();pop(1,'−'+Math.round(dmgOf(st.mine)));draw()});
    setTimeout(()=>{st.busy=false;if(!st.done)deal()},950)}
  function oppAttack(){if(st.busy){setTimeout(oppAttack,400);return}if(st.done)return;st.busy=true;say(st.opp_.nm+' 出招！',900);sWhoosh();
    if(myHp()<=0&&cur.bot)DB.tx(room+'/res/'+cur.rd+'/'+cur.mid,w=>w?undefined:'bot');
    sc.attack(1,()=>{sc.hit(0);sHit();pop(0,'−'+Math.round(dmgOf(st.opp)));draw()});
    setTimeout(()=>{st.busy=false},950)}
  // 勝負結算：更新自己的勝敗、連敗與逆境加成
  function settle(win){const mid=cur.rd+'/'+cur.mid;
    return DB.tx(room+'/pl/'+pid,r=>{r=r||{};if(r.lastM===mid)return r;r.lastM=mid;
      if(win){r.w=(r.w||0)+1;r.ls=0;if(r.buff){r.bw=(r.bw||0)+1;if(r.bw>=2){r.buff=false;r.bw=0}}}
      else{r.l=(r.l||0)+1;r.ls=(r.ls||0)+1;if(r.ls>=3&&!r.buff){r.buff=true;r.bw=0;r.ls=0}}
      return r}).then(x=>x.val||{})}
  function finish(w){if(st.done||(meta&&meta.st==='over'))return;st.done=true;stopBot();const win=w===pid;
    const p=settle(win);
    setTimeout(()=>{sc.ko(win?1:0);sc.win(win?0:1);
      snd('death',.9);setTimeout(()=>{if(win)[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.25,'square',.07),i*160));else tone(220,.6,'triangle',.12,110)},700);
      setTimeout(async()=>{const r=await p;$('oBig').textContent=win?'勝利！':'敗北';const n=st.mine.ok+st.mine.ng;
        let t=`本場答對 ${st.mine.ok} 題、答錯 ${st.mine.ng} 題，正確率 ${n?Math.round(st.mine.ok/n*100):0}%。累計 ${r.w||0} 勝 ${r.l||0} 敗。`;
        if(r.buff&&!st.mine.buff)t+=' 下一場獲得逆境加成：生命 +20%、攻擊 +30%！';
        else if(st.mine.buff&&!r.buff)t+=' 已連贏 2 場，逆境加成結束。';
        else if(r.buff)t+=` 逆境加成還在（再贏 ${2-(r.bw||0)} 場結束）。`;
        $('oTxt').textContent=t;$('bOver').hidden=false},1400)},700)}
  let botT=null;
  function startBot(){const b={atk:0,en:0,...(st.opp||{})};let next=Date.now()+4000;
    botT=setInterval(()=>{if(st.done)return stopBot();if(Date.now()<next)return;next=Date.now()+3500+Math.random()*3500;
      if(Math.random()<.7){b.en++;if(b.en>=3){b.en=0;b.atk++}}else if(b.en>0)b.en--;
      DB.set(st.base+'/bot',b)},500)}
  function stopBot(){clearInterval(botT);botT=null}
}

const SAME_K_OK=false;
const kName=k=>k?(/^\d+$/.test(k)?`第 ${k} 國`:(/國$/.test(k)?k:k+'國')):'';
// ================= 教師 =================
function teacher(){
  let logs={},recSel=null,room=null,code=null,meta=null,pl={},mt={},bt={},res={},qs={},bank=null,un=[],rdUn=[],idleSince=null,mcL=0,lastW=0;
  const sx=document.createElement('script');sx.src='lib/xlsx.full.min.js';document.head.append(sx);
  let cfg={roster:ls.get('pk-roster',null),bank:ls.get('pk-bank',null),bankName:ls.get('pk-bankname',BANK_NAME)};
  const prev=ls.get('pk-teacher',null);if(prev&&prev.day===today())$('tResume').hidden=false;
  $('tResume').onclick=()=>open(prev.code);
  $('tTitle').textContent=TITLE;
  show('tsetup');summary();$('sTime').value=ls.get('pk-dur','15');
  function summary(){const r=cfg.roster,b=cfg.bank||DEF_BANK;
    const gs=r?[...new Set(Object.values(r).map(x=>x.g))].filter(Boolean).length:0,ks=r?[...new Set(Object.values(r).map(x=>x.k))].filter(Boolean).length:0;
    $('cfgSum').innerHTML=`名單：${r?`${Object.keys(r).length} 人、${ks?ks+' 國、':''}${gs} 組`:'未設定（不分組，學生自填姓名）'}<br>題庫：${esc(cfg.bankName)}，${b.length} 題（選擇 ${b.filter(q=>q.t!=='fill').length}、填充 ${b.filter(q=>q.t==='fill').length}）`}
  $('fRoom').onsubmit=async e=>{e.preventDefault();const c=String(1000+Math.random()*9000|0),k='rooms/'+roomKey(c);
    $('rErr').textContent='建立中…';
    const to=setTimeout(()=>{$('rErr').textContent='連線較慢，仍在嘗試……若超過 30 秒還停在這裡，請重新整理網頁再試。'},10000);
    try{
    await DB.set(k+'/meta',{st:'lobby',rd:0,mc:0,hits:+$('sHits').value,pen:$('sPen').checked,dur:+$('sTime').value,ts:Date.now()});ls.set('pk-dur',$('sTime').value);
    await DB.set(k+'/bank',cfg.bank||DEF_BANK);if(cfg.roster)await DB.set(k+'/roster',cfg.roster);
    clearTimeout(to);$('rErr').textContent='';ls.set('pk-teacher',{code:c,day:today()});open(c)}
    catch(err){clearTimeout(to);$('rErr').textContent='建立房間失敗：'+(err&&err.message||err)}};
  $('tNew').onclick=()=>{un.forEach(f=>f());rdUn.forEach(f=>f());un=[];rdUn=[];room=null;summary();show('tsetup')};
  // ---- 名單與題庫設定 ----
  $('cfgOpen').onclick=$('tCfg').onclick=()=>{$('cfg').hidden=false;$('cErr').textContent='';cfgInfo()};
  function cfgInfo(){const r=cfg.roster;$('rText').value=r?Object.entries(r).sort((a,b)=>a[0]-b[0]).map(([s,x])=>[s,x.nm,x.k||'',x.g,x.lv].join('\t')).join('\n'):'';
    $('rInfo').textContent=r?`目前 ${Object.keys(r).length} 人。`+groupsText(r):'尚未設定名單。';
    const b=cfg.bank||DEF_BANK;$('bInfo').textContent=`目前題庫：${cfg.bankName}，${b.length} 題（選擇 ${b.filter(q=>q.t!=='fill').length}、填充 ${b.filter(q=>q.t==='fill').length}）。`}
  function groupsText(r){const g={};Object.values(r).forEach(x=>{const k=(x.k?kName(x.k):'')+(x.g||'?')+'組';g[k]=g[k]||{A:0,B:0,C:0,n:0};g[k].n++;if(g[k][x.lv]!==undefined)g[k][x.lv]++});
    return Object.entries(g).map(([k,v])=>`${k} ${v.n} 人（A${v.A}／B${v.B}／C${v.C}）`).join('、')}
  const readFile=f=>new Promise((ok,no)=>{if(!window.XLSX)return no('讀取工具還在載入，請幾秒後再試。');const rd=new FileReader();
    rd.onload=()=>{try{const u8=new Uint8Array(rd.result);let wb;
      if(/\.csv$/i.test(f.name)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u8)}catch(e){t=new TextDecoder('big5').decode(u8)}wb=XLSX.read(t.replace(/^\uFEFF/,''),{type:'string'})}
      else wb=XLSX.read(u8,{type:'array'});ok(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false}))}catch(e){no('檔案讀不出來，請確認是 Excel 或 CSV。')}};rd.readAsArrayBuffer(f)});
  const isHead=row=>/座號|姓名|題型|題目|答案/.test(row.join(''));
  function parseRoster(rows){const out={},bad=[];rows=rows.filter(r=>r.some(c=>String(c).trim()));
    let col={s:0,nm:1,g:2,lv:3,k:-1};
    if(rows.length&&isHead(rows[0])){const h=rows[0].map(c=>String(c).trim()),f=re=>h.findIndex(x=>re.test(x));
      col={s:f(/座號/),nm:f(/姓名/),k:f(/國/),g:f(/組/),lv:f(/等級|級/)};if(col.s<0)col.s=0;if(col.nm<0)col.nm=1}
    else if(rows.length&&rows[0].filter(c=>String(c).trim()).length>=5)col={s:0,nm:1,k:2,g:3,lv:4};
    rows.forEach((r,i)=>{if(i===0&&isHead(r))return;const v=j=>j>=0?String(r[j]??'').trim():'';
      const s=v(col.s),nm=v(col.nm),g=v(col.g),lv=v(col.lv),kk=v(col.k);const seat=String(parseInt(s));if(!seat||seat==='NaN'||!nm){bad.push(i+1);return}
      const L=(lv||'').toUpperCase().replace(/[ＡＢＣ]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
      out[seat]={nm:nm.slice(0,8),k:kk.replace(/^第\s*|\s*國$/g,'')||'',g:String(g||'').replace(/^第|組$/g,''),lv:LV.includes(L)?L:''};if(!out[seat].k)delete out[seat].k});
    if(bad.length)throw `第 ${bad.slice(0,5).join('、')} 行少了座號或姓名。`;if(!Object.keys(out).length)throw '名單是空的。';return out}
  function parseBank(rows){const out=[],bad=[];rows.filter(r=>r.some(c=>String(c).trim())).forEach((r,i)=>{if(i===0&&isHead(r))return;
      const [t,s,a,...o]=r.map(c=>String(c).trim());const fill=/填/.test(t);const dis=o.filter(Boolean).slice(0,3);
      if(!s||!a||(!fill&&!dis.length)){bad.push(i+1);return}
      out.push(fill?{t:'fill',k:'填充題・寫出答案',s,a}:{t:'mc',k:'選擇題・選出正確答案',s,a,o:dis})});
    if(bad.length)throw `第 ${bad.slice(0,5).join('、')} 行格式不完整（選擇題至少要一個誘答）。`;if(!out.length)throw '題庫是空的。';return out}
  $('rFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const r=parseRoster(await readFile(f));setRoster(r)}catch(x){$('cErr').textContent=x}e.target.value=''};
  $('rText').onchange=()=>{const t=$('rText').value.trim();if(!t)return;try{setRoster(parseRoster(t.split(/\n/).map(l=>l.split(/\t|,|，/))))}catch(x){$('cErr').textContent=x}};
  $('rClr').onclick=()=>{cfg.roster=null;ls.set('pk-roster',null);if(room)DB.set(room+'/roster',null);cfgInfo();summary()};
  function setRoster(r){cfg.roster=r;ls.set('pk-roster',r);$('cErr').textContent='名單已更新。';if(room)DB.set(room+'/roster',r);
    if(room)Object.entries(pl).forEach(([k,p])=>{const x=r[p.seat];if(x)DB.update(room+'/pl/'+k,{k:x.k||'',g:x.g,lv:x.lv,nm:x.nm})});cfgInfo();summary()}
  $('bFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const b=parseBank(await readFile(f));setBank(b,f.name.replace(/\.\w+$/,''));$('cErr').textContent='題庫已更新。'}catch(x){$('cErr').textContent=x}e.target.value=''};
  $('bDef').onclick=()=>setBank(null,BANK_NAME);
  function setBank(b,name){cfg.bank=b;cfg.bankName=name;ls.set('pk-bank',b);ls.set('pk-bankname',name);$('cErr').textContent='';
    if(room){DB.set(room+'/bank',b||DEF_BANK);DB.set(room+'/qs',null)}cfgInfo();summary()}
  const dl=(rows,name)=>{if(!window.XLSX)return $('cErr').textContent='工具還在載入，請幾秒後再試。';const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'工作表1');XLSX.writeFile(wb,name)};
  $('rTpl').onclick=()=>dl([['座號','姓名','國','組別','等級'],[1,'王小明','魏',1,'A'],[2,'李小華','蜀',3,'A'],[3,'張大同','吳',5,'A'],[4,'陳美玲','魏',2,'B'],[5,'林志強','蜀',4,'B']],'分組名單範本.xlsx');
  $('bTpl').onclick=()=>dl([['題型','題目','正確答案','誘答1','誘答2','誘答3'],['填充','「駢」文的注音','ㄆㄧㄢˊ'],['填充','聰「ㄏㄨㄟˋ」的國字','慧'],
    ...DEF_BANK.map(q=>['選擇',q.s,q.a,...q.o])],'題庫範本_第七課.xlsx');
  $('cOk').onclick=()=>{$('cfg').hidden=true};
  // ---- 房間 ----
  function open(c){code=c;room='rooms/'+roomKey(c);show('teacher');
    $('tCode').textContent=c;$('tCode2').textContent=c;
    const url=location.href.split(/[?#]/)[0];$('tUrl').textContent=url;
    try{const qr=qrcode(0,'M');qr.addData(url);qr.make();$('tQr').innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){$('tQr').textContent=''}
    un.push(DB.on(room+'/meta',m=>{if(!m)return;const ch=!meta||meta.rd!==m.rd;meta=m;if(ch)watchRd();$('tPair').textContent=m.st==='over'?'重新開始比賽':m.rd?'全班重新配對（第 '+(m.rd+1)+' 輪）':'開始配對（第 1 輪・跨組同級）'}));
    un.push(DB.on(room+'/pl',v=>{pl=v||{};render()}));
    un.push(DB.on(room+'/bank',v=>{bank=Array.isArray(v)&&v.length?v:DEF_BANK;renderMiss()}));
    un.push(DB.on(room+'/qs',v=>{qs=v||{};renderMiss()}));
    un.push(DB.on(room+'/log',v=>{logs=v||{};if(!$('rec').hidden)renderRec()}));
    un.push(DB.on(room+'/roster',v=>{if(v){cfg.roster=v;ls.set('pk-roster',v)}}));
  }
  function watchRd(){rdUn.forEach(f=>f());rdUn=[];mt={};bt={};res={};if(!meta.rd)return render();
    rdUn.push(DB.on(room+'/mt/'+meta.rd,v=>{mt=v||{};render()}));
    rdUn.push(DB.on(room+'/bt/'+meta.rd,v=>{bt=v||{};render()}));
    rdUn.push(DB.on(room+'/res/'+meta.rd,v=>{res=v||{};render()}))}
  const nm=id=>id==='bot'?'電腦武將':(pl[id]?`${pl[id].seat}號 ${pl[id].nm}`:'?');
  function busyIds(){const s=new Set();Object.entries(mt).forEach(([k,m])=>{if(!res[k]){s.add(m.a);s.add(m.b)}});return s}
  const camp=id=>{const p=pl[id];if(!p)return '';return SAME_K_OK?(p.k||'')+'/'+(p.g||''):(p.k||p.g||'')};
  const canFight=(a,b)=>{const ga=camp(a),gb=camp(b);return !ga||!gb||ga==='/'||ga!==gb};
  function lastOpp(){const p={};Object.keys(mt).sort().forEach(k=>{p[mt[k].a]=mt[k].b;p[mt[k].b]=mt[k].a});return p}
  // 配對：mode='level' 跨組同級；mode='wins' 跨組、勝場數相近
  function pairs(ids,mode,strict){const prevO=lastOpp(),P=id=>pl[id]||{};
    const lvI=id=>{const i=LV.indexOf(P(id).lv);return i<0?1:i};
    const key=id=>mode==='level'?lvI(id):-(P(id).w||0);
    let pool=shuf(ids).sort((a,b)=>key(a)-key(b));const out=[],left=[];
    while(pool.length){const a=pool.shift();let best=-1,bs=1e9;
      pool.forEach((b,j)=>{if(!canFight(a,b))return;if(strict&&prevO[a]===b)return;
        const sc=(mode==='level'?Math.abs(lvI(a)-lvI(b))*10:Math.abs((P(a).w||0)-(P(b).w||0))*3)+(prevO[a]===b?5:0)+Math.random()*.5;if(sc<bs){bs=sc;best=j}});
      if(best<0)left.push(a);else out.push({a,b:pool.splice(best,1)[0]})}
    return {out,left}}
  async function writeMatches(rd,list,reset){lastW=Date.now();let mc=reset?0:Math.max(meta.mc||0,mcL);const o={};list.forEach(m=>{mc++;o['m'+String(mc).padStart(4,'0')]=m});mcL=mc;
    if(reset){await DB.set(room+'/mt/'+rd,o);await DB.update(room+'/meta',{rd,mc,st:'play'})}
    else{await DB.update(room+'/mt/'+rd,o);await DB.update(room+'/meta',{mc})}}
  $('tPair').onclick=async()=>{const ids=Object.keys(pl).filter(k=>pl[k].on);if(!ids.length)return note('還沒有同學在線上。');
    if(!meta.end||meta.st==='over'){await DB.update(room+'/meta',{end:Date.now()+(meta.dur||15)*60000,st:'play'});bgmPlay()}
    const {out,left}=pairs(ids,(meta.rd||0)===0?'level':'wins',false);
    await writeMatches((meta.rd||0)+1,[...out,...left.map(a=>({a,b:'bot'}))],true)};
  function note(t){$('tMatches').innerHTML=`<p class="small">${esc(t)}</p>`}
  setInterval(()=>{if(!meta||!meta.rd||meta.st==='over'||!$('tAuto').checked||Date.now()-lastW<4000)return;const busy=busyIds();
    const idle=Object.keys(pl).filter(k=>pl[k].on&&!busy.has(k));if(!idle.length){idleSince=null;return}
    idleSince=idleSince||Date.now();const waited=Date.now()-idleSince;
    const {out,left}=pairs(idle,'wins',waited<10000);
    const list=[...out];if(waited>15000)left.forEach(a=>list.push({a,b:'bot'}));
    if(list.length){if(!left.length||waited>15000)idleSince=null;writeMatches(meta.rd,list)}},3000);
  // ---- 倒數計時 ----
  let endConfirm=0;
  setInterval(()=>{if(!meta)return;const c=$('tClock'),box=c.parentElement;
    if(!meta.end){const d=(meta.dur||15)*60;c.textContent=fmt(d);box.classList.remove('warn');return}
    const rem=Math.max(0,Math.ceil((meta.end-Date.now())/1000));c.textContent=fmt(rem);box.classList.toggle('warn',rem<=60&&meta.st!=='over');
    if(rem<=0&&meta.st==='play'){meta.st='over';DB.update(room+'/meta',{st:'over'});timeOver()}},250);
  const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  function addTime(n){if(!meta)return;const base=meta.end&&meta.st!=='over'?Math.max(meta.end,Date.now()):Date.now();
    DB.update(room+'/meta',{end:base+n*60000,st:'play'});$('tOver').hidden=true;bgmPlay()}
  $('tAdd1').onclick=()=>addTime(1);$('tAdd3').onclick=()=>addTime(3);
  $('tEnd').onclick=()=>{if(!meta||!meta.end||meta.st==='over')return;if(Date.now()-endConfirm>3000){endConfirm=Date.now();$('tEnd').textContent='再按一次確定';setTimeout(()=>$('tEnd').textContent='提早結束',3000);return}
    $('tEnd').textContent='提早結束';meta.st='over';DB.update(room+'/meta',{end:Date.now(),st:'over'});timeOver()};
  function timeOver(){$('tOver').hidden=false;render();if(bgm){fade(bgm.volume,0,1500,()=>{bgm.pause();bgm.volume=+$('mVol').value;$('mPlay').textContent='▶ 播放'})}
    try{const a=new (window.AudioContext||window.webkitAudioContext)();[784,659,523,392].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.2;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.3)})}catch(e){}}
  $('tOverClose').onclick=()=>$('tOver').hidden=true;
  // ---- 背景音樂（只在教師畫面，存在這台電腦的瀏覽器裡）----
  let bgm=null;const idb=(mode,fn)=>new Promise(ok=>{try{const r=indexedDB.open('pk-music',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>{const tx=r.result.transaction('m',mode);const q=fn(tx.objectStore('m'));tx.oncomplete=()=>ok(q&&q.result);tx.onerror=()=>ok(null)};r.onerror=()=>ok(null)}catch(e){ok(null)}});
  function setMusic(blob,name){if(bgm){bgm.pause();URL.revokeObjectURL(bgm.src)}bgm=new Audio(URL.createObjectURL(blob));bgm.loop=true;bgm.volume=+$('mVol').value;
    $('mName').textContent=name;$('musicInfo').textContent='背景音樂：'+name+'（按「開始配對」時自動播放）'}
  idb('readonly',s=>s.get('bgm')).then(v=>{if(v&&v.blob)setMusic(v.blob,v.name);else $('musicInfo').textContent='尚未選擇背景音樂（可不用）。'});
  const pick=e=>{const f=e.target.files[0];if(!f)return;setMusic(f,f.name);idb('readwrite',s=>s.put({blob:f,name:f.name},'bgm'));e.target.value=''};
  $('sMusic').onchange=pick;$('mFile').onchange=pick;
  function bgmPlay(){if(!bgm)return;bgm.play().then(()=>$('mPlay').textContent='⏸ 暫停').catch(()=>{})}
  $('mPlay').onclick=()=>{if(!bgm)return $('mFile').click();if(bgm.paused)bgmPlay();else{bgm.pause();$('mPlay').textContent='▶ 播放'}};
  $('mVol').oninput=()=>{if(bgm)bgm.volume=+$('mVol').value};
  function fade(a,b,ms,done){const t0=performance.now();(function f(){const p=Math.min(1,(performance.now()-t0)/ms);if(bgm)bgm.volume=a+(b-a)*p;if(p<1)requestAnimationFrame(f);else done&&done()})()}
  function render(){if(!meta)return;const hits=meta.hits||4,dmg=100/hits;
    const ids=Object.keys(mt).sort().reverse();const live=ids.filter(k=>!res[k]),done=ids.filter(k=>res[k]);
    $('tMhd').textContent=meta.rd?`第 ${meta.rd} 輪・對戰中 ${live.length} 組・已完成 ${done.length} 場`:'對戰中';
    if(meta.rd)$('tMatches').innerHTML=[...live,...done.slice(0,12)].map(k=>{const m=mt[k],b=bt[k]||{},w=res[k];
      const side=(id,o)=>{const me=b[id]||{},op=b[o]||{},mx=me.buff?120:100,hp=Math.max(0,mx-(op.atk||0)*dmg*(op.buff?1.3:1));
        const g=pl[id]&&(pl[id].g||pl[id].k)?`<span class="grp">${esc(pl[id].k?kName(pl[id].k)+' ':'')}${esc(pl[id].g?pl[id].g+'組':'')}${esc(pl[id].lv||'')}</span>`:'';
        return `<div class="side"><span>${w===id?'<span class="w">勝 </span>':''}${esc(nm(id))}${g}${me.buff?'<span class="buffb">加成</span>':''}</span><div class="gauge"><i style="width:${hp/mx*100}%"></i></div></div>`};
      return `<div class="mt ${w?'done':''}">${side(m.a,m.b)}${side(m.b,m.a)}</div>`}).join('')||'<p class="small">目前沒有對戰。</p>';
    const rows=Object.entries(pl).map(([k,p])=>({k,...p,n:(p.ok||0)+(p.ng||0)})).sort((x,y)=>(y.w||0)-(x.w||0)||(y.ok||0)-(x.ok||0)||x.seat-y.seat);
    $('tCount').textContent=`（在線 ${rows.filter(r=>r.on).length}／共 ${rows.length} 人）`;
    $('tRank').innerHTML=rows.map((r,i)=>`<tr><td>${i+1}</td><td><span class="dot ${r.on?'':'no'}"></span>${esc(r.seat)}號 ${esc(r.nm)}${r.buff?'<span class="buffb">加成</span>':''}</td><td>${esc([r.k,r.g].filter(Boolean).join('-'))}</td><td>${esc(r.lv||'')}</td><td class="r">${r.w||0}</td><td class="r">${r.l||0}</td><td class="r">${r.n?Math.round((r.ok||0)/r.n*100)+'%':'—'}</td></tr>`).join('')||'<tr><td colspan="7" class="small">等待同學加入……</td></tr>';
    const useK=(cfg.roster&&Object.values(cfg.roster).some(x=>x.k))||rows.some(r=>r.k),key=r=>useK?r.k:r.g,lab=g=>useK?kName(g):`第 ${g} 組`;
    const G={};const rg=cfg.roster?Object.values(cfg.roster).map(key).filter(Boolean):[];(rg.length?rg:['1','2','3']).forEach(g=>G[g]=G[g]||{w:0,l:0,n:0,on:0});
    rows.forEach(r=>{const g=key(r);if(!g)return;G[g]=G[g]||{w:0,l:0,n:0,on:0};G[g].w+=r.w||0;G[g].l+=r.l||0;G[g].n++;if(r.on)G[g].on++});
    const order=Object.keys(G);if(!useK)order.sort((a,b)=>(parseInt(a)||0)-(parseInt(b)||0)||a.localeCompare(b));
    const top=Math.max(...Object.values(G).map(x=>x.w)),gh=order.map(g=>`<div class="${G[g].w===top&&top>0?'lead':''}"><span>${esc(lab(g))}</span><b>${G[g].w}<i> 勝</i></b><small>${G[g].l} 敗・在線 ${G[g].on} 人</small></div>`).join('');
    $('tG3').innerHTML=gh;$('tFinal').innerHTML=gh}
  // ---- 答題紀錄 ----
  const qText=i=>{const q=bank&&bank[i];return q?q.s:'(第 '+(+i+1)+' 題)'},qAns=i=>{const q=bank&&bank[i];return q?q.a:''};
  function recRows(){return Object.entries(pl).map(([k,p])=>{const L=Object.values(logs[k]||{}).sort((x,y)=>x.t-y.t),ng=L.filter(x=>!x.ok);
      const W={};ng.forEach(x=>{const s=x.s||qText(x.i);W[s]=W[s]||{s,c:x.c||qAns(x.i),n:0,my:[]};W[s].n++;if(!W[s].my.includes(x.a))W[s].my.push(x.a)});
      return {k,p,L,n:L.length,ok:L.length-ng.length,ng:ng.length,W:Object.values(W).sort((x,y)=>y.n-x.n)}}).sort((x,y)=>x.p.seat-y.p.seat)}
  function renderRec(){const R=recRows();
    $('recBody').innerHTML=R.map(r=>`<tr data-k="${r.k}" class="${recSel===r.k?'sel':''}"><td>${esc(r.p.seat)}</td><td>${esc(r.p.nm)}</td><td>${esc([r.p.k,r.p.g].filter(Boolean).join('-'))}</td><td class="r">${r.n}</td><td class="r">${r.ok}</td><td class="r">${r.ng}</td><td class="r">${r.n?Math.round(r.ok/r.n*100)+'%':'—'}</td><td class="r">${r.W.length}</td></tr>`).join('')||'<tr><td colspan="8" class="small">還沒有作答紀錄。</td></tr>';
    const s=R.find(r=>r.k===recSel);
    $('recDet').innerHTML=s?`<h3>${esc(s.p.seat)}號 ${esc(s.p.nm)} 的錯題（${s.W.length} 題）</h3>`+(s.W.length?'<ol>'+s.W.map(w=>`<li>${esc(w.s)}<br><span class="small">答錯 ${w.n} 次・學生答：${esc(w.my.join('、'))}・正解：</span><span class="okc">${esc(w.c)}</span></li>`).join('')+'</ol>':'<p class="small">沒有錯題。</p>'):'<p class="small">點左邊表格中的同學，可以看他的錯題。</p>'}
  $('tRec').onclick=()=>{$('rec').hidden=false;renderRec()};$('recClose').onclick=()=>$('rec').hidden=true;
  $('recBody').onclick=e=>{const tr=e.target.closest('tr[data-k]');if(tr){recSel=tr.dataset.k;renderRec()}};
  $('recXls').onclick=$('tOverXls').onclick=()=>{if(!window.XLSX)return alert('工具還在載入，請幾秒後再試。');const R=recRows(),wb=XLSX.utils.book_new(),T=t=>new Date(t).toLocaleTimeString('zh-TW',{hour12:false});
    const add=(rows,name,w)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,name)};
    add([['座號','姓名','國','組別','等級','勝','敗','作答題數','答對','答錯','正確率','錯題數'],...R.map(r=>[r.p.seat,r.p.nm,r.p.k||'',r.p.g||'',r.p.lv||'',r.p.w||0,r.p.l||0,r.n,r.ok,r.ng,r.n?Math.round(r.ok/r.n*100)/100:'',r.W.length])],'個人統計',[6,10,6,6,6,5,5,9,6,6,8,7]);
    add([['座號','姓名','題目','學生答案','正確答案','答錯次數'],...R.flatMap(r=>r.W.map(w=>[r.p.seat,r.p.nm,w.s,w.my.join('、'),w.c,w.n]))],'錯題明細',[6,10,40,20,20,8]);
    const Q={};R.forEach(r=>r.W.forEach(w=>{Q[w.s]=Q[w.s]||{c:w.c,n:0,who:[]};Q[w.s].n++;Q[w.s].who.push(r.p.seat+'號'+r.p.nm)}));
    add([['題目','正確答案','答錯人數','答錯的同學'],...Object.entries(Q).sort((x,y)=>y[1].n-x[1].n).map(([s,v])=>[s,v.c,v.n,v.who.join('、')])],'錯題統計（依題目）',[40,20,9,60]);
    add([['時間','座號','姓名','題目','學生答案','正確答案','對錯'],...R.flatMap(r=>r.L.map(x=>[T(x.t),r.p.seat,r.p.nm,x.s||qText(x.i),x.a,x.c||qAns(x.i),x.ok?'○':'✕']))],'全部作答紀錄',[9,6,10,40,20,20,5]);
    const d=new Date();XLSX.writeFile(wb,`${TITLE}_答題紀錄_${d.getMonth()+1}月${d.getDate()}日_房號${code}.xlsx`)};
  function renderMiss(){if(!bank)return;const L=Object.entries(qs).map(([i,v])=>{const q=bank[i];if(!q)return null;const ng=v.ng||0,n=ng+(v.ok||0);if(!ng)return null;
      let top='',tc=0;if(q.t==='fill'){Object.entries(v.f||{}).forEach(([k,c])=>{if(c>tc){tc=c;top=k}})}else{[1,2,3].forEach(k=>{if((v['x'+k]||0)>tc){tc=v['x'+k];top=q.o[k-1]}})}
      return {q,ng,n,top,tc}}).filter(Boolean).sort((a,b)=>b.ng/b.n-a.ng/a.n||b.ng-a.ng).slice(0,8);
    $('tMiss').innerHTML=L.map(r=>`<li><b>${esc(r.q.s)}</b>　正解：${esc(r.q.a)}<br><span class="small">答錯 ${r.ng}/${r.n} 次（${Math.round(r.ng/r.n*100)}%）${r.top?`，最多人${r.q.t==='fill'?'寫成':'誤選'}「${esc(r.top)}」${r.tc} 次`:''}</span></li>`).join('')||'<li class="small">還沒有人答錯。</li>'}
}
}
