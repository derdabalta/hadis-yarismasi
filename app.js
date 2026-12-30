{
// ---------- yardımcılar ----------
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let rnd=Math.random;                // yarış kodunda tohumlu üretece geçer
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const day=(add=0,d=new Date())=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+add);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const sonIndis=(a,f)=>{let i=a.length-1;while(i>=0&&!f(a[i]))i--;return i};
const byNo=n=>HADITHS.find(h=>h.n===+n);
const LEVELS=['Herkesin bildiği','Sık duyulan','Orta','Az duyulan','Az bilinen'];
const PTS=[10,15,20,25,30], GAPS=[1,3,7,16,35];

// ---------- kayıt ----------
const KEY='hadis-yarismasi-v2';      // v2: ortak sıralama açılırken herkes sıfırdan başladı
let S={players:[],cur:null};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.players))S=s}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}esitle()};
const me=()=>S.players.find(p=>p.id===S.cur);
const give=n=>{const p=me(),d=day();p.pts+=n;p.log[d]=(p.log[d]||0)+n;save()};
const week=p=>{const back=(new Date().getDay()+6)%7;let t=0;for(let i=0;i<=back;i++)t+=p.log[day(-i)]||0;return t};
const streak=p=>{let i=p.log[day()]?0:-1,n=0;while(p.log[day(i)]){n++;i--}return n};
const due=p=>HADITHS.filter(h=>p.mem[h.n]&&p.mem[h.n].due<=day());

// ---------- çevrimiçi: puanlar ortak listeye yazılır ----------
const haftaNo=()=>{const d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+3)/7)};
const kart=p=>{const o={ad:p.name,a:p.name.toLocaleLowerCase('tr'),puan:p.pts,dogru:p.right||0,h:haftaNo()*1e6+Math.min(999999,week(p)),v:SURUM};for(const k in p.cat||{})o['k'+k]=p.cat[k];return o};
let esitT=0,esitSon=0;
async function esitleHemen(){clearTimeout(esitT);esitT=0;if(!AG.acik)return;esitSon=Date.now();
  for(const p of S.players){const k=kart(p),iz=JSON.stringify(k);if(!p.pts||p.iz===iz)continue;await AG.oyuncuYaz(p,k);p.iz=iz;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}}
const esitle=()=>{if(AG.acik&&!esitT)esitT=setTimeout(()=>esitleHemen().catch(()=>{}),Math.max(3000,esitSon+20000-Date.now()))};
let ortakKonu=null,konuT=0;           // herkesin konu sayaçları
const konuGetir=async()=>{if(!AG.acik||Date.now()-konuT<3e5)return false;konuT=Date.now();try{ortakKonu=await AG.konular();return true}catch{konuT=0;return false}};

// konu unvanları, o konuda toplanan puana göre
const UNVAN=[[0,'Başlangıç'],[100,'Çırak'],[300,'Kalfa'],[700,'Usta'],[1500,'Üstat']];
const rank=(p,t)=>{const x=p.cat?.[t]||0,i=sonIndis(UNVAN,u=>x>=u[0]),nx=UNVAN[i+1];return{x,name:UNVAN[i][1],pct:nx?(x-UNVAN[i][0])/(nx[0]-UNVAN[i][0])*100:100}};

// tek başına: günde 3 puanlı tur, sonrası alıştırma
const TUR=15,HAK=3;
const hak=p=>HAK-(p.gun?.d===day()?p.gun.n:0);
// karşılıklı: oyuncu başına günde 3 puanlı yarış
const yarisHak=p=>HAK-(p.mac?.d===day()?p.mac.n:0);
const yarisHtml=p=>`<p class="hak"><b>${yarisHak(p)>0?`Bugün ${yarisHak(p)} puanlı yarışın kaldı.`:'Bugünkü puanlı yarışların bitti.'}</b> ${yarisHak(p)>0?'Sonrasında puansız yarışabilirsiniz.':'İstediğiniz kadar puansız yarışabilirsiniz. Yarın 3 yeni puanlı yarış açılır.'}</p>`;
// günlük seri: günün ilk bitirilen oyunu seriyi uzatır, bonus her gün 10 artar, 7. günden sonra 70 kalır
const seriSay=p=>p.seri?(p.seri.d>=day(-1)?p.seri.n:0):streak(p);
const seriBonus=n=>Math.min(n,7)*10;
const bugunGeldi=p=>p.seri?.d===day();
const seriEkle=p=>{if(bugunGeldi(p))return'';let n=0;if(p.seri)n=p.seri.d===day(-1)?p.seri.n:0;else while(p.log[day(-1-n)])n++;
  p.seri={d:day(),n:n+1};const b=seriBonus(n+1);p.pts+=b;p.log[day()]=(p.log[day()]||0)+b;save();return seriHtml(p,`${n+1}. gün bonusu: +${b} puan`,`Yarın da gel, +${seriBonus(n+2)} puan al.`)};
