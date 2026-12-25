'use strict';
const PWA_VERSION=16;
let swRegistration=null;
function updateLangAr(){try{return JSON.parse(localStorage.getItem('ad_lang')||'"de"')==='ar'}catch(e){return false}}
function showUpdateBanner(newVersion){
  if(document.getElementById('updateBanner'))return;
  const arLang=updateLangAr();
  const banner=document.createElement('div');
  banner.id='updateBanner';banner.className='update-banner';banner.setAttribute('role','alert');
  const text=document.createElement('span');
  text.textContent=arLang?('يتوفر تحديث جديد'+(newVersion?' (v'+newVersion+')':'')+'. مجاني كصدقة.'):('Ein neues Update ist verfügbar'+(newVersion?' (v'+newVersion+')':'')+'. Kostenlos als Sadaqa.');
  const btn=document.createElement('button');
  btn.type='button';btn.className='filled-btn';btn.textContent=arLang?'حدّث الآن':'Jetzt aktualisieren';
  btn.onclick=async()=>{
    btn.disabled=true;
    try{sessionStorage.setItem('ad_update_reload','1')}catch(e){}
    try{
      if(swRegistration){
        await swRegistration.update();
        if(swRegistration.waiting)swRegistration.waiting.postMessage({type:'SKIP_WAITING'});
      }
    }catch(e){}
    setTimeout(()=>location.reload(),600);
  };
  banner.append(text,btn);
  document.body.appendChild(banner);
}
async function checkForPwaUpdate(){
  try{
    const r=await fetch('update.json?ts='+Date.now(),{cache:'no-store'});
    if(r.ok){const u=await r.json();if(u&&Number(u.pwaVersion)>PWA_VERSION)showUpdateBanner(Number(u.pwaVersion));}
  }catch(e){}
  try{if(swRegistration)await swRegistration.update()}catch(e){}
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    let wanted=false;try{wanted=sessionStorage.getItem('ad_update_reload')==='1';sessionStorage.removeItem('ad_update_reload')}catch(e){}
    if(wanted)location.reload();
  });
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    swRegistration=reg;
    if(reg.waiting&&navigator.serviceWorker.controller)showUpdateBanner();
    reg.addEventListener('updatefound',()=>{
      const installing=reg.installing;if(!installing)return;
      installing.addEventListener('statechange',()=>{
        if(installing.state==='installed'&&navigator.serviceWorker.controller)showUpdateBanner();
      });
    });
    reg.update().catch(()=>{});
    checkForPwaUpdate();
  }).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkForPwaUpdate()});
}
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(typeof showInstallGuide==='function')showInstallGuide()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;const g=$('installGuide');if(g)g.hidden=true});
async function promptInstall(){if(!deferredInstall)return false;deferredInstall.prompt();const r=await deferredInstall.userChoice;deferredInstall=null;if(r&&r.outcome==='accepted'){const g=$('installGuide');if(g)g.hidden=true}return true}
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('ad_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ad_'+k,JSON.stringify(v))}catch(e){}}};
const S={
 lang:store.get('lang','de'),fontSize:store.get('fontSize',26),showTranslation:store.get('showTranslation',true),
 showTransliteration:store.get('showTransliteration',true),transliterationSize:store.get('transliterationSize',15),
 repeatOne:store.get('repeatOne',true),bookmarks:store.get('bookmarks',[]),memorizations:store.get('memorizations',{}),
 lastRead:store.get('lastRead',null),downloadedSurahs:store.get('downloadedSurahs',[]),
 prayer:store.get('prayer',{lat:52.52,lon:13.405,hasLocation:false,locationName:'',useGps:false,method:'MWL',hanafi:false,offsets:{FAJR:0,DHUHR:0,ASR:0,MAGHRIB:0,ISHA:0},adhanEnabled:false,adhanSound:'ADHAN',adhanPerPrayer:{FAJR:true,DHUHR:true,ASR:true,MAGHRIB:true,ISHA:true}}),
 tab:0,detail:null,adhkarOpen:false,learningOpen:false,iconOpen:false,iconPage:'HOME',
 searchQuery:'',searchResults:[],searchTotal:0,searching:false,memTab:0,adhkarSel:0,childMode:false,
 wuduIdx:0,salahIdx:0,qiblaMode:'KOMPASS',playing:null,isPlaying:false,buffering:false,playbackError:null,downloading:false
};
const ar=()=>S.lang==='ar';
const t=(de,arab)=>ar()?arab:de;
const bi=o=>o?(ar()?o.ar:o.de):'';
let SURAHS=[],ayahIndex=new Map();
const ICONS={
 home:'<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
 search:'<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="m12 17.27 6.18 3.73-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
 time:'<svg viewBox="0 0 24 24"><path d="M11.99 2a10 10 0 1 0 .01 20 10 10 0 0 0-.01-20zM12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5z"/></svg>',
 settings:'<svg viewBox="0 0 24 24"><path d="M19.14 12.94a7.07 7.07 0 0 0 0-1.88l2.03-1.58-1.93-3.35-2.39.96a7.03 7.03 0 0 0-1.62-.94L14.85 3h-3.87l-.38 2.15a7.03 7.03 0 0 0-1.62.94l-2.39-.96-1.93 3.35 2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58 1.93 3.35 2.39-.96c.5.38 1.03.7 1.62.94l.38 2.15h3.87l.38-2.15c.59-.24 1.13-.56 1.62-.94l2.39.96 1.93-3.35zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>',
 grid:'<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/></svg>',
 school:'<svg viewBox="0 0 24 24"><path d="M5 13.18v4L12 21l7-3.82v-4L12 17zM12 3 1 9l11 6 9-4.91V17h2V9z"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z"/></svg>',
 forward:'<svg viewBox="0 0 24 24"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
 volume:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6zm8-14v14h4V5z"/></svg>',
 heart:'<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg>',
 voice:'<svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11z"/></svg>',
 hand:'<svg viewBox="0 0 24 24"><path d="M23 5.5V20a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5.5A1.5 1.5 0 0 1 2.5 4h19A1.5 1.5 0 0 1 23 5.5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" transform="scale(.9) translate(1 1)"/></svg>',
 face:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-3.5 6A1.5 1.5 0 1 1 7 9.5 1.5 1.5 0 0 1 8.5 8zm7 0A1.5 1.5 0 1 1 14 9.5 1.5 1.5 0 0 1 15.5 8zM12 18a6 6 0 0 1-5-3h10a6 6 0 0 1-5 3z"/></svg>',
 air:'<svg viewBox="0 0 24 24"><path d="M14.5 17c0 1.65-1.35 3-3 3s-3-1.35-3-3h2c0 .55.45 1 1 1s1-.45 1-1-.45-1-1-1H2v-2h9.5c1.65 0 3 1.35 3 3zM19 6.5C19 4.57 17.43 3 15.5 3S12 4.57 12 6.5h2c0-.83.67-1.5 1.5-1.5S17 5.67 17 6.5 16.33 8 15.5 8H2v2h13.5C17.43 10 19 8.43 19 6.5zm-2 5.5H2v2h15c.83 0 1.5.67 1.5 1.5S17.83 17 17 17v2c1.93 0 3.5-1.57 3.5-3.5S18.93 12 17 12z"/></svg>',
 arm:'<svg viewBox="0 0 24 24"><path d="M20.57 14.86 22 13.43 20.57 12l-1.43 1.43L16 10.29V6h-4v4.29l-3.14 3.14L7.43 12 6 13.43l1.43 1.43L6 16.29V20h4v-3.71l2-2 2 2V20h4v-3.71z"/></svg>',
 waves:'<svg viewBox="0 0 24 24"><path d="M2 12c2-2.67 4-4 6-4s4 1.33 6 4 4 4 6 4 2-.67 2-2v-2c0 1.33-.67 2-2 2s-4-1.33-6-4-4-4-6-4-4 1.33-6 4zm0 6c2-2.67 4-4 6-4s4 1.33 6 4 4 4 6 4 2-.67 2-2v-2c0 1.33-.67 2-2 2s-4-1.33-6-4-4-4-6-4-4 1.33-6 4z" transform="translate(0 -2)"/></svg>',
 hearing:'<svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a3 3 0 0 0 6 0v-1c1.66-.31 3-1.65 3-3.5a3.5 3.5 0 0 0-7 0H8a4 4 0 0 1 8 0c0 .66-.19 1.27-.51 1.8.33.33.51.78.51 1.2V17a5 5 0 0 1-10 0v-.26C3.81 15.47 3 12.88 3 10a9 9 0 0 1 18 0c0 1.85-.57 3.58-1.54 5l-1.64-1.17A6.96 6.96 0 0 0 19 10a7 7 0 0 0-7-7z"/></svg>',
 walk:'<svg viewBox="0 0 24 24"><path d="M13.5 5.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6a2 2 0 0 0-1.7-1c-.3 0-.5.1-.8.1l-5.2 2.2v4.7h2V9.8z"/></svg>',
 drop:'<svg viewBox="0 0 24 24"><path d="M12 2s6 6.58 6 11a6 6 0 0 1-12 0c0-4.42 6-11 6-11z"/></svg>'
};
const WUDU_ICONS=['heart','voice','hand','face','air','face','arm','waves','hearing','walk','drop'];
function tabs(){return[t('Lesen','القراءة'),t('Suche','البحث'),t('Merken','الحفظ'),t('Gebet','الصلاة'),t('Adhkar','الأذكار'),t('Optionen','خيارات')]}
const TAB_ICONS=['home','search','star','time','book','settings'];
let pushState='unknown',pushMsg='',lastPushHash='';
function saveAll(){store.set('lang',S.lang);store.set('fontSize',S.fontSize);store.set('showTranslation',S.showTranslation);store.set('showTransliteration',S.showTransliteration);store.set('transliterationSize',S.transliterationSize);store.set('repeatOne',S.repeatOne);store.set('bookmarks',S.bookmarks);store.set('memorizations',S.memorizations);store.set('lastRead',S.lastRead);store.set('downloadedSurahs',S.downloadedSurahs);store.set('prayer',S.prayer);syncPushSettings()}
function ayahId(s,a){return s*1000+a}
function findAyah(id){return ayahIndex.get(id)}
function render(){
 const __sy=window.scrollY;
 document.documentElement.lang=S.lang;document.documentElement.dir=ar()?'rtl':'ltr';
 $('appTitle').textContent=t('Ad-Darain','الدارين');
 let sub;
 if(S.detail){const s=SURAHS.find(x=>x.n===S.detail);sub=s?(ar()?`سورة ${s.n} · ${s.ar}`:`Sure ${s.n} · ${s.en}`):''}
 else if(S.learningOpen)sub=t('Wudu lernen','تعلّم الوضوء');
 else if(S.adhkarOpen)sub=t('Adhkar','الأذكار');
 else if(S.iconOpen)sub=t('Bilder','الصور');
 else sub=tabs()[S.tab];
 $('appSubtitle').textContent=sub;
 const back=$('backBtn');
 const __backTo=S.detail?()=>{closeSurah();render()}:S.learningOpen?()=>{S.learningOpen=false;render()}:S.adhkarOpen?()=>{S.adhkarOpen=false;render()}:S.iconOpen?(S.iconPage!=='HOME'?()=>{S.iconPage='HOME';render()}:()=>{S.iconOpen=false;render()}):null;
 if(__backTo){back.hidden=false;back.innerHTML=ar()?ICONS.forward:ICONS.back;back.setAttribute('aria-label',t('Zurück','رجوع'));back.onclick=__backTo}
 else back.hidden=true;
 $('topActions').innerHTML=(!S.learningOpen&&!S.iconOpen)?
  `<button class="text-btn top-action" id="btnBilder" aria-label="${t('Bilder','الصور')}">${ICONS.grid}<span>${t('Bilder','الصور')}</span></button><button class="text-btn top-action" id="btnWudu" aria-label="${t('Wudu','الوضوء')}">${ICONS.school}<span>${t('Wudu','الوضوء')}</span></button>`:'';
 const bb=$('btnBilder'),bw=$('btnWudu');
 if(bb)bb.onclick=()=>{closeSurah();S.adhkarOpen=false;S.learningOpen=false;S.iconOpen=true;S.iconPage='HOME';render()};
 if(bw)bw.onclick=()=>{closeSurah();S.adhkarOpen=false;S.learningOpen=true;render()};
 const nav=$('bottomnav');
 nav.innerHTML=tabs().map((label,i)=>{
  const sel=S.tab===i&&!S.detail&&!S.adhkarOpen&&!S.learningOpen;
  return `<button class="nav-item${sel?' active':''}" data-tab="${i}"><span class="nav-icon">${ICONS[TAB_ICONS[i]]}</span><span>${esc(label)}</span></button>`}).join('');
 nav.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{closeSurah();S.adhkarOpen=false;S.learningOpen=false;S.iconOpen=false;S.tab=+b.dataset.tab;render();window.scrollTo(0,0)});
 const c=$('content');
 if(S.detail)c.innerHTML=viewReader();
 else if(S.iconOpen)c.innerHTML=viewIcon();
 else if(S.learningOpen)c.innerHTML=viewLearning();
 else if(S.adhkarOpen)c.innerHTML=viewAdhkar(true);
 else c.innerHTML=[viewRead,viewSearch,viewMemorize,viewPrayer,()=>viewAdhkar(false),viewSettings][S.tab]();
 bind();
 if(__sy)window.scrollTo(0,__sy);
}
function closeSurah(){stopAudio();S.detail=null}
function openSurah(n){S.detail=n;S.adhkarOpen=false;S.learningOpen=false;S.iconOpen=false;const s=SURAHS.find(x=>x.n===n);if(s&&s.ayahs[0]){S.lastRead={surah:n,ayah:s.ayahs[0].n};saveAll()}render();window.scrollTo(0,0)}

