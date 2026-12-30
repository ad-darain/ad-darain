'use strict';
const PWA_VERSION=63;
const APP_VERSION_NAME='3.0.11';
let swRegistration=null;
function updateLang(){try{return JSON.parse(localStorage.getItem('ad_lang')||'"de"')}catch(e){return 'de'}}
function showUpdateBanner(newVersion){
  if(document.getElementById('updateBanner'))return;
  const uLang=updateLang(),arLang=uLang==='ar',enLang=uLang==='en';
  const banner=document.createElement('div');
  banner.id='updateBanner';banner.className='update-banner';banner.setAttribute('role','alert');
  const text=document.createElement('span');
  text.textContent=arLang?('يتوفر تحديث جديد'+(newVersion?' ('+newVersion+')':'')+'. مجاني كصدقة.'):enLang?('A new update is available'+(newVersion?' ('+newVersion+')':'')+'. Free as Sadaqa.'):('Ein neues Update ist verfügbar'+(newVersion?' ('+newVersion+')':'')+'. Kostenlos als Sadaqa.');
  const btn=document.createElement('button');
  btn.type='button';btn.className='filled-btn';btn.textContent=arLang?'حدّث الآن':enLang?'Update now':'Jetzt aktualisieren';
  btn.onclick=async()=>{
    btn.disabled=true;
    btn.textContent=arLang?'جارٍ التحديث…':enLang?'Updating…':'Wird aktualisiert…';
    try{sessionStorage.setItem('ad_update_reload','1')}catch(e){}
    try{
      if(swRegistration){
        await swRegistration.update();
        const w=swRegistration.waiting||swRegistration.installing;
        if(w)w.postMessage({type:'SKIP_WAITING'});
      }
    }catch(e){}
    // Cache-busting navigation: guarantees the fresh index (index.php is the
    // installed start_url) and its ?v= asset references, instead of reloading
    // a stale cached page that would show this banner again.
    setTimeout(()=>{try{location.replace(location.pathname+'?updated='+Date.now())}catch(e){location.reload()}},800);
  };
  banner.append(text,btn);
  document.body.appendChild(banner);
}
async function fetchWithTimeout(url,ms,opts){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{...(opts||{}),signal:c.signal})}finally{clearTimeout(t)}}
async function checkForPwaUpdate(){
  const sources=['https://raw.githubusercontent.com/ad-darain/ad-darain/main/update.json','update.json'];
  const results=await Promise.allSettled(sources.map(async src=>{const r=await fetchWithTimeout(src+'?ts='+Date.now(),8000,{cache:'no-store'});if(!r.ok)throw new Error(src+' HTTP '+r.status);return r.json()}));
  let best=null;for(const x of results){if(x.status==='fulfilled'&&x.value&&Number(x.value.pwaVersion)>0&&(!best||Number(x.value.pwaVersion)>Number(best.pwaVersion)))best=x.value}
  if(best&&Number(best.pwaVersion)>PWA_VERSION)showUpdateBanner(best.versionName||best.androidVersionName||APP_VERSION_NAME);
  else if(best){const b=document.getElementById('updateBanner');if(b)b.remove();}
  try{if(swRegistration)await Promise.race([swRegistration.update(),new Promise(r=>setTimeout(r,8000))])}catch(e){}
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
  }).catch(()=>{});
}
// Update-Check immer beim Start und beim Sichtbar-Werden, auch wenn die
// Service-Worker-Registrierung fehlschlägt oder hängt.
checkForPwaUpdate();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkForPwaUpdate()});
window.addEventListener('online',()=>checkForPwaUpdate());
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(typeof showInstallGuide==='function')showInstallGuide()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;const g=$('installGuide');if(g)g.hidden=true});
async function promptInstall(){if(!deferredInstall)return false;deferredInstall.prompt();const r=await deferredInstall.userChoice;deferredInstall=null;if(r&&r.outcome==='accepted'){const g=$('installGuide');if(g)g.hidden=true}return true}
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('ad_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ad_'+k,JSON.stringify(v))}catch(e){}}};
const S={
 lang:store.get('lang','de'),fontSize:store.get('fontSize',26),showTranslation:store.get('showTranslation',true),
 showTransliteration:store.get('showTransliteration',true),transliterationSize:store.get('transliterationSize',15),translationSize:store.get('translationSize',14),
 repeatOne:store.get('repeatOne',false),playbackMode:store.get('playbackMode',null),bookmarks:store.get('bookmarks',[]),memorizations:store.get('memorizations',{}),
 explicitMark:store.get('explicitMark',null),downloadedSurahs:store.get('downloadedSurahs',[]),downloadedAyahSurahs:store.get('downloadedAyahSurahs',{}),reciterId:store.get('reciterId',7),recitationDownloads:store.get('recitationDownloads',{}),reciters:[],reciterFiles:{},reciterLoading:false,reciterError:'',recitationPlaying:'',recitationPaused:false,recitationDownloading:'',recitationProgress:0,reciterOpen:false,
 prayer:store.get('prayer',{lat:52.52,lon:13.405,hasLocation:false,locationName:'',useGps:false,method:'MWL',hanafi:false,offsets:{FAJR:0,DHUHR:0,ASR:0,MAGHRIB:0,ISHA:0},adhanEnabled:false,adhanSound:'ADHAN',adhanPerPrayer:{FAJR:true,DHUHR:true,ASR:true,MAGHRIB:true,ISHA:true},preAlarmMinutes:0}),
 tab:0,detail:null,adhkarOpen:false,learningOpen:false,iconOpen:false,iconPage:'HOME',
 searchQuery:'',searchResults:[],searchTotal:0,searching:false,memTab:0,adhkarSel:0,childMode:false,
 wuduIdx:0,salahIdx:0,qiblaMode:'KOMPASS',playing:null,isPlaying:false,buffering:false,playbackError:null,downloading:false,downloadDone:0,downloadTotal:0
};
if(typeof S.prayer.preAlarmMinutes!=='number'||isNaN(S.prayer.preAlarmMinutes))S.prayer.preAlarmMinutes=0;
S.prayer.preAlarmMinutes=Math.max(0,Math.min(120,Math.round(S.prayer.preAlarmMinutes)));
if(!S.prayer.offsets)S.prayer.offsets={FAJR:0,DHUHR:0,ASR:0,MAGHRIB:0,ISHA:0};
if(!S.prayer.adhanPerPrayer)S.prayer.adhanPerPrayer={FAJR:true,DHUHR:true,ASR:true,MAGHRIB:true,ISHA:true};
const EN_UI={"1. Halte das Handy flach und die obere Kante in Richtung Sonne.": "1. Hold your phone flat with the top edge pointing towards the sun.", "1. Norden mit einem echten Kompass oder einer Karte bestimmen.": "1. Determine north with a real compass or a map.", "2. Die obere Handykante nach Norden halten.": "2. Hold the top edge of your phone facing north.", "2. Drehe die Rose mit dem Finger, bis die gelbe Sonnen-Markierung oben steht.": "2. Turn the rose with your finger until the yellow sun marker is at the top.", "3. Der Pfeil zeigt dann zur Qibla.": "3. The arrow then points to the Qibla.", "3. Jetzt zeigt der rote Qibla-Pfeil die richtige Richtung.": "3. Now the red Qibla arrow shows the correct direction.", "Ad-Darain": "Ad-Darain", "Ad-Darain 3.0.6 – die Stütze des Diesseits ist der Erfolg des Jenseits. Offline, werbefrei, ohne Tracking, in Deutsch, Arabisch und Englisch.": "Ad-Darain 3.0.6 – the support of this world is success in the Hereafter. Offline, ad-free, no tracking, in German, Arabic and English, offered as Sadaqa.", "Ad-Darain als App installieren": "Install Ad-Darain as an app", "Adhan und Alarme": "Adhan and alarms", "Adhan zur Gebetszeit": "Adhan at prayer time", "Adhan-Stimmen (Wikimedia Commons): Aaqib Azeez CC0 1.0, „Beautiful adhan“ von Adam-synagda CC0 1.0, Mekka Masjid al-Haram von Seyfula Islam CC BY 3.0, Medina Prophetenmoschee von ejaz215 CC BY 3.0. Bearbeitet: Mono, Lautstärke angeglichen.": "Adhan audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0 (Public Domain).", "Adhan-Audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0.": "Adhan audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0.", "Adhkar": "Adhkar", "Adhkar öffnen": "Open Adhkar", "Aktualisieren": "Refresh", "Aktuell ist nur der Standardort Berlin hinterlegt. Die angezeigten Zeiten gelten nicht für deinen Standort und werden deshalb nicht als deine Gebetszeiten dargestellt.": "Currently only the default location Berlin is stored. The times shown do not apply to your location and are therefore not presented as your prayer times.", "Alles Wichtige ist mit Bildern erreichbar. Wudu und Salah können auch vorgelesen werden.": "Everything important can be reached via pictures. Wudu and Salah can also be read aloud.", "Arabischer Text: Uthmani-Schrift wie im gedruckten Mushaf (Tanzil, tanzil.net, CC BY 3.0). Übersetzung: Abu Rida, Deutsch.": "Arabic text: Uthmani script as in the printed Mushaf (Tanzil, tanzil.net, CC BY 3.0). Translation: Abu Rida, German.", "Asr-Madhhab": "Asr Madhhab", "Audio konnte nicht geladen werden": "Audio could not be loaded", "Auf dem iPhone geht Push nur in der installierten App: erst Teilen → Zum Home-Bildschirm, dann Ad-Darain vom Home-Bildschirm öffnen und hier einschalten.": "On iPhone, push only works in the installed app: first Share → Add to Home Screen, then open Ad-Darain from the Home Screen and turn it on here.", "Aufdecken": "Reveal", "Ausschalten fehlgeschlagen. Internet prüfen.": "Turning off failed. Check your internet connection.", "Azan": "Azan", "Bei geöffneter App spielt der Adhan direkt. Bei geschlossener App kommt eine Push-Benachrichtigung: antippen, dann öffnet sich die App und der Adhan spielt. Automatisch wie Android geht auf dem iPhone nicht.": "When the app is open, the Adhan plays directly. When the app is closed, a push notification arrives: tap it, then the app opens and the Adhan plays. Automatic playback like on Android is not possible on iPhone.", "Benachrichtigung mit Azan oder Piepton, offline.": "Notification with Azan or beep, offline.", "Benachrichtigung nicht erlaubt. Bitte erlauben, sonst kommt keine Nachricht.": "Notification not allowed. Please allow it, otherwise no message will arrive.", "Benachrichtigungen sind blockiert. Bitte in den Handy-Einstellungen für Ad-Darain erlauben.": "Notifications are blocked. Please allow them for Ad-Darain in your phone settings.", "Berechnung": "Calculation", "Bilder": "Pictures", "Bitte eine Minute warten, dann erneut testen.": "Please wait one minute, then test again.", "Bitte gültige Koordinaten eingeben (Breite -90..90, Länge -180..180).": "Please enter valid coordinates (latitude -90..90, longitude -180..180).", "Bitte lerne die Gebetsbewegungen zusätzlich mit einer vertrauenswürdigen Person.": "Please also learn the prayer movements with a trusted person.", "Bitte zuerst einen Standort wählen, damit Alarme geplant werden.": "Please select a location first so alarms can be scheduled.", "Bitte zuerst oben einen Standort wählen, dann Push einschalten.": "Please select a location above first, then turn on push.", "Brave: Menü ☰ → „App installieren“ bzw. „Ad-Darain installieren“. Chrome: Symbol rechts in der Adressleiste oder Menü ⋮ → „App installieren“. Edge: Menü … → Apps → „Diese Website als App installieren“. Oder hier:": "Brave: Menu ☰ → „Install app“ or „Install Ad-Darain“. Chrome: icon on the right of the address bar or menu ⋮ → „Install app“. Edge: Menu … → Apps → „Install this site as an app“. Or here:", "Brave: Menü ☰ → „App installieren“. Chrome: Symbol in der Adressleiste oder Menü ⋮ → „App installieren“. Edge: Menü … → Apps → „Diese Website als App installieren“.": "Brave: Menu ☰ → „Install app“. Chrome: icon in the address bar or menu ⋮ → „Install app“. Edge: Menu … → Apps → „Install this site as an app“.", "Breite": "Latitude", "Danach erscheint Ad-Darain wie eine App.": "Ad-Darain will then appear like an app.", "Darstellung": "Display", "Datenschutz": "Privacy", "Datenschutz: Für Push werden nur dein gerundeter Standort (ca. 100 m), Methode, Zeiten-Einstellung, Sprache und die technische Push-Adresse deines Geräts auf dem Server von intrasaar.de gespeichert. Kein Name, keine Werbung. Mit „Push ausschalten“ wird alles auf dem Server gelöscht.": "Privacy: For push, only your rounded location (approx. 100 m), method, time settings, language and your device's technical push address are stored on the intrasaar.de server. No name, no advertising. With „Turn off push“, everything on the server is deleted.", "Der Qibla-Winkel ist erst mit deinem eigenen Standort korrekt. Bitte GPS-Standort übernehmen (oder unten manuell eingeben).": "The Qibla angle is only correct with your own location. Please apply your GPS location (or enter it manually below).", "Deutsch hören": "Listen in German", "Deutsche Übersetzung anzeigen": "Show German translation", "Die App-Sprache ist unabhängig von der Gerätesprache.": "The app language is independent of the device language.", "Die Schritte des Wudu": "The steps of Wudu", "Die Sonne ist jetzt unter dem Horizont. Sonnen-Kompass geht nur bei sichtbarer Sonne.": "The sun is currently below the horizon. The sun compass only works when the sun is visible.", "Dieses Preset ist nur eine Berechnungsmethode: Fajr 18°, Isha 14°, Asr Standard +1 Minute, Maghrib +2 Minuten, sonst 0. Der Standort bleibt der aktuell gewählte (GPS oder manuell); die Zeiten werden für Ort und Datum neu und offline berechnet.": "This preset is only a calculation method: Fajr 18°, Isha 14°, Asr Standard +1 minute, Maghrib +2 minutes, otherwise 0. The location remains the currently selected one (GPS or manual); the times are recalculated for place and date, offline.", "Download fehlgeschlagen, offline nicht verfügbar": "Download failed, not available offline", "Drei Punkte antippen": "Tap the three dots", "Du kannst jeden Schritt wiederholen. Nimm dir Zeit.": "You can repeat every step. Take your time.", "Einfach lernen": "Learn easily", "Erst Push einschalten, dann Test senden.": "Turn on push first, then send a test.", "Erwachsene": "Adults", "Fajr 18°, Isha 14°": "Fajr 18°, Isha 14°", "Fehler: ": "Error: ", "Fertig": "Done", "GPS-Richtung aktiv. Laufe ein paar Meter geradeaus, dann zeigt der Pfeil zur Qibla.": "GPS direction active. Walk a few metres straight ahead, then the arrow will point to the Qibla.", "GPS-Richtung aktivieren": "Activate GPS direction", "GPS-Standort": "GPS location", "GPS-Standort übernehmen": "Apply GPS location", "Gebet": "Prayer", "Gebetszeit": "Prayer time", "Gebetszeiten": "Prayer times", "Gebetszeiten & Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz, github.com/batoulapps/adhan-java). Berechnung rein lokal auf dem Gerät, ohne Netz.": "Prayer times & Qibla: Adhan library by Batoul Apps (MIT licence, github.com/batoulapps/adhan-java). Calculation purely local on the device, without network.", "Gebetszeiten/Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz).": "Prayer times/Qibla: Adhan library by Batoul Apps (MIT licence).", "Gewusst": "Knew it", "Halte dein Gerät flach und drehe dich, bis der Pfeil nach oben zeigt.": "Hold your device flat and turn until the arrow points up.", "Hanafi": "Hanafi", "Heute": "Today", "Hinzufügen": "Add", "Impressum": "Legal notice", "In Karten-App öffnen": "Open in maps app", "Inhalt": "Content", "Installieren geht über das Browser-Menü: Brave ☰ → App installieren · Chrome ⋮/Adressleisten-Symbol → App installieren · Edge … → Apps → Diese Website als App installieren. Falls schon installiert: Ad-Darain als App öffnen.": "Installation is via the browser menu: Brave ☰ → Install app · Chrome ⋮/address bar icon → Install app · Edge … → Apps → Install this site as an app. If already installed: open Ad-Darain as an app.", "Jetzt aktualisieren": "Update now", "Jetzt installieren": "Install now", "Kaaba": "Kaaba", "Karte für diesen Ort herunterladen": "Download map for this place", "Karte offline": "Offline map", "Kein Internet. Nutze Karte offline, Sonne oder Kompass/GPS.": "No internet. Use offline map, sun or compass/GPS.", "Kein Kompasssensor verfügbar. Die App kann die Richtung ohne Sensor nicht selbst bestimmen.": "No compass sensor available. Without a sensor, the app cannot determine the direction itself.", "Kein Standort verfügbar. Bitte GPS einschalten.": "No location available. Please turn on GPS.", "Keine Ergebnisse": "No results", "Keine Gebetszeit verfügbar.": "No prayer time available.", "Keine Lesezeichen gesetzt.": "No bookmarks set.", "Kinder": "Children", "Kompass aktiv. Drehe dich, bis der Pfeil nach oben zeigt.": "Compass active. Turn until the arrow points up.", "Kompass aktivieren": "Activate compass", "Kompass/GPS": "Compass/GPS", "Korrekturen zurücksetzen": "Reset adjustments", "Kurzer, dezenter Piepton statt des Adhan.": "Short, discreet beep instead of the Adhan.", "Lateinische Umschrift (Bismillaahir …)": "Latin transliteration (Bismillaahir …)", "Lerntipp": "Learning tip", "Lesen": "Read", "Lädt …": "Loading …", "Länge": "Longitude", "Medinensisch": "Medinan", "Mekkanisch": "Meccan", "Merke": "Remember", "Merken": "Memorize", "Minuten-Korrektur": "Minute adjustment", "Modus": "Mode", "Morgen- und Abend-Adhkar, offline lesbar.": "Morning and evening Adhkar, readable offline.", "Nach arabisch oder Deutsch suchen": "Search in Arabic or German", "Nicht gewusst": "Didn't know", "Noch kein Standort gewählt. Standard: Berlin.": "No location selected yet. Default: Berlin.", "Noch kein Standort übernommen. Die Zeiten für den Standardort Berlin werden hier bewusst nicht als deine Zeiten angezeigt.": "No location applied yet. The times for the default location Berlin are deliberately not shown here as your times.", "Noch keine Karte für diesen Ort gespeichert. Einmal mit Internet laden, danach offline nutzbar.": "No map saved for this place yet. Load it once with internet, then it can be used offline.", "Noch keine Verse zum Merken.<br>Im Lesen-Tab auf „☆ Merken“ tippen.": "No verses to memorize yet.<br>Tap „☆ Memorize“ in the Read tab.", "Norden ist auf der Karte immer oben. Der Qibla-Winkel gilt ab deinem Standort.": "North is always at the top of the map. The Qibla angle applies from your location.", "Nächstes Gebet: bitte zuerst Standort übernehmen.": "Next prayer: please apply a location first.", "Oder manuell:": "Or manually:", "Oder weiter unten bei „Standort“ direkt Saarbrücken auswählen.": "Or select Saarbrücken directly below under „Location“.", "Online": "Online", "Optional pro Gebet, Bereich −30 bis +30 Minuten. Standard 0. Die Zeiten werden aus Methode, Standort, Datum und Madhhab berechnet; Korrekturen verschieben nur das jeweilige Ergebnis.": "Optional per prayer, range −30 to +30 minutes. Default 0. The times are calculated from method, location, date and Madhhab; adjustments only shift the respective result.", "Optionen": "Options", "Ortsname (optional)": "Place name (optional)", "PC installieren (Brave / Chrome / Edge)": "Install on PC (Brave / Chrome / Edge)", "Piepton": "Beep", "Push ausgeschaltet, Daten auf dem Server gelöscht.": "Push turned off, data on the server deleted.", "Push ausschalten": "Turn off push", "Push eingeschaltet. Mit „Test senden“ kannst du es prüfen.": "Push turned on. You can check it with „Send test“.", "Push einschalten": "Turn on push", "Push ist ausgeschaltet.": "Push is turned off.", "Push ist eingeschaltet.": "Push is turned on.", "Push konnte nicht eingeschaltet werden. Internet prüfen und noch einmal versuchen.": "Push could not be turned on. Check your internet connection and try again.", "Push wird auf diesem Gerät/Browser nicht unterstützt. iPhone: erst über „Zum Home-Bildschirm“ installieren (iOS 16.4+), dann hier einschalten.": "Push is not supported on this device/browser. iPhone: first install via „Add to Home Screen“ (iOS 16.4+), then turn it on here.", "Push-Benachrichtigung bei geschlossener App": "Push notification when app is closed", "Push-Status wird geprüft …": "Checking push status …", "Qibla": "Qibla", "Quelle: ": "Source: ", "Quellen & Hinweis": "Sources & note", "Quran hören": "Listen to Quran", "Richtung nach Mekka": "Direction to Makkah", "Richtung nach Mekka, berechnet aus deinem Standort – ohne Internet.": "Direction to Makkah, calculated from your location – without internet.", "Rose zurücksetzen": "Reset rose", "Salah": "Salah", "Schließen": "Close", "Schnellauswahl:": "Quick selection:", "So findest du die Richtung:": "How to find the direction:", "So geht es:": "How it works:", "Sonne": "Sun", "Sprache": "Language", "Standort": "Location", "Standort fehlt – Zeiten nicht für deinen Ort": "Location missing – times are not for your location", "Standort ist noch der Standard (Berlin).": "Location is still the default (Berlin).", "Standort jetzt ermitteln": "Get location now", "Standort per GPS": "Location via GPS", "Standort verwenden": "Use location", "Standort wird ermittelt …": "Determining location …", "Standort übernehmen": "Apply location", "Standortdienst nicht verfügbar": "Location service not available", "Start/Stop: gleicher Knopf stoppt. Echte Audiodatei, keine Geräte-Stimme.": "Start/Stop: the same button stops. Real audio file, no device voice.", "Suche": "Search", "Teilen antippen": "Tap Share", "Test fehlgeschlagen. Internet prüfen.": "Test failed. Check your internet connection.", "Test fehlgeschlagen. Push einmal aus- und wieder einschalten.": "Test failed. Turn push off and on again once.", "Test gesendet – Nachricht müsste gleich kommen.": "Test sent – the message should arrive shortly.", "Test senden": "Send test", "Tippe auf ein großes Bild": "Tap a large picture", "Ton zur Gebetszeit": "Sound at prayer time", "Transliteration anzeigen": "Show transliteration", "Transliteration: alquran.cloud. Koran-Audio: Quran Foundation (quran.com).": "Transliteration: alquran.cloud. Quran audio: Quran Foundation (quran.com).", "Update 2.6.8 – Englisch als dritte Sprache. Zukünftige Updates werden aus GitHub bezogen. Kostenlos als Sadaqa.": "Update 2.6.8 – English as third language. Future updates are obtained from GitHub. Free as Sadaqa.", "Verbergen": "Hide", "Verse": "Verses", "Weiter": "Next", "Weiterlesen": "Continue reading", "Wiederholen": "Retry", "Winkel aus gewählter Methode": "Angles from selected method", "Wudu": "Wudu", "Wudu lernen": "Learn Wudu", "Zum Home-Bildschirm": "Add to Home Screen", "Zur Gebetszeit kommt eine Nachricht aufs Handy. Antippen öffnet Ad-Darain und spielt den Adhan. Voraussetzung iPhone/iPad: App über „Zum Home-Bildschirm“ installiert, iOS 16.4 oder neuer.": "At prayer time, a message arrives on your phone. Tapping it opens Ad-Darain and plays the Adhan. Requirement iPhone/iPad: app installed via „Add to Home Screen“, iOS 16.4 or newer.", "Zurück": "Back", "iPhone/iPad installieren": "Install on iPhone/iPad", "Über": "About", "‹ Zurück": "‹ Back", "↻ Ein Ayah: An": "↻ One Ayah: On", "↻ Ein Ayah: Aus": "↻ One Ayah: Off", "▶ Adhan abspielen": "▶ Play Adhan", "✓ Merken": "✓ Memorize", "✓ Offline verfügbar": "✓ Available offline", "⬇ Sure laden": "⬇ Download Surah", "＋ Merken": "＋ Memorize"};
const EN_DATA={"Morgen-Adhkar": "Morning Adhkar", "Morgen": "Morning", "Zu sprechen nach dem Fajr-Gebet bis zum Sonnenaufgang. Einzelne Adhkar werden mehrfach wiederholt (Angabe bei der Quelle).": "To be recited after the Fajr prayer until sunrise. Some adhkar are repeated several times (as noted with the source).", "Allah – kein Gott ist da außer Ihm, dem Lebendigen, dem Ewigen. Ihn ergreift weder Schlummer noch Schlaf. Ihm gehört, was in den Himmeln und was auf der Erde ist. Wer ist es, der bei Ihm Fürsprache einlegen könnte außer mit Seiner Erlaubnis? Er weiß, was vor ihnen und was hinter ihnen liegt; sie aber begreifen nichts von Seinem Wissen, es sei denn das, was Er will. Weit reicht Sein Thron über die Himmel und die Erde, und es fällt Ihm nicht schwer, sie zu bewahren. Und Er ist der Hohe, der Erhabene.": "Allah – there is no god but Him, the Living, the Eternal. Neither drowsiness nor sleep overtakes Him. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what is behind them, and they encompass nothing of His knowledge except what He wills. His Throne extends over the heavens and the earth, and preserving them does not tire Him. And He is the Most High, the Most Great.", "Qur'an 2:255 · al-Baqara": "Qur'an 2:255 · al-Baqara", "Sprich: Er ist Allah, ein Einziger; Allah, der Ewige. Er zeugt nicht und ist nicht gezeugt worden, und keiner ist Ihm ebenbürtig. Sprich: Ich nehme Zuflucht beim Herrn des Frühlichts vor dem Übel dessen, was Er erschaffen hat, vor dem Übel der Dunkelheit, wenn sie hereinbricht, vor dem Übel der Knotenanbläserinnen und vor dem Übel eines Neiders, wenn er neidet. Sprich: Ich nehme Zuflucht beim Herrn der Menschen, dem König der Menschen, dem Gott der Menschen, vor dem Übel des Einflüsterers, der entweicht und wiederkehrt, der in die Herzen der Menschen einflüstert, sei er aus den Dschinn oder den Menschen.": "Say: He is Allah, the One; Allah, the Eternal. He neither begets nor is He begotten, and there is none like Him. Say: I seek refuge with the Lord of the daybreak from the evil of what He has created, from the evil of the darkness when it settles, from the evil of the blowers on knots, and from the evil of an envier when he envies. Say: I seek refuge with the Lord of mankind, the King of mankind, the God of mankind, from the evil of the whisperer who withdraws and returns, who whispers into the hearts of mankind, whether from among the jinn or mankind.", "3× · Qur'an 112–114": "3× · Qur'an 112–114", "Wir haben den Morgen erreicht und die Herrschaft gehört Allah, und alles Lob gebührt Allah. Es gibt keinen Gott außer Allah allein, ohne Teilhaber; Ihm gehört die Herrschaft und Ihm gebührt das Lob, und Er ist zu allem fähig. Mein Herr, ich bitte Dich um das Gute dieses Tages und des Tages danach, und ich suche Zuflucht bei Dir vor dem Schlechten dieses Tages und des Tages danach. Mein Herr, ich suche Zuflucht bei Dir vor Trägheit und dem Übel des hohen Alters. Mein Herr, ich suche Zuflucht bei Dir vor der Strafe des Feuers und der Strafe des Grabes.": "We have entered the morning and sovereignty belongs to Allah, and all praise is due to Allah. There is no god but Allah alone, without partner; to Him belongs sovereignty and to Him belongs praise, and He is able to do all things. My Lord, I ask You for the good of this day and of the day after it, and I seek refuge with You from the evil of this day and of the day after it. My Lord, I seek refuge with You from laziness and the evil of old age. My Lord, I seek refuge with You from the punishment of the Fire and the punishment of the grave.", "Sahih Muslim 2723": "Sahih Muslim 2723", "O Allah, mit Dir haben wir den Morgen erreicht, mit Dir den Abend, mit Dir leben wir und mit Dir sterben wir, und zu Dir ist die Auferstehung.": "O Allah, by You we have entered the morning, by You we enter the evening, by You we live and by You we die, and to You is the resurrection.", "Jami' at-Tirmidhi 3391": "Jami' at-Tirmidhi 3391", "O Allah, Du bist mein Herr, es gibt keinen Gott außer Dir. Du hast mich erschaffen, und ich bin Dein Diener. Ich halte an Deinem Bund und Versprechen fest, soweit ich kann. Ich suche Zuflucht bei Dir vor dem Übel, das ich begangen habe. Ich bekenne Dir gegenüber Deine Gnade an mir und bekenne Dir meine Sünde. So vergib mir, denn niemand vergibt die Sünden außer Dir.": "O Allah, You are my Lord; there is no god but You. You created me and I am Your servant. I hold fast to Your covenant and promise as much as I am able. I seek refuge with You from the evil I have committed. I acknowledge before You Your favour upon me, and I confess to You my sin. So forgive me, for no one forgives sins except You.", "Sahih al-Bukhari 6306": "Sahih al-Bukhari 6306", "Ich bin zufrieden mit Allah als meinem Herrn, mit dem Islam als meiner Religion und mit Muhammad – Allahs Segen und Friede auf ihm – als meinem Propheten.": "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad – may Allah's blessings and peace be upon him – as my Prophet.", "3× · Sunan Abi Dawud 5072": "3× · Sunan Abi Dawud 5072", "Im Namen Allahs, dessen Name nichts auf der Erde und nichts im Himmel schaden kann; und Er ist der Allhörende, der Allwissende.": "In the name of Allah, with whose name nothing on earth and nothing in the heavens can cause harm; and He is the All-Hearing, the All-Knowing.", "3× · Sunan Abi Dawud 5088": "3× · Sunan Abi Dawud 5088", "Allah genügt mir. Es gibt keinen Gott außer Ihm. Auf Ihn habe ich vertraut, und Er ist der Herr des gewaltigen Thrones.": "Allah is sufficient for me. There is no god but Him. In Him I have placed my trust, and He is the Lord of the mighty Throne.", "7× · Sunan Abi Dawud 5081": "7× · Sunan Abi Dawud 5081", "Es gibt keinen Gott außer Allah allein, ohne Teilhaber. Ihm gehört die Herrschaft und Ihm gebührt das Lob, und Er ist zu allem fähig.": "There is no god but Allah alone, without partner. To Him belongs sovereignty and to Him belongs praise, and He is able to do all things.", "10× · Sahih al-Bukhari 3293": "10× · Sahih al-Bukhari 3293", "Gepriesen sei Allah und Ihm gebührt das Lob.": "Glory be to Allah, and praise is due to Him.", "100× · Sahih Muslim 2692": "100× · Sahih Muslim 2692", "Ich bitte Allah um Vergebung und wende mich Ihm reuevoll zu.": "I ask Allah for forgiveness and turn to Him in repentance.", "100× · Sahih Muslim 2702": "100× · Sahih Muslim 2702", "Abend-Adhkar": "Evening Adhkar", "Abend": "Evening", "Zu sprechen nach dem Asr-Gebet bis zum Beginn der Nacht. Einzelne Adhkar werden mehrfach wiederholt (Angabe bei der Quelle).": "To be recited after the Asr prayer until the beginning of the night. Some adhkar are repeated several times (as noted with the source).", "Wir haben den Abend erreicht und die Herrschaft gehört Allah, und alles Lob gebührt Allah. Es gibt keinen Gott außer Allah allein, ohne Teilhaber; Ihm gehört die Herrschaft und Ihm gebührt das Lob, und Er ist zu allem fähig. Mein Herr, ich bitte Dich um das Gute dieser Nacht und dessen, was danach kommt, und ich suche Zuflucht bei Dir vor dem Schlechten dieser Nacht und dessen, was danach kommt. Mein Herr, ich suche Zuflucht bei Dir vor Trägheit und dem Übel des hohen Alters. Mein Herr, ich suche Zuflucht bei Dir vor der Strafe des Feuers und der Strafe des Grabes.": "We have entered the evening and sovereignty belongs to Allah, and all praise is due to Allah. There is no god but Allah alone, without partner; to Him belongs sovereignty and to Him belongs praise, and He is able to do all things. My Lord, I ask You for the good of this night and of what comes after it, and I seek refuge with You from the evil of this night and of what comes after it. My Lord, I seek refuge with You from laziness and the evil of old age. My Lord, I seek refuge with You from the punishment of the Fire and the punishment of the grave.", "O Allah, mit Dir haben wir den Abend erreicht, mit Dir den Morgen, mit Dir leben wir und mit Dir sterben wir, und zu Dir ist die Rückkehr.": "O Allah, by You we have entered the evening, by You we enter the morning, by You we live and by You we die, and to You is the return.", "Ich suche Zuflucht bei den vollkommenen Worten Allahs vor dem Übel dessen, was Er erschaffen hat.": "I seek refuge in the perfect words of Allah from the evil of what He has created.", "3× · Sahih Muslim 2709": "3× · Sahih Muslim 2709", "Quellen: Qur'an (Uthmani-Text, Tanzil, CC BY 3.0 – tanzil.net) und authentische Hadith-Sammlungen (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami' at-Tirmidhi). Die klassischen Texte sind gemeinfrei; Zusammenstellung, Umschrift und deutsche Übersetzung wurden für diese App erstellt. Bitte die Texte vor Veröffentlichung fachlich prüfen lassen.": "Sources: Qur'an (Uthmani text, Tanzil, CC BY 3.0 – tanzil.net) and authentic hadith collections (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami' at-Tirmidhi). The classical texts are in the public domain; the compilation, transliteration and translation were created for this app. Please have the texts reviewed by a qualified person before publication.", "Wudu ist die rituelle Reinigung vor dem Gebet. Lerne die Schritte in Ruhe und wähle den Erwachsenen- oder Kindermodus. Die Darstellung folgt dem Verständnis von Qur'an und Sunnah nach Ahlus-Sunnah wal-Jama'ah. Wo die vier Rechtsschulen Details unterschiedlich beurteilen, wird dies sachlich erwähnt.": "Wudu is the ritual purification before prayer. Learn the steps calmly and choose adult or children's mode. The presentation follows the understanding of the Qur'an and Sunnah according to Ahlus-Sunnah wal-Jama'ah. Where the four schools of law assess details differently, this is mentioned factually.", "Absicht (Niyyah)": "Intention (Niyyah)", "Fasse im Herzen den Entschluss, dich für Allah zu reinigen. Die Absicht muss nicht laut ausgesprochen werden; ein lautes Aussprechen ist nicht überliefert.": "Resolve in your heart to purify yourself for Allah. The intention does not need to be spoken aloud; speaking it aloud is not transmitted.", "Denke in deinem Herzen: Ich wasche mich jetzt für Allah.": "Think in your heart: I am now washing myself for Allah.", "Grundlage: Sahih al-Bukhari 1. Die Bewertung der Niyyah ist je Madhhab unterschiedlich.": "Basis: Sahih al-Bukhari 1. The assessment of the Niyyah differs according to the madhhab.", "Die Rechtsschulen unterscheiden sich darin, ob die Niyyah Pflicht oder Sunnah ist.": "The schools of law differ as to whether the Niyyah is obligatory or Sunnah.", "Bismillah": "Bismillah", "Sage vor dem Beginn „Bismillah“. Die Rechtsschulen bewerten die Tasmiyah unterschiedlich: als Sunnah oder als Bedingung für die Gültigkeit.": "Say “Bismillah” before beginning. The schools of law assess the Tasmiyah differently: as Sunnah or as a condition for validity.", "Sage: Bismillah.": "Say: Bismillah.", "Sunan Abi Dawud 101; al-Albani: Sahih.": "Sunan Abi Dawud 101; al-Albani: Sahih.", "Im Namen Allahs.": "In the name of Allah.", "Sunan Abi Dawud 101": "Sunan Abi Dawud 101", "Hände waschen": "Washing the hands", "Wasche beide Hände bis zu den Handgelenken dreimal, beginnend mit der rechten Hand.": "Wash both hands up to the wrists three times, beginning with the right hand.", "Wasche deine Hände dreimal. Beginne mit rechts.": "Wash your hands three times. Begin with the right.", "Sahih al-Bukhari 159.": "Sahih al-Bukhari 159.", "Mund ausspülen": "Rinsing the mouth", "Nimm Wasser in den Mund, bewege es im Mund und spucke es aus. Die Sunnah ist, dies dreimal zu tun.": "Take water into your mouth, move it around in your mouth and spit it out. The Sunnah is to do this three times.", "Nimm Wasser in den Mund, bewege es und spucke es aus. Am besten dreimal.": "Take water into your mouth, move it around and spit it out. Best done three times.", "Sahih al-Bukhari 159; Sahih Muslim 226.": "Sahih al-Bukhari 159; Sahih Muslim 226.", "Nase reinigen": "Cleaning the nose", "Ziehe Wasser in die Nase und putze sie, die Sunnah ist dreimal. Wer fastet, soll dabei nicht übertrieben tief einziehen.": "Draw water into your nose and clean it; the Sunnah is three times. Whoever is fasting should not draw it in excessively deeply.", "Nimm Wasser in die Nase und putze sie. Am besten dreimal.": "Take water into your nose and clean it. Best done three times.", "Gesicht waschen": "Washing the face", "Wasche das ganze Gesicht dreimal: vom Haaransatz bis zum Kinn und von Ohr zu Ohr. Achte auf Augenwinkel, Bart und Hautfalten.": "Wash the whole face three times: from the hairline to the chin and from ear to ear. Pay attention to the corners of the eyes, the beard and skin folds.", "Wasche dein ganzes Gesicht dreimal.": "Wash your whole face three times.", "Qur'an 5:6; Sahih al-Bukhari 159.": "Qur'an 5:6; Sahih al-Bukhari 159.", "Arme waschen": "Washing the arms", "Wasche beide Arme bis einschließlich der Ellbogen dreimal, beginnend mit dem rechten Arm.": "Wash both arms up to and including the elbows three times, beginning with the right arm.", "Wasche deine Arme bis zu den Ellbogen dreimal. Beginne mit rechts.": "Wash your arms up to the elbows three times. Begin with the right.", "Kopf abwischen": "Wiping the head", "Wische mit nassen Händen einmal über den Kopf, vom Vorderkopf bis zum Nacken und wieder zurück.": "Wipe once over the head with wet hands, from the front of the head to the nape and back again.", "Streiche mit nassen Händen über deinen Kopf.": "Pass your wet hands over your head.", "Ohren abwischen": "Wiping the ears", "Wische die Ohren mit den Zeigefingern innen und den Daumen außen. Die Ohren werden wie der Kopf behandelt.": "Wipe the ears with the index fingers on the inside and the thumbs on the outside. The ears are treated like the head.", "Wische deine Ohren mit den nassen Händen ab.": "Wipe your ears with your wet hands.", "Jami' at-Tirmidhi 36; Sunan an-Nasa'i 102; al-Albani: Sahih.": "Jami' at-Tirmidhi 36; Sunan an-Nasa'i 102; al-Albani: Sahih.", "Füße waschen": "Washing the feet", "Wasche beide Füße bis einschließlich der Knöchel dreimal, beginnend mit rechts. Reinige auch die Zwischenräume der Zehen.": "Wash both feet up to and including the ankles three times, beginning with the right. Also clean between the toes.", "Wasche deine Füße bis zu den Knöcheln dreimal. Beginne mit rechts.": "Wash your feet up to the ankles three times. Begin with the right.", "Dua nach dem Wudu": "Dua after Wudu", "Sprich nach dem Abschluss des Wudu die Shahada. Sie ist die klare, authentisch überlieferte Dua nach dem Wudu.": "After completing Wudu, recite the Shahada. It is the clear, authentically transmitted dua after Wudu.", "Sage langsam die Shahada. Allah öffnet dafür die Tore des Paradieses.": "Say the Shahada slowly. Allah opens the gates of Paradise for it.", "Sahih Muslim 234.": "Sahih Muslim 234.", "Ich bezeuge, dass es keinen Gott außer Allah gibt, Ihn allein, ohne Teilhaber, und ich bezeuge, dass Muhammad Sein Diener und Gesandter ist.": "I bear witness that there is no god but Allah, Him alone, without partner, and I bear witness that Muhammad is His servant and Messenger.", "Sahih Muslim 234": "Sahih Muslim 234", "Die vier Rechtsschulen": "The four schools of law", "Die Grundpflichten sind gemeinsam. Unterschiede betreffen vor allem Details. Für die eigene Praxis ist die Rechtsschule maßgeblich, der man folgt.": "The basic obligations are shared. Differences concern mainly details. For one's own practice, the school of law one follows is decisive.", "Gemeinsame Pflichtteile": "Shared obligatory parts", "Gesicht waschen, beide Arme bis zu den Ellbogen waschen, den Kopf abwischen und beide Füße bis zu den Knöcheln waschen.": "Washing the face, washing both arms up to the elbows, wiping the head and washing both feet up to the ankles.", "Niyyah und Bismillah": "Niyyah and Bismillah", "Die Schulen bewerten Niyyah und Tasmiyah unterschiedlich: als Pflicht, Bedingung oder Sunnah.": "The schools assess Niyyah and Tasmiyah differently: as an obligation, a condition or Sunnah.", "Reihenfolge und Muwalat": "Order and Muwalat", "Auch Tartib (Reihenfolge) und Muwalat (unmittelbare Aufeinanderfolge) werden nicht in allen Schulen gleich beurteilt.": "Tartib (order) and Muwalat (immediate succession) are also not assessed the same way in all schools.", "Häufige Fehler": "Common mistakes", "Absicht laut aussprechen": "Speaking the intention aloud", "Die Niyyah gehört ins Herz. Ein festes lautes Aussprechen ist nicht überliefert.": "The Niyyah belongs in the heart. Speaking it aloud in a fixed form is not transmitted.", "Wasser verschwenden": "Wasting water", "Wudu braucht wenig Wasser. Übertriebener Verbrauch widerspricht der Sunnah.": "Wudu needs little water. Excessive use contradicts the Sunnah.", "Gesicht unvollständig waschen": "Washing the face incompletely", "Augenwinkel, Bart und Hautfalten müssen mit Wasser erreicht werden.": "The corners of the eyes, the beard and skin folds must be reached with water.", "Ellbogen und Knöchel auslassen": "Leaving out the elbows and ankles", "Die Ellbogen und Knöchel gehören mit zum Pflichtbereich.": "The elbows and ankles are part of the obligatory area.", "Kopf nur teilweise abwischen": "Wiping only part of the head", "Nach der Sunnah wird über den Kopf gewischt; die genaue Mindestfläche ist je Schule unterschiedlich.": "According to the Sunnah, one wipes over the head; the exact minimum area differs according to the school.", "Zwischenräume vergessen": "Forgetting the spaces in between", "Zwischen den Zehen und in Hautfalten soll Wasser gelangen.": "Water should reach between the toes and into skin folds.", "Was bricht den Wudu?": "What breaks Wudu?", "Die folgenden Punkte gelten nach überwiegender Auffassung. Details können sich je Rechtsschule unterscheiden.": "The following points apply according to the predominant view. Details may differ according to the school of law.", "Ausscheidungen": "Discharge", "Urin, Stuhl und Wind brechen den Wudu.": "Urine, stool and wind break Wudu.", "Tiefer Schlaf und Bewusstlosigkeit": "Deep sleep and unconsciousness", "Nach überwiegender Auffassung bricht tiefer Schlaf oder Bewusstlosigkeit den Wudu. Leichter Schlaf im Sitzen wird unterschiedlich beurteilt.": "According to the predominant view, deep sleep or unconsciousness breaks Wudu. Light sleep while sitting is assessed differently.", "Menstruation und Wochenbett": "Menstruation and postnatal bleeding", "Sie erfordern Ghusl, nicht nur Wudu. Einzelheiten klärt die jeweilige Rechtsschule.": "They require Ghusl, not only Wudu. The respective school of law clarifies the details.", "Tayammum und Ghusl": "Tayammum and Ghusl", "Tayammum": "Tayammum", "Wenn kein Wasser vorhanden ist oder seine Verwendung wegen Krankheit nicht möglich ist, darf Tayammum verrichtet werden: mit reinem Erdreich einmal die Hände anschlagen, Gesicht und Hände abwischen. Qur'an 4:43, 5:6; Sahih al-Bukhari 334.": "If no water is available, or using it is not possible due to illness, Tayammum may be performed: strike pure earth once with the hands, and wipe the face and hands. Qur'an 4:43, 5:6; Sahih al-Bukhari 334.", "Ghusl": "Ghusl", "Ghusl ist die vollständige Waschung des Körpers, z. B. nach Janabah, Menstruation oder Wochenbett. Wudu ersetzt ihn nicht.": "Ghusl is the complete washing of the body, e.g. after Janabah, menstruation or postnatal bleeding. Wudu does not replace it.", "Lerne die Reihenfolge langsam. Es ist besser, jeden Schritt vollständig und ruhig auszuführen, als schnell viele Schritte zu machen.": "Learn the order slowly. It is better to carry out each step completely and calmly than to do many steps quickly.", "Merke: Beginne mit Bismillah, wasche rechts zuerst und nimm dir Zeit. Wudu ist keine Prüfung; Allah sieht deine Bemühung.": "Remember: begin with Bismillah, wash the right side first and take your time. Wudu is not a test; Allah sees your effort.", "Quellen: Qur'an 5:6 und 4:43; Sahih al-Bukhari 1, 159 und 334; Sahih Muslim 226 und 234; Sunan Abi Dawud 101; Jami' at-Tirmidhi 36; Sunan an-Nasa'i 102. Die Texte wurden für diese App zusammengestellt. Bitte vor Veröffentlichung fachlich prüfen lassen.": "Sources: Qur'an 5:6 and 4:43; Sahih al-Bukhari 1, 159 and 334; Sahih Muslim 226 and 234; Sunan Abi Dawud 101; Jami' at-Tirmidhi 36; Sunan an-Nasa'i 102. The texts were compiled for this app. Please have them reviewed by a qualified person before publication.", "Hinweis: Die zusätzliche Bitte „Allahumma ij'alni min at-tawwabin ...“ ist bei at-Tirmidhi 55 überliefert, aber in der Überlieferung umstritten. Hier wird die klare Fassung aus Sahih Muslim 234 verwendet.": "Note: The additional supplication “Allahumma ij'alni min at-tawwabin ...” is transmitted in at-Tirmidhi 55, but is disputed in its transmission. Here the clear wording from Sahih Muslim 234 is used.", "Vorbereitung und Niyya": "Preparation and Niyya", "Wudu oder Ghusl, saubere Kleidung und Platz, Gesicht zur Qibla. Absicht im Herzen: welches Gebet, Sunnah oder Fard. Blick zum Sujud-Punkt.": "Wudu or Ghusl, clean clothing and place, face towards the Qibla. Intention in the heart: which prayer, Sunnah or Fard. Gaze at the place of sujud.", "Adhan und Iqama": "Adhan and Iqama", "Vor dem Pflichtgebet Adhan, dann Iqamat as-Salah: Allahu Akbar, Allahu Akbar, Qad qamatis-salah, Qad qamatis-salah. Einreihen, Absicht im Herzen.": "Before the obligatory prayer, the Adhan, then Iqamat as-Salah: Allahu Akbar, Allahu Akbar, Qad qamatis-salah, Qad qamatis-salah. Line up, intention in the heart.", "Rakat Tabelle": "Rakat table", "Fajr: zwei Sunnah, zwei Fard. Dhuhr: vier Sunnah, vier Fard, zwei Sunnah. Asr: vier Fard. Maghrib: drei Fard, zwei Sunnah. Isha: vier Fard, zwei Sunnah, dann Witr drei.": "Fajr: two Sunnah, two Fard. Dhuhr: four Sunnah, four Fard, two Sunnah. Asr: four Fard. Maghrib: three Fard, two Sunnah. Isha: four Fard, two Sunnah, then Witr three.", "Takbirat al-Ihram": "Takbirat al-Ihram", "Hände hoch, Daumen an Ohrläppchen oder zu Schultern: Allahu Akbar. Rechte Hand auf linke.": "Hands raised, thumbs at the earlobes or to the shoulders: Allahu Akbar. Right hand over the left.", "Subhanaka": "Subhanaka", "Subhanaka Allahumma wa bihamdika, wa tabarakasmuka, wa taala jadduka, wa la ilaha ghayruk.": "Subhanaka Allahumma wa bihamdika, wa tabarakasmuka, wa taala jadduka, wa la ilaha ghayruk.", "Audhu und Fatiha": "Audhu and Fatiha", "Audhu billahi minash-shaytanir-rajim. Bismillahir-rahmanir-rahim. Alhamdu lillahi rabbil-alamin, ar-rahmanir-rahim, maliki yawmid-din, iyyaka nabudu wa iyyaka nastain, ihdinas-siratal-mustaqim, siratal-ladhina anamta alayhim, ghayril-maghdubi alayhim wa lad-dallin. Amin.": "Audhu billahi minash-shaytanir-rajim. Bismillahir-rahmanir-rahim. Alhamdu lillahi rabbil-alamin, ar-rahmanir-rahim, maliki yawmid-din, iyyaka nabudu wa iyyaka nastain, ihdinas-siratal-mustaqim, siratal-ladhina anamta alayhim, ghayril-maghdubi alayhim wa lad-dallin. Amin.", "Sure erste zwei Rakat": "Surah in the first two rakats", "Nach Fatiha Sure oder Ayat, Beispiel Al-Kawthar oder Al-Ikhlas. Nur erste zwei Rakat.": "After the Fatiha, a surah or ayat, for example Al-Kawthar or Al-Ikhlas. Only in the first two rakats.", "Laut oder leise?": "Aloud or quietly?", "Laut erste zwei Rakat bei Fajr, Maghrib, Isha. Leise Dhuhr, Asr und dritte und vierte Raka.": "Aloud in the first two rakats at Fajr, Maghrib and Isha. Quietly at Dhuhr and Asr, and in the third and fourth raka.", "Ruku": "Ruku", "Allahu Akbar, Hände auf Knie, Rücken gerade, Blick zum Sujud-Punkt. dreimal Subhana Rabbiyal-Adhim.": "Allahu Akbar, hands on the knees, back straight, gaze at the place of sujud. Subhana Rabbiyal-Adhim, three times.", "Aufrichten": "Rising up", "Sami Allahu liman hamidah. Rabbana wa lakal-hamd.": "Sami Allahu liman hamidah. Rabbana wa lakal-hamd.", "Erster Sujud": "First sujud", "Allahu Akbar, Hände, Nase, Stirn auf Boden. dreimal Subhana Rabbiyal-Ala.": "Allahu Akbar, hands, nose and forehead on the ground. Subhana Rabbiyal-Ala, three times.", "Jalsa": "Jalsa", "Allahu Akbar, sitzen: Rabbi-ghfir li, ghfir li, dreimal. Dann zweiter Sujud.": "Allahu Akbar, sit: Rabbi-ghfir li, ghfir li, three times. Then the second sujud.", "Zweiter Sujud": "Second sujud", "Allahu Akbar, Sujud wie erster: dreimal Subhana Rabbiyal-Ala. Dann aufstehen Allahu Akbar zur nächsten Raka.": "Allahu Akbar, sujud like the first: Subhana Rabbiyal-Ala, three times. Then stand up, Allahu Akbar, for the next raka.", "Zweite Raka": "Second raka", "Ohne Takbirat al-Ihram und ohne Subhanaka: Fatiha + Sure, Beispiel Al-Ikhlas, dann Ruku und zwei Sujud.": "Without Takbirat al-Ihram and without Subhanaka: Fatiha + a surah, for example Al-Ikhlas, then Ruku and two sujud.", "Tashahhud mit Finger": "Tashahhud with the finger", "Sitzen, Daumen und Mittelfinger Kreis, Zeigefinger heben bei Ashhadu an la ilaha, senken vor illallah. At-tahiyyatu lillahi was-salawatu wat-tayyibat, as-salamu alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh, as-salamu alayna wa ala ibadillahis-salihin, ashhadu an la ilaha illallah wa ashhadu anna Muhammadan abduhu wa rasuluh.": "Sit, thumb and middle finger forming a circle, raise the index finger at Ashhadu an la ilaha, lower it before illallah. At-tahiyyatu lillahi was-salawatu wat-tayyibat, as-salamu alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh, as-salamu alayna wa ala ibadillahis-salihin, ashhadu an la ilaha illallah wa ashhadu anna Muhammadan abduhu wa rasuluh.", "Dritte und vierte Raka": "Third and fourth raka", "Bei mehr als zwei Rakat aufstehen Allahu Akbar, nur Fatiha leise, Ruku, zwei Sujud. Maghrib endet nach drei, andere Fard nach vier.": "If there are more than two rakats, stand up, Allahu Akbar, only the Fatiha quietly, Ruku, two sujud. Maghrib ends after three, other Fard prayers after four.", "Salawat": "Salawat", "Allahumma salli ala Muhammad wa ala ali Muhammad, kama sallayta ala Ibrahim wa ala ali Ibrahim, innaka hamidum-majid. Allahumma barik ala Muhammad wa ala ali Muhammad, kama barakta ala Ibrahim wa ala ali Ibrahim, innaka hamidum-majid.": "Allahumma salli ala Muhammad wa ala ali Muhammad, kama sallayta ala Ibrahim wa ala ali Ibrahim, innaka hamidum-majid. Allahumma barik ala Muhammad wa ala ali Muhammad, kama barakta ala Ibrahim wa ala ali Ibrahim, innaka hamidum-majid.", "Taslim": "Taslim", "Rechts: As-salamu alaykum wa rahmatullah. Links: As-salamu alaykum wa rahmatullah.": "To the right: As-salamu alaykum wa rahmatullah. To the left: As-salamu alaykum wa rahmatullah.", "Dua und Adhkar danach": "Dua and adhkar afterwards", "Allahumma antas-salam wa minkas-salam, tabarakta ya dhal-jalali wal-ikram. Subhanallah dreiunddreißig mal, Alhamdulillah dreiunddreißig mal, Allahu Akbar dreiunddreißig mal. Allahumma ainni ala dhikrika wa shukrika wa husni ibadatik.": "Allahumma antas-salam wa minkas-salam, tabarakta ya dhal-jalali wal-ikram. Subhanallah thirty-three times, Alhamdulillah thirty-three times, Allahu Akbar thirty-three times. Allahumma ainni ala dhikrika wa shukrika wa husni ibadatik.", "Noch nicht auswendig?": "Not memorised yet?", "Gebet nicht auslassen. Reihenfolge der Haltungen einhalten und bis zum Lernen einfache Worte sagen: Subhanallah, Alhamdulillah, La ilaha illallah, Allahu Akbar, La hawla wa la quwwata illa billah.": "Do not leave out the prayer. Keep to the order of the postures and, until you have learned it, say simple words: Subhanallah, Alhamdulillah, La ilaha illallah, Allahu Akbar, La hawla wa la quwwata illa billah."};
const ar=()=>S.lang==='ar';
const en=()=>S.lang==='en';
const trText=x=>en()?(EN_DATA[x]||EN_UI[x]||x):x;
const t=(de,arab,eng)=>ar()?arab:en()?(eng||EN_UI[de]||EN_DATA[de]||de):de;
const bi=o=>o?(ar()?o.ar:en()?(o.en||trText(o.de)):o.de):'';
const ayahTrans=a=>ar()?'':en()?(a.enText||a.en||''):a.de;
/* Tafsir (Quran Foundation ID 16): erscheint wie die Uebersetzung direkt
   unter der Ayah, ohne Extra-Knopf. Gesteuert ueber "Uebersetzung
   anzeigen" und "Schriftgroesse Uebersetzung" (sp), auch in Arabisch.
   Ein by_chapter-Request je Sure statt je Ayah. Nie mitgeliefert/
   weiterverbreitet. Cache privat hoechstens 7 Tage (Developer Terms). */
