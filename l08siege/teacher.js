// 教師畫面：主導闖關、收卷判分、公布戰果、講解
{
let room=null,code=null,meta=null,pl={},ans={},sc={},rev={},roster=null,un=[],key='',scene=null,names=false,played='',judging=false,confirmEnd=0,pickQ=null;
const conv=r=>{if(!r)return null;const o={};Object.entries(r).forEach(([k,v])=>{if(v)o['s'+String(k).replace(/^s/,'')]=v});return Object.keys(o).length?o:null};
const seats=()=>Object.keys(roster||{}).sort((a,b)=>a.slice(1)-b.slice(1));
function groups(){const m={};seats().forEach(s=>{const r=roster[s];(m[r.g]=m[r.g]||{g:r.g,k:r.k||'',m:[]}).m.push(s)});return Object.values(m).sort((a,b)=>a.g-b.g)}
function camps(){const m=[];groups().forEach(x=>{let c=m.find(c=>c.k===x.k);if(!c)m.push(c={k:x.k,gs:[]});c.gs.push(x)});return m}
function info(){$('rInfo').textContent=roster?`目前名單 ${Object.keys(roster).length} 人：`+camps().map(c=>`${kName(c.k)||'未分國'}（第 ${c.gs.map(x=>x.g).join('、')} 組）`).join('，'):'尚未設定名單。'}
function parse(rows){rows=rows.map(r=>r.map(c=>String(c??'').trim())).filter(r=>r.some(Boolean));if(!rows.length)throw '名單是空的。';
  let c={s:0,nm:1,k:2,g:3,lv:4};if(/座號|姓名/.test(rows[0].join(''))){const h=rows.shift(),f=re=>h.findIndex(x=>re.test(x));c={s:f(/座號/),nm:f(/姓名/),k:f(/國/),g:f(/組/),lv:f(/級/)}}
  if(c.g<0)throw '名單裡找不到「組別」欄位。';const o={},bad=[];rows.forEach((r,i)=>{const s=parseInt(r[c.s]),g=String(r[c.g]||'').normalize('NFKC').replace(/\D/g,'');if(!s||!r[c.nm]||!g)return bad.push(i+1);o['s'+s]={nm:r[c.nm].slice(0,8),k:(r[c.k]||'').slice(0,10),g,lv:(r[c.lv]||'').slice(0,2)}});
  if(bad.length)throw `第 ${bad.slice(0,5).join('、')} 位同學少了座號、姓名或組別。`;return o}
function setRoster(r){roster=r;ls.set('l08-roster',r);$('rErr').textContent='';info()}
$('rFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const u=new Uint8Array(rd.result);let wb;
    if(/\.csv$/i.test(f.name)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(x){t=new TextDecoder('big5').decode(u)}wb=XLSX.read(t.replace(/^\uFEFF/,''),{type:'string'})}else wb=XLSX.read(u,{type:'array'});
    setRoster(parse(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false})))}catch(x){$('rErr').textContent=typeof x==='string'?x:'檔案讀不出來，請確認是 Excel 或 CSV。'}};rd.readAsArrayBuffer(f);e.target.value=''};
$('rText').onchange=()=>{const t=$('rText').value.trim();if(!t)return;try{setRoster(parse(t.split(/\n/).map(l=>l.split(/\t|,|，/))));$('rText').value=''}catch(x){$('rErr').textContent=x}};
$('rClr').onclick=()=>{roster=null;ls.set('l08-roster',null);info()};
$('fRoom').onsubmit=async e=>{e.preventDefault();unlock();if(!roster)return $('rErr').textContent='請先上傳或貼上分組名單。';
  const c=String(1000+Math.random()*9000|0);$('rErr').textContent='建立中……';const to=setTimeout(()=>$('rErr').textContent='連線較慢，仍在嘗試。超過 30 秒請重新整理網頁。',10000);
  try{await DB.set(roomPath(c),{meta:{st:'lobby',q:-1,thr:+$('sThr').value,ts:Date.now()},roster});ls.set('l08-teacher',{code:c,day:today()});$('rErr').textContent='';open(c)}catch(x){$('rErr').textContent='建立房間失敗：'+(x&&x.message||x)}clearTimeout(to)};
