// İnternet: Firebase'e yalnız fetch ile bağlanır. AYAR yoksa (ayar.js) bütün çevrimiçi bölümler kapalıdır.
const AG=(()=>{
const A=window.AYAR,acik=!!(A&&A.apiKey&&A.projectId),K='hadis-yarismasi-giris';
const FS=(A?.fs||'https://firestore.googleapis.com')+`/v1/projects/${A?.projectId}/databases/(default)/documents`,YOL=`projects/${A?.projectId}/databases/(default)/documents/`;
const KIMLIK=A?.auth||'https://identitytoolkit.googleapis.com',JETON=A?.jeton||'https://securetoken.googleapis.com';
let g=null,bekle=null;try{g=JSON.parse(localStorage.getItem(K))}catch{}
const iste=async(u,b,h={},tip='application/json')=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(u,{method:'POST',signal:c.signal,headers:{'Content-Type':tip,...h},body:typeof b==='string'?b:JSON.stringify(b)}),j=await r.json().catch(()=>({}));
    if(!r.ok){const e=(Array.isArray(j)?j[0]:j).error||{};throw Object.assign(Error(e.message||r.status),{kod:e.status||e.message,http:r.status})}return j}finally{clearTimeout(t)}};
const sakla=(uid,id,yen,sn)=>{g={uid,id,yen,son:Date.now()+(+sn-120)*1000};try{localStorage.setItem(K,JSON.stringify(g))}catch{}return g};
const yeni=async()=>{const j=await iste(`${KIMLIK}/v1/accounts:signUp?key=${A.apiKey}`,{returnSecureToken:true});return sakla(j.localId,j.idToken,j.refreshToken,j.expiresIn)};
const gir=()=>{if(g&&g.son>Date.now())return Promise.resolve(g);
  return bekle??=(async()=>{if(!g)return yeni();
    try{const j=await iste(`${JETON}/v1/token?key=${A.apiKey}`,'grant_type=refresh_token&refresh_token='+encodeURIComponent(g.yen),{},'application/x-www-form-urlencoded');return sakla(j.user_id,j.id_token,j.refresh_token,j.expires_in)}
    catch(e){if(e.http===400&&/TOKEN_EXPIRED|USER_NOT_FOUND|INVALID_REFRESH|USER_DISABLED/.test(e.message))return yeni();throw e}})().finally(()=>bekle=null)};
const cagir=async(u,b)=>{const k=await gir();return iste(FS+u,b,{Authorization:'Bearer '+k.id})};
const ver=v=>typeof v==='number'?{integerValue:String(Math.round(v))}:{stringValue:String(v)};
const al=d=>{const o={_id:d.name.split('/').pop()};for(const k in d.fields){const v=d.fields[k];o[k]='integerValue'in v?+v.integerValue:'timestampValue'in v?Date.parse(v.timestampValue):v.stringValue??''}return o};
const belge=(y,o)=>({update:{name:YOL+y,fields:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,ver(v)]))},updateTransforms:[{fieldPath:'t',setToServerValue:'REQUEST_TIME'}]});
const yaz=w=>cagir(':commit',{writes:w});
const sor=async(from,{ust='',nerede=[],sira,n=100}={})=>{const q={from:[{collectionId:from}],limit:n};
  if(nerede.length)q.where={compositeFilter:{op:'AND',filters:nerede.map(([f,op,v])=>({fieldFilter:{field:{fieldPath:f},op,value:ver(v)}}))}};
  if(sira)q.orderBy=[{field:{fieldPath:sira},direction:'DESCENDING'}];
  return(await cagir((ust&&'/'+ust)+':runQuery',{structuredQuery:q})).filter(x=>x.document).map(x=>al(x.document))};
const kim=async p=>(await gir()).uid+'_'+p.id;
return{acik,get uid(){return g?.uid},gir,kim,
  oyuncuYaz:async(p,o)=>yaz([belge('oyuncular/'+await kim(p),{uid:g.uid,...o})]),
  oyuncuSil:async p=>yaz([{delete:YOL+'oyuncular/'+await kim(p)}]),
  sirala:alan=>sor('oyuncular',{sira:alan}),
  haftalik:alt=>sor('oyuncular',{sira:'h',nerede:[['h','GREATER_THAN',alt]]}),
  say:async()=>+(await cagir(':runAggregationQuery',{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'oyuncular'}]},aggregations:[{alias:'n',count:{}}]}}))[0].result.aggregateFields.n.integerValue,
  ara:a=>sor('oyuncular',{nerede:[['a','GREATER_THAN_OR_EQUAL',a],['a','LESS_THAN',a+'\uf8ff']],n:12}),
  sonucYaz:async(kod,p,o)=>{try{await yaz([{...belge(`yarislar/${kod}/sonuclar/${await kim(p)}`,{uid:(await gir()).uid,ad:p.name,...o}),currentDocument:{exists:false}}])}catch(e){if(e.http!==409)throw e}},
  sonuclar:async kod=>{const d=Date.now()-864e5;return(await sor('sonuclar',{ust:'yarislar/'+kod})).filter(x=>x.t>d)},
  davetEt:async(ad,x,kod)=>yaz([belge('davetler/'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),{kimden:(await gir()).uid,ad,kime:x.uid,kimeOyuncu:x._id,kod})]),
  davetler:async()=>{const d=Date.now()-864e5;return(await sor('davetler',{nerede:[['kime','EQUAL',(await gir()).uid]],n:20})).filter(x=>x.t>d)},
  davetSil:id=>yaz([{delete:YOL+'davetler/'+id}]),
  konuArtir:i=>yaz([{update:{name:YOL+'konular/'+i,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:[{fieldPath:'n',increment:{integerValue:'1'}}]}]),
  konular:()=>sor('konular',{n:12})}})();