/* ---------- Lesen / Reader ---------- */
function viewRead(){
 if(!SURAHS.length)return '<div class="spinner"></div>';
 let h='<div class="list">';
 if(S.lastRead){const last=SURAHS.find(x=>x.n===S.lastRead.surah);
  if(last)h+=`<button class="card clickable pad" style="text-align:start" data-open="${last.n}"><div class="label-medium">${t('Weiterlesen','متابعة القراءة')}</div><div class="title-medium">${ar()?`سورة ${last.n} · ${esc(last.ar)}`:`Sure ${last.n} · ${esc(last.ar)}`}</div></button>`}
 h+=SURAHS.map(s=>`<button class="card clickable surah-row" data-open="${s.n}"><span class="surah-num">${s.n}</span><span class="surah-mid"><span class="surah-name">${esc(s.en)}</span><br><span class="surah-meta">${s.count} ${t('Verse','آية')} · ${s.rev==='Meccan'?t('Mekkanisch','مكية'):t('Medinensisch','مدنية')}</span></span><span class="surah-ar">${esc(s.ar)}</span></button>`).join('');
 return h+'</div>';
}
function viewReader(){
 const s=SURAHS.find(x=>x.n===S.detail);if(!s)return '<div class="spinner"></div>';
 const downloaded=S.downloadedSurahs.includes(s.n);
 let h=`<div class="reader-head"><button class="text-btn" id="readerBack">${t('‹ Zurück','‹ رجوع')}</button><span class="spacer"></span><span class="title-small">${ar()?`سورة ${s.n}`:`Sure ${s.n} · ${esc(s.en)}`}</span><span class="spacer"></span><span class="arabic" style="font-size:18px">${esc(s.ar)}</span></div>`;
 h+=`<div class="reader-tools"><button class="outline-btn" id="btnDownload" ${S.downloading||downloaded?'disabled':''}>${S.downloading?t('Lädt …','جارٍ التحميل …'):downloaded?t('✓ Offline verfügbar','✓ متاحة دون اتصال'):t('⬇ Sure laden','⬇ تحميل السورة')}</button><span style="flex:1"></span><button class="text-btn" id="btnRepeat">${S.repeatOne?t('↻ Ein Ayah: An','↻ تكرار آية: مفعّل'):t('↻ Ein Ayah: Aus','↻ تكرار آية: متوقف')}</button>${S.buffering?'<span class="spinner" style="width:18px;height:18px;margin:0"></span>':''}</div>`;
 if(S.playbackError)h+=`<div class="reader-tools"><span class="error" style="flex:1">${t('Fehler: ','خطأ: ')}${esc(S.playbackError)}</span><button class="text-btn" id="btnRetry">${t('Wiederholen','إعادة المحاولة')}</button></div>`;
 if(s.n!==1&&s.n!==9)h+=`<div class="bismillah" style="font-size:${S.fontSize-2}px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
 h+='<div class="list">'+s.ayahs.map(a=>{
  const id=ayahId(s.n,a.n),cur=S.playing===id,playing=cur&&S.isPlaying;
  const bm=S.bookmarks.includes(id),mem=!!S.memorizations[id];
  return `<div class="ayah-card${cur?' current':''}" id="ayah-${id}"><div class="ayah-top"><span class="ayah-badge">${a.n}</span><span style="flex:1"></span><button class="play-btn" data-play="${id}" aria-label="Play">${playing?ICONS.pause:ICONS.play}</button>${cur&&S.repeatOne?'<span style="font-size:20px">↻</span>':''}<button class="text-btn" data-memorize="${id}">${mem?t('✓ Merken','✓ محفوظة'):t('＋ Merken','＋ حفظ')}</button><button class="star-btn" data-bookmark="${id}">${bm?'★':'☆'}</button></div><div class="arabic" style="font-size:${S.fontSize}px;line-height:${S.fontSize*1.9}px;padding:6px 0">${esc(a.ar)}</div>${S.showTransliteration&&a.tr?`<div class="translit" style="font-size:${S.transliterationSize}px;line-height:${S.transliterationSize*1.5}px">${esc(a.tr)}</div>`:''}${S.showTranslation?`<div class="translation">${esc(a.de)}</div>`:''}</div>`}).join('')+'</div>';
 return h;
}
/* ---------- Suche ---------- */
function viewSearch(){
 let h=`<input class="search-field" id="searchInput" placeholder="${t('Nach arabisch oder Deutsch suchen','ابحث بالعربية أو الألمانية')}" value="${esc(S.searchQuery)}">`;
 if(S.searching)h+='<div class="spinner"></div>';
 else if(S.searchQuery.trim()&&!S.searchResults.length)h+=`<div class="center-box">${t('Keine Ergebnisse','لا توجد نتائج')}</div>`;
 else h+=`<div class="body-small" style="padding:0 16px 4px">${t(`${S.searchTotal} Ergebnis${S.searchTotal===1?'':'se'}${S.searchTotal>S.searchResults.length?` (erste ${S.searchResults.length} gezeigt)`:''}`,`${S.searchTotal} نتيجة${S.searchTotal>S.searchResults.length?` (تُعرض أول ${S.searchResults.length})`:''}`)}</div>`+'<div class="list">'+S.searchResults.map(r=>`<button class="card clickable pad" style="text-align:start" data-open="${r.surah}">${!ar()?`<div class="label-medium">Sure ${esc(r.en)}: Vers ${r.ayah} · ${r.rev==='Meccan'?'Mekkanisch':'Medinensisch'}</div>`:''}<div class="arabic label-medium">${esc(r.arName)}: الآية ${r.ayah} · ${r.rev==='Meccan'?'مكية':'مدنية'}</div><div class="arabic" style="font-size:22px;line-height:38px;padding-top:4px">${esc(r.ar)}</div><div class="body-medium" style="padding-top:6px">${esc(r.de)}</div></button>`).join('')+'</div>';
 return h;
}
function doSearch(q){
 S.searchQuery=q;
 if(!q.trim()){S.searchResults=[];S.searchTotal=0;render();focusSearch();return}
 S.searching=true;render();focusSearch();
 const norm=x=>x.replace(/[\u064B-\u0652\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').replace(/ة/g,'ه');
 const plain=norm(q).toLowerCase(),ql=q.toLowerCase();
 const out=[];let total=0;
 for(const s of SURAHS)for(const a of s.ayahs){
  const arPlain=norm(a.ar);
  if(a.ar.includes(q)||arPlain.includes(plain)||a.de.toLowerCase().includes(ql)){total++;if(out.length<200)out.push({surah:s.n,ayah:a.n,en:s.en,arName:s.ar,rev:s.rev,ar:a.ar,de:a.de})}
 }
 S.searchResults=out;S.searchTotal=total;S.searching=false;render();focusSearch();
}
function focusSearch(){const i=$('searchInput');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
/* ---------- Merken ---------- */
const STATUS={NEW:['Neu','جديد'],LEARNING:['Lernen','قيد الحفظ'],REVIEW:['Wiederholen','مراجعة'],MEMORIZED:['Gelernt','محفوظ']};
let revealed=new Set();
function viewMemorize(){
 const memIds=Object.keys(S.memorizations).map(Number);
 let h=`<div class="tabrow"><button data-memtab="0" class="${S.memTab===0?'active':''}">${t(`Üben (${memIds.length})`,`تدريب (${memIds.length})`)}</button><button data-memtab="1" class="${S.memTab===1?'active':''}">${t(`Lesezeichen (${S.bookmarks.length})`,`العلامات (${S.bookmarks.length})`)}</button></div>`;
 if(S.memTab===0){
  if(!memIds.length)h+=`<div class="center-box">${t('Noch keine Verse zum Merken.<br>Im Lesen-Tab auf „☆ Merken“ tippen.','لا توجد آيات للحفظ بعد.<br>اضغط على «☆ حفظ» في تبويب القراءة.')}</div>`;
  else h+='<div class="list">'+memIds.map(id=>{const a=findAyah(id);if(!a)return'';const m=S.memorizations[id];const rev=revealed.has(id);
   return `<div class="card pad"><div style="display:flex;align-items:center"><button class="label-medium" data-open="${a.surah}">${esc(a.en)} · ${a.ayah}</button><span style="flex:1"></span><button class="chip" data-status="${id}">${ar()?STATUS[m.status][1]:STATUS[m.status][0]}</button></div><div class="arabic" style="font-size:24px;line-height:43px;padding-top:6px">${esc(a.ar)}</div>${rev?`<div class="body-medium" style="padding-top:6px">${esc(a.de)}</div><div class="body-small" style="padding-top:4px">${t('Wiederholungen: '+m.repetitions,'مرات التكرار: '+m.repetitions)}</div>`:''}<div style="display:flex;align-items:center;gap:8px;padding-top:8px;flex-wrap:wrap"><button class="play-btn small" data-play="${id}">${S.playing===id&&S.isPlaying?ICONS.pause:ICONS.play}</button><button class="text-btn" data-reveal="${id}">${rev?t('Verbergen','إخفاء'):t('Aufdecken','إظهار')}</button><span style="flex:1"></span><button class="text-btn" data-reviewed="${id}:0">${t('Nicht gewusst','لم أتذكر')}</button><button class="text-btn" data-reviewed="${id}:1">${t('Gewusst','تذكرت')}</button></div></div>`}).join('')+'</div>';
 }else{
  if(!S.bookmarks.length)h+=`<div class="center-box">${t('Keine Lesezeichen gesetzt.','لا توجد علامات محفوظة.')}</div>`;
  else h+='<div class="list">'+S.bookmarks.map(id=>{const a=findAyah(id);if(!a)return'';
   return `<button class="card clickable pad" style="text-align:start" data-open="${a.surah}"><div class="label-medium">${esc(a.en)} · ${t('Vers '+a.ayah,'الآية '+a.ayah)}</div><div class="arabic" style="font-size:22px;line-height:40px;padding-top:6px">${esc(a.ar)}</div><div class="body-medium" style="padding-top:4px">${esc(a.de)}</div></button>`}).join('')+'</div>';
 }
 return h;
}
/* ---------- Adhkar ---------- */
function viewAdhkar(showBack){
 const lists=window.AD_DATA.adhkar,cur=lists[S.adhkarSel];
 let h=`<div style="display:flex;align-items:center;padding:4px 8px">${showBack?`<button class="icon-btn" id="adhkarBack">${ICONS.back}</button>`:''}<span class="title-medium">${esc(cur.title)}</span></div>`;
 h+=`<div style="padding:0 16px"><div class="segmented">${lists.map((l,i)=>`<button data-adhkar="${i}" class="${S.adhkarSel===i?'selected':''}">${esc(l.shortTitle)}</button>`).join('')}</div></div>`;
 h+='<div class="section">'+(cur.intro?`<div class="body-small">${esc(cur.intro)}</div>`:'')+
  cur.items.map(it=>`<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="arabic" style="font-size:24px;line-height:1.8">${esc(it.arabic).replace(/\n/g,'<br>')}</div><div class="body-medium">${esc(it.transliteration)}</div><div class="body-small">${esc(it.translation)}</div>${it.reference?`<div class="label-medium">${esc(it.reference)}</div>`:''}</div>`).join('')+
  `<hr class="divider"><div class="body-small">${esc(window.AD_DATA.adhkarAttribution)}</div></div>`;
 return h;
}

/* ---------- Gebet / Qibla ---------- */
const PRAYERS=[['FAJR','Fajr','الفجر'],['SHURUQ','Shuruq','الشروق'],['DHUHR','Dhuhr','الظهر'],['ASR','Asr','العصر'],['MAGHRIB','Maghrib','المغرب'],['ISHA','Isha','العشاء']];
const METHODS={MWL:{de:'Muslim World League (Europa, Standard)',ar:'رابطة العالم الإسلامي (أوروبا، افتراضي)',fajr:18,isha:17,adj:{DHUHR:1}},
 MASJID_BILAL:{de:'Masjid Bilal Saarbrücken (Fajr 18°, Isha 14°)',ar:'مسجد بلال ساربروكن (الفجر 18°، العشاء 14°)',fajr:18,isha:14},
 EGYPTIAN:{de:'Ägyptische Vermessung',ar:'الهيئة المصرية العامة للمساحة',fajr:19.5,isha:17.5,adj:{DHUHR:1}},
 KARACHI:{de:'Universität Karachi',ar:'جامعة كراتشي',fajr:18,isha:18,adj:{DHUHR:1}},
 UMM_AL_QURA:{de:'Umm al-Qura (Mekka)',ar:'أم القرى (مكة)',fajr:18.5,ishaInterval:90},
 DUBAI:{de:'Dubai',ar:'Dubai',fajr:18.2,isha:18.2,adj:{SHURUQ:-3,DHUHR:3,ASR:3,MAGHRIB:3}},
 KUWAIT:{de:'Kuwait',ar:'الكويت',fajr:18,isha:17.5},
 QATAR:{de:'Katar',ar:'قطر',fajr:18,ishaInterval:90},
 SINGAPORE:{de:'Singapur',ar:'سنغافورة',fajr:20,isha:18,adj:{DHUHR:1}},
 NORTH_AMERICA:{de:'ISNA (Nordamerika)',ar:'ISNA (أمريكا الشمالية)',fajr:15,isha:15,adj:{DHUHR:1}},
 MOON_SIGHTING:{de:'Moonsighting Committee',ar:'لجنة رؤية الهلال',fajr:18,isha:18,adj:{DHUHR:5,MAGHRIB:3}}};
const CITIES=[['Saarbrücken',49.2402,6.9969],['Berlin',52.52,13.405],['Hamburg',53.5511,9.9937],['München',48.1351,11.5820],['Köln',50.9375,6.9603],['Frankfurt',50.1109,8.6821]];
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
function qiblaDeg(lat,lon){const kLat=rad(21.4225),d=rad(39.8262-lon);return (deg(Math.atan2(Math.sin(d),Math.cos(rad(lat))*Math.tan(kLat)-Math.sin(rad(lat))*Math.cos(d)))+360)%360}
function sunPos(date,lat,lon){
 const jd=date.getTime()/864e5+2440587.5,T=(jd-2451545)/36525;
 const L0=(280.46646+T*(36000.76983+0.0003032*T))%360;
 const M=357.52911+T*(35999.05029-0.0001537*T);
 const e=0.016708634-T*(0.000042037+0.0000001267*T);
 const C=(1.914602-T*(0.004817+0.000014*T))*Math.sin(rad(M))+(0.019993-0.000101*T)*Math.sin(rad(2*M))+0.000289*Math.sin(rad(3*M));
 const omega=125.04-1934.136*T,lam=L0+C-0.00569-0.00478*Math.sin(rad(omega));
 const eps0=23+(26+(21.448-T*(46.815+T*(0.00059-T*0.001813)))/60)/60;
 const eps=eps0+0.00256*Math.cos(rad(omega));
 const decl=deg(Math.asin(Math.sin(rad(eps))*Math.sin(rad(lam))));
 const y=Math.tan(rad(eps/2))**2;
 const eot=4*deg(y*Math.sin(rad(2*L0))-2*e*Math.sin(rad(M))+4*e*y*Math.sin(rad(M))*Math.cos(rad(2*L0))-0.5*y*y*Math.sin(rad(4*L0))-1.25*e*e*Math.sin(rad(2*M)));
 const tz=-date.getTimezoneOffset()/60,noon=720-4*lon-eot+tz*60;
 return{decl,noon};
}
function hourAngleMin(lat,decl,angle){const c=(Math.sin(rad(angle))-Math.sin(rad(lat))*Math.sin(rad(decl)))/(Math.cos(rad(lat))*Math.cos(rad(decl)));return c<-1||c>1?null:deg(Math.acos(c))*4}
function prayerTimes(date){
 const p=S.prayer,m=METHODS[p.method]||METHODS.MWL,{decl,noon}=sunPos(date,p.lat,p.lon);
 const fajrA=hourAngleMin(p.lat,decl,-m.fajr),sunA=hourAngleMin(p.lat,decl,-0.833);
 const asrAlt=deg(Math.atan(1/((p.hanafi?2:1)+Math.tan(rad(Math.abs(p.lat-decl))))));
 const asrA=hourAngleMin(p.lat,decl,asrAlt);
 let isha;
 if(m.ishaInterval)isha=noon+sunA+m.ishaInterval;
 else{const ia=hourAngleMin(p.lat,decl,-m.isha);isha=ia===null?null:noon+ia}
 const base={FAJR:noon-fajrA,SHURUQ:noon-sunA,DHUHR:noon,ASR:noon+asrA,MAGHRIB:noon+sunA,ISHA:isha};
 const out={};
 for(const[k]of PRAYERS){const off=(k==='SHURUQ'?0:(p.offsets[k]||0))+((m.adj&&m.adj[k])||0);const mins=base[k]+off;
  const d=new Date(date);d.setHours(0,0,0,0);d.setMinutes(mins);out[k]=d}
 return out;
}
function hijri(date){
 const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate();
 const a=Math.floor((14-m)/12),y2=y+4800-a,m2=m+12*a-3;
 const jdn=d+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045;
 let l=jdn-1948440+10632;const n=Math.floor((l-1)/10631);l=l-10631*n+354;
 const j=Math.floor((10985-l)/5316)*Math.floor(50*l/17719)+Math.floor(l/5670)*Math.floor(43*l/15238);
 l=l-Math.floor((30-j)/15)*Math.floor(17719*j/50)-Math.floor(j/16)*Math.floor(15238*j/43)+29;
 const month=Math.floor(24*l/709),day=l-Math.floor(709*month/24),year=30*n+j-30;
 const de=['Muharram','Safar','Rabi al-awwal','Rabi al-thani','Jumada al-ula','Jumada al-akhira','Rajab',"Sha'ban",'Ramadan','Shawwal','Dhu al-qida','Dhu al-hijja'];
 const arb=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
 return ar()?`${day} ${arb[month-1]} ${year} هـ`:`${day}. ${de[month-1]} ${year}`;
}
function fmtTime(d){return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function fmtDur(ms){const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;
 return h>0?`${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}
let gpsMessage='';
function nextPrayer(){
 const now=new Date(),today=prayerTimes(now);
 for(const[k,de,arb]of PRAYERS){if(k==='SHURUQ')continue;if(today[k]>now)return{name:k,label:ar()?arb:de,time:today[k]}}
 const tm=new Date(now);tm.setDate(tm.getDate()+1);const t2=prayerTimes(tm);
 return{name:'FAJR',label:ar()?'الفجر':'Fajr',time:t2.FAJR};
}
function viewPrayer(){
 const p=S.prayer;let h='<div class="section">';
 if(!p.hasLocation)h+=`<div class="error-card"><div class="title-medium" style="font-weight:700">${t('Standort fehlt – Zeiten nicht für deinen Ort','الموقع غير محدد – المواقيت ليست لموقعك')}</div><div class="body-medium">${t('Aktuell ist nur der Standardort Berlin hinterlegt. Die angezeigten Zeiten gelten nicht für deinen Standort und werden deshalb nicht als deine Gebetszeiten dargestellt.','الموقع الافتراضي هو برلين فقط. المواقيت المعروضة لا تنطبق على موقعك ولذلك لا تُعرض كمواقيت صلاتك.')}</div><div><button class="filled-btn" id="btnLocateNow">${t('Standort jetzt ermitteln','تحديد الموقع الآن')}</button></div>${gpsMessage?`<div class="body-small">${esc(gpsMessage)}</div>`:''}<div class="body-small">${t('Oder weiter unten bei „Standort“ direkt Saarbrücken auswählen.','أو اختر زاربروكين مباشرة من قسم «الموقع» أدناه.')}</div></div>`;
 const nx=p.hasLocation?nextPrayer():null;
 h+=`<div class="card pad" style="display:flex;flex-direction:column;gap:4px"><div class="label-medium">${t('Heute','اليوم')}</div><div class="title-medium" style="font-weight:600">${hijri(new Date())}</div>${!p.hasLocation?`<div class="body-large">${t('Nächstes Gebet: bitte zuerst Standort übernehmen.','الصلاة القادمة: حدد موقعك أولًا.')}</div>`:nx?`<div class="body-large" id="nextPrayer">${t(`Nächstes Gebet: ${nx.label} in ${fmtDur(nx.time-new Date())}`,`الصلاة القادمة: ${nx.label} بعد ${fmtDur(nx.time-new Date())}`)}</div>`:`<div class="body-medium">${t('Keine Gebetszeit verfügbar.','لا يوجد وقت صلاة متاح.')}</div>`}</div>`;
 h+=`<div><div class="title-medium">${t('Gebetszeiten','مواقيت الصلاة')}</div>`;
 if(!p.hasLocation)h+=`<div class="body-small">${t('Noch kein Standort übernommen. Die Zeiten für den Standardort Berlin werden hier bewusst nicht als deine Zeiten angezeigt.','لم يتم اعتماد موقع بعد. مواقيت الموقع الافتراضي برلين لا تُعرض هنا كمواقيتك.')}</div>`;
 else{const times=prayerTimes(new Date());
  h+=PRAYERS.map(([k,de,arb])=>`<div class="prayer-row${nx&&nx.name===k?' next':''}"><span>${ar()?arb:de}</span><span>${fmtTime(times[k])}</span></div>`).join('')}
 h+='</div><hr class="divider">';
 h+=`<div class="title-medium">${t('Qibla','القبلة')}</div><div class="body-small">${t('Richtung nach Mekka, berechnet aus deinem Standort – ohne Internet.','اتجاه مكة المحسوب من موقعك – دون إنترنت.')}</div>`;
 if(!p.hasLocation)h+=`<div class="error-card"><div class="title-small" style="font-weight:700">${t('Standort ist noch der Standard (Berlin).','الموقع لا يزال الافتراضي (برلين).')}</div><div class="body-small">${t('Der Qibla-Winkel ist erst mit deinem eigenen Standort korrekt. Bitte GPS-Standort übernehmen (oder unten manuell eingeben).','زاوية القبلة دقيقة فقط مع موقعك الحقيقي. يرجى استخدام موقع GPS (أو الإدخال يدويًا أدناه).')}</div><div><button class="outline-btn" data-gps="1">${t('GPS-Standort übernehmen','استخدام موقع GPS')}</button></div></div>`;
 h+=viewQibla();
 h+='<hr class="divider">';
 /* Standort */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Standort','الموقع')}</div><div class="body-small">${p.hasLocation?t(`Aktuell: ${p.locationName||'Standort'} (${p.lat.toFixed(4).replace('.',',')}, ${p.lon.toFixed(4).replace('.',',')})`,`الحالي: ${p.locationName||'الموقع'} (${p.lat.toFixed(4)}, ${p.lon.toFixed(4)})`):t('Noch kein Standort gewählt. Standard: Berlin.','لم يتم اختيار موقع بعد. الافتراضي: برلين.')}</div><div><button class="outline-btn" data-gps="1">${t('Standort per GPS','الموقع عبر GPS')}</button></div>${gpsMessage?`<div class="error">${esc(gpsMessage)}</div>`:''}<div class="body-small">${t('Schnellauswahl:','اختيار سريع:')}</div><div class="chip-row">${CITIES.map((c,i)=>`<button class="chip" data-city="${i}">${c[0]}</button>`).join('')}</div><div class="body-small">${t('Oder manuell:','أو يدويًا:')}</div><div class="field-wrap"><label>${t('Ortsname (optional)','اسم المكان (اختياري)')}</label><input class="field" id="locName" value="${esc(p.locationName)}"></div><div style="display:flex;gap:8px"><div class="field-wrap" style="flex:1"><label>${t('Breite','خط العرض')}</label><input class="field" id="locLat" value="${p.lat}"></div><div class="field-wrap" style="flex:1"><label>${t('Länge','خط الطول')}</label><input class="field" id="locLon" value="${p.lon}"></div></div><div class="error" id="locError"></div><div><button class="filled-btn" id="btnManualLoc">${t('Standort übernehmen','اعتماد الموقع')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Berechnung */
 const m=METHODS[p.method];
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Berechnung','طريقة الحساب')}</div><div><select class="field" id="methodSel">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${p.method===k?'selected':''}>${ar()?v.ar:v.de}</option>`).join('')}</select></div><div class="body-small">${p.method==='MASJID_BILAL'?t('Fajr 18°, Isha 14°','الفجر 18°، العشاء 14°'):t('Winkel aus gewählter Methode','الزوايا حسب الطريقة المختارة')} · ${t('Asr: '+(p.hanafi?'Hanafi':"Standard (Shafi'i)"),'العصر: '+(p.hanafi?'الحنفي':'الشافعي'))}</div>${p.method==='MASJID_BILAL'?`<div class="body-small">${t('Dieses Preset ist nur eine Berechnungsmethode: Fajr 18°, Isha 14°, Asr Standard +1 Minute, Maghrib +2 Minuten, sonst 0. Der Standort bleibt der aktuell gewählte (GPS oder manuell); die Zeiten werden für Ort und Datum neu und offline berechnet.','هذه الطريقة للحساب فقط: الفجر 18°، العشاء 14°، العصر الشافعي +1 دقيقة، المغرب +2 دقيقتان، وما عدا ذلك 0. يبقى الموقع الحالي (GPS أو يدويًا) كما هو؛ وتُحسب المواقيت من جديد للمكان والتاريخ دون اتصال.')}</div>`:''}<div class="body-small">${t('Asr-Madhhab','مذهب العصر')}</div><div class="chip-row"><button class="chip${!p.hanafi?' selected':''}" data-hanafi="0">${t("Standard (Shafi'i)",'الشافعي')}</button><button class="chip${p.hanafi?' selected':''}" data-hanafi="1">${t('Hanafi','الحنفي')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Korrektur */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Minuten-Korrektur','تعديل الدقائق')}</div><div class="body-small">${t('Optional pro Gebet, Bereich −30 bis +30 Minuten. Standard 0. Die Zeiten werden aus Methode, Standort, Datum und Madhhab berechnet; Korrekturen verschieben nur das jeweilige Ergebnis.','اختياري لكل صلاة، من −30 إلى +30 دقيقة. الافتراضي 0. تُحسب المواقيت من الطريقة والموقع والتاريخ والمذهب؛ والتعديلات تغيّر النتيجة لكل صلاة فقط.')}</div>${PRAYERS.filter(([k])=>k!=='SHURUQ').map(([k,de,arb])=>{const v=p.offsets[k]||0;return `<div style="display:flex;align-items:center;gap:8px"><span style="flex:1">${ar()?arb:de}</span><button class="outline-btn" data-offset="${k}:-1" ${v<=-30?'disabled':''}>−</button><span style="width:44px;text-align:center">${v>0?'+'+v:v}</span><button class="outline-btn" data-offset="${k}:1" ${v>=30?'disabled':''}>+</button></div>`}).join('')}<div><button class="text-btn" id="btnResetOffsets">${t('Korrekturen zurücksetzen','إعادة التعديلات إلى الصفر')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Adhan */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Adhan und Alarme','الأذان والتنبيهات')}</div><div class="switch-row"><div class="grow"><div>${t('Adhan zur Gebetszeit','الأذان عند وقت الصلاة')}</div><div class="body-small">${t('Benachrichtigung mit Azan oder Piepton, offline.','إشعار مع الأذان أو نغمة قصيرة، دون اتصال.')}</div><div class="body-small">${t('Bei geöffneter App spielt der Adhan direkt. Bei geschlossener App kommt eine Push-Benachrichtigung: antippen, dann öffnet sich die App und der Adhan spielt. Automatisch wie Android geht auf dem iPhone nicht.','عند فتح التطبيق يعمل الأذان مباشرة. وعند إغلاقه يصلك إشعار: اضغط عليه فيفتح التطبيق ويعمل الأذان. التشغيل التلقائي مثل أندرويد غير ممكن على آيفون.')}</div></div>${switchHtml('adhanEnabled',p.adhanEnabled)}</div>`;
 if(p.adhanEnabled){
  h+=`<div>${t('Ton zur Gebetszeit','الصوت عند وقت الصلاة')}</div><div class="chip-row"><button class="chip${p.adhanSound==='ADHAN'?' selected':''}" data-sound="ADHAN">${t('Azan','الأذان')}</button><button class="chip${p.adhanSound==='BEEP'?' selected':''}" data-sound="BEEP">${t('Piepton','نغمة قصيرة')}</button></div>${p.adhanSound==='BEEP'?`<div class="body-small">${t('Kurzer, dezenter Piepton statt des Adhan.','نغمة قصيرة وهادئة بدلًا من الأذان.')}</div>`:''}`;
  h+=PRAYERS.filter(([k])=>k!=='SHURUQ').map(([k,de,arb])=>`<div class="switch-row"><span class="grow">${ar()?arb:de}</span>${switchHtml('adhan_'+k,p.adhanPerPrayer[k]!==false)}</div>`).join('');
  if(!p.hasLocation)h+=`<div class="error">${t('Bitte zuerst einen Standort wählen, damit Alarme geplant werden.','اختر موقعًا أولًا لجدولة التنبيهات.')}</div>`;
 }
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Push-Benachrichtigung bei geschlossener App','إشعارات عند إغلاق التطبيق')}</div><div class="body-small">${t('Zur Gebetszeit kommt eine Nachricht aufs Handy. Antippen öffnet Ad-Darain und spielt den Adhan. Voraussetzung iPhone/iPad: App über „Zum Home-Bildschirm“ installiert, iOS 16.4 oder neuer.','عند وقت الصلاة تصلك رسالة إلى الهاتف. اضغط عليها فيفتح الدارين ويعمل الأذان. شرط آيفون/آيباد: تثبيت التطبيق عبر «إضافة إلى الشاشة الرئيسية» وiOS 16.4 أو أحدث.')}</div><div class="body-small" id="pushStatus">${esc(pushStatusText())}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="filled-btn" id="btnPushOn">${t('Push einschalten','تشغيل الإشعارات')}</button><button class="outline-btn" id="btnPushTest">${t('Test senden','إرسال تجريبي')}</button><button class="outline-btn" id="btnPushOff">${t('Push ausschalten','إيقاف الإشعارات')}</button></div><div class="body-small">${t('Datenschutz: Für Push werden nur dein gerundeter Standort (ca. 100 m), Methode, Zeiten-Einstellung, Sprache und die technische Push-Adresse deines Geräts auf dem Server von intrasaar.de gespeichert. Kein Name, keine Werbung. Mit „Push ausschalten“ wird alles auf dem Server gelöscht.','الخصوصية: تُحفظ للإشعارات فقط موقعك التقريبي (نحو 100 متر) والطريقة وإعدادات المواقيت واللغة والعنوان التقني لجهازك على خادم intrasaar.de. لا اسم ولا إعلانات. وبزر «إيقاف الإشعارات» يُحذف كل شيء من الخادم.')}</div></div>`;
 h+='</div><hr class="divider">';
 h+=`<div class="title-medium">${t('Adhkar','الأذكار')}</div><div class="body-small">${t('Morgen- und Abend-Adhkar, offline lesbar.','أذكار الصباح والمساء، تُقرأ دون اتصال.')}</div><div><button class="outline-btn" id="btnOpenAdhkar">${t('Adhkar öffnen','فتح الأذكار')}</button></div><hr class="divider">`;
 h+=`<div class="body-small">${t('Gebetszeiten & Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz, github.com/batoulapps/adhan-java). Berechnung rein lokal auf dem Gerät, ohne Netz.','مواقيت الصلاة والقبلة: مكتبة Adhan من Batoul Apps (رخصة MIT، github.com/batoulapps/adhan-java). الحساب يتم محليًا على الجهاز دون إنترنت.')}</div><div class="body-small">${t('Adhan-Audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0 (Public Domain).','صوت الأذان: «The Adhan – Muslim Call to Prayer – Aaqib Azeez»، ويكيميديا كومنز، CC0 1.0 (ملكية عامة).')}</div>`;
 return h+'</div>';
}
function switchHtml(id,checked){return `<label class="switch"><input type="checkbox" id="sw_${id}" ${checked?'checked':''}><span class="track"></span><span class="thumb"></span></label>`}