$('tNew').onclick=()=>{un.forEach(f=>f());un=[];room=null;meta=null;key='';$('tResume').hidden=true;show('tsetup')};
function open(c){code=c;room=roomPath(c);pl={};ans={};sc={};rev={};key='';show('teacher');$('tCode').textContent=c;const sub=(p,f)=>un.push(DB.on(room+'/'+p,f));
  sub('roster',v=>{if(v){roster=v;draw()}});sub('pl',v=>{pl=v||{};draw()});sub('ans',v=>{ans=v||{};draw()});sub('sc',v=>{sc=v||{};draw()});sub('rev',v=>{rev=v||{};draw()});sub('meta',v=>{if(!v)return;meta=v;draw();if(v.st==='closed'&&!judging&&!v.jd)judgeAll()})}
// ---- 流程 ----
const upd=o=>DB.update(room,o),setMeta=o=>upd(Object.fromEntries(Object.entries(o).map(([k,v])=>['meta/'+k,v])));
const A=(q,s)=>((ans['q'+q]||{})['g'+roster[s].g]||{})[s],S=(q,s)=>((sc['q'+q]||{})['g'+roster[s].g]||{})[s];
function start(q,min){played='';upd({['sc/q'+q]:null,['rev/q'+q]:null,'meta/st':'ans','meta/q':q,'meta/end':min?DB.now()+min*60000:0,'meta/jd':null,...Object.fromEntries(seats().filter(s=>A(q,s)).map(s=>[`ans/q${q}/g${roster[s].g}/${s}/sub`,false]))});snd('shake')}
function close(){if(meta.st!=='ans')return;meta.st='closed';setMeta({st:'closed',jd:null})}
async function judgeAll(){judging=true;const q=meta.q;
  await new Promise(r=>setTimeout(r,2200)); // 等學生端把最後的草稿送上來
  const a=(await DB.get(room+'/ans/q'+q))||{},p=(await DB.get(room+'/pl'))||{},o={};
  seats().forEach(s=>{const G='g'+roster[s].g,x=(a[G]||{})[s],P=p[s]||{};if(P.abs||(!hasText(x)&&!P.on))return;(o[G]=o[G]||{})[s]=judge(q,x&&x.f)});
  await upd({['sc/q'+q]:Object.keys(o).length?o:null,'meta/jd':1});judging=false}
const avgOf=(q,G,src)=>{const v=Object.values(((src||sc)['q'+q]||{})[G]||{});return v.length?Math.round(v.reduce((t,x)=>t+x.p,0)/v.length):null};
function revOf(q){const g={};groups().forEach(x=>{const v=avgOf(q,'g'+x.g);if(v!=null)g['g'+x.g]=v});return {g,ref:KEY[q].f.map(f=>f.ref),hl:KEY[q].hl,t:Date.now()}}
function override(q,s,p,c,extra){const cur=S(q,s)||{};const n={...cur,...extra,p:Math.max(0,Math.min(100,Math.round(p))),man:1};if(c!=null)n.c=c;const G='g'+roster[s].g;sc['q'+q]=sc['q'+q]||{};(sc['q'+q][G]=sc['q'+q][G]||{})[s]=n;return DB.set(`${room}/sc/q${q}/${G}/${s}`,n)}
// ---- 總分 ----
const revQ=()=>QS.map((_,i)=>i).filter(i=>rev['q'+i]);
const gTot=G=>revQ().reduce((t,i)=>t+((rev['q'+i].g||{})[G]||0),0),gWin=G=>revQ().filter(i=>((rev['q'+i].g||{})[G]??-1)>=meta.thr).length;
const cTot=c=>Math.round(c.gs.reduce((t,x)=>t+gTot('g'+x.g),0)/c.gs.length);
// ---- 畫面 ----
const label=s=>names?`${s.slice(1)}號 ${esc(roster[s].nm)}`:`第 ${esc(roster[s].g)} 組`;
function draw(){if(!meta||!roster)return;const st=meta.st,q=meta.q;
  $('tForts').innerHTML=QS.map((Q,i)=>{const r=rev['q'+i],n=r?Object.values(r.g||{}).filter(v=>v>=meta.thr).length:0;return `<button data-q="${i}" class="${i===q?'cur ':''}${r?'done':''}" title="${r?'看這一關的講解':''}">${i+1}　${esc(Q.fort)}<small>${r?`${n} 組攻破`:i===q&&st==='ans'?'進攻中':i===q&&st==='closed'?'判分中':'未攻打'}</small></button>`}).join('');
  $('tForts').querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=+b.dataset.q;if(st==='ans'||st==='closed')return;if(rev['q'+i])setMeta({st:'lec',q:i});else{pickQ=i;key='';draw()}});
  const live=st==='lobby'||st==='ans'?JSON.stringify([pl,seats().map(s=>q>=0&&A(q,s)?+hasText(A(q,s))+!!A(q,s).sub:0)]):st==='closed'?[meta.jd,names,seats().filter(s=>S(q,s)).join()].join():JSON.stringify([rev,names,st==='lec'?sc['q'+q]:0]);
  const k=[st,q,live,pickQ].join('~');if(k===key)return;const first=!key||key.split('~').slice(0,2).join()!==[st,q].join();key=k;
  ({lobby:vLobby,ans:vAns,closed:vClosed,rev:vRev,lec:vLec,end:vEnd})[st](q,first);ctl(st,q)}