const TAFSIR_ID=16,TAFSIR_CACHE_MS=7*24*60*60*1000;
const tafsirState=new Map(); /* key "s:a" -> {status:'loading'|'ok'|'error',text} */
const tafsirChapterState=new Map(); /* surah -> 'loading'|'ok'|'error' */
const tafsirErrorAt=new Map(); /* surah -> Zeitstempel des letzten Fehlers, fuer Retry */
function tafsirCacheAll(){
 try{const c=store.get('tafsirCache',{});let dirty=false;
  for(const k of Object.keys(c))if(!c[k]||Date.now()-c[k].ts>=TAFSIR_CACHE_MS){delete c[k];dirty=true}
  if(dirty)store.set('tafsirCache',c);return c}catch(err){return {}}}
function tafsirCacheSetMany(entries){
 try{const c=tafsirCacheAll();const now=Date.now();
  for(const [k,text] of entries)c[k]={text,ts:now};
  const keys=Object.keys(c);
  /* Cache begrenzen, damit localStorage nicht volllaeuft (Sure 2 allein
     sind 286 Eintraege); aelteste zuerst raus. */
  if(keys.length>700){keys.sort((a,b)=>c[a].ts-c[b].ts);keys.slice(0,keys.length-700).forEach(k=>delete c[k])}
  store.set('tafsirCache',c)}catch(err){}}