const GUNLER=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const seriHtml=(p,t,s)=>{const w=(new Date().getDay()+6)%7;return `<div class="seri7"><div class="yaz"><b>${t}</b><span>${s}</span></div><div class="gunler" role="img" aria-label="${seriSay(p)} gün üst üste">${GUNLER.map((g,i)=>`<span class="${i<=w&&p.log[day(i-w)]?'var':''}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12"/>${i<=w&&p.log[day(i-w)]?'<path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg>${g}</span>`).join('')}</div></div>`};

// oyuncu seviyesi: toplam puana göre, her seviye bir rozet
const SEVIYE=[[0,'Yeni yolcu'],[100,'Meraklı'],[250,'Okuyucu'],[500,'Öğrenci'],[1000,'Çalışkan'],[2000,'Bilgili'],[3500,'Usta'],[5500,'Rehber'],[8000,'Üstat'],[12000,'Hadis dostu']];
const lvl=p=>{const i=sonIndis(SEVIYE,s=>p.pts>=s[0]),nx=SEVIYE[i+1];return{n:i+1,name:SEVIYE[i][1],left:nx?nx[0]-p.pts:0,pct:nx?(p.pts-SEVIYE[i][0])/(nx[0]-SEVIYE[i][0])*100:100}};
const TON=['#43b8a5','#ffcb3d','#ff9a2e'];
const rozet=(n,off)=>`<svg class="rozet ${off?'off':''}" viewBox="-50 -50 100 100" role="img" aria-label="${n}. seviye rozeti"><g fill="${off?'var(--iz)':TON[n<4?0:n<8?1:2]}"><rect x="-33" y="-33" width="66" height="66" rx="9"/><rect x="-33" y="-33" width="66" height="66" rx="9" transform="rotate(45)"/></g><circle r="28" fill="${off?'var(--bg)':'#fff'}"/><text y="12" text-anchor="middle" fill="${off?'var(--mute)':'#16263d'}">${n}</text></svg>`;
// en çok oynanan konular: bu cihazdaki bütün oyuncuların turları
const populer=()=>TOPICS.map((x,i)=>({i,x,n:ortakKonu?(ortakKonu.find(k=>+k._id===i)?.n||0):S.players.reduce((s,p)=>s+(p.play?.[i]||0),0)})).filter(o=>o.n).sort((a,b)=>b.n-a.n);
const played=(p,t)=>{(p.play??={})[t]=(p.play[t]||0)+1;save();if(AG.acik)AG.konuArtir(t).catch(()=>{})};

// ---------- parçalar ----------
const ICON={bugun:'M4 11 12 4l8 7v9h-5v-6H9v6H4z',profil:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7',ogren:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',karsi:'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 2-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 6.500M17 14c3 .5 5 2.500 5 6',siralama:'M4 20v-7h5v7M9 20V5h6v15M15 20v-10h5v10M3 20h18'};
const NAMES={bugun:'Ana sayfa',ogren:'Öğren',siralama:'Sıralama',profil:'Profil'};
const svg=d=>`<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const back=`<button class="back" data-back aria-label="Geri">${svg('M15 5l-7 7 7 7')}</button>`;
const im=(id,c=id)=>`<svg class="${c}" aria-hidden="true"><use href="#${id}"/></svg>`;
const yildiz=im('yildiz'),kapat=k=>`<button class="back" ${k} aria-label="Çık">${svg('M6 6l12 12M18 6 6 18')}</button>`;
const tile=(m='iyi')=>im('f-'+m,'fener');
// konu simgeleri, TOPICS sırasıyla
const SIMGE=['M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z','M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.500 14q3.500 4 7 0M9 9.500v.01M15 9.500v.01','M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9','M4 11 12 4l8 7v9H4zM10 20v-6h4v6','M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 2-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17 14c3 .5 5 2.500 5 6','M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z','M19 15A8 8 0 1 1 10 4.500 6.500 6.500 0 0 0 19 15z','M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14','M12.0 3.0v.01M16.1 4.3v.01M18.7 7.8v.01M18.7 12.2v.01M16.1 15.7v.01M7.9 15.7v.01M5.3 12.2v.01M5.3 7.8v.01M7.9 4.3v.01M12 17v4M10.500 21h3','M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C8 7 7 3 9.500 3S12 7 12 7s0-4 2.500-4S16 7 12 7z','M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3M12 3v3','M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18'];
const text=(h,vur)=>{const i=vur?yer(h.q,h.w):-1;return `<p class="hadis ${h.q.length>150?'long':''}">“${i<0?esc(h.q):`${esc(h.q.slice(0,i))}<mark>${esc(h.w)}</mark>${esc(h.q.slice(i+h.w.length))}`}”</p>`};
const src=h=>`<p class="src">${esc(h.s)} · Riyâzü’s-sâlihîn ${h.n}</p>`;
const go=r=>{if(location.hash==='#'+r)route();else location.hash=r};
let act={};                       // ekrandaki düğmelerin işlevleri
let clock=0;
const show=(html,acts={},tab='')=>{clearInterval(clock);act=acts;app.className=html.startsWith('<div class="top q')?'soru':tab?'':'tam';app.innerHTML=html;scrollTo(0,0);
  $('#nav').innerHTML=tab?Object.keys(NAMES).map(k=>`<button data-go="${k}" ${k===tab?'aria-current="page"':''}><span>${svg(ICON[k])}</span>${NAMES[k]}</button>`).join(''):''};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.go)go(b.dataset.go);else if('back'in b.dataset)history.length>1?history.back():go('bugun');
  else if(b.dataset.a)act[b.dataset.a]?.(b.dataset.v,b)});

// ---------- oyuncu ----------
function oyuncu(){
  const add=()=>{const n=$('#ad').value.trim().slice(0,24);if(!n)return $('#ad').focus();
    if(S.players.some(p=>p.name.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr'))){$('#uyari').textContent='Bu ad kullanılıyor, başka bir ad yaz.';return}
    const p={id:Date.now().toString(36),name:n,pts:0,log:{},mem:{},best:{}};S.players.push(p);S.cur=p.id;save();go('bugun')};
  const first=!S.players.length;
  show(`<div class="tile">${tile()}<div class="cap"><h1>${first?'Hadis Yarışması':'Oyuncular'}</h1><p class="mute" style="margin-top:8px">${first?'Şıklı soruları bil, puan topla ve sıralamada yüksel.':'Aynı telefonda birlikte yarışabilirsiniz.'}</p></div></div>
  ${S.players.map(p=>`<button class="row" data-a="sec" data-v="${p.id}"><span class="num ${p.id===S.cur?'gold':''}">${esc([...p.name][0].toLocaleUpperCase('tr'))}</span><b>${esc(p.name)}</b><span class="mute">${p.pts} puan</span></button>`).join('')}
  <h2><label for="ad">${first?'Adın ne?':'Yeni oyuncu ekle'}</label></h2><input id="ad" maxlength="24" autocomplete="off" placeholder="Adını yaz"><p id="uyari" class="small" role="alert" style="color:var(--turuy);margin-top:6px"></p>${AG.acik?'<p class="small mute">Bu ad ve puanın sıralamada herkese görünür. İstersen takma ad yaz.</p>':''}
  <button class="go" data-a="add">${first?'Başla':'Ekle'}</button>`,
  {add,sec:v=>{S.cur=v;save();go('bugun')}});
  $('#ad').onkeydown=e=>{if(e.key==='Enter')add()};
}

// ---------- ana sayfa ----------
const gun=()=>{const l=HADITHS.filter(h=>h.z<=2);return l[Math.floor(new Date(day()+'T12:00').getTime()/864e5)%l.length]};
const mod=(r,cls,art,t,s)=>`<button class="mod ${cls}" data-go="${r}"><span class="res">${art}</span><b>${t}</b><span class="mute">${s}</span></button>`;
const nokta=p=>`<span class="nokta" aria-hidden="true">${[0,1,2].map(i=>i<HAK-hak(p)?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#0c7466" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500" fill="none" stroke="#fff" stroke-width="2.500"/></svg>').join('')}</span>`;
function bugun(){
  const p=me(),l=lvl(p),pop=populer().slice(0,3);
  show(`<button class="kim" data-go="profil">${rozet(l.n)}<span class="orta2"><b class="ad">${esc(p.name)}</b><span class="mute small">${l.name}</span><span class="bar"><i style="width:${l.pct}%"></i></span></span><span class="deger" role="img" aria-label="${seriSay(p)} günlük seri">${im('alev')}${seriSay(p)}</span><span class="deger" role="img" aria-label="${p.pts} puan">${yildiz}${p.pts}</span></button>
  <h1 class="gizli">Ana sayfa</h1><div id="surum" aria-live="polite"></div><div id="davetler" aria-live="polite"></div>
  ${window.YENI?`<div class="atla" style="margin:0 0 16px">${im('f-sevinc','fener')}<div style="flex:1"><b>Oyun yeni adresine taşındı</b><p class="small">Orada herkes sıfırdan başlıyor, sıralama ortak ve yarış sonuçları canlı.</p><a class="go" style="text-decoration:none;margin-top:10px" target="_blank" rel="noopener" href="${esc(window.YENI)}">Yeni adreste oyna</a></div></div>`:''}
  <button class="mod m1" data-go="tek"><span class="ic2"><span><b class="ad2">Tek başına</b><span class="ne">Karışık veya konulu</span>${nokta(p)}<span class="kac">${hak(p)>0?`Bugün ${hak(p)} puanlı turun var`:'Bugün alıştırma serbest'}</span></span>${im('f-iyi','fener')}</span><span class="oyna">Oyna</span></button>
  ${bugunGeldi(p)?seriHtml(p,`${seriSay(p)} günlük seri`,`Yarın +${seriBonus(seriSay(p)+1)} puan`):seriHtml(p,seriSay(p)?`${seriSay(p)} günlük serini sürdür`:'Günlük seriye başla',`Bugün oyna, +${seriBonus(seriSay(p)+1)} puan`)}
  <div class="ikili">${mod('karsi','m2','<svg width="112" height="76" aria-hidden="true"><use href="#kisiler"/></svg>','Karşılıklı','Arkadaşınla yarış')}
  ${mod('etkinlik','m4','<svg width="68" height="60" aria-hidden="true"><use href="#kupa"/></svg>','Etkinlikler',(n=>n?`${n} etkinlik açık, puanlar iki kat`:'Bugünküleri bitirdin')(etkinlikler().filter(e=>e.acik&&!p.etk?.[e.id]).length))}</div>
  <h2>Popüler konular</h2>${pop.length?`<div class="chips wrap">${pop.map(o=>`<button data-go="tur-${o.i+1}">${esc(o.x)}</button>`).join('')}<button data-go="populer">Tümü</button></div>`:'<p class="mute small">Oynadıkça en çok seçilen konular burada görünecek.</p>'}`,{dk:v=>{const d=davetL.find(x=>x._id===v);if(!d)return;const p=davetKim(d);if(p){S.cur=p.id;save()}AG.davetSil(v).catch(()=>{});davetL=davetL.filter(x=>x!==d);iki=true;go('cihaz-'+d.kod+SURUM)},ds:v=>{AG.davetSil(v).catch(()=>{});davetL=davetL.filter(x=>x._id!==v);davetCiz()},yenile:()=>{location.href=location.pathname+'?y='+surumVar}},'bugun');
  surumBak();davetCiz();davetBak();konuGetir().then(y=>{if(y&&$('#davetler'))bugun()});
}
// gelen davetler ana sayfada görünür, sayfa açıkken yarım dakikada bir bakılır
let davetL=[],davetT=0;
const davetYeni=d=>d.kimeOyuncu.endsWith('~'+SURUM),davetKim=d=>S.players.find(p=>d.kimeOyuncu.endsWith('_'+p.id+(davetYeni(d)?'~'+SURUM:'')));
// yeni sürüm çıktıysa ana sayfada haber verilir, süren oyun kesilmez
let surumT=0,surumVar=0;
const surumCiz=()=>{const e=$('#surum');if(e&&surumVar>SURUMNO)e.innerHTML=`<div class="atla" style="margin:0 0 16px">${im('f-sevinc','fener')}<div style="flex:1"><b>Oyunun yeni sürümü hazır</b><p class="small">Puanların olduğu gibi kalır.</p><button class="mavi" style="margin-top:8px" data-a="yenile">Yenile</button></div></div>`};
async function surumBak(){surumCiz();if(!/^http/.test(location.protocol)||!AG.acik||Date.now()-surumT<3e5)return;surumT=Date.now();try{const r=await fetch('surum.txt?'+surumT,{cache:'no-store'});if(r.ok){surumVar=parseInt(await r.text())||0;surumCiz()}}catch{}}
const davetCiz=()=>{const e=$('#davetler');if(e)e.innerHTML=davetL.map(d=>`<div class="atla" style="margin:0 0 16px">${im('f-sevinc','fener')}<div style="flex:1"><b>${esc(d.ad)} seni yarışa çağırıyor</b>${davetYeni(d)?'':'<p class="small">Oyunu eski sürümde. Sayfasını yenilesin ve seni yeniden davet etsin.</p>'}<div class="ekle">${davetYeni(d)?`<button class="mavi" data-a="dk" data-v="${esc(d._id)}">Katıl</button>`:''}<button class="pill" data-a="ds" data-v="${esc(d._id)}">Sil</button></div></div></div>`).join('')};
async function davetBak(){clearTimeout(davetT);if(!AG.acik||!$('#davetler'))return;if(!document.hidden)try{davetL=(await AG.davetler()).filter(d=>kodOku(d.kod)&&davetKim(d));davetCiz()}catch{}clearTimeout(davetT);davetT=setTimeout(davetBak,30000)}

// konu menüsü: karışık en üstte, altında konular
const konuMenu=(p,mix,list,go)=>`${mix}<div class="cats">${list.map(({i,x,n})=>{const r=rank(p,i);return `<button data-go="${go}${i+1}"><span class="sim">${svg(SIMGE[i])}</span><b>${esc(x)}</b><span class="mute small">${n?`${n} kez oynandı`:`${r.name} · ${r.x} puan`}</span><span class="bar"><i style="width:${r.pct}%"></i></span></button>`}).join('')}</div>`;
const ust=t=>`<div class="top">${back}<h1>${t}</h1></div>`;
const hakHtml=p=>`<p class="hak"><b>${hak(p)>0?`Bugün ${hak(p)} puanlı turun kaldı.`:'Bugünkü puanlı turların bitti.'}</b> ${hak(p)>0?'Sonrasında puansız alıştırma yapabilirsin.':'İstediğin kadar alıştırma yapabilirsin. Yarın 3 yeni puanlı tur açılır.'}</p>`;
function tek(){show(`${ust('Tek başına')}<p class="mute">Üç can, üç joker. Sorular kolaydan zora gider.</p>${hakHtml(me())}
  ${konuMenu(me(),`<button class="go red" data-go="tur-0">Karışık oyna</button>${yanlis(me()).length?`<button class="go line" data-go="tur-y">Yanlışlarını tekrar et (${Math.min(10,yanlis(me()).length)})</button>`:''}<h2>Konunu seç</h2>`,TOPICS.map((x,i)=>({x,i})),'tur-')}`,{},'bugun')}
function populerler(){const l=populer();
  show(`${ust('Popüler konular')}${l.length?`<p class="mute">${ortakKonu?'Herkesin en çok oynadığı konular':'Bu cihazda en çok oynanan konular'}</p>${konuMenu(me(),`<button class="go red" data-go="tur-p">Popülerlerden karışık oyna</button><h2>En çok oynananlar</h2>`,l,'tur-')}`
  :`<p class="mute" style="margin-top:4px">Henüz konu seçilerek oynanmadı. Oynadıkça en çok seçilen konular burada sıralanacak.</p><button class="go red" data-go="tek">Konu seçip oyna</button>`}`,{},'bugun')}

// ---------- profil ----------
function profil(){const p=me(),l=lvl(p),nx=SEVIYE[l.n];
  show(`<h1 style="padding-top:22px">Profil</h1><div class="kim">${rozet(l.n)}<span class="orta2"><b class="ad" style="display:block">${esc(p.name)}</b><span class="mute small">${l.n}. seviye · ${l.name}</span></span><button class="pill" data-go="oyuncu">Oyuncu değiştir</button></div>
  <div class="stats"><div><b>${p.pts}</b><span class="mute">puan</span></div><div><b>${p.right||0}</b><span class="mute">doğru cevap</span></div><div><b>${Object.keys(p.etk||{}).length}</b><span class="mute">etkinlik</span></div></div>
  <div class="bar" style="margin-top:18px"><i style="width:${l.pct}%"></i></div><p class="mute small" style="margin-top:6px">${nx?`${l.n+1}. seviye (${nx[1]}) için ${l.left} puan kaldı`:'En yüksek seviyedesin'}</p>
  <h2>Seviye rozetleri</h2><div class="rozetler">${SEVIYE.map(([x,n],i)=>`<div>${rozet(i+1,i>=l.n)}<b>${n}</b><span class="mute small">${x} puan</span></div>`).join('')}</div>
  <h2>Konu unvanları</h2>${TOPICS.map((x,i)=>{const r=rank(p,i);return `<div class="unvan"><span>${esc(x)}</span><b>${r.name}</b><div class="bar"><i style="width:${r.pct}%"></i></div></div>`}).join('')}`,{},'profil')}
// tur sonunda atlanan seviyeyi gösterir
const atladi=(p,once,ad)=>{const l=lvl(p);return l.n>once?`<div class="atla">${rozet(l.n)}<div><b>${ad?`${esc(p.name)} seviye atladı`:'Seviye atladın!'}</b><p>${l.n}. seviye: ${l.name} rozeti kazanıldı</p></div></div>`:''};

// ---------- öğren ----------
let filter='z1';
function ogren(){
  const p=me(),z=filter[0]==='z',v=+filter.slice(1),list=HADITHS.filter(h=>z?h.z===v:h.t===v);
  const n=list.filter(h=>p.mem[h.n]).length;
  show(`<h1 style="padding-top:24px">Öğren</h1><p class="mute">Çok bilinenden az bilinene ${HADITHS.length} hadis</p>
  <div class="day" style="margin-top:16px"><p class="small mute">Günün hadisi</p>${text(gun())}${src(gun())}<button class="go line" data-go="hadis-${gun().n}">Hadisi oku</button></div>
  ${due(p).length?`<button class="go line" data-go="ezber-${due(p)[0].n}">Tekrar zamanı gelen ${due(p).length} hadis</button>`:''}
  <div class="chips" role="group" aria-label="Seviye">${LEVELS.map((x,i)=>`<button data-a="f" data-v="z${i+1}" aria-pressed="${filter==='z'+(i+1)}">${i+1}. ${x}</button>`).join('')}</div>
  <div class="chips" role="group" aria-label="Konu" style="margin-top:4px">${TOPICS.map((x,i)=>`<button data-a="f" data-v="t${i}" aria-pressed="${filter==='t'+i}">${esc(x)}</button>`).join('')}</div>
  <h2>${z?`${v}. seviye: ${LEVELS[v-1]}`:esc(TOPICS[v])}</h2><p class="mute small">${list.length} hadisten ${n} tanesi ezberinde</p><div class="bar"><i style="width:${n/list.length*100}%"></i></div>
  ${list.map(h=>`<button class="row" data-go="hadis-${h.n}"><span class="num ${p.mem[h.n]?'gold':''}">${p.mem[h.n]?'✓':h.z}</span><p>${esc(h.q)}</p><span class="mute">${h.n}</span></button>`).join('')}`,
  {f:x=>{const s=[...document.querySelectorAll('.chips')].map(c=>c.scrollLeft);filter=x;const y=scrollY;ogren();scrollTo(0,y);document.querySelectorAll('.chips').forEach((c,i)=>c.scrollLeft=s[i])}},'ogren');
}
function hadis(n){
  const h=byNo(n);if(!h)return go('ogren');const p=me(),m=p.mem[n],i=HADITHS.indexOf(h),nx=HADITHS[i+1];
  show(`<div class="top">${back}<span class="mute">${h.z}. seviye · ${esc(TOPICS[h.t])}</span></div>
  <p class="mute" style="margin-bottom:12px">${esc(h.i)}</p>${text(h)}${src(h)}
  ${m?`<p class="small mute" style="margin-top:14px">Ezberinde. Sonraki tekrar: ${m.due<=day()?'bugün':m.due.split('-').reverse().join('.')}</p>`:''}
  <button class="go line" data-go="ezber-${n}">${m?'Tekrar et':'Ezberle'}</button>
  ${h.l.length?`<h2>Hadisten öğrendiklerimiz</h2><ol class="les">${h.l.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
  ${nx?`<button class="go line" data-a="n">Sonraki hadis</button>`:''}`,{n:()=>location.replace('#hadis-'+nx.n)});
}

// ---------- sıralama bulmacası (ezber ve yarışta ortak) ----------
const pieces=h=>{const w=h.q.split(/\s+/),k=Math.min(6,Math.max(4,Math.round(w.length/4))),o=[];for(let i=0;i<k;i++)o.push(w.slice(Math.round(i*w.length/k),Math.round((i+1)*w.length/k)).join(' '));return o};
const orderHtml=()=>`<div class="slot hadis long" id="line" aria-live="polite"></div><div class="parts" id="parts"></div>`;
function orderPlay(h,done){            // done(hatasız mı)
  const right=pieces(h);let mix=shuffle(right);if(mix.join()===right.join())mix.reverse();let at=0,miss=0;
  $('#parts').innerHTML=mix.map((x,i)=>`<button data-a="part" data-v="${i}">${esc(x)}</button>`).join('');
  act.part=(v,b)=>{if(at>=right.length)return;const l=$('#line');
    if(mix[v]===right[at]){at++;b.disabled=true;l.classList.remove('bad');l.textContent=right.slice(0,at).join(' ');if(at===right.length)done(miss===0)}
    else{miss++;l.classList.add('bad');setTimeout(()=>l.classList.remove('bad'),500)}};
}

// ---------- ezber ----------
function ezber(n){
  const h=byNo(n);if(!h)return go('ogren');const again=me().mem[n];let step=again?2:0;
  const TITLE=['Üç kez sesli oku','Eksik kelimeleri hatırla','Daha çok kelime gizli','Ezberden söyle','Parçaları sırala'];
  const draw=()=>{const words=h.q.split(/\s+/),hide=i=>step===1?i%3===2:step===2?i%3!==0:step===3?i>0:false;
    const head=`<div class="top">${back}<div class="bar"><i style="width:${(step+1)*20}%"></i></div></div><h1 style="margin-bottom:6px">${TITLE[step]}</h1>`;
    if(step<4)show(head+`<p class="mute" style="margin-bottom:20px">${step?'Takıldığın yerde kelimeye dokun, görünsün.':esc(h.i)}</p>
      <p class="hadis">“${words.map((w,i)=>hide(i)?`<button class="w hid" data-a="w" aria-label="Gizli kelime">${esc(w)}</button>`:esc(w)).join(' ')}”</p>${src(h)}
      ${step===3?`<div class="two"><button class="go line" data-a="hard">Zorlandım</button><button class="go" data-a="next">Söyledim</button></div>`:`<button class="go" data-a="next">Devam</button>`}`,
      {w:(_,b)=>{b.classList.remove('hid');b.removeAttribute('aria-label')},next:()=>{step++;draw()},hard:()=>{step=1;draw()}});
    else{show(head+`<p class="mute">Hadisin parçalarına doğru sırayla dokun.</p>`+orderHtml());orderPlay(h,finish)}};
  const finish=ok=>{const p=me(),m=p.mem[n],real=!m||m.due<=day();let got=0;
    if(real){got=m?5:20;const lv=m?(ok?Math.min(m.lv+1,GAPS.length-1):0):0;p.mem[n]={lv,due:day(GAPS[lv])};give(got)}
    const nx=due(p)[0];
    show(`<div class="tile">${tile('sevinc')}<div class="cap"><h1>${m?'Tekrar tamam':'Ezberine eklendi'}</h1><p class="mute" style="margin-top:8px">${got?`${got} puan kazandın. Bu hadisi ${GAPS[p.mem[n].lv]} gün sonra yeniden soracağım.`:'Bu hadisin tekrar günü henüz gelmedi, o yüzden puan eklenmedi.'}</p></div></div><div style="padding-top:22px">${text(h)}${src(h)}</div>
    ${nx?`<button class="go" data-a="nx">Sıradaki tekrar</button>`:`<button class="go" data-a="l">Başka hadis seç</button>`}<button class="go line" data-a="q">Yarışa geç</button>`,
    {nx:()=>location.replace('#ezber-'+nx.n),l:()=>location.replace('#ogren'),q:()=>location.replace('#bugun')})};
  draw();
}

// ---------- yarış ----------
const cut=h=>{const c=[...h.q.matchAll(/[,;:.!?]\s+/g)].map(m=>m.index+m[0].length).filter(i=>i>=18&&h.q.length-i>=12&&h.q.length-i<=120);
  if(!c.length)return null;const i=c.sort((a,b)=>Math.abs(a-h.q.length/2)-Math.abs(b-h.q.length/2))[0];return[h.q.slice(0,i).trim(),h.q.slice(i)]};
const low=s=>/^[a-zçğıöşüâîû‘(]/.test(s);
function make(h,type){
  if(type==='bilgi')return{h,type,ask:h.a[0],body:'',right:h.a[1],opts:shuffle(h.a.slice(1))};
  if(type==='son'&&cut(h)){const[a,b]=cut(h);
    const o=HADITHS.filter(x=>x.t!==h.t&&cut(x)).map(x=>cut(x)[1]).filter(x=>low(x)===low(b)).sort((x,y)=>Math.abs(x.length-b.length)-Math.abs(y.length-b.length));
    const d=shuffle([...new Set(o)].slice(0,10)).slice(0,3);if(d.length===3)return{h,type,ask:'Hadis nasıl devam ediyor?',body:`“${esc(a)} …`,right:b,opts:shuffle([b,...d])}}
  const i=yer(h.q,h.w);
  return{h,type:'bosluk',ask:'Boşluğa hangi kelime gelir?',body:`“${esc(h.q.slice(0,i))}<span class="gap" role="img" aria-label="boşluk"></span>${esc(h.q.slice(i+h.w.length))}”`,right:h.w,opts:shuffle([h.w,...h.d])}}
// kelimenin tek başına geçtiği ilk yer (eski Safari geriye bakan düzenli ifadeyi tanımaz)
function yer(q,w){for(let i=q.indexOf(w);i>=0;i=q.indexOf(w,i+1))if(!/[\p{L}’']$/u.test(q.slice(0,i))&&!/^\p{L}/u.test(q.slice(i+w.length)))return i;return -1}
// en az sorulmuş hadislerden rastgele seçer
const pick=(p,l,n)=>shuffle(l).sort((a,b)=>(p.seen?.[a.n]||0)-(p.seen?.[b.n]||0)).slice(0,n);
const KINDS=['bilgi','bilgi','bilgi','bosluk','son','bilgi','bosluk','son','bosluk','bilgi'];
// tek başına: günü gelen yanlışlar öne geçer (en çok üçte biri), yeni hadislerde kısalar önce gelir
const yanlis=p=>HADITHS.filter(h=>p.yan?.[h.n]&&p.yan[h.n].d<=day());
const boy=h=>h.q.length<=80?0:h.q.length<=130?1:2;
const pickTek=(p,l,n)=>{const y=shuffle(yanlis(p).filter(h=>l.includes(h))).slice(0,Math.ceil(n/3));
  return[...y,...shuffle(l.filter(h=>!y.includes(h))).sort((a,b)=>(p.seen?.[a.n]||0)-(p.seen?.[b.n]||0)||boy(a)-boy(b)).slice(0,n-y.length)]};
// yanlış bilinen hadis hemen, doğru bilinince 1 gün, sonra 3 gün sonra yeniden sorulur, üçüncü doğruda biter
const yanlisYaz=(p,n,ok)=>{const y=p.yan??={},x=y[n];if(!ok)y[n]={d:day(),a:0};else if(x&&x.d<=day()){if(x.a>=2)delete y[n];else y[n]={d:day(x.a?3:1),a:x.a+1}}};
const deal=hs=>{const k=[...shuffle(KINDS),...shuffle(KINDS)];return hs.map((h,i)=>make(h,k[i]))};
const seconds=q=>q.body.length>150?30:20;
const optHtml=q=>q.opts.map((o,i)=>`<button class="opt" data-a="o" data-v="${i}"><b>${'ABCD'[i]}</b> ${esc(o)}</button>`).join('');
// puan: satırda yazan değer, sure: süre halkası, seri: üst üste doğru sayısı
const qHtml=(q,k,{puan=PTS[q.h.z-1]+' puan',sure,seri,extra=''}={})=>`<div class="orta ${q.body?'uzun':''}">${sure&&!q.body?timeHtml:''}<h1>${esc(q.ask)}</h1>${q.body?`<p class="hadis ${q.h.q.length>130?'long':''}">${q.body}</p>`:''}<p class="degeri"><span>${LEVELS[q.h.z-1]}</span><span>${yildiz} ${puan}</span>${seri>1?`<em>${seri} üst üste</em>`:''}</p></div><div>${optHtml(q)}</div>${extra||'<div class="alt"></div>'}`;
const qUst=(q,k,n,sag,sure,cik='data-back')=>`<div class="top q">${kapat(cik)}<div class="bar" role="img" aria-label="Soru ${k+1} / ${n}"><i style="width:${k/n*100}%"></i></div>${sure&&q.body?timeHtml:''}${sag}</div>`;
const timeHtml=`<div class="time"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="33"/><circle id="tb" cx="38" cy="38" r="33" pathLength="100"/></svg><b id="ts" role="timer"></b></div>`;
// süre yalnız ekran açıkken işler
function countdown(sec,end){let left=sec*1000,t=performance.now();const paint=()=>{$('#tb').style.strokeDashoffset=100-left/sec/10;$('#ts').textContent=Math.ceil(left/1000);$('.time').classList.toggle('hot',left<=5000)};
  clearInterval(clock);paint();clock=setInterval(()=>{const n=performance.now();if(!document.hidden)left-=n-t;t=n;left=Math.max(0,left);paint();if(left<=0){clearInterval(clock);end()}},100)}
const credit=(p,q,n,ok)=>{yanlisYaz(p,q.h.n,ok);(p.seen??={})[q.h.n]=(p.seen[q.h.n]||0)+1;if(n){p.right=(p.right||0)+1;(p.cat??={})[q.h.t]=(p.cat[q.h.t]||0)+n;p.pts+=n;p.log[day()]=(p.log[day()]||0)+n}save()};

// tek kişilik tur: 3 can, 3 joker, süre, üst üste doğru ek puanı
function tur(c){const top=c==='p'?populer().slice(0,3).map(o=>o.i):null,tek=c==='y';c=top||tek?0:+c;const p=me();if(tek&&!yanlis(p).length)return location.replace('#tek');if(!(c>=0&&c<=TOPICS.length)||top&&!top.length)return location.replace('#bugun');const once=lvl(p).n,puanli=!tek&&hak(p)>0;let basladi=false;if(c)played(p,c-1);
  const hs=tek?shuffle(yanlis(p)).slice(0,10).sort((a,b)=>a.z-b.z):c?pickTek(p,HADITHS.filter(h=>h.t===c-1),TUR).sort((a,b)=>a.z-b.z):top?pickTek(p,HADITHS.filter(h=>top.includes(h.t)),TUR).sort((a,b)=>a.z-b.z):[1,2,3,4,5].flatMap(z=>pickTek(p,HADITHS.filter(h=>h.z===z),3));
  const qs=deal(hs);let k=0,ok=0,got=0,can=tek?10:3,seri=0,best=0,twice=false,locked=false;const jok={yari:1,cift:1,gec:1};
  const jokHtml=()=>`<div class="jok" role="group" aria-label="Jokerler">${[['yari','Yarı yarıya','½'],['cift','Çift cevap',svg('M3 13l4 4 8-10M12 16l1 1 8-10')],['gec','Soruyu geç',svg('M5 5l9 7-9 7zM19 5v14')]].map(([j,n,s])=>`<button data-a="j" data-v="${j}" ${jok[j]?'':'disabled'}><span aria-hidden="true">${s}</span><i style="font-style:normal">${n}</i></button>`).join('')}</div>`;
  const draw=()=>{const q=qs[k];twice=locked=false;
    show(`${qUst(q,k,qs.length,`<span class="can" role="img" aria-label="${can} can kaldı">${im('kalp')}${can}</span>`,true)}${qHtml(q,k,{sure:true,seri,extra:jokHtml(),...puanli?{}:{puan:'Alıştırma, puansız'}})}<div id="fb" aria-live="polite"></div>`,
    {o:answer,j:joker,next:()=>{k++;can&&k<qs.length?draw():end()}});countdown(seconds(q),()=>finish(false,-1))};
  const joker=(j,b)=>{if(locked||!jok[j])return;const q=qs[k];jok[j]=0;b.disabled=true;
    if(j==='yari')shuffle(q.opts.map((o,i)=>i).filter(i=>q.opts[i]!==q.right&&!document.querySelectorAll('.opt')[i].disabled)).slice(0,2).forEach(i=>document.querySelectorAll('.opt')[i].disabled=true);
    if(j==='cift'){twice=true;b.classList.add('on');b.lastChild.textContent='İki hakkın var'}
    if(j==='gec'){k++;k<qs.length?draw():end()}};
  const answer=(v,b)=>{if(locked)return;const good=qs[k].opts[v]===qs[k].right;if(!good&&twice){twice=false;b.classList.add('no');b.disabled=true;return}finish(good,+v)};
  const finish=(good,v)=>{locked=true;clearInterval(clock);const q=qs[k],w=puanli?PTS[q.h.z-1]:0;let plus=0;
    if(puanli&&!basladi){basladi=true;p.gun={d:day(),n:HAK-hak(p)+1}}
    document.querySelectorAll('.opt').forEach((b,i)=>{b.disabled=true;if(q.opts[i]===q.right){b.classList.add('ok');b.firstChild.innerHTML=svg('M5 12.500l5 5L19 7')}else if(i===v)b.classList.add('no')});document.querySelectorAll('.jok button').forEach(b=>b.disabled=true);
    if(good){ok++;seri++;best=Math.max(best,seri);plus=puanli&&seri>=3?5:0;got+=w+plus}else{seri=0;can--}
    credit(p,q,good?w+plus:0,good);const last=!can||k===qs.length-1;
    $('.can').lastChild.textContent=can;$('.top .bar i').style.width=(k+1)/qs.length*100+'%';app.classList.add('bitti');$('.top .time')?.remove();
    $('#fb').innerHTML=`<div class="fb ${good?'':'bad'}"><div class="bas">${im(good?'f-sevinc':'f-sonuk','fener')}<div><h2>${good?'Doğru bildin':v<0?'Süre doldu':'Bu sefer olmadı'}</h2><p>${good?puanli?`${yildiz} +${w} puan${plus?`, ${seri} üst üste için +${plus}`:''}`:'Alıştırma, puansız':`Doğrusu: ${esc(q.right)}`}</p></div></div><div class="ic">${text(q.h,1)}${q.h.c?`<p class="kisi">${esc(q.h.c)}</p>`:''}${src(q.h)}</div><button class="go" data-a="next">${last?'Sonucu gör':'Devam'}</button></div>`;
    $('#fb').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'end'})};
  const end=()=>{const r=c&&puanli?rank(p,c-1):null,gs=seriEkle(p);
    show(`<div class="tile">${tile(can?'sevinc':'iyi')}<div class="cap"><h1 style="font-size:20px;font-weight:600;letter-spacing:0">${can?puanli?'Turu tamamladın':'Alıştırmayı tamamladın':'Canların bitti'}</h1><p class="big">${puanli?`${yildiz}+${got} puan`:`${ok} doğru`}</p>${r?`<p class="mute">${esc(TOPICS[c-1])} unvanın: ${r.name}</p>`:''}</div></div>
    <div class="stats"><div><b>${ok} / ${k}</b><span class="mute">doğru</span></div><div><b>${best}</b><span class="mute">üst üste</span></div><div><b>${can}</b><span class="mute">can kaldı</span></div></div>${gs}${atladi(p,once)}${hakHtml(p)}
    ${yanlis(p).length?`<button class="go ${tek?'red':'line'}" data-a="y">Yanlışlarını tekrar et (${Math.min(10,yanlis(p).length)})</button>`:''}${tek?'':`<button class="go red" data-a="re">${hak(p)>0?'Yeniden oyna':'Alıştırma yap'}</button>`}<button class="go line" data-a="k">Konu seç</button><button class="go line" data-a="s">Sıralamaya bak</button>`,
    {y:()=>tur('y'),re:()=>tur(top?'p':c),k:()=>location.replace('#tek'),s:()=>location.replace('#siralama')})};
  draw();
}

// ---------- karşılıklı: aynı telefonda sırayla, herkese farklı ama aynı zorlukta 10 soru ----------
const SURUM='B',SURUMNO=2;
let sec=new Set(),konu=0,iki=false,kod='',ark='',bulunan=[];
// yarış kodu: konu harfi + dört rakam. Kod aynıysa sorular ve şık sırası da aynıdır.
const HARF='ABCDEFGHJKLMN';
// sondaki harf soru setinin sürümüdür: hadisler ya da soru seçimi değişince SURUM ve surum.txt birlikte artar
const kodOku=s=>{const m=String(s||'').toUpperCase().replace(/[\s-]/g,'').match(/^([A-HJ-N])(\d{4})([A-Z]?)$/);return m&&{kod:m[0],konu:HARF.indexOf(m[1]),no:+m[2],s:m[3]}};
const kodYap=(t,no)=>HARF[t]+String(no).padStart(4,'0')+SURUM;
// sunucudaki yer ayrı tutulur, eski sürümün aynı rakamlı yarışıyla karışmaz
const uzak=k=>{const c=kodOku(k);return c?.s?HARF[c.konu]+String((c.no+3571)%1e4).padStart(4,'0'):k};
const surumFark=c=>c.s===SURUM?'':c.s>SURUM?'Bu kod oyunun yeni sürümünden. Sayfanı yenile, sonra kodu yeniden yaz.':'Bu kod oyunun eski sürümünden. Arkadaşın sayfasını yenilesin ve yeni bir kod oluştursun.';
let kodUyari='';
function karsi(){setTimeout(()=>kodUyari='');
  [...sec].forEach(i=>S.players.some(p=>p.id===i)||sec.delete(i));if(!sec.size)sec.add(S.cur);
  const konular=`<h2>Konu</h2><div class="chips wrap">${['Karışık',...TOPICS].map((x,i)=>`<button data-a="k" data-v="${i}" aria-pressed="${konu===i}">${esc(x)}</button>`).join('')}</div>`;
  const redo=()=>{const y=scrollY;karsi();scrollTo(0,y)};
  const join=()=>{const c=kodOku($('#kod').value);if(!c){$('#uyari').textContent='Kod bir harf, dört rakam ve bir harften oluşur, örneğin A4827B.';return $('#kod').focus()}if(surumFark(c)){$('#uyari').textContent=surumFark(c);return}go('cihaz-'+c.kod)};
  show(`${ust('Karşılıklı')}
  <div class="chips wrap" role="group" aria-label="Kaç cihaz" style="margin-top:14px"><button data-a="m" data-v="" aria-pressed="${!iki}">Aynı cihazda</button><button data-a="m" data-v="1" aria-pressed="${iki}">İki ayrı cihazda</button></div>${yarisHtml(me())}
  ${iki?`<p class="mute">İkiniz de aynı kodla başlayın, aynı sorular gelsin.</p>
  ${me().sonY?`<h2>Son yarışın</h2><div id="kars">${karsiHtml(me().sonY)}</div>`:''}<h2><label for="kod">Arkadaşının yarış kodu varsa yaz</label></h2><input id="kod" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="A4827B"><p id="uyari" class="small" role="alert" style="color:var(--turuy);margin-top:6px">${esc(kodUyari)}</p><button class="go line" data-a="j">Koda katıl</button>
  <h2>Ya da sen yarış kur</h2>${kod?`<div class="day"><p>Yarış kodun</p><p class="big" id="kodum">${kod}</p><p class="mute" style="margin-top:8px">${konu?esc(TOPICS[konu-1]):'Karışık'}. Bu kodu arkadaşına gönder, sonra ikiniz de başlayın. Kod kabul edilmezse arkadaşın sayfasını yenilesin.</p><label for="davet" style="display:block;margin-top:14px">Arkadaşının adı</label><input id="davet" maxlength="24" autocomplete="off" placeholder="Adını yaz" value="${esc(ark)}">${AG.acik?'<button class="go line" data-a="da">Oyuncuyu bul ve davet et</button><div id="bulunan" aria-live="polite"></div>':''}<button class="go line" data-a="c">Daveti kopyala</button><p id="davetim" class="small mute" role="status" style="margin-top:8px"></p><button class="go red" data-a="s">Başla</button></div>`:''}${konular}<button class="go ${kod?'line':'red'}" data-a="y">${kod?'Yeni kod oluştur':'Kod oluştur'}</button>`
  :`<p class="mute">Cihazı elden ele verin. Herkese farklı, zorluğu aynı sorular gelir. Sonuç en sonda açıklanır.</p>
  <h2>Kimler yarışıyor?</h2><div class="chips wrap">${S.players.map(p=>`<button data-a="p" data-v="${p.id}" aria-pressed="${sec.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
  <label for="ark" style="display:block;margin-top:14px">Arkadaşının adını yaz, yarışa ekle</label><div class="ekle"><input id="ark" maxlength="24" autocomplete="off" placeholder="Arkadaşının adı"><button class="mavi" data-a="e">Ekle</button></div><p id="ekuyari" class="small" role="alert" style="color:var(--turuy)"></p>
  ${konular}
  <button class="go red" data-a="b" ${sec.size<2?'disabled':''}>${sec.size<2?'En az iki oyuncu seç':`${sec.size} kişiyle başla`}</button>`}`,
  {...me().sonY?karsiAct(me().sonY,karsi):{},m:v=>{iki=!!v;karsi()},e:()=>ekle(),
   da:async()=>{const e=$('#bulunan'),a=$('#davet').value.trim();if(!a)return $('#davet').focus();ark=a;e.innerHTML='<p class="mute" style="margin-top:10px">Aranıyor</p>';
     try{const ben=await AG.kim(me());bulunan=(await AG.ara(a.toLocaleLowerCase('tr'))).filter(x=>x._id!==ben);e.innerHTML=bulunan.length?bulunan.map((x,i)=>`<button class="row" data-a="dv" data-v="${i}"><span class="num">${lvl({pts:+x.puan||0}).n}</span><span><b>${esc(x.ad)}</b><br><span class="mute small">${+x.puan||0} puan</span></span><span class="pill" style="display:grid;place-items:center">Davet et</span></button>`).join(''):'<p style="margin-top:10px">Bu adla puan toplamış oyuncu yok. Daveti kopyalayıp gönderebilirsin.</p>'}catch{e.innerHTML='<p style="margin-top:10px">İnternete bağlanılamadı. Biraz sonra yeniden dene.</p>'}},
   dv:async(i,b)=>{const x=bulunan[i];b.disabled=true;try{await AG.davetEt(me().name,{uid:x.uid,_id:x._id+'~'+SURUM},kod.slice(0,5));b.lastElementChild.textContent='Gönderildi';if(x.v!==SURUM)b.insertAdjacentHTML('afterend',`<p class="small mute">${esc(x.ad)} daveti görmüyorsa sayfasını yenilesin.</p>`)}catch{b.disabled=false;b.lastElementChild.textContent='Yeniden dene'}},
   c:async()=>{ark=$('#davet').value.trim();const m=`${ark?ark+', ':''}${me().name} seni Hadis Yarışması’na davet ediyor. Karşılıklı > İki ayrı cihazda bölümüne şu kodu yaz: ${kod}. Kod kabul edilmezse sayfayı yenile.`;$('#davetim').textContent=(await kopyala(m)?'Kopyalandı: ':'')+m},p:v=>{sec.has(v)?sec.delete(v):sec.add(v);redo()},k:v=>{konu=+v;kod='';redo()},b:()=>go('mac'),
   y:()=>{kod=kodYap(konu,Math.random()*1e4|0);karsi();$('#kodum').scrollIntoView({block:'center'})},s:()=>go('cihaz-'+kod),j:join},'bugun');
  if(iki)canli(me().sonY,me());
  const ekle=()=>{const n=$('#ark').value.trim().slice(0,24);if(!n)return $('#ark').focus();let p=S.players.find(p=>p.name.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr'));
    if(!p){p={id:Date.now().toString(36),name:n,pts:0,log:{},mem:{},best:{}};S.players.push(p);save()}sec.add(p.id);redo()};
  if(!iki)$('#ark').onkeydown=e=>{if(e.key==='Enter')ekle()};
  if(iki)$('#kod').onkeydown=e=>{if(e.key==='Enter')join()};
}
const secili=()=>konu;
// sonuç kodu: puan, süre, doğru sayısı ve yarışa bağlı sağlama, beş harflik tek kodda
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const saglama=(v,k)=>[...k+v].reduce((h,c)=>(h*31+c.charCodeAt(0))%61,7);
const sonucKod=(o,k)=>{const v=((o.got/5)*512+Math.min(511,o.sn))*16+o.ok;let n=v*64+saglama(v,k),t='';for(let i=0;i<5;i++){t=ABC[n%32]+t;n=Math.floor(n/32)}return t};
const sonucOku=(m,k)=>{for(const t of (String(m).toUpperCase().match(/[A-Z0-9]+/g)||[]).reverse()){if(t.length!==5||[...t].some(c=>!ABC.includes(c)))continue;const n=[...t].reduce((a,c)=>a*32+ABC.indexOf(c),0),v=Math.floor(n/64),got=Math.floor(v/8192)*5;if(n%64===saglama(v,k)&&got<=300)return{got,sn:Math.floor(v/16)%512,ok:v%16}}return null};
const kopyala=async m=>{try{await navigator.clipboard.writeText(m);return true}catch{const t=document.createElement('textarea');t.value=m;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok}};
// kodlu yarışın karşılaştırması: arkadaşın sonucu girilince kazanan görünür
const karsiHtml=y=>{const p=me();
  if(AG.acik&&y.d?.length){const l=[{ad:p.name,ben:1,got:y.got,ok:y.ok,sn:y.sn},...y.d].sort((a,b)=>b.got-a.got||a.sn-b.sn),ayni=x=>x.got===l[0].got&&x.sn===l[0].sn,es=ayni(l[1]);
    return `<section class="etk" id="kazanan"><h2 style="font-size:23px;font-weight:800">${es?'Berabere':`${esc(l[0].ad)} kazandı`}</h2><p class="mute">Kod ${y.kod}${!es&&l[0].got===l[1].got?'. Puanlar eşit, kısa süren öne geçti.':''}</p>${l.map((x,i)=>`<div class="row"><span class="num ${ayni(x)?'gold':''}">${ayni(x)?1:i+1}</span><span><b>${esc(x.ad)}</b>${x.ben?' <span class="mute">(sen)</span>':''}<br><span class="mute small">${x.ok} doğru, ${dk(x.sn)}</span></span><b style="font-size:20px">${x.got}</b></div>`).join('')}</section>`}
  if(AG.acik&&!y.ra&&!y.hata)return `<section class="etk"><h2>Arkadaşın bekleniyor</h2><p>${y.gitti?'Sonucun gönderildi. Arkadaşın yarışı bitirince kazanan burada kendiliğinden görünecek.':'Sonucun gönderiliyor.'}</p><p class="mute small" style="margin-top:6px">Yarış kodu ${y.kod}</p></section>`;
  if(!y.ra)return `<section class="etk"><h2>Kazananı görün</h2>${AG.acik?'<p class="mute">İnternete bağlanılamadı. Bağlantı gelince sonuç kendiliğinden görünecek, beklemeden kodla da bakabilirsiniz.</p>':''}<p>1. Sonuç kodunu arkadaşına gönder.</p><p class="big">${sonucKod(y,y.kod)}</p><button class="go line" data-a="gonder">Sonucumu gönder</button><p id="gitti" class="small mute" role="status" style="margin-top:8px"></p>
  <label for="rakip" style="display:block;margin-top:14px">2. Arkadaşının sonuç kodunu yaz</label><input id="rakip" autocomplete="off" autocapitalize="characters" placeholder="Beş harflik kod"><p id="ruyari" class="small" role="alert" style="color:var(--turuy);margin-top:6px"></p><button class="go" data-a="karsila">Kazananı göster</button></section>`;
  const l=[{ad:p.name,...y},{...y.ra,ad:y.ra.ad||'Arkadaşın'}].sort((a,b)=>b.got-a.got||a.sn-b.sn),es=l[0].got===l[1].got&&l[0].sn===l[1].sn;
  return `<section class="etk" id="kazanan"><h2 style="font-size:23px;font-weight:800">${es?'Berabere':`${esc(l[0].ad)} kazandı`}</h2><p class="mute">Kod ${y.kod}${!es&&l[0].got===l[1].got?'. Puanlar eşit, kısa süren öne geçti.':''}</p>${l.map((x,i)=>`<div class="row"><span class="num ${i&&!es?'':'gold'}">${es?1:i+1}</span><span><b>${esc(x.ad)}</b><br><span class="mute small">${x.ok} doğru, ${dk(x.sn)}</span></span><b style="font-size:20px">${x.got}</b></div>`).join('')}</section>`};
// sonucu gönderir, sonra ekran açık kaldıkça diğer oyuncuların sonucuna bakar
let canliT=0;
async function canli(y,p){clearTimeout(canliT);if(!AG.acik||!y)return;const e0=$('#kars');if(!e0)return;
  const ciz=()=>{const e=$('#kars');if(e!==e0||me()!==p)return false;const v=$('#rakip')?.value,h=karsiHtml(y);if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;if(v&&$('#rakip'))$('#rakip').value=v}return true};
  try{if(!y.gitti){await AG.sonucYaz(uzak(y.kod),p,{got:y.got,ok:y.ok,sn:y.sn});y.gitti=1}
    const ben=await AG.kim(p);y.d=(await AG.sonuclar(uzak(y.kod))).filter(x=>x._id!==ben).map(x=>({ad:x.ad,got:+x.got||0,ok:+x.ok||0,sn:+x.sn||0}));delete y.hata}catch{if(!y.d?.length)y.hata=1}
  save();if(!ciz())return;clearTimeout(canliT);y.bak=(y.bak||0)+1;canliT=setTimeout(function bak(){if($('#kars')!==e0)return;if(document.hidden)return canliT=setTimeout(bak,4000);canli(y,p)},y.d?.length?15000:y.bak<60?4000:20000)}
const karsiAct=(y,yenile)=>({gonder:async()=>{const m=`${me().name} yarışı bitirdi: ${y.got} puan, ${y.ok} doğru. Yarış kodu ${y.kod}, sonuç kodu ${sonucKod(y,y.kod)}`;
    try{if(navigator.share){await navigator.share({text:m});return}}catch(e){if(e.name==='AbortError')return}
    const g=$('#gitti');const ok=await kopyala(m);if(g)g.textContent=(ok?'Kopyalandı, arkadaşına yapıştır: ':'Bunu arkadaşına yaz: ')+m},
  karsila:()=>{const m=$('#rakip').value,o=sonucOku(m,y.kod);if(!o){$('#ruyari').textContent=`Bu kod eksik ya da ${y.kod} yarışına ait değil.`;return $('#rakip').focus()}
    if(sonucKod(o,y.kod)===sonucKod(y,y.kod)&&!/yarışı bitirdi/.test(m)&&!confirmSame){confirmSame=true;$('#ruyari').textContent='Bu senin kendi kodun gibi görünüyor. Arkadaşının kodu gerçekten aynıysa bir daha bas.';return}
    confirmSame=false;const ad=m.match(/^\s*(.{1,24}?) yarışı bitirdi/);y.ra={...o,ad:ad?ad[1]:ark||''};save();yenile();$('#kazanan')?.scrollIntoView({block:'center'})}});
let confirmSame=false;
function cihaz(k){const c=kodOku(k);if(!c)return location.replace('#karsi');if(surumFark(c)){iki=true;kodUyari=surumFark(c);return location.replace('#karsi')}mac(c)}
function mac(c){                                  // c varsa iki cihazlı yarış: yalnız bu cihazdaki oyuncu oynar
  const ps=c?.kod?[me()]:S.players.filter(p=>sec.has(p.id));c=c?.kod?c:null;if(!c&&ps.length<2)return location.replace('#karsi');
  const konu=c?c.konu:secili(),from=p=>c?{}:p;     // kodlu yarışta kişinin geçmişi soruları etkilemez
  if(c)rnd=seeded(c.konu*10007+c.no);
  const pool=HADITHS.filter(h=>!konu||h.t===konu-1);
  // önce zorluk sırası belirlenir, sonra her sıraya her oyuncu için ayrı hadis çekilir
  const zs=konu?pick(from(ps[0]),pool,10).map(h=>h.z).sort():[1,1,2,2,3,3,4,4,5,5];
  const used={},sets=ps.map(()=>[]);            // used: hadis no -> bu yarışta sorulan soru türleri
  const kinds=KINDS;
  for(const z of zs){const turn=[];              // herkese yeni soru yetmiyorsa bu sıra atlanır
    for(const[i,p]of ps.entries()){
      const l=pick(from(p),pool.filter(h=>h.z===z&&!sets[i].some(q=>q.h===h)),99).sort((a,b)=>(used[a.n]?.length||0)-(used[b.n]?.length||0));let q;
      for(const h of l){q=shuffle(kinds).map(t=>make(h,t)).find(q=>!used[h.n]?.includes(q.type));if(q)break}
      if(!q)break;(used[q.h.n]??=[]).push(q.type);turn.push(q)}
    if(turn.length===ps.length)turn.forEach((q,i)=>sets[i].push(q))}
  rnd=Math.random;
  const res=ps.map(()=>({got:0,ok:0,ans:[],sn:0})),once=ps.map(p=>lvl(p).n);let t0=0;let who=0,k=0,busy=false;
  const hand=()=>show(`<div class="tile">${tile()}<div class="cap"><h1>${c?`Yarış kodu ${c.kod}`:`Sıra ${esc(ps[who].name)} oyuncusunda`}</h1><p class="mute" style="margin-top:8px">${sets[0].length} soru, her soruda süre var. ${c?`Konu: ${konu?esc(TOPICS[konu-1]):'Karışık'}. Arkadaşın da bu kodu girsin.`:'Diğerleri ekrana bakmasın.'}</p></div></div><button class="go red" data-a="b">Hazırım</button>`,{b:()=>{k=0;ask()}});
  const ask=()=>{const q=sets[who][k];busy=false;t0=performance.now();show(`${qUst(q,k,sets[0].length,`<span class="sag" style="display:block">${esc(ps[who].name)}</span>`,true)}${qHtml(q,k,{sure:true})}`,{o:v=>take(+v)});countdown(seconds(q),()=>take(-1))};
  const take=v=>{if(busy)return;busy=true;clearInterval(clock);const q=sets[who][k],good=v>=0&&q.opts[v]===q.right,n=good?PTS[q.h.z-1]:0,r=res[who];r.ans.push(good);r.sn+=(performance.now()-t0)/1000;r.ok+=good;r.got+=n;
    if(v>=0)document.querySelectorAll('.opt')[v].classList.add('sel');
    k++;clock=setTimeout(()=>{if(k<sets[0].length)ask();else if(++who<ps.length)hand();else end()},v<0?0:350)};
  const end=()=>{const again=c&&me().kod?.includes(c.kod);if(c&&!again){(me().kod??=[]).push(c.kod)}
    if(konu)played(me(),konu-1);
    const puanli=ps.map(p=>!again&&yarisHak(p)>0);if(!again)ps.forEach((p,i)=>{sets[i].forEach((q,j)=>credit(p,q,puanli[i]&&res[i].ans[j]?PTS[q.h.z-1]:0,res[i].ans[j]));if(puanli[i]){p.mac={d:day(),n:HAK-yarisHak(p)+1};save()}});
    const bitti=again?[]:ps.filter((p,i)=>!puanli[i]);
    const gs=ps.map(p=>{const h=seriEkle(p);return h&&!c?h.replace('<b>',`<b>${esc(p.name)}, `):h});
    if(c&&!(again&&me().sonY?.kod===c.kod)){me().sonY={kod:c.kod,got:res[0].got,ok:res[0].ok,sn:Math.min(511,Math.round(res[0].sn))};save()}esitleHemen().catch(()=>{});
    const o=ps.map((p,i)=>({p,...res[i]})).sort((a,b)=>b.got-a.got),top=o.filter(x=>x.got===o[0].got);
    show(`<div class="tile">${tile('sevinc')}<div class="cap">${c?`<h1 style="font-size:20px;font-weight:600">Yarışı bitirdin</h1><p class="big">${yildiz}${o[0].got} puan</p><p class="mute" style="margin-top:8px">${o[0].ok} doğru, ${dk(o[0].sn)}.${again?' Bu kodu daha önce oynadın. Karşılaştırmada ilk sonucun geçerli, toplam puanına ekleme yapılmadı.':''}</p>`:`<h1>${top.length>1?'Berabere':`${esc(o[0].p.name)} kazandı`}</h1>`}</div></div>${c?`<div id="kars">${karsiHtml(me().sonY)}</div>`:''}${bitti.length?`<p class="hak">${c?'Bugünkü 3 puanlı yarışın bitmişti':`${bitti.map(p=>esc(p.name)).join(', ')} için bugünkü 3 puanlı yarış bitmişti`}, bu yarış toplam puana eklenmedi.</p>`:''}${gs.join('')}${ps.map((p,i)=>atladi(p,once[i],!c)).join('')}
    ${c?'':o.map(x=>`<div class="row"><span class="num ${x.got===o[0].got&&x.got?'gold':''}">${o.findIndex(y=>y.got===x.got)+1}</span><span><b style="font-size:20px">${esc(x.p.name)}</b><br><span class="mute small">${x.ok} doğru</span></span><b style="font-size:20px">${x.got}</b></div>`).join('')}
    <button class="go red" data-a="re">Rövanş</button>${c?'<p class="mute small" style="margin-top:8px;text-align:center">İkiniz de Rövanş’a basın, yine aynı sorular gelir.</p>':''}<button class="go line" data-a="k">${c?'Başka yarış':'Oyuncu veya konu değiştir'}</button>
    ${ps.map((p,i)=>`<h2>${esc(p.name)}: sorular ve cevaplar</h2>${sets[i].map((q,j)=>`<div class="cevap"><p class="mute">${j+1}. ${esc(q.ask)}</p><p style="margin-bottom:10px"><b>${esc(q.right)}</b> <span class="small" style="color:var(${res[i].ans[j]?'--oky':'--turuy'})">${res[i].ans[j]?'bildi':'bilemedi'}</span></p>${text(q.h)}${src(q.h)}</div>`).join('')}`).join('')}`,
    {...c?karsiAct(me().sonY,()=>{$('#kars').innerHTML=karsiHtml(me().sonY)}):{},re:()=>c?location.replace('#cihaz-'+kodYap(c.konu,(c.no*7+1301)%10000)):mac(),k:()=>location.replace('#karsi')});if(c)canli(me().sonY,me())};
  hand();
}

// ---------- etkinlikler: tarihe göre açılır, sorular o dönem herkeste aynıdır, bir kez oynanır ----------
const kalan=son=>{const m=Math.max(1,Math.ceil((son-Date.now())/6e4)),g=Math.floor(m/1440),s=Math.floor(m%1440/60);return g?`${g} gün ${s} saat`:s?`${s} saat ${m%60} dakika`:`${m} dakika`};
const etkinlikler=()=>{const n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=n.getDate(),w=(n.getDay()+6)%7,gece=x=>new Date(y,m,d+x).getTime(),hafta=Math.round(Date.UTC(y,m,d-w)/6048e5),t=hafta%TOPICS.length;
  return[{id:'g'+day(),ad:'Günün yarışı',ne:'Her gün yenilenen 10 karışık soru',acik:true,son:gece(1),sec:p=>[1,2,3,4,5].flatMap(z=>pick(p,HADITHS.filter(h=>h.z===z),2))},
  {id:'h'+day(-w),ad:'Haftanın konusu: '+TOPICS[t],ne:'Bu haftanın konusundan sorular',acik:true,son:gece(7-w),sec:p=>pick(p,HADITHS.filter(h=>h.t===t),12).sort((a,b)=>a.z-b.z)},
  {id:'c'+day(),ad:'Cuma yarışı',ne:'Namaz ve zikir konularından 12 soru',acik:n.getDay()===5,son:n.getDay()===5?gece(1):gece((5-n.getDay()+7)%7),sec:p=>pick(p,HADITHS.filter(h=>[TOPICS.indexOf('Namaz ve temizlik'),TOPICS.indexOf('Zikir ve dua')].includes(h.t)),12).sort((a,b)=>a.z-b.z)}]};
const tohum=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261);
const dk=s=>s<60?`${Math.round(s)} saniye`:`${Math.floor(s/60)} dakika ${Math.round(s%60)} saniye`;
const etkSira=id=>S.players.filter(p=>p.etk?.[id]).sort((a,b)=>b.etk[id].got-a.etk[id].got||a.etk[id].sn-b.etk[id].sn);
function etkinlik(){const p=me();
  show(`${ust('Etkinlikler')}<p class="mute">Süre dolmadan katıl. Her etkinlik bir kez oynanır, puanlar iki kat. Soru başına süre yok ama eşit puanda hızlı bitiren öne geçer.</p>
  ${etkinlikler().map((e,i)=>{const r=p.etk?.[e.id],s=etkSira(e.id);return `<section class="etk ${e.acik?'':'kapali'}"><h2>${esc(e.ad)}</h2><p>${e.ne}</p><p class="kal">${e.acik?`Bitmesine ${kalan(e.son)}`:`Açılmasına ${kalan(e.son)}`}</p>
  ${r?`<p style="margin-top:10px"><b>Tamamladın:</b> ${r.ok} doğru, ${r.got} puan, ${dk(r.sn)}</p>${s.length>1?`<ol class="les" style="margin-top:8px">${s.map(x=>`<li>${esc(x.name)}: ${x.etk[e.id].got} puan</li>`).join('')}</ol>`:''}`:`<button class="go red" data-a="b" data-v="${i}" ${e.acik?'':'disabled'}>${e.acik?'Katıl':'Cuma günü açılır'}</button>`}</section>`}).join('')}`,
  {b:i=>etkOyna(etkinlikler()[i])},'bugun')}
function etkOyna(e){const p=me();if(!e.acik||p.etk?.[e.id])return etkinlik();const once=lvl(p).n;
  rnd=seeded(tohum(e.id));const qs=deal(e.sec({}));rnd=Math.random;let k=0,sn=0,t0=0,busy=false;const ans=[];
  const ask=()=>{const q=qs[k];busy=false;t0=performance.now();show(`${qUst(q,k,qs.length,`<span class="sag">${k+1} / ${qs.length}</span>`,false,'data-a="x"')}${qHtml(q,k,{puan:PTS[q.h.z-1]*2+' puan'})}`,{x:etkinlik,o:v=>{if(busy)return;busy=true;sn+=(performance.now()-t0)/1000;ans.push(q.opts[v]===q.right);document.querySelectorAll('.opt')[v].classList.add('sel');k++;clock=setTimeout(()=>k<qs.length?ask():end(),350)}})};
  const end=()=>{let got=0,ok=0;qs.forEach((q,i)=>{const n=ans[i]?PTS[q.h.z-1]*2:0;got+=n;ok+=ans[i];credit(p,q,n,ans[i])});(p.etk??={})[e.id]={ok,got,sn:Math.round(sn)};save();const gs=seriEkle(p);
    show(`<div class="tile">${tile('sevinc')}<div class="cap"><h1 style="font-size:20px;font-weight:600">Etkinliği bitirdin</h1><p class="big">${yildiz}+${got} puan</p><p class="mute" style="margin-top:8px">${esc(e.ad)}: ${qs.length} soruda ${ok} doğru, ${dk(sn)}.</p></div></div>${gs}${atladi(p,once)}
    <button class="go red" data-a="x">Etkinliklere dön</button><button class="go line" data-go="bugun">Ana sayfa</button>
    <h2>Sorular ve cevaplar</h2>${qs.map((q,j)=>`<div class="cevap"><p class="mute">${j+1}. ${esc(q.ask)}</p><p style="margin-bottom:10px"><b>${esc(q.right)}</b> <span class="small" style="color:var(${ans[j]?'--oky':'--turuy'})">${ans[j]?'bildin':'bilemedin'}</span></p>${text(q.h)}${src(q.h)}</div>`).join('')}`,{x:etkinlik})};
  ask()}

// ---------- sıralama ----------
let span='hafta';
let herkes=AG.acik,siraNo=0;
const siraSatir=l=>{let r=0,last=null;return l.map((x,i)=>{if(x.v!==last){r=i+1;last=x.v}return `<div class="row"><span class="num ${r===1&&x.v?'gold':''}">${r}</span><span><b style="font-size:17px">${esc(x.ad)}</b>${x.sen?' <span class="mute">(sen)</span>':''}<br><span class="mute small">${lvl({pts:x.puan}).n}. seviye, ${x.dogru} doğru cevap</span></span><b style="font-size:20px">${x.v}</b></div>`}).join('')};
function siralama(){const val=p=>span==='hafta'?week(p):span==='tum'?p.pts:p.cat?.[+span]||0,no=++siraNo;
  show(`<h1 style="padding-top:24px">Sıralama</h1>${AG.acik?`<div class="chips wrap" role="group" aria-label="Kimler" style="margin-top:14px"><button data-a="h" data-v="1" aria-pressed="${herkes}">Herkes</button><button data-a="h" data-v="" aria-pressed="${!herkes}">Bu cihaz</button></div>`:'<p class="mute">Bu telefondaki oyuncular arasında</p>'}
  <div class="chips" id="alan"><button data-a="s" data-v="hafta" aria-pressed="${span==='hafta'}">Bu hafta</button><button data-a="s" data-v="tum" aria-pressed="${span==='tum'}">Tüm zamanlar</button>${TOPICS.map((x,i)=>`<button data-a="s" data-v="${i}" aria-pressed="${span===String(i)}">${esc(x)}</button>`).join('')}</div>
  <div id="liste" aria-live="polite">${herkes?'<p class="mute" style="padding:18px 0">Yükleniyor</p>':siraSatir([...S.players].map(p=>({ad:p.name,v:val(p),puan:p.pts,dogru:p.right||0,sen:p.id===S.cur})).sort((a,b)=>b.v-a.v))}</div>
  <button class="go line" data-go="oyuncu">Oyuncu ekle</button>`,{s:v=>{const x=$('#alan').scrollLeft;span=v;siralama();$('#alan').scrollLeft=x},h:v=>{herkes=!!v;siralama()},t:()=>siralama()},'siralama');
  if(herkes)(async()=>{try{await esitleHemen();const alt=haftaNo()*1e6,ben=await AG.kim(me()),[l,n]=await Promise.all([span==='hafta'?AG.haftalik(alt):AG.sirala(span==='tum'?'puan':'k'+span),AG.say()]);
      if(no!==siraNo||!$('#liste'))return;const o=l.map(x=>({ad:x.ad,v:span==='hafta'?x.h-alt:+x[span==='tum'?'puan':'k'+span]||0,puan:+x.puan||0,dogru:+x.dogru||0,sen:x._id===ben})).filter(x=>x.v>0);
      $('#liste').innerHTML=`<p class="mute" style="margin-top:10px">Toplam ${n} oyuncu${o.length===100?', ilk 100 kişi':''}</p>`+(o.length?siraSatir(o):'<p style="padding:14px 0">Burada henüz puan toplayan yok. İlk sen ol.</p>')}
    catch{if(no===siraNo&&$('#liste'))$('#liste').innerHTML='<p style="padding:14px 0">İnternete bağlanılamadı.</p><button class="go" data-a="t">Yeniden dene</button>'}})()}

// ---------- yönlendirme ----------
const R={bugun,tek,etkinlik,populer:populerler,profil,ogren,karsi,cihaz,mac,siralama,oyuncu,hadis,ezber,tur};
const route=()=>{const[a,b]=location.hash.slice(1).split('-');if(!me())return oyuncu();(R[a]||bugun)(b)};
addEventListener('hashchange',route);route();esitle();
// sıfırlamadan önce ortak listeye yazılmış eski kayıtları siler
if(AG.acik)(async()=>{try{const e=JSON.parse(localStorage.getItem('hadis-yarismasi-v1'));if(!e?.players||e.silindi||!AG.uid)return;for(const p of e.players)if(p.iz)await AG.oyuncuSil(p);e.silindi=1;localStorage.setItem('hadis-yarismasi-v1',JSON.stringify(e))}catch{}})();
if(AG.acik)addEventListener('online',()=>esitle());
}
