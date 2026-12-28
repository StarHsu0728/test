// 學生畫面：同一組看到同一座要塞，每位組員各自填答
{
let mode='solo',hero=ls.get('pk-hero',0);if(!(hero>=0&&hero<8))hero=0;
let room,g,mem=[],ctl=[],act=null,roster={},meta=null,pl={},ans={},sc={},rev=null,revAll={},qUn=[],curQ=-1,L={},key='',played='',scene=null,skey='',ready=false;
const box=$('jHeroes');
box.innerHTML=HEROES.map((n,i)=>`<button type="button" class="hero-pick" data-h="${i}"><img src="${faceImg(i)}" alt="">${n}</button>`).join('');
const mark=()=>box.querySelectorAll('button').forEach(b=>{b.classList.toggle('sel',+b.dataset.h===hero);b.setAttribute('aria-pressed',+b.dataset.h===hero)});mark();
box.onclick=e=>{const b=e.target.closest('button');if(b){hero=+b.dataset.h;mark()}};
const last=ls.get('l08-me',{});
function setMode(m){mode=m;$('jMode').querySelectorAll('button').forEach(b=>{b.classList.toggle('sel',b.dataset.m===m);b.setAttribute('aria-pressed',b.dataset.m===m)});$('jWhoL').textContent=m==='solo'?'座號':'第幾組';$('jHeroBox').hidden=m!=='solo'}
$('jMode').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
setMode(last.mode||'solo');$('jCode').value=last.code||'';$('jWho').value=last.who||'';show('join');

$('fJoin').onsubmit=async e=>{e.preventDefault();unlock();const er=t=>{$('jErr').textContent=t};
  const code=$('jCode').value.trim(),who=String(parseInt($('jWho').value));if(!/^\d{4}$/.test(code))return er('房號是 4 位數字。');if(who==='NaN')return er(mode==='solo'?'請輸入座號。':'請輸入第幾組。');
  er('連線中……');room=roomPath(code);let m,r;
  try{[m,r]=await Promise.race([Promise.all([DB.get(room+'/meta'),DB.get(room+'/roster')]),new Promise((_,x)=>setTimeout(()=>x('t'),8000))])}catch(x){return er('連不上伺服器，請確認網路後再試一次。')}
  if(!m||!r)return er('找不到這個房號，請再看一次老師的畫面。');
  roster=r;
  if(mode==='solo'){if(!r['s'+who])return er('名單裡沒有這個座號，請確認或請老師幫忙。');g=r['s'+who].g}else g=who;
  mem=Object.keys(r).filter(s=>String(r[s].g)===String(g)).sort((a,b)=>a.slice(1)-b.slice(1));if(!mem.length)return er('名單裡沒有這一組。');
  ctl=mode==='solo'?['s'+who]:mem.slice();act=ctl[0];ls.set('l08-me',{mode,code,who});ls.set('pk-hero',hero);
  // 斷線重連後自動恢復在線
  DB.conn(on=>{if(!on)return;ctl.forEach((s,i)=>{const o={on:true};if(mode==='solo')o.hero=hero;else if(!(pl[s]&&pl[s].hero>=0))o.hero=(+g*3+i)%8;DB.update(room+'/pl/'+s,o);DB.onDis(room+'/pl/'+s+'/on',false)})});
  er('');show('play');$('sfx').hidden=false;scene=Scene($('arena'));
  DB.on(room+'/pl',v=>{pl=v||{};draw()});
  DB.on(room+'/rev',v=>{revAll=v||{};rev=revAll[curQ<0?'x':'q'+curQ]||null;draw()});
  DB.on(room+'/meta',v=>{if(!v)return;const old=meta;meta=v;if(old&&old.st==='ans'&&v.st==='closed'&&old.q===v.q)flush(true);if(v.q!==curQ||!old||(v.st==='ans'&&old.st!=='ans'))watchQ();draw()});
};
const heroOf=s=>(pl[s]&&pl[s].hero)||0;
function watchQ(){qUn.forEach(f=>f());qUn=[];curQ=meta.q??-1;ans={};sc={};rev=revAll['q'+curQ]||null;L={};ready=false;key='';if(curQ<0)return;const q=curQ;
  qUn.push(DB.on(`${room}/ans/q${q}/g${g}`,v=>{if(q!==curQ)return;ans=v||{};if(!ready){ready=true;ctl.forEach(s=>{if(ans[s])L[s]={f:(ans[s].f||[]).slice(),sub:!!ans[s].sub}})}draw()}));
  qUn.push(DB.on(`${room}/sc/q${q}/g${g}`,v=>{if(q!==curQ)return;sc=v||{};draw()}))}
const mine=s=>L[s]=L[s]||{f:QS[curQ].f.map(()=>''),sub:false};
let dt=null,dirty=new Set();
const put=(s)=>DB.set(`${room}/ans/q${curQ}/g${g}/${s}`,{f:QS[curQ].f.map((_,i)=>String(mine(s).f[i]||'').slice(0,300)),sub:mine(s).sub,t:DB.now()});
function flush(final){clearTimeout(dt);dirty.forEach(s=>put(s));dirty.clear();if(final)key=''}
function draft(s){dirty.add(s);clearTimeout(dt);dt=setTimeout(()=>{if(meta.st==='ans')flush()},1000)}
const absent=s=>!!(pl[s]&&pl[s].abs);

function draw(){if(!meta||!scene)return;const q=curQ,st=meta.st;$('play').classList.toggle('answering',st==='ans');
  drawScene();drawTeam();
  // 正在打字時不重畫輸入框
  const k=[st,q,act,st==='ans'?!!(L[act]&&L[act].sub)+'|'+ctl.map(s=>+!!(L[s]&&L[s].sub)+absent(s)):JSON.stringify([ans,sc,rev]),st==='lobby'||st==='end'?JSON.stringify([pl,revAll]):''].join('~');
  if(k===key)return;key=k;const R=$('rside');
  if(st==='lobby'||q<0){R.innerHTML=`<div class="qh"><h2>${esc(kName(roster[mem[0]].k))}　第 ${esc(g)} 組</h2></div><p>已加入攻城隊伍，等老師下令進攻。</p><p class="small">老師開始後，這裡會出現題目。每位組員都要填自己的答案，只要有一位組員答到要點，全組就得分，所以每個人都寫，攻城力量最大。</p>${absUI()}`;return}
  const Q=QS[q];
  if(st==='ans'){if(!ready){key='';R.innerHTML='<p>載入題目中……</p>';return}const m=mine(act),ab=absent(act);
    R.innerHTML=`<div class="qh"><h2>第 ${q+1} 關　${esc(Q.fort)}</h2><span class="tm" id="sTm"></span></div>
      <div class="paper"><div class="q">${esc(Q.q)}</div><div class="pas">${passageHTML(Q.ps)}</div></div>
      ${ctl.length>1?`<div class="tabs">${ctl.map(s=>`<button data-s="${s}" class="${s===act?'sel':''}">${esc(roster[s].nm)}${absent(s)?'（缺席）':L[s]&&L[s].sub?' ✓':''}</button>`).join('')}</div>`:''}
      ${ab?'<p>這位組員標記為缺席。</p>':Q.f.map((f,i)=>`<label class="fld"><span>${esc(f.l)}</span>${f.big?`<textarea data-i="${i}" maxlength="300" ${m.sub?'disabled':''}>${esc(m.f[i])}</textarea>`:`<input data-i="${i}" maxlength="60" autocomplete="off" value="${esc(m.f[i])}" ${m.sub?'disabled':''}>`}</label>`).join('')+
      (m.sub?`<p class="small">${esc(roster[act].nm)}的答案已送出。收卷前還可以修改。</p><button class="btn gray" id="sEdit" style="width:100%">修改答案</button>`:`<button class="btn" id="sSub" style="width:100%">送出${ctl.length>1?esc(roster[act].nm)+'的':''}答案</button><p class="err" id="sErr" role="alert"></p>`)}${absUI()}`;
    R.querySelectorAll('[data-i]').forEach(x=>x.oninput=()=>{mine(act).f[+x.dataset.i]=x.value;draft(act)});
    R.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{flush();act=b.dataset.s;draw()});
    if($('sSub'))$('sSub').onclick=()=>{if(!hasText(m)){$('sErr').textContent='還沒有填答案。';return}m.sub=true;dirty.delete(act);put(act);const n=ctl.find(s=>!absent(s)&&!(L[s]&&L[s].sub));if(ctl.length>1&&n)act=n;draw()};
    if($('sEdit'))$('sEdit').onclick=()=>{m.sub=false;put(act);draw()};
    bindAbs();tick();return}
  if(st==='closed'){R.innerHTML=`<div class="qh"><h2>第 ${q+1} 關　${esc(Q.fort)}</h2></div><p style="font-size:22px;font-weight:900">收卷！大軍列陣中……</p><p class="small">正在判讀每個人的答案，等老師公布戰果。</p><div class="paper"><div class="q">${esc(Q.q)}</div></div>`;return}
  if(st==='end'){const E=Object.entries(revAll),t=E.map(([,r])=>(r.g||{})['g'+g]).filter(x=>x!=null);
    R.innerHTML=`<h2 style="color:var(--gold)">攻城結束</h2><p>第 ${esc(g)} 組攻破 <b>${t.filter(x=>x>=meta.thr).length}</b> 座要塞，平均正確率 <b>${t.length?Math.round(t.reduce((a,b)=>a+b,0)/t.length):0}%</b>。</p><div class="paper">${E.sort().map(([k,r])=>{const i=+k.slice(1),v=(r.g||{})['g'+g];return `<div class="rf">第 ${i+1} 關　${esc(QS[i].fort)}：${v==null?'未作答':v+'%　'+(v>=meta.thr?'<span class="okc">攻破</span>':'<span class="ngc">未攻破</span>')}</div>`}).join('')}</div><p>請看老師畫面上的總戰績。</p>`;return}
  // 公布戰果、講解
  const lec=st==='lec',avg=rev&&rev.g?rev.g['g'+g]:null;
  const card=s=>{const r=sc[s];const f=(ans[s]||{}).f||[];return `${ctl.length>1?`<h3 class="h3">${esc(roster[s].nm)}</h3>`:''}<div class="paper">${r?`<div>正確率 <b style="font-size:28px">${r.p}%</b>${r.c?`　老師／AI 評語：${esc(r.c)}`:''}</div>`:'<div>沒有作答紀錄。</div>'}${Q.f.map((x,i)=>{const p=r&&r.f?r.f[i]:null,miss=r&&!r.man&&r.miss?r.miss[i]:'';
      return `<div class="rf"><b>${esc(x.l)}</b>${r&&!r.man&&p!=null?`　<span class="${p>=60?'okc':'ngc'}">${p}%</span>`:''}<br>你的答案：${esc(f[i])||'（空白）'}${lec&&miss?`<br><span class="ngc">可以補充：</span>${esc(miss)}`:''}${lec&&rev&&rev.ref?`<br><span class="okc">參考答案：</span>${esc(rev.ref[i])}`:''}</div>`}).join('')}</div>`};
  R.innerHTML=`<div class="qh"><h2>第 ${q+1} 關　${esc(Q.fort)}</h2><span>${lec?'老師講解中':'戰果公布'}</span></div><p>全組得分率（任一組員答到要點就得分）</p><div class="bigp">${avg==null?'—':avg+'%'}</div><p>${avg==null?'本組這一關沒有作答。':avg>=meta.thr?'成功攻破要塞！':`還差 ${meta.thr-avg}% 才能攻破，聽完講解再接再厲。`}</p>${contrib(q,lec)}${lec?`<div class="paper"><div class="q">${esc(Q.q)}</div><div class="pas">${passageHTML(Q.ps,rev&&rev.hl)}</div></div>`:''}${ctl.map(card).join('')}`;
}
// 組內貢獻：每個要點是誰答到的。講解前只顯示「要點 1」，講解時才顯示要點內容
function contrib(q,lec){if(!rev||!rev.pts)return '';const Q=QS[q];let n=0;const who=t=>mem.filter(s=>sc[s]&&t(sc[s])).map(s=>`<span class="chip done">${esc(roster[s].nm)}</span>`).join('');
  const rows=Q.f.map((f,i)=>{const H=Q.f.length>1?`<b>${esc(f.l)}</b>・`:'',al=who(r=>(r.av||[])[i]);
    return (rev.pts[i]||[]).map((l,j)=>{n++;const w=who(r=>((r.h||[])[i]||'')[j]==='1');return `<div class="ct"><span>${H}${lec?esc(l):'要點 '+n}</span><span>${w||'<span class="ngc">沒有人答到</span>'}</span></div>`}).join('')+(al?`<div class="ct"><span>${H}其他可接受的答法</span><span>${al}</span></div>`:'')}).join('');
  return `<div class="paper"><b>組內貢獻</b>${rows}</div>`}