let heading=null,gpsHeading=null,gpsWatch=null,compassOn=false,sunRotation=0;
function cardinal(d){const names=ar()?['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب']:['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'];return names[Math.round(d/45)%8]}
function compassSvg(q,head){
 const rot=head===null?0:-head,needle=q+(head===null?0:-head);
 const pt=(a,r)=>[150+r*Math.sin(rad(a)),150-r*Math.cos(rad(a))];
 const[nx,ny]=pt(rot,118),[ex,ey]=pt(rot+90,118),[sx,sy]=pt(rot+180,118),[wx,wy]=pt(rot+270,118);
 const[tx,ty]=pt(needle,105);
 return `<svg class="compass" viewBox="0 0 300 300" role="img" aria-label="Qibla"><circle cx="150" cy="150" r="140" fill="rgba(255,255,255,.75)" stroke="#49454f" stroke-width="2"/><circle cx="150" cy="150" r="105" fill="none" stroke="#79747e" stroke-width="1"/><text x="${nx}" y="${ny+7}" text-anchor="middle" font-size="22" font-weight="700" fill="#b3261e">${ar()?'ش':'N'}</text><text x="${ex}" y="${ey+7}" text-anchor="middle" font-size="20">${ar()?'ق':'O'}</text><text x="${sx}" y="${sy+7}" text-anchor="middle" font-size="20">${ar()?'ج':'S'}</text><text x="${wx}" y="${wy+7}" text-anchor="middle" font-size="20">${ar()?'غ':'W'}</text><line x1="150" y1="150" x2="${tx}" y2="${ty}" stroke="#b3261e" stroke-width="7" stroke-linecap="round"/><circle cx="${tx}" cy="${ty}" r="13" fill="#1d1b20"/><text x="${tx}" y="${ty-18}" text-anchor="middle" font-size="15" font-weight="700">${t('Kaaba','الكعبة')}</text><circle cx="150" cy="150" r="7" fill="#6750a4"/></svg>`;
}
function viewQibla(){
 const p=S.prayer,q=qiblaDeg(p.lat,p.lon);
 const modes=[['KOMPASS',t('Kompass/GPS','البوصلة/GPS')],['KARTE',t('Karte offline','الخريطة دون اتصال')],['SONNE',t('Sonne','الشمس')],['ONLINE',t('Online','عبر الإنترنت')]];
 let h=`<div class="qibla-chips">${modes.map(([k,label])=>`<button class="chip${S.qiblaMode===k?' selected':''}" data-qmode="${k}">${label}</button>`).join('')}</div>`;
 if(S.qiblaMode==='KOMPASS'){
  const head=heading!==null?heading:gpsHeading;
  h+=`<div class="compass-wrap">${compassSvg(q,head)}<div class="title-medium">${t(`Qibla ist ${Math.round(q)} Grad von Nord (${cardinal(q)})`,`القبلة ${Math.round(q)} درجة من الشمال (${cardinal(q)})`)}</div>`;
  if(heading!==null)h+=`<div class="body-medium">${t('Kompass aktiv. Drehe dich, bis der Pfeil nach oben zeigt.','البوصلة نشطة. در حتى يشير السهم إلى الأعلى.')}</div>`;
  else if(gpsHeading!==null)h+=`<div class="body-medium">${t('GPS-Richtung aktiv. Laufe ein paar Meter geradeaus, dann zeigt der Pfeil zur Qibla.','اتجاه GPS نشط. امش بضعة أمتار بخط مستقيم، ثم يشير السهم إلى القبلة.')}</div>`;
  else h+=`<div class="body-medium">${t('Kein Kompasssensor verfügbar. Die App kann die Richtung ohne Sensor nicht selbst bestimmen.','لا يوجد حساس بوصلة. لا يمكن للتطبيق تحديد الاتجاه بنفسه دون حساس.')}</div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="outline-btn" id="btnCompass">${t('Kompass aktivieren','تفعيل البوصلة')}</button><button class="outline-btn" id="btnGpsHeading">${t('GPS-Richtung aktivieren','تفعيل اتجاه GPS')}</button></div><div class="body-medium" style="text-align:start"><div>${t('So findest du die Richtung:','كيف تجد الاتجاه:')}</div><div>${t('1. Norden mit einem echten Kompass oder einer Karte bestimmen.','1. حدّد الشمال ببوصلة حقيقية أو بخريطة.')}</div><div>${t('2. Die obere Handykante nach Norden halten.','2. اجعل الحافة العلوية للهاتف نحو الشمال.')}</div><div>${t('3. Der Pfeil zeigt dann zur Qibla.','3. ثم يشير السهم إلى القبلة.')}</div></div>`;
  h+='</div>';
 }else if(S.qiblaMode==='KARTE'){
  const cached=store.get('mapCached',false);
  h+=`<div style="display:flex;flex-direction:column;gap:8px">${cached?`<iframe class="map-frame" title="Karte" src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lon-0.02}%2C${p.lat-0.012}%2C${p.lon+0.02}%2C${p.lat+0.012}&layer=mapnik&marker=${p.lat}%2C${p.lon}"></iframe><div class="body-medium">${t(`Karte geladen. Norden ist oben, Qibla ${Math.round(q)}° von Nord (${cardinal(q)}).`,'تم تحميل الخريطة. الشمال في الأعلى.')}</div>`:`<div class="body-medium">${t('Noch keine Karte für diesen Ort gespeichert. Einmal mit Internet laden, danach offline nutzbar.','لا توجد خريطة محفوظة لهذا المكان بعد. حمّلها مرة بالإنترنت ثم استخدمها دون اتصال.')}</div><div><button class="outline-btn" id="btnCacheMap">${t('Karte für diesen Ort herunterladen','تنزيل خريطة هذا الموقع')}</button></div>`}<div class="body-small">© OpenStreetMap-Mitwirkende (ODbL) · OpenFreeMap</div><div class="body-small">${t('Norden ist auf der Karte immer oben. Der Qibla-Winkel gilt ab deinem Standort.','الشمال دائمًا في أعلى الخريطة.')}</div></div>`;
 }else if(S.qiblaMode==='SONNE'){
  const now=new Date(),{decl,noon}=sunPos(now,p.lat,p.lon);
  const mins=now.getHours()*60+now.getMinutes(),ha=rad((mins-noon)/4);
  const alt=deg(Math.asin(Math.sin(rad(p.lat))*Math.sin(rad(decl))+Math.cos(rad(p.lat))*Math.cos(rad(decl))*Math.cos(ha)));
  let az=(deg(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(rad(p.lat))-Math.tan(rad(decl))*Math.cos(rad(p.lat))))+180)%360;
  h+=`<div class="compass-wrap"><div id="sunRose" class="sun-rose" style="transform:rotate(${sunRotation}deg)">${compassSvg(q,az)}</div><div class="body-medium">${t(`Sonne: Azimut ${Math.round(az)}°, Höhe ${alt.toFixed(1).replace('.',',')}°`,`الشمس: ${Math.round(az)}°`)}</div>`;
  if(alt<0)h+=`<div class="body-medium">${t('Die Sonne ist jetzt unter dem Horizont. Sonnen-Kompass geht nur bei sichtbarer Sonne.','الشمس الآن تحت الأفق.')}</div>`;
  h+=`<div class="body-medium" style="text-align:start"><div style="font-weight:600">${t('So geht es:','الطريقة:')}</div><div>${t('1. Halte das Handy flach und die obere Kante in Richtung Sonne.','1. اجعل الهاتف أفقيًا والحافة العلوية نحو الشمس.')}</div><div>${t('2. Drehe die Rose mit dem Finger, bis die gelbe Sonnen-Markierung oben steht.','2. أدر البوصلة بإصبعك حتى تصبح علامة الشمس الصفراء في الأعلى.')}</div><div>${t('3. Jetzt zeigt der rote Qibla-Pfeil die richtige Richtung.','3. الآن يشير سهم القبلة الأحمر إلى الاتجاه الصحيح.')}</div></div><button class="outline-btn" id="btnSunReset">${t('Rose zurücksetzen','إعادة ضبط البوصلة')}</button></div>`;
 }else{
  const dist=haversine(p.lat,p.lon,21.4225,39.8262);
  h+=`<div style="display:flex;flex-direction:column;gap:8px">${navigator.onLine?`<iframe class="map-frame" title="Online-Karte" src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lon-0.02}%2C${p.lat-0.012}%2C${p.lon+0.02}%2C${p.lat+0.012}&layer=mapnik&marker=${p.lat}%2C${p.lon}"></iframe>`:`<div class="body-medium">${t('Kein Internet. Nutze Karte offline, Sonne oder Kompass/GPS.','لا يوجد إنترنت.')}</div>`}<div class="body-medium">${t(`Qibla ${Math.round(q)}° von Nord (${cardinal(q)}) · Entfernung zur Kaaba ca. ${Math.round(dist)} km`,`القبلة ${Math.round(q)}° · المسافة إلى الكعبة نحو ${Math.round(dist)} كم`)}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="outline-btn" id="btnOnlineRefresh">${t('Aktualisieren','تحديث')}</button><a class="outline-btn" style="text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=21.4225,39.8262" target="_blank" rel="noopener">${t('In Karten-App öffnen','فتح في تطبيق الخرائط')}</a></div><div class="body-small">© OpenStreetMap-Mitwirkende (ODbL) · OpenFreeMap</div></div>`;
 }
 return h;
}
function haversine(lat1,lon1,lat2,lon2){const R=6371,dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
 const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(a))}
