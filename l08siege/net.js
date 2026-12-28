// 資料層：有 FIREBASE_CONFIG 時用 Firebase Realtime Database，否則用同一瀏覽器分頁間的示範資料庫。
const DB=(()=>{
  if(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG&&window.firebase){
    const app=firebase.initializeApp(FIREBASE_CONFIG),db=firebase.database(app),R=p=>db.ref(p);
    let off=0;db.ref('.info/serverTimeOffset').on('value',s=>{off=s.val()||0});
    return {demo:false,now:()=>Date.now()+off,
      on(p,cb){const r=R(p),f=s=>cb(s.val());r.on('value',f);return()=>r.off('value',f)},
      get:p=>R(p).get().then(s=>s.val()),
      set:(p,v)=>R(p).set(v),update:(p,o)=>R(p).update(o),
      inc:(p,n=1)=>R(p).set(firebase.database.ServerValue.increment(n)),
      tx:(p,fn)=>R(p).transaction(fn).then(r=>({ok:r.committed,val:r.snapshot.val()})),
      onDis:(p,v)=>R(p).onDisconnect().set(v),
      conn(cb){const r=db.ref('.info/connected'),f=s=>cb(!!s.val());r.on('value',f)}};
  }
  const K='l08-demo-db',bc='BroadcastChannel' in window?new BroadcastChannel(K):null;let T={};
  const load=()=>{try{T=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){T={}}};load();
  const parts=p=>p.split('/').filter(Boolean);
  const getv=p=>parts(p).reduce((o,k)=>o==null?null:(o[k]??null),T);
  function put(p,v){const ks=parts(p);let o=T;for(let i=0;i<ks.length-1;i++){if(typeof o[ks[i]]!=='object'||o[ks[i]]===null)o[ks[i]]={};o=o[ks[i]]}
    const last=ks[ks.length-1];if(v===null||v===undefined)delete o[last];else o[last]=JSON.parse(JSON.stringify(v))}
  const subs=new Set();
  function notify(){subs.forEach(s=>{const j=JSON.stringify(getv(s.p));if(j!==s.last){s.last=j;s.cb(j===undefined?null:JSON.parse(j))}})}
  function commit(){localStorage.setItem(K,JSON.stringify(T));bc&&bc.postMessage(1);setTimeout(notify,0)}
  bc&&(bc.onmessage=()=>{load();notify()});
  window.addEventListener('storage',e=>{if(e.key===K){load();notify()}});
  return {demo:true,now:()=>Date.now(),
    on(p,cb){const s={p,cb,last:'#'};subs.add(s);setTimeout(()=>{if(subs.has(s)){s.last=JSON.stringify(getv(p));cb(getv(p))}},0);return()=>subs.delete(s)},
    get:p=>{load();return Promise.resolve(getv(p))},
    set:(p,v)=>{load();put(p,v);commit();return Promise.resolve()},
    update:(p,o)=>{load();Object.entries(o).forEach(([k,v])=>put(p+'/'+k,v));commit();return Promise.resolve()},
    inc:(p,n=1)=>{load();put(p,(getv(p)||0)+n);commit();return Promise.resolve()},
    tx:(p,fn)=>{load();const cur=getv(p),nv=fn(cur);if(nv===undefined)return Promise.resolve({ok:false,val:cur});put(p,nv);commit();return Promise.resolve({ok:true,val:nv})},
    onDis:(p,v)=>{window.addEventListener('pagehide',()=>{load();put(p,v);localStorage.setItem(K,JSON.stringify(T));bc&&bc.postMessage(1)})},
    conn(cb){cb(true)}};
})();