function absUI(){return ctl.length>1?`<p class="small">有人缺席嗎？點名字可標記：${ctl.map(s=>`<button class="btn gray sm ab" data-a="${s}" style="margin:3px">${esc(roster[s].nm)}${absent(s)?'：缺席':'：出席'}</button>`).join('')}</p>`:''}
function bindAbs(){document.querySelectorAll('.ab').forEach(b=>b.onclick=()=>{flush();DB.update(room+'/pl/'+b.dataset.a,{abs:!absent(b.dataset.a)})})}
new MutationObserver(bindAbs).observe($('rside'),{childList:true});

const gain=s=>{const u=rev&&rev.u&&rev.u['g'+g]&&rev.u['g'+g][s];return u?u.n:0};
function drawTeam(){const st=meta.st,open=['closed','rev','lec'].includes(st),rv=st==='rev'||st==='lec';
  $('team').innerHTML=mem.map(s=>{const a=ans[s],on=pl[s]&&pl[s].on;const t=absent(s)?'缺席':curQ<0||st==='lobby'||st==='end'?(on?'已就位':'尚未加入'):a&&a.sub?'已送出':hasText(a)?(st==='ans'?'填寫中':'已收卷'):on?(st==='ans'?'思考中':'未作答'):'尚未加入';
    return `<div class="mem ${on&&!absent(s)?'':'off'}"><img src="${faceImg(heroOf(s))}" alt=""><div><b>${esc(roster[s].nm)}</b><div class="small" style="margin:0">${t}</div></div>${rv&&sc[s]?`<span class="sc">${sc[s].p}%<small>貢獻 ${gain(s)} 個要點</small></span>`:'<span></span>'}${open&&hasText(a)?`<div class="an">${QS[curQ].f.map((f,i)=>(QS[curQ].f.length>1?`<b style="font-size:inherit">${esc(f.l)}</b>：`:'')+(esc((a.f||[])[i])||'（空白）')).join('<br>')}</div>`:''}</div>`}).join('')}