/* ---------- Lernen (Wudu) ---------- */
function infoCard(sec){
 return `<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div class="title-medium">${esc(bi(sec.title))}</div>${sec.intro?`<div class="body-small">${esc(bi(sec.intro))}</div>`:''}${sec.items.map(it=>`<div style="display:flex;gap:8px"><span>•</span><div><div class="label-medium" style="font-weight:600">${esc(bi(it.title))}</div><div class="body-small">${esc(bi(it.body))}</div></div></div>`).join('')}</div>`;
}
function viewLearning(){
 const W=window.AD_DATA.wudu;
 let h='<div class="list" style="padding:16px;gap:12px">';
 h+=`<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;gap:10px"><span class="step-icon">${ICONS.school}</span><span class="title-large" style="font-weight:600">${t('Wudu lernen','تعلّم الوضوء')}</span></div><div class="body-medium">${esc(bi(W.intro))}</div></div>`;
 h+=`<div><div class="label-medium" style="margin-bottom:8px">${t('Modus','الوضع')}</div><div class="segmented"><button data-child="0" class="${!S.childMode?'selected':''}">${t('Erwachsene','للكبار')}</button><button data-child="1" class="${S.childMode?'selected':''}">${t('Kinder','للأطفال')}</button></div></div>`;
 h+=`<div class="title-medium" style="padding-top:8px">${t('Die Schritte des Wudu','خطوات الوضوء')}</div>`;
 h+=W.steps.map(st=>`<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div class="step-head"><span class="step-num">${st.number}</span><span class="step-icon">${ICONS[WUDU_ICONS[st.number-1]]||ICONS.drop}</span><div><div class="title-medium">${esc(bi(st.title))}</div>${!ar()?`<div class="body-small">${esc(st.arabicTitle)}</div>`:''}</div></div><div class="${S.childMode?'body-large':'body-medium'}">${esc(bi(S.childMode?st.child:st.adult))}</div>${st.dua?`<div class="dua-box"><div class="arabic" style="font-size:22px">${esc(st.dua.arabic)}</div><div class="body-small">${esc(st.dua.transliteration)}</div><div class="body-small">${esc(bi(st.dua.translation))}</div><div class="label-medium">${t('Quelle: ','المصدر: ')}${esc(st.dua.source)}</div></div>`:''}${!S.childMode&&st.source?`<div class="label-medium" style="color:var(--on-surface-variant)">${t('Quelle: ','المصدر: ')}${esc(st.source)}</div>`:''}${!S.childMode&&st.note?`<div class="body-small">${esc(bi(st.note))}</div>`:''}${ttsButtons('wudu',st.number)}</div>`).join('');
 if(S.childMode)h+=`<div class="card pad"><div class="title-medium">${t('Merke','تذكّر')}</div><div class="body-medium">${esc(bi(W.kidsTip))}</div></div>`;
 else{
  h+=`<div class="card pad"><div class="title-medium">${t('Lerntipp','نصيحة')}</div><div class="body-medium">${esc(bi(W.adultsTip))}</div></div>`;
  h+=infoCard(W.sections.madhhab)+infoCard(W.sections.mistakes)+infoCard(W.sections.invalidators);
 }
 h+=infoCard(W.sections.tayammumGhusl);
 h+=`<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Quellen & Hinweis','المصادر والتنبيه')}</div><div class="body-small">${esc(bi(W.attribution))}</div><div class="body-small">${esc(bi(W.sourceNote))}</div></div>`;
 return h+'</div>';
}