function tafsirPlain(html){
 const d=document.createElement('div');
 d.innerHTML=String(html||'').replace(/<\/p>\s*<p[^>]*>/gi,'\n\n').replace(/<br\s*\/?>/gi,'\n');
 return (d.textContent||'').replace(/[ \t]+/g,' ').trim()}
/* Laedt den Tafsir einer ganzen Sure in EINEM Request (per_page=300,
   sonst liefert die API nur 10 Ayahs). Fehlende Ayahs (zusammengefasste
   Eintraege) werden ehrlich als Fehler gezeigt, nicht erfunden. */
async function loadTafsirChapter(surah,force){
 if(!ar())return; /* Tafsir nur in Arabisch, nie DE/EN */
 surah=+surah;if(!surah)return;
 const st=tafsirChapterState.get(surah);
 if(st==='loading')return;
 if(st==='ok'&&!force)return;
 if(st==='error'&&!force&&Date.now()-(tafsirErrorAt.get(surah)||0)<10000)return;
 const cached=tafsirCacheAll();
 const prefix=surah+':';
 const cachedKeys=Object.keys(cached).filter(k=>k.startsWith(prefix));
 for(const k of cachedKeys)if(!tafsirState.has(k)||tafsirState.get(k).status!=='ok')tafsirState.set(k,{status:'ok',text:cached[k].text});
 /* Vollstaendig aus Cache, wenn die Sure bekannt ist und jede Ayah da ist. */
 const known=(typeof SURAHS!=='undefined')?SURAHS.find(x=>x.n===surah):null;
 if(!force&&known&&known.ayahs&&known.ayahs.length&&known.ayahs.every(a=>cached[prefix+a.n])){
  for(const a of known.ayahs)tafsirState.set(prefix+a.n,{status:'ok',text:cached[prefix+a.n].text});
  tafsirChapterState.set(surah,'ok');render();return}
 tafsirChapterState.set(surah,'loading');
 if(known&&known.ayahs)for(const a of known.ayahs){const k=prefix+a.n;if(!tafsirState.has(k)||tafsirState.get(k).status==='error')tafsirState.set(k,{status:'loading'})}
 render();
 try{
  /* Ein einzelner Fehlversuch darf den Tafsir nicht dauerhaft blockieren:
     beide Quran-Foundation-Hosts versuchen, mit Wiederholung und Timeout. */
  let list=null,lastErr=null;
  for(let attempt=0;attempt<3&&!list;attempt++){
   for(const host of ['https://api.quran.com','https://api.qurancdn.com']){
    const ctl=(typeof AbortController!=='undefined')?new AbortController():null;
    const timer=ctl?setTimeout(()=>ctl.abort(),15000):null;
    try{
     const r=await fetch(`${host}/api/v4/tafsirs/${TAFSIR_ID}/by_chapter/${surah}?per_page=300`,{headers:{Accept:'application/json'},signal:ctl?ctl.signal:undefined});
     if(!r.ok)throw new Error('HTTP '+r.status);
     const j=await r.json();const l=(j&&j.tafsirs)||[];
     if(l.length){list=l;break}
     lastErr=new Error('leer');
    }catch(e){lastErr=e}
    if(timer)clearTimeout(timer);
   }
   if(!list&&attempt<2)await new Promise(res=>setTimeout(res,1500*(attempt+1)));
  }
  if(!list)throw lastErr||new Error('leer');
  const entries=[];
  for(const item of list){
   const key=item&&item.verse_key;const text=tafsirPlain(item&&item.text);
   if(key&&text){entries.push([key,text]);tafsirState.set(key,{status:'ok',text})}}
  if(!entries.length)throw new Error('leer');
  tafsirCacheSetMany(entries);
  tafsirChapterState.set(surah,'ok');
  if(known&&known.ayahs)for(const a of known.ayahs){const k=prefix+a.n;const cur=tafsirState.get(k);if(!cur||cur.status==='loading')tafsirState.set(k,{status:'missing'})}
 }catch(e){
  tafsirChapterState.set(surah,'error');tafsirErrorAt.set(surah,Date.now());
  for(const [k,v] of [...tafsirState])if(k.startsWith(prefix)&&v.status==='loading')tafsirState.set(k,{status:'error'});
 }
 render()}
/* Sichtbare Ayahs (Suche/Merken/Lesezeichen): je betroffener Sure ein
   by_chapter-Request, keine Einzelrequests je Treffer. */
function ensureTafsirFor(keys){
 if(!ar())return;
 const surahs=new Set();
 for(const k of keys||[]){const surah=+String(k).split(':')[0];if(surah)surahs.add(surah)}
 for(const surah of surahs)loadTafsirChapter(surah,false)}