function drawScene(){const st=meta.st,q=curQ;
  const k=JSON.stringify([st,q,mem.map(s=>[heroOf(s),absent(s),!!(pl[s]&&pl[s].on),st==='ans'&&!!(ans[s]&&ans[s].sub)]),(st==='rev'||st==='lec')?[rev&&rev.t,rev&&rev.g&&rev.g['g'+g],sc]:0]);
  if(k===skey)return;skey=k;
  const rv=st==='rev'||st==='lec',avg=rv&&rev&&rev.g?rev.g['g'+g]:null,id=q+':'+(rev&&rev.t);
  if(rv&&played===id&&st==='rev')return; // 動畫播放中不重置
  scene.clear();scene.heroes(mem.map(s=>({hero:heroOf(s),tag:roster[s].nm+(st==='ans'&&ans[s]&&ans[s].sub?' ✓':''),done:st==='ans'&&ans[s]&&ans[s].sub,off:absent(s)||!(pl[s]&&pl[s].on)})));
  if(q<0||st==='lobby')return;scene.fort(q,meta.thr);
  if(!rv||avg==null)return;const won=avg>=meta.thr,who=mem.filter(s=>sc[s]),fin=()=>{scene.hp(100-avg,`攻城力 ${avg}%`);scene.banner(won?'要塞攻破！':'要塞未破',won)};
  if(played===id||st==='lec'){scene.hp(100-avg,`攻城力 ${avg}%`);if(st!=='lec')fin();else $('arena').classList.toggle('won',won);return}
  if(!who.length)return;played=id;who.forEach((s,i)=>scene.later(()=>{const n=gain(s),u=((rev.u||{})['g'+g]||{})[s];scene.strike(mem.indexOf(s),n?`答到 ${n} 個要點`:'沒有命中',n);if(u)scene.later(()=>scene.hp(100-u.u),500)},400+i*1150));
  scene.later(fin,700+who.length*1150);
}
function tick(){const e=$('sTm');if(!e||!meta)return;if(!meta.end){e.textContent='';return}const r=Math.max(0,Math.ceil((meta.end-DB.now())/1000));e.textContent=fmt(r);e.classList.toggle('warn',r<=30)}
setInterval(tick,500);
}