/* ---------- Bilder-Modus ---------- */
function glyph(kind,color){
 const c=color||'#133c55';
 const g={
  WUDU:`<svg viewBox="0 0 100 100"><path d="M50 8s26 30 26 50a26 26 0 0 1-52 0C24 38 50 8 50 8z" fill="none" stroke="${c}" stroke-width="6"/><path d="M38 62a12 12 0 0 0 12 12" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/></svg>`,
  SALAH:`<svg viewBox="0 0 100 100"><rect x="18" y="82" width="64" height="8" rx="3" fill="#bfe3d0"/><circle cx="50" cy="20" r="10" fill="${c}"/><path d="M50 32v28M50 40 30 26M50 40l20-14M50 60 36 82M50 60l14 22" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`,
  QURAN:`<svg viewBox="0 0 100 100"><path d="M50 24C42 16 28 14 14 18v58c14-4 28-2 36 6 8-8 22-10 36-6V18c-14-4-28-2-36 6zM50 24v58" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/></svg>`,
  ADHKAR:`<svg viewBox="0 0 100 100"><circle cx="50" cy="46" r="32" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/><circle cx="50" cy="86" r="7" fill="${c}"/></svg>`,
  PRAYER:`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="6"/><path d="M50 28v22l16 10" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/></svg>`,
  QIBLA:`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="5"/><path d="M64 36 54 54 36 64l10-18z" fill="#b3261e"/><circle cx="50" cy="50" r="5" fill="${c}"/></svg>`};
 return g[kind]||g.QIBLA;
}
function figure(posture,color){
 const c=color;
 const poses={
  TAKBIR:'<circle cx="100" cy="34" r="15" fill="'+c+'"/><path d="M100 50v52M100 62 66 34M100 62l34-28M100 102l-24 48M100 102l24 48" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>',
  STANDING:'<circle cx="100" cy="34" r="15" fill="'+c+'"/><path d="M100 50v52M100 64l-26 18M100 64l26 18M100 102l-24 48M100 102l24 48" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>',
  BOWING:'<circle cx="142" cy="58" r="15" fill="'+c+'"/><path d="M128 66 76 78M118 72l14 42M76 78l-10 72M76 78l22 72" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>',
  PROSTRATION:'<circle cx="150" cy="128" r="15" fill="'+c+'"/><path d="M136 120 78 104M126 128l30 22M78 104l-34 44M78 104l6 48" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>',
  SITTING:'<circle cx="100" cy="40" r="15" fill="'+c+'"/><path d="M100 56v48M100 72l-28 30M100 72l28 30M100 104l-44 34M100 104l44 34" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>',
  SALAM:'<circle cx="112" cy="34" r="15" fill="'+c+'"/><path d="M100 50v54M100 70l-28 30M100 70l28 30M100 104l-44 34M100 104l44 34" stroke="'+c+'" stroke-width="11" stroke-linecap="round" fill="none"/>'};
 return `<svg viewBox="0 0 200 170"><rect x="24" y="150" width="152" height="12" rx="5" fill="#bfe3d0"/>${poses[posture]||poses.STANDING}</svg>`;
}
function wuduFigure(n){
 const hl=['#e91e63','#9c27b0','#1565c0','#00838f','#00838f','#1565c0','#1565c0','#6a1b9a','#6a1b9a','#1565c0','#2e7d32'][n-1]||'#1565c0';
 return `<svg viewBox="0 0 200 170"><circle cx="100" cy="34" r="16" fill="#1565c0"/><path d="M100 52v50M100 66l-34 24M100 66l34 24M100 102l-26 50M100 102l26 50" stroke="#1565c0" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="100" cy="34" r="24" fill="none" stroke="${hl}" stroke-width="5"/><path d="M164 22s16 19 16 30a16 16 0 0 1-32 0c0-11 16-30 16-30z" fill="none" stroke="#1565c0" stroke-width="5"/></svg>`;
}
function guideHeader(title,sub){
 return `<div style="display:flex;align-items:center;gap:4px"><button class="icon-btn" data-iconback="1">${ICONS.back}</button><div><div class="headline-small">${esc(title)}</div><div class="body-medium" style="color:var(--on-surface-variant)">${esc(sub)}</div></div></div>`;
}
function viewIcon(){
 if(S.iconPage==='WUDU')return viewWuduGuide();
 if(S.iconPage==='SALAH')return viewSalahGuide();
 if(S.iconPage==='QIBLA')return viewIconQibla();
 const tiles=[['WUDU',t('Wudu','الوضوء'),'#d9eeff'],['SALAH',t('Salah','الصلاة'),'#ffe8c8'],['QURAN',t('Quran hören','سماع القرآن'),'#e2f1d8'],['ADHKAR',t('Adhkar','الأذكار'),'#eadfff'],['PRAYER',t('Gebetszeit','وقت الصلاة'),'#ffdfdf'],['QIBLA',t('Qibla','القبلة'),'#d9f3ef']];
 return `<div class="icon-home"><div style="display:flex;align-items:center"><button class="icon-btn" id="iconClose">${ICONS.back}</button><div style="flex:1"><div class="headline-small">${t('Einfach lernen','تعلّم بسهولة')}</div><div class="body-medium" style="color:var(--on-surface-variant)">${t('Tippe auf ein großes Bild','اضغط على صورة كبيرة')}</div></div></div><div class="icon-grid">${tiles.map(([k,label,bg])=>`<button class="icon-tile" style="background:${bg}" data-tile="${k}">${glyph(k)}<span>${esc(label)}</span></button>`).join('')}</div><div class="body-small" style="text-align:center">${t('Alles Wichtige ist mit Bildern erreichbar. Wudu und Salah können auch vorgelesen werden.','كل ما تحتاجه متاح بالصور. ويمكن أيضًا سماع الوضوء والصلاة.')}</div></div>`;
}
function ttsButtons(kind,step){
 const k=step?kind+'-'+step:kind;
 return `<div class="tts-row"><button class="filled-btn" style="height:58px;border-radius:18px" data-tts="${k}:de">${ICONS.volume}<span>${t('Deutsch hören','اسمع الألمانية')}</span></button><button class="filled-btn" style="height:58px;border-radius:18px" data-tts="${k}:ar">${ICONS.volume}<span>العربية اسمع</span></button></div><div class="body-small">${t('Start/Stop: gleicher Knopf stoppt. Echte Audiodatei, keine Geräte-Stimme.','بدء/إيقاف: نفس الزر يوقف.')}</div>`;
}
function viewWuduGuide(){
 const steps=window.AD_DATA.wudu.steps,st=steps[S.wuduIdx],total=steps.length;
 return `<div class="guide">${guideHeader(t('Wudu','الوضوء'),t(`Schritt ${S.wuduIdx+1} von ${total}`,`الخطوة ${S.wuduIdx+1} من ${total}`))}<div class="progress"><div style="width:${(S.wuduIdx+1)/total*100}%"></div></div><div class="guide-card" style="background:#eaf6ff;height:246px">${wuduFigure(st.number)}</div><div class="headline-small">${esc(bi(st.title))}</div>${!ar()?`<div class="title-medium" style="color:var(--on-surface-variant)">${esc(st.arabicTitle)}</div>`:''}<div style="font-size:22px;line-height:34px">${esc(bi(st.child))}</div>${st.dua?`<div class="dua-box" style="border-radius:20px"><div class="arabic" style="font-size:24px">${esc(st.dua.arabic)}</div><div class="body-large">${esc(bi(st.dua.translation))}</div></div>`:''}${ttsButtons('wudu',st.number)}<div class="guide-nav"><button class="outline-btn" data-guide="wudu:-1" ${S.wuduIdx===0?'disabled':''}>${ICONS.back}<span>${t('Zurück','السابق')}</span></button><button class="filled-btn" data-guide="wudu:1">${S.wuduIdx<total-1?`<span>${t('Weiter','التالي')}</span>${ICONS.forward}`:`${ICONS.check}<span>${t('Fertig','تم')}</span>`}</button></div><div class="body-medium" style="text-align:center;color:var(--on-surface-variant)">${t('Du kannst jeden Schritt wiederholen. Nimm dir Zeit.','يمكنك إعادة كل خطوة. خذ وقتك.')}</div></div>`;
}
function viewSalahGuide(){
 const steps=window.AD_DATA.salah,st=steps[S.salahIdx],total=steps.length;
 const title=ar()?st.titleAr:st.titleDe,text=ar()?st.textAr:st.textDe;
 return `<div class="guide">${guideHeader(t('Salah','الصلاة'),t(`Schritt ${S.salahIdx+1} von ${total}`,`الخطوة ${S.salahIdx+1} من ${total}`))}<div class="progress"><div style="width:${(S.salahIdx+1)/total*100}%"></div></div><div class="guide-card" style="background:#fff4e2;height:270px">${figure(st.posture,'#9a5b00')}</div><div class="headline-small">${esc(title)}</div>${!ar()?`<div class="title-medium" style="color:var(--on-surface-variant)">${esc(st.titleAr)}</div>`:''}<div style="font-size:22px;line-height:34px">${esc(text)}</div>${ttsButtons('salah',S.salahIdx+1)}<div class="guide-nav"><button class="outline-btn" data-guide="salah:-1" ${S.salahIdx===0?'disabled':''}>${ICONS.back}<span>${t('Zurück','السابق')}</span></button><button class="filled-btn" data-guide="salah:1">${S.salahIdx<total-1?`<span>${t('Weiter','التالي')}</span>${ICONS.forward}`:`${ICONS.check}<span>${t('Fertig','تم')}</span>`}</button></div><div class="body-medium" style="text-align:center;color:var(--on-surface-variant)">${t('Bitte lerne die Gebetsbewegungen zusätzlich mit einer vertrauenswürdigen Person.','تعلّم حركات الصلاة أيضًا مع شخص موثوق.')}</div></div>`;
}
function viewIconQibla(){
 const p=S.prayer;
 return `<div class="guide">${guideHeader(t('Qibla','القبلة'),t('Richtung nach Mekka','اتجاه مكة'))}<div class="guide-card" style="background:#e4f7f2;height:170px"><div style="width:110px;height:110px">${glyph('QIBLA','#00695c')}</div></div><div class="title-medium">${t('Halte dein Gerät flach und drehe dich, bis der Pfeil nach oben zeigt.','أمسك جهازك أفقيًا ودُر حتى يشير السهم إلى الأعلى.')}</div>${viewQibla()}${!p.hasLocation?`<button class="outline-btn" style="height:62px;border-radius:18px" data-gps="1">${t('Standort verwenden','استخدام الموقع')}</button>`:''}${gpsMessage?`<div class="body-medium" style="color:var(--on-surface-variant)">${esc(gpsMessage)}</div>`:''}</div>`;
}
/* ---------- Optionen ---------- */
function viewSettings(){
 const memCount=Object.keys(S.memorizations).length;
 return `<div class="section">
 <div class="title-medium">${t('Sprache','اللغة')}</div>
 <div class="chip-row"><button class="chip${!ar()?' selected':''}" data-lang="de">Deutsch</button><button class="chip${ar()?' selected':''}" data-lang="ar">العربية</button></div>
 <div class="body-small">${t('Die App-Sprache ist unabhängig von der Gerätesprache.','لغة التطبيق مستقلة عن لغة الجهاز.')}</div>
 <hr class="divider"><div class="title-medium">${t('Darstellung','العرض')}</div>
 <div><div id="fontSizeLabel">${t(`Arabische Schriftgröße: ${Math.round(S.fontSize)} sp`,`حجم الخط العربي: ${Math.round(S.fontSize)} sp`)}</div><input type="range" id="fontSize" min="18" max="40" step="2" value="${S.fontSize}"></div>
 <div class="switch-row"><div class="grow"><div>${t('Deutsche Übersetzung anzeigen','إظهار الترجمة الألمانية')}</div><div class="body-small">Abu Rida (Tanzil, CC BY 3.0)</div></div>${switchHtml('showTranslation',S.showTranslation)}</div>
 <div class="switch-row"><div class="grow"><div>${t('Transliteration anzeigen','إظهار النقل اللاتيني')}</div><div class="body-small">${t('Lateinische Umschrift (Bismillaahir …)','نقحرة لاتينية (Bismillaahir …)')}</div></div>${switchHtml('showTransliteration',S.showTransliteration)}</div>
 <div><div id="transSizeLabel">${t(`Lateinische Schriftgröße: ${Math.round(S.transliterationSize)} sp`,`حجم الخط اللاتيني: ${Math.round(S.transliterationSize)} sp`)}</div><input type="range" id="transSize" min="12" max="28" step="2" value="${S.transliterationSize}"></div>
 <hr class="divider"><div class="title-medium">${t('Inhalt','المحتوى')}</div>
 <div>${t(`Suren: ${SURAHS.length||114} · Verse: 6236`,`السور: ${SURAHS.length||114} · الآيات: 6236`)}</div>
 <div>${t(`Gemerkt: ${memCount} · Lesezeichen: ${S.bookmarks.length}`,`المحفوظ: ${memCount} · العلامات: ${S.bookmarks.length}`)}</div>
 <div class="body-small">${t('Arabischer Text: quran-uthmani (Tanzil). Übersetzung: Abu Rida, Deutsch.','النص العربي: quran-uthmani (تنزيل). الترجمة: أبو رضا، بالألمانية.')}</div>
 <div class="body-small">${t('Transliteration: alquran.cloud. Rezitation: Mishary Rashid Alafasy (everyayah.com).','النقل اللاتيني: alquran.cloud. التلاوة: مشاري راشد العفاسي (everyayah.com).')}</div>
 <div class="body-small">${t('Gebetszeiten/Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz).','مواقيت الصلاة/القبلة: مكتبة Adhan من Batoul Apps (رخصة MIT).')}</div>
 <div class="body-small">${t('Adhan-Audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0.','صوت الأذان: «The Adhan – Muslim Call to Prayer – Aaqib Azeez»، ويكيميديا كومنز، CC0 1.0.')}</div>
 <div class="body-small">${t("Adhkar: Qur'an (Tanzil, CC BY 3.0) und authentische Hadith-Sammlungen; Zusammenstellung intrasaar media.",'الأذكار: القرآن (تنزيل، CC BY 3.0) ومجموعات حديثية صحيحة؛ إعداد intrasaar media.')}</div>
 <hr class="divider"><div class="title-medium">${t('Über','حول')}</div>
 <div class="body-small">${t('Ad-Darain PWA v16 – die Stütze des Diesseits ist der Erfolg des Jenseits. Offline, werbefrei, ohne Tracking. English: Ad-Darain is a free Quran learning app in German and Arabic, offered as Sadaqa, with no ads, no tracking and no paywall.','الدارين PWA v16 – عماد الدنيا فوز الآخرة. دون اتصال، بلا إعلانات، بلا تتبع.')}</div>
 <div class="body-small">${t('Update v15 – zukünftige Updates werden aus GitHub bezogen. Kostenlos als Sadaqa.','تحديث v15 – ستُؤخذ التحديثات القادمة من GitHub. مجاني كصدقة.')}</div>
 <div><button class="filled-btn" id="btnCheckUpdate">${t('Jetzt aktualisieren','حدّث الآن')}</button></div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://github.com/ad-darain/ad-darain" target="_blank" rel="noopener">GitHub: ad-darain/ad-darain</a></div>
 <div class="body-small">تصميم وبرمجة</div><div><a class="text-btn" href="https://intrasaar.de" target="_blank" rel="noopener">intrasaar media – intrasaar.de</a></div><div class="body-small">صدقة لله</div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://intrasaar.de/intrasaar/datenschutz" target="_blank" rel="noopener">${t('Datenschutz','الخصوصية')}</a><a class="text-btn" href="https://intrasaar.de/intrasaar/impressum" target="_blank" rel="noopener">${t('Impressum','بيانات الناشر')}</a></div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://tanzil.net" target="_blank" rel="noopener">Tanzil</a><a class="text-btn" href="https://everyayah.com" target="_blank" rel="noopener">everyayah.com</a></div>
 <div class="install-guide" style="position:static;box-shadow:none"><h3 style="margin:0">${t('iPhone/iPad installieren','التثبيت على آيفون/آيباد')}</h3><div class="steps"><div class="step">1<br><span style="font-size:36px">•••</span><br>${t('Drei Punkte antippen','اضغط النقاط الثلاث')}</div><div class="step">2<br>${ICONS.volume.replace('viewBox','width="40" height="40" viewBox')}<br>${t('Teilen antippen','اضغط مشاركة')}</div><div class="step">3<br><span style="font-size:36px">+</span><br>${t('Zum Home-Bildschirm','إضافة إلى الشاشة الرئيسية')}</div><div class="step">4<br>${ICONS.check.replace('viewBox','width="40" height="40" viewBox')}<br>${t('Hinzufügen','إضافة')}</div></div><p>${t('Danach erscheint Ad-Darain wie eine App.','بعد ذلك يظهر الدارين كتطبيق.')}</p></div>
 <div class="install-guide" style="position:static;box-shadow:none"><h3 style="margin:0">${t('PC installieren (Brave / Chrome / Edge)','التثبيت على الحاسوب (Brave / Chrome / Edge)')}</h3><p>${t('Brave: Menü ☰ → „App installieren“ bzw. „Ad-Darain installieren“. Chrome: Symbol rechts in der Adressleiste oder Menü ⋮ → „App installieren“. Edge: Menü … → Apps → „Diese Website als App installieren“. Oder hier:','Brave: القائمة ☰ ← «تثبيت التطبيق». Chrome: الأيقونة يمين شريط العنوان أو القائمة ⋮ ← «تثبيت التطبيق». Edge: القائمة … ← التطبيقات ← «تثبيت هذا الموقع كتطبيق». أو من هنا:')}</p><button class="filled-btn" id="btnInstallApp">${t('Ad-Darain als App installieren','تثبيت الدارين كتطبيق')}</button><div class="body-small" id="installHint"></div></div>
 </div>`;
}