if(typeof window!=='undefined')window.addEventListener('online',()=>{for(const [s,st] of [...tafsirChapterState])if(st==='error')loadTafsirChapter(s,true)});
function tafsirHtml(surah,ayah){
 if(!ar()||!S.showTranslation)return '';
 const key=surah+':'+ayah;
 const st=tafsirState.get(key);
 if(!st||st.status==='loading')return `<div class="body-small" style="padding-top:8px">${t('Tafsir wird geladen …','جارٍ تحميل التفسير …','Loading tafsir …')}</div>`;
 if(st.status==='missing')return `<div class="body-small" style="padding-top:8px">${t('Tafsir für diese Ayah ist derzeit nicht verfügbar.','التفسير لهذه الآية غير متاح حاليًا.','Tafsir for this ayah is currently unavailable.')}</div>`;
 if(st.status==='error')return `<div class="body-small" style="padding-top:8px">${t('Tafsir konnte nicht geladen werden.','تعذّر تحميل التفسير.','Tafsir could not be loaded.')} <button class="text-btn" data-tafsir-retry="${surah}">${t('Erneut versuchen','إعادة المحاولة','Try again')}</button></div>`;
 const size=Math.max(12,Math.min(28,Math.round(+S.translationSize)||14));
 return `<div style="padding-top:8px"><div class="body-small" style="font-weight:600">${t('Tafsir','التفسير','Tafsir')}</div><div class="arabic tafsir-text" dir="rtl" style="font-size:${size}px;line-height:${size*1.8}px;white-space:pre-line;text-align:right">${esc(st.text)}</div><div class="body-small">التفسير – Quran Foundation (quran.com)</div></div>`}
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
function saveAll(){store.set('lang',S.lang);store.set('fontSize',S.fontSize);store.set('showTranslation',S.showTranslation);store.set('showTransliteration',S.showTransliteration);store.set('transliterationSize',S.transliterationSize);store.set('translationSize',S.translationSize);store.set('repeatOne',S.repeatOne);store.set('playbackMode',S.playbackMode);store.set('bookmarks',S.bookmarks);store.set('memorizations',S.memorizations);store.set('explicitMark',S.explicitMark);store.set('lastRead',null);store.set('downloadedSurahs',S.downloadedSurahs);store.set('downloadedAyahSurahs',S.downloadedAyahSurahs);store.set('reciterId',S.reciterId);store.set('reciterOpen',S.reciterOpen);store.set('recitationDownloads',S.recitationDownloads);store.set('prayer',S.prayer);syncPushSettings()}
function ayahId(s,a){return s*1000+a}
function findAyah(id){return ayahIndex.get(id)}
const BASMALA='بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
function displayArabic(surah,ayah,text){if(ayah===1&&surah!==1&&surah!==9&&text.startsWith(BASMALA+' '))return text.slice(BASMALA.length+1);return text}
function render(){
 const __sy=window.scrollY;
 document.documentElement.lang=S.lang;document.documentElement.dir=ar()?'rtl':'ltr';
 $('appTitle').textContent=t('Ad-Darain','الدارين');
 let sub;
 if(S.detail){const s=SURAHS.find(x=>x.n===S.detail);sub=s?(ar()?`سورة ${s.n} · ${s.ar}`:`${en()?'Surah':'Sure'} ${s.n} · ${s.en}`):''}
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
function openSurah(n){S.detail=n;loadTafsirChapter(n,false);verifyAyahDownload(n).then(changed=>{if(changed&&S.detail===n)render()});S.adhkarOpen=false;S.learningOpen=false;S.iconOpen=false;render();window.scrollTo(0,0)}

/* ---------- Lesen / Reader ---------- */
function viewRead(){
 if(!SURAHS.length)return '<div class="spinner"></div>';
 let h='<div class="list">'+reciterCard();
 const markId=(S.explicitMark&&S.bookmarks.includes(S.explicitMark))?S.explicitMark:S.bookmarks[S.bookmarks.length-1];
 const mark=markId?findAyah(markId):null;
 if(mark){const last=SURAHS.find(x=>x.n===mark.surah);
  if(last)h+=`<button class="card clickable pad" style="text-align:start" data-open="${last.n}"><div class="label-medium">${t('Weiterlesen','متابعة القراءة')}</div><div class="title-medium">${ar()?`سورة ${last.n} · ${esc(last.ar)}`:`${en()?'Surah':'Sure'} ${last.n} · ${esc(last.ar)}`} · ${t('Vers '+mark.ayah,'الآية '+mark.ayah,'Ayah '+mark.ayah)}</div></button>`}
 h+=SURAHS.map(s=>`<button class="card clickable surah-row" data-open="${s.n}"><span class="surah-num">${s.n}</span><span class="surah-mid"><span class="surah-name">${esc(s.en)}</span><br><span class="surah-meta">${s.count} ${t('Verse','آية')} · ${s.rev==='Meccan'?t('Mekkanisch','مكية'):t('Medinensisch','مدنية')}</span></span><span class="surah-ar">${esc(s.ar)}</span></button>`).join('');
 return h+'</div>';
}
function viewReader(){
 const s=SURAHS.find(x=>x.n===S.detail);if(!s)return '<div class="spinner"></div>';
 let h=`<div class="reader-head"><button class="text-btn" id="readerBack">${t('‹ Zurück','‹ رجوع')}</button><span class="spacer"></span><span class="title-small">${ar()?`سورة ${s.n}`:`${en()?'Surah':'Sure'} ${s.n} · ${esc(s.en)}`}</span><span class="spacer"></span><span class="arabic" style="font-size:18px">${esc(s.ar)}</span></div>`;
 h+=reciterCard(s.n,true);
 ensureTafsirFor([s.n+':1']);
 if(!verseReciterId())h+=`<div class="reader-tools"><span class="body-small" style="flex:1">${t('Für den gewählten Rezitator gibt es kein Ayah-Audio – darunter steht bewusst kein fremdes Original-Audio. Bitte anderen Rezitator wählen.','لا توجد تلاوة آيات للقارئ المختار – ولا يوجد صوت أصلي آخر أسفله عمدًا. اختر قارئًا آخر.','No ayah audio for the chosen reciter – deliberately no other original audio below. Please choose another reciter.')}</span></div>`;
 if(S.playbackError)h+=`<div class="reader-tools"><span class="error" style="flex:1">${t('Fehler: ','خطأ: ')}${esc(S.playbackError)}</span><button class="text-btn" id="btnRetry">${t('Wiederholen','إعادة المحاولة')}</button></div>`;
 if(s.n!==1&&s.n!==9)h+=`<div class="bismillah" style="font-size:${S.fontSize-2}px">${BASMALA}</div>`;
 h+='<div class="list">'+s.ayahs.map(a=>{
  const id=ayahId(s.n,a.n),cur=S.playing===id,playing=cur&&S.isPlaying;
  const bm=S.bookmarks.includes(id),mem=!!S.memorizations[id];
  return `<div class="ayah-card${cur?' current':''}" id="ayah-${id}"><div class="ayah-top"><span class="ayah-badge">${a.n}</span><span style="flex:1"></span>${verseReciterId()?`<button class="play-btn" data-play="${id}" aria-label="Play">${playing?ICONS.pause:ICONS.play}</button>`:''}${cur&&playbackMode()==='memorize'?'<span style="font-size:20px">↻</span>':''}<button class="text-btn" data-memorize="${id}">${mem?t('✓ Merken','✓ محفوظة'):t('＋ Merken','＋ حفظ')}</button><button class="star-btn" data-bookmark="${id}">${bm?'★':'☆'}</button></div><div class="arabic" style="font-size:${S.fontSize}px;line-height:${S.fontSize*1.9}px;padding:6px 0">${esc(displayArabic(s.n,a.n,a.ar))}</div>${S.showTransliteration&&a.tr?`<div class="translit" style="font-size:${S.transliterationSize}px;line-height:${S.transliterationSize*1.5}px">${esc(a.tr)}</div>`:''}${S.showTranslation&&ayahTrans(a)?`<div class="translation" style="font-size:${S.translationSize}px;line-height:${S.translationSize*1.5}px">${esc(ayahTrans(a))}</div>`:''}${tafsirHtml(s.n,a.n)}</div>`}).join('')+'</div>';
 return h;
}
/* ---------- Suche ---------- */
function viewSearch(){
 let h=`<input class="search-field" id="searchInput" placeholder="${t('Nach arabisch oder Deutsch suchen','ابحث بالعربية','Search in Arabic or English')}" value="${esc(S.searchQuery)}">`;
 if(S.searching)h+='<div class="spinner"></div>';
 else if(S.searchQuery.trim()&&!S.searchResults.length)h+=`<div class="center-box">${t('Keine Ergebnisse','لا توجد نتائج')}</div>`;
 else h+=`<div class="body-small" style="padding:0 16px 4px">${t(`${S.searchTotal} Ergebnis${S.searchTotal===1?'':'se'}${S.searchTotal>S.searchResults.length?` (erste ${S.searchResults.length} gezeigt)`:''}`,`${S.searchTotal} نتيجة${S.searchTotal>S.searchResults.length?` (تُعرض أول ${S.searchResults.length})`:''}`,`${S.searchTotal} result${S.searchTotal===1?'':'s'}${S.searchTotal>S.searchResults.length?` (showing first ${S.searchResults.length})`:''}`)}</div>`+'<div class="list">'+S.searchResults.map(r=>`<div class="card clickable pad" style="text-align:start" data-open="${r.surah}">${!ar()?`<div class="label-medium">${en()?'Surah':'Sure'} ${esc(r.en)}: ${en()?'Ayah':'Vers'} ${r.ayah} · ${r.rev==='Meccan'?t('Mekkanisch','مكية'):t('Medinensisch','مدنية')}</div>`:''}<div class="arabic label-medium">${esc(r.arName)}: الآية ${r.ayah} · ${r.rev==='Meccan'?'مكية':'مدنية'}</div><div class="arabic" style="font-size:22px;line-height:38px;padding-top:4px">${esc(displayArabic(r.surah,r.ayah,r.ar))}</div>${ayahTrans(r)?`<div class="body-medium" style="padding-top:6px;font-size:${S.translationSize}px;line-height:${S.translationSize*1.5}px">${esc(ayahTrans(r))}</div>`:''}${tafsirHtml(r.surah,r.ayah)}</div>`).join('')+'</div>';
 ensureTafsirFor(S.searchResults.map(r=>r.surah+':'+r.ayah));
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
  if(a.ar.includes(q)||arPlain.includes(plain)||(!ar()&&!en()&&a.de.toLowerCase().includes(ql))||(en()&&a.en&&a.en.toLowerCase().includes(ql))){total++;if(out.length<200)out.push({surah:s.n,ayah:a.n,en:s.en,arName:s.ar,rev:s.rev,ar:a.ar,de:a.de,enText:a.en})}
 }
 S.searchResults=out;S.searchTotal=total;S.searching=false;render();focusSearch();
}
function focusSearch(){const i=$('searchInput');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
/* ---------- Merken ---------- */
const STATUS={NEW:['Neu','جديد','New'],LEARNING:['Lernen','قيد الحفظ','Learning'],REVIEW:['Wiederholen','مراجعة','Review'],MEMORIZED:['Gelernt','محفوظ','Memorized']};
let revealed=new Set();
function viewMemorize(){
 const memIds=Object.keys(S.memorizations).map(Number);
 const errHtml=S.playbackError?`<div class="reader-tools"><span class="error" style="flex:1">${t('Fehler: ','خطأ: ','Error: ')}${esc(S.playbackError)}</span></div>`:'';
 let h=errHtml+reciterCard()+`<div class="tabrow"><button data-memtab="0" class="${S.memTab===0?'active':''}">${t(`Üben (${memIds.length})`,`تدريب (${memIds.length})`,`Practice (${memIds.length})`)}</button><button data-memtab="1" class="${S.memTab===1?'active':''}">${t(`Lesezeichen (${S.bookmarks.length})`,`العلامات (${S.bookmarks.length})`,`Bookmarks (${S.bookmarks.length})`)}</button></div>`;
 if(S.memTab===0){
  if(!memIds.length)h+=`<div class="center-box">${t('Noch keine Verse zum Merken.<br>Im Lesen-Tab auf „☆ Merken“ tippen.','لا توجد آيات للحفظ بعد.<br>اضغط على «☆ حفظ» في تبويب القراءة.')}</div>`;
  else h+='<div class="list">'+memIds.map(id=>{const a=findAyah(id);if(!a)return'';const m=S.memorizations[id];const rev=revealed.has(id);
   return `<div class="card pad"><div style="display:flex;align-items:center"><button class="label-medium" data-open="${a.surah}">${esc(a.en)} · ${a.ayah}</button><span style="flex:1"></span><button class="chip" data-status="${id}">${ar()?STATUS[m.status][1]:en()?STATUS[m.status][2]:STATUS[m.status][0]}</button></div><div class="arabic" style="font-size:24px;line-height:43px;padding-top:6px">${esc(displayArabic(a.surah,a.ayah,a.ar))}</div>${rev?`${ayahTrans(a)?`<div class="body-medium" style="padding-top:6px;font-size:${S.translationSize}px;line-height:${S.translationSize*1.5}px">${esc(ayahTrans(a))}</div>`:''}<div class="body-small" style="padding-top:4px">${t('Wiederholungen: '+m.repetitions,'مرات التكرار: '+m.repetitions,'Repetitions: '+m.repetitions)}</div>${tafsirHtml(a.surah,a.ayah)}`:''}<div style="display:flex;align-items:center;gap:8px;padding-top:8px;flex-wrap:wrap">${verseReciterId()?`<button class="play-btn small" data-play="${id}">${S.playing===id&&S.isPlaying?ICONS.pause:ICONS.play}</button>`:`<span class="body-small">${t('Kein Ayah-Audio für den gewählten Rezitator – oben anderen Rezitator wählen.','لا توجد تلاوة آيات للقارئ المختار – اختر قارئًا آخر في الأعلى.','No ayah audio for the chosen reciter – choose another reciter above.')}</span>`}<button class="text-btn" data-reveal="${id}">${rev?t('Verbergen','إخفاء'):t('Aufdecken','إظهار')}</button><span style="flex:1"></span><button class="text-btn" data-reviewed="${id}:0">${t('Nicht gewusst','لم أتذكر')}</button><button class="text-btn" data-reviewed="${id}:1">${t('Gewusst','تذكرت')}</button></div></div>`}).join('')+'</div>';
 }else{
  if(!S.bookmarks.length)h+=`<div class="center-box">${t('Keine Lesezeichen gesetzt.','لا توجد علامات محفوظة.')}</div>`;
  else h+='<div class="list">'+S.bookmarks.map(id=>{const a=findAyah(id);if(!a)return'';
   return `<div class="card clickable pad" style="text-align:start" data-open="${a.surah}"><div class="label-medium">${esc(a.en)} · ${t('Vers '+a.ayah,'الآية '+a.ayah,'Ayah '+a.ayah)}</div><div class="arabic" style="font-size:22px;line-height:40px;padding-top:6px">${esc(displayArabic(a.surah,a.ayah,a.ar))}</div>${ayahTrans(a)?`<div class="body-medium" style="padding-top:4px;font-size:${S.translationSize}px;line-height:${S.translationSize*1.5}px">${esc(ayahTrans(a))}</div>`:''}${tafsirHtml(a.surah,a.ayah)}</div>`}).join('')+'</div>';
 }
 ensureTafsirFor([...Object.keys(S.memorizations).map(id=>{const a=findAyah(+id);return a?a.surah+':'+a.ayah:null}),...S.bookmarks.map(id=>{const a=findAyah(id);return a?a.surah+':'+a.ayah:null})].filter(Boolean));
 return h;
}
/* ---------- Adhkar ---------- */
function viewAdhkar(showBack){
 const lists=window.AD_DATA.adhkar,cur=lists[S.adhkarSel];
 let h=`<div style="display:flex;align-items:center;padding:4px 8px">${showBack?`<button class="icon-btn" id="adhkarBack">${ICONS.back}</button>`:''}<span class="title-medium">${esc(trText(cur.title))}</span></div>`;
 h+=`<div style="padding:0 16px"><div class="segmented">${lists.map((l,i)=>`<button data-adhkar="${i}" class="${S.adhkarSel===i?'selected':''}">${esc(trText(l.shortTitle))}</button>`).join('')}</div></div>`;
 h+='<div class="section">'+(cur.intro?`<div class="body-small">${esc(trText(cur.intro))}</div>`:'')+
  cur.items.map(it=>`<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="arabic" style="font-size:24px;line-height:1.8">${esc(it.arabic).replace(/\n/g,'<br>')}</div><div class="body-medium">${esc(it.transliteration)}</div><div class="body-small">${esc(trText(it.translation))}</div>${it.reference?`<div class="label-medium">${esc(it.reference)}</div>`:''}</div>`).join('')+
  `<hr class="divider"><div class="body-small">${esc(trText(window.AD_DATA.adhkarAttribution))}</div></div>`;
 return h;
}

/* ---------- Gebet / Qibla ---------- */
const PRAYERS=[['FAJR','Fajr','الفجر'],['SHURUQ','Shuruq','الشروق'],['DHUHR','Dhuhr','الظهر'],['ASR','Asr','العصر'],['MAGHRIB','Maghrib','المغرب'],['ISHA','Isha','العشاء']];
const METHODS={MWL:{de:'Muslim World League (Europa, Standard)',en:'Muslim World League (Europe, default)',ar:'رابطة العالم الإسلامي (أوروبا، افتراضي)',fajr:18,isha:17,adj:{DHUHR:1}},
 MASJID_BILAL:{de:'Masjid Bilal Saarbrücken (Fajr 18°, Isha 14°)',en:'Masjid Bilal Saarbrücken (Fajr 18°, Isha 14°)',ar:'مسجد بلال ساربروكن (الفجر 18°، العشاء 14°)',fajr:18,isha:14},
 EGYPTIAN:{de:'Ägyptische Vermessung',en:'Egyptian General Authority of Survey',ar:'الهيئة المصرية العامة للمساحة',fajr:19.5,isha:17.5,adj:{DHUHR:1}},
 KARACHI:{de:'Universität Karachi',en:'University of Karachi',ar:'جامعة كراتشي',fajr:18,isha:18,adj:{DHUHR:1}},
 UMM_AL_QURA:{de:'Umm al-Qura (Mekka)',en:'Umm al-Qura (Makkah)',ar:'أم القرى (مكة)',fajr:18.5,ishaInterval:90},
 DUBAI:{de:'Dubai',ar:'Dubai',fajr:18.2,isha:18.2,adj:{SHURUQ:-3,DHUHR:3,ASR:3,MAGHRIB:3}},
 KUWAIT:{de:'Kuwait',ar:'الكويت',fajr:18,isha:17.5},
 QATAR:{de:'Katar',en:'Qatar',ar:'قطر',fajr:18,ishaInterval:90},
 SINGAPORE:{de:'Singapur',en:'Singapore',ar:'سنغافورة',fajr:20,isha:18,adj:{DHUHR:1}},
 NORTH_AMERICA:{de:'ISNA (Nordamerika)',en:'ISNA (North America)',ar:'ISNA (أمريكا الشمالية)',fajr:15,isha:15,adj:{DHUHR:1}},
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
const HIJRI_MONTHS_DE=['Muharram','Safar','Rabi al-awwal','Rabi al-thani','Jumada al-ula','Jumada al-akhira','Rajab',"Sha'ban",'Ramadan','Shawwal','Dhu al-qida','Dhu al-hijja'];
const HIJRI_MONTHS_AR=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
function hijriParts(date){
 const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate();
 const a=Math.floor((14-m)/12),y2=y+4800-a,m2=m+12*a-3;
 const jdn=d+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045;
 let l=jdn-1948440+10632;const n=Math.floor((l-1)/10631);l=l-10631*n+354;
 const j=Math.floor((10985-l)/5316)*Math.floor(50*l/17719)+Math.floor(l/5670)*Math.floor(43*l/15238);
 l=l-Math.floor((30-j)/15)*Math.floor(17719*j/50)-Math.floor(j/16)*Math.floor(15238*j/43)+29;
 const month=Math.floor(24*l/709),day=l-Math.floor(709*month/24),year=30*n+j-30;
 return{day:day,month:month,year:year};
}
function hijriMonthName(month){return ar()?HIJRI_MONTHS_AR[month-1]:HIJRI_MONTHS_DE[month-1]}
function hijri(date){
 const h=hijriParts(date);
 return ar()?`${h.day} ${HIJRI_MONTHS_AR[h.month-1]} ${h.year} هـ`:`${h.day}. ${HIJRI_MONTHS_DE[h.month-1]} ${h.year}`;
}
let hijriCalOffset=0;
function hijriMonthStart(offset){
 const today=new Date();today.setHours(0,0,0,0);
 let start=new Date(today);start.setDate(start.getDate()-(hijriParts(today).day-1));
 let step=offset;
 while(step>0){let d=new Date(start);const m=hijriParts(d).month;while(hijriParts(d).month===m)d.setDate(d.getDate()+1);start=d;step--}
 while(step<0){let d=new Date(start);d.setDate(d.getDate()-1);start=new Date(d);start.setDate(start.getDate()-(hijriParts(d).day-1));step++}
 return start;
}
function hijriCalendarHtml(){
 const start=hijriMonthStart(hijriCalOffset),hp=hijriParts(start);
 const days=[];let d=new Date(start);
 while(hijriParts(d).month===hp.month&&hijriParts(d).year===hp.year){days.push(new Date(d));d.setDate(d.getDate()+1)}
 const today=new Date();today.setHours(0,0,0,0);
 const wd=ar()?['الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت','الأحد']:en()?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Mo','Di','Mi','Do','Fr','Sa','So'];
 const lead=(start.getDay()+6)%7;
 let cells='';
 for(let i=0;i<lead;i++)cells+='<div class="hijri-cell empty"></div>';
 for(const day of days){
  const h=hijriParts(day),isToday=day.getTime()===today.getTime(),isFri=day.getDay()===5;
  cells+=`<div class="hijri-cell${isToday?' today':''}${isFri?' friday':''}"><div class="hijri-day">${h.day}</div><div class="hijri-greg">${day.getDate()}.${day.getMonth()+1}.</div>${isFri?'<div class="hijri-fri" aria-hidden="true">●</div>':''}</div>`;
 }
 const special=[];
 const addSpecial=(m,day,de,arb,eng)=>{if(hp.month===m&&days.length>=day)special.push(`${day}. ${hijriMonthName(m)}: ${t(de,arb,eng)}`)};
 addSpecial(1,1,'Islamisches Neujahr (berechnet)','رأس السنة الهجرية (محسوب)','Islamic New Year (calculated)');
 addSpecial(1,10,'Aschura (berechnet)','عاشوراء (محسوب)','Ashura (calculated)');
 addSpecial(9,1,'Ramadan beginnt (berechnet)','بداية رمضان (محسوبة)','Ramadan begins (calculated)');
 addSpecial(10,1,'Eid al-Fitr (berechnet)','عيد الفطر (محسوب)','Eid al-Fitr (calculated)');
 addSpecial(12,9,'Tag von Arafah (berechnet)','يوم عرفة (محسوب)','Day of Arafah (calculated)');
 addSpecial(12,10,'Eid al-Adha (berechnet)','عيد الأضحى (محسوب)','Eid al-Adha (calculated)');
 return `<div class="hijri-cal"><div class="hijri-head"><button class="outline-btn" data-hijri-nav="-1" aria-label="${t('Vorheriger Monat','الشهر السابق','Previous month')}">‹</button><div class="hijri-title">${hijriMonthName(hp.month)} ${hp.year}${ar()?' هـ':''}</div><button class="outline-btn" data-hijri-nav="1" aria-label="${t('Nächster Monat','الشهر التالي','Next month')}">›</button></div>${hijriCalOffset!==0?`<div style="text-align:center"><button class="text-btn" data-hijri-nav="0">${t('Zum aktuellen Monat','إلى الشهر الحالي','Go to current month')}</button></div>`:''}<div class="hijri-legend"><span class="hijri-legend-item"><span class="hijri-legend-dot" aria-hidden="true">●</span> ${t('Freitag (Jumuʿa)','الجمعة','Friday (Jumuʿa)')}</span><span aria-hidden="true">·</span><span class="hijri-legend-item"><span class="hijri-legend-dot hijri-legend-dot-today" aria-hidden="true">●</span> ${t('heute','اليوم الحالي','today')}</span></div><div class="hijri-grid hijri-wd">${wd.map(w=>`<div>${w}</div>`).join('')}</div><div class="hijri-grid">${cells}</div><div class="body-small">${t('Große Zahl: Hijri-Tag · kleine Zahl: gregorianisches Datum.','الرقم الكبير: اليوم الهجري · الرقم الصغير: التاريخ الميلادي.','Large number: Hijri day · small number: Gregorian date.')}</div>${special.length?`<div class="body-small">${special.map(esc).join('<br>')}</div>`:''}<div class="body-small">${t('Hijri-Daten sind berechnet (tabellarisch). Der Monatsbeginn kann je nach Mondsichtung um einen Tag abweichen.','التواريخ الهجرية محسوبة (جدولية). قد يختلف بداية الشهر بيوم واحد حسب رؤية الهلال.','Hijri dates are calculated (tabular). The start of the month may differ by one day depending on moon sighting.')}</div></div>`;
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
 h+=`<div class="card pad" style="display:flex;flex-direction:column;gap:4px"><div class="label-medium">${t('Heute','اليوم')}</div><div class="title-medium" style="font-weight:600">${hijri(new Date())}</div>${!p.hasLocation?`<div class="body-large">${t('Nächstes Gebet: bitte zuerst Standort übernehmen.','الصلاة القادمة: حدد موقعك أولًا.')}</div>`:nx?`<div class="body-large" id="nextPrayer">${t(`Nächstes Gebet: ${nx.label} in ${fmtDur(nx.time-new Date())}`,`الصلاة القادمة: ${nx.label} بعد ${fmtDur(nx.time-new Date())}`,`Next prayer: ${nx.label} in ${fmtDur(nx.time-new Date())}`)}</div>`:`<div class="body-medium">${t('Keine Gebetszeit verfügbar.','لا يوجد وقت صلاة متاح.')}</div>`}</div>`;
 h+=`<div><div class="title-medium">${t('Gebetszeiten (berechnet)','مواقيت الصلاة (محسوبة)','Prayer times (calculated)')} <span class="calc-badge">${t('berechnet','محسوبة','calculated')}</span></div><div class="body-small calc-note">${t('Berechnete Zeiten: Sie werden auf dem Gerät aus Standort, Methode und Datum berechnet – keine Moschee- oder Iqama-Zeiten. Bitte mit deiner Moschee abgleichen.','مواقيت محسوبة: تُحسب على الجهاز من الموقع والطريقة والتاريخ – وليست مواقيت مسجد أو إقامة. قارنها بمسجدك.','Calculated times: computed on your device from location, method and date – not mosque or Iqamah times. Please check against your mosque.')}</div>`;
 if(!p.hasLocation)h+=`<div class="body-small">${t('Noch kein Standort übernommen. Die Zeiten für den Standardort Berlin werden hier bewusst nicht als deine Zeiten angezeigt.','لم يتم اعتماد موقع بعد. مواقيت الموقع الافتراضي برلين لا تُعرض هنا كمواقيتك.')}</div>`;
 else{const times=prayerTimes(new Date());
  h+=PRAYERS.map(([k,de,arb])=>`<div class="prayer-row${nx&&nx.name===k?' next':''}"><span>${ar()?arb:de}</span><span>${fmtTime(times[k])}</span></div>`).join('')}
 h+='</div><hr class="divider">';
 h+=`<div class="title-medium">${t('Hijri-Kalender (Monat, berechnet)','التقويم الهجري (الشهر، محسوب)','Hijri calendar (month, calculated)')}</div>`+hijriCalendarHtml()+'<hr class="divider">';
 h+=`<div class="title-medium">${t('Qibla','القبلة')}</div><div class="body-small">${t('Richtung nach Mekka, berechnet aus deinem Standort – ohne Internet.','اتجاه مكة المحسوب من موقعك – دون إنترنت.')}</div>`;
 if(!p.hasLocation)h+=`<div class="error-card"><div class="title-small" style="font-weight:700">${t('Standort ist noch der Standard (Berlin).','الموقع لا يزال الافتراضي (برلين).')}</div><div class="body-small">${t('Der Qibla-Winkel ist erst mit deinem eigenen Standort korrekt. Bitte GPS-Standort übernehmen (oder unten manuell eingeben).','زاوية القبلة دقيقة فقط مع موقعك الحقيقي. يرجى استخدام موقع GPS (أو الإدخال يدويًا أدناه).')}</div><div><button class="outline-btn" data-gps="1">${t('GPS-Standort übernehmen','استخدام موقع GPS')}</button></div></div>`;
 h+=viewQibla();
 h+='<hr class="divider">';
 /* Standort */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Standort','الموقع')}</div><div class="body-small">${p.hasLocation?t(`Aktuell: ${p.locationName||'Standort'} (${p.lat.toFixed(4).replace('.',',')}, ${p.lon.toFixed(4).replace('.',',')})`,`الحالي: ${p.locationName||'الموقع'} (${p.lat.toFixed(4)}, ${p.lon.toFixed(4)})`,`Current: ${p.locationName||'Location'} (${p.lat.toFixed(4)}, ${p.lon.toFixed(4)})`):t('Noch kein Standort gewählt. Standard: Berlin.','لم يتم اختيار موقع بعد. الافتراضي: برلين.')}</div><div><button class="outline-btn" data-gps="1">${t('Standort per GPS','الموقع عبر GPS')}</button></div>${gpsMessage?`<div class="error">${esc(gpsMessage)}</div>`:''}<div class="body-small">${t('Schnellauswahl:','اختيار سريع:')}</div><div class="chip-row">${CITIES.map((c,i)=>`<button class="chip" data-city="${i}">${c[0]}</button>`).join('')}</div><div class="body-small">${t('Oder manuell:','أو يدويًا:')}</div><div class="field-wrap"><label>${t('Ortsname (optional)','اسم المكان (اختياري)')}</label><input class="field" id="locName" value="${esc(p.locationName)}"></div><div style="display:flex;gap:8px"><div class="field-wrap" style="flex:1"><label>${t('Breite','خط العرض')}</label><input class="field" id="locLat" value="${p.lat}"></div><div class="field-wrap" style="flex:1"><label>${t('Länge','خط الطول')}</label><input class="field" id="locLon" value="${p.lon}"></div></div><div class="error" id="locError"></div><div><button class="filled-btn" id="btnManualLoc">${t('Standort übernehmen','اعتماد الموقع')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Berechnung */
 const m=METHODS[p.method];
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Berechnung','طريقة الحساب')}</div><div><select class="field" id="methodSel">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${p.method===k?'selected':''}>${ar()?v.ar:en()?(v.en||v.de):v.de}</option>`).join('')}</select></div><div class="body-small">${p.method==='MASJID_BILAL'?t('Fajr 18°, Isha 14°','الفجر 18°، العشاء 14°'):t('Winkel aus gewählter Methode','الزوايا حسب الطريقة المختارة')} · ${t('Asr: '+(p.hanafi?'Hanafi':"Standard (Shafi'i)"),'العصر: '+(p.hanafi?'الحنفي':'الشافعي'),'Asr: '+(p.hanafi?'Hanafi':"Standard (Shafi'i)"))}</div>${p.method==='MASJID_BILAL'?`<div class="body-small">${t('Dieses Preset ist nur eine Berechnungsmethode: Fajr 18°, Isha 14°, Asr Standard +1 Minute, Maghrib +2 Minuten, sonst 0. Der Standort bleibt der aktuell gewählte (GPS oder manuell); die Zeiten werden für Ort und Datum neu und offline berechnet.','هذه الطريقة للحساب فقط: الفجر 18°، العشاء 14°، العصر الشافعي +1 دقيقة، المغرب +2 دقيقتان، وما عدا ذلك 0. يبقى الموقع الحالي (GPS أو يدويًا) كما هو؛ وتُحسب المواقيت من جديد للمكان والتاريخ دون اتصال.')}</div>`:''}<div class="body-small">${t('Asr-Madhhab','مذهب العصر')}</div><div class="chip-row"><button class="chip${!p.hanafi?' selected':''}" data-hanafi="0">${t("Standard (Shafi'i)",'الشافعي')}</button><button class="chip${p.hanafi?' selected':''}" data-hanafi="1">${t('Hanafi','الحنفي')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Korrektur */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Minuten-Korrektur','تعديل الدقائق')}</div><div class="body-small">${t('Optional pro Gebet, Bereich −30 bis +30 Minuten. Standard 0. Die Zeiten werden aus Methode, Standort, Datum und Madhhab berechnet; Korrekturen verschieben nur das jeweilige Ergebnis.','اختياري لكل صلاة، من −30 إلى +30 دقيقة. الافتراضي 0. تُحسب المواقيت من الطريقة والموقع والتاريخ والمذهب؛ والتعديلات تغيّر النتيجة لكل صلاة فقط.')}</div>${PRAYERS.filter(([k])=>k!=='SHURUQ').map(([k,de,arb])=>{const v=p.offsets[k]||0;return `<div style="display:flex;align-items:center;gap:8px"><span style="flex:1">${ar()?arb:de}</span><button class="outline-btn" data-offset="${k}:-1" ${v<=-30?'disabled':''}>−</button><span style="width:44px;text-align:center">${v>0?'+'+v:v}</span><button class="outline-btn" data-offset="${k}:1" ${v>=30?'disabled':''}>+</button></div>`}).join('')}<div><button class="text-btn" id="btnResetOffsets">${t('Korrekturen zurücksetzen','إعادة التعديلات إلى الصفر')}</button></div></div>`;
 h+='<hr class="divider">';
 /* Adhan */
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Adhan und Alarme','الأذان والتنبيهات')}</div><div class="switch-row"><div class="grow"><div>${t('Adhan zur Gebetszeit','الأذان عند وقت الصلاة')}</div><div class="body-small">${t('Benachrichtigung mit Azan oder Piepton, offline.','إشعار مع الأذان أو نغمة قصيرة، دون اتصال.')}</div><div class="body-small">${t('Bei geöffneter App spielt der Adhan direkt. Bei geschlossener App kommt eine Push-Benachrichtigung: antippen, dann öffnet sich die App und der Adhan spielt. Automatisch wie Android geht auf dem iPhone nicht.','عند فتح التطبيق يعمل الأذان مباشرة. وعند إغلاقه يصلك إشعار: اضغط عليه فيفتح التطبيق ويعمل الأذان. التشغيل التلقائي مثل أندرويد غير ممكن على آيفون.')}</div></div>${switchHtml('adhanEnabled',p.adhanEnabled)}</div>`;
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div>${t('Voralarm vor dem Gebet','تنبيه قبل الصلاة','Pre-alarm before prayer')}</div><div class="body-small">${t('Erinnerung vor jedem eingeschalteten Gebet (berechnete Zeit). Bei geöffneter App als Benachrichtigung mit kurzem Ton; bei geschlossener App über Push, wenn Push unten eingeschaltet ist.','تذكير قبل كل صلاة مفعّلة (وقت محسوب). عند فتح التطبيق إشعار مع نغمة قصيرة؛ وعند إغلاقه عبر الإشعارات إذا كانت مفعّلة أدناه.','Reminder before each enabled prayer (calculated time). With the app open as a notification with a short tone; with the app closed via push if push is enabled below.')}</div><div class="chip-row">${[0,5,10,15,20,30,45,60].map(m=>`<button class="chip${(p.preAlarmMinutes||0)===m?' selected':''}" data-prealarm="${m}">${m===0?t('Aus','إيقاف','Off'):t(m+' Min. vorher','قبل '+m+' دقيقة',m+' min before')}</button>`).join('')}</div>${(p.preAlarmMinutes||0)>0&&!p.hasLocation?`<div class="error">${t('Bitte zuerst einen Standort wählen, damit der Voralarm geplant wird.','اختر موقعًا أولًا لجدولة التنبيه قبل الصلاة.','Please choose a location first so the pre-alarm can be scheduled.')}</div>`:''}</div>`;
 if(p.adhanEnabled){
  h+=`<div>${t('Ton zur Gebetszeit – Muezzin wählen','الصوت عند وقت الصلاة – اختر المؤذن','Prayer-time sound – choose the muezzin')}</div><div class="body-small">${t('Antippen wählt die Stimme, ▶ spielt eine Hörprobe.','الضغط يختار الصوت، و▶ يشغّل عيّنة للاستماع.','Tap to choose the voice, ▶ plays a preview.')}</div>`+ADHAN_VOICES.map(([id,de,arb])=>`<div style="display:flex;align-items:center;gap:8px"><button class="chip${p.adhanSound===id?' selected':''}" data-sound="${id}" style="flex:1;text-align:start">${ar()?arb:de}</button><button class="outline-btn" data-preview="${id}" aria-label="${t('Hörprobe','استماع','Preview')} ${ar()?arb:de}">${adhanPreviewSound===id?'⏹':'▶'}</button></div>`).join('')+(p.adhanSound==='BEEP'?`<div class="body-small">${t('Kurzer, dezenter Piepton statt des Adhan.','نغمة قصيرة وهادئة بدلًا من الأذان.')}</div>`:'');
  h+=PRAYERS.filter(([k])=>k!=='SHURUQ').map(([k,de,arb])=>`<div class="switch-row"><span class="grow">${ar()?arb:de}</span>${switchHtml('adhan_'+k,p.adhanPerPrayer[k]!==false)}</div>`).join('');
  if(!p.hasLocation)h+=`<div class="error">${t('Bitte zuerst einen Standort wählen, damit Alarme geplant werden.','اختر موقعًا أولًا لجدولة التنبيهات.')}</div>`;
 }
 h+=`<div style="display:flex;flex-direction:column;gap:8px"><div class="title-medium">${t('Push-Benachrichtigung bei geschlossener App','إشعارات عند إغلاق التطبيق')}</div><div class="body-small">${t('Zur Gebetszeit kommt eine Nachricht aufs Handy. Antippen öffnet Ad-Darain und spielt den Adhan. Voraussetzung iPhone/iPad: App über „Zum Home-Bildschirm“ installiert, iOS 16.4 oder neuer.','عند وقت الصلاة تصلك رسالة إلى الهاتف. اضغط عليها فيفتح الدارين ويعمل الأذان. شرط آيفون/آيباد: تثبيت التطبيق عبر «إضافة إلى الشاشة الرئيسية» وiOS 16.4 أو أحدث.')}</div><div class="body-small" id="pushStatus">${esc(pushStatusText())}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="filled-btn" id="btnPushOn">${t('Push einschalten','تشغيل الإشعارات')}</button><button class="outline-btn" id="btnPushTest">${t('Test senden','إرسال تجريبي')}</button><button class="outline-btn" id="btnPushOff">${t('Push ausschalten','إيقاف الإشعارات')}</button></div><div class="body-small">${t('Datenschutz: Für Push werden nur dein gerundeter Standort (ca. 100 m), Methode, Zeiten-Einstellung, Sprache und die technische Push-Adresse deines Geräts auf dem Server von intrasaar.de gespeichert. Kein Name, keine Werbung. Mit „Push ausschalten“ wird alles auf dem Server gelöscht.','الخصوصية: تُحفظ للإشعارات فقط موقعك التقريبي (نحو 100 متر) والطريقة وإعدادات المواقيت واللغة والعنوان التقني لجهازك على خادم intrasaar.de. لا اسم ولا إعلانات. وبزر «إيقاف الإشعارات» يُحذف كل شيء من الخادم.')}</div></div>`;
 h+='</div><hr class="divider">';
 h+=`<div class="title-medium">${t('Adhkar','الأذكار')}</div><div class="body-small">${t('Morgen- und Abend-Adhkar, offline lesbar.','أذكار الصباح والمساء، تُقرأ دون اتصال.')}</div><div><button class="outline-btn" id="btnOpenAdhkar">${t('Adhkar öffnen','فتح الأذكار')}</button></div><hr class="divider">`;
 h+=`<div class="body-small">${t('Gebetszeiten & Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz, github.com/batoulapps/adhan-java). Berechnung rein lokal auf dem Gerät, ohne Netz.','مواقيت الصلاة والقبلة: مكتبة Adhan من Batoul Apps (رخصة MIT، github.com/batoulapps/adhan-java). الحساب يتم محليًا على الجهاز دون إنترنت.')}</div><div class="body-small">${t('Adhan-Audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0 (Public Domain).','أصوات الأذان (ويكيميديا كومنز): عاقب عزيز CC0 1.0، «Beautiful adhan» لآدم سيناغدا CC0 1.0، مكة المسجد الحرام لسيف الله إسلام CC BY 3.0، المدينة المسجد النبوي لـ ejaz215 CC BY 3.0. عولجت: أحادي القناة وتسوية مستوى الصوت.','Adhan voices (Wikimedia Commons): Aaqib Azeez CC0 1.0, “Beautiful adhan” by Adam-synagda CC0 1.0, Makkah Masjid al-Haram by Seyfula Islam CC BY 3.0, Madinah Prophet’s Mosque by ejaz215 CC BY 3.0. Edited: mono, loudness matched.')}`;
 return h+'</div>';
}
function switchHtml(id,checked){return `<label class="switch"><input type="checkbox" id="sw_${id}" ${checked?'checked':''}><span class="track"></span><span class="thumb"></span></label>`}

let heading=null,gpsHeading=null,gpsWatch=null,compassOn=false,sunRotation=0;
function cardinal(d){const names=ar()?['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب']:en()?['North','Northeast','East','Southeast','South','Southwest','West','Northwest']:['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'];return names[Math.round(d/45)%8]}
function compassSvg(q,head){
 const rot=head===null?0:-head,needle=q+(head===null?0:-head);
 const pt=(a,r)=>[150+r*Math.sin(rad(a)),150-r*Math.cos(rad(a))];
 const[nx,ny]=pt(rot,118),[ex,ey]=pt(rot+90,118),[sx,sy]=pt(rot+180,118),[wx,wy]=pt(rot+270,118);
 const[tx,ty]=pt(needle,105);
 return `<svg class="compass" viewBox="0 0 300 300" role="img" aria-label="Qibla"><circle cx="150" cy="150" r="140" fill="rgba(255,255,255,.75)" stroke="#4E5D53" stroke-width="2"/><circle cx="150" cy="150" r="105" fill="none" stroke="#A67C3D" stroke-width="1"/><text x="${nx}" y="${ny+7}" text-anchor="middle" font-size="22" font-weight="700" fill="#b3261e">${ar()?'ش':'N'}</text><text x="${ex}" y="${ey+7}" text-anchor="middle" font-size="20">${ar()?'ق':en()?'E':'O'}</text><text x="${sx}" y="${sy+7}" text-anchor="middle" font-size="20">${ar()?'ج':'S'}</text><text x="${wx}" y="${wy+7}" text-anchor="middle" font-size="20">${ar()?'غ':'W'}</text><line x1="150" y1="150" x2="${tx}" y2="${ty}" stroke="#b3261e" stroke-width="7" stroke-linecap="round"/><circle cx="${tx}" cy="${ty}" r="13" fill="#17231C"/><text x="${tx}" y="${ty-18}" text-anchor="middle" font-size="15" font-weight="700">${t('Kaaba','الكعبة')}</text><circle cx="150" cy="150" r="7" fill="#1E5B2E"/></svg>`;
}
function viewQibla(){
 const p=S.prayer,q=qiblaDeg(p.lat,p.lon);
 const modes=[['KOMPASS',t('Kompass/GPS','البوصلة/GPS')],['KARTE',t('Karte offline','الخريطة دون اتصال')],['SONNE',t('Sonne','الشمس')],['ONLINE',t('Online','عبر الإنترنت')]];
 let h=`<div class="qibla-chips">${modes.map(([k,label])=>`<button class="chip${S.qiblaMode===k?' selected':''}" data-qmode="${k}">${label}</button>`).join('')}</div>`;
 if(S.qiblaMode==='KOMPASS'){
  const head=heading!==null?heading:gpsHeading;
  h+=`<div class="compass-wrap">${compassSvg(q,head)}<div class="title-medium">${t(`Qibla ist ${Math.round(q)} Grad von Nord (${cardinal(q)})`,`القبلة ${Math.round(q)} درجة من الشمال (${cardinal(q)})`,`Qibla is ${Math.round(q)} degrees from north (${cardinal(q)})`)}</div>`;
  if(heading!==null)h+=`<div class="body-medium">${t('Kompass aktiv. Drehe dich, bis der Pfeil nach oben zeigt.','البوصلة نشطة. در حتى يشير السهم إلى الأعلى.')}</div>`;
  else if(gpsHeading!==null)h+=`<div class="body-medium">${t('GPS-Richtung aktiv. Laufe ein paar Meter geradeaus, dann zeigt der Pfeil zur Qibla.','اتجاه GPS نشط. امش بضعة أمتار بخط مستقيم، ثم يشير السهم إلى القبلة.')}</div>`;
  else h+=`<div class="body-medium">${t('Kein Kompasssensor verfügbar. Die App kann die Richtung ohne Sensor nicht selbst bestimmen.','لا يوجد حساس بوصلة. لا يمكن للتطبيق تحديد الاتجاه بنفسه دون حساس.')}</div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="outline-btn" id="btnCompass">${t('Kompass aktivieren','تفعيل البوصلة')}</button><button class="outline-btn" id="btnGpsHeading">${t('GPS-Richtung aktivieren','تفعيل اتجاه GPS')}</button></div><div class="body-medium" style="text-align:start"><div>${t('So findest du die Richtung:','كيف تجد الاتجاه:')}</div><div>${t('1. Norden mit einem echten Kompass oder einer Karte bestimmen.','1. حدّد الشمال ببوصلة حقيقية أو بخريطة.')}</div><div>${t('2. Die obere Handykante nach Norden halten.','2. اجعل الحافة العلوية للهاتف نحو الشمال.')}</div><div>${t('3. Der Pfeil zeigt dann zur Qibla.','3. ثم يشير السهم إلى القبلة.')}</div></div>`;
  h+='</div>';
 }else if(S.qiblaMode==='KARTE'){
  const cached=store.get('mapCached',false);
  h+=`<div style="display:flex;flex-direction:column;gap:8px">${cached?`<iframe class="map-frame" title="${t('Karte','الخريطة','Map')}" src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lon-0.02}%2C${p.lat-0.012}%2C${p.lon+0.02}%2C${p.lat+0.012}&layer=mapnik&marker=${p.lat}%2C${p.lon}"></iframe><div class="body-medium">${t(`Karte geladen. Norden ist oben, Qibla ${Math.round(q)}° von Nord (${cardinal(q)}).`,'تم تحميل الخريطة. الشمال في الأعلى.',`Map loaded. North is up, Qibla ${Math.round(q)}° from north (${cardinal(q)}).`)}</div>`:`<div class="body-medium">${t('Noch keine Karte für diesen Ort gespeichert. Einmal mit Internet laden, danach offline nutzbar.','لا توجد خريطة محفوظة لهذا المكان بعد. حمّلها مرة بالإنترنت ثم استخدمها دون اتصال.')}</div><div><button class="outline-btn" id="btnCacheMap">${t('Karte für diesen Ort herunterladen','تنزيل خريطة هذا الموقع')}</button></div>`}<div class="body-small">© OpenStreetMap contributors (ODbL) · OpenFreeMap</div><div class="body-small">${t('Norden ist auf der Karte immer oben. Der Qibla-Winkel gilt ab deinem Standort.','الشمال دائمًا في أعلى الخريطة.')}</div></div>`;
 }else if(S.qiblaMode==='SONNE'){
  const now=new Date(),{decl,noon}=sunPos(now,p.lat,p.lon);
  const mins=now.getHours()*60+now.getMinutes(),ha=rad((mins-noon)/4);
  const alt=deg(Math.asin(Math.sin(rad(p.lat))*Math.sin(rad(decl))+Math.cos(rad(p.lat))*Math.cos(rad(decl))*Math.cos(ha)));
  let az=(deg(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(rad(p.lat))-Math.tan(rad(decl))*Math.cos(rad(p.lat))))+180)%360;
  h+=`<div class="compass-wrap"><div id="sunRose" class="sun-rose" style="transform:rotate(${sunRotation}deg)">${compassSvg(q,az)}</div><div class="body-medium">${t(`Sonne: Azimut ${Math.round(az)}°, Höhe ${alt.toFixed(1).replace('.',',')}°`,`الشمس: ${Math.round(az)}°`,`Sun: azimuth ${Math.round(az)}°, altitude ${alt.toFixed(1)}°`)}</div>`;
  if(alt<0)h+=`<div class="body-medium">${t('Die Sonne ist jetzt unter dem Horizont. Sonnen-Kompass geht nur bei sichtbarer Sonne.','الشمس الآن تحت الأفق.')}</div>`;
  h+=`<div class="body-medium" style="text-align:start"><div style="font-weight:600">${t('So geht es:','الطريقة:')}</div><div>${t('1. Halte das Handy flach und die obere Kante in Richtung Sonne.','1. اجعل الهاتف أفقيًا والحافة العلوية نحو الشمس.')}</div><div>${t('2. Drehe die Rose mit dem Finger, bis die gelbe Sonnen-Markierung oben steht.','2. أدر البوصلة بإصبعك حتى تصبح علامة الشمس الصفراء في الأعلى.')}</div><div>${t('3. Jetzt zeigt der rote Qibla-Pfeil die richtige Richtung.','3. الآن يشير سهم القبلة الأحمر إلى الاتجاه الصحيح.')}</div></div><button class="outline-btn" id="btnSunReset">${t('Rose zurücksetzen','إعادة ضبط البوصلة')}</button></div>`;
 }else{
  const dist=haversine(p.lat,p.lon,21.4225,39.8262);
  h+=`<div style="display:flex;flex-direction:column;gap:8px">${navigator.onLine?`<iframe class="map-frame" title="${t('Online-Karte','خريطة مباشرة','Online map')}" src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lon-0.02}%2C${p.lat-0.012}%2C${p.lon+0.02}%2C${p.lat+0.012}&layer=mapnik&marker=${p.lat}%2C${p.lon}"></iframe>`:`<div class="body-medium">${t('Kein Internet. Nutze Karte offline, Sonne oder Kompass/GPS.','لا يوجد إنترنت.')}</div>`}<div class="body-medium">${t(`Qibla ${Math.round(q)}° von Nord (${cardinal(q)}) · Entfernung zur Kaaba ca. ${Math.round(dist)} km`,`القبلة ${Math.round(q)}° · المسافة إلى الكعبة نحو ${Math.round(dist)} كم`,`Qibla ${Math.round(q)}° from north (${cardinal(q)}) · Distance to the Kaaba approx. ${Math.round(dist)} km`)}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="outline-btn" id="btnOnlineRefresh">${t('Aktualisieren','تحديث')}</button><a class="outline-btn" style="text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=21.4225,39.8262" target="_blank" rel="noopener">${t('In Karten-App öffnen','فتح في تطبيق الخرائط')}</a></div><div class="body-small">© OpenStreetMap contributors (ODbL) · OpenFreeMap</div></div>`;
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
 h+=W.steps.map(st=>`<div class="card pad" style="display:flex;flex-direction:column;gap:10px"><div class="step-head"><span class="step-num">${st.number}</span><span class="step-icon">${ICONS[WUDU_ICONS[st.number-1]]||ICONS.drop}</span><div><div class="title-medium">${esc(bi(st.title))}</div>${!ar()?`<div class="body-small">${esc(st.arabicTitle)}</div>`:''}</div></div><div class="${S.childMode?'body-large':'body-medium'}">${esc(bi(S.childMode?st.child:st.adult))}</div>${st.dua?`<div class="dua-box"><div class="arabic" style="font-size:22px">${esc(st.dua.arabic)}</div><div class="body-small">${esc(st.dua.transliteration)}</div><div class="body-small">${esc(bi(st.dua.translation))}</div><div class="label-medium">${t('Quelle: ','المصدر: ')}${esc(trText(st.dua.source))}</div></div>`:''}${!S.childMode&&st.source?`<div class="label-medium" style="color:var(--on-surface-variant)">${t('Quelle: ','المصدر: ')}${esc(trText(st.source))}</div>`:''}${!S.childMode&&st.note?`<div class="body-small">${esc(bi(st.note))}</div>`:''}${ttsButtons('wudu',st.number)}</div>`).join('');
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
 const c=color||'#1E5B2E';
 const g={
  WUDU:`<svg viewBox="0 0 100 100"><path d="M50 8s26 30 26 50a26 26 0 0 1-52 0C24 38 50 8 50 8z" fill="none" stroke="${c}" stroke-width="6"/><path d="M38 62a12 12 0 0 0 12 12" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/></svg>`,
  SALAH:`<svg viewBox="0 0 100 100"><rect x="18" y="82" width="64" height="8" rx="3" fill="#C8DCC0"/><circle cx="50" cy="20" r="10" fill="${c}"/><path d="M50 32v28M50 40 30 26M50 40l20-14M50 60 36 82M50 60l14 22" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`,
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
 return `<svg viewBox="0 0 200 170"><rect x="24" y="150" width="152" height="12" rx="5" fill="#C8DCC0"/>${poses[posture]||poses.STANDING}</svg>`;
}
function wuduFigure(n){
 const hl=['#B7791F','#B7791F','#1E5B2E','#2F7A3E','#2F7A3E','#1E5B2E','#1E5B2E','#8A5A12','#8A5A12','#1E5B2E','#2F7A3E'][n-1]||'#1E5B2E';
 return `<svg viewBox="0 0 200 170"><circle cx="100" cy="34" r="16" fill="#1E5B2E"/><path d="M100 52v50M100 66l-34 24M100 66l34 24M100 102l-26 50M100 102l26 50" stroke="#1E5B2E" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="100" cy="34" r="24" fill="none" stroke="${hl}" stroke-width="5"/><path d="M164 22s16 19 16 30a16 16 0 0 1-32 0c0-11 16-30 16-30z" fill="none" stroke="#1E5B2E" stroke-width="5"/></svg>`;
}
function guideHeader(title,sub){
 return `<div style="display:flex;align-items:center;gap:4px"><button class="icon-btn" data-iconback="1">${ICONS.back}</button><div><div class="headline-small">${esc(title)}</div><div class="body-medium" style="color:var(--on-surface-variant)">${esc(sub)}</div></div></div>`;
}
function viewIcon(){
 if(S.iconPage==='WUDU')return viewWuduGuide();
 if(S.iconPage==='SALAH')return viewSalahGuide();
 if(S.iconPage==='QIBLA')return viewIconQibla();
 const tiles=[['WUDU',t('Wudu','الوضوء'),'#DCE8D8'],['SALAH',t('Salah','الصلاة'),'#F3E8CF'],['QURAN',t('Quran hören','سماع القرآن'),'#E3EBD8'],['ADHKAR',t('Adhkar','الأذكار'),'#F0DFBB'],['PRAYER',t('Gebetszeit','وقت الصلاة'),'#F0DFBB'],['QIBLA',t('Qibla','القبلة'),'#DCE8D8']];
 return `<div class="icon-home"><div style="display:flex;align-items:center"><button class="icon-btn" id="iconClose">${ICONS.back}</button><div style="flex:1"><div class="headline-small">${t('Einfach lernen','تعلّم بسهولة')}</div><div class="body-medium" style="color:var(--on-surface-variant)">${t('Tippe auf ein großes Bild','اضغط على صورة كبيرة')}</div></div></div><div class="icon-grid">${tiles.map(([k,label,bg])=>`<button class="icon-tile" style="background:${bg}" data-tile="${k}">${glyph(k)}<span>${esc(label)}</span></button>`).join('')}</div><div class="body-small" style="text-align:center">${t('Alles Wichtige ist mit Bildern erreichbar. Wudu und Salah können auch vorgelesen werden.','كل ما تحتاجه متاح بالصور. ويمكن أيضًا سماع الوضوء والصلاة.')}</div></div>`;
}
function ttsButtons(kind,step){
 const k=step?kind+'-'+step:kind;
 return `<div class="tts-row"><button class="filled-btn" style="height:58px;border-radius:18px" data-tts="${k}:de">${ICONS.volume}<span>${t('Deutsch hören','اسمع الألمانية')}</span></button><button class="filled-btn" style="height:58px;border-radius:18px" data-tts="${k}:ar">${ICONS.volume}<span>العربية اسمع</span></button></div><div class="body-small">${t('Start/Stop: gleicher Knopf stoppt. Echte Audiodatei, keine Geräte-Stimme.','بدء/إيقاف: نفس الزر يوقف.')}</div>`;
}
function viewWuduGuide(){
 const steps=window.AD_DATA.wudu.steps,st=steps[S.wuduIdx],total=steps.length;
 return `<div class="guide">${guideHeader(t('Wudu','الوضوء'),t(`Schritt ${S.wuduIdx+1} von ${total}`,`الخطوة ${S.wuduIdx+1} من ${total}`,`Step ${S.wuduIdx+1} of ${total}`))}<div class="progress"><div style="width:${(S.wuduIdx+1)/total*100}%"></div></div><div class="guide-card" style="background:#E6EFE0;height:246px">${wuduFigure(st.number)}</div><div class="headline-small">${esc(bi(st.title))}</div>${!ar()?`<div class="title-medium" style="color:var(--on-surface-variant)">${esc(st.arabicTitle)}</div>`:''}<div style="font-size:22px;line-height:34px">${esc(bi(st.child))}</div>${st.dua?`<div class="dua-box" style="border-radius:20px"><div class="arabic" style="font-size:24px">${esc(st.dua.arabic)}</div><div class="body-large">${esc(bi(st.dua.translation))}</div></div>`:''}${ttsButtons('wudu',st.number)}<div class="guide-nav"><button class="outline-btn" data-guide="wudu:-1" ${S.wuduIdx===0?'disabled':''}>${ICONS.back}<span>${t('Zurück','السابق')}</span></button><button class="filled-btn" data-guide="wudu:1">${S.wuduIdx<total-1?`<span>${t('Weiter','التالي')}</span>${ICONS.forward}`:`${ICONS.check}<span>${t('Fertig','تم')}</span>`}</button></div><div class="body-medium" style="text-align:center;color:var(--on-surface-variant)">${t('Du kannst jeden Schritt wiederholen. Nimm dir Zeit.','يمكنك إعادة كل خطوة. خذ وقتك.')}</div></div>`;
}
function viewSalahGuide(){
 const steps=window.AD_DATA.salah,st=steps[S.salahIdx],total=steps.length;
 const title=ar()?st.titleAr:en()?trText(st.titleDe):st.titleDe,text=ar()?st.textAr:en()?trText(st.textDe):st.textDe;
 return `<div class="guide">${guideHeader(t('Salah','الصلاة'),t(`Schritt ${S.salahIdx+1} von ${total}`,`الخطوة ${S.salahIdx+1} من ${total}`,`Step ${S.salahIdx+1} of ${total}`))}<div class="progress"><div style="width:${(S.salahIdx+1)/total*100}%"></div></div><div class="guide-card" style="background:#F3E8CF;height:270px">${figure(st.posture,'#8A5A12')}</div><div class="headline-small">${esc(title)}</div>${!ar()?`<div class="title-medium" style="color:var(--on-surface-variant)">${esc(st.titleAr)}</div>`:''}<div style="font-size:22px;line-height:34px">${esc(text)}</div>${ttsButtons('salah',S.salahIdx+1)}<div class="guide-nav"><button class="outline-btn" data-guide="salah:-1" ${S.salahIdx===0?'disabled':''}>${ICONS.back}<span>${t('Zurück','السابق')}</span></button><button class="filled-btn" data-guide="salah:1">${S.salahIdx<total-1?`<span>${t('Weiter','التالي')}</span>${ICONS.forward}`:`${ICONS.check}<span>${t('Fertig','تم')}</span>`}</button></div><div class="body-medium" style="text-align:center;color:var(--on-surface-variant)">${t('Bitte lerne die Gebetsbewegungen zusätzlich mit einer vertrauenswürdigen Person.','تعلّم حركات الصلاة أيضًا مع شخص موثوق.')}</div></div>`;
}
function viewIconQibla(){
 const p=S.prayer;
 return `<div class="guide">${guideHeader(t('Qibla','القبلة'),t('Richtung nach Mekka','اتجاه مكة'))}<div class="guide-card" style="background:#DCE8D8;height:170px"><div style="width:110px;height:110px">${glyph('QIBLA','#1E5B2E')}</div></div><div class="title-medium">${t('Halte dein Gerät flach und drehe dich, bis der Pfeil nach oben zeigt.','أمسك جهازك أفقيًا ودُر حتى يشير السهم إلى الأعلى.')}</div>${viewQibla()}${!p.hasLocation?`<button class="outline-btn" style="height:62px;border-radius:18px" data-gps="1">${t('Standort verwenden','استخدام الموقع')}</button>`:''}${gpsMessage?`<div class="body-medium" style="color:var(--on-surface-variant)">${esc(gpsMessage)}</div>`:''}</div>`;
}
/* ---------- Optionen ---------- */
function viewSettings(){
 const memCount=Object.keys(S.memorizations).length;
 return `<div class="section">
 <div class="title-medium">${t('Sprache','اللغة')}</div>
 <div class="chip-row"><button class="chip${S.lang==='de'?' selected':''}" data-lang="de">Deutsch</button><button class="chip${S.lang==='ar'?' selected':''}" data-lang="ar">العربية</button><button class="chip${S.lang==='en'?' selected':''}" data-lang="en">English</button></div>
 <div class="body-small">${t('Die App-Sprache ist unabhängig von der Gerätesprache.','لغة التطبيق مستقلة عن لغة الجهاز.')}</div>
 <hr class="divider"><div class="title-medium">${t('Darstellung','العرض')}</div>
 <div><div id="fontSizeLabel">${t(`Arabische Schriftgröße: ${Math.round(S.fontSize)} sp`,`حجم الخط العربي: ${Math.round(S.fontSize)} sp`,`Arabic font size: ${Math.round(S.fontSize)} sp`)}</div><input type="range" id="fontSize" min="18" max="40" step="2" value="${S.fontSize}"></div>
 <div class="switch-row"><div class="grow"><div>${t('Deutsche Übersetzung anzeigen','إظهار التفسير','Show English translation')}</div><div class="body-small">${ar()?'التفسير – Quran Foundation (quran.com)':en()?"Pickthall (1930), via Tanzil (tanzil.net), non-commercial use":"Abu Rida (Tanzil, CC BY 3.0)"}</div></div>${switchHtml('showTranslation',S.showTranslation)}</div>
 <div><div id="translationSizeLabel">${t(`Schriftgröße Übersetzung: ${Math.round(S.translationSize)} sp`,`حجم خط التفسير: ${Math.round(S.translationSize)} sp`,`Translation font size: ${Math.round(S.translationSize)} sp`)}</div><input type="range" id="translationSize" min="12" max="28" step="2" value="${S.translationSize}"></div>
 <div class="switch-row"><div class="grow"><div>${t('Transliteration anzeigen','إظهار النقل اللاتيني')}</div><div class="body-small">${t('Lateinische Umschrift (Bismillaahir …)','نقحرة لاتينية (Bismillaahir …)')}</div></div>${switchHtml('showTransliteration',S.showTransliteration)}</div>
 <div><div id="transSizeLabel">${t(`Lateinische Schriftgröße: ${Math.round(S.transliterationSize)} sp`,`حجم الخط اللاتيني: ${Math.round(S.transliterationSize)} sp`,`Latin font size: ${Math.round(S.transliterationSize)} sp`)}</div><input type="range" id="transSize" min="12" max="28" step="2" value="${S.transliterationSize}"></div>
 <hr class="divider"><div class="title-medium">${t('Inhalt','المحتوى')}</div>
 <div>${t(`Suren: ${SURAHS.length||114} · Verse: 6236`,`السور: ${SURAHS.length||114} · الآيات: 6236`,`Surahs: ${SURAHS.length||114} · Ayahs: 6236`)}</div>
 <div>${t(`Gemerkt: ${memCount} · Lesezeichen: ${S.bookmarks.length}`,`المحفوظ: ${memCount} · العلامات: ${S.bookmarks.length}`,`Memorized: ${memCount} · Bookmarks: ${S.bookmarks.length}`)}</div>
 <div class="body-small">${t('Arabischer Text: Uthmani-Schrift wie im gedruckten Mushaf (Tanzil, tanzil.net, CC BY 3.0). Übersetzung: Abu Rida, Deutsch. English: Pickthall (1930) via Tanzil.','النص العربي: بالرسم العثماني كما في المصحف المطبوع (تنزيل، tanzil.net، CC BY 3.0). الترجمة: أبو رضا، بالألمانية. الإنجليزية: بيكثال (1930) عبر تنزيل.','Arabic text: Uthmani script as in the printed Mushaf (Tanzil, tanzil.net, CC BY 3.0). German translation: Abu Rida. English translation: M. M. Pickthall (1930), via Tanzil (tanzil.net), non-commercial use.')}</div>
 <div class="body-small">${t('Transliteration: alquran.cloud. Rezitation (Ayah im Leser und Merken + ganze Sure): gewählter Rezitator, Quran Foundation (quran.com).','النقل اللاتيني: alquran.cloud. التلاوة (الآيات في القراءة والحفظ والسورة كاملة): القارئ المختار، Quran Foundation (quran.com).','Transliteration: alquran.cloud. Recitation (ayah in reader and memorize + full surah): selected reciter, Quran Foundation (quran.com).')}</div>
 ${ar()?'<div class="body-small">التفسير: Quran Foundation (quran.com).</div>':''}
 <div class="body-small">${t('Gebetszeiten/Qibla: Adhan-Bibliothek von Batoul Apps (MIT-Lizenz).','مواقيت الصلاة/القبلة: مكتبة Adhan من Batoul Apps (رخصة MIT).')}</div>
 <div class="body-small">${t('Adhan-Audio: „The Adhan – Muslim Call to Prayer – Aaqib Azeez“, Wikimedia Commons, CC0 1.0.','صوت الأذان: «The Adhan – Muslim Call to Prayer – Aaqib Azeez»، ويكيميديا كومنز، CC0 1.0.')}</div>
 <div class="body-small">${t("Adhkar: Qur'an (Tanzil, CC BY 3.0) und authentische Hadith-Sammlungen; Zusammenstellung intrasaar media.",'الأذكار: القرآن (تنزيل، CC BY 3.0) ومجموعات حديثية صحيحة؛ إعداد intrasaar media.')}</div>
 ${reciterSettingsHtml()}
 <hr class="divider"><div class="title-medium">${t('Über','حول')}</div>
 <div class="title-medium">${t(`Ad-Darain Version ${APP_VERSION_NAME} · PWA v${PWA_VERSION}`,`الدارين الإصدار ${APP_VERSION_NAME} · PWA v${PWA_VERSION}`,`Ad-Darain version ${APP_VERSION_NAME} · PWA v${PWA_VERSION}`)}</div>
 <div class="body-small">${t(`Ad-Darain ${APP_VERSION_NAME} – die Stütze des Diesseits ist der Erfolg des Jenseits. Offline, werbefrei, ohne Tracking, in Deutsch, Arabisch und Englisch.`,`الدارين ${APP_VERSION_NAME} – عماد الدنيا فوز الآخرة. دون اتصال، بلا إعلانات، بلا تتبع، بالألمانية والعربية والإنجليزية.`,`Ad-Darain ${APP_VERSION_NAME} – the support of this world is success in the Hereafter. Offline, ad-free, no tracking, in German, Arabic and English, offered as Sadaqa.`)}</div>
  <div><button class="filled-btn" id="btnCheckUpdate">${t('Jetzt aktualisieren','حدّث الآن')}</button></div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://github.com/ad-darain/ad-darain" target="_blank" rel="noopener">GitHub: ad-darain/ad-darain</a></div>
 <div class="body-small">تصميم وبرمجة</div><div><a class="text-btn" href="https://intrasaar.de" target="_blank" rel="noopener">intrasaar media – intrasaar.de</a></div><div class="body-small">صدقة لله</div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://intrasaar.de/intrasaar/datenschutz" target="_blank" rel="noopener">${t('Datenschutz','الخصوصية')}</a><a class="text-btn" href="https://intrasaar.de/intrasaar/impressum" target="_blank" rel="noopener">${t('Impressum','بيانات الناشر')}</a></div>
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://tanzil.net" target="_blank" rel="noopener">Tanzil</a></div>
 <div class="install-guide" style="position:static;box-shadow:none"><h3 style="margin:0">${t('iPhone/iPad installieren','التثبيت على آيفون/آيباد')}</h3><div class="steps"><div class="step">1<br><span style="font-size:36px">•••</span><br>${t('Drei Punkte antippen','اضغط النقاط الثلاث')}</div><div class="step">2<br>${ICONS.volume.replace('viewBox','width="40" height="40" viewBox')}<br>${t('Teilen antippen','اضغط مشاركة')}</div><div class="step">3<br><span style="font-size:36px">+</span><br>${t('Zum Home-Bildschirm','إضافة إلى الشاشة الرئيسية')}</div><div class="step">4<br>${ICONS.check.replace('viewBox','width="40" height="40" viewBox')}<br>${t('Hinzufügen','إضافة')}</div></div><p>${t('Danach erscheint Ad-Darain wie eine App.','بعد ذلك يظهر الدارين كتطبيق.')}</p></div>
 <div class="install-guide" style="position:static;box-shadow:none"><h3 style="margin:0">${t('PC installieren (Brave / Chrome / Edge)','التثبيت على الحاسوب (Brave / Chrome / Edge)')}</h3><p>${t('Brave: Menü ☰ → „App installieren“ bzw. „Ad-Darain installieren“. Chrome: Symbol rechts in der Adressleiste oder Menü ⋮ → „App installieren“. Edge: Menü … → Apps → „Diese Website als App installieren“. Oder hier:','Brave: القائمة ☰ ← «تثبيت التطبيق». Chrome: الأيقونة يمين شريط العنوان أو القائمة ⋮ ← «تثبيت التطبيق». Edge: القائمة … ← التطبيقات ← «تثبيت هذا الموقع كتطبيق». أو من هنا:')}</p><button class="filled-btn" id="btnInstallApp">${t('Ad-Darain als App installieren','تثبيت الدارين كتطبيق')}</button><div class="body-small" id="installHint"></div></div>
 </div>`;
}

/* ---------- Rezitatoren: ganze Suren (Quran Foundation) ---------- */
const RECITER_API='https://api.quran.com/api/v4';
/* Quran Foundation liefert manche Ayah-URLs protokoll-relativ
   (//mirrors.quranicaudio.com/... , z. B. Al-Husary Muallim ID 12 und
   Murattal ID 6). Diese duerfen nicht an verses.quran.com gehaengt
   werden, sonst Source error. Auch alte, falsch gespeicherte URLs
   aus dem Cache werden hier repariert. */
function normalizeAudioUrl(u){if(!u||typeof u!=='string')return u;u=u.trim();const broken='https://verses.quran.com//';if(u.startsWith(broken))return 'https://'+u.slice(broken.length);if(u.startsWith('//'))return 'https:'+u;if(/^https?:\/\//i.test(u))return u;if(u.startsWith('/'))return 'https://verses.quran.com'+u;return 'https://verses.quran.com/'+u}
function normalizeChapterFiles(files){return (files||[]).map(f=>f&&f.audio_url?{...f,audio_url:normalizeAudioUrl(f.audio_url)}:f)}
function normalizeVerseFiles(files){if(!files||typeof files!=='object')return files;const out={};for(const [k,v] of Object.entries(files)){out[k]=(v&&typeof v==='object')?{...v,url:normalizeAudioUrl(v.url)}:normalizeAudioUrl(v)}return out}
const RECITATION_CACHE='ad-darain-recitations-v1';
const RECITER_AR={97:'ياسر الدوسري',2:'عبد الباسط عبد الصمد',3:'عبد الرحمن السديس',4:'أبو بكر الشاطري',5:'هاني الرفاعي',6:'محمود خليل الحصري',10:'سعود الشريم',161:'خليفة الطنيجي',1:'عبد الباسط عبد الصمد',7:'مشاري راشد العفاسي',9:'محمد صديق المنشاوي',12:'محمود خليل الحصري',168:'محمد صديق المنشاوي مع الأطفال',174:'ياسر الدوسري',173:'مشاري راشد العفاسي'};

/* Offline-Audio (Quran Foundation) in IndexedDB, privater App-Speicher.
   Streaming-URLs kommen von Quran Foundation (quran.com); Downloads nur
   auf ausdruecklichen Nutzer-Wunsch, keine Weiterverbreitung.
   Alte Cache-Storage-Eintraege werden beim ersten Lesen migriert. */
const IDB_NAME='ad-darain-audio-idb',IDB_STORE='files';
let idbPromise=null;
function idbOpen(){if(!idbPromise)idbPromise=new Promise((res,rej)=>{if(!window.indexedDB){rej(new Error('no-idb'));return}const rq=indexedDB.open(IDB_NAME,1);rq.onupgradeneeded=()=>{rq.result.createObjectStore(IDB_STORE)};rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)});return idbPromise}
async function idbReq(mode,fn){const db=await idbOpen();return new Promise((res,rej)=>{const tx=db.transaction(IDB_STORE,mode);const rq=fn(tx.objectStore(IDB_STORE));rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error);tx.onerror=()=>rej(tx.error)})}
async function audioStoreGet(key){
 try{const rec=await idbReq('readonly',st=>st.get(key));if(rec&&rec.blob&&rec.blob.size)return rec.blob}catch(e){}
 /* Migration: alter Cache Storage -> IndexedDB, danach alt loeschen. */
 try{for(const cn of [RECITATION_CACHE,AYAH_CACHE]){const c=await caches.open(cn);const hit=await c.match(key);if(hit){const blob=await hit.blob();if(blob&&blob.size){await audioStorePut(key,blob);await c.delete(key);return blob}}}}catch(e){}
 return null;
}
async function audioStorePut(key,blob){await idbReq('readwrite',st=>st.put({blob,size:blob.size,type:blob.type||'audio/mpeg',savedAt:Date.now()},key))}
async function audioStoreDelete(key){try{await idbReq('readwrite',st=>st.delete(key))}catch(e){}try{for(const cn of [RECITATION_CACHE,AYAH_CACHE]){const c=await caches.open(cn);await c.delete(key)}}catch(e){}}
async function audioStoreSize(key){const b=await audioStoreGet(key);return b?b.size:0}

const recitationPlayer=new Audio();recitationPlayer.preload='none';
let recitationObjectUrl='';
function reciterName(r){if(!r)return '';const base=ar()?(RECITER_AR[r.id]||r.name):r.name;const style=r.style&&r.style.name?r.style.name:'';const styleAr={Murattal:'مرتل',Mujawwad:'مجود',Muallim:'معلم','Kids repeat':'ترديد الأطفال'}[style]||style;return style?base+' · '+(ar()?styleAr:style):base}
function selectedReciter(){return S.reciters.find(r=>r.id===S.reciterId)||S.reciters[0]||null}
function recitationKey(reciterId,surah){return reciterId+':'+surah}
function recitationCacheKey(reciterId,surah){return new URL('recitation/'+reciterId+'/'+surah+'.mp3',location.href).href}
function fmtBytes(n){if(!n)return '';const u=['B','KB','MB','GB'];let i=0;while(n>=1024&&i<3){n/=1024;i++}return n.toFixed(i?1:0).replace('.',ar()?'٫':en()?'.':',')+' '+u[i]}
const BUNDLED_RECITERS=[{id:174,name:'Yasser ad-Dussary',style:{name:'Murattal'}},{id:2,name:'Abdul Basit Abdul Samad',style:{name:'Murattal'}},{id:3,name:'Abdur-Rahman as-Sudais',style:{name:'Murattal'}},{id:4,name:'Abu Bakr al-Shatri',style:{name:'Murattal'}},{id:5,name:'Hani ar-Rifai',style:{name:'Murattal'}},{id:6,name:'Mahmoud Khaleel Al-Husary',style:{name:'Murattal'}},{id:10,name:'Sa`ud ash-Shuraym',style:{name:'Murattal'}},{id:161,name:'Khalifah Al Tunaiji',style:{name:'Murattal'}},{id:1,name:'Abdul Basit Abdul Samad',style:{name:'Mujawwad'}},{id:7,name:'Mishari Rashid al-`Afasy',style:{name:'Murattal'}},{id:9,name:'Muhammad Siddiq al-Minshawi',style:{name:'Murattal'}},{id:12,name:'Mahmoud Khalil Al-Husary',style:{name:'Muallim'}},{id:168,name:'Muhammad Siddiq al-Minshawi(with kids)',style:{name:'Kids repeat'}},{id:173,name:'Mishari Rashid al-`Afasy',style:{name:'Streaming Murattal'}}];
async function fetchJson(url){try{const r=await fetchWithTimeout(url,8000,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}catch(e){const alt=url.replace('api.quran.com','api.qurancdn.com');if(alt===url)throw e;const r=await fetchWithTimeout(alt,8000,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}}
async function loadReciters(){
 if(S.reciterLoading)return;S.reciterLoading=true;
 try{
  const cached=store.get('reciterCatalog',null),week=7*24*3600*1000;
  if(cached&&cached.reciters&&Date.now()-cached.fetchedAt<week)S.reciters=cached.reciters;
  else if(navigator.onLine){
   const d=await fetchJson(RECITER_API+'/resources/chapter_reciters');
   S.reciters=(d.reciters||[]).filter(r=>r&&r.id&&r.name);
   store.set('reciterCatalog',{fetchedAt:Date.now(),reciters:S.reciters});
  }else if(cached&&cached.reciters)S.reciters=cached.reciters;
  /* Yasser ad-Dussary: Quran Foundation ersetzt ID 97 durch 174
     (ganze Sure + Zeitmarken je Ayah). Katalog-Eintrag umschreiben,
     alte Auswahl 97 migrieren, damit Ayah-Play/Merken geht. */
  S.reciters=S.reciters.map(r=>r.id===97?{...r,id:174}:r).filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i);
  if(S.reciterId===97)S.reciterId=174;
  for(const [k,m] of Object.entries(S.recitationDownloads||{})){if(m&&m.reciterId===97){delete S.recitationDownloads[k];S.recitationDownloads[recitationKey(174,m.surah)]={...m,reciterId:174};try{const blob=await audioStoreGet(recitationCacheKey(97,m.surah));if(blob){await audioStorePut(recitationCacheKey(174,m.surah),blob);await audioStoreDelete(recitationCacheKey(97,m.surah))}}catch(e){}}}
  if(S.reciters.length&&!S.reciters.some(r=>r.id===S.reciterId))S.reciterId=S.reciters[0].id;
  await loadReciterFiles(S.reciterId);
  await validateRecitationDownloads();
  if(!S.reciters.length)S.reciters=BUNDLED_RECITERS;S.reciterError='';
 }catch(e){
  const cached=store.get('reciterCatalog',null);if(cached&&cached.reciters)S.reciters=cached.reciters;
  S.reciters=S.reciters.map(r=>r.id===97?{...r,id:174}:r).filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i);
  if(S.reciterId===97)S.reciterId=174;
  if(!S.reciters.length)S.reciters=BUNDLED_RECITERS;S.reciterError='';
 }
 S.reciterLoading=false;
}
async function loadReciterFiles(reciterId){
 if(!reciterId)return [];
 if(S.reciterFiles[reciterId])return S.reciterFiles[reciterId];
 const cacheKey='reciterFiles'+reciterId,cached=store.get(cacheKey,null),week=7*24*3600*1000;
 if(cached&&cached.files&&Date.now()-cached.fetchedAt<week){const files=normalizeChapterFiles(cached.files);S.reciterFiles[reciterId]=files;return files}
 if(!navigator.onLine){const files=normalizeChapterFiles(cached&&cached.files?cached.files:[]);S.reciterFiles[reciterId]=files;return files}
 const d=await fetchJson(RECITER_API+'/chapter_recitations/'+reciterId);
 const files=normalizeChapterFiles((d.audio_files||[]).filter(f=>f&&f.chapter_id>=1&&f.chapter_id<=114&&f.audio_url)).sort((a,b)=>a.chapter_id-b.chapter_id);
 S.reciterFiles[reciterId]=files;store.set(cacheKey,{fetchedAt:Date.now(),files});return files;
}
async function validateRecitationDownloads(){
 const last=store.get('recitationLastSync',0),week=7*24*3600*1000;
 if(!navigator.onLine||Date.now()-last<week)return;
 const ids=[...new Set(Object.values(S.recitationDownloads||{}).map(x=>x.reciterId))];
 for(const id of ids){
  try{
   const d=await fetchJson(RECITER_API+'/chapter_recitations/'+id);
   const files=normalizeChapterFiles((d.audio_files||[]).filter(f=>f&&f.chapter_id>=1&&f.chapter_id<=114&&f.audio_url));
   S.reciterFiles[id]=files;store.set('reciterFiles'+id,{fetchedAt:Date.now(),files});
   const bySurah=new Map(files.map(f=>[f.chapter_id,f]));
   for(const [key,meta] of Object.entries(S.recitationDownloads)){
    if(meta.reciterId!==id)continue;const cur=bySurah.get(meta.surah);
    if(!cur||cur.audio_url!==meta.url)await deleteRecitationDownload(meta.reciterId,meta.surah,false);
   }
  }catch(e){}
 }
 store.set('recitationLastSync',Date.now());saveAll();
}

function playbackMode(){if(['continuous','single','memorize'].includes(S.playbackMode))return S.playbackMode;return S.repeatOne?'memorize':'continuous'}
function setPlaybackMode(m){if(!['continuous','single','memorize'].includes(m))return;S.playbackMode=m;S.repeatOne=m==='memorize';player.loop=false;saveAll();if(m==='memorize'&&S.playing&&!player.paused){try{player.currentTime=activeSegment?segmentStart:0}catch(e){}player.play().catch(()=>{})}render()}
function playbackModeHtml(){
 const m=playbackMode(),opts=[['continuous',t('Durchhören','استماع متواصل','Continuous')],['single',t('Ayah einzeln','آية واحدة','Single ayah')],['memorize',t('Merken / Wiederholen','حفظ / تكرار','Memorize / repeat')]];
 return `<div class="body-small" style="margin-top:8px">${t('Wiedergabe-Modus','وضع التشغيل','Playback mode')}</div><div class="reciter-actions" role="group" aria-label="${t('Wiedergabe-Modus','وضع التشغيل','Playback mode')}">${opts.map(o=>`<button class="${m===o[0]?'primary-btn':'outline-btn'}" data-playback-mode="${o[0]}" aria-pressed="${m===o[0]}">${o[1]}</button>`).join('')}</div><div class="body-small">${m==='continuous'?t('Läuft ohne Sprung zur nächsten Ayah weiter.','يستمر إلى الآية التالية دون قفزة.','Continues to the next ayah without a jump.'):m==='single'?t('Stoppt am Ende der angetippten Ayah.','يتوقف عند نهاية الآية المختارة.','Stops at the end of the tapped ayah.'):t('Wiederholt dieselbe Ayah zum Merken.','يكرر الآية نفسها للحفظ.','Repeats the same ayah for memorization.')}</div>`;
}
function scrollAyahIfNeeded(id){const el=$('ayah-'+id);if(!el)return;const r=el.getBoundingClientRect();if(r.bottom<0||r.top>window.innerHeight)el.scrollIntoView({behavior:'smooth',block:'center'})}
function playbackModeLabel(){return playbackMode()==='continuous'?t('Durchhören','استماع متواصل','Continuous'):playbackMode()==='single'?t('Ayah einzeln','آية واحدة','Single ayah'):t('Merken / Wiederholen','حفظ / تكرار','Memorize / repeat')}
function reciterCard(surah,inReader){
 /* Kompakt/einklappbar (Mo 2026-12-27): Eingeklappt nur eine schmale
    Zeile (Rezitator + Modus + Aufklappen), damit Lesen/Scrollen frei
    bleibt. Kein Sticky. Quelle/Downloadgroesse nur aufgeklappt.
    Genau EIN Offline-Knopf (nur geoeffnete Sure): downloadSurah laedt
    Ayah-Dateien bzw. bei Zeitmarken-Rezitatoren die ganze Sure. */
 const r=selectedReciter();
 const key=surah?recitationKey(S.reciterId,surah):null,meta=key?(S.recitationDownloads||{})[key]:null;
 const file=surah?(S.reciterFiles[S.reciterId]||[]).find(f=>f.chapter_id===surah):null;
 const downloading=(key&&S.recitationDownloading===key)||(surah&&S.downloading);
 if(!S.reciters.length&&!S.reciterLoading)setTimeout(()=>loadReciters().then(()=>render()),0);
 const name=r?reciterName(r):t('Rezitator','القارئ','Reciter');
 let h=`<div class="card pad reciter-card${S.reciterOpen?' open':''}"><button class="reciter-head" data-reciter-toggle aria-expanded="${!!S.reciterOpen}" aria-label="${t('Rezitator und Wiedergabe-Modus','القارئ ووضع التشغيل','Reciter and playback mode')}"><span class="reciter-head-name">🎧 ${esc(name)}</span><span class="reciter-mode-chip">${esc(playbackModeLabel())}</span>${S.buffering?'<span class="spinner" style="width:16px;height:16px;margin:0;flex:none"></span>':''}<span class="reciter-chevron" aria-hidden="true">${S.reciterOpen?'▴':'▾'}</span></button>`;
 if(!S.reciterOpen)return h+'</div>';
 h+=`<div class="body-small">${t('Gilt für alle Suren im Leser und Merken.','يسري على جميع السور في القراءة والحفظ.','Applies to all surahs in reader and memorize.')}</div>`;
 if(S.reciterLoading&&!S.reciters.length)h+=`<div class="body-small">${t('Rezitatoren werden geladen …','جارٍ تحميل القرّاء …','Loading reciters …')}</div>`;
 if(S.reciterError)h+=`<div class="error">${esc(S.reciterError)}</div>`;
 h+=`<label class="body-small">${t('Rezitator wählen','اختر القارئ','Choose reciter')}<select class="search-field reciter-select" data-reciter-select ${S.reciters.length?'':'disabled'}>${S.reciters.map(x=>`<option value="${x.id}" ${x.id===S.reciterId?'selected':''}>${esc(reciterName(x))}</option>`).join('')}</select></label>`;
 h+=playbackModeHtml();
 if(surah){
  const downloaded=isAyahSurahDownloaded(surah);
  h+=`<div class="reciter-actions">`;
  if(downloaded)h+=`<button class="outline-btn" id="btnDeleteAyahDownload">${t('Offline löschen','حذف النسخة دون اتصال','Delete offline copy')}</button>`;
  else h+=`<button class="outline-btn" id="btnDownload" ${downloading||!verseReciterId()?'disabled':''}>${downloading?t('Lädt … ','جارٍ التحميل … ','Downloading … ')+(S.downloadTotal?S.downloadDone+'/'+S.downloadTotal:Math.round(S.recitationProgress*100)+'%'):t('⬇ Offline laden','⬇ تنزيل دون اتصال','⬇ Download offline')}</button>`;
  h+='</div>';
  if(downloaded)h+=`<div class="body-small">✓ ${t('Offline verfügbar','متاح دون اتصال','Available offline')}${meta&&meta.size?' · '+fmtBytes(meta.size):''}</div>`;
  else if(file&&file.file_size)h+=`<div class="body-small">${t('Downloadgröße','حجم التنزيل','Download size')}: ${fmtBytes(file.file_size)}</div>`;
 }
 h+=`<div class="body-small">${t('Quelle: Quran Foundation (quran.com)','المصدر: Quran Foundation (quran.com)','Source: Quran Foundation (quran.com)')}${r?' · '+esc(reciterName(r)):''}. ${t('Downloads bleiben nur im privaten Speicher dieser App und werden nicht weitergegeben.','تبقى التنزيلات في التخزين الخاص بهذا التطبيق فقط ولا تُشارك.','Downloads stay only in this app’s private storage and are not shared.')}</div></div>`;
 return h;
}
function reciterSettingsHtml(){
 const items=Object.values(S.recitationDownloads||{}),total=items.reduce((a,x)=>a+(x.size||0),0),r=selectedReciter();
 return `<hr class="divider"><div class="title-medium">${t('Quellen & Credits','المصادر والاعتمادات','Sources & credits')}</div>
 <div class="body-small">${t('Koran-Audio: Quran Foundation (quran.com)','صوت القرآن: Quran Foundation (quran.com)','Quran audio: Quran Foundation (quran.com)')}${r?' · '+esc(reciterName(r)):''}</div>
 <div class="body-small">${t('Offline-Downloads','التنزيلات دون اتصال','Offline downloads')}: ${items.length}${total?' · '+fmtBytes(total):''}</div>
 ${items.length?`<div><button class="outline-btn" id="btnDeleteRecitations">${t('Alle Rezitator-Downloads löschen','حذف جميع تنزيلات القرّاء','Delete all reciter downloads')}</button></div>`:''}
 <div style="display:flex;gap:4px;flex-wrap:wrap"><a class="text-btn" href="https://quran.com" target="_blank" rel="noopener">Quran Foundation – quran.com</a></div>`;
}
async function recitationFile(reciterId,surah){
 const files=await loadReciterFiles(reciterId);return files.find(f=>f.chapter_id===surah)||null;
}
async function downloadRecitation(surah){
 const key=recitationKey(S.reciterId,surah);if(S.recitationDownloading)return;
 S.recitationDownloading=key;S.recitationProgress=0;S.reciterError='';render();
 try{
  if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist().catch(()=>false);
  if(typeof TIMESTAMP_RECITERS!=='undefined'&&TIMESTAMP_RECITERS[S.reciterId]){const ts=await loadVerseFiles(surah);if(!ts||!Object.keys(ts).length)throw new Error('no-timestamps')}
  const file=await recitationFile(S.reciterId,surah);if(!file)throw new Error('missing');
  const r=await fetch(file.audio_url);if(!r.ok)throw new Error('HTTP '+r.status);
  const total=Number(r.headers.get('content-length'))||file.file_size||0;
  let blob;
  if(r.body&&r.body.getReader){
   const reader=r.body.getReader(),chunks=[];let got=0,lastRender=0;
   while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);got+=value.length;S.recitationProgress=total?got/total:0;if(Date.now()-lastRender>500){lastRender=Date.now();render()}}
   blob=new Blob(chunks,{type:r.headers.get('content-type')||'audio/mpeg'});
  }else blob=await r.blob();
  if(!blob.size||(total&&blob.size<total)||(file.file_size&&blob.size<file.file_size))throw new Error('incomplete '+blob.size+'/'+(total||file.file_size||0));
  await audioStorePut(recitationCacheKey(S.reciterId,surah),blob);
  const hitBlob=await audioStoreGet(recitationCacheKey(S.reciterId,surah));
  if(!hitBlob||hitBlob.size!==blob.size){await audioStoreDelete(recitationCacheKey(S.reciterId,surah));throw new Error('idb-verify')}
  S.recitationDownloads[key]={reciterId:S.reciterId,surah,url:file.audio_url,size:blob.size,downloadedAt:Date.now()};saveAll();
 }catch(e){delete S.recitationDownloads[key];saveAll();try{await audioStoreDelete(recitationCacheKey(S.reciterId,surah))}catch(_){}S.reciterError=t('Download fehlgeschlagen oder unvollständig. Internet und Speicherplatz prüfen.','فشل التنزيل أو لم يكتمل. تحقق من الاتصال ومساحة التخزين.','Download failed or incomplete. Check connection and storage space.')}
 S.recitationDownloading='';S.recitationProgress=0;render();
}
async function deleteRecitationDownload(reciterId,surah,rerender=true){
 const key=recitationKey(reciterId,surah);
 try{await audioStoreDelete(recitationCacheKey(reciterId,surah))}catch(e){}
 delete S.recitationDownloads[key];saveAll();if(rerender)render();
}
async function deleteAllRecitationDownloads(){
 for(const meta of Object.values(S.recitationDownloads||{}))await deleteRecitationDownload(meta.reciterId,meta.surah,false);
 render();
}
function bindReciters(){
 document.querySelectorAll('[data-reciter-toggle]').forEach(b=>b.onclick=()=>{S.reciterOpen=!S.reciterOpen;saveAll();render()});
 document.querySelectorAll('[data-playback-mode]').forEach(b=>b.onclick=()=>setPlaybackMode(b.dataset.playbackMode));
 document.querySelectorAll('[data-reciter-select]').forEach(sel=>sel.onchange=async()=>{stopAudio();S.reciterId=+sel.value;saveAll();await loadReciterFiles(S.reciterId);if(S.detail)await verifyAyahDownload(S.detail);render()});
 document.querySelectorAll('[data-recitation-download]').forEach(b=>b.onclick=()=>downloadRecitation(+b.dataset.recitationDownload));
 document.querySelectorAll('[data-recitation-delete]').forEach(b=>b.onclick=()=>deleteRecitationDownload(S.reciterId,+b.dataset.recitationDelete));
 const del=$('btnDeleteRecitations');if(del)del.onclick=deleteAllRecitationDownloads;
}