function chips(x,q){return x.m.map(s=>{const p=pl[s]||{},a=q>=0?A(q,s):null;return `<span class="chip ${p.abs?'off':q>=0?(a&&a.sub?'done':p.on||hasText(a)?'on':''):p.on?'done':''}">${esc(roster[s].nm)}</span>`}).join('')}
const campHTML=(f,head)=>{const C=camps();return `<div class="camps" style="--n:${Math.min(4,C.length)}">${C.map((c,i)=>`<div class="camp c${i%4}"><h3>${esc(kName(c.k)||'全班')}${head?head(c):''}</h3>${c.gs.map(f).join('')}</div>`).join('')}</div>`};
function vLobby(){const url=location.href.split(/[?#]/)[0];
  $('tMain').innerHTML=`<div class="two" style="grid-template-columns:320px 1fr"><div><div class="qr" id="tQr"></div><p class="url">${esc(url)}</p><p>掃 QR 碼，輸入房號 <b style="font-size:28px">${code}</b> 和座號。<br>整組只有一台平板時，選「整組共用一台」再輸入組別。</p></div><div>${campHTML(x=>`<div class="gc"><h4>第 ${esc(x.g)} 組<span>${x.m.filter(s=>(pl[s]||{}).on).length}／${x.m.length}</span></h4>${chips(x,-1)}</div>`)}<p class="small">綠色是已加入的同學。</p></div></div>`;
  try{const r=qrcode(0,'M');r.addData(url);r.make();$('tQr').innerHTML=r.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){}}
const qBox=(q,hl)=>`<div class="paper tq" style="margin-top:0"><div class="q">${esc(QS[q].q)}</div><div class="pas">${passageHTML(QS[q].ps,hl)}</div></div>`;
function vAns(q){$('tMain').innerHTML=`<div class="two"><div>${qBox(q)}<p style="font-size:20px">作答欄位：${QS[q].f.map(f=>esc(f.l)).join('、')}</p></div><div>${campHTML(x=>`<div class="gc"><h4>第 ${esc(x.g)} 組<span>${x.m.filter(s=>(A(q,s)||{}).sub).length}／${x.m.filter(s=>!(pl[s]||{}).abs).length}</span></h4>${chips(x,q)}</div>`)}<p class="small">綠色已送出，黃色作答中，灰色尚未加入。</p></div></div>`}
function vClosed(q){if(!meta.jd){$('tMain').innerHTML='<p style="font-size:32px;font-weight:900;text-align:center;margin-top:12vh">收卷完成，電腦判讀中……</p>';return}
  const Q=QS[q],L=seats().filter(s=>S(q,s)).sort((a,b)=>roster[a].g-roster[b].g||a.slice(1)-b.slice(1));
  $('tMain').innerHTML=`<p style="margin:0 0 8px">電腦已依參考答案的要點判分。可以直接改分數，按 ☆ 選出講解時要展示的答案。<b>改好再公布戰果。</b></p><table class="rev"><thead><tr><th style="width:130px">同學</th><th>答案</th><th style="width:210px">缺少的要點</th><th style="width:235px">正確率</th><th></th></tr></thead><tbody>${L.map(s=>{const r=S(q,s),f=(A(q,s)||{}).f||[];return `<tr data-s="${s}" class="${r.man?'man':''}"><td>${label(s)}</td><td>${Q.f.map((x,i)=>`${Q.f.length>1?`<b>${esc(x.l)}</b>：`:''}${esc(f[i])||'（空白）'}${Q.f.length>1&&r.f?` <span class="fs">${r.f[i]}%</span>`:''}`).join('<br>')}</td><td class="fs">${r.c?'評語：'+esc(r.c)+'<br>':''}${(r.miss||[]).filter(Boolean).map(esc).join('<br>')}</td><td><input type="number" min="0" max="100" value="${r.p}" aria-label="正確率"> <button class="qk">0</button> <button class="qk">60</button> <button class="qk">100</button></td><td><button class="star ${r.star?'on':''}" aria-label="展示這個答案" aria-pressed="${!!r.star}">${r.star?'★':'☆'}</button></td></tr>`}).join('')||'<tr><td colspan="5">這一關沒有人作答。</td></tr>'}</tbody></table>`;
  $('tMain').querySelectorAll('tr[data-s]').forEach(tr=>{const s=tr.dataset.s,i=tr.querySelector('input'),set=v=>{i.value=v;tr.classList.add('man');override(q,s,+v||0)};i.onchange=()=>set(i.value);tr.querySelectorAll('.qk').forEach(b=>b.onclick=()=>set(b.textContent));
    const st=tr.querySelector('.star');st.onclick=()=>{const r=S(q,s),n=!r.star;r.star=n;DB.set(`${room}/sc/q${q}/g${roster[s].g}/${s}/star`,n||null);st.classList.toggle('on',n);st.textContent=n?'★':'☆';st.setAttribute('aria-pressed',n)}})}
function vRev(q){const r=rev['q'+q];if(!r)return;const id=q+':'+r.t,anim=played!==id;played=id;
  const G=groups().filter(x=>r.g&&r.g['g'+x.g]!=null),all=G.length?Math.round(G.reduce((t,x)=>t+r.g['g'+x.g],0)/G.length):0;
  $('tMain').innerHTML=`<div class="two"><div><div class="arena" id="tArena"></div></div><div>${campHTML(x=>{const v=(r.g||{})['g'+x.g];return `<div class="gc" data-g="${x.g}"><h4>第 ${esc(x.g)} 組<span class="v"></span></h4><div class="gb"><i></i></div><div class="w small" style="min-height:21px"></div></div>`},c=>`<b class="ct" data-k="${esc(c.k)}">${anim?'':cTot(c)}</b>`)}<p class="small">國名下方是累積戰功：各組每關平均正確率相加，再取全國平均。</p><div id="tFull" style="font-size:19px"></div></div></div>`;
  scene=Scene($('tArena'));scene.fort(q,meta.thr);
  const lead=x=>{const m=x.m.filter(s=>S(q,s));return m.sort((a,b)=>S(q,b).p-S(q,a).p)[0]||x.m[0]};
  const fill=x=>{const v=r.g['g'+x.g],e=$('tMain').querySelector(`[data-g="${x.g}"]`);if(!e)return;e.querySelector('.v').textContent=v+'%';e.querySelector('i').style.width=v+'%';e.querySelector('.w').innerHTML=v>=meta.thr?'<b class="win">攻破要塞</b>':'未攻破'};
  const fin=()=>{const n=G.filter(x=>r.g['g'+x.g]>=meta.thr).length;scene.hp(100-all,`全班攻城力 ${all}%`);scene.banner(`${n} 組攻破要塞`,anim?n>0:undefined);camps().forEach((c,i)=>{const e=$('tMain').querySelectorAll('.ct')[i];if(e)e.textContent=cTot(c)});
    const f=seats().filter(s=>(S(q,s)||{}).p===100);if($('tFull'))$('tFull').innerHTML=f.length?`<b class="win">滿分武將</b>　${f.map(s=>esc(roster[s].nm)).join('、')}`:''};
  if(!anim){G.forEach(fill);fin();return}
  let h=100;G.forEach((x,i)=>scene.later(()=>{const L=lead(x),v=r.g['g'+x.g];scene.heroes([{hero:(pl[L]||{}).hero||0,tag:`第 ${x.g} 組`}]);scene.strike(0,v?v+'%':'沒有命中',v);h-=v/G.length;const w=h;scene.later(()=>{scene.hp(w);fill(x)},500)},300+i*1200));scene.later(fin,600+G.length*1200)}
function vLec(q){const K=KEY[q],Q=QS[q],L=seats().filter(s=>S(q,s)&&hasText(A(q,s)));
  const stars=L.filter(s=>S(q,s).star),demo=stars.length?stars:L.slice().sort((a,b)=>S(q,b).p-S(q,a).p).slice(0,3);
  $('tMain').innerHTML=`<div class="two"><div>${qBox(q,K.hl)}<div class="paper"><b class="okc" style="font-size:20px">參考答案</b>${K.f.map((f,i)=>`<div class="rf refb">${Q.f.length>1?`<b>${esc(Q.f[i].l)}</b>：`:''}${esc(f.ref)}</div>`).join('')}</div></div>
    <div><h3 class="h3" style="margin-top:0">講解重點</h3><ul class="tips">${K.tip.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <div class="paper"><b>全班答到各要點的比率</b>${L.length?K.f.map((f,i)=>f.pts.map((p,pi)=>{const n=L.filter(s=>{const r=S(q,s);return ((r.h||[])[i]||'')[pi]==='1'}).length,v=Math.round(n/L.length*100);return `<div class="hitr"><span>${Q.f.length>1?esc(Q.f[i].l)+'・':''}${esc(p.l)}</span><div class="gb"><i style="width:${v}%"></i></div><span style="text-align:right">${v}%</span></div>`}).join('')).join(''):'<p>這一關沒有作答資料。</p>'}</div>
    <h3 class="h3">${stars.length?'老師選出的答案':'正確率較高的答案'}</h3>${demo.map(s=>`<div class="vw"><b class="win">${label(s)}</b>　${Q.f.map((f,i)=>(Q.f.length>1?`${esc(f.l)}：`:'')+(esc((A(q,s).f||[])[i])||'（空白）')).join('　')}</div>`).join('')||'<p>沒有可展示的答案。</p>'}</div></div>`}
function person(s){const v=revQ().map(i=>S(i,s)).filter(Boolean);return {n:v.length,avg:v.length?Math.round(v.reduce((t,x)=>t+x.p,0)/v.length):0}}
function vEnd(){const C=camps().map((c,i)=>({c,i,t:cTot(c)})).sort((a,b)=>b.t-a.t),G=groups().sort((a,b)=>gTot('g'+b.g)-gTot('g'+a.g)),n=revQ().length;
  const P=seats().map(s=>({s,...person(s)})).filter(x=>x.n&&x.n>=n/2).sort((a,b)=>b.avg-a.avg||b.n-a.n).slice(0,8);
  $('tMain').innerHTML=`<h1 style="text-align:center">總戰績</h1><div class="camps" style="--n:${Math.min(4,C.length)};margin:10px 0 16px">${C.map((x,r)=>`<div class="camp c${x.i%4}"><h3>${r===0||x.t===C[0].t?'★ ':''}${esc(kName(x.c.k)||'全班')}<b style="font-size:60px">${x.t}</b></h3></div>`).join('')}</div>
   <div class="two"><table><thead><tr><th>小組</th><th>國</th><th class="r">攻破要塞</th><th class="r">累積戰功</th></tr></thead><tbody>${G.map(x=>`<tr><td>第 ${esc(x.g)} 組</td><td>${esc(kName(x.k))}</td><td class="r">${gWin('g'+x.g)}／${n}</td><td class="r">${gTot('g'+x.g)}</td></tr>`).join('')}</tbody></table>
   <table><thead><tr><th>攻城名將</th><th>小組</th><th class="r">平均正確率</th></tr></thead><tbody>${P.map(x=>`<tr><td>${esc(roster[x.s].nm)}</td><td>第 ${esc(roster[x.s].g)} 組</td><td class="r">${x.avg}%</td></tr>`).join('')}</tbody></table></div>`}
function ctl(st,q){const nx=pickQ??[...QS.keys()].find(i=>!rev['q'+i]&&i!==q)??0;
  const go=`<label style="display:flex;align-items:center;gap:8px">攻打<select id="cQ">${QS.map((Q,i)=>`<option value="${i}" ${i===nx?'selected':''}>第 ${i+1} 關 ${esc(Q.fort)}</option>`).join('')}</select></label><label style="display:flex;align-items:center;gap:8px">時間<select id="cM">${[1,2,3,4,5,6,8,10].map(m=>`<option value="${m}">${m} 分鐘</option>`).join('')}<option value="0">不限時</option></select></label><button class="btn" id="cGo">開始攻城</button>`;
  const nm=`<button class="btn gray sm" id="cN">${names?'隱藏姓名':'顯示姓名'}</button>`;
  $('tCtl').innerHTML=st==='ans'?'<span class="tm" id="tTm"></span><button class="btn gray" id="cP">+1 分鐘</button><button class="btn red" id="cC">收卷</button>':st==='closed'?(meta.jd?`<span class="sp"></span>${nm}<button class="btn gray" id="cA">請 AI 複評</button><button class="btn" id="cR">公布戰果</button>`:''):st==='rev'?`<span class="sp"></span><button class="btn" id="cL">進入講解</button>`:st==='lec'?`<button class="btn gray sm" id="cB">看戰果</button><button class="btn gray sm" id="cF">改分數</button><button class="btn gray sm" id="cAg">這關再攻一次</button>${nm}<span class="sp"></span>${go}`:`<span class="sp"></span>${go}`;
  const on=(i,f)=>{if($(i))$(i).onclick=f};
  if($('cQ')){const m=()=>{$('cM').value=QS[+$('cQ').value].min};m();$('cQ').onchange=m}
  on('cGo',()=>{const i=+$('cQ').value,m=+$('cM').value;pickQ=null;start(i,m)});
  on('cP',()=>setMeta({end:Math.max(meta.end||0,DB.now())+60000}));on('cC',close);
  on('cN',()=>{names=!names;key='';draw()});
  on('cR',()=>{const r=revOf(q);upd({['rev/q'+q]:r,'meta/st':'rev'})});on('cL',()=>setMeta({st:'lec'}));on('cB',()=>setMeta({st:'rev'}));on('cF',()=>setMeta({st:'closed',jd:1}));on('cAg',()=>start(q,QS[q].min));on('cA',()=>aiOpen(q));tick()}
$('tEnd').onclick=()=>{if(meta.st==='ans'||meta.st==='closed'){$('tEnd').textContent='請先公布戰果';setTimeout(()=>$('tEnd').textContent='總戰績',2000);return}setMeta({st:'end'})};
function tick(){if(!meta||meta.st!=='ans'||!$('tTm'))return;if(!meta.end){$('tTm').textContent='不限時';return}const r=Math.max(0,Math.ceil((meta.end-DB.now())/1000));$('tTm').textContent=fmt(r);$('tTm').classList.toggle('warn',r<=30);if(r<=0)close()}
setInterval(tick,300);
// ---- 請 AI 複評（老師自己貼到 AI，不需要金鑰）----
let aiL=[],aiQ=0;
function aiOpen(q){aiQ=q;aiL=seats().filter(s=>S(q,s)&&hasText(A(q,s))).sort((a,b)=>roster[a].g-roster[b].g||a.slice(1)-b.slice(1));$('aiOut').value=aiPrompt(q,aiL.map(s=>A(q,s).f||[]));$('aiIn').value='';$('aiMsg').textContent='';$('ai').hidden=false}
$('aiCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('aiOut').value)}catch(e){$('aiOut').select();document.execCommand('copy')}$('aiMsg').textContent='已複製。'};
$('aiClose').onclick=()=>{$('ai').hidden=true};
$('aiApply').onclick=async()=>{const r=aiParse($('aiIn').value,aiL.length),n=Object.keys(r).length;if(!n)return $('aiMsg').textContent='讀不到「編號,分數,評語」的格式，請確認貼上的內容。';
  await Promise.all(Object.entries(r).map(([i,v])=>override(aiQ,aiL[i],v.p,v.c)));key='';draw();$('aiMsg').textContent=`已更新 ${n} 位同學的分數`+(n<aiL.length?`，還有 ${aiL.length-n} 位沒有讀到，維持電腦判分。`:'。')};
// ---- 匯出 ----
$('tXls').onclick=()=>{const wb=XLSX.utils.book_new(),add=(r,n,w)=>{const s=XLSX.utils.aoa_to_sheet(r);s['!cols']=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,s,n)},Qn=QS.map((_,i)=>'Q'+(i+1));
  add([['座號','姓名','國','組別','等級',...Qn,'平均正確率'],...seats().map(s=>{const r=roster[s];return [+s.slice(1),r.nm,r.k||'',+r.g,r.lv||'',...QS.map((_,i)=>S(i,s)?S(i,s).p:''),person(s).n?person(s).avg:'']})],'個人成績',[6,10,12,6,6,...Qn.map(()=>6),12]);
  add([['座號','姓名','組別','題號','欄位','學生答案','參考答案','欄位正確率','該題正確率','缺少的要點','評語','老師或 AI 調整'],...QS.flatMap((Q,i)=>seats().filter(s=>S(i,s)).flatMap(s=>Q.f.map((f,j)=>{const r=S(i,s);return [+s.slice(1),roster[s].nm,+roster[s].g,'Q'+(i+1),f.l,((A(i,s)||{}).f||[])[j]||'',KEY[i].f[j].ref,r.f?r.f[j]:'',r.p,(r.miss||[])[j]||'',r.c||'',r.man?'是':'']})))],'作答明細',[6,10,6,6,12,50,40,10,10,40,30,14]);
  add([['組別','國',...Qn,'攻破要塞數','累積戰功'],...groups().map(x=>[+x.g,x.k,...QS.map((_,i)=>rev['q'+i]?(rev['q'+i].g||{})['g'+x.g]??'':''),gWin('g'+x.g),gTot('g'+x.g)])],'小組戰功',[6,12,...Qn.map(()=>6),10,10]);
  const d=new Date();XLSX.writeFile(wb,`第八課攻城戰_作答紀錄_${d.getMonth()+1}月${d.getDate()}日_房號${code}.xlsx`)};
// ---- 背景音樂：與武將對決共用同一個瀏覽器儲存，選過就不必再選 ----
let bgm=null;const idb=(m,fn)=>new Promise(ok=>{try{const r=indexedDB.open('pk-music',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>{const t=r.result.transaction('m',m),q=fn(t.objectStore('m'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ok(null)};r.onerror=()=>ok(null)}catch(e){ok(null)}});
function setMusic(b,n){if(bgm)bgm.pause();bgm=new Audio(URL.createObjectURL(b));bgm.loop=true;bgm.volume=.4;$('mName').textContent='背景音樂：'+n}
idb('readonly',s=>s.get('bgm')).then(v=>{if(v&&v.blob)setMusic(v.blob,v.name)});
$('mFile').onchange=e=>{const f=e.target.files[0];if(!f)return;setMusic(f,f.name);idb('readwrite',s=>s.put({blob:f,name:f.name},'bgm'))};
$('mPlay').onclick=()=>{if(!bgm){$('mPlay').textContent='開房時可選音樂';setTimeout(()=>$('mPlay').textContent='播放音樂',2000);return}if(bgm.paused)bgm.play().then(()=>$('mPlay').textContent='暫停音樂').catch(()=>{});else{bgm.pause();$('mPlay').textContent='播放音樂'}};
// ---- 啟動（放在最後，前面的函式都已就緒）----
roster=conv(ls.get('l08-roster',null)||ls.get('pk-roster',null));
const prev=ls.get('l08-teacher',null);if(prev&&prev.day===today())$('tResume').hidden=false;$('tResume').onclick=()=>open(prev.code);
show('tsetup');info();
}