/* ---------- Audio ---------- */
const player=new Audio();player.preload='auto';
let learnAudio=null,learnKey='';
function ayahUrl(s,a){return 'https://everyayah.com/data/Alafasy_128kbps/'+String(s).padStart(3,'0')+String(a).padStart(3,'0')+'.mp3'}
function stopAudio(){player.pause();S.playing=null;S.isPlaying=false;S.buffering=false}
function playAyah(id){
 if(S.playing===id){if(player.paused){player.play().catch(()=>{});S.isPlaying=true}else{player.pause();S.isPlaying=false}render();return}
 const a=findAyah(id);if(!a)return;
 S.playing=id;S.isPlaying=true;S.buffering=true;S.playbackError=null;
 player.src=ayahUrl(a.surah,a.ayah);player.loop=S.repeatOne;
 player.oncanplay=()=>{S.buffering=false;if(S.detail)render()};
 player.onerror=()=>{S.buffering=false;S.isPlaying=false;S.playbackError=t('Audio konnte nicht geladen werden','تعذر تحميل الصوت');render()};
 player.onended=()=>{
  if(S.repeatOne)return;
  const s=SURAHS.find(x=>x.n===a.surah);
  if(S.detail&&s&&a.ayah<s.count){playAyah(ayahId(a.surah,a.ayah+1));const el=$('ayah-'+ayahId(a.surah,a.ayah+1));if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}
  else{S.isPlaying=false;S.playing=null;render()}
 };
 player.play().catch(()=>{S.buffering=false;S.isPlaying=false;render()});
 render();
 const el=$('ayah-'+id);if(el)el.scrollIntoView({behavior:'smooth',block:'center'});
}
async function downloadSurah(){
 const s=SURAHS.find(x=>x.n===S.detail);if(!s||S.downloading)return;
 S.downloading=true;S.playbackError=null;render();
 try{
  const cache=await caches.open('ad-darain-audio-v1');
  for(const a of s.ayahs){const url=ayahUrl(s.n,a.n);const hit=await cache.match(url);if(!hit)await cache.add(url)}
  if(!S.downloadedSurahs.includes(s.n))S.downloadedSurahs.push(s.n);saveAll();
 }catch(e){S.playbackError=t('Download fehlgeschlagen, offline nicht verfügbar','فشل التنزيل، وغير متاح دون اتصال')}
 S.downloading=false;render();
}
function speakSteps(kind,lang){
 const key=kind+'-'+lang;
 if(learnAudio&&learnKey===key&&!learnAudio.paused){learnAudio.pause();learnAudio.currentTime=0;learnAudio=null;learnKey='';return}
 if(learnAudio){learnAudio.pause();learnAudio.currentTime=0}
 learnKey=key;learnAudio=new Audio('audio/'+kind+'-'+lang+'.mp3');
 learnAudio.onended=()=>{learnAudio=null;learnKey=''};
 learnAudio.play().catch(()=>{learnAudio=null;learnKey=''});
}
function beep(){try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(ctx.destination);o.start();setTimeout(()=>{o.stop();ctx.close()},700)}catch(e){}}