/* ---------- Audio ---------- */
const player=new Audio();player.preload='auto';
let learnAudio=null,learnKey='';
/* Ayah-Audio in Leser und Merken folgt dem gewaehlten Rezitator (Quran Foundation).
   Kein festes Original-Audio unter der Rezitator-Karte. Zeitmarken-Rezitatoren (161, 168, 174) haben keine Ayah-Dateien,
   aber Zeitmarken in der ganzen Sure. Unvollstaendige Zeitmarken
   (z. B. 168 Sure 33) bleiben ehrlich ohne Play fuer fehlende Ayahs. */
const VERSE_RECITER_MAP={1:1,2:2,3:3,4:4,5:5,6:6,7:7,8:8,9:9,10:10,11:11,12:12,173:7};
const TIMESTAMP_RECITERS={161:true,168:true,174:true};
function isTimestampReciter(){return !!TIMESTAMP_RECITERS[S.reciterId]}
function verseReciterId(){return isTimestampReciter()?S.reciterId:(VERSE_RECITER_MAP[S.reciterId]||null)}
let verseFilesCache={};
async function loadVerseFiles(surah){
 const vid=verseReciterId();if(!vid)return null;
 const key=vid+':'+surah;
 if(verseFilesCache[key])return verseFilesCache[key];
 const cacheKey='verseFiles'+vid+'_'+surah,cached=store.get(cacheKey,null),week=7*24*3600*1000;
 if(cached&&cached.files&&Date.now()-cached.fetchedAt<week){const files=normalizeVerseFiles(cached.files);verseFilesCache[key]=files;return files}
 if(!navigator.onLine)return cached&&cached.files?normalizeVerseFiles(cached.files):null;
 try{
  const files={};
  if(TIMESTAMP_RECITERS[vid]){
   const d=await fetchJson(RECITER_API+'/chapter_recitations/'+vid+'/'+surah+'?segments=true');
   const af=d.audio_file||{};
   (af.timestamps||[]).forEach(ts=>{files[ts.verse_key]={url:normalizeAudioUrl(af.audio_url),from:ts.timestamp_from/1000,to:ts.timestamp_to/1000}});
   if(!Object.keys(files).length)return cached&&cached.files?normalizeVerseFiles(cached.files):null;
  }else{
   const d=await fetchJson(RECITER_API+'/recitations/'+vid+'/by_chapter/'+surah+'?per_page=300');
   (d.audio_files||[]).forEach(f=>{files[f.verse_key]=normalizeAudioUrl(f.url)});
  }
  verseFilesCache[key]=files;store.set(cacheKey,{fetchedAt:Date.now(),files});return files;
 }catch(e){return cached&&cached.files?normalizeVerseFiles(cached.files):null}
}
async function readerAyahUrl(surah,ayah){
 const files=await loadVerseFiles(surah);if(!files)return null;
 return files[surah+':'+ayah]||null;
}
const AYAH_CACHE='ad-darain-audio-v1';
let ayahObjectUrl='',playToken=0;
function ayahDownloadKey(surah){const vid=verseReciterId();return vid?vid+':'+surah:null}
function isAyahSurahDownloaded(surah){if(isTimestampReciter())return !!(S.recitationDownloads&&S.recitationDownloads[recitationKey(S.reciterId,surah)]);const k=ayahDownloadKey(surah);return !!(k&&S.downloadedAyahSurahs&&S.downloadedAyahSurahs[k])}
async function cachedResponseSize(hit){
 if(!hit)return 0;
 const len=Number(hit.headers&&hit.headers.get('content-length'))||0;
 if(len>0)return len;
 try{const b=await hit.clone().blob();return b?b.size:0}catch(e){return 0}
}
async function cachedAyahBlobUrl(url){
 const blob=await audioStoreGet(url);
 if(!blob||!blob.size)return null;
 return URL.createObjectURL(blob);
}
async function verifyAyahDownload(surah){
 /* Status gilt nur pro Rezitator und nur, wenn wirklich alle Ayah-Dateien
    dieses Rezitators im Cache liegen. Alter Status ohne Rezitator wird
    nicht vertraut, sondern hier gegen den echten Cache geprueft. */
 const vid=verseReciterId();if(!vid)return false;
 const s=SURAHS.find(x=>x.n===surah);if(!s)return false;
 if(isTimestampReciter()){
  /* Ayah-Offline = geladene ganze Sure (Zeitmarken). Nur zaehlen,
     wenn die Datei wirklich im Cache liegt. */
  const key=recitationKey(S.reciterId,surah),had=!!(S.recitationDownloads&&S.recitationDownloads[key]);
  let complete=false;
  try{complete=!!(await audioStoreSize(recitationCacheKey(S.reciterId,surah)))}catch(e){}
  if(had&&!complete){delete S.recitationDownloads[key];saveAll();return true}
  return false;
 }
 const files=await loadVerseFiles(surah);if(!files)return false;
 let complete=s.ayahs.length>0;
 try{
  for(const a of s.ayahs){
   const url=files[surah+':'+a.n];
   if(!url){complete=false;break}
   if(!(await audioStoreSize(url))){complete=false;break}
  }
 }catch(e){complete=false}
 const key=vid+':'+surah,had=!!(S.downloadedAyahSurahs&&S.downloadedAyahSurahs[key]);
 if(complete&&!had){S.downloadedAyahSurahs[key]={verseReciterId:vid,reciterId:S.reciterId,surah,count:s.ayahs.length,downloadedAt:Date.now()};saveAll();return true}
 if(!complete&&had){delete S.downloadedAyahSurahs[key];saveAll();return true}
 return false;
}
let segmentEnd=0,segmentStart=0,activeSourceKey='',activeSegment=null,activeSegmentFiles=null;
function stopAudio(){playToken++;segmentEnd=0;segmentStart=0;activeSourceKey='';activeSegment=null;activeSegmentFiles=null;player.ontimeupdate=null;player.pause();if(ayahObjectUrl){try{URL.revokeObjectURL(ayahObjectUrl)}catch(e){}ayahObjectUrl=''}S.playing=null;S.isPlaying=false;S.buffering=false;if(typeof recitationPlayer!=='undefined'){recitationPlayer.pause();S.recitationPlaying='';S.recitationPaused=false}}
async function playAyah(id){
 if(S.playing===id){if(player.paused){player.play().catch(()=>{});S.isPlaying=true}else{player.pause();S.isPlaying=false}render();return}
 const a=findAyah(id);if(!a)return;
 const token=++playToken;
 const files=await loadVerseFiles(a.surah);
 if(token!==playToken)return;
 const src=files?files[a.surah+':'+a.ayah]:null;
 const seg=(src&&typeof src==='object')?src:null;
 const srcUrl=seg?seg.url:src;
 if(!srcUrl){S.playbackError=isTimestampReciter()?t('Für diese Ayah gibt es beim gewählten Rezitator keine Zeitmarke. Bitte anderen Rezitator wählen.','لا توجد علامة زمنية لهذه الآية لدى القارئ المختار. اختر قارئًا آخر.','No timestamp for this ayah with the chosen reciter. Please choose another reciter.'):verseReciterId()?t('Ayah-Audio konnte nicht geladen werden. Internet prüfen.','تعذر تحميل تلاوة الآية. تحقق من الاتصال.','Ayah audio could not be loaded. Check your connection.'):t('Für den gewählten Rezitator gibt es kein Ayah-Audio. Bitte anderen Rezitator wählen.','لا توجد تلاوة آيات للقارئ المختار. اختر قارئًا آخر.','No ayah audio for the chosen reciter. Please choose another reciter.');render();return}
 /* Eine Quelle pro Sure/Rezitator behalten: Zeitmarken-Wiedergabe laedt
    die ganze Sure einmal (online oder Offline-Blob) und wechselt an
    Ayah-Grenzen im Durchhoeren nur Markierung/UI, ohne Pause, Seek,
    neue Blob-Adresse oder src-Wechsel. Kein Fade (iOS-Lautstaerke). */
 const sourceKey=seg?('seg:'+S.reciterId+':'+a.surah+':'+srcUrl):('ayah:'+srcUrl);
 const reuse=activeSourceKey===sourceKey&&player.src;
 let blobUrl=null;
 if(!reuse){
  if(seg){try{const b=await audioStoreGet(recitationCacheKey(S.reciterId,a.surah));if(b&&b.size)blobUrl=URL.createObjectURL(b)}catch(e){}}
  else blobUrl=await cachedAyahBlobUrl(srcUrl);
  if(token!==playToken){if(blobUrl)try{URL.revokeObjectURL(blobUrl)}catch(e){}return}
  if(!blobUrl&&!navigator.onLine){S.playbackError=t('Offline nicht verfügbar – diese Ayah ist für den gewählten Rezitator nicht heruntergeladen.','غير متاحة دون اتصال – هذه الآية غير منزّلة للقارئ المختار.','Not available offline – this ayah is not downloaded for the chosen reciter.');render();return}
  player.pause();
  if(ayahObjectUrl){try{URL.revokeObjectURL(ayahObjectUrl)}catch(e){}ayahObjectUrl=''}
  ayahObjectUrl=blobUrl||'';
  player.src=blobUrl||srcUrl;
  activeSourceKey=sourceKey;
 }
 activeSegment=seg?{surah:a.surah,ayah:a.ayah,from:seg.from,to:seg.to}:null;
 activeSegmentFiles=seg?files:null;
 S.playing=id;S.isPlaying=true;S.buffering=true;S.playbackError=null;
 player.loop=false;
 segmentStart=seg?seg.from:0;segmentEnd=seg?seg.to:0;
 player.oncanplay=()=>{S.buffering=false;if(S.detail)render()};
 player.onerror=()=>{S.buffering=false;S.isPlaying=false;S.playbackError=t('Audio konnte nicht geladen werden','تعذر تحميل الصوت','Audio could not be loaded');render()};
 const startPlayback=()=>{if(token!==playToken)return;player.play().then(()=>{S.buffering=false;render()}).catch(()=>{S.buffering=false;S.isPlaying=false;render()})};
 if(seg){
  player.ontimeupdate=()=>{
   if(!activeSegment||!segmentEnd||player.currentTime<segmentEnd-0.02)return;
   const mode=playbackMode(),cur=activeSegment;
   if(mode==='memorize'){player.currentTime=segmentStart;return}
   if(mode==='single'){segmentEnd=0;player.ontimeupdate=null;player.pause();S.isPlaying=false;render();return}
   /* Durchhoeren: Quelle laeuft unveraendert weiter. Nur naechste
      Zeitmarke/UI uebernehmen, auch wenn ontimeupdate mehrere
      Grenzen uebersprungen hat. */
   const sur=SURAHS.find(x=>x.n===cur.surah);
   let nextAyah=cur.ayah+1,nextSeg=null;
   while(sur&&nextAyah<=sur.count){
    const cand=activeSegmentFiles?activeSegmentFiles[cur.surah+':'+nextAyah]:null;
    if(cand&&typeof cand==='object'&&player.currentTime<cand.to-0.02){nextSeg=cand;break}
    nextAyah++;
   }
   if(!sur||nextAyah>sur.count||!nextSeg){segmentEnd=0;player.ontimeupdate=null;player.pause();S.isPlaying=false;S.playing=null;activeSegment=null;render();return}
   activeSegment={surah:cur.surah,ayah:nextAyah,from:nextSeg.from,to:nextSeg.to};
   segmentStart=nextSeg.from;segmentEnd=nextSeg.to;
   S.playing=ayahId(cur.surah,nextAyah);S.isPlaying=true;
   render();scrollAyahIfNeeded(S.playing);
  };
  player.onended=()=>{S.isPlaying=false;S.playing=null;activeSegment=null;segmentEnd=0;render()};
  /* Manueller Start: erst seeken, dann hoerbar starten (kein Fade). */
  player.pause();
  const seekAndPlay=()=>{if(token!==playToken)return;try{player.currentTime=segmentStart}catch(e){}const done=()=>{player.removeEventListener('seeked',done);startPlayback()};player.addEventListener('seeked',done);setTimeout(()=>{player.removeEventListener('seeked',done);if(token===playToken&&player.paused)startPlayback()},700)};
  if(player.readyState>=1)seekAndPlay();else player.onloadedmetadata=seekAndPlay;
 }else{
  player.ontimeupdate=null;
  player.onended=()=>{
   const mode=playbackMode();
   if(mode==='memorize'){player.currentTime=0;player.play().catch(()=>{});return}
   if(mode==='single'){S.isPlaying=false;render();return}
   const sur=SURAHS.find(x=>x.n===a.surah);
   if(S.detail&&sur&&a.ayah<sur.count){const nid=ayahId(a.surah,a.ayah+1);playAyah(nid);scrollAyahIfNeeded(nid)}
   else{S.isPlaying=false;S.playing=null;render()}
  };
  startPlayback();
 }
 render();scrollAyahIfNeeded(id);
}
async function downloadSurah(){
 const s=SURAHS.find(x=>x.n===S.detail);if(!s||S.downloading)return;
 const vid=verseReciterId();
 if(!vid){S.playbackError=t('Für den gewählten Rezitator gibt es kein Ayah-Audio. Bitte anderen Rezitator wählen.','لا توجد تلاوة آيات للقارئ المختار. اختر قارئًا آخر.','No ayah audio for the chosen reciter. Please choose another reciter.');render();return}
 if(isTimestampReciter()){await downloadRecitation(s.n);return}
 S.downloading=true;S.downloadDone=0;S.downloadTotal=s.ayahs.length;S.playbackError=null;render();
 const key=vid+':'+s.n;
 try{
  if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist().catch(()=>false);
  const files=await loadVerseFiles(s.n);
  if(!files)throw new Error('no-verse-audio');
  const urls=s.ayahs.map(a=>files[s.n+':'+a.n]);
  if(urls.some(u=>!u))throw new Error('missing-ayah-file');
  for(const url of urls){
   if(!(await audioStoreSize(url))){
    const r=await fetch(url);
    if(!r.ok)throw new Error('HTTP '+r.status);
    const blob=await r.blob();
    const total=Number(r.headers.get('content-length'))||0;
    if(!blob.size||(total&&blob.size<total))throw new Error('incomplete');
    await audioStorePut(url,blob);
    if((await audioStoreSize(url))!==blob.size)throw new Error('idb-verify');
   }
   S.downloadDone++;render();
  }
  /* Erst nach vollstaendiger Pruefung aller Ayahs als offline markieren. */
  let cached=0;
  for(const url of urls){if(await audioStoreSize(url))cached++}
  if(cached!==urls.length)throw new Error('incomplete '+cached+'/'+urls.length);
  S.downloadedAyahSurahs[key]={verseReciterId:vid,reciterId:S.reciterId,surah:s.n,count:urls.length,downloadedAt:Date.now()};
  if(!S.downloadedSurahs.includes(s.n))S.downloadedSurahs.push(s.n);
  saveAll();
 }catch(e){
  delete S.downloadedAyahSurahs[key];saveAll();
  S.playbackError=t('Download unvollständig ('+S.downloadDone+'/'+S.downloadTotal+'), offline nicht verfügbar. Internet und Speicherplatz prüfen, dann erneut laden.','التنزيل غير مكتمل ('+S.downloadDone+'/'+S.downloadTotal+')، وغير متاح دون اتصال. تحقق من الاتصال ومساحة التخزين ثم حاول مجددًا.','Download incomplete ('+S.downloadDone+'/'+S.downloadTotal+'), not available offline. Check connection and storage, then download again.');
 }
 S.downloading=false;render();
}
async function deleteAyahDownload(){
 const s=SURAHS.find(x=>x.n===S.detail);if(!s)return;
 if(S.recitationDownloads&&S.recitationDownloads[recitationKey(S.reciterId,s.n)]&&!isTimestampReciter())await deleteRecitationDownload(S.reciterId,s.n,false);
 const vid=verseReciterId();if(!vid)return;
 if(isTimestampReciter()){await deleteRecitationDownload(S.reciterId,s.n,false);S.playbackError=null;render();return}
 try{
  const files=await loadVerseFiles(s.n);
  if(files)for(const a of s.ayahs){const url=files[s.n+':'+a.n];if(url)await audioStoreDelete(url)}
  delete S.downloadedAyahSurahs[vid+':'+s.n];saveAll();S.playbackError=null;
 }catch(e){S.playbackError=t('Offline-Löschen fehlgeschlagen.','فشل حذف النسخة دون اتصال.','Deleting the offline copy failed.')}
 render();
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
function pushSettings(){const p=S.prayer;return{lat:Math.round(p.lat*1000)/1000,lon:Math.round(p.lon*1000)/1000,method:p.method,hanafi:!!p.hanafi,offsets:p.offsets,perPrayer:p.adhanPerPrayer,preAlarmMinutes:p.preAlarmMinutes||0,lang:S.lang,sound:p.adhanSound,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin'}}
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
const ADHAN_VOICES=[
 ['ADHAN','Aaqib Azeez','عاقب عزيز','audio/adhan.mp3'],
 ['ADAM','Adam','آدم','audio/adhan_adam.mp3'],
 ['MAKKAH','Mekka (Masjid al-Haram)','مكة (المسجد الحرام)','audio/adhan_makkah.mp3'],
 ['MADINAH','Medina (Prophetenmoschee)','المدينة (المسجد النبوي)','audio/adhan_madinah.mp3'],
 ['BEEP','Piepton','نغمة قصيرة','audio/prayer_beep.wav']];
function adhanFile(sound){const v=ADHAN_VOICES.find(x=>x[0]===(sound||S.prayer.adhanSound));return v?v[3]:'audio/adhan.mp3'}
let adhanPreview=null,adhanPreviewSound=null;
function previewAdhan(sound){
 if(adhanPreview&&adhanPreviewSound===sound){adhanPreview.pause();adhanPreview=null;adhanPreviewSound=null;render();return}
 if(adhanPreview)adhanPreview.pause();
 adhanPreview=new Audio(adhanFile(sound));adhanPreviewSound=sound;
 adhanPreview.onended=()=>{adhanPreview=null;adhanPreviewSound=null;render()};
 adhanPreview.play().catch(()=>{adhanPreview=null;adhanPreviewSound=null;render()});
 render();
}
function playAdhanNow(){
 const a=new Audio(adhanFile());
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
 const pre=S.prayer.preAlarmMinutes||0;
 if((!S.prayer.adhanEnabled&&!(pre>0))||!S.prayer.hasLocation)return;
 adhanTimer=setInterval(()=>{
  const now=new Date();
  for(let dayOff=0;dayOff<=1;dayOff++){
   const day=new Date(now);day.setDate(day.getDate()+dayOff);
   const times=prayerTimes(day);
   for(const[k,de,arb]of PRAYERS){if(k==='SHURUQ'||S.prayer.adhanPerPrayer[k]===false)continue;
    const label=ar()?arb:de;
    if(dayOff===0&&S.prayer.adhanEnabled){
     const d=times[k];
     if(d.getHours()===now.getHours()&&d.getMinutes()===now.getMinutes()&&now.getSeconds()<5){
      const a=new Audio(adhanFile());a.play().catch(()=>beep())
      if('Notification' in window&&Notification.permission==='granted')new Notification(t('Ad-Darain','الدارين'),{body:t('Gebetszeit (berechnet): ','وقت الصلاة (محسوب): ','Prayer time (calculated): ')+label+' '+fmtTime(d)});
     }
    }
    if(pre>0){
     const preTime=new Date(times[k].getTime()-pre*60000);
     if(preTime.getFullYear()===now.getFullYear()&&preTime.getMonth()===now.getMonth()&&preTime.getDate()===now.getDate()&&preTime.getHours()===now.getHours()&&preTime.getMinutes()===now.getMinutes()&&now.getSeconds()<10){
      const key=preTime.toDateString()+'|'+k+'|'+pre;
      if(store.get('lastPreAlarm','')!==key){
       store.set('lastPreAlarm',key);beep();
       if('Notification' in window&&Notification.permission==='granted')new Notification(t('Ad-Darain – Voralarm','الدارين – تنبيه قبل الصلاة','Ad-Darain – pre-alarm'),{body:t(`${label} in ${pre} Minuten (${fmtTime(times[k])}, berechnete Zeit)`,`${label} بعد ${pre} دقيقة (${fmtTime(times[k])}، وقت محسوب)`,`${label} in ${pre} minutes (${fmtTime(times[k])}, calculated time)`)});
      }
     }
    }
   }
  }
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
 document.querySelectorAll('[data-tafsir-retry]').forEach(b=>b.onclick=e=>{e.stopPropagation();loadTafsirChapter(+b.dataset.tafsirRetry,true)});
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=e=>{e.stopPropagation();playAyah(+b.dataset.play)});
 document.querySelectorAll('[data-bookmark]').forEach(b=>b.onclick=()=>{const id=+b.dataset.bookmark;
  if(S.bookmarks.includes(id)){S.bookmarks=S.bookmarks.filter(x=>x!==id);if(S.explicitMark===id)S.explicitMark=S.bookmarks[S.bookmarks.length-1]||null}
  else{S.bookmarks=[...S.bookmarks,id];S.explicitMark=id}
  saveAll();render()});
 document.querySelectorAll('[data-memorize]').forEach(b=>b.onclick=()=>{const id=+b.dataset.memorize;
  if(S.memorizations[id])delete S.memorizations[id];else S.memorizations[id]={status:'NEW',repetitions:0};saveAll();render()});
 const rb=$('readerBack');if(rb)rb.onclick=()=>{closeSurah();render()};
  const dl=$('btnDownload');if(dl)dl.onclick=downloadSurah;
 const dd=$('btnDeleteAyahDownload');if(dd)dd.onclick=deleteAyahDownload;
 bindReciters();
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
 const fs=$('fontSize');if(fs)fs.oninput=()=>{S.fontSize=+fs.value;saveAll();const l=$('fontSizeLabel');if(l)l.textContent=t(`Arabische Schriftgröße: ${Math.round(S.fontSize)} sp`,`حجم الخط العربي: ${Math.round(S.fontSize)} sp`,`Arabic font size: ${Math.round(S.fontSize)} sp`)};
 const ts=$('transSize');if(ts)ts.oninput=()=>{S.transliterationSize=+ts.value;saveAll();const l=$('transSizeLabel');if(l)l.textContent=t(`Lateinische Schriftgröße: ${Math.round(S.transliterationSize)} sp`,`حجم الخط اللاتيني: ${Math.round(S.transliterationSize)} sp`,`Latin font size: ${Math.round(S.transliterationSize)} sp`)};
 const trs=$('translationSize');if(trs)trs.oninput=()=>{S.translationSize=+trs.value;saveAll();document.querySelectorAll('.tafsir-text').forEach(el=>{el.style.fontSize=S.translationSize+'px';el.style.lineHeight=(S.translationSize*1.8)+'px'});const l=$('translationSizeLabel');if(l)l.textContent=t(`Schriftgröße Übersetzung: ${Math.round(S.translationSize)} sp`,`حجم خط التفسير: ${Math.round(S.translationSize)} sp`,`Translation font size: ${Math.round(S.translationSize)} sp`)};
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
 document.querySelectorAll('[data-preview]').forEach(b=>b.onclick=()=>previewAdhan(b.dataset.preview));
 PRAYERS.forEach(([k])=>{const el=$('sw_adhan_'+k);if(el)el.onchange=()=>{S.prayer.adhanPerPrayer[k]=el.checked;saveAll();scheduleAdhan()}});
 document.querySelectorAll('[data-prealarm]').forEach(b=>b.onclick=()=>{S.prayer.preAlarmMinutes=+b.dataset.prealarm;saveAll();
  if(S.prayer.preAlarmMinutes>0&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission();
  scheduleAdhan();render()});
 document.querySelectorAll('[data-hijri-nav]').forEach(b=>b.onclick=()=>{const v=+b.dataset.hijriNav;hijriCalOffset=v===0?0:hijriCalOffset+v;render()});
 const bpOn=$('btnPushOn');if(bpOn)bpOn.onclick=enablePush;
 const bu=$('btnCheckUpdate');if(bu)bu.onclick=async()=>{bu.disabled=true;await checkForPwaUpdate();if(!document.getElementById('updateBanner')){try{sessionStorage.setItem('ad_update_reload','1')}catch(e){}location.replace(location.pathname+'?updated='+Date.now())}};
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
 for(const s of SURAHS)for(const a of s.ayahs)ayahIndex.set(ayahId(s.n,a.n),{surah:s.n,ayah:a.n,en:s.en,ar:a.ar,de:a.de,enText:a.en,tr:a.tr});
 $('splash').hidden=true;$('topbar').hidden=false;$('content').hidden=false;$('bottomnav').hidden=false;
 render();scheduleAdhan();loadReciters().then(()=>{if(S.tab===0||S.tab===5||S.detail)render()});
 refreshPushState().then(()=>{if(pushState==='on'){lastPushHash='';syncPushSettings()}if(S.tab===3)render()});
 const adhanParam=new URLSearchParams(location.search).get('adhan');
 if(adhanParam){S.tab=3;render();playAdhanNow();
  history.replaceState(null,'',location.pathname)}
 setInterval(()=>{const el=$('nextPrayer');if(el&&S.prayer.hasLocation){const nx=nextPrayer();el.textContent=t(`Nächstes Gebet: ${nx.label} in ${fmtDur(nx.time-new Date())}`,`الصلاة القادمة: ${nx.label} بعد ${fmtDur(nx.time-new Date())}`,`Next prayer: ${nx.label} in ${fmtDur(nx.time-new Date())}`)}},1000);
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