/* ---------- Web Push (Benachrichtigung bei geschlossener App) ---------- */
function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function isStandalone(){return navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches}
function pushStatusText(){
 if(pushMsg)return pushMsg;
 if(!pushSupported())return t('Push wird auf diesem Gerät/Browser nicht unterstützt. iPhone: erst über „Zum Home-Bildschirm“ installieren (iOS 16.4+), dann hier einschalten.','الإشعارات غير مدعومة على هذا الجهاز/المتصفح. آيفون: ثبّت أولًا عبر «إضافة إلى الشاشة الرئيسية» (iOS 16.4+) ثم شغّل من هنا.');
 if(Notification.permission==='denied')return t('Benachrichtigungen sind blockiert. Bitte in den Handy-Einstellungen für Ad-Darain erlauben.','الإشعارات محظورة. اسمح بها لتطبيق الدارين من إعدادات الهاتف.');
 if(pushState==='on')return t('Push ist eingeschaltet.','الإشعارات مشغّلة.');
 if(pushState==='off')return t('Push ist ausgeschaltet.','الإشعارات متوقفة.');
 return t('Push-Status wird geprüft …','جارٍ التحقق من حالة الإشعارات …');
}
function urlB64ToBytes(b64){const pad='='.repeat((4-b64.length%4)%4);const raw=atob((b64+pad).replace(/-/g,'+').replace(/_/g,'/'));const out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out}
function pushSettings(){const p=S.prayer;return{lat:Math.round(p.lat*1000)/1000,lon:Math.round(p.lon*1000)/1000,method:p.method,hanafi:!!p.hanafi,offsets:p.offsets,perPrayer:p.adhanPerPrayer,lang:S.lang,sound:p.adhanSound,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin'}}
async function pushPost(data){const r=await fetch('push.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return r.json().catch(()=>({ok:false}))}
async function currentPushSub(){if(!pushSupported())return null;const reg=await navigator.serviceWorker.ready;return reg.pushManager.getSubscription()}
async function refreshPushState(){try{const sub=await currentPushSub();pushState=sub?'on':'off'}catch(e){pushState='off'}}
let pushSyncTimer=null;
function syncPushSettings(){
 if(pushState!=='on'||!S.prayer.hasLocation)return;
 const hash=JSON.stringify(pushSettings());
 if(hash===lastPushHash)return;
 clearTimeout(pushSyncTimer);
 pushSyncTimer=setTimeout(async()=>{try{const sub=await currentPushSub();if(!sub)return;
  const res=await pushPost({action:'subscribe',subscription:sub.toJSON(),settings:pushSettings()});
  if(res.ok)lastPushHash=hash}catch(e){}},800);
}
async function enablePush(){
 pushMsg='';
 if(!S.prayer.hasLocation){pushMsg=t('Bitte zuerst oben einen Standort wählen, dann Push einschalten.','اختر موقعًا أولًا في الأعلى ثم شغّل الإشعارات.');render();return}
 if(!pushSupported()){pushMsg=pushStatusText();render();return}
 const isiOS=/iPad|iPhone|iPod/.test(navigator.userAgent);
 if(isiOS&&!isStandalone()){pushMsg=t('Auf dem iPhone geht Push nur in der installierten App: erst Teilen → Zum Home-Bildschirm, dann Ad-Darain vom Home-Bildschirm öffnen und hier einschalten.','على آيفون تعمل الإشعارات فقط في التطبيق المثبّت: مشاركة ← إضافة إلى الشاشة الرئيسية، ثم افتح الدارين من الشاشة الرئيسية وشغّل من هنا.');render();return}
 try{
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){pushMsg=t('Benachrichtigung nicht erlaubt. Bitte erlauben, sonst kommt keine Nachricht.','لم يُسمح بالإشعارات. اسمح بها وإلا لن تصلك رسالة.');render();return}
  const vr=await fetch('push.php?action=vapid',{cache:'no-store'});const v=await vr.json();
  if(!v.ok||!v.publicKey)throw new Error('vapid');
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64ToBytes(v.publicKey)});
  const res=await pushPost({action:'subscribe',subscription:sub.toJSON(),settings:pushSettings()});
  if(!res.ok)throw new Error('subscribe');
  S.prayer.adhanEnabled=true;pushState='on';lastPushHash=JSON.stringify(pushSettings());saveAll();scheduleAdhan();
  pushMsg=t('Push eingeschaltet. Mit „Test senden“ kannst du es prüfen.','تم تشغيل الإشعارات. يمكنك التجربة بزر «إرسال تجريبي».');
 }catch(e){pushMsg=t('Push konnte nicht eingeschaltet werden. Internet prüfen und noch einmal versuchen.','تعذّر تشغيل الإشعارات. تحقق من الإنترنت وحاول مرة أخرى.')}
 render();
}
async function disablePush(){
 try{const sub=await currentPushSub();
  if(sub){await pushPost({action:'unsubscribe',endpoint:sub.endpoint});await sub.unsubscribe()}
  pushState='off';lastPushHash='';
  pushMsg=t('Push ausgeschaltet, Daten auf dem Server gelöscht.','تم إيقاف الإشعارات وحذف البيانات من الخادم.');
 }catch(e){pushMsg=t('Ausschalten fehlgeschlagen. Internet prüfen.','تعذّر الإيقاف. تحقق من الإنترنت.')}
 render();
}
async function testPush(){
 try{const sub=await currentPushSub();
  if(!sub){pushMsg=t('Erst Push einschalten, dann Test senden.','شغّل الإشعارات أولًا ثم أرسل التجربة.');render();return}
  const res=await pushPost({action:'test',endpoint:sub.endpoint});
  pushMsg=res.ok?t('Test gesendet – Nachricht müsste gleich kommen.','أُرسلت التجربة – يجب أن تصلك الرسالة الآن.')
    :(res.error==='too-fast'?t('Bitte eine Minute warten, dann erneut testen.','انتظر دقيقة ثم جرّب مرة أخرى.')
    :t('Test fehlgeschlagen. Push einmal aus- und wieder einschalten.','فشلت التجربة. أوقف الإشعارات ثم شغّلها مرة أخرى.'));
 }catch(e){pushMsg=t('Test fehlgeschlagen. Internet prüfen.','فشلت التجربة. تحقق من الإنترنت.')}
 render();
}
function playAdhanNow(){
 const a=new Audio(S.prayer.adhanSound==='BEEP'?'audio/prayer_beep.wav':'audio/adhan.mp3');
 a.play().catch(()=>{
  let ov=$('adhanOverlay');
  if(!ov){ov=document.createElement('div');ov.id='adhanOverlay';
   ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:99';
   ov.innerHTML=`<button class="filled-btn" style="font-size:22px;padding:20px 28px">${t('▶ Adhan abspielen','▶ تشغيل الأذان')}</button>`;
   document.body.appendChild(ov);
   ov.querySelector('button').onclick=()=>{ov.remove();playAdhanNow()};
   ov.onclick=e=>{if(e.target===ov)ov.remove()};
  }
 });
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data&&e.data.type==='adhan'){S.tab=3;S.iconOpen=false;render();playAdhanNow()}
});
let adhanTimer=null;
function scheduleAdhan(){
 clearInterval(adhanTimer);
 if(!S.prayer.adhanEnabled||!S.prayer.hasLocation)return;
 adhanTimer=setInterval(()=>{
  const now=new Date(),times=prayerTimes(now);
  for(const[k]of PRAYERS){if(k==='SHURUQ'||S.prayer.adhanPerPrayer[k]===false)continue;
   const d=times[k];
   if(d.getHours()===now.getHours()&&d.getMinutes()===now.getMinutes()&&now.getSeconds()<5){
    const a=new Audio(S.prayer.adhanSound==='BEEP'?'audio/prayer_beep.wav':'audio/adhan.mp3');a.play().catch(()=>beep())
    if('Notification' in window&&Notification.permission==='granted')new Notification(t('Ad-Darain','الدارين'),{body:t('Gebetszeit','وقت الصلاة')});
   }}
 },1000);
}
/* ---------- Standort / Sensoren ---------- */
function acquireLocation(){
 gpsMessage=t('Standort wird ermittelt …','جارٍ تحديد الموقع …');render();
 if(!navigator.geolocation){gpsMessage=t('Standortdienst nicht verfügbar','خدمة الموقع غير متاحة');render();return}
 navigator.geolocation.getCurrentPosition(pos=>{
  S.prayer.lat=pos.coords.latitude;S.prayer.lon=pos.coords.longitude;S.prayer.hasLocation=true;S.prayer.useGps=true;
  if(!S.prayer.locationName)S.prayer.locationName=t('GPS-Standort','موقع GPS');
  gpsMessage='';saveAll();scheduleAdhan();render();
 },()=>{gpsMessage=t('Kein Standort verfügbar. Bitte GPS einschalten.','لا يوجد موقع متاح. يرجى تشغيل GPS.');render()},{enableHighAccuracy:true,timeout:15000});
}
async function enableCompass(){
 try{
  if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){
   const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')return;
  }
  if(compassOn)return;compassOn=true;
  window.addEventListener('deviceorientationabsolute',onOrient,true);
  window.addEventListener('deviceorientation',onOrient,true);
 }catch(e){}
}
function onOrient(e){
 let h=null;
 if(typeof e.webkitCompassHeading==='number')h=e.webkitCompassHeading;
 else if(e.absolute&&typeof e.alpha==='number')h=(360-e.alpha)%360;
 if(h===null||isNaN(h))return;
 if(heading===null||Math.abs(h-heading)>2){heading=h;if(S.tab===3||S.iconOpen)render()}
}
function enableGpsHeading(){
 if(!navigator.geolocation)return;
 if(gpsWatch!==null){navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null;gpsHeading=null;render();return}
 let last=null;
 gpsWatch=navigator.geolocation.watchPosition(pos=>{
  const c=pos.coords;
  S.prayer.lat=c.latitude;S.prayer.lon=c.longitude;S.prayer.hasLocation=true;saveAll();
  if(c.heading!==null&&!isNaN(c.heading)&&c.speed>0.5)gpsHeading=c.heading;
  else if(last){const d=haversine(last.lat,last.lon,c.latitude,c.longitude)*1000;
   if(d>=3){const y=Math.sin(rad(c.longitude-last.lon))*Math.cos(rad(c.latitude));
    const x=Math.cos(rad(last.lat))*Math.sin(rad(c.latitude))-Math.sin(rad(last.lat))*Math.cos(rad(c.latitude))*Math.cos(rad(c.longitude-last.lon));
    gpsHeading=(deg(Math.atan2(y,x))+360)%360;last={lat:c.latitude,lon:c.longitude}}}
  else last={lat:c.latitude,lon:c.longitude};
  render();
 },()=>{gpsMessage=t('Kein Standort verfügbar. Bitte GPS einschalten.','لا يوجد موقع متاح. يرجى تشغيل GPS.');render()},{enableHighAccuracy:true});
}
/* ---------- Bind ---------- */
function bind(){
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openSurah(+b.dataset.open));
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=e=>{e.stopPropagation();playAyah(+b.dataset.play)});
 document.querySelectorAll('[data-bookmark]').forEach(b=>b.onclick=()=>{const id=+b.dataset.bookmark;
  S.bookmarks=S.bookmarks.includes(id)?S.bookmarks.filter(x=>x!==id):[...S.bookmarks,id];saveAll();render()});
 document.querySelectorAll('[data-memorize]').forEach(b=>b.onclick=()=>{const id=+b.dataset.memorize;
  if(S.memorizations[id])delete S.memorizations[id];else S.memorizations[id]={status:'NEW',repetitions:0};saveAll();render()});
 const rb=$('readerBack');if(rb)rb.onclick=()=>{closeSurah();render()};
 const rp=$('btnRepeat');if(rp)rp.onclick=()=>{S.repeatOne=!S.repeatOne;player.loop=S.repeatOne;saveAll();render()};
 const dl=$('btnDownload');if(dl)dl.onclick=downloadSurah;
 const rt=$('btnRetry');if(rt)rt.onclick=()=>{if(S.playing){const id=S.playing;S.playing=null;playAyah(id)}};
 const si=$('searchInput');if(si){let deb;si.oninput=()=>{clearTimeout(deb);deb=setTimeout(()=>doSearch(si.value),250)}}
 document.querySelectorAll('[data-memtab]').forEach(b=>b.onclick=()=>{S.memTab=+b.dataset.memtab;render()});
 document.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{const id=+b.dataset.reveal;revealed.has(id)?revealed.delete(id):revealed.add(id);render()});
 document.querySelectorAll('[data-reviewed]').forEach(b=>b.onclick=()=>{const[id,ok]=b.dataset.reviewed.split(':');const m=S.memorizations[id];if(!m)return;
  m.repetitions=(m.repetitions||0)+1;m.status=ok==='1'?(m.repetitions>=5?'MEMORIZED':m.repetitions>=2?'REVIEW':'LEARNING'):'LEARNING';
  if(ok==='1'&&S.playing===+id)stopAudio();saveAll();render()});
 document.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{const m=S.memorizations[b.dataset.status];if(!m)return;
  m.status='NEW';
  if(m.status==='MEMORIZED'&&S.playing===+b.dataset.status)stopAudio();saveAll();render()});
 document.querySelectorAll('[data-adhkar]').forEach(b=>b.onclick=()=>{S.adhkarSel=+b.dataset.adhkar;render()});
 const ab=$('adhkarBack');if(ab)ab.onclick=()=>{S.adhkarOpen=false;render()};
 document.querySelectorAll('[data-child]').forEach(b=>b.onclick=()=>{S.childMode=b.dataset.child==='1';render()});
 document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{S.lang=b.dataset.lang;saveAll();render()});
 const fs=$('fontSize');if(fs)fs.oninput=()=>{S.fontSize=+fs.value;saveAll();const l=$('fontSizeLabel');if(l)l.textContent=t(`Arabische Schriftgröße: ${Math.round(S.fontSize)} sp`,`حجم الخط العربي: ${Math.round(S.fontSize)} sp`)};
 const ts=$('transSize');if(ts)ts.oninput=()=>{S.transliterationSize=+ts.value;saveAll();const l=$('transSizeLabel');if(l)l.textContent=t(`Lateinische Schriftgröße: ${Math.round(S.transliterationSize)} sp`,`حجم الخط اللاتيني: ${Math.round(S.transliterationSize)} sp`)};
 const swT=$('sw_showTranslation');if(swT)swT.onchange=()=>{S.showTranslation=swT.checked;saveAll();render()};
 const swTr=$('sw_showTransliteration');if(swTr)swTr.onchange=()=>{S.showTransliteration=swTr.checked;saveAll();render()};
 /* Gebet */
 document.querySelectorAll('[data-gps]').forEach(b=>b.onclick=acquireLocation);
 const ln=$('btnLocateNow');if(ln)ln.onclick=acquireLocation;
 document.querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>{const c=CITIES[+b.dataset.city];
  S.prayer.lat=c[1];S.prayer.lon=c[2];S.prayer.locationName=c[0];S.prayer.hasLocation=true;gpsMessage='';saveAll();scheduleAdhan();render()});
 const ml=$('btnManualLoc');if(ml)ml.onclick=()=>{
  const lat=parseFloat($('locLat').value.replace(',','.')),lon=parseFloat($('locLon').value.replace(',','.'));
  if(isNaN(lat)||isNaN(lon)||lat<-90||lat>90||lon<-180||lon>180){$('locError').textContent=t('Bitte gültige Koordinaten eingeben (Breite -90..90, Länge -180..180).','أدخل إحداثيات صحيحة (خط العرض -90..90، خط الطول -180..180).');return}
  S.prayer.lat=lat;S.prayer.lon=lon;S.prayer.locationName=$('locName').value;S.prayer.hasLocation=true;gpsMessage='';saveAll();scheduleAdhan();render()};
 const ms=$('methodSel');if(ms)ms.onchange=()=>{S.prayer.method=ms.value;
  if(ms.value==='MASJID_BILAL'){S.prayer.hanafi=false;S.prayer.offsets={FAJR:0,DHUHR:0,ASR:1,MAGHRIB:2,ISHA:0}}
  saveAll();scheduleAdhan();render()};
 document.querySelectorAll('[data-hanafi]').forEach(b=>b.onclick=()=>{S.prayer.hanafi=b.dataset.hanafi==='1';saveAll();render()});
 document.querySelectorAll('[data-offset]').forEach(b=>b.onclick=()=>{const[k,d]=b.dataset.offset.split(':');
  S.prayer.offsets[k]=Math.max(-30,Math.min(30,(S.prayer.offsets[k]||0)+ +d));saveAll();render()});
 const ro=$('btnResetOffsets');if(ro)ro.onclick=()=>{S.prayer.offsets={FAJR:0,DHUHR:0,ASR:0,MAGHRIB:0,ISHA:0};saveAll();render()};
 const swA=$('sw_adhanEnabled');if(swA)swA.onchange=()=>{S.prayer.adhanEnabled=swA.checked;saveAll();
  if(swA.checked&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission();
  scheduleAdhan();render()};
 document.querySelectorAll('[data-sound]').forEach(b=>b.onclick=()=>{S.prayer.adhanSound=b.dataset.sound;saveAll();render()});
 PRAYERS.forEach(([k])=>{const el=$('sw_adhan_'+k);if(el)el.onchange=()=>{S.prayer.adhanPerPrayer[k]=el.checked;saveAll();scheduleAdhan()}});
 const bpOn=$('btnPushOn');if(bpOn)bpOn.onclick=enablePush;
 const bu=$('btnCheckUpdate');if(bu)bu.onclick=async()=>{bu.disabled=true;await checkForPwaUpdate();if(!document.getElementById('updateBanner')){try{sessionStorage.setItem('ad_update_reload','1')}catch(e){}location.reload()}};
 const bi=$('btnInstallApp');if(bi)bi.onclick=async()=>{const ok=await promptInstall();if(!ok){const h=$('installHint');if(h)h.textContent=t('Installieren geht über das Browser-Menü: Brave ☰ → App installieren · Chrome ⋮/Adressleisten-Symbol → App installieren · Edge … → Apps → Diese Website als App installieren. Falls schon installiert: Ad-Darain als App öffnen.','التثبيت من قائمة المتصفح: Brave ☰ ← تثبيت التطبيق · Chrome ⋮ أو أيقونة شريط العنوان ← تثبيت التطبيق · Edge … ← التطبيقات ← تثبيت هذا الموقع كتطبيق.')}};
 const bpOff=$('btnPushOff');if(bpOff)bpOff.onclick=disablePush;
 const bpTest=$('btnPushTest');if(bpTest)bpTest.onclick=testPush;
 const oa=$('btnOpenAdhkar');if(oa)oa.onclick=()=>{S.adhkarOpen=true;render();window.scrollTo(0,0)};
 document.querySelectorAll('[data-qmode]').forEach(b=>b.onclick=()=>{S.qiblaMode=b.dataset.qmode;render()});
 const bc=$('btnCompass');if(bc)bc.onclick=enableCompass;
 const bg=$('btnGpsHeading');if(bg)bg.onclick=enableGpsHeading;
 const cm=$('btnCacheMap');if(cm)cm.onclick=()=>{store.set('mapCached',true);render()};
 const sr=$('btnSunReset');if(sr)sr.onclick=()=>{sunRotation=0;render()};
 const orf=$('btnOnlineRefresh');if(orf)orf.onclick=()=>render();
 const rose=$('sunRose');
 if(rose){let startX=null,startRot=0;
  rose.addEventListener('pointerdown',e=>{startX=e.clientX;startRot=sunRotation;rose.setPointerCapture(e.pointerId)});
  rose.addEventListener('pointermove',e=>{if(startX===null)return;sunRotation=startRot+(e.clientX-startX)/2;rose.style.transform=`rotate(${sunRotation}deg)`});
  rose.addEventListener('pointerup',()=>{startX=null})}
 /* Bilder */
 const ic=$('iconClose');if(ic)ic.onclick=()=>{S.iconOpen=false;render()};
 document.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.tile;
  if(k==='WUDU'){S.iconPage='WUDU';S.wuduIdx=0}
  else if(k==='SALAH'){S.iconPage='SALAH';S.salahIdx=0}
  else if(k==='QIBLA'){S.iconPage='QIBLA'}
  else if(k==='QURAN'){S.iconOpen=false;S.tab=0}
  else if(k==='ADHKAR'){S.iconOpen=false;S.adhkarOpen=true}
  else if(k==='PRAYER'){S.iconOpen=false;S.tab=3}
  render();window.scrollTo(0,0)});
 document.querySelectorAll('[data-iconback]').forEach(b=>b.onclick=()=>{S.iconPage='HOME';render()});
 document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>{if(learnAudio){learnAudio.pause();learnAudio.currentTime=0;learnAudio=null;learnKey=''}
  const[kind,d]=b.dataset.guide.split(':');
  if(kind==='wudu'){const total=window.AD_DATA.wudu.steps.length;S.wuduIdx=+d<0?Math.max(0,S.wuduIdx-1):(S.wuduIdx<total-1?S.wuduIdx+1:0)}
  else{const total=window.AD_DATA.salah.length;S.salahIdx=+d<0?Math.max(0,S.salahIdx-1):(S.salahIdx<total-1?S.salahIdx+1:0)}
  render();window.scrollTo(0,0)});
 document.querySelectorAll('[data-tts]').forEach(b=>b.onclick=()=>{const[kind,lang]=b.dataset.tts.split(':');speakSteps(kind,lang)});
}
/* ---------- Init ---------- */
async function init(){
 try{
  const r=await fetch('quran.php');const d=await r.json();SURAHS=d.surahs||[];
 }catch(e){SURAHS=[]}
 ayahIndex=new Map();
 for(const s of SURAHS)for(const a of s.ayahs)ayahIndex.set(ayahId(s.n,a.n),{surah:s.n,ayah:a.n,en:s.en,ar:a.ar,de:a.de,tr:a.tr});
 $('splash').hidden=true;$('topbar').hidden=false;$('content').hidden=false;$('bottomnav').hidden=false;
 render();scheduleAdhan();
 refreshPushState().then(()=>{if(pushState==='on'){lastPushHash='';syncPushSettings()}if(S.tab===3)render()});
 const adhanParam=new URLSearchParams(location.search).get('adhan');
 if(adhanParam){S.tab=3;render();playAdhanNow();
  history.replaceState(null,'',location.pathname)}
 setInterval(()=>{const el=$('nextPrayer');if(el&&S.prayer.hasLocation){const nx=nextPrayer();el.textContent=t(`Nächstes Gebet: ${nx.label} in ${fmtDur(nx.time-new Date())}`,`الصلاة القادمة: ${nx.label} بعد ${fmtDur(nx.time-new Date())}`)}},1000);
 showInstallGuide();
}
function showInstallGuide(){
 const g=$('installGuide');if(!g||store.get('installDismissed',false))return;
 if(navigator.standalone||window.matchMedia('(display-mode: standalone)').matches){g.hidden=true;return}
 const isiOS=/iPad|iPhone|iPod/.test(navigator.userAgent);
 g.hidden=false;
 if(isiOS){
  g.innerHTML=`<h3 style="margin:0">${t('iPhone/iPad installieren','التثبيت على آيفون/آيباد')}</h3><div class="steps"><div class="step">1<br><span style="font-size:36px">•••</span><br>${t('Drei Punkte antippen','اضغط النقاط الثلاث')}</div><div class="step">2<br><span style="font-size:36px">↑</span><br>${t('Teilen antippen','اضغط مشاركة')}</div><div class="step">3<br><span style="font-size:36px">+</span><br>${t('Zum Home-Bildschirm','إضافة إلى الشاشة الرئيسية')}</div><div class="step">4<br><span style="font-size:36px">✓</span><br>${t('Hinzufügen','إضافة')}</div></div><p>${t('Danach erscheint Ad-Darain wie eine App.','بعد ذلك يظهر الدارين كتطبيق.')}</p><button class="text-btn" id="installClose">${t('Schließen','إغلاق')}</button>`;
 }else{
  g.innerHTML=`<h3 style="margin:0">${t('Ad-Darain als App installieren','تثبيت الدارين كتطبيق')}</h3><p>${t('Brave: Menü ☰ → „App installieren“. Chrome: Symbol in der Adressleiste oder Menü ⋮ → „App installieren“. Edge: Menü … → Apps → „Diese Website als App installieren“.','Brave: القائمة ☰ ← «تثبيت التطبيق». Chrome: أيقونة شريط العنوان أو القائمة ⋮ ← «تثبيت التطبيق». Edge: القائمة … ← التطبيقات ← «تثبيت هذا الموقع كتطبيق».')}</p>${deferredInstall?`<button class="filled-btn" id="installNow">${t('Jetzt installieren','تثبيت الآن')}</button> `:''}<button class="text-btn" id="installClose">${t('Schließen','إغلاق')}</button>`;
  const bn=$('installNow');if(bn)bn.onclick=()=>promptInstall();
 }
 $('installClose').onclick=()=>{g.hidden=true;store.set('installDismissed',true)};
}
document.addEventListener('DOMContentLoaded',init);
