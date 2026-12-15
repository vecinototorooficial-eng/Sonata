/* Sonata MVP — aplicación PWA local, sin backend ni cobros. */
(() => {
  'use strict';
  const STORE_KEY = 'sonata_mvp_v1';
  const SYNC_META_KEY = 'sonata_sync_meta';
  const DEVICE_KEY = 'sonata_device_id';
  const CLAIM_KEY = 'sonata_claim_device';
  const cloud = {timer:0,seq:0,readyUid:'',pulling:null,pushing:null,again:false,applying:false,replaceNext:false,deviceOwned:false,memDevice:'',deleting:false};
  const NOTE_BY_LANG={es:'solfege', pt:'solfege', fr:'solfege', it:'solfege', en:'letter', de:'letter'};
  const Music = window.SonataMusic;
  const NOTES = Music.NOTES;
  const LETTER = Music.LETTER;
  const LESSONS = Music.LESSONS;
  const SONGS = Music.SONGS;
  function noteName(id){
    if(!id) return '';
    const letter=state&&state.noteNames==='letter';
    const base=letter?(LETTER[id]||''):String(id).replace(/[35]$/,'');
    if(String(id).endsWith('5')) return base+' agudo';
    if(String(id).endsWith('3')) return base+' grave';
    return base;
  }
  const prettyName = note => noteName(note);
  function pieceIsGrand(){return !!(activity&&activity.notes.some(step=>step.left.length&&step.right.length));}
  function staffDrawing(step){
    const event = step && step.right ? step : Music.normalizeEvent(step||'Do');
    return Music.drawCurrent(event, {grand:pieceIsGrand()});
  }
  const CHESTS = [
    {id:'common',name:'Común',emoji:'🧰',requires:1,xp:[20,35],coins:[10,20],desc:'Un comienzo lleno de música.'},
    {id:'rare',name:'Raro',emoji:'🩵',requires:2,xp:[35,65],coins:[25,40],desc:'Por tus primeras grandes mejoras.'},
    {id:'epic',name:'Épico',emoji:'💜',requires:4,xp:[70,110],coins:[45,75],desc:'Para pianistas perseverantes.'},
    {id:'legendary',name:'Legendario',emoji:'👑',requires:6,xp:[120,170],coins:[85,130],desc:'Una recompensa extraordinaria.'},
    {id:'mythic',name:'Mítico',emoji:'💎',requires:8,xp:[200,300],coins:[160,230],desc:'El tesoro más especial de Sonata.'}
  ];
  const SKINS = [
    {id:'classic',name:'Clásico',emoji:'🎹',price:0,desc:'El aspecto original de Sonata.',color:'#1686d9'},
    {id:'mint',name:'Menta',emoji:'🍃',price:250,days:3,desc:'Teclas suaves en verde agua.',color:'#3bbca5'},
    {id:'sunset',name:'Atardecer',emoji:'🌇',price:450,days:5,desc:'Un piano cálido coral y melocotón.',color:'#eb8c76'},
    {id:'night',name:'Noche',emoji:'🌙',price:900,days:12,desc:'Teclado oscuro con detalles azules.',color:'#394b79'},
    {id:'galaxy',name:'Galaxia',emoji:'🌌',price:1300,days:18,desc:'Violetas y estrellas para tu piano.',color:'#926ad3'},
    {id:'gold',name:'Dorado',emoji:'👑',price:1700,days:24,desc:'El teclado más brillante de Sonata.',color:'#c59a35'},
    {id:'ocean',name:'Océano',emoji:'🐬',price:1000,days:14,desc:'Azules profundos y espuma del mar.',color:'#227aab'},
    {id:'rainbow',name:'Arcoíris',emoji:'🌈',price:1500,days:21,desc:'Un teclado lleno de color.',color:'#b372d9'}
  ];
  const NOTE_LOOKS = [
    {id:'round',name:'Redonda',emoji:'🎵',price:0,desc:'La cabeza de nota redonda de siempre.'},
    {id:'ink',name:'Tinta',emoji:'🖋️',price:200,desc:'Cabezas de nota más pequeñas y oscuras.'},
    {id:'goldnote',name:'Nota dorada',emoji:'🌟',price:450,desc:'Las notas del pentagrama se ven en dorado.'}
  ];
  const CELEBRATIONS = [
    {id:'confetti',name:'Confeti',emoji:'🎉',price:0,desc:'El festejo original al terminar.'},
    {id:'stars',name:'Estrellas',emoji:'✨',price:300,desc:'Una lluvia de estrellas al terminar.'},
    {id:'fireworks',name:'Fuegos',emoji:'🎆',price:500,desc:'Fuegos artificiales al terminar.'},
    {id:'melody',name:'Melodía',emoji:'🎶',price:700,desc:'Notas musicales al terminar.'}
  ];
  // Las misiones cuentan ejercicios COMPLETADOS, nunca visitas o aperturas de la app.
  const MISSIONS = [
    {id:'d1',period:'daily',icon:'🎹',name:'Un ratito de piano',detail:'Completa una lección o una canción hoy.',metric:'activities',goal:1,reward:15},
    {id:'d2',period:'daily',icon:'🎵',name:'Doble práctica',detail:'Completa dos ejercicios hoy.',metric:'activities',goal:2,reward:25},
    {id:'d3',period:'daily',icon:'🎂',name:'Momento musical',detail:'Termina una canción hoy.',metric:'songs',goal:1,reward:20},
    {id:'w1',period:'weekly',icon:'🔥',name:'Tres días de música',detail:'Practica en tres días diferentes esta semana.',metric:'days',goal:3,reward:75},
    {id:'w2',period:'weekly',icon:'🏅',name:'Superpianista',detail:'Completa cinco ejercicios esta semana.',metric:'activities',goal:5,reward:90},
    {id:'w3',period:'weekly',icon:'🎶',name:'Amante de las canciones',detail:'Termina tres canciones esta semana.',metric:'songs',goal:3,reward:65},
    {id:'w4',period:'weekly',icon:'📚',name:'Dos lecciones',detail:'Termina dos lecciones esta semana.',metric:'lessons',goal:2,reward:80},
    {id:'w5',period:'weekly',icon:'⏱️',name:'Veinte minutos',detail:'Practica veinte minutos esta semana.',metric:'minutes',goal:20,reward:100}
  ];
  const ACHIEVEMENTS = [
    {id:'first',icon:'🎹',name:'Primera nota',detail:'Completa tu primera lección.',earned:()=>completedCount()>=1},
    {id:'three',icon:'🎼',name:'Buen comienzo',detail:'Completa 3 lecciones.',earned:()=>completedCount()>=3},
    {id:'five',icon:'🏆',name:'Melodista',detail:'Completa 5 lecciones.',earned:()=>completedCount()>=5},
    {id:'perfect',icon:'🌟',name:'Tres estrellas',detail:'Consigue tres estrellas en una lección.',earned:()=>Object.values(state.completed).some(x=>x.stars===3)},
    {id:'song',icon:'🎂',name:'Mi primera canción',detail:'Termina una canción.',earned:()=>Object.keys(state.songScores).length>=1},
    {id:'collector',icon:'🎁',name:'Buscatesoros',detail:'Abre tu primer cofre.',earned:()=>Object.keys(state.chests).length>=1},
    {id:'fashion',icon:'🛍️',name:'Coleccionista',detail:'Compra una skin en la tienda.',earned:()=>state.ownedSkins.some(id=>id!=='classic')},
    {id:'master',icon:'💎',name:'Gran pianista',detail:'Completa las 8 lecciones.',earned:()=>completedCount()>=8},
    {id:'reader',icon:'📖',name:'Lector',detail:'Completa 12 lecciones.',earned:()=>completedCount()>=12},
    {id:'streak7',icon:'🔥',name:'Semana seguida',detail:'Consigue una racha de 7 días.',earned:()=>state.streak>=7},
    {id:'songs3',icon:'🎶',name:'Tres canciones',detail:'Termina tres canciones.',earned:()=>Object.keys(state.songScores).length>=3},
    {id:'perfectsong',icon:'⭐',name:'Canción perfecta',detail:'Consigue tres estrellas en una canción.',earned:()=>Object.values(state.songScores).some(stars=>stars>=3)},
    {id:'library',icon:'📄',name:'Tu partitura',detail:'Importa una canción.',earned:()=>state.userSongs.length>=1},
    {id:'minute',icon:'⏱️',name:'Primer minuto',detail:'Termina el primer minuto o una lección.',earned:()=>!!state.welcomeDone||completedCount()>=1},
    {id:'gymstar',icon:'🤚',name:'Primera técnica',detail:'Consigue estrellas en un ejercicio del gimnasio.',earned:()=>Object.keys(state.gym||{}).length>=1},
    {id:'bothhands',icon:'🙌',name:'Dos manos',detail:'Completa la lección de las dos manos.',earned:()=>!!(state.completed&&state.completed.l14)},
    {id:'staffread',icon:'🎼',name:'Lector de pentagrama',detail:'Completa la lección de lectura en el pentagrama.',earned:()=>!!(state.completed&&state.completed.l9)},
    {id:'advanced',icon:'🎩',name:'Arreglo avanzado',detail:'Termina una canción de nivel avanzado.',earned:()=>SONGS.some(song=>song.grade==='avanzado'&&(state.songScores[song.id]||0)>=1)},
    {id:'hour',icon:'⏳',name:'Una hora',detail:'Acumula 60 minutos de práctica.',earned:()=>Music.practiceMinutes(state.practiceLog,'2000-01-01','9999-12-31')>=60}
  ];
  const defaultState = () => ({xp:0,coins:0,completed:{},chests:{},songScores:{},ownedSkins:['classic'],equippedSkin:'classic',equippedBadge:'',ownedNoteSkins:['round'],equippedNote:'round',ownedCelebrations:['confetti'],equippedCelebration:'confetti',email:'',invites:[],lastDay:'',streak:0,practiceDays:[],dailyCoinDate:'',missionStats:{daily:{},weekly:{}},claimedMissions:{},micChoice:'unknown',centsTolerance:45,micDebug:false,...Music.sanitizeProgress({})});
  function normalizeOwnedSkins(list){
    const ids=[];
    const add=id=>{if(SKINS.some(skin=>skin.id===id)&&!ids.includes(id))ids.push(id);};
    add('classic');
    if(Array.isArray(list))list.forEach(add);
    return ids;
  }
  function defaultNoteNames(){
    let lang='en';
    try{lang=localStorage.getItem('sonata_ui_language')||'en';}catch(e){}
    return NOTE_BY_LANG[lang]||'solfege';
  }
  function blankProfiles(progress){
    const snap=learnerSnapshot(progress);
    if(!snap.noteNamesChosen) snap.noteNames=defaultNoteNames();
    return {...progress, noteNames:snap.noteNames, noteNamesChosen:!!snap.noteNamesChosen, activeProfile:'p1', roster:[{id:'p1', name:'Perfil 1', avatar:'🎹'}], library:{p1:snap}};
  }
  function learnerSnapshot(source){
    const out={};
    Object.entries(source||{}).forEach(([key,value])=>{
      if(key!=='activeProfile'&&key!=='roster'&&key!=='library') out[key]=value;
    });
    return out;
  }
  function hydrateLearner(saved){
    const source=saved&&typeof saved==='object'?saved:{};
    const notes=Music.cosmeticSet(source.ownedNoteSkins, source.equippedNote, NOTE_LOOKS.map(item=>item.id), 'round');
    const parties=Music.cosmeticSet(source.ownedCelebrations, source.equippedCelebration, CELEBRATIONS.map(item=>item.id), 'confetti');
    return {...defaultState(),...source,completed:source.completed||{},chests:source.chests||{},songScores:source.songScores||{},invites:Array.isArray(source.invites)?source.invites:[],practiceDays:Array.isArray(source.practiceDays)?source.practiceDays:[],missionStats:source.missionStats&&typeof source.missionStats==='object'?{daily:source.missionStats.daily||{},weekly:source.missionStats.weekly||{}}:{daily:{},weekly:{}},claimedMissions:source.claimedMissions&&typeof source.claimedMissions==='object'?source.claimedMissions:{},ownedSkins:normalizeOwnedSkins(source.ownedSkins),equippedSkin:SKINS.some(s=>s.id===source.equippedSkin)?source.equippedSkin:'classic',ownedNoteSkins:notes.owned,equippedNote:notes.equipped,ownedCelebrations:parties.owned,equippedCelebration:parties.equipped,micChoice:['granted','denied','skipped','unknown'].includes(source.micChoice)?source.micChoice:'unknown',centsTolerance:Math.min(80,Math.max(20,Number(source.centsTolerance)||45)),micDebug:source.micDebug===true,...Music.sanitizeProgress(source)};
  }
  function loadState(){
    try {
      const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
      if(!saved||typeof saved!=='object') return blankProfiles(defaultState());
      const profiles=Music.attachProfiles(saved);
      const active=profiles.library[profiles.activeProfile]||{};
      const merged={...hydrateLearner(active), activeProfile:profiles.activeProfile, roster:profiles.roster, library:profiles.library};
      if(saved.noteNames==null && active.noteNames==null){
        let lang='en';
        try{lang=localStorage.getItem('sonata_ui_language')||'en';}catch(e){}
        merged.noteNames=NOTE_BY_LANG[lang]||'solfege';
      }
      return merged;
    } catch {return blankProfiles(defaultState())}
  }
  function settleWelcome(learner){
    if(learner && !learner.welcomeDone && ((learner.xp||0)>0 || Object.keys(learner.completed||{}).length>0)) learner.welcomeDone=true;
    return learner;
  }
  let state=loadState();
  settleWelcome(state);
  // If the user hasn't manually chosen note names, keep them in sync with the UI language.
  try{
    if(state.noteNamesChosen!==true){
      const uiLang=localStorage.getItem('sonata_ui_language')||'en';
      const next=NOTE_BY_LANG[uiLang]||'solfege';
      if(state.noteNames!==next){
        state.noteNames=next;
        if(state.library&&state.activeProfile) state.library[state.activeProfile]=learnerSnapshot(state);
      }
    }
  }catch{}
  function storedSkinsNeedCleanup(){
    try{
      const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
      return !!saved && JSON.stringify(saved.ownedSkins)!==JSON.stringify(state.ownedSkins);
    }catch{return false}
  }
  const PRACTICE_ROUTES={play:1,rhythm:1,hands:1,improv:1,composer:1};
  let route='home',activity=null,rhythmRun=null,composerRun=null,improvRun=null,handsRun=null,portraitHold=false,coachIntent='',improvSummary='',composerOpen='',audioContext=null,micStream=null,micContext=null,micSource=null,micNode=null,micRaf=null,micTracker=null,ignoreMicUntil=0,micOpening=null,micPending=null,micOpeningEpoch=0,micEpoch=0;
  const Mic=window.SonataMic;
  const micSession=Mic.createSession();
  function applyMicChoice(){
    const action=Mic.syncChoice(micSession, state.micChoice);
    if(action==='stop' && (micStream||micOpening)) stopMicrophoneOnly();
  }
  applyMicChoice();
  let libraryQuery='', libraryGrade='', libraryGenre='', libraryHand='', libraryFav=false;
  let metroTimer=null, metroTick=null, restTimer=null, performTimer=null, fallRaf=0, practiceStamp=0, practicePortraitHeld=false, chestClock=null;
  let offerStep='', offerPlan='year', payBusy=false, payComplete=false, stripeHandle=null, stripeElements=null, stripePayment=null, payMode='setup';
  let midiInput=null,midiAccess=null,sustainDown=false,latencyExpect=[],latencyHits=[],latencyTimer=null,latencyClickTimers=[],toastTimeout,feedbackTimer=null,demoTimer=null;
  const main=document.getElementById('mainContent');
  const clean = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = value => String(value||'').trim().toLowerCase();
  const completedCount = () => LESSONS.filter(l=>state.completed[l.id]).length;
  const premiumAccess = () => {
    const cfg=window.SONATA_CONFIG;
    if(!cfg||cfg.payments!==true) return false;
    const ent=state&&state.entitlement;
    if(!ent) return false;
    if(ent.status!=='active'&&ent.status!=='trialing') return false;
    if(!Number.isFinite(ent.until)||!ent.until||ent.until<=Date.now()) return false;
    return true;
  };
  const isLocked = lesson => lesson.unit>1 && !lesson.free && !premiumAccess();
  const songLocked = song => song.premium && !premiumAccess();
  // Free users may open and browse every Premium section; the offer only appears when they try to start or use a Premium activity.
  const proLocked = () => !premiumAccess();
  const requirePremium = () => { if(premiumAccess()) return false; openPremiumFlow(); return true; };
  const proBadge = () => proLocked() ? ' <span class="pro-tag">PRO</span>' : '';
  const proNotice = () => proLocked() ? '<p class="notice pro-notice"><span class="pro-tag">PRO</span> <span>Puedes ver todo lo que incluye. Para empezar a practicar necesitas Sonata Premium.</span></p>' : '';
  const needsFunnel = () => !state.funnelDone && !state.welcomeDone && completedCount()===0;
  const isAvailable = index => Music.lessonOpen(LESSONS[index], LESSONS, state);
  const dailyKey = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const practiceDayCount = () => (Array.isArray(state.practiceDays)?new Set(state.practiceDays).size:0)+(state.skinBonusDays||0);
  // Semana ISO local: lunes como primer día, con fechas YYYY-MM-DD.
  function weekKey(date=new Date()){
    const d=new Date(date.getFullYear(),date.getMonth(),date.getDate());
    d.setDate(d.getDate()-((d.getDay()+6)%7));
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function missionBucket(period){
    const key=period==='daily'?dailyKey():weekKey();
    const entries=state.missionStats[period];
    if(!entries[key])entries[key]={activities:0,songs:0,days:[]};
    return {key,stats:entries[key]};
  }
  function missionCount(mission){
    const {stats}=missionBucket(mission.period);
    if(mission.metric==='minutes'){
      const start=mission.period==='daily'?dailyKey():weekKey();
      return Music.practiceMinutes(state.practiceLog, start, dailyKey());
    }
    if(mission.metric==='lessons') return Number(stats.lessons||0);
    return mission.metric==='days'?new Set(stats.days||[]).size:Number(stats[mission.metric]||0);
  }
  function missionClaimKey(mission){return `${mission.period}:${mission.period==='daily'?dailyKey():weekKey()}:${mission.id}`;}
  function missionIsClaimed(mission){return !!state.claimedMissions[missionClaimKey(mission)];}
  function trackMissionProgress(type){
    const today=dailyKey();
    for(const period of ['daily','weekly']){
      const {stats}=missionBucket(period);
      stats.activities=(stats.activities||0)+1;
      if(type==='song')stats.songs=(stats.songs||0)+1;
      if(type==='lesson')stats.lessons=(stats.lessons||0)+1;
      if(!Array.isArray(stats.days))stats.days=[];
      if(!stats.days.includes(today))stats.days.push(today);
    }
    // El historial de periodos anteriores no hace falta para calcular misiones futuras.
    for(const period of ['daily','weekly']){
      const key=period==='daily'?today:weekKey();
      const periods=Object.keys(state.missionStats[period]).sort();
      for(const old of periods.slice(0,-8))if(old!==key)delete state.missionStats[period][old];
    }
  }
  function claimMission(id){
    const m=MISSIONS.find(x=>x.id===id);if(!m)return;
    if(missionIsClaimed(m)){toast('Esta recompensa ya está reclamada.');return}
    if(missionCount(m)<m.goal){toast('Completa la misión antes de reclamar el premio.');return}
    state.claimedMissions[missionClaimKey(m)]=true;
    state.coins+=m.reward;save();navigate('missions');toast(`¡Misión completada! +${m.reward} monedas`,true);
  }
  function missionCard(m){
    const count=Math.min(m.goal,missionCount(m)),claimed=missionIsClaimed(m),ready=count>=m.goal;
    return `<article class="mission-card ${ready?'mission-ready':''}">
      <div class="mission-symbol" aria-hidden="true">${m.icon}</div>
      <div class="mission-body"><h3>${clean(m.name)}</h3><p>${clean(m.detail)}</p>
      <div class="mission-progress" role="progressbar" aria-label="Progreso de ${clean(m.name)}" aria-valuemin="0" aria-valuemax="${m.goal}" aria-valuenow="${count}"><span style="width:${Math.round(count/m.goal*100)}%"></span></div>
      <small>${count} de ${m.goal}</small></div>
      <div class="mission-prize"><b class="coin-price">${coinIcon(16)}<span>${m.reward}</span></b><button class="btn ${claimed?'secondary':''}" data-claim-mission="${m.id}" ${(!ready||claimed)?'disabled':''}>${claimed?'✓ RECLAMADA':ready?'RECLAMAR':'EN CURSO'}</button></div>
    </article>`;
  }
  function missions(){
    const today=dailyKey(),monday=weekKey();
    const doneToday=state.practiceDays.includes(today);
    const ready=MISSIONS.filter(m=>missionCount(m)>=m.goal&&!missionIsClaimed(m)).length;
    return `${heading('Misiones musicales','Practica cada día y consigue monedas para tus skins.',coinPill())}
      <div class="mission-banner"><div><div class="eyebrow">TU OBJETIVO DE HOY</div><h2>${doneToday?'¡Ya has practicado hoy! 🎉':'¡Empieza tu práctica! 🎹'}</h2><p>Las misiones avanzan al terminar una lección o canción. No necesitas acertar todo a la primera.</p></div><div class="mission-flame">🔥<b>${state.streak}</b><small>racha</small></div></div>
      ${ready?`<div class="mission-ready-notice">🎉 ¡Tienes ${ready} ${ready===1?'premio listo':'premios listos'} para reclamar!</div>`:''}
      <div class="mission-section-title"><h2>☀️ Misiones diarias</h2><small>Reinician cada día · ${today}</small></div>
      <div class="mission-list">${MISSIONS.filter(m=>m.period==='daily').map(missionCard).join('')}</div>
      <div class="mission-section-title"><h2>📅 Misiones semanales</h2><small>Semana desde el lunes ${monday}</small></div>
      <div class="mission-list">${MISSIONS.filter(m=>m.period==='weekly').map(missionCard).join('')}</div>
      <div class="mission-help">💡 Completar una actividad también cuenta para tu racha y para el desbloqueo por días de práctica de la tienda. Cada misión solo da monedas una vez por periodo. Los premios no tienen valor monetario real.</div>
      <button class="btn" data-nav="path">IR A PRACTICAR →</button>`;
  }

  let coinSerial=0;
  function coinIcon(size){
    const px=Number(size)||18;
    const id='sc'+(++coinSerial);
    return `<svg class="gold-coin" width="${px}" height="${px}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><defs><radialGradient id="${id}f" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#FFE27A"/><stop offset=".58" stop-color="#F5B800"/><stop offset="1" stop-color="#B8860B"/></radialGradient><linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".45" stop-color="#F5B800"/><stop offset="1" stop-color="#8C6210"/></linearGradient><g id="${id}n"><ellipse cx="12.6" cy="20.5" rx="4.5" ry="3.05" transform="rotate(-28 12.6 20.5)"/><rect x="15.55" y="8.7" width="2.7" height="12.2" rx=".5"/><path d="M18.15 8.75c3.1-.35 5.55 1.15 5.7 3.15.12 1.35-.85 2.35-2.15 2.15-1.85-.28-3.15-1.7-3.45-3.15-.08-.4-.1-.85-.1-1.25V8.9c0-.05 0-.1 0-.15z"/></g></defs><ellipse cx="16" cy="18.4" rx="12.2" ry="3.1" fill="#6A4A08" opacity=".35"/><circle cx="16" cy="16" r="14" fill="url(#${id}e)"/><circle cx="16" cy="16" r="11.6" fill="url(#${id}f)" stroke="#8A620C" stroke-width=".9"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#FFE7A6" stroke-width=".75" opacity=".9"/><circle cx="16" cy="16" r="8.7" fill="none" stroke="#A06C10" stroke-width=".45"/><ellipse cx="11.2" cy="11" rx="4.6" ry="2.6" fill="#fff" opacity=".42"/><use href="#${id}n" xlink:href="#${id}n" fill="#FFF4C8" x="-0.6" y="-0.7"/><use href="#${id}n" xlink:href="#${id}n" fill="#8B6508"/></svg>`;
  }
  function syncLibrary(){
    if(!state||!state.activeProfile) return;
    state.library=state.library||{};
    state.roster=Array.isArray(state.roster)?state.roster:[{id:state.activeProfile, name:'Perfil 1', avatar:'🎹'}];
    state.library[state.activeProfile]=learnerSnapshot(state);
  }
  function save(){syncLibrary();try{localStorage.setItem(STORE_KEY,JSON.stringify(state))}catch(e){console.warn('No se pudo guardar progreso',e)}scheduleCloudPush();syncHeader();if(window.SonataI18n&&SonataI18n.setNoteNames)SonataI18n.setNoteNames(state.noteNames||'solfege');}
  function syncHeader(){
    document.getElementById('topXP').textContent=state.xp;
    const coinValue=document.getElementById('topCoinsValue');
    if(coinValue) coinValue.textContent=String(state.coins);
    const coinLabel=document.getElementById('topCoinsLabel');
    const coinLabelText=`${state.coins} monedas`;
    if(coinLabel&&coinLabel.dataset.source!==coinLabelText){coinLabel.dataset.source=coinLabelText;coinLabel.textContent=coinLabelText;}
    const coinSlot=document.getElementById('topCoinSlot');
    if(coinSlot&&!coinSlot.querySelector('svg')) coinSlot.innerHTML=coinIcon(18);
    const earned=ACHIEVEMENTS.find(a=>a.id===state.equippedBadge && a.earned());
    const person=(state.roster||[]).find(item=>item.id===state.activeProfile);
    document.querySelector('.top-avatar').innerHTML=`<span>${clean(person?person.avatar:(state.email[0]||'P').toUpperCase())}</span>${earned?`<span class="avatar-badge" aria-hidden="true">${earned.icon}</span>`:''}`;
    document.documentElement.dataset.skin=state.equippedSkin||'classic';
    document.documentElement.dataset.note=state.equippedNote||'round';
    document.documentElement.dataset.celebration=state.equippedCelebration||'confetti';
  }
  function coinPill(){return `${coinIcon(16)}<span>${state.coins} MONEDAS</span>`}
  function toast(message,withCoin,ms){
    const node=document.getElementById('toast');
    if(withCoin) node.innerHTML=`${coinIcon(16)}<span>${message}</span>`;
    else node.textContent=message;
    node.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout=setTimeout(()=>node.classList.remove('show'),ms||2500);
  }
  function progressBar(){const done=completedCount(),total=Math.max(1,LESSONS.length);return `<div class="lesson-progress" role="progressbar" aria-label="Progreso del curso" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${done/total*100}%"></span></div>`}
  function heading(title,subtitle='',pill=''){return `<header class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${pill?`<span class="pill">${pill}</span>`:''}</header>`}
  function section(title,action='',target=''){return `<div class="section-heading"><h2>${title}</h2>${action?`<button class="text-action" data-nav="${target}"><span>${action}</span><span aria-hidden="true"> ›</span></button>`:''}</div>`}
  let statsSpan=7;
  function todayPracticed(){return state.practiceDays.includes(dailyKey());}
  function chestView(){
    return Music.claimDecision({lastDate:state.dailyChestDate,today:dailyKey(),gate:state.dailyChestGate,practiced:todayPracticed(),streak:state.dailyChestStreak});
  }
  function tierName(tier){return tier==='gold'?'oro':tier==='silver'?'plata':'bronce';}
  function dailyChestCard(){
    const view=chestView();
    const streak=Math.max(1, state.dailyChestStreak||1);
    const tier=view.reason==='claimed' ? Music.chestTier(state.dailyChestStreak) : Music.chestTier(view.ok?view.streak:streak);
    const name=`Cofre de ${tierName(tier)}`;
    let action='';
    if(view.reason==='future') action='<p>La fecha guardada es posterior a hoy. El cofre no se abre hasta que coincidan.</p>';
    else if(view.reason==='claimed') action=`<p>Ya lo has abierto hoy.</p><p>Siguiente cofre en <b id="chestCountdown">--:--:--</b></p>`;
    else if(view.reason==='practice') action='<button class="btn secondary" disabled>COMPLETA 1 EJERCICIO HOY</button>';
    else action='<button class="btn gold" id="claimDailyChest">ABRIR COFRE DE HOY</button>';
    return `<section class="daily-chest tier-${tier}"><div><div class="eyebrow">COFRE DEL DÍA</div><h2>${name}</h2><p>Racha del cofre: ${view.ok?view.streak:state.dailyChestStreak||0} días. Ábrelo una vez al día. Si falta un día, el cofre vuelve a bronce y lo que ya tienes se queda.</p>${action}</div><span class="daily-chest-art" aria-hidden="true">${tier==='gold'?'🥇':tier==='silver'?'🥈':'🥉'}</span></section>`;
  }
  function goalCard(){
    const ms=state.practiceLog[dailyKey()]||0;
    const mins=Math.floor(ms/60000);
    const goal=state.dailyGoal||10;
    const pct=Math.max(0,Math.min(100,Math.round(mins/goal*100)));
    return `<section class="goal-card"><div class="eyebrow">OBJETIVO DE HOY</div><b>Hoy ${mins} / ${goal} min</b><div class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(goal,mins)}"><span style="width:${pct}%"></span></div></section>`;
  }
  const LEVEL_NAME={beginner:'Principiante',reading:'Lectura',rhythm:'Ritmo',confident:'Seguro'};
  const GOAL_NAME={pop:'Canciones populares',classical:'Música clásica',reading:'Leer música',fun:'Pasarlo bien'};
  function sessionDoneToday(){
    return state.sessionDay===dailyKey() ? (state.sessionSteps||[]) : [];
  }
  function markSession(step){
    const today=dailyKey();
    const known=['warm','skill','song','review','gym','coach'];
    if(!known.includes(step)) return;
    if(state.sessionDay!==today){state.sessionDay=today;state.sessionSteps=[];}
    if(!state.sessionSteps.includes(step)) state.sessionSteps.push(step);
  }
  function todaySong(){
    const goal=state.learnGoal||'fun';
    const songId=(Music.GOAL_SONGS[goal]||Music.GOAL_SONGS.fun).find(id=>!(state.songScores[id]>=3))||'twinkle';
    return getSong(songId);
  }
  function planCard(){
    if(!state.welcomeDone) return `<section class="plan-card"><div class="eyebrow">UN MINUTO</div><h2>Tu primera victoria</h2><p>Cuatro notas: Do, Re, Mi y Do. Cabe en un minuto. Al terminar, ya has tocado.</p><button class="btn" id="startWelcome">EMPEZAR AHORA</button></section>`;
    if(!state.placement) return `<section class="plan-card"><div class="eyebrow">PRIMER DÍA</div><h2>Encuentra tu punto de partida</h2><p>Tres pasos cortos: leer una nota, la escala de Do y cuatro pulsos. No borra lo que ya has hecho.</p><button class="btn" data-nav="placement">EMPEZAR LA PRUEBA</button></section>`;
    const slices=Music.planSlices(state.dailyGoal||10);
    const goal=state.learnGoal||'fun';
    const song=todaySong();
    const lesson=nextPlanLesson();
    const placementStartId=state.placement&&Music.placementStart(state.placement.level);
    const placementStartLesson=placementStartId&&LESSONS.find(item=>item.id===placementStartId);
    const startTitle=placementStartLesson&&placementStartId!=='l1'?`La prueba te sitúa en ${clean(placementStartLesson.title)}. Las lecciones anteriores siguen disponibles.`:'';
    const warm=warmPlanLesson(lesson);
    const due=Music.reviewDue(state.reviewLog, dailyKey());
    const warmBtn=warm
      ? `<button class="plan-step" data-lesson="${warm.id}"><b>Calentamiento</b><small><span>${slices.warm} min</span> · <span>${clean(warm.title)}</span></small></button>`
      : `<button class="plan-step" data-warmup><b>Calentamiento</b><small><span>${slices.warm} min</span> · <span>Escala de Do</span></small></button>`;
    const drill=techniqueOfDay();
    const coach=Music.coachDrill(state);
    const coachText=coach.id==='notes'?'5 min · las notas que más fallas':coach.id==='hands'?'5 min · manos con ritmos distintos':coach.id==='rhythm'?'5 min · el pulso':coach.id==='sight'?'5 min · leer notas':'5 min · escala de Do';
    const done=sessionDoneToday();
    const steps=[
      {id:'warm', node:warmBtn},
      {id:'skill', node:`<button class="plan-step" data-lesson="${lesson.id}"><b>Habilidad nueva</b><small><span>${slices.skill} min</span> · <span>${clean(lesson.title)}</span></small></button>`},
      {id:'song', node:`<button class="plan-step" data-song="${song.id}"><b>Canción</b><small><span>${slices.song} min</span> · <span>${clean(song.title)}</span></small></button>`},
      {id:'review', node:`<button class="plan-step" data-review><b>Repaso</b><small><span>${slices.review} min</span> · <span>${due.length?due.slice(0,3).map(note=>LETTER[note]).join(' '):'notas flojas'}</span></small></button>`},
      {id:'coach', node:`<button class="plan-step" data-coach><b>Ejercicio de 5 minutos</b><small><span>${coachText}</span></small></button>`},
      {id:'gym', node:`<button class="plan-step" data-gym="${drill.id}"><b>Técnica</b><small><span>2 min</span> · <span>${clean(drill.title)}</span></small></button>`}
    ];
    if(steps.every(step=>done.includes(step.id))) return `<section class="plan-card"><div class="eyebrow">SESIÓN DE HOY</div><h2>Sesión de hoy lista</h2><p>Has hecho el calentamiento, la habilidad, la canción, el repaso, el ejercicio de 5 minutos y la técnica. Mañana hay otra.</p></section>`;
    const next=steps.find(step=>!done.includes(step.id));
    const grid=steps.map(step=>step.node.replace('class="plan-step"', `class="plan-step${done.includes(step.id)?' done':''}${step.id===next.id?' current':''}"`)).join('');
    return `<section class="plan-card"><div class="eyebrow">SESIÓN DE HOY · ${done.length} de ${steps.length}</div><h2><span>${LEVEL_NAME[state.placement.level]||'Principiante'}</span> · <span>${GOAL_NAME[goal]||GOAL_NAME.fun}</span></h2><p>Sigue el paso marcado. Los demás pueden esperar.</p>${startTitle?`<p>${startTitle}</p>`:''}<div class="plan-grid">${grid}<button class="plan-step" data-nav="musicianship"><b>Oído y lectura</b><small>4 min · juegos y teoría</small></button></div></section>`;
  }
  let placePhase='intro', placeReading='bit', placeReadAt=0, placeReadMiss=0, placeScaleAt=0, placeScaleMiss=0, placeRhythmOn=0, placeBeatAt=0, placeTimer=null, placeCountLeft=0, placePlayBeat=0, placeHit=false;
  const PLACE_SCALE=['Do','Re','Mi','Fa','Sol'];
  const PLACE_READ=['Do','Mi','Sol','Fa'];
  function placementPage(){
    if(placePhase==='intro') return `${heading('Prueba de nivel','Tres pasos. Puedes usar la pantalla.')}<section class="plan-card"><h2>¿Puedes leer notas en el pentagrama?</h2><button class="btn" data-place-read="yes">SÍ, LAS LEO</button><button class="btn secondary" data-place-read="bit">UN POCO</button><button class="btn ghost" data-place-read="no">TODAVÍA NO</button></section>`;
    if(placePhase==='read'){
      const note=PLACE_READ[placeReadAt]||'Do';
      return `${heading('Lectura','Toca la nota que ves.')}<section class="plan-card"><div class="staff">${Music.drawCurrent(Music.normalizeEvent(note))}</div><p>Nota ${placeReadAt+1} de ${PLACE_READ.length}</p>${keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right')}</section>`;
    }
    if(placePhase==='scale'){
      const note=PLACE_SCALE[placeScaleAt]||'Do';
      return `${heading('Escala de Do','Toca Do, Re, Mi, Fa y Sol en orden.')}<section class="plan-card"><div class="target-note">${prettyName(note)}</div><p>Nota ${placeScaleAt+1} de ${PLACE_SCALE.length}</p>${keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right')}</section>`;
    }
    if(placePhase==='rhythm'){
      const label=placeCountLeft>0?`Cuenta ${placeCountLeft}`:`Pulso ${Math.min(placePlayBeat+1,4)} de 4`;
      return `${heading('Ritmo','Toca Do en cada pulso. Hay cuatro.')}<section class="plan-card"><div class="metro"><span class="metro-dot" id="placeDot"></span><b id="placeBeat">${label}</b></div><p>Primero oyes cuatro pulsos. Luego toca el Do central en los cuatro siguientes.</p>${keyboardRow(['Do','Re','Mi','Fa','Sol'],'right',[1,2,4])}</section>`;
    }
    const levelNow=Music.suggestLevel({reading:placeReading, readMisses:placeReadMiss, scaleMistakes:placeScaleMiss, rhythmTries:4, rhythmOnTime:placeRhythmOn});
    const startNow=getLesson(Music.placementStart(levelNow));
    return `${heading('¿Qué quieres conseguir?','El plan de hoy sigue esta elección.')}<section class="plan-card"><p><span>Resultado:</span> <span>${LEVEL_NAME[levelNow]||'Principiante'}</span>. <span>Tu siguiente lección es ${clean(startNow.title)}.</span></p><button class="btn" data-goal-choice="pop">CANCIONES POPULARES</button><button class="btn secondary" data-goal-choice="classical">MÚSICA CLÁSICA</button><button class="btn secondary" data-goal-choice="reading">LEER MÚSICA</button><button class="btn ghost" data-goal-choice="fun">PASARLO BIEN</button></section>`;
  }
  function stopPlacePulse(){clearInterval(placeTimer);placeTimer=null;}
  function paintPlaceBeat(){
    const beat=document.getElementById('placeBeat');
    const dot=document.getElementById('placeDot');
    const label=placeCountLeft>0?`Cuenta ${placeCountLeft}`:`Pulso ${Math.min(placePlayBeat+1,4)} de 4`;
    if(beat&&beat.textContent!==label) beat.textContent=label;
    if(dot){dot.classList.add('is-on');setTimeout(()=>dot.classList.remove('is-on'),140);}
  }
  function startPlacePulse(){
    stopPlacePulse();
    placeCountLeft=4;
    placePlayBeat=0;
    placeRhythmOn=0;
    placeHit=false;
    placeBeatAt=0;
    paintPlaceBeat();
    playClick(true, true);
    placeTimer=setInterval(()=>{
      if(route!=='placement'||placePhase!=='rhythm'){stopPlacePulse();return;}
      const now=performance.now();
      if(placeCountLeft>0){
        placeCountLeft--;
        const downbeat=placeCountLeft===0;
        if(downbeat){placePlayBeat=0;placeHit=false;placeBeatAt=now;}
        playClick(downbeat, true);
      }else{
        placePlayBeat++;
        placeHit=false;
        placeBeatAt=now;
        playClick(false, true);
        if(placePlayBeat>=4){stopPlacePulse();placePhase='goal';navigate('placement');return;}
      }
      paintPlaceBeat();
    },750);
  }
  function finishPlacement(goal){
    state.placement={level:Music.suggestLevel({reading:placeReading, readMisses:placeReadMiss, scaleMistakes:placeScaleMiss, rhythmTries:4, rhythmOnTime:placeRhythmOn}), at:dailyKey()};
    state.learnGoal=goal;
    save();
    navigate('home');
    const startLesson=getLesson(Music.placementStart(state.placement.level));
    toast(startLesson&&startLesson.id!=='l1'?`Empiezas en ${startLesson.title}.`:'Plan de hoy listo.');
  }
  function nextPlanLesson(){
    return LESSONS[Music.nextPlanIndex(LESSONS, state, premiumAccess())]||LESSONS[0];
  }
  function warmPlanLesson(skill){
    // If today's "new skill" is already completed (e.g. nothing else unlocked),
    // keep the warm-up aligned with it instead of jumping to the last completed lesson.
    if(state.completed[skill.id]) return skill;
    for(let i=LESSONS.length-1;i>=0;i--){
      const item=LESSONS[i];
      if(state.completed[item.id]&&item.id!==skill.id) return item;
    }
    return null;
  }
  function startWelcome(){
    stopInputs({mic:false});
    activity={type:'welcome',id:'welcome',title:'Tu primer minuto',notes:Music.normalizeScore(['Do','Re','Mi','Do']),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:'right',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  function startScaleWarmup(){
    stopInputs({mic:false});
    activity={type:'warmup',id:'scale',title:'Escala de Do',notes:Music.normalizeScore(['Do','Re','Mi','Fa','Sol']),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:'right',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  function startCoach(){
    const drill=Music.coachDrill(state);
    coachIntent=drill.id;
    if(drill.id==='hands'){navigate('hands');return;}
    if(drill.id==='rhythm'){navigate('rhythm');return;}
    if(drill.id==='sight'){startSight();return;}
    const notes=drill.id==='notes'?drill.notes.flatMap(note=>[note,note,note]):drill.notes;
    stopInputs({mic:false});
    activity={type:'coach',id:'coach',title:'Ejercicio de 5 minutos',notes:Music.normalizeScore(notes),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:notes.some(note=>String(note).endsWith('3'))?'':'right',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  function startReview(){
    const due=Music.reviewDue(state.reviewLog, dailyKey());
    const missed=Object.entries(state.missedNotes||{}).sort((a,b)=>b[1]-a[1]).map(([note])=>note);
    const pool=(due.length?due:missed).filter(note=>NOTES[note]).slice(0,4);
    const notes=(pool.length?pool:['Do','Re','Mi','Sol']).flatMap(note=>[note,note]);
    stopInputs({mic:false});
    activity={type:'review',id:'review',title:'Repaso espaciado',notes:Music.normalizeScore(notes),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:'',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  function techniqueOfDay(){
    const list=Music.TECHNIQUE;
    const n=Number(String(dailyKey()).replace(/-/g,''))||0;
    return list[n%list.length];
  }
  function startGym(id){
    if(!premiumAccess()){openPremiumFlow();return;}
    const data=Music.TECHNIQUE.find(item=>item.id===id);
    if(!data) return;
    stopInputs({mic:false});
    activity={type:'gym',id,title:data.title,notes:Music.normalizeScore(data.notes),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:data.hand,handFocus:data.hand,chooseHand:false,placeHands:true,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:data.hand,collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0,gymTempo:Math.max(50, Math.min(100, state.tempoScale)),gymRamps:0,gymXp:data.xp,gymHands:data.hands||''};
    navigate('play');
    openMicForPractice();
  }
  function gymPage(){
    const groups=[['scale','Escalas'],['arpeggio','Arpegios'],['drill','Ejercicios cortos']];
    const blocks=groups.map(([kind,title])=>{
      const items=Music.TECHNIQUE.filter(item=>item.kind===kind).map(item=>{
        const stars=state.gym&&state.gym[item.id]&&state.gym[item.id].stars;
        return `<article class="lesson-row ${stars?'completed':''}"><div class="lesson-symbol">${item.emoji}</div><div class="lesson-copy"><b>${clean(item.title)}</b><small>${clean(item.subtitle)}</small>${stars?`<div class="mini-stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>`:''}</div><button class="btn ${stars?'secondary':''}" data-gym="${item.id}">${stars?'REPETIR':'EMPEZAR'}${proBadge()}</button></article>`;
      }).join('');
      return `<div class="unit-title">${title}</div><div class="lesson-list">${items}</div>`;
    }).join('');
    return `${heading('Gimnasio técnico','Escalas, arpegios y ejercicios cortos en Do, Sol, Fa y La menor. El metrónomo y el modo espera siguen activos. Si la pasada sale bien, la siguiente va un poco más rápido.')}<p class="notice">Sol mayor y Fa mayor completas usan teclas negras. Este piano practica la parte que cabe en las teclas blancas: cinco dedos en Sol, y el arpegio de Fa. El movimiento contrario llega más adelante.</p>${proNotice()}${blocks}`;
  }
  let openCourseId='';
  function courseById(id){return (Music.COURSES||[]).find(item=>item.id===id)}
  function courseStepRecord(step){
    if(step.kind==='lesson') return LESSONS.find(item=>item.id===step.id)||null;
    if(step.kind==='song') return SONGS.find(item=>item.id===step.id)||null;
    if(step.kind==='gym') return Music.TECHNIQUE.find(item=>item.id===step.id)||null;
    return null;
  }
  function courseKindLabel(kind){
    if(kind==='lesson') return 'Lección';
    if(kind==='song') return 'Canción';
    if(kind==='gym') return 'Técnica';
    return '';
  }
  function courseDoneCount(course){
    return course.steps.filter(step=>Music.courseStepDone(step, state)).length;
  }
  function coursesPage(){
    const cards=Music.COURSES.map(course=>{
      const done=courseDoneCount(course);
      return `<article class="plan-card"><div class="eyebrow">${course.emoji} <span>${done} de ${course.steps.length} pasos</span></div><h2>${clean(course.title)}</h2><p>${clean(course.subtitle)}</p><button class="btn" data-course="${course.id}">ABRIR CURSO</button></article>`;
    }).join('');
    return `${heading('Cursos','Tres recorridos cortos. El orden es una guía y no borra lo que ya completaste.')}${proNotice()}${cards}`;
  }
  function coursePage(){
    const course=courseById(openCourseId);
    if(!course) return coursesPage();
    const rows=course.steps.map((step,index)=>{
      const data=courseStepRecord(step);
      if(!data) return '';
      const done=Music.courseStepDone(step, state);
      const lessonIndex=step.kind==='lesson'?LESSONS.findIndex(item=>item.id===step.id):-1;
      const blocked=step.kind==='lesson' && !done && !isLocked(data) && lessonIndex>=0 && !isAvailable(lessonIndex);
      const stepPro=step.kind==='lesson'?isLocked(data):step.kind==='song'?songLocked(data):proLocked();
      const label=stepPro?'🔒 PRO':done?'REPETIR':blocked?'MÁS ADELANTE':'EMPEZAR';
      const attr=blocked?'':step.kind==='lesson'?`data-lesson="${data.id}"`:step.kind==='song'?`data-song="${data.id}"`:`data-gym="${data.id}"`;
      const detail=step.kind==='song'?(data.desc||''):(data.subtitle||'');
      return `<article class="lesson-row ${done?'completed':''}"><div class="lesson-symbol">${done?'✅':data.emoji||course.emoji}</div><div class="lesson-copy"><b><span>${index+1}.</span> <span>${clean(data.title)}</span></b><small><span>${courseKindLabel(step.kind)}</span>${detail?` · <span>${clean(detail)}</span>`:''}</small></div><button class="btn ${done||blocked?'secondary':''}" ${blocked?'disabled':attr}>${label}</button></article>`;
    }).join('');
    return `${heading(course.title, course.blurb)}${proNotice()}<p class="notice"><span>${courseDoneCount(course)} de ${course.steps.length} pasos</span></p><div class="lesson-list">${rows}</div><button class="btn ghost" data-nav="courses">Volver a los cursos</button>`;
  }
  let hubTabs={technique:'gym',listen:'ear',create:'improv'};
  let offerFromFunnel=false;
  function homeMinutes(){
    const ms=state.practiceLog[dailyKey()]||0;
    return Math.floor(ms/60000);
  }
  function homeTile(route, icon, title, blurb){
    const locked=!premiumAccess();
    return `<button class="home-tile" type="button" data-nav="${route}"><span class="home-tile-icon" aria-hidden="true">${icon}</span><b>${title}</b><small>${blurb}</small>${locked?'<span class="pro-badge">PRO</span>':''}</button>`;
  }
  function homeRewardStrip(){
    const view=chestView();
    const chestReady=!!(view&&view.ok&&view.reason!=='claimed'&&view.reason!=='practice'&&view.reason!=='future');
    const ready=MISSIONS.filter(m=>missionCount(m)>=m.goal&&!missionIsClaimed(m)).length;
    if(chestReady) return `<button class="home-reward" id="claimDailyChest" type="button"><span>Cofre diario listo</span><b>ABRIR</b></button>`;
    if(ready) return `<button class="home-reward" type="button" data-nav="missions"><span>${ready===1?'1 misión lista':ready+' misiones listas'}</span><b>RECLAMAR</b></button>`;
    return '';
  }
  function homeHero(){
    const fresh=completedCount()===0&&!state.placement;
    if(fresh){
      return `<article class="home-hero"><h2>Empieza tu primera lección</h2><p>Cuatro notas. El micrófono, la pantalla o las letras del ordenador.</p><button class="btn" type="button" data-lesson="l1">Empieza tu primera lección</button><button class="home-secondary" type="button" data-nav="placement">Hacer prueba de nivel (2 min)</button></article>`;
    }
    const lesson=nextPlanLesson();
    const unitLessons=LESSONS.filter(item=>item.unit===lesson.unit);
    const done=unitLessons.filter(item=>state.completed[item.id]).length;
    const pct=Math.round(done/Math.max(1,unitLessons.length)*100);
    const label=isLocked(lesson)?'VER SONATA PREMIUM':'CONTINUAR →';
    return `<article class="home-hero"><div class="eyebrow">CONTINUAR APRENDIENDO</div><h2>${clean(lesson.title)}</h2><p><span>Unidad</span> <span>${lesson.unit}</span> · <span>${done} de ${unitLessons.length}</span></p><div class="home-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${unitLessons.length}" aria-valuenow="${done}"><span style="width:${pct}%"></span></div><button class="btn" type="button" data-lesson="${lesson.id}">${label}</button></article>`;
  }
  function home(){
    const again=completedCount()>0||!!state.email||!!state.placement;
    const goal=state.dailyGoal||10;
    const mins=Math.min(goal, homeMinutes());
    return `<section class="home-compact">
      <div class="home-strip"><b>${again?'¡Hola de nuevo!':'¡Hola!'}</b><span class="home-pill">${mins}/${goal} min</span><span class="home-pill">🔥 ${state.streak||0}</span></div>
      ${homeHero()}
      <h2 class="home-kicker">Explorar y practicar</h2>
      <div class="home-grid">
        ${homeTile('courses','📅','Cursos','Tres recorridos cortos')}
        ${homeTile('technique','✋','Técnica y ritmo','Escalas, ritmo y dos manos')}
        ${homeTile('listen','👂','Oído y lectura','Teoría y primera vista')}
        ${homeTile('create','✍️','Modo creativo','Improvisar y componer')}
      </div>
      ${homeRewardStrip()}
    </section>`;
  }
  function hubTabsHtml(group, tabs){
    return `<div class="hub-tabs" role="tablist">${tabs.map(([id,label])=>`<button type="button" role="tab" class="${hubTabs[group]===id?'is-on':''}" data-hub="${group}" data-hub-tab="${id}" aria-selected="${hubTabs[group]===id?'true':'false'}">${label}</button>`).join('')}</div>`;
  }
  function techniqueHub(){
    const tab=hubTabs.technique;
    const body=tab==='rhythm'?rhythmCard():tab==='hands'?handsCard():`<section class="plan-card"><div class="eyebrow">GIMNASIO</div><h2>Escalas y arpegios</h2><p>Do, Sol, Fa y La menor, con el metrónomo.</p><button class="btn" type="button" data-nav="gym">ABRIR EL GIMNASIO</button></section>`;
    return `${heading('Técnica y ritmo','Elige un ejercicio. Cada uno abre su propia pantalla.')}${proNotice()}${hubTabsHtml('technique',[['gym','Gimnasio'],['rhythm','Ritmo'],['hands','Dos manos']])}${body}`;
  }
  function listenHub(){
    const body=hubTabs.listen==='sight'?sightCard():`<section class="plan-card"><div class="eyebrow">MÚSICOS</div><h2>Oído y teoría</h2><p>Juegos cortos de oído y lecciones de teoría.</p><button class="btn" type="button" data-nav="musicianship">PRACTICAR EL OÍDO</button></section>`;
    return `${heading('Oído y lectura','Teoría y lectura a primera vista.')}${proNotice()}${hubTabsHtml('listen',[['ear','Oído'],['sight','Lectura']])}${body}`;
  }
  function createHub(){
    const body=hubTabs.create==='composer'?composerCard():improvCard();
    return `${heading('Modo creativo','Improvisa o graba un boceto en este dispositivo.')}${proNotice()}${hubTabsHtml('create',[['improv','Improvisar'],['composer','Compositor']])}${body}`;
  }
  function lessonRow(l,i){
    const done=state.completed[l.id],locked=isLocked(l),available=isAvailable(i),before=Music.placedBefore(l.id, LESSONS, state),disabled=!locked&&!available;
    let label=locked?(paymentsOffer()?'PREMIUM':'7,99 € / mes'):done?'REPETIR':available?'EMPEZAR':'BLOQUEADO';
    return `<article class="lesson-row ${done?'completed':''} ${available&&!done&&!locked&&!before?'current':''} ${locked?'premium-row':''}"><div class="lesson-symbol">${done?'✅':locked?'🔒':l.emoji}</div><div class="lesson-copy"><b>${clean(l.title)}</b><small><span>${clean(l.subtitle)}</span> · <span>${l.notes.length} notas</span></small>${done?`<div class="mini-stars">${'★'.repeat(done.stars)}${'☆'.repeat(3-done.stars)}</div>`:''}</div><button class="btn ${done||disabled?'secondary':''}" ${disabled?'disabled':''} data-lesson="${l.id}">${label}</button></article>`;
  }
  function path(){
    const units=[
      {title:'UNIDAD 1 · PRINCIPIANTE · GRATIS', items:LESSONS.filter(l=>l.unit===1)},
      {title:'UNIDAD 2 · MÁS NOTAS · PREMIUM', items:LESSONS.filter(l=>l.unit===2)},
      {title:'UNIDAD 3 · LECTURA, RITMO Y DOS MANOS · PREMIUM', items:LESSONS.filter(l=>l.unit===3)}
    ];
    const blocks=units.map(unit=>`<div class="unit-title">${unit.title}</div><div class="lesson-list">${unit.items.map(l=>lessonRow(l,LESSONS.indexOf(l))).join('')}</div>`).join('');
    return `${heading('Tu camino musical','Aprende con ejercicios cortos y ve desbloqueando el siguiente paso.',`${completedCount()}/${LESSONS.length} LECCIONES`)}
    <div class="path-intro"><div><div class="eyebrow">TU PRIMER GRAN PASO</div><h2>Fundamentos del piano</h2><p>Una nota cada vez. ¡Haz que tu piano suene!</p></div><span class="big-note">🎹</span></div>
    ${blocks}
    <div class="notice">🎯 Las notas se verifican con el teclado en pantalla, las letras del ordenador, un piano MIDI o el micrófono. La unidad 1 es gratis. Las unidades 2 y 3 son Sonata Premium.</div>`;
  }
  const GRADE_LABEL={fácil:'Fácil', medio:'Medio', avanzado:'Avanzado'};
  const GENRE_LABEL={original:'Original', tradicional:'Tradicional', clásica:'Clásica', propia:'Propia'};
  const HAND_LABEL={right:'Derecha', left:'Izquierda', both:'Ambas'};
  function allSongs(){return state.userSongs.map(song=>({...song, personal:true, desc:'Tu archivo'})).concat(SONGS);}
  function visibleSongs(){
    const list=Music.filterSongs(allSongs(), {grade:libraryGrade, genre:libraryGenre, hand:libraryHand, favourites:state.favourites, favOnly:libraryFav});
    const query=libraryQuery.trim().toLowerCase();
    if(!query) return list;
    return list.filter(song=>{
      const title=String(song.title||'');
      const desc=String(song.desc||'');
      const translated=window.SonataI18n?window.SonataI18n.translate(title)+' '+window.SonataI18n.translate(desc):'';
      return (title+' '+desc+' '+translated).toLowerCase().includes(query);
    });
  }
  function songCard(song){
    const fav=state.favourites.includes(song.id);
    const hand=HAND_LABEL[Music.songHand(song)]||'Derecha';
    const chart=Music.leadSymbol(song, 0)?' · <span>Cifrado</span>':'';
    const meta=`<span>${GRADE_LABEL[song.grade]||'Fácil'} · ${GENRE_LABEL[Music.songGenre(song)]||'Tradicional'} · ${hand}</span>${chart}`;
    const stars=state.songScores[song.id]?` · ${'★'.repeat(state.songScores[song.id])}`:'';
    return `<article class="song-card"><div class="song-art">${song.emoji||'🎵'}</div><div class="song-details"><h3><span>${clean(song.title)}</span>${songLocked(song)?'<span aria-hidden="true"> 🔒</span>':''}</h3><p><span>${song.personal?'Tu archivo':song.desc}</span><span>${stars}</span></p><p class="song-meta">${meta}</p><div class="song-actions"><button class="btn ${songLocked(song)?'secondary':''}" data-song="${song.id}">${songLocked(song)?premiumButtonLabel():'TOCAR →'}</button><button class="btn ghost" data-fav="${song.id}" aria-pressed="${fav?'true':'false'}">${fav?'EN FAVORITAS':'FAVORITA'}</button>${song.personal?`<button class="btn ghost" data-delete-song="${song.id}">QUITAR</button>`:''}</div></div></article>`;
  }
  function libraryCards(){
    const list=visibleSongs();
    if(!list.length){
      if(libraryFav && !libraryQuery && !libraryGrade && !libraryGenre && !libraryHand) return '<section class="plan-card empty-state"><h2>Todavía no hay favoritas</h2><p>Marca una canción con Favorita y volverá a aparecer aquí.</p><button class="btn secondary" id="clearSongFilters">VER TODAS</button></section>';
      return '<section class="plan-card empty-state"><h2>Ninguna canción coincide</h2><p>Prueba otro nombre o quita los filtros. Si importaste un archivo, usa MIDI o MusicXML.</p><button class="btn secondary" id="clearSongFilters">QUITAR FILTROS</button></section>';
    }
    return list.map(songCard).join('');
  }
  function recentBlock(){
    const items=state.recentSongs.map(getSong).filter(Boolean);
    if(!items.length) return '';
    return `<section class="recent-row"><div class="eyebrow">RECIENTES</div><div class="recent-list">${items.map(song=>`<button class="btn secondary" data-song="${song.id}">${clean(song.title)}</button>`).join('')}</div></section>`;
  }
  function songs(){
    const option=(value,label,current)=>`<option value="${value}" ${current===value?'selected':''}>${label}</option>`;
    return `${heading('Canciones','Melodías tradicionales y piezas de dominio público, más las originales de Sonata. Algunas piezas tienen arreglo fácil, intermedio y avanzado.',`<span id="songCount">${visibleSongs().length} CANCIONES</span>`)}
    <section class="library-bar"><label class="btn">IMPORTAR<input id="importSong" type="file" accept=".mid,.midi,.xml,.musicxml" hidden></label><p>Importa solo música que puedas usar. Sonata no añade obras protegidas.</p>
    <input id="songSearch" type="search" value="${clean(libraryQuery)}" placeholder="Buscar canción" aria-label="Buscar canción">
    <div class="library-filters"><select id="songGrade" aria-label="Nivel">${option('','Todos los niveles',libraryGrade)}${option('fácil','Fácil',libraryGrade)}${option('medio','Medio',libraryGrade)}${option('avanzado','Avanzado',libraryGrade)}</select><select id="songGenre" aria-label="Género">${option('','Todos los géneros',libraryGenre)}${option('original','Original',libraryGenre)}${option('tradicional','Tradicional',libraryGenre)}${option('clásica','Clásica',libraryGenre)}${option('propia','Propia',libraryGenre)}</select><select id="songHand" aria-label="Mano">${option('','Todas las manos',libraryHand)}${option('right','Derecha',libraryHand)}${option('left','Izquierda',libraryHand)}${option('both','Ambas',libraryHand)}</select><label class="debug-label"><input id="songFav" type="checkbox" ${libraryFav?'checked':''}><span>Solo favoritas</span></label></div></section>
    ${recentBlock()}<div class="song-grid" id="songGrid">${libraryCards()}</div>`;
  }
  function importError(code){
    if(code==='notas') return 'Ese archivo no tiene notas que este piano pueda tocar.';
    if(code==='corto') return 'El archivo está vacío o incompleto.';
    return 'No se pudo leer el archivo. Usa MIDI o MusicXML.';
  }
  function importSongFile(file){
    const lower=String(file.name||'').toLowerCase();
    const reader=new FileReader();
    const finish=result=>{
      if(!result||!result.ok){toast(importError(result&&result.error)); return;}
      const fallback=String(file.name||'Mi canción').replace(/\.[^.]+$/,'').slice(0,80)||'Mi canción';
      const song={id:'u'+Date.now().toString(36), title:(result.title||fallback).slice(0,80), notes:result.notes, meter:result.meter||4, grade:'fácil', genre:'propia', emoji:'📄'};
      state.userSongs=state.userSongs.concat(song).slice(-40);
      save();
      navigate('songs');
      toast('Canción añadida a tu lista.');
    };
    reader.onerror=()=>toast(importError('formato'));
    if(lower.endsWith('.xml')||lower.endsWith('.musicxml')){
      reader.onload=()=>finish(Music.parseMusicXml(String(reader.result||'')));
      reader.readAsText(file);
    }else{
      reader.onload=()=>finish(Music.parseMidi(new Uint8Array(reader.result)));
      reader.readAsArrayBuffer(file);
    }
  }
  const CHEST_COLORS={common:['#a4b2bd','#7b8997','#536778'],rare:['#7ed1ff','#3998d9','#1b649e'],epic:['#d0a1ff','#9960d6','#603698'],legendary:['#ffdf78','#e4a42e','#ae6f17'],mythic:['#ffafdc','#e75da4','#963e9a']};
  function chestSvg(c,suffix=''){
    const [light,mid,dark]=CHEST_COLORS[c.id],uid='grad-'+c.id+suffix;
    return `<svg viewBox="0 0 130 116" width="115" height="100" role="img" aria-label="Cofre ${c.name}"><defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient></defs><ellipse cx="65" cy="104" rx="47" ry="8" fill="#3c5560" opacity=".13"/><path d="M22 48 L34 18 Q65 4 96 18 L108 48 Z" fill="url(#${uid})" stroke="${dark}" stroke-width="5" stroke-linejoin="round"/><path d="M21 50 H109 V91 Q109 99 101 99 H29 Q21 99 21 91 Z" fill="url(#${uid})" stroke="${dark}" stroke-width="5"/><path d="M32 21 L38 47 M98 21 L92 47" stroke="${dark}" stroke-width="9" opacity=".73"/><path d="M36 53 V94 M94 53 V94" stroke="${dark}" stroke-width="10" opacity=".7"/><path d="M22 52 H108" stroke="#fff" stroke-width="5" opacity=".65"/><rect x="54" y="45" width="22" height="24" rx="5" fill="#fff1b7" stroke="${dark}" stroke-width="3"/><circle cx="65" cy="56" r="4" fill="${dark}"/><path d="M10 23 l4 -9 4 9 9 4 -9 4 -4 9 -4 -9 -9 -4z" fill="${light}"/><path d="M110 12 l3 -6 3 6 6 3 -6 3 -3 6 -3 -6 -6 -3z" fill="${mid}"/></svg>`;
  }
  function chestCard(c){const opened=state.chests[c.id],unlocked=completedCount()>=c.requires;
    return `<article class="chest-card ${c.id}"><div class="chest-rarity">${clean(c.name)}</div><div class="chest-visual">${opened?'🏆':chestSvg(c)}</div><h3>Cofre ${clean(c.name.toLowerCase())}</h3><p>${clean(c.desc)}</p><div class="meta">${opened?`<span>Conseguiste ${opened.xp} XP y ${opened.coins} monedas</span> ${coinIcon(14)}`:`Se desbloquea al completar ${c.requires} ${c.requires===1?'lección':'lecciones'}`}</div><button class="btn" data-chest="${c.id}" ${(!unlocked||opened)?'disabled':''}>${opened?'✓ ABIERTO':unlocked?'ABRIR COFRE':'🔒 AÚN BLOQUEADO'}</button></article>`}
  function seasonChestCard(){
    const today=dailyKey();
    const event=Music.seasonEvent(today);
    const opened=state.eventChestMonth===event.key;
    const action=opened?'<p>Ya has abierto el cofre de este mes.</p>':`<button class="btn gold" id="claimSeasonChest">ABRIR COFRE DE TEMPORADA</button>`;
    return `<section class="daily-chest"><div><div class="eyebrow">ESTE MES</div><h2>${event.name}</h2><p>Un cofre local por mes natural. Se paga con la práctica, no con dinero.</p>${action}</div><span class="daily-chest-art" aria-hidden="true">${event.emoji}</span></section>`;
  }
  function rewards(){return `${heading('Tus cofres','Cuanto más aprendes, mejores recompensas consigues.',coinPill())}${dailyChestCard()}${seasonChestCard()}<div class="path-intro"><div><div class="eyebrow">RECOMPENSAS SONATA</div><h2>¡Toca, aprende y descubre!</h2><p>El cofre del día vuelve cada medianoche. Los otros cinco se abren una sola vez y se guardan en este dispositivo.</p></div><span class="big-note">🎁</span></div><button class="btn secondary" data-nav="missions" style="margin:0 0 14px">🎯 VER MISIONES Y GANAR MONEDAS</button>${section('Colección de cofres')}<div class="chest-grid">${CHESTS.map(chestCard).join('')}</div><p class="footer-note">Los cofres no contienen compras, dinero real ni acceso Premium.</p>`}
  function skinPreview(skin){return `<div class="skin-preview ${skin.id}" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><i></i><i></i><i></i></div>`}
  function cosmeticCard(item, ownedList, equipped, kind){
    const owned=(ownedList||[]).includes(item.id);
    const on=equipped===item.id;
    const canBuy=state.coins>=item.price;
    const action=kind==='note'?'data-note-action':'data-celebration-action';
    return `<article class="skin-card"><div class="skin-title"><span>${item.emoji}</span><b>${clean(item.name)}</b></div><p>${clean(item.desc)}</p><p class="skin-requirement">${owned?'✓ Ya es tuya':'Se compra con monedas'}</p><button class="btn ${on?'secondary':''}" ${action}="${item.id}" ${(!owned&&!canBuy)?'disabled':''}>${on?'✓ EQUIPADA':owned?'EQUIPAR':`${coinIcon(14)}<span>${item.price} · COMPRAR</span>`}</button></article>`;
  }
  function celebrationEmoji(){
    const item=CELEBRATIONS.find(entry=>entry.id===state.equippedCelebration);
    return item?item.emoji:'🎉';
  }
  function shop(){return `${heading('Tienda de Sonata','Compra aspectos con monedas ganadas jugando.',coinPill())}
    <div class="path-intro"><div><div class="eyebrow">PERSONALIZA TU PIANO</div><h2>¡Dale estilo a tu música!</h2><p>Las skins cambian el aspecto del teclado de práctica. No afectan a los aciertos ni desbloquean contenido Premium. Gana 40 monedas por el primer ejercicio completado de cada día.</p></div><span class="big-note">🛍️</span></div>
    <div class="skin-grid">${SKINS.map(s=>{const owned=state.ownedSkins.includes(s.id),equipped=state.equippedSkin===s.id,daysNeeded=s.days||0,daysLeft=Math.max(0,daysNeeded-practiceDayCount()),canBuy=state.coins>=s.price&&daysLeft===0;return `<article class="skin-card"><div class="skin-title"><span>${s.emoji}</span><b>${clean(s.name)}</b></div>${skinPreview(s)}<p>${clean(s.desc)}</p><p class="skin-requirement">${!owned&&daysLeft?`🔒 Faltan ${daysLeft} días de práctica`:owned?'✓ Ya es tuya':`Disponible desde ${daysNeeded} días de práctica`}</p><button class="btn ${equipped?'secondary':''}" data-skin-action="${s.id}" ${(!owned&&!canBuy)?'disabled':''}>${equipped?'✓ EQUIPADA':owned?'EQUIPAR':`${coinIcon(14)}<span>${daysLeft?`${s.price} · ${daysNeeded} DÍAS`:`${s.price} · COMPRAR`}</span>`}</button></article>`}).join('')}</div>
    ${section('Notas del pentagrama')}<p>Cambia cómo se ven las notas. Se compran con monedas de la práctica y de los cofres.</p>
    <div class="skin-grid">${NOTE_LOOKS.map(item=>cosmeticCard(item, state.ownedNoteSkins, state.equippedNote, 'note')).join('')}</div>
    ${section('Festejo al terminar')}<p>Elige el festejo que aparece al terminar un ejercicio.</p>
    <div class="skin-grid">${CELEBRATIONS.map(item=>cosmeticCard(item, state.ownedCelebrations, state.equippedCelebration, 'celebration')).join('')}</div>
    ${section('Insignias de logros')}<p class="achievement-intro">Desbloquea medallas por aprender. Elige una insignia conseguida para mostrarla en tu avatar.</p>${achievementCards()}
    <p class="footer-note">Las monedas son ficticias, salen de la práctica y de los cofres, y no se compran con dinero real. Cada perfil guarda sus objetos en este dispositivo.</p>`}
  function achievementCards(){
    const earned=ACHIEVEMENTS.filter(a=>a.earned()).length;
    return `<div class="achievement-summary">🏅 ${earned} de ${ACHIEVEMENTS.length} insignias desbloqueadas · Se ganan jugando y no cuestan monedas.</div>
      <div class="achievement-grid">${ACHIEVEMENTS.map(a=>{
        const unlocked=a.earned(),equipped=unlocked&&state.equippedBadge===a.id;
        return `<article class="achievement-card ${unlocked?'earned':'unearned'}"><div class="achievement-icon">${unlocked?a.icon:'🔒'}</div>
          <b>${clean(a.name)}</b><p>${clean(a.detail)}</p>
          <button class="btn ${equipped?'secondary':''}" data-badge-equip="${a.id}" ${unlocked?'':'disabled'}>${equipped?'✓ EN TU PERFIL':unlocked?'MOSTRAR EN PERFIL':'POR CONSEGUIR'}</button></article>`;
      }).join('')}</div>`;
  }
  function dayKeyShift(days){
    const d=new Date();
    d.setDate(d.getDate()+days);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function weeklyReportCard(){
    const report=Music.weekReport(state, dailyKey());
    if(!report.minutes && !report.sessions) return `<section class="plan-card"><div class="eyebrow">ESTA SEMANA</div><h2>Informe semanal</h2><p>Todavía no hay práctica esta semana. Termina un ejercicio y el informe se llena.</p></section>`;
    const accuracy=report.accuracy==null?'—':`${report.accuracy}%`;
    return `<section class="plan-card"><div class="eyebrow">ESTA SEMANA</div><h2>Informe semanal</h2><p><strong>${report.minutes}</strong> <span>minutos esta semana</span> · <strong>${report.sessions}</strong> <span>sesiones esta semana</span> · <span>Precisión</span> <strong>${accuracy}</strong></p><p>Del ${report.start} al ${report.end}.</p></section>`;
  }
  function skillRadar(){
    const scores=Music.skillScores(state);
    const order=['reading','rhythm','accuracy','technique'];
    const labels={reading:'Lectura', rhythm:'Ritmo', accuracy:'Precisión', technique:'Técnica'};
    const cx=120, cy=108, radius=68;
    const angles=[-Math.PI/2, 0, Math.PI/2, Math.PI];
    const point=(index, scale)=>{
      const angle=angles[index];
      return [cx+Math.cos(angle)*radius*scale, cy+Math.sin(angle)*radius*scale];
    };
    const ring=scale=>order.map((_,index)=>point(index, scale).map(n=>n.toFixed(1)).join(',')).join(' ');
    const shape=order.map((key,index)=>point(index, Math.max(0.06, (scores[key]||0)/100)).map(n=>n.toFixed(1)).join(',')).join(' ');
    const names=order.map((key,index)=>{
      const [x,y]=point(index, 1.28);
      return `<text x="${x.toFixed(1)}" y="${(y-6).toFixed(1)}" text-anchor="middle" font-size="11" fill="#365b75">${labels[key]}</text><text x="${x.toFixed(1)}" y="${(y+8).toFixed(1)}" text-anchor="middle" font-size="11" fill="#1686d9">${scores[key]}</text>`;
    }).join('');
    return `<div class="chart-block"><b>Radar de habilidades</b><svg class="skill-radar" viewBox="0 0 240 220" role="img" aria-label="Radar de lectura, ritmo, precisión y técnica"><polygon points="${ring(1)}" fill="none" stroke="#d5e4ef" stroke-width="1"/><polygon points="${ring(0.5)}" fill="none" stroke="#d5e4ef" stroke-width="1"/><polygon points="${shape}" fill="#1686d933" stroke="#1686d9" stroke-width="2"/>${names}</svg></div>`;
  }
  function milestoneList(){
    const minutes=Music.practiceMinutes(state.practiceLog,'2000-01-01','9999-12-31');
    const items=[
      {name:'Primer minuto', now:state.welcomeDone||completedCount()?1:0, goal:1},
      {name:'Diez lecciones', now:completedCount(), goal:10},
      {name:'Una hora de práctica', now:minutes, goal:60},
      {name:'Racha de siete días', now:state.streak||0, goal:7},
      {name:'Cinco canciones', now:Object.keys(state.songScores||{}).length, goal:5},
      {name:'Tres ejercicios de técnica', now:Object.keys(state.gym||{}).length, goal:3}
    ];
    const rows=items.map(item=>{
      const shown=Math.min(item.goal, item.now);
      const pct=Math.min(100, Math.round(shown/item.goal*100));
      return `<article class="lesson-row ${shown>=item.goal?'completed':''}"><div class="lesson-copy"><b>${item.name}</b><small><span>${shown} de ${item.goal}</span></small><div class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${item.goal}" aria-valuenow="${shown}"><span style="width:${pct}%"></span></div></div></article>`;
    }).join('');
    return `<div class="chart-block"><b>Hitos</b><div class="lesson-list">${rows}</div></div>`;
  }
  function minutesChart(days){
    const values=[];
    for(let i=days-1;i>=0;i--){
      const key=dayKeyShift(-i);
      values.push((state.practiceLog[key]||0)/60000);
    }
    const max=Math.max(5,...values);
    const w=320,h=110,gap=days>14?2:4;
    const bw=Math.max(2,(w-gap*values.length)/values.length);
    const bars=values.map((min,i)=>{
      const bh=Math.max(0,Math.round((min/max)*(h-8)));
      return `<rect x="${(i*(bw+gap)).toFixed(2)}" y="${h-bh}" width="${bw.toFixed(2)}" height="${bh}" rx="2" fill="${min>0?'#1686d9':'#d5e4ef'}"/>`;
    }).join('');
    return `<div class="chart-block"><b>Minutos de práctica</b><svg class="stats-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Minutos practicados">${bars}</svg></div>`;
  }
  function trendChart(){
    const rows=(state.sessionHistory||[]).slice(-12);
    if(!rows.length) return '<p>Todavía no hay una tendencia de precisión. Termina un ejercicio para verla.</p>';
    const w=320,h=90;
    const step=rows.length===1?0:w/(rows.length-1);
    const line=key=>{
      let path='',drawing=false;
      rows.forEach((row,i)=>{
        const value=row[key];
        if(typeof value!=='number'){drawing=false;return;}
        const x=(i*step).toFixed(1);
        const y=(h-8-(value/100)*(h-16)).toFixed(1);
        path+=`${drawing?'L':'M'} ${x} ${y} `;
        drawing=true;
      });
      return path;
    };
    return `<div class="chart-block"><b>Precisión y ritmo</b><svg class="stats-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tendencia de precisión y ritmo"><path d="${line('accuracy')}" fill="none" stroke="#1686d9" stroke-width="3"/><path d="${line('rhythm')}" fill="none" stroke="#1f9d6a" stroke-width="3"/></svg><small>Azul: precisión. Verde: ritmo. Las sesiones sin ritmo no dibujan el verde.</small></div>`;
  }
  function missedList(){
    const rows=Object.entries(state.missedNotes||{}).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
    if(!rows.length) return '<p>Notas que más fallas: ninguna todavía.</p>';
    return `<div class="chart-block"><b>Notas que más fallas</b><ul class="missed-list">${rows.map(([name,count])=>`<li><span>${prettyName(name)}</span><b>${count}</b></li>`).join('')}</ul></div>`;
  }
  let draftAvatar='🎹';
  function adoptProfile(id, options){
    coachIntent='';
    if(!state.library||!state.library[id]) return;
    if(!options||!options.skipSync) syncLibrary();
    const roster=state.roster, library=state.library;
    const next=settleWelcome(hydrateLearner(library[id]||{}));
    next.activeProfile=id;
    next.roster=roster;
    next.library=library;
    state=next;
    // Adopted profiles may come from older snapshots where welcomeDone wasn't migrated.
    // If a profile already has progress, it shouldn't re-show the welcome lesson.
    if(!state.welcomeDone && ((state.xp||0)>0 || Object.keys(state.completed||{}).length>0)) state.welcomeDone=true;
    save();
    refreshEntitlement();
    applyMicChoice();
    hideMicOverlay();
    if(state.micChoice!=='granted' && (micStream||micOpening)) stopMicrophoneOnly();
    paintMicStatus();
  }
  function familyStats(snap){
    const lessons=LESSONS.filter(lesson=>snap.completed&&snap.completed[lesson.id]).length;
    const minutes=Music.practiceMinutes(snap.practiceLog||{}, '2000-01-01', '9999-12-31');
    const weak=Object.entries(snap.missedNotes||{}).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1]).slice(0,3);
    return {lessons, minutes, weak, xp:Number(snap.xp)||0, streak:Number(snap.streak)||0, songs:Object.keys(snap.songScores||{}).length};
  }
  function reportText(){
    syncLibrary();
    return (state.roster||[]).map(person=>{
      const stats=familyStats(state.library[person.id]||{});
      const weak=stats.weak.length?stats.weak.map(([name,count])=>`${textOf(noteName(name))} (${count})`).join(', '):textOf('Ninguna por ahora.');
      return `${person.avatar} ${person.name}\n${stats.xp} XP · ${stats.lessons} ${textOf('lecciones completas')} · ${stats.songs} ${textOf('canciones terminadas')}\n${stats.minutes} ${textOf('Minutos de práctica')} · ${textOf('Racha')} ${stats.streak}\n${textOf('Notas que más fallas')}: ${weak}`;
    }).join('\n\n');
  }
  function profileSwitcher(){
    const people=(state.roster||[]).map(person=>{
      const on=person.id===state.activeProfile;
      return `<button class="profile-chip ${on?'selected':''}" data-profile="${person.id}" aria-pressed="${on?'true':'false'}"><span aria-hidden="true">${person.avatar}</span><span data-i18n-skip>${clean(person.name)}</span></button>`;
    }).join('');
    const avatars=Music.PROFILE_AVATARS.map(icon=>`<button type="button" class="avatar-choice ${draftAvatar===icon?'selected':''}" data-new-avatar="${icon}" aria-label="${icon}" aria-pressed="${draftAvatar===icon?'true':'false'}">${icon}</button>`).join('');
    return `<div class="profile-card"><h2><span aria-hidden="true">👨‍👩‍👧‍👦</span> Perfiles</h2><p>Cada persona guarda su propio progreso en este dispositivo.</p><div class="profile-row">${people}</div><form id="profileForm" class="profile-form"><label class="cents-label" for="profileName">Nombre del perfil</label><input id="profileName" maxlength="24" required placeholder="Nombre" aria-label="Nombre del perfil"><div class="avatar-row" role="group" aria-label="Elige un avatar">${avatars}</div><button class="btn" type="submit">AÑADIR PERFIL</button></form><p><button class="btn secondary" data-nav="family">INFORME FAMILIAR</button></p></div><div class="profile-card"><h2><span aria-hidden="true">🎼</span> Nombres de las notas</h2><label class="cents-label" for="noteNames">Cómo se nombran las teclas</label><select id="noteNames"><option value="solfege" ${state.noteNames!=='letter'?'selected':''}>Do, Re, Mi</option><option value="letter" ${state.noteNames==='letter'?'selected':''}>C, D, E</option></select></div>`;
  }
  function familyPage(){
    syncLibrary();
    const cards=(state.roster||[]).map(person=>{
      const stats=familyStats(state.library[person.id]||{});
      const weakText=stats.weak.length?stats.weak.map(([name,count])=>`<span>${clean(noteName(name))}</span> (${count})`).join(', '):'<span>Ninguna por ahora.</span>';
      const remove=state.roster.length>1?`<button class="btn ghost no-print" data-delete-profile="${person.id}">QUITAR</button>`:'';
      return `<article class="family-report"><h2><span aria-hidden="true">${person.avatar}</span> <span data-i18n-skip>${clean(person.name)}</span></h2><p><strong>${stats.xp}</strong> XP · <strong>${stats.lessons}</strong> <span>lecciones completas</span> · <strong>${stats.songs}</strong> <span>canciones terminadas</span></p><p><strong>${stats.minutes}</strong> <span>Minutos de práctica</span> · <span>Racha</span> <strong>${stats.streak}</strong></p><p><span>Notas que más fallas</span>: ${weakText}</p>${remove}</article>`;
    }).join('');
    return `${heading('Informe familiar','Progreso de cada perfil en este dispositivo.')}<div class="no-print report-actions"><button class="btn" id="printReport">IMPRIMIR INFORME</button><button class="btn secondary" id="shareReport">COMPARTIR INFORME</button></div>${cards}<p class="footer-note">Progreso guardado solo en este dispositivo.</p>`;
  }
  function practicePage(){
    const devices=midiAccess?[...midiAccess.inputs.values()]:[];
    const options=devices.map(input=>`<option value="${clean(input.id)}" ${state.midiId===input.id?'selected':''}>${clean(input.name||'Piano MIDI')}</option>`).join('');
    const deviceLabel=midiInput?(midiInput.name||'Piano MIDI'):'Sin piano MIDI';
    const size=state.fontSize==='lg'||state.fontSize==='xl'?state.fontSize:'md';
    return `${heading('Ajustes de práctica','Todo el ritmo, la latencia y el piano MIDI en una sola página.')}
      <section class="plan-card"><div class="eyebrow">COMODIDAD</div><h2>Leer y oír con calma</h2>
        <label class="cents-label" for="fontSize">Tamaño del texto</label>
        <select id="fontSize" aria-label="Tamaño del texto"><option value="md" ${size==='md'?'selected':''}>Normal</option><option value="lg" ${size==='lg'?'selected':''}>Grande</option><option value="xl" ${size==='xl'?'selected':''}>Muy grande</option></select>
        <label class="debug-label"><input id="contrastOn" type="checkbox" ${state.contrast?'checked':''}><span>Contraste alto</span></label>
        <label class="debug-label"><input id="quietFx" type="checkbox" ${state.quietFx?'checked':''}><span>Reducir efectos de sonido</span></label>
        <p>Los clics del metrónomo se callan. Las notas de la lección siguen sonando.</p>
        <label class="debug-label"><input id="leftHand" type="checkbox" ${state.leftHand?'checked':''}><span>Teclado para la mano izquierda</span></label>
        <p>El Do queda a la derecha y el botón de la mano izquierda también.</p>
      </section>
      <section class="plan-card"><div class="eyebrow">RITMO</div><h2>Cómo avanza la lección</h2>
        <label class="debug-label"><input id="waitMode" type="checkbox" ${state.waitMode?'checked':''}><span>Modo espera</span></label>
        <p>El ejercicio no avanza hasta la nota correcta y no marca tarde por esperar.</p>
        <label class="cents-label">Tempo <b id="tempoReadProfile">${state.tempoScale}</b>%</label><input id="tempoScaleProfile" type="range" min="50" max="100" step="5" value="${state.tempoScale}" aria-label="Tempo">
        <label class="cents-label">BPM <b id="bpmRead">${state.bpm}</b></label><input id="bpmRange" type="range" min="40" max="160" step="1" value="${state.bpm}" aria-label="BPM">
        <label class="debug-label"><input id="metroClick" type="checkbox" ${state.metroClick?'checked':''}><span>Clic</span></label>
        <label class="debug-label"><input id="rhythmOff" type="checkbox" ${state.rhythmOff?'checked':''}><span>Practicar sin ritmo</span></label>
        <label class="debug-label"><input id="loopAuto" type="checkbox" ${state.loopAutoTempo?'checked':''}><span>+5% al acertar el fragmento</span></label>
      </section>
      <section class="plan-card"><div class="eyebrow">AURICULARES</div><h2>Latencia de auriculares</h2>
        <p>Si el sonido llega tarde por Bluetooth, Sonata adelanta tu toque para no marcarlo tarde.</p>
        <label class="cents-label">Compensación <b id="latencyRead">${state.latencyMs||0}</b> ms</label>
        <input id="latencyRange" type="range" min="0" max="250" step="10" value="${state.latencyMs||0}" aria-label="Latencia en milisegundos">
        <button class="btn" id="measureLatency">MEDIR CON AURICULARES</button>
        <button class="btn secondary" id="latencyTap" hidden>TOCA EL PULSO</button>
      </section>
      <section class="plan-card"><div class="eyebrow">MIDI</div><h2>Piano MIDI</h2>
        <p>Elige el teclado conectado. El pedal de sustain se muestra cuando lo pisas.</p>
        <button class="btn" id="enableMidi">CONECTAR MIDI</button>
        <label class="cents-label">Dispositivo</label>
        <select id="midiDevice" aria-label="Piano MIDI">${options||`<option value="">Sin piano MIDI</option>`}</select>
        <p id="pedalState">${sustainDown?'Pedal pulsado':'Pedal suelto'}</p>
        <p id="midiDeviceName">${clean(deviceLabel)}</p>
      </section>
      <section class="plan-card"><div class="eyebrow">MICRÓFONO</div><h2>Afinación</h2>
        <label class="cents-label"><span>Tolerancia</span> <b id="centsRead">${state.centsTolerance||45}</b> cents</label>
        <input id="centsTolerance" type="range" min="20" max="80" step="5" value="${state.centsTolerance||45}" aria-label="Tolerancia en cents">
        <label class="debug-label"><input id="micDebug" type="checkbox" ${state.micDebug?'checked':''}><span>Mostrar frecuencia y confianza</span></label>
      </section>
      <button class="btn ghost" data-nav="profile">Volver al perfil</button>`;
  }
  function profile(){
    const facts=paymentsOn()?Music.billingFacts(window.SONATA_CONFIG, new Date()):null;
    const billing=facts?`<div class="profile-card"><h2>Suscripción</h2><p>${facts.summary}</p><p>${facts.cancel}</p>${cancelButton()}</div>`:'';
    const footer=accountsOn()||paymentsOn()?'El progreso de práctica se guarda en este navegador. La suscripción, si la activas, va con tu cuenta.':'MVP de evaluación. Sin cuentas verificadas, pagos operativos ni sincronización entre dispositivos.';
    return `${heading('Tu perfil','Tu progreso y los ajustes de Sonata.')}${profileSwitcher()}${billing}${accountCard()}
      <div class="profile-card" id="statsCard"><h2>📊 Tus estadísticas</h2><p><strong>${completedCount()}</strong> <span>lecciones completas</span> · <strong>${state.xp}</strong> XP · <strong>${state.coins}</strong> ${coinIcon(14)} <span>monedas</span> · <strong>${Object.keys(state.songScores).length}</strong> <span>canciones terminadas</span></p>
        ${weeklyReportCard()}
        ${skillRadar()}
        ${milestoneList()}
        ${minutesChart(statsSpan)}
        <div class="stats-switch"><button class="btn ${statsSpan===7?'':'secondary'}" data-stats-span="7">Últimos 7 días</button><button class="btn ${statsSpan===30?'':'secondary'}" data-stats-span="30">Últimos 30 días</button></div>
        ${trendChart()}
        ${missedList()}
        <p>Racha de práctica: <strong>${state.streak}</strong> <span>${state.streak===1?'día':'días'}</span>. <span>${state.streakFreezeReady?'La congelación está lista.':'La congelación se usó y vuelve al practicar.'}</span></p>
        <p><span>Congelaciones compradas:</span> <strong>${state.freezeTokens||0}</strong>. <span>Cada una cuesta 60 monedas y cubre un día que falte.</span></p>
        <button class="btn secondary" id="buyFreeze" ${(state.coins||0)<60||(state.freezeTokens||0)>=5?'disabled':''}>${coinIcon(14)}<span>60 · COMPRAR CONGELACIÓN</span></button>
        <label class="debug-label"><input id="streakFreeze" type="checkbox" ${state.streakFreeze?'checked':''}><span>Usar una congelación si falta un día</span></label>
        <p>Objetivo diario</p>
        <div class="stats-switch">${[5,10,15].map(min=>`<button class="btn ${state.dailyGoal===min?'':'secondary'}" data-goal="${min}">${min} min</button>`).join('')}</div>
        <label class="debug-label"><input id="chestGate" type="checkbox" ${state.dailyChestGate?'checked':''}><span>Pedir un ejercicio para el cofre diario</span></label>
        <button class="btn secondary" data-nav="path">VER CAMINO MUSICAL</button> <button class="btn secondary" data-nav="shop">🛍️ TIENDA DE SKINS</button> <button class="btn secondary" data-nav="missions">🎯 Misiones</button></div>
      <div class="profile-card"><h2>🏅 Tus insignias</h2><p>Elige una insignia ganada para lucirla en tu perfil.</p>${achievementCards()}</div>
      <div class="profile-card"><h2>🔔 Recordatorio</h2><label class="debug-label"><input id="reminderToggle" type="checkbox" ${state.reminders?'checked':''}><span>Avisarme por la tarde</span></label><p>Si todavía no has practicado, Sonata puede mostrar un aviso local después de las 16:00. No sale de este dispositivo.</p></div>
      <div class="profile-card"><h2>🥁 Ritmo</h2><label class="debug-label"><input id="waitMode" type="checkbox" ${state.waitMode?'checked':''}><span>Modo espera</span></label><p>El ejercicio no avanza hasta la nota correcta y no marca tarde por esperar. Es el modo para empezar.</p><label class="cents-label">Tempo <b id="tempoReadProfile">${state.tempoScale}</b>%</label><input id="tempoScaleProfile" type="range" min="50" max="100" step="5" value="${state.tempoScale}" aria-label="Tempo"><label class="debug-label"><input id="loopAuto" type="checkbox" ${state.loopAutoTempo?'checked':''}><span>+5% al acertar el fragmento</span></label><label class="debug-label"><input id="rhythmOff" type="checkbox" ${state.rhythmOff?'checked':''}><span>Practicar sin ritmo</span></label><p>Si lo activas, las lecciones no puntúan si llegas pronto o tarde. El metrónomo se apaga.</p><button class="btn" data-nav="practice">AJUSTES DE PRÁCTICA</button> <button class="btn secondary" data-nav="diagnose">DIAGNÓSTICO DEL MICRÓFONO</button></div>
      <div class="profile-card"><h2>🎤 Micrófono</h2><p>Tolerancia de afinación. Un valor más alto acepta pianos un poco desafinados.</p><label class="cents-label"><span>Tolerancia</span> <b id="centsRead">${state.centsTolerance||45}</b> cents</label><input id="centsTolerance" type="range" min="20" max="80" step="5" value="${state.centsTolerance||45}" aria-label="Tolerancia en cents"><label class="debug-label"><input id="micDebug" type="checkbox" ${state.micDebug?'checked':''}><span>Mostrar frecuencia y confianza</span></label></div>
      <div class="profile-card"><h2>⚙️ Pruebas</h2><p>Se guardan tus datos con el almacenamiento de este navegador. Si borras los datos del sitio, se perderá el progreso.</p><button class="btn ghost" id="resetProgress">BORRAR PROGRESO DE PRUEBA</button></div>
      <p class="footer-note">${footer} <a href="./index.html?site=1">Acerca de Sonata</a></p>`}
  // Capa de plataforma (platform.js). Sin ella, o en la web, todo se comporta como siempre.
  function plat(){return window.SonataPlatform||null;}
  function nativeApp(){const P=plat();return !!(P&&P.isNative());}
  function storeBilling(){const P=plat();return !!(P&&P.billing.storeManaged());}
  function webCheckoutAllowed(){const P=plat();return !P||P.billing.allowsWebCheckout();}
  function paymentsOn(){
    const cfg=window.SONATA_CONFIG;
    return !!(cfg&&cfg.payments===true);
  }
  function accountsOn(){
    const cfg=window.SONATA_CONFIG;
    return !!(cfg&&cfg.accounts===true&&cfg.supabaseUrl&&cfg.supabaseAnonKey);
  }
  function authStorageKey(){
    const cfg=window.SONATA_CONFIG||{};
    const match=String(cfg.supabaseUrl||'').match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/i);
    return match?`sb-${match[1]}-auth-token`:'';
  }
  function readAuthSession(){
    try{
      const key=authStorageKey();
      if(!key) return null;
      const raw=JSON.parse(localStorage.getItem(key)||'null');
      if(!raw||!raw.access_token) return null;
      const exp=expiresAtMs(raw);
      if(exp&&exp<=Date.now()) return null;
      return raw;
    }catch(e){return null;}
  }
  function sessionEmail(session){
    try{
      const part=String(session.access_token||'').split('.')[1]||'';
      const json=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));
      return String(json.email||'').replace(/[<>]/g,'').slice(0,120);
    }catch(e){return '';}
  }
  const OAUTH_PENDING_KEY='sonata_oauth_pending';
  function oauthPending(){try{return sessionStorage.getItem(OAUTH_PENDING_KEY)||'';}catch(e){return '';}}
  function clearOauthPending(){try{sessionStorage.removeItem(OAUTH_PENDING_KEY);}catch(e){}}
  // Retorno de Supabase Auth (enlace mágico o Google): mismo formato #access_token=…&refresh_token=…&expires_at=…
  function captureAuthHash(link){
    if(!accountsOn()) return null;
    const OAuth=window.SonataOAuth;
    if(!OAuth) return null;
    const fromLink=!!(link&&typeof link==='object');
    const result=fromLink?OAuth.parseAuthReturn(link.hash||'', link.search||''):OAuth.parseAuthReturn(location.hash, location.search);
    if(!result) return null;
    const viaGoogle=oauthPending()==='google';
    clearOauthPending();
    // Los tokens salen de la barra de direcciones antes de hacer nada más (el deep link nativo no pasa por ella).
    if(!fromLink) history.replaceState(null,'',OAuth.sanitizedUrl(location.pathname, location.search));
    if(result.type==='error'){
      setTimeout(()=>toast(OAuth.errorMessage(result, viaGoogle),false,7000),300);
      return null;
    }
    const key=authStorageKey();
    if(!key) return null;
    localStorage.setItem(key, JSON.stringify(result.session));
    try{localStorage.setItem(CLAIM_KEY,'1');}catch(e){}
    if(viaGoogle) setTimeout(()=>toast(OAuth.MESSAGES.success),300);
    return result.session;
  }
  // Guarda el usuario (id, email, metadatos) junto a la sesión, igual que el resto de inicios de sesión.
  async function loadAuthUser(session){
    if(!session||!session.access_token) return null;
    const cfg=window.SONATA_CONFIG||{};
    try{
      const res=await fetch(`${String(cfg.supabaseUrl).replace(/\/$/,'')}/auth/v1/user`,{headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${session.access_token}`}});
      if(!res.ok) return null;
      const user=await res.json();
      if(!user||!user.id) return null;
      const key=authStorageKey();
      const current=readAuthRaw();
      if(!key||!current||current.access_token!==session.access_token) return null;
      current.user={id:String(user.id),email:String(user.email||''),user_metadata:user.user_metadata||{},app_metadata:user.app_metadata||{}};
      localStorage.setItem(key, JSON.stringify(current));
      if(user.email&&!state.email){state.email=String(user.email).slice(0,120);save();}
      return current.user;
    }catch(e){return null;}
  }
  // Mismo flujo tras cualquier inicio de sesión: usuario, dispositivo activo (+ logout de los demás), progreso y permisos.
  function afterLogin(session){
    if(!session) return Promise.resolve();
    scheduleSessionRefresh();
    return loadAuthUser(session).finally(()=>pullCloudProgress().then(()=>repaintAfterSessionChange())).finally(()=>refreshEntitlement());
  }
  let nativeGoogleBusy=false;
  async function startNativeGoogleSignIn(){
    const cfg=window.SONATA_CONFIG||{};
    const OAuth=window.SonataOAuth;
    const msg=OAuth?OAuth.MESSAGES:{google:'No se pudo iniciar sesión con Google. Inténtalo de nuevo.',cancelled:'Cancelaste el inicio de sesión con Google.',success:'Sesión iniciada con Google.'};
    if(nativeGoogleBusy||!accountsOn()) return;
    nativeGoogleBusy=true;
    try{
      try{flushCloudProgress();}catch(e){}
      const session=await plat().nativeGoogleSignIn(cfg);
      const key=authStorageKey();
      if(!key||!session) throw new Error('google');
      localStorage.setItem(key, JSON.stringify(session));
      try{localStorage.setItem(CLAIM_KEY,'1');}catch(e){}
      toast(msg.success);
      await afterLogin(session);
    }catch(e){
      toast(e&&e.code==='cancelled'?msg.cancelled:msg.google,false,7000);
    }finally{nativeGoogleBusy=false;}
  }
  function startGoogleSignIn(){
    if(nativeApp()){startNativeGoogleSignIn();return;}
    const cfg=window.SONATA_CONFIG||{};
    const OAuth=window.SonataOAuth;
    const url=OAuth&&accountsOn()?OAuth.authorizeUrl(cfg.supabaseUrl, OAuth.redirectUrl(location)):'';
    if(!url){toast(OAuth?OAuth.MESSAGES.google:'No se pudo iniciar sesión con Google. Inténtalo de nuevo.');return;}
    try{sessionStorage.setItem(OAUTH_PENDING_KEY,'google');}catch(e){}
    try{flushCloudProgress();}catch(e){}
    location.assign(url);
  }
  function googleMark(){
    return `<svg class="google-g" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  }
  function googleButton(){
    return `<button class="google-btn" type="button" id="googleSignIn">${googleMark()}<span>Continuar con Google</span></button><div class="auth-or" role="separator"><span>o</span></div>`;
  }
  // ---- Sesión: renovación automática del token (refresh_token) ----
  const authFlight={promise:null,timer:0,fails:0};
  function expiresAtMs(raw){
    const at=Number(raw&&raw.expires_at);
    if(Number.isFinite(at)&&at>0) return at>1e12?at:at*1000;
    try{
      const part=String(raw&&raw.access_token||'').split('.')[1]||'';
      const exp=Number(JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/'))).exp);
      return Number.isFinite(exp)&&exp>0?exp*1000:0;
    }catch(e){return 0;}
  }
  function readAuthRaw(){
    try{
      const key=authStorageKey();
      if(!key) return null;
      const raw=JSON.parse(localStorage.getItem(key)||'null');
      return raw&&typeof raw==='object'&&(raw.access_token||raw.refresh_token)?raw:null;
    }catch(e){return null;}
  }
  function validToken(raw){
    return raw&&raw.access_token&&expiresAtMs(raw)>Date.now()?raw.access_token:'';
  }
  function repaintAfterSessionChange(){
    try{syncHeader();}catch(e){}
    if(!activity&&['home','profile','rewards','family','songs','path','missions','shop','courses'].includes(route)){
      const keepScroll=window.scrollY;
      navigate(route);
      window.scrollTo({top:keepScroll,behavior:'instant'});
    }
  }
  function dropAuthSession(){
    const key=authStorageKey();
    try{if(key) localStorage.removeItem(key);}catch(e){}
    try{localStorage.removeItem(CLAIM_KEY);}catch(e){}
    clearTimeout(authFlight.timer);
    clearTimeout(cloud.timer);
    cloud.readyUid='';
    cloud.deviceOwned=false;
    if(state.entitlement){state.entitlement=null;save();}
  }
  function scheduleSessionRefresh(){
    clearTimeout(authFlight.timer);
    if(!accountsOn()) return;
    const raw=readAuthRaw();
    if(!raw||!raw.refresh_token) return;
    if(typeof document!=='undefined'&&document.visibilityState==='hidden') return;
    const exp=expiresAtMs(raw);
    if(!exp) return;
    const backoff=authFlight.fails?Math.min(300000,15000*Math.pow(2,Math.min(authFlight.fails,5))):0;
    const delay=Math.min(2147000000,Math.max(5000,backoff,exp-Date.now()-90000));
    authFlight.timer=setTimeout(()=>{
      if(typeof document!=='undefined'&&document.visibilityState==='hidden') return;
      ensureFreshSession(true).catch(()=>{});
    },delay);
  }
  async function doRefresh(raw){
    const cfg=window.SONATA_CONFIG||{};
    const used=raw.refresh_token;
    let res;
    try{
      res=await fetch(`${String(cfg.supabaseUrl).replace(/\/$/,'')}/auth/v1/token?grant_type=refresh_token`,{
        method:'POST',
        headers:{apikey:cfg.supabaseAnonKey,'Content-Type':'application/json'},
        body:JSON.stringify({refresh_token:used})
      });
    }catch(e){authFlight.fails++;scheduleSessionRefresh();return validToken(raw);}
    if(res.status===400||res.status===401){
      // Otra pestaña pudo rotar el token mientras tanto: si es así, se usa el suyo.
      const now=readAuthRaw();
      if(now&&now.refresh_token&&now.refresh_token!==used&&expiresAtMs(now)-Date.now()>5000){scheduleSessionRefresh();return now.access_token;}
      dropAuthSession();
      toast('Sesión cerrada en este dispositivo.');
      repaintAfterSessionChange();
      return '';
    }
    let data=null;
    if(res.ok){try{data=await res.json();}catch(e){data=null;}}
    if(!data||!data.access_token){authFlight.fails++;scheduleSessionRefresh();return validToken(raw);}
    const key=authStorageKey();
    const current=readAuthRaw();
    if(!key||!current) return ''; // se cerró la sesión mientras se renovaba: no se recrea
    const expiresIn=Number(data.expires_in)||3600;
    const at=Number(data.expires_at);
    const next={
      ...current,
      access_token:data.access_token,
      refresh_token:data.refresh_token||used,
      expires_in:expiresIn,
      expires_at:Number.isFinite(at)&&at>0?(at>1e12?Math.floor(at/1000):Math.floor(at)):Math.floor(Date.now()/1000)+expiresIn,
      token_type:data.token_type||current.token_type||'bearer'
    };
    if(data.user&&typeof data.user==='object') next.user=data.user;
    try{localStorage.setItem(key,JSON.stringify(next));}catch(e){}
    authFlight.fails=0;
    scheduleSessionRefresh();
    return next.access_token;
  }
  // Devuelve un access_token válido (renovándolo si caduca en menos de 60 s). Una sola petición a la vez:
  // el refresh_token rota en cada uso, así que dos renovaciones en paralelo invalidarían la sesión.
  function ensureFreshSession(force){
    if(!accountsOn()) return Promise.resolve(accessToken());
    if(authFlight.promise) return authFlight.promise;
    const raw=readAuthRaw();
    if(!raw) return Promise.resolve('');
    const left=expiresAtMs(raw)-Date.now();
    if(!force&&raw.access_token&&left>60000) return Promise.resolve(raw.access_token);
    if(!raw.refresh_token) return Promise.resolve(validToken(raw));
    authFlight.promise=doRefresh(raw).finally(()=>{authFlight.promise=null;});
    return authFlight.promise;
  }
  function freshAccessToken(){
    return accountsOn()?ensureFreshSession():Promise.resolve(accessToken());
  }
  function accountCard(){
    if(!accountsOn()){
      return `<div class="profile-card"><h2>👤 Tu cuenta (modo prueba)</h2><p>Escribe un correo para simular una cuenta. No se envía ningún mensaje ni se verifica la propiedad de la dirección: todavía no hay inicio de sesión real. El correo no desbloquea lecciones ni canciones.</p><form id="emailForm" class="field-row"><input type="email" id="emailInput" required autocomplete="email" placeholder="tu@email.com" value="${clean(state.email)}" aria-label="Correo de cuenta"><button class="btn" type="submit">GUARDAR</button></form><span class="badge">Plan principiante · Gratis</span></div>`;
    }
    const session=readAuthSession();
    const email=session?sessionEmail(session):'';
    const body=session
      ? `<p>Sesión iniciada.</p>${email?`<p data-i18n-skip>${clean(email)}</p>`:''}<p>Tu progreso de práctica se guarda en tu cuenta y se sincroniza entre tus dispositivos. La suscripción usa esta sesión.</p><p>Solo un dispositivo puede tener la cuenta abierta a la vez: si inicias sesión en otro, este se cierra.</p><p>Al cerrar sesión, el progreso se quita de este dispositivo y sigue guardado en tu cuenta.</p><button class="btn secondary" type="button" id="signOut">CERRAR SESIÓN</button><div class="danger-zone"><p>Eliminar la cuenta borra para siempre tu cuenta y el progreso guardado en la nube, y quita el progreso de este dispositivo.</p><button class="btn danger" type="button" id="deleteAccount">Eliminar cuenta</button></div>`
      : `<p>Sin cuenta, el progreso de práctica se queda en este dispositivo. Con una cuenta, se sincroniza entre todos tus dispositivos. Para crearla o suscribirte, te enviamos un enlace de acceso. No hace falta una contraseña.</p>${googleButton()}<form id="emailForm" class="field-row"><input type="email" id="emailInput" required autocomplete="email" placeholder="tu@email.com" value="${clean(state.email)}" aria-label="Correo de cuenta"><button class="btn" type="submit">ENVIAR ENLACE</button></form>`;
    return `<div class="profile-card"><h2>👤 Tu cuenta</h2>${body}<span class="badge">${premiumAccess()?'Premium':'Plan principiante · Gratis'}</span></div>`;
  }
  async function sendMagicLink(email){
    const cfg=window.SONATA_CONFIG||{};
    const redirect=plat()?plat().magicLinkRedirect(location):location.origin+'/app.html';
    try{
      const res=await fetch(`${String(cfg.supabaseUrl).replace(/\/$/,'')}/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`,{
        method:'POST',
        headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${cfg.supabaseAnonKey}`,'Content-Type':'application/json'},
        body:JSON.stringify({email,create_user:true})
      });
      toast(res.ok?'Revisa tu correo y abre el enlace en este dispositivo.':'No se pudo enviar el enlace.');
    }catch(e){toast('No se pudo enviar el enlace.');}
  }
  function cancelButton(){
    if(storeBilling()) return '<button class="btn" id="cancelPremium">GESTIONAR EN GOOGLE PLAY</button>';
    return `<button class="btn" id="cancelPremium" ${state.billingCanceled?'disabled':''}>${state.billingCanceled?'SUSCRIPCIÓN CANCELADA':'CANCELAR SUSCRIPCIÓN'}</button>`;
  }
  function paywall(){
    const facts=paymentsOn()?Music.billingFacts(window.SONATA_CONFIG, new Date()):null;
    if(!facts) return `${heading('Sonata Completo','El siguiente paso de tu camino musical.')}<div class="paywall"><div class="lock">🔐</div><div class="eyebrow">NIVEL INTERMEDIO Y CANCIONES</div><h1>Desbloquea todo Sonata</h1><div class="price">7,99 € / mes</div><p>Premium cuesta 7,99 € al mes o 49,99 € al año. Incluye las lecciones intermedias y todas las canciones de esta versión.</p><button class="btn" id="fakeCheckout">COMPRA NO DISPONIBLE EN EL MVP</button><p class="small-print">No se realiza ningún cobro. Antes de vender habrá que integrar pagos reales y verificar permisos en un servidor.</p></div>`;
    return `${heading('Sonata Completo','El siguiente paso de tu camino musical.')}<div class="paywall"><div class="lock">🔐</div><div class="eyebrow">NIVEL INTERMEDIO Y CANCIONES</div><h1>Desbloquea todo Sonata</h1><div class="price">${facts.month} / mes</div><p>${facts.summary}</p><p>${facts.cancel}</p>${cancelButton()}<p class="small-print">El plan mensual no tiene prueba. El plan anual son ${facts.year}. Cancelar es un toque en Perfil o en este botón.</p></div>`;
  }
  // Panel oscuro del pago: la cabecera ("Facturación anual/mensual") ya se imprime encima, así que aquí no se repite.
  function payPanelLeft({yearly,trial,offer,days,remind}){
    if(yearly&&trial) return `<p class="pay-kicker"><span>7 días gratis, después</span></p><p class="pay-now"><strong data-i18n-skip>${clean(offer.perMonth)}</strong> <span>/mes</span></p><p>Se renueva por ${clean(offer.year)}.</p><hr><h3>Así funciona tu prueba gratis</h3><ol class="pay-time"><li><b>Hoy</b><span>Sin cargos</span></li><li><b>Día ${remind}</b><span>Recibes un recordatorio</span></li><li><b>Día ${days}</b><span>Pagas ${clean(offer.year)}</span></li></ol>`;
    if(yearly) return `<p class="pay-now">Hoy pagas ${clean(offer.year)}.</p><p>Se renueva cada año.</p>`;
    return `<p class="pay-now">Hoy pagas ${clean(offer.month)}.</p><p>Se renueva cada mes.</p>`;
  }
  function paymentsOffer(){
    const cfg=window.SONATA_CONFIG;
    if(!cfg||cfg.payments!==true) return null;
    return Music.premiumOffer(cfg, navigator.language||document.documentElement.lang||'es');
  }
  function trialAvailable(){return !(state.entitlement&&state.entitlement.trialUsed);}
  function offerName(){
    const survey=state.survey;
    const raw=survey&&survey.name?String(survey.name):'';
    return raw.replace(/[<>]/g,'').trim().slice(0,30);
  }
  function premiumButtonLabel(){return paymentsOffer()?'SONATA PREMIUM':'SONATA COMPLETO · 7,99 € / mes';}
  function finishFunnelFree(){
    state.funnelDone=true;
    offerFromFunnel=false;
    save();
    closeOffer();
    if(state.micChoice==='unknown') showOnboarding();
    if(route!=='home') navigate('home');
  }
  function openPremiumFlow(){
    offerFromFunnel=needsFunnel();
    // App nativa: nunca Stripe ni pago web. La suscripción va por la tienda (Fase 2: Google Play Billing).
    if(storeBilling()){
      offerStep='store';
      renderOffer();
      return;
    }
    if(!paymentsOffer()){
      if(offerFromFunnel) finishFunnelFree();
      else navigate('premium');
      return;
    }
    offerPlan='year';
    offerStep=trialAvailable()?'gift':'close';
    renderOffer();
  }
  function closeOffer(){
    destroyPayment();
    offerStep='';
    const overlay=document.getElementById('offerOverlay');
    if(overlay){overlay.hidden=true;overlay.innerHTML='';overlay.setAttribute('aria-hidden','true');}
    document.body.classList.remove('offer-open');
  }
  function destroyPayment(){
    if(stripePayment){try{stripePayment.unmount();}catch(e){}}
    stripePayment=null;stripeElements=null;payComplete=false;payBusy=false;
  }
  function giftArt(){
    return `<svg class="offer-art" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="#fff4d6"/><rect x="16" y="32" width="40" height="26" rx="4" fill="#e2a51a" stroke="#8a6410" stroke-width="2"/><path d="M18 32h36v8H18z" fill="#f4c14d"/><rect x="32" y="28" width="8" height="30" fill="#fff6d8"/><path d="M36 32c-8-14-18-8-14 0h14zm0 0c8-14 18-8 14 0H36z" fill="#f08a12"/></svg>`;
  }
  function envelopeArt(){
    return `<svg class="offer-art" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="#fff1e4"/><rect x="14" y="24" width="44" height="30" rx="4" fill="#fff" stroke="#e07a2f" stroke-width="2"/><path d="M16 26l20 16L56 26" fill="none" stroke="#f08a12" stroke-width="2"/></svg>`;
  }
  function pianoGiftArt(){
    return `<svg class="offer-art" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="#fff4d6"/><rect x="18" y="30" width="36" height="24" rx="3" fill="#e2a51a" stroke="#8a6410"/><path d="M22 30c0-8 6-12 14-12s14 4 14 12" fill="none" stroke="#f08a12" stroke-width="3"/><rect x="24" y="38" width="24" height="10" rx="1" fill="#fff"/><path d="M28 38v6M32 38v6M40 38v6M44 38v6" stroke="#24384a" stroke-width="2"/></svg>`;
  }
  function storeOfferCard(){
    const freeBtn=offerFromFunnel?'<button class="offer-later" type="button" data-offer="free">Seguir gratis</button>':'<button class="offer-later" type="button" data-offer="close">Ahora no</button>';
    const manage=premiumAccess()?'<button class="btn offer-next" type="button" data-offer="store-manage">GESTIONAR EN GOOGLE PLAY</button>':'';
    return `<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button>${giftArt()}<h2 id="offerTitle">Sonata Premium en Google Play</h2><p>En Android, las suscripciones a Sonata Premium se gestionan a través de Google Play.</p><p>Muy pronto podrás suscribirte aquí mismo con Google Play. Mientras tanto, puedes seguir practicando gratis.</p><p>Si ya eres Premium, inicia sesión en Perfil con tu cuenta y tu acceso se activará en este dispositivo.</p>${manage}${freeBtn}</div>`;
  }
  function renderOffer(){
    const overlay=document.getElementById('offerOverlay');
    if(offerStep==='store'&&overlay){
      overlay.innerHTML=`<div class="offer-dim">${storeOfferCard()}</div>`;
      overlay.hidden=false;
      overlay.setAttribute('aria-hidden','false');
      document.body.classList.add('offer-open');
      const focus=overlay.querySelector('.offer-next, .offer-later');
      if(focus) focus.focus();
      return;
    }
    if(storeBilling()&&(offerStep==='pay'||offerStep==='plans'||offerStep==='close'||offerStep==='gift'||offerStep==='remind')){offerStep='store';renderOffer();return;}
    const offer=paymentsOffer();
    if(!offer||!overlay||!offerStep){closeOffer();return;}
    const trial=trialAvailable();
    const name=offerName();
    const days=offer.trialDays;
    const remind=offer.reminderDay;
    let card='';
    if(offerStep==='gift'){
      const freeBtn=offerFromFunnel?'<button class="offer-later" type="button" data-offer="free">Seguir gratis</button>':'<button class="offer-later" type="button" data-offer="close">Ahora no</button>';
      card=`<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button>${giftArt()}${name?`<p class="offer-name">${clean(name)},</p>`:''}<h2 id="offerTitle"><span>Prueba Sonata gratis durante</span> <span class="offer-accent">${days} días</span></h2><p>7 días con todo desbloqueado. Después, ${clean(offer.year)} al año o ${clean(offer.month)} al mes. El día ${remind} te avisamos.</p><ul class="offer-benefits"><li>Las 3 unidades y las 91 canciones</li><li>Cursos, oído, ritmo, dos manos, improvisación y compositor</li><li>Sin cuenta para seguir con la unidad 1 y 20 canciones</li></ul><button class="btn offer-next" type="button" data-offer="next">Empezar prueba de ${days} días</button>${freeBtn}</div>`;
    }else if(offerStep==='remind'){
      const before=Math.max(1, days-remind);
      card=`<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button>${envelopeArt()}<h2 id="offerTitle"><span>Te avisaremos</span> <span class="offer-accent">${before} días</span> <span>antes de que termine tu prueba gratis</span></h2><button class="btn offer-next" type="button" data-offer="next">Continuar</button></div>`;
    }else if(offerStep==='close'){
      const lead=trial?`<p class="offer-price"><span>7 días gratis, después</span> <strong data-i18n-skip>${clean(offer.year)}</strong> <span>al año</span> (<span data-i18n-skip>${clean(offer.perMonth)}</span><span>/mes</span>). <span>Cancela cuando quieras.</span></p>`:`<p class="offer-price"><strong data-i18n-skip>${clean(offer.year)}</strong> <span>al año</span> (<span data-i18n-skip>${clean(offer.perMonth)}</span><span>/mes</span>). <span>Cancela cuando quieras.</span></p>`;
      const cta=trial?`Empezar prueba gratis de ${days} días`:'Suscribirme';
      const freeBtn=offerFromFunnel?'<button class="offer-later" type="button" data-offer="free">Seguir gratis</button>':'';
      card=`<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button>${pianoGiftArt()}<h2 id="offerTitle">Empieza <span class="offer-accent">hoy</span> a tocar las canciones que te gustan</h2>${lead}<button class="btn offer-next" type="button" data-offer="checkout" data-plan="year">${cta}</button><button class="offer-link" type="button" data-offer="plans">Ver todas las opciones</button>${freeBtn}</div>`;
    }else if(offerStep==='plans'){
      const yearlyOn=offerPlan!=='month';
      card=`<div class="plan-modal" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><div class="plan-top"><button class="offer-back" type="button" data-offer="back" aria-label="Volver a los planes">‹</button><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button></div><div class="plan-grid"><div class="plan-copy"><h2 id="offerTitle">Desbloquea Sonata Premium</h2><ul class="plan-checks"><li>Acceso a todos los cursos y ejercicios</li><li>Acceso ilimitado a todo el repertorio, de clásica a cine y videojuegos, y contenido exclusivo</li><li>Aprende en todos tus dispositivos</li></ul><p class="plan-trust">Sin anuncios · Cancela cuando quieras</p></div><div class="plan-choices"><button type="button" class="plan-card ${yearlyOn?'is-on':''}" data-offer="pick" data-plan="year"><span class="plan-radio" aria-hidden="true"></span><span><b>Anual</b>${trial?`<i class="plan-pill">Prueba gratis</i>`:''}<small>Ahorra un ${offer.savings} % con la suscripción anual</small></span><span class="plan-money"><b data-i18n-skip>${clean(offer.year)}</b> <span>/ año</span><em><s data-i18n-skip>${clean(offer.month)}</s> <span data-i18n-skip>${clean(offer.perMonth)}</span> <span>/ mes</span></em></span></button><button type="button" class="plan-card ${yearlyOn?'':'is-on'}" data-offer="pick" data-plan="month"><span class="plan-radio" aria-hidden="true"></span><span><b>Mensual</b><small>Flexible, con pago mes a mes</small></span><span class="plan-money"><b data-i18n-skip>${clean(offer.month)}</b> <span>/ mes</span></span></button><button class="btn offer-next" type="button" data-offer="checkout">Siguiente paso</button></div></div></div>`;
    }else if(offerStep==='pay'){
      const yearly=offerPlan!=='month';
      const withTrial=yearly&&trial;
      const title=withTrial?`Empezar prueba gratis de ${days} días`:'Suscribirme';
      const left=payPanelLeft({yearly,trial,offer,days,remind});
      const freeBtn=offerFromFunnel?'<button class="offer-later" type="button" data-offer="free">Seguir gratis</button>':'';
      card=`<div class="pay-modal" role="dialog" aria-modal="true" aria-labelledby="offerTitle"><div class="pay-top"><button class="offer-back" type="button" data-offer="plans" aria-label="Volver a los planes">‹</button><button class="offer-x" type="button" data-offer="close" aria-label="Cerrar oferta">×</button></div><div class="pay-grid"><section class="pay-dark"><div class="pay-brand">♫ <span>Sonata Premium</span></div><p>${yearly?'Facturación anual':'Facturación mensual'}</p>${left}<p class="pay-foot">Puedes cancelar fácilmente cuando quieras</p></section><section class="pay-form"><h2 id="offerTitle" class="sr-only">${title}</h2><div id="paymentElement"></div><p id="payError" class="pay-error" role="alert"></p><p class="pay-mandate">Al suscribirte, autorizas a ${clean(offer.merchant)} a cobrarte según los términos hasta que canceles.</p><button class="btn offer-next" type="button" id="payConfirm" disabled>${title}</button>${freeBtn}</section></div></div>`;
    }else if(offerStep==='done'){
      card=`<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="offerTitle">${giftArt()}<h2 id="offerTitle">¡Bienvenido a Premium!</h2><p>Ya puedes tocar todo el repertorio de esta versión.</p><button class="btn offer-next" type="button" data-offer="close">Continuar</button></div>`;
    }
    overlay.innerHTML=`<div class="offer-dim">${card}</div>`;
    overlay.hidden=false;
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('offer-open');
    const focus=overlay.querySelector('.offer-next, .offer-back');
    if(focus) focus.focus();
  }
  function accessToken(){
    if(accountsOn()){
      const session=readAuthSession();
      return session?session.access_token:'';
    }
    try{
      const key=Object.keys(localStorage).find(name=>name.startsWith('sb-')&&name.endsWith('-auth-token'));
      if(!key) return '';
      const raw=JSON.parse(localStorage.getItem(key)||'null');
      return raw&&raw.access_token||'';
    }catch(e){return '';}
  }
  async function startCheckout(){
    if(!webCheckoutAllowed()){offerStep='store';renderOffer();return;}
    const offer=paymentsOffer();
    const cfg=window.SONATA_CONFIG||{};
    if(!offer){closeOffer();return;}
    const yearly=offerPlan!=='month';
    const trial=yearly&&trialAvailable();
    const priceId=yearly?offer.yearPriceId:offer.monthPriceId;
    if(offer.hosted&&cfg.checkoutUrl){
      try{
        const hostedToken=await freshAccessToken();
        const res=await fetch(cfg.checkoutUrl,{method:'POST',headers:{'Content-Type':'application/json','Authorization':hostedToken?`Bearer ${hostedToken}`:''},body:JSON.stringify({plan:yearly?'year':'month',priceId,trial})});
        const data=await res.json();
        if(data&&data.url){location.href=data.url;return;}
      }catch(e){}
      toast('El pago todavía no está conectado.');
      return;
    }
    destroyPayment();
    offerStep='pay';
    renderOffer();
    const err=document.getElementById('payError');
    if(!cfg.subscriptionUrl||!cfg.stripePublishableKey||!priceId){
      if(err) err.textContent='El pago todavía no está conectado.';
      return;
    }
    const token=await freshAccessToken();
    if(!token){
      if(err) err.textContent=state.email?'Te enviamos un enlace a tu correo para confirmar el pago. Seguir gratis no pide cuenta.':'Inicia sesión en Perfil para suscribirte.';
      if(state.email) sendMagicLink(state.email);
      return;
    }
    try{
      const res=await fetch(cfg.subscriptionUrl,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},body:JSON.stringify({plan:yearly?'year':'month',priceId,trial})});
      const data=await res.json();
      if(res.status===409){if(err) err.textContent='Ya tienes una suscripción.';return;}
      if(!res.ok||!data||!data.clientSecret){if(err) err.textContent=data&&data.error==='auth'?'Inicia sesión para suscribirte.':'El pago todavía no está conectado.';return;}
      payMode=data.type==='payment'?'payment':'setup';
      await loadStripeJs();
      stripeHandle=window.Stripe(cfg.stripePublishableKey);
      stripeElements=stripeHandle.elements({clientSecret:data.clientSecret,appearance:{theme:'stripe',variables:{colorPrimary:'#f08a12'}}});
      stripePayment=stripeElements.create('payment');
      stripePayment.mount('#paymentElement');
      stripePayment.on('change',ev=>{
        payComplete=!!ev.complete;
        const btn=document.getElementById('payConfirm');
        if(btn) btn.disabled=!payComplete||payBusy;
        if(err) err.textContent=ev.error?ev.error.message:'';
      });
    }catch(e){if(err) err.textContent='El pago todavía no está conectado.';}
  }
  function loadStripeJs(){
    // js.stripe.com nunca se carga en la app nativa.
    if(!webCheckoutAllowed()) return Promise.reject(new Error('store-billing'));
    if(window.Stripe) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://js.stripe.com/v3/';
      script.onload=()=>resolve();
      script.onerror=()=>reject(new Error('stripe'));
      document.head.appendChild(script);
    });
  }
  async function confirmCheckout(){
    if(!webCheckoutAllowed()) return;
    if(!stripeHandle||!stripeElements||!payComplete||payBusy) return;
    payBusy=true;
    const btn=document.getElementById('payConfirm');
    if(btn){btn.disabled=true;btn.textContent='Un momento…';}
    const err=document.getElementById('payError');
    const result=payMode==='payment'
      ? await stripeHandle.confirmPayment({elements:stripeElements,redirect:'if_required',confirmParams:{return_url:window.location.href}})
      : await stripeHandle.confirmSetup({elements:stripeElements,redirect:'if_required',confirmParams:{return_url:window.location.href}});
    payBusy=false;
    if(result.error){if(err) err.textContent=result.error.message||'';if(btn) btn.disabled=false;return;}
    const offer=paymentsOffer();
    const yearly=offerPlan!=='month';
    const trial=yearly&&trialAvailable();
    const until=Date.now()+15*60*1000;
    state.entitlement={status:trial?'trialing':'active',plan:yearly?'year':'month',until,trialEnd:trial?until:0,trialUsed:trial||!!(state.entitlement&&state.entitlement.trialUsed)};
    save();
    offerStep='done';
    state.funnelDone=true;
    save();
    renderOffer();
    refreshEntitlement();
  }
  async function refreshEntitlement(){
    const cfg=window.SONATA_CONFIG||{};
    if(cfg.payments!==true||!cfg.supabaseUrl||!cfg.supabaseAnonKey) return;
    const token=await freshAccessToken();
    if(!token){
      if(state.entitlement){state.entitlement=null;save();}
      return;
    }
    try{
      const res=await fetch(`${String(cfg.supabaseUrl).replace(/\/$/,'')}/rest/v1/entitlements?select=status,plan,trial_end,current_period_end`,{
        headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${token}`,Accept:'application/json'}
      });
      if(!res.ok) return;
      const rows=await res.json();
      if(!Array.isArray(rows)) return;
      if(!accessToken()) return; // la sesión se cerró mientras tanto (p. ej. otro dispositivo la reclamó)
      const row=rows[0];
      const pending=state.entitlement&&(state.entitlement.status==='active'||state.entitlement.status==='trialing')&&state.entitlement.until>Date.now()&&state.entitlement.until-Date.now()<16*60*1000;
      if(!row){
        if(!pending&&state.entitlement){state.entitlement=null;save();}
        return;
      }
      if(pending&&(row.status==='incomplete'||row.status==='none'||row.status==='canceled')) return;
      const end=row.status==='trialing'&&row.trial_end?row.trial_end:row.current_period_end;
      const until=Date.parse(end);
      const trialEnd=Date.parse(row.trial_end);
      state.entitlement={
        status:['active','trialing','past_due','canceled'].includes(row.status)?row.status:'none',
        plan:row.plan==='month'?'month':'year',
        until:Number.isFinite(until)?until:0,
        trialEnd:Number.isFinite(trialEnd)?trialEnd:0,
        trialUsed:!!row.trial_end
      };
      save();
    }catch(e){}
  }
  // ---- Sincronización del progreso en la nube (solo con sesión iniciada) ----
  function stableJson(value){
    if(Array.isArray(value)) return '['+value.map(stableJson).join(',')+']';
    if(value&&typeof value==='object') return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stableJson(value[key])).join(',')+'}';
    return JSON.stringify(value===undefined?null:value);
  }
  function syncMeta(){
    try{const meta=JSON.parse(localStorage.getItem(SYNC_META_KEY)||'null');return meta&&typeof meta==='object'?meta:{};}catch(e){return {};}
  }
  function setSyncMeta(meta){
    try{if(meta&&Object.keys(meta).length) localStorage.setItem(SYNC_META_KEY,JSON.stringify(meta)); else localStorage.removeItem(SYNC_META_KEY);}catch(e){}
  }
  function tokenUserId(token){
    try{
      const part=String(token||'').split('.')[1]||'';
      const json=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));
      const id=String(json.sub||'');
      return /^[0-9a-f-]{32,40}$/i.test(id)?id:'';
    }catch(e){return '';}
  }
  function syncSession(){
    if(!accountsOn()) return null;
    const session=readAuthSession();
    const token=accessToken();
    if(!session||!token) return null;
    const uid=(session.user&&/^[0-9a-f-]{32,40}$/i.test(String(session.user.id||''))&&String(session.user.id))||tokenUserId(token);
    if(!uid) return null;
    const cfg=window.SONATA_CONFIG||{};
    return {uid,token,base:String(cfg.supabaseUrl).replace(/\/$/,''),anon:cfg.supabaseAnonKey};
  }
  function cloudHeaders(s,extra){
    return {apikey:s.anon,Authorization:`Bearer ${s.token}`,Accept:'application/json',...(extra||{})};
  }
  function localProgress(){
    syncLibrary();
    return Music.progressPayload(state);
  }
  function localSnapshot(){
    syncLibrary();
    return {activeProfile:state.activeProfile,roster:state.roster,library:state.library};
  }
  function scheduleCloudPush(){
    if(cloud.applying) return;
    const s=syncSession();
    if(!s) return;
    cloud.seq++;
    const meta=syncMeta();
    if(meta.dirty!==true) setSyncMeta({...meta,dirty:true});
    if(cloud.readyUid!==s.uid) return;
    clearTimeout(cloud.timer);
    cloud.timer=setTimeout(()=>{pushCloudProgress();},1800);
  }
  function flushCloudProgress(){
    const s=syncSession();
    if(!s||cloud.readyUid!==s.uid||syncMeta().dirty!==true) return;
    pushCloudProgress({keepalive:true});
  }
  async function fetchCloudRow(s){
    const res=await fetch(`${s.base}/rest/v1/user_progress?select=payload,updated_at,active_device_id&user_id=eq.${encodeURIComponent(s.uid)}`,{headers:cloudHeaders(s)});
    if(!res.ok) throw new Error('pull '+res.status);
    const rows=await res.json();
    if(!Array.isArray(rows)) throw new Error('pull shape');
    const row=rows[0];
    return row&&row.payload&&typeof row.payload==='object'&&!Array.isArray(row.payload)?row:null;
  }
  async function pushCloudProgress(options){
    const opts=options||{};
    clearTimeout(cloud.timer);
    if(!syncSession()||cloud.readyUid!==syncSession().uid) return false;
    if(cloud.pushing){cloud.again=true;return cloud.pushing;}
    const run=async()=>{
      try{
        await ensureFreshSession();
        const s=syncSession();
        if(!s||cloud.readyUid!==s.uid) return false;
        // Sin poder comprobar el dispositivo (cierre de pestaña) solo se sube si este dispositivo ya era el activo.
        if(opts.keepalive&&!cloud.deviceOwned) return false;
        const seq=cloud.seq;
        const replace=cloud.replaceNext===true;
        cloud.replaceNext=false;
        let payload=localProgress();
        if(!opts.keepalive&&!replace){
          try{
            // Recoge lo que otro dispositivo haya subido para no pisarlo (no se aplica aquí a la pantalla).
            const row=await fetchCloudRow(s);
            if(row&&row.active_device_id&&row.active_device_id!==deviceId()){handleDisplaced();return false;}
            if(row) payload=Music.progressPayload(Music.mergeProgressStates(payload,row.payload,{preferCloud:false}));
          }catch(e){}
        }
        const body=JSON.stringify({user_id:s.uid,payload,updated_at:new Date().toISOString()});
        const res=await fetch(`${s.base}/rest/v1/user_progress?on_conflict=user_id`,{
          method:'POST',
          headers:cloudHeaders(s,{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'}),
          body,
          keepalive:!!opts.keepalive&&body.length<60000
        });
        if(!res.ok) return false;
        const meta=syncMeta();
        setSyncMeta({...meta,uid:s.uid,dirty:seq!==cloud.seq});
        return true;
      }catch(e){return false;}
    };
    cloud.pushing=run().finally(()=>{
      cloud.pushing=null;
      if(cloud.again){cloud.again=false;scheduleCloudPush();}
    });
    return cloud.pushing;
  }
  function applyCloudProgress(merged){
    const before=stableJson(localProgress());
    const active=merged.library[merged.activeProfile]||{};
    const next=settleWelcome(hydrateLearner(active));
    next.activeProfile=merged.activeProfile;
    next.roster=merged.roster;
    next.library=merged.library;
    Music.SYNC_DEVICE_KEYS.forEach(key=>{if(state[key]!==undefined) next[key]=state[key];});
    if(stableJson(Music.progressPayload(next))===before) return false;
    cloud.applying=true;
    try{
      state=next;
      if(state.noteNamesChosen!==true){
        try{state.noteNames=NOTE_BY_LANG[localStorage.getItem('sonata_ui_language')||'en']||'solfege';}catch(e){}
      }
      save();
    }finally{cloud.applying=false;}
    if(!activity&&['home','profile','rewards','family','songs','path','missions','shop','courses'].includes(route)){
      const keepScroll=window.scrollY;
      navigate(route);
      window.scrollTo({top:keepScroll,behavior:'instant'});
    }
    return true;
  }
  function resetLocalProgress(){
    cloud.applying=true;
    try{
      state=blankProfiles(defaultState());
      settleWelcome(state);
      save();
    }finally{cloud.applying=false;}
  }
  // ---- Un solo dispositivo activo por cuenta ----
  function newDeviceId(){
    try{if(typeof crypto!=='undefined'&&crypto.randomUUID) return crypto.randomUUID();}catch(e){}
    const bytes=new Uint8Array(16);
    try{crypto.getRandomValues(bytes);}catch(e){for(let i=0;i<16;i++) bytes[i]=Math.floor(Math.random()*256);}
    return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  }
  function deviceId(){
    try{
      const saved=localStorage.getItem(DEVICE_KEY);
      if(saved&&saved.length>=8&&saved.length<=80) return saved;
      const id=newDeviceId();
      localStorage.setItem(DEVICE_KEY,id);
      return id;
    }catch(e){
      if(!cloud.memDevice) cloud.memDevice=newDeviceId();
      return cloud.memDevice;
    }
  }
  function claimPending(){
    try{return localStorage.getItem(CLAIM_KEY)==='1';}catch(e){return false;}
  }
  function clearClaimPending(){
    try{localStorage.removeItem(CLAIM_KEY);}catch(e){}
  }
  function handleDisplaced(){
    // Otro dispositivo inició sesión después: aquí se cierra la sesión y se bloquea Premium, sin subir nada a la nube.
    dropAuthSession();
    toast('Tu cuenta se abrió en otro dispositivo. Vuelve a iniciar sesión aquí si quieres usarla en este.',false,9000);
    repaintAfterSessionChange();
  }
  async function claimDevice(s){
    try{
      const res=await fetch(`${s.base}/rest/v1/user_progress?on_conflict=user_id`,{
        method:'POST',
        headers:cloudHeaders(s,{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'}),
        body:JSON.stringify({user_id:s.uid,active_device_id:deviceId(),active_device_updated_at:new Date().toISOString()})
      });
      return !!res.ok;
    }catch(e){return false;}
  }
  async function logoutOtherSessions(s){
    // Revoca los refresh tokens de los demás dispositivos. Cualquier fallo se ignora: el inicio de sesión no depende de esto.
    try{
      await fetch(`${s.base}/auth/v1/logout?scope=others`,{method:'POST',headers:{apikey:s.anon,Authorization:`Bearer ${s.token}`}});
    }catch(e){}
  }
  async function settleDevice(s,row){
    const me=deviceId();
    const owner=row&&typeof row.active_device_id==='string'?row.active_device_id:'';
    const fresh=claimPending();
    if(owner&&owner!==me&&!fresh){handleDisplaced();return 'displaced';}
    if(owner===me){cloud.deviceOwned=true;clearClaimPending();return 'ok';}
    if(!(await claimDevice(s))) return 'error';
    cloud.deviceOwned=true;
    clearClaimPending();
    if(fresh) await logoutOtherSessions(s);
    return 'ok';
  }
  async function checkActiveDevice(){
    if(!accountsOn()) return 'none';
    try{
      await ensureFreshSession();
      const s=syncSession();
      if(!s) return 'none';
      if(cloud.readyUid!==s.uid) return (await pullCloudProgress())?'ok':'error';
      const res=await fetch(`${s.base}/rest/v1/user_progress?select=active_device_id&user_id=eq.${encodeURIComponent(s.uid)}`,{headers:cloudHeaders(s)});
      if(!res.ok) return 'error';
      const rows=await res.json();
      if(!Array.isArray(rows)) return 'error';
      const current=syncSession();
      if(!current||current.uid!==s.uid) return 'none';
      const owner=rows[0]&&typeof rows[0].active_device_id==='string'?rows[0].active_device_id:'';
      if(owner&&owner!==deviceId()){handleDisplaced();return 'displaced';}
      if(!owner&&!(await claimDevice(s))) return 'error';
      cloud.deviceOwned=true;
      return 'ok';
    }catch(e){return 'error';}
  }
  async function pullCloudProgress(){
    if(cloud.pulling) return cloud.pulling;
    cloud.pulling=(async()=>{
      try{
        await ensureFreshSession();
        const s=syncSession();
        if(!s) return false;
        const row=await fetchCloudRow(s);
        const current=syncSession();
        if(!current||current.uid!==s.uid) return false;
        if((await settleDevice(s,row))!=='ok') return false;
        const after=syncSession();
        if(!after||after.uid!==s.uid) return false;
        const meta=syncMeta();
        const foreign=!!meta.uid&&meta.uid!==s.uid;
        if(row){
          const dirty=foreign?false:meta.dirty!==false||meta.uid!==s.uid;
          const merged=Music.mergeProgressStates(localSnapshot(),row.payload,{adoptCloud:foreign,preferCloud:!dirty});
          applyCloudProgress(merged);
        }else if(foreign){
          resetLocalProgress();
        }
        const needsUpload=!row?Music.hasMeaningfulProgress(state):stableJson(localProgress())!==stableJson(Music.progressPayload(row.payload));
        cloud.replaceNext=false;
        cloud.readyUid=s.uid;
        setSyncMeta({uid:s.uid,dirty:needsUpload});
        if(needsUpload) pushCloudProgress();
        return true;
      }catch(e){return false;}
    })().finally(()=>{cloud.pulling=null;});
    return cloud.pulling;
  }
  async function signOutAccount(){
    const s=syncSession();
    const meta=syncMeta();
    let wipe=false;
    if(s&&meta.uid===s.uid){
      wipe=meta.dirty!==true;
      if(!wipe&&cloud.readyUid===s.uid){
        const timeout=new Promise(resolve=>setTimeout(()=>resolve(false),4000));
        wipe=!!(await Promise.race([pushCloudProgress(),timeout]));
      }
    }
    const key=authStorageKey();
    if(key) localStorage.removeItem(key);
    clearTimeout(cloud.timer);
    clearTimeout(authFlight.timer);
    clearClaimPending();
    cloud.readyUid='';
    cloud.deviceOwned=false;
    if(wipe){
      resetLocalProgress();
      setSyncMeta({});
    }
    if(state.entitlement){state.entitlement=null;save();}
    navigate('profile');
    toast('Sesión cerrada en este dispositivo.');
  }

  // ---- Eliminar la cuenta (Perfil › Tu cuenta) ----
  async function deleteOwnAccount(){
    if(cloud.deleting) return;
    const tr=text=>window.SonataI18n?window.SonataI18n.translate(text):text;
    if(!confirm(tr('¿Eliminar tu cuenta? Se borrarán para siempre tu cuenta y todo el progreso sincronizado en la nube. No se puede deshacer.'))) return;
    if(!confirm(tr('Último paso: confirma para eliminar la cuenta definitivamente.'))) return;
    cloud.deleting=true;
    const button=document.getElementById('deleteAccount');
    if(button) button.disabled=true;
    try{
      try{await ensureFreshSession();}catch(e){}
      const s=syncSession();
      if(!s){toast('Vuelve a iniciar sesión para eliminar la cuenta.',false,6000);return;}
      let ok=false;
      try{
        const res=await fetch(`${s.base}/rest/v1/rpc/delete_own_account`,{method:'POST',headers:cloudHeaders(s,{'Content-Type':'application/json'}),body:'{}'});
        ok=!!res.ok;
      }catch(e){ok=false;}
      if(!ok){toast('No se pudo eliminar la cuenta. Revisa la conexión e inténtalo de nuevo.',false,6000);return;}
      dropAuthSession();
      resetLocalProgress();
      setSyncMeta({});
      navigate('profile');
      toast('Tu cuenta y tus datos en la nube se han eliminado.',false,6000);
    }finally{
      cloud.deleting=false;
      const again=document.getElementById('deleteAccount');
      if(again) again.disabled=false;
    }
  }

  function getLesson(id){return LESSONS.find(l=>l.id===id)}
  function getSong(id){return state.userSongs.find(song=>song.id===id)||SONGS.find(s=>s.id===id)}
  function startActivity(type,id){
    const data=type==='lesson'?getLesson(id):getSong(id);
    if(!data)return;
    let lessonBpmBefore=null, lessonBpmApplied=null;
    if(type==='lesson'){
      const index=LESSONS.findIndex(l=>l.id===id);
      if(isLocked(data)){openPremiumFlow();return}
      if(!isAvailable(index)){toast((data.minStars||1)>1?'Consigue al menos dos estrellas en la lección anterior.':'Completa primero las lecciones anteriores.');return}
    }else if(songLocked(data)){openPremiumFlow();return}
    if(type==='lesson'&&data.tempo!=null){
      lessonBpmBefore=state.bpm;
      lessonBpmApplied=Math.min(160, Math.max(40, Number(data.tempo)||state.bpm||80));
      state.bpm=lessonBpmApplied;
    }
    if(type==='song'){state.recentSongs=[id, ...state.recentSongs.filter(item=>item!==id)].slice(0,8); save();}
    stopInputs({mic:false});
    const chartNotes=type==='song'&&state.leadRole==='chords'?Music.leadChartNotes(data):null;
    const notes=Music.normalizeScore(chartNotes||data.notes);
    const hands=Music.songHand({notes, fixedHand:data.fixedHand});
    const early=/^l[1-5]$/.test(id);
    const skipped=!early && Array.isArray(state.handPosSkip) && state.handPosSkip.includes(id);
    activity={type,id,title:data.title,notes,index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:hands,handFocus:hands,chooseHand:false,placeHands:!skipped,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:data.meter||4,pickup:chartNotes?0:(data.pickup||0),fixedHand:hands,collected:[],expectedBeat:chartNotes?0:-(data.pickup||0),onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0,showFingers:data.hints!==false,keepTime:!!data.keepTime,tempoBpm:data.tempo||0,lessonBpmBefore,lessonBpmApplied,challengeIntro:data.challengeIntro||'',shownWindows:{}};
    if(state.duet){activity.handFocus=state.duetPart==='secondo'?'left':'right';activity.hand=activity.handFocus;}
    if(skipped) activity.shownWindows[currentWindowKey()]=true;
    navigate('play');
    openMicForPractice();
  }
  function sightCard(){
    const plan=Music.sightPlan(state.sightLevel||1);
    const key=plan.key==='sol'?'Posición de Sol, teclas blancas':plan.key==='fa'?'Posición de Fa, teclas blancas':'Do mayor';
    const hands=plan.hands==='left'?'Mano izquierda':plan.hands==='both'?'Las dos manos':'Mano derecha';
    const rhythm=plan.rhythm==='qh'?'Negras y blancas':plan.rhythm==='qe'?'Negras y corcheas':'Negras';
    const range=plan.range==='octave'?'Una octava':'Cinco notas';
    return `<section class="plan-card"><div class="eyebrow">LECTURA</div><h2>Entrenador de lectura</h2><p>Una frase corta al azar. El nivel cambia con tu precisión. Vale el micrófono, MIDI o el teclado. Solo teclas blancas.</p><p><span>Nivel</span> <span>${plan.level} de 8</span> · <span>${key}</span> · <span>${hands}</span> · <span>${rhythm}</span> · <span>${range}</span></p><button class="btn" id="startSight">EMPEZAR LECTURA${proBadge()}</button></section>`;
  }
  function startSight(){
    if(!premiumAccess()){openPremiumFlow();return;}
    const exercise=Music.sightExercise(state.sightLevel||1, Date.now()%100000);
    stopInputs({mic:false});
    const sightHands=exercise.hands==='both'?'both':exercise.hands==='left'?'left':'right';
    activity={type:'sight',id:'sight',title:'Lectura a primera vista',notes:Music.normalizeScore(exercise.notes),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:sightHands,handFocus:sightHands,chooseHand:false,placeHands:true,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:exercise.meter,pickup:0,fixedHand:sightHands,collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0,showFingers:true,shownWindows:{}};
    navigate('play');
    openMicForPractice();
  }
  function rhythmCard(){
    const plan=Music.rhythmPlan(state.rhythmLevel||1);
    return `<section class="plan-card"><div class="eyebrow">RITMO</div><h2>Juego de ritmo</h2><p>Toca el pulso o cualquier tecla blanca. El nivel cambia si vas a tiempo. La compensación de latencia guardada cuenta.</p><p><span>Nivel</span> <span>${plan.level} de 8</span> · <span>${plan.label}</span></p><button class="btn" data-nav="rhythm">EMPEZAR RITMO</button></section>`;
  }
  function clearRhythmTimers(){
    if(!rhythmRun) return;
    if(rhythmRun.raf) cancelAnimationFrame(rhythmRun.raf);
    (rhythmRun.clicks||[]).forEach(id=>clearTimeout(id));
    rhythmRun.raf=0;
    rhythmRun.clicks=[];
    rhythmRun.live=false;
  }
  function rhythmCells(pattern){
    return pattern.events.map((ev,index)=>{
      const mark=ev.mark?` is-${ev.mark}`:'';
      return `<div class="rhythm-cell${ev.rest?' is-rest':' is-tap'}${mark}" data-rhythm-cell="${index}" style="flex:${ev.beats}" aria-label="${ev.rest?'Silencio':'Pulso'}"></div>`;
    }).join('');
  }
  function rhythmPage(){
    clearRhythmTimers();
    const plan=Music.rhythmPlan(state.rhythmLevel||1);
    const pattern=Music.rhythmPattern(plan.level, Date.now()%100000);
    rhythmRun={pattern, live:false, origin:0, beatMs:60000/Music.effectiveBpm(state.bpm, state.tempoScale), index:0, clicks:[], raf:0, lastHit:0, done:false};
    return `${heading('Entrena el pulso','Un patrón corto. Toca el botón, el micrófono, MIDI o las letras. La barra muestra pronto, a tiempo o tarde.')}
      <section class="rhythm-card"><p><span>Nivel</span> <span>${plan.level} de 8</span> · <span>${plan.label}</span></p><p>Latencia guardada: ${state.latencyMs||0} ms.</p><div class="rhythm-track" id="rhythmTrack">${rhythmCells(pattern)}</div><div class="rhythm-judge"><div class="rhythm-lane" aria-hidden="true"><span id="rhythmMark"></span></div><b id="rhythmWord">Preparado</b></div><p id="rhythmResult"></p><div class="lesson-controls"><button class="btn" id="rhythmTap">TOCA EL PULSO</button><button class="btn secondary" id="rhythmStart">EMPEZAR${proBadge()}</button></div><button class="btn ghost" data-nav="home">Volver al inicio</button></section>`;
  }
  function paintRhythmJudge(mark, delta){
    const word=mark==='on'?'A tiempo':mark==='early'?'Pronto':mark==='late'?'Tarde':'Te has pasado el pulso.';
    const node=document.getElementById('rhythmWord');
    if(node) node.textContent=word;
    const dot=document.getElementById('rhythmMark');
    if(dot){
      const clamped=Math.max(-0.6, Math.min(0.6, Number(delta)||0));
      dot.style.left=`${50+(clamped/0.6)*42}%`;
      dot.className='is-'+mark;
    }
  }
  function paintRhythmCells(beat){
    if(!rhythmRun) return;
    document.querySelectorAll('[data-rhythm-cell]').forEach(cell=>{
      const ev=rhythmRun.pattern.events[Number(cell.dataset.rhythmCell)];
      if(!ev) return;
      cell.classList.toggle('is-now', !!(rhythmRun.live&&beat>=ev.beat&&beat<ev.beat+ev.beats));
      cell.classList.toggle('is-on', ev.mark==='on');
      cell.classList.toggle('is-early', ev.mark==='early');
      cell.classList.toggle('is-late', ev.mark==='late');
      cell.classList.toggle('is-miss', ev.mark==='miss');
    });
  }
  function startRhythmRound(){
    if(!rhythmRun||route!=='rhythm') return;
    if(requirePremium()) return;
    clearRhythmTimers();
    const beatMs=60000/Music.effectiveBpm(state.bpm, state.tempoScale);
    const count=rhythmRun.pattern.meter;
    const now=performance.now();
    rhythmRun.pattern.events.forEach(ev=>{delete ev.mark;});
    rhythmRun.beatMs=beatMs;
    rhythmRun.origin=now+count*beatMs;
    rhythmRun.index=0;
    rhythmRun.lastHit=0;
    rhythmRun.done=false;
    rhythmRun.live=true;
    rhythmRun.clicks=[];
    const result=document.getElementById('rhythmResult');
    if(result) result.textContent='';
    for(let i=0;i<count;i++){
      rhythmRun.clicks.push(setTimeout(()=>{
        playClick(i===0, true);
        const word=document.getElementById('rhythmWord');
        if(word) word.textContent=`Cuenta ${count-i}`;
      }, i*beatMs));
    }
    if(!practiceStamp) practiceStamp=performance.now();
    paintRhythmCells(-1);
    rhythmRun.raf=requestAnimationFrame(rhythmFrame);
    openMicForPractice();
  }
  function rhythmTaps(){return rhythmRun?rhythmRun.pattern.events.filter(ev=>!ev.rest):[];}
  function rhythmClockBeat(now, fromInstrument){
    const latency=fromInstrument?(state.latencyMs||0):0;
    return (now-latency-rhythmRun.origin)/rhythmRun.beatMs;
  }
  function closeRhythmTaps(clockBeat){
    const taps=rhythmTaps();
    const closed=Music.rhythmClose(taps.map(ev=>ev.beat), clockBeat, rhythmRun.index);
    closed.missed.forEach(index=>{taps[index].mark='miss';});
    if(closed.missed.length) paintRhythmJudge('miss', 0.5);
    rhythmRun.index=closed.index;
  }
  function rhythmHit(when, fromInstrument){
    if(!rhythmRun||!rhythmRun.live||rhythmRun.done||route!=='rhythm') return;
    const now=Number(when);
    if(!Number.isFinite(now)||now<rhythmRun.origin) return;
    if(now-rhythmRun.lastHit<140) return;
    // The on-screen tap is immediate. A microphone or MIDI note arrives late, so only those use the saved offset.
    const clockBeat=rhythmClockBeat(now, !!fromInstrument);
    closeRhythmTaps(clockBeat);
    const ev=rhythmTaps()[rhythmRun.index];
    if(!ev||ev.mark) return;
    const delta=clockBeat-ev.beat;
    if(delta<-0.45){paintRhythmJudge('early', delta);return;}
    const mark=Music.judgeTiming(delta);
    ev.mark=mark;
    rhythmRun.index++;
    rhythmRun.lastHit=now;
    paintRhythmJudge(mark, delta);
    paintRhythmCells((now-rhythmRun.origin)/rhythmRun.beatMs);
  }
  function rhythmFrame(){
    if(portraitHold) return;
    if(!rhythmRun||!rhythmRun.live||route!=='rhythm') return;
    const now=performance.now();
    const rawBeat=(now-rhythmRun.origin)/rhythmRun.beatMs;
    // Leave the note open until a delayed microphone or MIDI hit can still land inside its window.
    closeRhythmTaps(rhythmClockBeat(now, true));
    paintRhythmCells(rawBeat);
    const end=rhythmRun.pattern.meter*rhythmRun.pattern.bars;
    if(rhythmRun.index>=rhythmTaps().length&&rawBeat>=end){finishRhythm();return;}
    rhythmRun.raf=requestAnimationFrame(rhythmFrame);
  }
  function finishRhythm(){
    if(!rhythmRun||rhythmRun.done) return;
    rhythmRun.done=true;
    rhythmRun.live=false;
    clearRhythmTimers();
    const taps=rhythmTaps();
    const on=taps.filter(ev=>ev.mark==='on').length;
    const accuracy=Math.round(on/Math.max(1,taps.length)*100);
    const xp=accuracy>=90?20:accuracy>=75?12:6;
    state.xp+=xp;
    state.rhythmLevel=Music.nextRhythmLevel(state.rhythmLevel, accuracy);
    const today=dailyKey();
    if(!state.practiceDays.includes(today)) state.practiceDays.push(today);
    updateStreak();
    trackMissionProgress('rhythm');
    const awardedCoins=state.dailyCoinDate===today?0:40;
    if(awardedCoins){state.coins+=awardedCoins;state.dailyCoinDate=today;}
    if(!state.sessionDays||typeof state.sessionDays!=='object') state.sessionDays={};
    const day=state.sessionDays[today]&&typeof state.sessionDays[today]==='object'?state.sessionDays[today]:{sessions:0,accuracySum:0,accuracyCount:0};
    day.sessions+=1;
    day.accuracySum+=accuracy;
    day.accuracyCount+=1;
    state.sessionDays[today]=day;
    if(coachIntent==='rhythm'){markSession('coach');coachIntent='';}
    state.sessionHistory.push({date:today,accuracy,rhythm:accuracy,id:'rhythm'});
    state.sessionHistory=state.sessionHistory.slice(-30);
    endPracticeClock();
    save();
    const result=document.getElementById('rhythmResult');
    if(result) result.innerHTML=`<b>¡Ritmo listo!</b> <span>${on} de ${taps.length}</span> <span>Aciertos a tiempo</span>. <span>Siguiente nivel</span> <span>${state.rhythmLevel} de 8</span>`;
    const word=document.getElementById('rhythmWord');
    if(word) word.textContent='¡Ritmo listo!';
    paintRhythmCells(99);
  }
  function composerCard(){
    const count=(state.projects||[]).length;
    return `<section class="plan-card"><div class="eyebrow">COMPOSITOR</div><h2>Boceto libre</h2><p>Graba capas en bucle, cuantiza y exporta un MIDI. Se guarda en este dispositivo.</p><p><span>${count} ${count===1?'boceto':'bocetos'}</span></p><button class="btn" data-nav="composer">ABRIR EL COMPOSITOR</button></section>`;
  }
  function composerProject(){return (state.projects||[]).find(item=>item.id===composerOpen)||null;}
  function stopComposerPlayback(){
    if(!composerRun) return;
    (composerRun.timers||[]).forEach(id=>clearTimeout(id));
    composerRun.timers=[];
    composerRun.playing=false;
    composerRun.recording=false;
  }
  function composerPage(){
    const preservingComposerRun = composerRun&&(composerRun.recording||composerRun.playing);
    const preservedRecording = !!preservingComposerRun&&!!composerRun.recording;
    const preservedPlaying = !!preservingComposerRun&&!!composerRun.playing;
    const preservedDraft = preservedRecording&&Array.isArray(composerRun.draft)?composerRun.draft.slice():[];
    const preservedLastByName = preservedRecording&&composerRun.lastByName&&typeof composerRun.lastByName==='object'?{...composerRun.lastByName}:{};
    stopComposerPlayback();
    const project=composerProject();
    if(!project){
      const rows=(state.projects||[]).map(item=>`<article class="lesson-row"><div class="lesson-copy"><b>${clean(item.title)}</b><small><span>${item.layers.length} ${item.layers.length===1?'capa':'capas'}</span> · <span>${item.bpm} BPM</span></small></div><button class="btn" data-composer-open="${item.id}">ABRIR</button></article>`).join('');
      return `${heading('Boceto libre','Graba capas en bucle, cuantiza y exporta un MIDI. Se guarda en este dispositivo.')}<button class="btn" id="composerNew">Nuevo boceto${proBadge()}</button><div class="lesson-list">${rows||'<p class="empty">Sin notas todavía.</p>'}</div>`;
    }
    composerRun={recording:preservedRecording, playing:preservedPlaying, timers:[], origin:preservedRecording||preservedPlaying?performance.now():0, draft:preservedDraft, last:0, lastByName:preservedLastByName};
    const layers=project.layers.map((layer,index)=>{
      const count=layer.notes.length;
      return `<li><span>Capa</span> <span>${index+1}</span> · <span>${count} ${count===1?'nota':'notas'}</span> <button class="btn ghost" data-composer-drop="${index}">Quitar capa</button></li>`;
    }).join('');
    const html=`${heading(project.title,'El micrófono graba la primera capa. Las siguientes usan el teclado o MIDI para no grabar el altavoz.')}
      <section class="rhythm-card"><label class="cents-label" for="composerTitle">Título</label><input id="composerTitle" maxlength="40" value="${clean(project.title)}">
      <label class="cents-label">Tempo <b id="composerBpmRead">${project.bpm}</b></label><input id="composerBpm" type="range" min="40" max="160" step="1" value="${project.bpm}" aria-label="BPM">
      <label class="cents-label" for="composerBars">Compases</label><select id="composerBars"><option value="2" ${project.bars===2?'selected':''}>2 compases</option><option value="4" ${project.bars===4?'selected':''}>4 compases</option></select>
      <label class="cents-label" for="composerQuantize">Cuantizar</label><select id="composerQuantize"><option value="off" ${project.quantize==='off'?'selected':''}>Sin cuantizar</option><option value="q" ${project.quantize==='q'?'selected':''}>Negras</option><option value="e" ${project.quantize==='e'?'selected':''}>Corcheas</option></select>
      <div class="composer-keyboard-block">${composerKeyboard()}</div>
      <ul class="missed-list">${layers||'<li>Sin notas todavía.</li>'}</ul>
      <p id="composerStatus">${project.layers.length?`<span>${project.layers.length} ${project.layers.length===1?'capa':'capas'}</span>`:'Sin notas todavía.'}</p>
      <b id="composerBeat" aria-live="polite">1</b>
      <div class="lesson-controls"><button class="btn" id="composerRecord">Grabar capa</button><button class="btn secondary" id="composerPlay">Reproducir</button><button class="btn ghost" id="composerExport">Exportar MIDI</button><button class="btn ghost" id="composerShare">COMPARTIR BOCETO</button></div>
      <button class="btn ghost" id="composerDelete">Quitar boceto</button> <button class="btn ghost" id="composerList">Bocetos</button></section>`;
    if(preservedRecording||preservedPlaying) scheduleComposer(false);
    return html;
  }
  function rememberComposer(project){
    state.projects=(state.projects||[]).map(item=>item.id===project.id?project:item);
    save();
  }
  function scheduleComposer(loopAgain){
    const project=composerProject();
    if(!project||!composerRun) return;
    const beatMs=60000/project.bpm;
    const loopMs=project.bars*4*beatMs;
    const now=performance.now();
    if(!loopAgain) composerRun.origin=now;
    const origin=composerRun.origin||now;
    const loopBeats=project.bars*4;
    const elapsed=now-origin;
    const loopIndex=elapsed>=0?Math.floor(elapsed/loopMs):0;
    const loopStart=origin+loopIndex*loopMs;
    project.layers.forEach(layer=>layer.notes.forEach(note=>{
      const beat=((Number(note.beat)||0)%loopBeats+loopBeats)%loopBeats;
      const desired=loopStart+beat*beatMs;
      const delay=desired-now;
      if(delay<0) return;
      composerRun.timers.push(setTimeout(()=>playTone(note.name, composerRun.recording?0:160), delay));
    }));
    for(let beat=0; beat<loopBeats; beat++){
      const desired=loopStart+beat*beatMs;
      const delay=desired-now;
      if(delay<0) continue;
      composerRun.timers.push(setTimeout(()=>{
        const mark=document.getElementById('composerBeat');
        if(mark) mark.textContent=String((beat%4)+1);
        if(!composerRun.recording) playClick(beat%4===0, true);
      }, delay));
    }
    const nextLoopStart=loopStart+loopMs;
    const nextDelay=Math.max(0, nextLoopStart-now);
    composerRun.timers.push(setTimeout(()=>scheduleComposer(true), nextDelay));
  }
  function startComposerPlayback(){
    if(requirePremium()) return;
    const project=composerProject();
    if(!project||!composerRun) return;
    stopComposerPlayback();
    composerRun={recording:false, playing:true, timers:[], origin:performance.now(), draft:[], last:0, lastByName:{}};
    scheduleComposer(false);
    const status=document.getElementById('composerStatus');
    if(status) status.textContent='Reproducir';
  }
  function startComposerRecord(){
    if(requirePremium()) return;
    const project=composerProject();
    if(!project||!composerRun) return;
    if(project.layers.length>=4){toast('Ya tienes 4 capas.');return;}
    stopComposerPlayback();
    composerRun={recording:true, playing:true, timers:[], origin:performance.now(), draft:[], last:0, lastByName:{}};
    scheduleComposer(false);
    openMicForPractice();
    const status=document.getElementById('composerStatus');
    if(status) status.textContent='Grabar capa';
    const button=document.getElementById('composerRecord');
    if(button) button.textContent='Detener';
  }
  function finishComposerRecord(){
    const project=composerProject();
    if(!project||!composerRun) return;
    const loop=project.bars*4;
    const notes=composerRun.draft.map(note=>{
      const beat=Music.quantizeBeat(note.beat, project.quantize, loop);
      let beats=project.quantize==='e'?0.5:1;
      if(beat+beats>loop) beats=Math.max(0.01, loop-beat);
      return {name:note.name, beat, beats};
    });
    stopComposerPlayback();
    if(notes.length){
      project.layers.push({notes});
      rememberComposer(project);
      toast('Boceto guardado.');
    }
    navigate('composer');
  }
  function composerNote(name, fromMic, applyLatency=false){
    const project=composerProject();
    if(!project||!composerRun||!composerRun.recording) return;
    if(fromMic&&project.layers.length) return;
    if(!Music.midiFromName(name)) return;
    const now=performance.now();
    if(composerRun.draft.length>=64) return;
    const lastByName=composerRun.lastByName||(composerRun.lastByName={});
    const last=Number(lastByName[name]||0);
    if(now-last<90) return;
    const beatMs=60000/project.bpm;
    const loop=project.bars*4;
    const latencyMs=applyLatency?Number(state.latencyMs)||0:0;
    const adjustedNow=applyLatency?now-latencyMs:now;
    // Latency compensation can make the computed time slightly negative near the start of a take;
    // clamp instead of wrapping so opening notes don't jump to the loop tail.
    const raw=(adjustedNow-composerRun.origin)/beatMs;
    const beat=raw<0?0:((raw%loop)+loop)%loop;
    lastByName[name]=now;
    composerRun.draft.push({name, beat, beats:1});
    const muteSpeakerEcho=!fromMic&&project.layers.length===0;
    const muteMs=muteSpeakerEcho?Math.max(180, (state.latencyMs||0)+90):0;
    playTone(name, muteMs);
    const status=document.getElementById('composerStatus');
    if(status) status.textContent=`${composerRun.draft.length} notas`;
  }
  function downloadComposerMidi(){
    const project=composerProject();
    if(!project||!project.layers.length){toast('Sin notas todavía.');return;}
    const bytes=Music.encodeMidi(project);
    const blob=new Blob([bytes],{type:'audio/midi'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    const safe=project.title.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,40)||'sonata';
    link.download=safe+'.mid';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }
  // Guía ilustrativa para principiantes; no sustituye la digitación de una partitura revisada.
  // Pulgar=1 en las dos manos. En la derecha el 1 cae en la nota más grave de la posición; en la izquierda, en la más aguda.
  // Tres posiciones sencillas cubren el registro utilizado en este MVP.
  const HAND_POSITIONS = [
    {name:'Do central',base:'Do',notes:['Do','Re','Mi','Fa','Sol']},
    {name:'Fa',base:'Fa',notes:['Fa','Sol','La','Si','Do5']},
    {name:'Sol',base:'Sol',notes:['Sol','La','Si','Do5','Re5']},
    {name:'Do agudo',base:'Do5',notes:['Do5','Re5','Mi5','Fa5','Sol5']}
  ];
  const BASS_POSITION={name:'Do grave',base:'Do3',notes:['Do3','Re3','Mi3','Fa3','Sol3']};
  function positionFor(note){
    if(String(note).endsWith('3')) return BASS_POSITION;
    const birthday=activity?.type==='song'&&activity.id==='birthday';
    if(birthday) return ['Sol','La','Si','Do5','Re5'].includes(note)?HAND_POSITIONS[2]:HAND_POSITIONS[3];
    const pool=activity?activity.notes.flatMap(step=>Music.stepPitches(step)):[];
    let best=null,score=-1;
    for(const position of HAND_POSITIONS){
      if(!position.notes.includes(note)) continue;
      const overlap=position.notes.filter(name=>pool.includes(name)).length;
      if(overlap>score){score=overlap;best=position;}
    }
    return best||HAND_POSITIONS[0];
  }
  function handForFingers(note){
    if(String(note).endsWith('3')) return 'left';
    const step=activity&&activity.notes[activity.index];
    if(step && step.left && step.left.includes(note) && !(step.right||[]).includes(note)) return 'left';
    if(step && step.right && step.right.includes(note)) return 'right';
    if(activity?.hand==='left') return 'left';
    if(activity?.hand==='both' && !activity.fixedHand) return Math.floor(activity.index/4)%2===0?'right':'left';
    return 'right';
  }
  function gymFinger(note){
    if(!activity||activity.type!=='gym') return 0;
    const current=activity.notes[activity.index];
    if(current&&current.finger&&Music.stepPitches(current).includes(note)) return current.finger;
    const earlier=activity.notes.find(step=>step&&step.finger&&Music.stepPitches(step).includes(note));
    return earlier?earlier.finger:0;
  }
  function fingerFor(note){
    if(activity&&activity.type==='gym') return gymFinger(note);
    const position=positionFor(note);
    const index=position.notes.indexOf(note);
    if(index<0) return 0;
    return handForFingers(note)==='left'?5-index:index+1;
  }
  function fingeringFor(note){
    return {position:positionFor(note),finger:fingerFor(note)||1,note};
  }
  function fingerNumber(position,noteName){
    return fingerFor(noteName);
  }
  function activeHand(){
    if(!activity)return 'right';
    if(activity.hand==='both')return Math.floor(activity.index/4)%2===0?'right':'left';
    return activity.hand||'right';
  }
  const FINGER_COLORS=['#e23b3b','#f08a12','#1f9d6a','#2f7de1','#7a4ec8'];
  function handFigure(side,emphasize){
    const right=side==='right';
    const order=right?[1,2,3,4,5]:[5,4,3,2,1];
    const lift={1:50,2:24,3:8,4:20,5:38};
    const slots=[22,48,74,100,126];
    const fingers=order.map((finger,index)=>{
      const color=FINGER_COLORS[finger-1];
      const x=slots[index];
      const y=lift[finger];
      const on=emphasize&&finger===1;
      return `<g><rect x="${x-10}" y="${y+10}" width="20" height="${96-y}" rx="10" fill="${color}"/><circle cx="${x}" cy="${y+12}" r="${on?12:10}" fill="${color}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y+16}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${finger}</text></g>`;
    }).join('');
    const label=right?'Mano derecha':'Mano izquierda';
    return `<figure class="hand-figure ${emphasize?'is-active':''}"><svg viewBox="0 0 148 128" role="img" aria-label="${label}"><rect x="14" y="78" width="120" height="40" rx="16" fill="#f6d3b8" stroke="#e2b89a"/>${fingers}</svg><figcaption>${label}</figcaption></figure>`;
  }
  function thumbLine(){
    if(activity&&activity.gymHands) return activity.gymHands;
    const usesBass=activity.notes.some(step=>step.left&&step.left.length);
    const usesTreble=activity.notes.some(step=>step.right&&step.right.length);
    if(usesBass&&usesTreble) return 'La derecha pone el pulgar en Do central (C) y la izquierda en Sol grave (G).';
    if(activity.hand==='left'||activity.fixedHand==='left'||usesBass) return 'El pulgar izquierdo va en Sol grave (G).';
    const first=Music.leadPitch(activity.notes.find(step=>Music.stepPitches(step).length)||activity.notes[0]);
    const base=fingeringFor(first||'Do').position.base;
    const lines={
      right:{Do:'El pulgar derecho va en Do central (C).',Fa:'El pulgar derecho va en Fa (F).',Sol:'El pulgar derecho va en Sol (G).',Do5:'El pulgar derecho va en Do agudo (C).'},
      left:{Do:'El pulgar izquierdo va en Sol (G).',Fa:'El pulgar izquierdo va en Do agudo (C).',Sol:'El pulgar izquierdo va en Re agudo (D).',Do5:'El pulgar izquierdo va en Sol agudo (G).'},
      both:{Do:'El pulgar derecho va en Do central (C) y el izquierdo en Sol (G).',Fa:'El pulgar derecho va en Fa (F) y el izquierdo en Do agudo (C).',Sol:'El pulgar derecho va en Sol (G) y el izquierdo en Re agudo (D).',Do5:'El pulgar derecho va en Do agudo (C) y el izquierdo en Sol agudo (G).'}
    };
    const hand=activity.hand==='both'?'both':activity.hand==='left'?'left':'right';
    return (lines[hand]&&lines[hand][base])||lines.right.Do;
  }
  function handSentence(){
    if(!activity) return 'Esta lección es solo con la mano derecha.';
    if(activity.hand==='left') return 'Esta lección es solo con la mano izquierda.';
    if(activity.hand==='both') return 'Esta lección usa las dos manos.';
    return 'Esta lección es solo con la mano derecha.';
  }
  function placementNow(){
    if(!activity) return null;
    const from=Math.min(activity.index, activity.notes.length-1);
    const latest=side=>{
      for(let i=from;i>=0;i--){
        const list=activity.notes[i]&&activity.notes[i][side];
        if(list&&list[0]) return list[0];
      }
      return '';
    };
    const right=latest('right');
    const left=latest('left');
    const focus=activity.handFocus||activity.hand;
    const anchor=focus==='left'?(left||right):(right||left);
    return Music.placementFrame(activity.notes, activity.hand, anchor, {right, left});
  }
  function currentWindowKey(){
    const frame=placementNow();
    if(!frame) return '';
    const left=(frame.left||[]).map(item=>item.name).join(',');
    const right=(frame.right||[]).map(item=>item.name).join(',');
    return `L:${left}|R:${right}`;
  }
  function drawPlacedHand(side, fingers, keys, keyW, keyH){
    if(!fingers||!fingers.length) return '';
    const placed=fingers.map(item=>{
      const index=keys.indexOf(item.name);
      if(index<0) return null;
      return {x:index*keyW+keyW/2, finger:item.finger};
    }).filter(Boolean);
    if(!placed.length) return '';
    const n=v=>Math.round(v*10)/10;
    const P=(x,y)=>`${n(x)} ${n(y)}`;
    const by={};
    placed.forEach(tip=>{by[tip.finger]=tip;});
    const skin='#f6c9a8', line='#9a6b52', nail='#fff8f2', crease='#c99578';
    const hw=keyW*0.4;
    const len=hw*6;
    const keyBottom=22+keyH;
    const knuckle=keyBottom+len*(2/3);
    const tipShift={2:len*0.04,3:-len*0.03,4:len*0.05,5:len*0.1};
    const tipY=finger=>keyBottom-len/3+(tipShift[finger]||0);
    const baseHw=hw, tipHw=hw*0.78;
    const seq=[5,4,3,2].filter(finger=>by[finger]);
    const sign=side==='right'?1:-1;
    const xs=seq.length?seq.map(finger=>by[finger].x):placed.map(tip=>tip.x);
    const sideOuter=Math.max.apply(null, xs)+baseHw*1.05;
    const sideInner=Math.min.apply(null, xs)-baseHw*1.05;
    const sideR=sign>0?sideOuter:sideInner;
    const sideL=sign>0?sideInner:sideOuter;
    const palmMid=(sideL+sideR)/2;
    const palmSpan=Math.abs(sideR-sideL);
    const palmDrop=len*0.5;
    const wristH=len*0.4;
    const wristT=knuckle+palmDrop;
    const wristB=wristT+wristH;
    const wristHalf=palmSpan*0.16;
    const wristL=palmMid-wristHalf;
    const wristR=palmMid+wristHalf;
    const palmHalf=palmSpan*0.3;
    const outer0=seq.length?by[seq[0]].x+sign*baseHw:palmMid;
    let d=sign>0
      ? `M ${P(wristL,wristB)} C ${P(palmMid-wristHalf*0.2,wristB+hw*0.35)} ${P(palmMid+wristHalf*0.2,wristB+hw*0.35)} ${P(wristR,wristB)} C ${P(wristR+hw*0.15,wristT)} ${P(palmMid+palmHalf,wristT-palmDrop*0.15)} ${P(outer0,knuckle)}`
      : `M ${P(wristR,wristB)} C ${P(palmMid+wristHalf*0.2,wristB+hw*0.35)} ${P(palmMid-wristHalf*0.2,wristB+hw*0.35)} ${P(wristL,wristB)} C ${P(wristL-hw*0.15,wristT)} ${P(palmMid-palmHalf,wristT-palmDrop*0.15)} ${P(outer0,knuckle)}`;
    seq.forEach((finger,index)=>{
      const cx=by[finger].x;
      const yTip=tipY(finger);
      const outer=cx+sign*baseHw;
      const inner=cx-sign*baseHw;
      const shoulder=yTip+tipHw*1.15;
      d+=` C ${P(outer,shoulder)} ${P(cx+sign*tipHw,yTip)} ${P(cx,yTip)}`;
      d+=` C ${P(cx-sign*tipHw,yTip)} ${P(inner,shoulder)} ${P(inner,knuckle)}`;
      const next=seq[index+1];
      if(next){
        const nextOuter=by[next].x+sign*baseHw;
        d+=` Q ${P((inner+nextOuter)/2,knuckle+baseHw*0.28)} ${P(nextOuter,knuckle)}`;
      }
    });
    const thumb=by[1];
    function thumbShape(inset){
      if(!thumb||!seq.length) return null;
      const indexX=by[2]?by[2].x:by[seq[seq.length-1]].x;
      const tw=Math.max(8, hw*0.98-inset);
      const tx=thumb.x;
      const ty=keyBottom-len*0.24+inset*0.6;
      const ax=tx+sign*tw*0.32;
      const ay=knuckle+palmDrop*0.56;
      const dx=tx-ax, dy=ty-ay;
      const mag=Math.hypot(dx,dy)||1;
      const ux=dx/mag, uy=dy/mag;
      let px=-uy, py=ux;
      if(px*sign<0){px=-px; py=-py;}
      const capx=tx-ux*tw, capy=ty-uy*tw;
      const at=(x,y,k)=>[x+px*tw*k, y+py*tw*k];
      const cwX=-py, cwY=px;
      return {
        ix:indexX-sign*baseHw, tx, ty, tw, ux, uy, px, py,
        baseIn:at(ax,ay,1), baseOut:at(ax,ay,-1),
        capIn:at(capx,capy,1), capOut:at(capx,capy,-1),
        sweep:(cwX*ux+cwY*uy)>0?1:0
      };
    }
    const thumbGeom=thumbShape(0);
    if(thumbGeom){
      const t=thumbGeom;
      const wristSide=sign>0?wristL:wristR;
      const [bix,biy]=t.baseIn, [box,boy]=t.baseOut, [cix,ciy]=t.capIn, [cox,coy]=t.capOut;
      d+=` C ${P(t.ix-sign*hw*0.1,knuckle+hw*0.45)} ${P(bix+t.px*t.tw*0.25,biy+hw*0.15)} ${P(bix,biy)}`;
      d+=` Q ${P((bix+cix)/2+t.px*1.6,(biy+ciy)/2+t.py*1.6)} ${P(cix,ciy)}`;
      d+=` A ${n(t.tw)} ${n(t.tw)} 0 0 ${t.sweep} ${P(cox,coy)}`;
      d+=` Q ${P((box+cox)/2-t.px*1.6,(boy+coy)/2-t.py*1.6)} ${P(box,boy)}`;
      d+=` C ${P(box-t.px*hw*0.2,boy+hw*0.7)} ${P(wristSide-sign*hw*0.35,wristB-hw*0.45)} ${P(wristSide,wristB)}`;
    }else{
      d+=sign>0
        ? ` C ${P(sideL,knuckle+palmDrop*0.2)} ${P(wristL-hw*0.1,wristT)} ${P(wristL,wristB)}`
        : ` C ${P(sideR,knuckle+palmDrop*0.2)} ${P(wristR+hw*0.1,wristT)} ${P(wristR,wristB)}`;
    }
    d+=' Z';
    const fill=`<path d="${d}" fill="${skin}"/>`;
    const stroke=`<path d="${d}" fill="none" stroke="${line}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    const badges=[];
    const details=seq.map(finger=>{
      const cx=by[finger].x;
      const yTip=tipY(finger);
      const color=FINGER_COLORS[finger-1];
      const shoulder=yTip+tipHw*1.15;
      const tint=`<path d="M ${P(cx-baseHw+1.6,knuckle-1)} C ${P(cx-baseHw+1.6,shoulder)} ${P(cx-tipHw+1.4,yTip+2.2)} ${P(cx,yTip+2.2)} C ${P(cx+tipHw-1.4,yTip+2.2)} ${P(cx+baseHw-1.6,shoulder)} ${P(cx+baseHw-1.6,knuckle-1)} Z" fill="${color}" fill-opacity="0.8"/>`;
      const nailW=tipHw*0.78, nailH=Math.max(6,tipHw*0.46);
      const nailMark=`<rect x="${n(cx-nailW/2)}" y="${n(yTip+tipHw*0.32)}" width="${n(nailW)}" height="${n(nailH)}" rx="${n(nailH*0.48)}" fill="${nail}" stroke="${line}" stroke-width="0.7"/>`;
      const marks=[0.36,0.6].map(at=>{
        const y=yTip+(knuckle-yTip)*at;
        const half=baseHw*(at<0.5?0.58:0.68);
        return `<path d="M ${P(cx-half,y)} Q ${P(cx,y+1.4)} ${P(cx+half,y)}" fill="none" stroke="${crease}" stroke-width="1.35" stroke-linecap="round"/>`;
      }).join('');
      const byy=yTip+tipHw*1.35;
      badges.push(`<circle cx="${n(cx)}" cy="${n(byy)}" r="${n(Math.max(6.5,tipHw*0.52))}" fill="${color}" stroke="#fff" stroke-width="1.2"/><text x="${n(cx)}" y="${n(byy+tipHw*0.18)}" text-anchor="middle" font-size="${n(Math.max(9,tipHw*0.68))}" font-weight="800" fill="#fff">${finger}</text>`);
      return tint+marks+nailMark;
    }).join('');
    let thumbDetail='';
    const thumbFill=thumbShape(2.6);
    if(thumbFill){
      const color=FINGER_COLORS[0];
      const t=thumbFill;
      const [bix,biy]=t.baseIn, [box,boy]=t.baseOut, [cix,ciy]=t.capIn, [cox,coy]=t.capOut;
      const heelX=(bix+box)/2-t.ux*t.tw*0.45;
      const heelY=(biy+boy)/2-t.uy*t.tw*0.45;
      thumbDetail=`<path d="M ${P(bix,biy)} Q ${P((bix+cix)/2+t.px*1.2,(biy+ciy)/2+t.py*1.2)} ${P(cix,ciy)} A ${n(t.tw)} ${n(t.tw)} 0 0 ${t.sweep} ${P(cox,coy)} Q ${P((box+cox)/2-t.px*1.2,(boy+coy)/2-t.py*1.2)} ${P(box,boy)} Q ${P(heelX,heelY)} ${P(bix,biy)} Z" fill="${color}" fill-opacity="0.8"/>`;
      const nailW=t.tw*0.72, nailH=Math.max(5,t.tw*0.38);
      const nailX=t.tx-t.ux*t.tw*0.42, nailY=t.ty-t.uy*t.tw*0.42;
      thumbDetail+=`<rect x="${n(nailX-nailW/2)}" y="${n(nailY-nailH/2)}" width="${n(nailW)}" height="${n(nailH)}" rx="${n(nailH*0.48)}" fill="${nail}" stroke="${line}" stroke-width="0.7"/>`;
      const badgeX=t.tx-t.ux*t.tw*1.15, badgeY=t.ty-t.uy*t.tw*1.15;
      badges.push(`<circle cx="${n(badgeX)}" cy="${n(badgeY)}" r="${n(Math.max(6.5,t.tw*0.5))}" fill="${color}" stroke="#fff" stroke-width="1.2"/><text x="${n(badgeX)}" y="${n(badgeY+t.tw*0.16)}" text-anchor="middle" font-size="${n(Math.max(9,t.tw*0.64))}" font-weight="800" fill="#fff">1</text>`);
    }
    return `<g class="place-hand">${fill}${details}${thumbDetail}${stroke}${badges.join('')}</g>`;
  }
  function placementSvg(frame, compact){
    const keys=frame.keys&&frame.keys.length?frame.keys:['Do','Re','Mi','Fa','Sol'];
    const keyW=compact?34:46;
    const keyH=compact?70:118;
    const width=keys.length*keyW;
    const handHw=keyW*0.4, handLen=handHw*6, keyBottom=22+keyH, knuckle=keyBottom+handLen*(2/3);
    const height=knuckle+handLen*0.5+handLen*0.4+14;
    const noBlack={Mi:1,Si:1,Mi3:1,Si3:1,Mi5:1};
    const fingerOn={};
    (frame.right||[]).forEach(item=>{fingerOn[item.name]=item.finger;});
    // Left hand is drawn after the right hand, so shared keys should use the left-hand color.
    (frame.left||[]).forEach(item=>{fingerOn[item.name]=item.finger;});
    const whites=keys.map((name,index)=>{
      const finger=fingerOn[name];
      const color=finger?FINGER_COLORS[finger-1]:'';
      const next=name===frame.first;
      const label=noteName(name);
      const stroke=color||(next?'#d26512':'#c9d7e2');
      const wash=color?`<rect x="${index*keyW+2}" y="22" width="${keyW-4}" height="${keyH}" rx="6" fill="${color}"/><rect x="${index*keyW+2}" y="22" width="${keyW-4}" height="${keyH}" rx="6" fill="#fff" fill-opacity="0.55"/>`:`<rect x="${index*keyW+2}" y="22" width="${keyW-4}" height="${keyH}" rx="6" fill="#fffaf4"/>`;
      return `<g>${wash}<rect x="${index*keyW+2}" y="22" width="${keyW-4}" height="${keyH}" rx="6" fill="none" stroke="${stroke}" stroke-width="2"/>${next?`<text x="${index*keyW+keyW/2}" y="14" text-anchor="middle" font-size="13" font-weight="800" fill="#24384a">${clean(label)}</text>`:''}</g>`;
    }).join('');
    const blacks=keys.map((name,index)=>index<keys.length-1&&!noBlack[name]?`<rect x="${(index+1)*keyW-keyW*0.16}" y="22" width="${keyW*0.32}" height="${keyH*0.58}" rx="3" fill="#24384a"/>`:'').join('');
    const hands=drawPlacedHand('right', frame.right, keys, keyW, keyH)+drawPlacedHand('left', frame.left, keys, keyW, keyH);
    return `<svg class="place-keys" viewBox="0 0 ${width} ${height}" role="img" aria-label="Posición de las manos">${whites}${blacks}${hands}</svg>`;
  }
  function handRail(){
    if(!activity||activity.placeHands) return '';
    const frame=placementNow();
    if(!frame) return '';
    return `<div class="hand-rail">${placementSvg(frame, true)}</div>`;
  }
  function placeHandsStep(){
    const frame=placementNow()||Music.placementFrame(activity.notes, activity.hand);
    const intro=activity.challengeIntro?`<p class="challenge-intro">${activity.challengeIntro}</p>`:'';
    const mic=micStream?'':`<button class="btn secondary" type="button" data-mic-ask>🎤 ACTIVAR MICRÓFONO</button><p class="mic-note">Sin micrófono puedes usar la pantalla o las letras C D E F G A B.</p>`;
    return `<div class="hand-position" id="handChooser" role="dialog" aria-modal="true" aria-label="Coloca las manos"><div class="hand-position-card"><div class="eyebrow">ANTES DE EMPEZAR</div><h2>${handSentence()}</h2>${intro}<div class="place-frame">${placementSvg(frame, false)}</div><div class="place-staff">${notePicture(activity.notes[activity.index])}</div>${mic}<button class="btn" type="button" id="startPiece">EMPEZAR</button></div></div>`;
  }
  function handStrip(){
    const step=activity.notes[activity.index];
    const hand=Music.stepHand(step);
    const showLeft=hand==='left'||hand==='both'||activity.hand==='left';
    const showRight=hand!=='left';
    const mark=(side)=>{
      const pitches=(side==='left'?step.left:step.right)||[];
      const active=pitches.map(fingerFor);
      const dots=[1,2,3,4,5].map(finger=>`<i class="finger-dot ${active.includes(finger)?'is-on':''}" style="background:${FINGER_COLORS[finger-1]}">${finger}</i>`).join('');
      return `<b class="hand-lr">${side==='left'?'L':'R'}</b><span>${side==='left'?'Mano izquierda':'Mano derecha'}</span><span class="finger-dots" aria-hidden="true">${dots}</span>`;
    };
    return `<div class="hand-strip" id="handStrip">${showLeft?mark('left'):''}${showRight?mark('right'):''}</div>`;
  }
  function paintKeyFingers(){
    if(activity&&activity.showFingers===false){
      document.querySelectorAll('.white-key').forEach(key=>{key.classList.remove('guide-target');key.querySelector('.key-finger')?.remove();});
      return;
    }
    const step=activity&&activity.notes[activity.index];
    const wanted=step?Music.focusedPitches(step, activity.handFocus||'both'):[];
    if(activity&&activity.type==='gym'){
      document.querySelectorAll('.white-key').forEach(key=>{
        const name=key.dataset.note;
        const finger=gymFinger(name);
        const isTarget=wanted.includes(name);
        key.classList.toggle('guide-target',isTarget);
        key.classList.toggle('chord-held',false);
        const old=key.querySelector('.key-finger');
        if(!finger){old?.remove();return;}
        const badge=old||document.createElement('span');
        badge.className='key-finger'+(isTarget?' is-target':'');
        badge.textContent=String(finger);
        badge.style.background=FINGER_COLORS[finger-1];
        badge.setAttribute('aria-label','Dedo '+finger);
        if(!old) key.append(badge);
      });
      return;
    }
    const allowed=new Set();
    if(step&&step.right&&step.right[0]) positionFor(step.right[0]).notes.forEach(name=>allowed.add(name));
    if(step&&step.left&&step.left[0]) positionFor(step.left[0]).notes.forEach(name=>allowed.add(name));
    if(activity.notes.some(item=>item.left.length)) BASS_POSITION.notes.forEach(name=>allowed.add(name));
    document.querySelectorAll('.white-key').forEach(key=>{
      const name=key.dataset.note;
      const finger=allowed.has(name)?fingerFor(name):0;
      const isTarget=wanted.includes(name);
      key.classList.toggle('guide-target',isTarget);
      key.classList.toggle('chord-held',!!(activity&&activity.collected&&activity.collected.includes(name)));
      const old=key.querySelector('.key-finger');
      if(!finger){old?.remove();return;}
      const badge=old||document.createElement('span');
      badge.className='key-finger'+(isTarget?' is-target':'');
      badge.textContent=String(finger);
      badge.style.background=FINGER_COLORS[finger-1];
      badge.setAttribute('aria-label','Dedo '+finger);
      if(!old) key.append(badge);
    });
  }
  function updateFingerGuide(){
    paintKeyFingers();
    const strip=document.getElementById('handStrip');
    if(strip) strip.outerHTML=handStrip();
  }
  function keyboardRow(sequence, hand, blacksAt){
    const white=sequence.map(note=>{
      // Big label: the computer letter, which is also the English note name. Small label: the name in the
      // chosen naming (solfege), or solfege as a hint for letter readers. Short landscape screens hide the
      // small label, so the big one is never solfege for an English (letter) user.
      const big=LETTER[note]||noteName(note);
      const small=state.noteNames==='letter'?Music.solfege(note):noteName(note);
      return `<button class="white-key" data-note="${note}" aria-label="Tocar ${noteName(note)}"><span class="key-letter" data-i18n-skip>${big}</span><span class="key-name">${small}</span></button>`;
    }).join('');
    const blacks=(blacksAt||[1,2,4,5,6]).map(after=>`<span class="black-key" style="left:${after*(100/sequence.length)}%" aria-hidden="true"></span>`).join('');
    return `<div class="practice-keyboard" data-hand="${hand}" aria-label="Teclado de piano con letras C D E F G A B C"><div class="white-keys">${white}</div>${blacks}</div>`;
  }
  function composerKeyboard(){
    // Teclas táctiles para el modo compositor: se necesita acceso por `data-note`
    // sin depender de `activity` ni de atajos del teclado físico.
    const bass=keyboardRow(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do'], 'left', []);
    const trebleLow=keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'], 'right', []);
    const trebleHigh=keyboardRow(['Re5','Mi5','Fa5','Sol5'], 'right', []);
    return `<div class="composer-keyboard-guide"><span>Toque para grabar: cada tecla añade notas al boceto.</span></div>${bass}${trebleLow}${trebleHigh}`;
  }
  function improvCard(){
    const groove=Music.improvGroove(state.improvGroove);
    return `<section class="plan-card"><div class="eyebrow">IMPROVISAR</div><h2>Improvisar</h2><p>Un blues o una pentatónica de dominio público, solo con teclas blancas. Las teclas verdes son seguras. La puntuación mira la escala y el pulso, sin cortar la música.</p><p><span>${groove.name}</span></p><button class="btn" data-nav="improv">ABRIR IMPROVISACIÓN</button></section>`;
  }
  function clearImprov(){
    if(!improvRun) return;
    (improvRun.timers||[]).forEach(id=>clearTimeout(id));
    improvRun.timers=[];
    improvRun.live=false;
    improvRun.playingTake=false;
  }
  function improvKeyboard(){
    const bass=keyboardRow(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do'], 'left', []);
    const middle=keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'], 'right', []);
    const high=keyboardRow(['Re5','Mi5','Fa5','Sol5'], 'right', []);
    return `<div id="improvKeys">${bass}${middle}${high}</div>`;
  }
  function paintImprovKeys(){
    document.querySelectorAll('#improvKeys [data-note]').forEach(key=>{
      key.classList.toggle('is-safe', Music.improvInScale(state.improvGroove, key.dataset.note));
    });
  }
  function paintImprovScore(){
    const node=document.getElementById('improvScore');
    if(!node||!improvRun) return;
    const score=Music.improvScore(improvRun.notes);
    node.textContent=`En la escala: ${score.scale} de ${score.total}. A tiempo: ${score.beat} de ${score.total}.`;
  }
  function improvPage(){
    clearImprov();
    const groove=Music.improvGroove(state.improvGroove);
    const options=Music.improvList().map(item=>`<option value="${item.id}" ${item.id===groove.id?'selected':''}>${item.name}</option>`).join('');
    const takes=(state.improvTakes||[]).map(take=>`<li><span>${Music.improvGroove(take.groove).name}</span> · <span>${take.events.length} ${take.events.length===1?'nota':'notas'}</span> <button class="btn ghost" data-improv-play="${take.id}">ESCUCHAR</button></li>`).join('');
    const summary=improvSummary?`<p id="improvResult">${improvSummary}</p>`:'<p id="improvResult"></p>';
    improvSummary='';
    return `${heading('Improvisar','Escucha el bajo y los acordes. Toca encima con el teclado, MIDI o el micrófono.')}
      <section class="rhythm-card"><label class="cents-label" for="improvGroove">Estilo</label><select id="improvGroove">${options}</select>
      <p>Las teclas verdes son las notas seguras. Puedes tocar las demás.</p>
      <p>Latencia guardada: ${state.latencyMs||0} ms.</p>
      ${improvKeyboard()}
      <div class="rhythm-judge"><b id="improvBeat" aria-live="polite">1</b> <b id="improvWord">Preparado</b></div>
      <p id="improvScore">En la escala: 0 de 0. A tiempo: 0 de 0.</p>
      ${summary}
      <div class="lesson-controls"><button class="btn" id="improvStart">EMPIEZA EL GROOVE${proBadge()}</button><button class="btn secondary" id="improvStop">PARAR</button><button class="btn ghost" id="improvRecord" aria-pressed="false">GRABAR</button></div>
      <ul class="missed-list">${takes||'<li>No hay tomas todavía.</li>'}</ul>
      <button class="btn ghost" data-nav="home">Volver al inicio</button></section>`;
  }
  function scheduleImprov(){
    if(portraitHold) return;
    if(!improvRun||!improvRun.live) return;
    const groove=Music.improvGroove(improvRun.groove);
    const beatMs=improvRun.beatMs;
    const loopBeats=groove.bars*groove.meter;
    const loopMs=loopBeats*beatMs;
    const now=performance.now();
    const elapsed=now-improvRun.origin;
    const loopIndex=elapsed>=0?Math.floor(elapsed/loopMs):0;
    const loopStart=improvRun.origin+loopIndex*loopMs;
    for(let beat=0; beat<loopBeats; beat++){
      const delay=loopStart+beat*beatMs-now;
      if(delay<0) continue;
      const events=Music.improvBeatEvents(groove.id, beat);
      improvRun.timers.push(setTimeout(()=>{
        if(!improvRun||!improvRun.live) return;
        events.forEach(ev=>ev.notes.forEach(name=>playBackingTone(name)));
        const mark=document.getElementById('improvBeat');
        if(mark) mark.textContent=String((beat%groove.meter)+1);
      }, delay));
    }
    improvRun.timers.push(setTimeout(()=>scheduleImprov(), Math.max(0, loopStart+loopMs-now)));
  }
  function startImprov(){
    if(route!=='improv') return;
    if(requirePremium()) return;
    clearImprov();
    const groove=Music.improvGroove(state.improvGroove);
    const beatMs=60000/Music.effectiveBpm(state.bpm, state.tempoScale);
    const now=performance.now();
    if(!practiceStamp){
      practiceStamp=performance.now();
      clearInterval(practiceFlush);
      practiceFlush=setInterval(flushPracticeSlice, 20000);
    }
    improvRun={live:true, recording:false, recordingStartT:null, playingTake:false, timers:[], notes:[], lastByName:{}, backingUntil:{}, groove:groove.id, beatMs, origin:now+groove.meter*beatMs};
    const word=document.getElementById('improvWord');
    for(let i=0;i<groove.meter;i++){
      improvRun.timers.push(setTimeout(()=>{
        const countNote=Music.improvBeatEvents(groove.id, 0)[0].notes[0];
        playBackingTone(countNote);
        if(word) word.textContent=`Cuenta ${groove.meter-i}`;
      }, i*beatMs));
    }
    scheduleImprov();
    paintImprovKeys();
    openMicForPractice();
  }
  function improvNote(name, fromMic, applyLatency){
    if(!improvRun||!improvRun.live||route!=='improv') return;
    if(!Music.midiFromName(name)) return;
    const now=performance.now();
    if(fromMic){
      const pc=String(name).replace(/[35]$/,'');
      const until=improvRun.backingUntil&&improvRun.backingUntil[pc];
      if(until&&now<until) return;
    }
    const lastByName=improvRun.lastByName||(improvRun.lastByName={});
    if(now-(lastByName[name]||0)<90) return;
    lastByName[name]=now;
    if(!fromMic) playTone(name, 180);
    const latency=applyLatency?Math.min(250, Math.max(0, state.latencyMs||0)):0;
    const when=now-latency;
    // Ignore notes played during the count-in: they should not be scored as the first downbeat.
    if(when-improvRun.origin<0) return;
    const loop=Music.improvGroove(improvRun.groove).bars*Music.improvGroove(improvRun.groove).meter;
    let beat=(when-improvRun.origin)/improvRun.beatMs;
    if(!Number.isFinite(beat)) return;
    const wrapped=beat%loop;
    const timing=Music.judgeTiming(wrapped-Math.round(wrapped));
    const inScale=Music.improvInScale(improvRun.groove, name);
    improvRun.notes.push({name, inScale, timing, t:Math.max(0, Math.round(when-improvRun.origin))});
    if(improvRun.notes.length>=180){
      // `improvRun.notes` is both the live score history and the recording buffer;
      // once we cap it, we keep the opening instead of dropping older notes.
      if(improvRun.notes.length>180) improvRun.notes.pop();
    }
    paintImprovScore();
    const word=document.getElementById('improvWord');
    if(word) word.textContent=inScale?(timing==='on'?'En la escala y a tiempo.':timing==='early'?'En la escala, un poco pronto.':'En la escala, un poco tarde.'):'Esa nota está fuera de la escala.';
  }
  function finishImprov(){
    if(!improvRun||!improvRun.live){clearImprov();return;}
    const notes=improvRun.notes.slice();
    const recording=improvRun.recording;
    const recordingStartT=improvRun.recordingStartT;
    const groove=improvRun.groove;
    const bpm=Math.round(Music.effectiveBpm(state.bpm, state.tempoScale));
    clearImprov();
    const score=Music.improvScore(notes);
    if(recording&&notes.length){
      const takeNotes=recordingStartT==null ? notes : notes.filter(note=>note.t>=recordingStartT);
      if(takeNotes.length){
        state.improvTakes=(state.improvTakes||[]).concat([{id:'i'+Math.random().toString(36).slice(2,8), at:new Date().toISOString(), groove, bpm, events:takeNotes.map(note=>({note:note.name, t:note.t, inScale:note.inScale, timing:note.timing}))}]).slice(-5);
        toast('La toma se guardó en este dispositivo.');
      }
    }
    if(notes.length>=4){
      state.xp+=score.loose>=70?12:6;
      const today=dailyKey();
      if(!state.practiceDays.includes(today)) state.practiceDays.push(today);
      updateStreak();
      trackMissionProgress('improv');
      if(state.dailyCoinDate!==today){state.coins+=40;state.dailyCoinDate=today;}
      if(!state.sessionDays||typeof state.sessionDays!=='object') state.sessionDays={};
      const day=state.sessionDays[today]&&typeof state.sessionDays[today]==='object'?state.sessionDays[today]:{sessions:0,accuracySum:0,accuracyCount:0};
      day.sessions+=1;
      day.accuracySum+=score.loose;
      day.accuracyCount+=1;
      state.sessionDays[today]=day;
      state.sessionHistory=(state.sessionHistory||[]).concat([{date:today, accuracy:score.loose, rhythm:Math.round(score.beat/Math.max(1,score.total)*100), id:'improv'}]).slice(-30);
      endPracticeClock();
    }
    improvSummary=notes.length?`Improvisación lista. En la escala: ${score.scale} de ${score.total}. A tiempo: ${score.beat} de ${score.total}.`:'';
    save();
    if(route==='improv') navigate('improv');
  }
  function playImprovTake(id){
    if(requirePremium()) return;
    const take=(state.improvTakes||[]).find(item=>item.id===id);
    if(!take) return;
    if(improvRun&&improvRun.live&&improvRun.recording){
      const recordingStartT=improvRun.recordingStartT;
      const notes=improvRun.notes||[];
      const takeNotes=recordingStartT==null ? notes : notes.filter(note=>note.t>=recordingStartT);
      if(takeNotes.length){
        const bpm=Math.round(Music.effectiveBpm(state.bpm, state.tempoScale));
        const groove=improvRun.groove;
        state.improvTakes=(state.improvTakes||[]).concat([{
          id:'i'+Math.random().toString(36).slice(2,8),
          at:new Date().toISOString(),
          groove,
          bpm,
          events:takeNotes.map(note=>({note:note.name, t:note.t, inScale:note.inScale, timing:note.timing}))
        }]).slice(-5);
        toast('La toma se guardó al cambiar a otra escucha.');
      }
    }
    clearImprov();
    improvRun={live:false, recording:false, playingTake:true, timers:[], notes:[], lastByName:{}, groove:take.groove, beatMs:60000/take.bpm, origin:performance.now()};
    take.events.forEach(ev=>{
      improvRun.timers.push(setTimeout(()=>{if(improvRun&&improvRun.playingTake) playTone(ev.note, 160);}, ev.t));
    });
    const word=document.getElementById('improvWord');
    if(word) word.textContent='Escuchando la toma.';
  }
  function handsCard(){
    const plan=Music.handsPlan(state.handsLevel||1);
    return `<section class="plan-card"><div class="eyebrow">DOS MANOS</div><h2>Independencia de manos</h2><p>La derecha y la izquierda llevan ritmos distintos. Cada mano tiene su propia precisión. Solo teclas blancas.</p><p><span>Nivel</span> <span>${plan.level} de 8</span> · <span>${plan.label}</span></p><button class="btn" data-nav="hands">EMPEZAR DOS MANOS</button></section>`;
  }
  function clearHands(){
    if(!handsRun) return;
    if(handsRun.raf) cancelAnimationFrame(handsRun.raf);
    (handsRun.timers||[]).forEach(id=>clearTimeout(id));
    handsRun.raf=0;
    handsRun.timers=[];
    handsRun.live=false;
  }
  function handsPage(){
    clearHands();
    const pattern=Music.handsPattern(state.handsLevel||1);
    handsRun={pattern, events:pattern.events.map(ev=>({...ev})), live:false, origin:0, beatMs:60000/Music.effectiveBpm(state.bpm, state.tempoScale), timers:[], raf:0, done:false, wrong:{right:0,left:0}};
    const lane=hand=>{
      const notes=handsRun.events.map((ev,index)=>({...ev,index})).filter(ev=>ev.hand===hand);
      const meter=handsRun.pattern.meter;
      let html='';
      let cursor=0;
      notes.forEach(ev=>{
        if(ev.beat>cursor+0.001) html+=`<div class="rhythm-cell is-rest" style="flex:${ev.beat-cursor}"></div>`;
        html+=`<div class="rhythm-cell is-tap" data-hands-cell="${ev.index}" style="flex:${ev.beats}"><span>${noteName(ev.name)}</span></div>`;
        cursor=ev.beat+ev.beats;
      });
      if(cursor<meter-0.001) html+=`<div class="rhythm-cell is-rest" style="flex:${meter-cursor}"></div>`;
      return html;
    };
    return `${heading('Dos manos','Cada mano sigue su ritmo. La precisión se cuenta por separado.')}
      <section class="rhythm-card"><p><span>Nivel</span> <span>${pattern.level} de 8</span> · <span>${pattern.label}</span></p><p>Latencia guardada: ${state.latencyMs||0} ms.</p>
      <p><span>Mano derecha</span></p><div class="rhythm-track" id="handsRight">${lane('right')}</div>
      <p><span>Mano izquierda</span></p><div class="rhythm-track" id="handsLeft">${lane('left')}</div>
      <b id="handsWord">Preparado</b>
      <p id="handsScore">Derecha: 0 de 0. Izquierda: 0 de 0.</p>
      <p id="handsResult"></p>
      ${keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right',[])}
      ${keyboardRow(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3'],'left',[])}
      <div class="lesson-controls"><button class="btn" id="handsStart">EMPEZAR${proBadge()}</button></div>
      <button class="btn ghost" data-nav="home">Volver al inicio</button></section>`;
  }
  function paintHands(){
    if(!handsRun) return;
    document.querySelectorAll('[data-hands-cell]').forEach(cell=>{
      const ev=handsRun.events[Number(cell.dataset.handsCell)];
      cell.classList.remove('is-on','is-early','is-late','is-miss');
      if(ev&&ev.mark) cell.classList.add('is-'+ev.mark);
    });
    document.querySelectorAll('.practice-keyboard [data-note]').forEach(key=>{
      const which=key.closest('[data-hand]')&&key.closest('[data-hand]').dataset.hand;
      const next=handsRun.events.find(ev=>ev.hand===which&&!ev.mark);
      key.classList.toggle('is-safe', !!(next&&next.name===key.dataset.note));
    });
    const line=hand=>{
      const notes=handsRun.events.filter(ev=>ev.hand===hand);
      const on=notes.filter(ev=>ev.mark==='on').length;
      return `${on} de ${notes.length}`;
    };
    const score=document.getElementById('handsScore');
    if(score) score.textContent=`Derecha: ${line('right')}. Izquierda: ${line('left')}.`;
  }
  function handsFrame(){
    if(portraitHold) return;
    if(!handsRun||!handsRun.live||handsRun.done) return;
    const latency=Math.min(250, Math.max(0, state.latencyMs||0));
    const clock=(performance.now()-latency-handsRun.origin)/handsRun.beatMs;
    let changed=false;
    handsRun.events.forEach(ev=>{
      if(ev.mark) return;
      if(clock>ev.beat+Music.rhythmLateLimit(ev.beats)){ev.mark='miss';changed=true;}
    });
    if(changed) paintHands();
    if(handsRun.events.every(ev=>ev.mark)) finishHands();
    else handsRun.raf=requestAnimationFrame(handsFrame);
  }
  function startHands(){
    if(route!=='hands') return;
    if(requirePremium()) return;
    const level=state.handsLevel||1;
    if(!handsRun||handsRun.done||handsRun.pattern.level!==level) navigate('hands');
    if(route!=='hands'||!handsRun) return;
    clearHands();
    const beatMs=60000/Music.effectiveBpm(state.bpm, state.tempoScale);
    const count=handsRun.pattern.meter;
    const now=performance.now();
    handsRun.events.forEach(ev=>{delete ev.mark;});
    handsRun.beatMs=beatMs;
    handsRun.origin=now+count*beatMs;
    handsRun.done=false;
    handsRun.live=true;
    handsRun.wrong={right:0,left:0};
    handsRun.timers=[];
    const word=document.getElementById('handsWord');
    for(let i=0;i<count;i++){
      handsRun.timers.push(setTimeout(()=>{
        playBackingTone('Do3');
        if(word) word.textContent=`Cuenta ${count-i}`;
      }, i*beatMs));
    }
    paintHands();
    handsRun.raf=requestAnimationFrame(handsFrame);
    if(!practiceStamp){
      practiceStamp=performance.now();
      clearInterval(practiceFlush);
      practiceFlush=setInterval(flushPracticeSlice, 20000);
    }
    openMicForPractice();
  }
  function handsHit(name, when, fromInstrument, hand){
    if(!handsRun||!handsRun.live||handsRun.done||!Music.midiFromName(name)) return;
    const which=hand==='left'||hand==='right'?hand:(String(name).endsWith('3')?'left':'right');
    const latency=fromInstrument?Math.min(250, Math.max(0, state.latencyMs||0)):0;
    const clock=(when-latency-handsRun.origin)/handsRun.beatMs;
    if(!Number.isFinite(clock)||clock<0) return;
    handsRun.events.forEach(ev=>{
      if(ev.mark||ev.hand!==which) return;
      if(clock>ev.beat+Music.rhythmLateLimit(ev.beats)) ev.mark='miss';
    });
    const next=handsRun.events.find(ev=>ev.hand===which&&!ev.mark);
    if(!next){paintHands();if(handsRun.events.every(ev=>ev.mark)) finishHands();return;}
    const delta=clock-next.beat;
    const limit=Music.rhythmLateLimit(next.beats);
    if(delta<-limit||delta>limit){paintHands();return;}
    const word=document.getElementById('handsWord');
    if(name!==next.name){
      handsRun.wrong[which]=(handsRun.wrong[which]||0)+1;
      if(word) word.textContent=which==='left'?'Esa no es la nota de la izquierda.':'Esa no es la nota de la derecha.';
      paintHands();
      if(handsRun.events.every(ev=>ev.mark)) finishHands();
      return;
    }
    if(!fromInstrument) playTone(name, 180);
    next.mark=Music.judgeTiming(delta);
    if(word) word.textContent=next.mark==='on'?'A tiempo':next.mark==='early'?'Pronto':'Tarde';
    paintHands();
    if(handsRun.events.every(ev=>ev.mark)) finishHands();
  }
  function finishHands(){
    if(!handsRun||handsRun.done) return;
    handsRun.done=true;
    handsRun.live=false;
    clearHands();
    const acc=hand=>{
      const notes=handsRun.events.filter(ev=>ev.hand===hand);
      const on=notes.filter(ev=>ev.mark==='on').length;
      return Math.round(on/Math.max(1, notes.length)*100);
    };
    const right=acc('right');
    const left=acc('left');
    const gate=Math.min(right, left);
    const xp=gate>=90?20:gate>=75?12:6;
    state.xp+=xp;
    state.handsLevel=Music.nextHandsLevel(state.handsLevel, gate);
    const today=dailyKey();
    if(!state.practiceDays.includes(today)) state.practiceDays.push(today);
    updateStreak();
    trackMissionProgress('hands');
    if(state.dailyCoinDate!==today){state.coins+=40;state.dailyCoinDate=today;}
    if(!state.sessionDays||typeof state.sessionDays!=='object') state.sessionDays={};
    const day=state.sessionDays[today]&&typeof state.sessionDays[today]==='object'?state.sessionDays[today]:{sessions:0,accuracySum:0,accuracyCount:0};
    day.sessions+=1;
    day.accuracySum+=gate;
    day.accuracyCount+=1;
    state.sessionDays[today]=day;
    if(coachIntent==='hands'){markSession('coach');coachIntent='';}
    state.sessionHistory=(state.sessionHistory||[]).concat([{date:today, accuracy:gate, rhythm:gate, id:'hands'}]).slice(-30);
    endPracticeClock();
    save();
    const result=document.getElementById('handsResult');
    if(result) result.textContent=`Manos listas. Derecha: ${right}%. Izquierda: ${left}%. Siguiente nivel ${state.handsLevel} de 8.`;
    const word=document.getElementById('handsWord');
    if(word) word.textContent='Manos listas.';
    paintHands();
  }
  function keyboard(){
    const birthday=activity?.type==='song'&&getSong(activity.id)?.keyboard==='birthday';
    const pitches=activity.notes.flatMap(step=>Music.stepPitches(step));
    const bass=pitches.some(note=>String(note).endsWith('3'));
    const rows=[];
    if(bass) rows.push(keyboardRow(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do'],'left'));
    const needsHigh=pitches.some(note=>['Re5','Mi5','Fa5','Sol5'].includes(note));
    if(birthday) rows.push(keyboardRow(['Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'],'right',[1,2,4,5,7]));
    else if(needsHigh) rows.push(keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'],'right',[1,2,4,5,6,8,9,11]));
    else rows.push(keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right'));
    return `<div class="keyboard-guide"><span>Letras del ordenador: C Do, D Re, E Mi, F Fa, G Sol, A La, B Si. La letra sigue la nota esperada; Mayús o 8 suben la octava.</span></div>${rows.join('')}`;
  }
  const DUR_WORD={e:'corchea',q:'negra',h:'blanca',w:'redonda',t:'3 pulsos'};
  function stepLabel(step){
    if(!step) return '';
    if(step.rest) return 'Silencio';
    const focus=(activity&&activity.handFocus)||'both';
    if(step.chord && focus!=='both'){
      const ids=Music.focusedPitches(step, focus);
      if(ids.length===1) return prettyName(ids[0]);
      if(ids.length) return ids.map(id=>Music.solfege(id)).join(' · ');
    }
    if(step.chord==='Do') return 'Acorde de Do';
    if(step.chord==='Fa') return 'Acorde de Fa';
    if(step.chord==='Sol') return 'Acorde de Sol';
    if(step.chord==='Lam') return 'Acorde de Lam';
    const ids=(activity&&focus!=='both')?Music.focusedPitches(step, focus):Music.stepPitches(step);
    if(ids.length===1) return prettyName(ids[0]);
    return ids.map(id=>Music.solfege(id)).join(' · ');
  }
  function scoreTimeline(){
    if(!activity)return '';
    const width=Math.max(630,activity.notes.length*68+40);
    const notes=activity.notes.map((step,i)=>{
      const x=46+i*68;
      const names=step.rest?'—':Music.stepPitches(step).map(id=>LETTER[id]).join('+');
      const fill=i===activity.index?'#0d83cd':i<activity.index?'#6ec6ac':'#2e4457';
      return `<g class="score-note ${i<activity.index?'scored':''} ${i===activity.index?'score-current':''}" data-score-index="${i}">
        ${i===activity.index?`<rect x="${x-28}" y="12" width="56" height="92" rx="9" fill="#d8f3e9"/>`:''}
        <circle cx="${x}" cy="48" r="16" fill="${step.rest?'none':fill}" stroke="${fill}" stroke-width="2"/>
        <text x="${x}" y="52" text-anchor="middle" font-size="10" font-weight="800" fill="${step.rest?fill:'#fff'}">${names}</text>
        <text x="${x}" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#466c85">${DUR_WORD[step.dur]||'negra'}</text>
      </g>`;
    }).join('');
    const current=activity.notes[activity.index];
    return `<div class="score-timeline" id="scoreTimeline" aria-label="Secuencia del ejercicio">
      <svg viewBox="0 0 ${width} 110" width="${width}" height="110" role="img" aria-label="Secuencia musical; nota actual ${stepLabel(current)}">${notes}</svg>
    </div>`;
  }
  function updateScore(){
    const node=document.getElementById('scoreTimeline');
    if(node){node.outerHTML=scoreTimeline();const fresh=document.getElementById('scoreTimeline');fresh.scrollLeft=Math.max(0,activity.index*70-120);}
  }
  function micStatusNow(){return Mic.statusLabel(micSession, performance.now());}
  function listenPanel(){
    const label=micStatusNow();
    const live=label==='listening';
    return `<div class="listen-panel" id="listenPanel"><div class="listen-row"><span class="listen-dot ${live?'live':label}" id="listenDot"></span><span id="listenState">${Mic.copyKey(label)}</span><button type="button" class="mic-resume" id="micResume" data-mic-ask ${live?'hidden':''}>Activar micrófono</button><b class="heard-note" id="heardNote" aria-live="polite">—</b></div><div class="level-meter" aria-label="Nivel del micrófono"><span id="levelFill"></span></div><p class="mic-hint" id="micHint" hidden></p><small id="micDebugLine" ${state.micDebug?'':'hidden'}></small></div>`;
  }
  function micToggleButton(){
    return micStatusNow()==='listening'
      ? '<button class="btn ghost" id="enableMic" disabled>🎤 ESCUCHANDO</button>'
      : '<button class="btn ghost" data-mic-ask id="enableMic">🎤 ACTIVAR MICRÓFONO</button>';
  }
  function handChooser(){
    return '';
  }
  function pieceUsesBoth(){return !!(activity&&activity.notes.some(step=>step.left.length&&step.right.length));}
  function handsInScore(){return !!(activity&&activity.notes.some(step=>step.left.length)&&activity.notes.some(step=>step.right.length));}
  function metroBar(){
    const duetPartControl=state.duet?`<label class="cents-label">Mi parte</label><select id="duetPart" aria-label="Parte del dúo"><option value="primo" ${state.duetPart!=='secondo'?'selected':''}>Yo toco el primo</option><option value="secondo" ${state.duetPart==='secondo'?'selected':''}>Yo toco el secondo</option></select>`:'';
    const songNow=activity&&activity.type==='song'?getSong(activity.id):null;
    const leadControls=songNow&&Music.leadSymbol(songNow, 0)?`<label class="cents-label">Estilo</label><select id="backingStyle" aria-label="Estilo del acompañamiento"><option value="block" ${state.backingStyle==='block'?'selected':''}>Bloque</option><option value="broken" ${state.backingStyle==='broken'?'selected':''}>Arpegio</option><option value="waltz" ${state.backingStyle==='waltz'?'selected':''}>Vals</option></select><label class="cents-label">Parte</label><select id="leadRole" aria-label="Quién toca la melodía"><option value="melody" ${state.leadRole!=='chords'?'selected':''}>Yo toco la melodía</option><option value="chords" ${state.leadRole==='chords'?'selected':''}>Yo toco los acordes</option></select>`:'';
    const hands=(handsInScore()||state.duet)?`<div class="hand-focus" role="group" aria-label="Manos por separado"><button class="btn ${activity.handFocus==='left'?'':'secondary'}" data-focus="left">Solo izquierda</button><button class="btn ${(activity.handFocus||'both')==='both'?'':'secondary'}" data-focus="both">Las dos</button><button class="btn ${activity.handFocus==='right'?'':'secondary'}" data-focus="right">Solo derecha</button></div>`:'';
    const tempoNow=shownTempo();
    return `<div class="practice-tools">${hands}<div class="metro" id="metro"><div class="practice-keep"><span class="metro-dot" id="metroDot"></span><b id="metroBeat">${state.waitMode?'Espera':state.rhythmOff?'Sin ritmo':'1'}</b><label class="cents-label">Tempo <b id="tempoRead">${tempoNow}</b>%</label><input id="tempoScale" type="range" min="50" max="100" step="5" value="${tempoNow}" aria-label="Tempo"><label class="debug-label"><input id="waitModePlay" type="checkbox" ${state.waitMode?'checked':''}><span>Modo espera</span></label></div><div class="metro-extra"><label class="cents-label">BPM <b id="bpmRead">${state.bpm}</b></label><input id="bpmRange" type="range" min="40" max="160" step="1" value="${state.bpm}" aria-label="BPM"><label class="debug-label"><input id="metroClick" type="checkbox" ${state.metroClick?'checked':''}><span>Clic</span></label><label class="debug-label"><input id="rhythmOffPlay" type="checkbox" ${state.rhythmOff?'checked':''}><span>Practicar sin ritmo</span></label><label class="debug-label"><input id="backingPlay" type="checkbox" ${state.backing?'checked':''}><span>Acompañamiento</span></label>${leadControls}<label class="debug-label"><input id="duetPlay" type="checkbox" ${state.duet?'checked':''}><span>Dúo</span></label>${duetPartControl}</div></div>
    <div class="loop-bar"><button class="btn secondary" id="markLoopStart">INICIO DEL FRAGMENTO</button><button class="btn secondary" id="markLoopEnd">FIN DEL FRAGMENTO</button><span id="loopStatus">${activity.loopEnabled?`Repetición ${activity.loopClean||0} de ${state.loopGoal}`:'Sin fragmento'}</span><label class="debug-label"><input id="loopAutoPlay" type="checkbox" ${state.loopAutoTempo?'checked':''}><span>+5% al acertar</span></label></div></div>`;
  }
  function playPage(){
    if(!activity)return home();
    const step=activity.notes[activity.index],percent=Math.round(activity.index/activity.notes.length*100);
    const modeLabel=activity.hand==='both'?'Ambas':activity.hand==='left'?'Izquierda':'Derecha';
    const songNow=activity.type==='song'?getSong(activity.id):null;
    const symbol=step.chord||(songNow?Music.leadSymbol(songNow, activity.expectedBeat):'');
    const chordHint=Music.stepPitches(step).length>1?'<p class="chord-note">Con el micrófono basta la nota más grave del acorde. La detección es aproximada.</p>':'';
    const coachHelp=activity.type==='coach'?'Toca estas notas. Son las que el plan ha elegido para hoy.':'';
    return `<div class="lesson-top"><button class="back-btn" id="leaveLesson" aria-label="Salir de la lección">‹</button><div style="flex:1"><div class="lesson-header"><div><h1>${clean(activity.title)}</h1><p>Nota ${activity.index+1} de ${activity.notes.length}</p></div><span class="small-settings">${modeLabel}</span></div>${progressBarActivity(percent)}</div></div>
    <section class="lesson-stage${noteView()==='fall'?' fall-view':''}" id="lessonStage">
      <div class="target-display">${symbol?`<div class="chord-symbol">${symbol}</div>`:''}<div class="note-label">${step.rest?'SILENCIO':'TOCA ESTA NOTA'}</div><div class="target-note" id="targetNote">${stepLabel(step)}</div></div>
      ${handRail()}
      ${handStrip()}
      ${metroBar()}
      ${notePicture(step)}
      <div class="lesson-feedback" id="lessonFeedback" role="status" aria-live="polite">🎹 Esperando una nota · toca o activa el micrófono</div>
      ${listenPanel()}
      ${chordHint}
      <div class="stage-keys">${keyboard()}</div>
      ${scoreTimeline()}
      <p class="lesson-help">${coachHelp||(activity.type==='welcome'?'Toca la nota grande. Cuatro aciertos y el minuto es tuyo.':activity.type==='gym'?'Sigue el metrónomo. Si aciertas, la siguiente vuelta va un poco más rápido.':activity.type==='warmup'?'Recorre Do, Re, Mi, Fa y Sol para soltar los dedos.':activity.type==='review'?'Estas notas fallaron antes. Tócalas otra vez para espaciar el repaso.':activity.type==='sight'?'Lee cada nota y tócala. Cuentan el micrófono, MIDI y el teclado. Si la precisión es alta, el siguiente ejercicio sube de nivel.':activity.type==='lesson'?clean(getLesson(activity.id).tip):(getSong(activity.id)&&getSong(activity.id).keyboard==='birthday'?'Cumpleaños feliz: toca las letras G, A, B, C, D, E y F en orden.':'Sigue las notas de la canción, una por una.'))}</p>
    </section>
    <div class="lesson-controls"><button class="btn secondary" id="hearTarget">🔊 ESCUCHAR NOTA</button><button class="btn secondary" id="demoSequence">▶ ESCUCHAR FRAGMENTO</button>${activity.type==='song'?`<button class="btn ghost" id="togglePerform" aria-pressed="${activity.perform?'true':'false'}">${activity.perform?'PRÁCTICA':'ACTUACIÓN'}</button><button class="btn ghost" id="toggleRecord" aria-pressed="${activity.recording?'true':'false'}">${activity.recording?'DETENER TOMA':'GRABAR TOMA'}</button>`:''}<button class="btn ghost" id="toggleFall" aria-pressed="${noteView()==='fall'?'true':'false'}">${noteView()==='fall'?'PENTAGRAMA':'NOTAS QUE CAEN'}</button><button class="btn ghost" id="toggleLoop" aria-pressed="${activity.loopEnabled}">⟳ ${activity.loopEnabled?'QUITAR BUCLE':'REPETIR 4 NOTAS'}</button>${(activity.type==='song'||activity.type==='lesson')?'<button class="btn ghost" id="shareActivity">COMPARTIR ENLACE</button>':''}${micToggleButton()}<button class="btn ghost" data-nav="diagnose">DIAGNÓSTICO</button><button class="btn ghost" data-nav="calibrate">PROBAR DO</button><button class="btn ghost" id="enableMidi">🎹 MIDI</button></div>
    <div class="source-status" id="sourceStatus">Teclado del ordenador: C D E F G A B. Si la nota esperada es aguda, esa letra la toca. Mayús+letra fuerza la octava 5 y 8 es Do agudo. La pantalla, el micrófono y MIDI también valen.</div>
    ${activity.placeHands?placeHandsStep():''}`;
  }
  function progressBarActivity(percent){return `<div class="lesson-progress" aria-label="Progreso del ejercicio"><span id="activityBar" style="width:${percent}%"></span></div>`}
  let takeTimers=[];
  function clearTakePlayback(){takeTimers.forEach(id=>clearTimeout(id));takeTimers=[];}
  function rememberTake(note, ok, appNote){
    if(!activity||activity.type!=='song'||!activity.recording) return;
    const notes=Array.isArray(note)?note:[note];
    const validNotes=notes.filter(n=>n in NOTES);
    if(!validNotes.length) return;
    if(!activity.recordStarted) activity.recordStarted=performance.now();
    activity.recordEvents=activity.recordEvents||[];
    if(activity.recordEvents.length>=180) return;
    const t=Math.round(performance.now()-activity.recordStarted);
    validNotes.forEach(n=>{
      if(activity.recordEvents.length>=180) return;
      const event={note:n, t, ok:!!ok};
      if(appNote) event.app=true;
      activity.recordEvents.push(event);
    });
  }
  function soundDuet(name){
    playTone(name, 160);
    rememberTake(name, true, true);
  }
  function saveTake(){
    if(!activity||activity.type!=='song') return null;
    const events=(activity.recordEvents||[]).slice();
    activity.recording=false;
    activity.recordEvents=[];
    activity.recordStarted=0;
    if(!events.length) return null;
    if(!state.takes||typeof state.takes!=='object') state.takes={};
    const take={id:'t'+Date.now().toString(36), at:new Date().toISOString(), bpm:state.bpm, hand:activity.handFocus||'both', events};
    state.takes[activity.id]=(state.takes[activity.id]||[]).concat(take).slice(-5);
    save();
    return take;
  }
  function playSavedTake(id){
    if(!activity) return;
    const take=((state.takes&&state.takes[activity.id])||[]).find(item=>item.id===id);
    if(!take) return;
    clearTakePlayback();
    take.events.forEach(ev=>{takeTimers.push(setTimeout(()=>playTone(ev.note, 120), ev.t));});
  }
  function takesPanel(songId){
    const list=(state.takes&&state.takes[songId])||[];
    if(!list.length) return '<section class="plan-card empty-state"><h2>Tomas guardadas</h2><p>No hay tomas todavía. Graba una toma durante una canción y aparecerá aquí.</p></section>';
    const cards=[...list].reverse().map(take=>{
      const overlay=Music.takeOverlay(activity.notes, take.events, take.hand||'both');
      const ref=overlay.rows.map(row=>`<span class="take-dot">${row.ref?clean(noteName(row.ref)):'—'}</span>`).join('');
      const got=overlay.rows.map(row=>`<span class="take-dot ${row.match?'is-on':row.played?'is-off':''}">${row.played?clean(noteName(row.played)):'—'}</span>`).join('');
      return `<article class="take-card"><p><button class="btn secondary" data-play-take="${take.id}">ESCUCHAR TOMA</button> <span>${overlay.matched} de ${overlay.expected}</span></p><p>La partitura</p><div class="take-row" aria-label="Comparación con la partitura">${ref}</div><p>Tu toma</p><div class="take-row">${got}</div></article>`;
    }).join('');
    return `<section class="plan-card"><h2>Tomas guardadas</h2><p>Verde coincide con la partitura. Rojo es otra nota.</p>${cards}</section>`;
  }
  function resultPage(){if(!activity)return home();const count=activity.correct,accuracy=Math.round(activity.correct/Math.max(1,activity.attempts)*100);const stars=accuracy>=95?3:accuracy>=75?2:1;const isLesson=activity.type==='lesson',data=isLesson?getLesson(activity.id):getSong(activity.id);
    const rhythm=activity.timed?Math.round(activity.onTime/activity.timed*100):null;
    const misses=Array.isArray(activity.missLog)?activity.missLog.length:0;
    const nextNav=activity.type==='sight'?'musicianship':activity.type==='welcome'||activity.type==='review'||activity.type==='warmup'||activity.type==='gym'||activity.type==='coach'?'home':isLesson?'path':'songs';
    const doneTitle=activity.type==='coach'?'¡Ejercicio de 5 minutos listo!':activity.type==='sight'?'¡Lectura lista!':activity.type==='welcome'?'¡Primer minuto listo!':activity.type==='review'?'¡Repaso completado!':activity.type==='warmup'?'¡Calentamiento listo!':activity.type==='gym'?'¡Técnica lista!':activity.type==='mistakes'?'¡Fallos repasados!':isLesson?'¡Lección completada!':'¡Canción completada!';
    const sightLine=activity.type==='sight'?`<p><span>Siguiente nivel</span> <span>${state.sightLevel||1} de 8</span></p>`:'';
    return `<div class="result"><div class="result-burst">${celebrationEmoji()}</div><h1>${doneTitle}</h1>${misses?`<p>${misses} notas se quedaron fuera.</p>`:'<p>¡Has llegado hasta la última nota!</p>'}${sightLine}<div class="stars" aria-label="${stars} ${stars===1?'estrella':'estrellas'}">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div><div class="result-stats"><div><strong>${accuracy}%</strong><small>Precisión</small></div><div><strong>${rhythm==null?'Sin ritmo':rhythm+'%'}</strong><small>Ritmo</small></div><div><strong>${count}</strong><small>Notas correctas</small></div><div><strong>+${activity.awardedXP||0}</strong><small>XP nuevos</small></div></div><p>${activity.awardedCoins?`<span class="coin-price">${coinIcon(16)}<span>+${activity.awardedCoins} monedas por practicar hoy.</span></span> `:''}<span>${activity.newChest?'🎁 ¡Has desbloqueado un cofre! Ve a Recompensas para abrirlo.':'Mejora tus estrellas repitiendo la actividad.'}</span></p><div class="actions">${misses?`<button class="btn secondary" id="replayMistakes">REPETIR FALLOS</button>`:''}<button class="btn secondary" id="retryActivity">REPETIR</button><button class="btn secondary" id="shareResult">COMPARTIR RESULTADO</button><button class="btn" data-nav="${nextNav}">CONTINUAR →</button>${activity.newChest?'<button class="btn gold" data-nav="rewards">VER COFRES</button>':''}</div>${activity.type==='song'?takesPanel(activity.id):''}</div>`}
  const DIAG_NOTES=['Do','Mi','Sol'];
  let diagStep=0, diagRows=[], diagNoise=[], diagPeak=0;
  function diagnosePage(){
    const rows=diagRows.map(row=>`<li>${row.ok?'✓':'✕'} <span>${prettyName(row.target)}</span> → <span>${row.heard?prettyName(row.heard):'—'}</span> <small>${row.hz?row.hz.toFixed(1)+' Hz':''} · ${Math.round((row.conf||0)*100)}%</small></li>`).join('');
    const noise=diagNoise.length?diagNoise.slice().sort((a,b)=>a-b)[Math.floor(diagNoise.length/2)]:0;
    const tips=[];
    if(!micStream) tips.push('Permite el micrófono en el navegador y pulsa Activar micrófono.');
    if(noise>0.02) tips.push('Hay ruido de fondo. Aléjate de ventiladores y acércate al piano.');
    const weakTip='La señal es débil. Acerca el micrófono o toca un poco más fuerte.';
    const btTip='Los auriculares Bluetooth pueden retrasar lo que oyes. Para practicar, usa el altavoz o auriculares con cable.';
    const weakStyle=(diagPeak>0&&diagPeak<0.03)?'':'display:none';
    return `${heading('Diagnóstico del micrófono','Mide el ruido y comprueba Do, Mi y Sol.')}<section class="calibrate-card"><p>Toca Do, luego Mi y luego Sol. Cada línea muestra la nota oída, la octava y la confianza. La detección de acordes por micrófono sigue siendo aproximada.</p>${listenPanel()}<p id="diagNoise">Ruido de la sala: ${noise?noise.toFixed(3):'—'}</p><ol class="diag-list" id="diagList">${rows||'<li>Aún no hay notas.</li>'}</ol><ul class="diag-tips">${tips.map(tip=>`<li>${tip}</li>`).join('')}<li id="weakSignalHint" style="${weakStyle}">${weakTip}</li><li>${btTip}</li></ul><div class="lesson-controls">${micStream?'':'<button class="btn" data-mic-ask>🎤 ACTIVAR MICRÓFONO</button>'}<button class="btn" id="recalibrateMic">RECALIBRAR</button><button class="btn ghost" data-nav="profile">Volver al perfil</button></div></section>`;
  }
  function noteDiagnostic(frame){
    if(!frame) return;
    if(frame.level<0.015){diagNoise.push(frame.level);if(diagNoise.length>40)diagNoise.shift();}
    else if(frame.level>diagPeak) diagPeak=frame.level;
    const weak=document.getElementById('weakSignalHint');
    if(weak) weak.style.display=(diagPeak>=0.015&&diagPeak<0.04)?'':'none';
    const noiseNode=document.getElementById('diagNoise');
    if(noiseNode&&diagNoise.length){
      const noise=diagNoise.slice().sort((a,b)=>a-b)[Math.floor(diagNoise.length/2)];
      const text=`Ruido de la sala: ${noise.toFixed(3)}`;
      if(noiseNode.dataset.source!==text){noiseNode.dataset.source=text;noiseNode.textContent=text;}
    }
    if(!frame.emit||diagStep>=DIAG_NOTES.length) return;
    const target=DIAG_NOTES[diagStep];
    const ok=frame.emit===target;
    diagRows.push({target,heard:frame.emit,hz:frame.frequency,conf:frame.confidence,ok});
    if(ok) diagStep++;
    const list=document.getElementById('diagList');
    if(list) list.innerHTML=diagRows.map(row=>`<li>${row.ok?'✓':'✕'} ${prettyName(row.target)} → ${prettyName(row.heard)} <small>${row.hz?row.hz.toFixed(1):''} Hz · ${Math.round((row.conf||0)*100)}%</small></li>`).join('');
  }
  function calibratePage(){
    return `${heading('Prueba el micrófono','Toca un Do para confirmar que te oímos.')}<section class="calibrate-card"><div class="note-label">TOCA ESTA NOTA</div><div class="target-note">C · Do</div><p>Toca el Do central o el Do agudo en tu piano, con una nota clara. Si el micrófono falla, las lecciones siguen en la pantalla y con las letras del ordenador.</p>${listenPanel()}${micStream?'':`<button class="btn" data-mic-ask>🎤 ACTIVAR MICRÓFONO</button>`}<p id="calibrateResult">Aún no oímos un Do.</p><button class="btn" id="calibrateDone" disabled>EMPEZAR A PRACTICAR</button><button class="btn ghost" data-nav="home">Volver al inicio</button></section>`;
  }
  const THEORY=[
    {id:'values', title:'Valores de las notas', body:'La redonda dura cuatro pulsos, la blanca dos, la negra uno y la corchea medio pulso.', questions:[
      {q:'¿Cuál dura más?', choices:['Una corchea','Una redonda'], answer:1},
      {q:'¿Cuántos pulsos vale una blanca?', choices:['Uno','Dos','Cuatro'], answer:1},
      {q:'Dos corcheas juntas valen…', choices:['Un pulso','Dos pulsos'], answer:0}
    ]},
    {id:'meter', title:'Compases', body:'El compás de 4/4 tiene cuatro negras. El de 3/4 tiene tres. El número de arriba dice cuántos pulsos entran.', questions:[
      {q:'¿Cuántas negras caben en un compás de 4/4?', choices:['Tres','Cuatro'], answer:1},
      {q:'Un vals suele ir en…', choices:['4/4','3/4'], answer:1},
      {q:'El número de arriba del compás indica…', choices:['Cuántos pulsos hay','Qué dedo usar'], answer:0}
    ]},
    {id:'accidentals', title:'Sostenidos y bemoles', body:'Un sostenido sube la nota. Un bemol la baja. En el teclado de estas lecciones tocamos blancas; la armadura se lee para entender la tonalidad.', questions:[
      {q:'Un sostenido hace la nota…', choices:['Más grave','Más aguda'], answer:1},
      {q:'Un bemol hace la nota…', choices:['Más grave','Más aguda'], answer:0},
      {q:'Fa sostenido está…', choices:['Por encima de Fa','Por debajo de Fa'], answer:0}
    ]},
    {id:'keys', title:'Tonalidades de Do, Sol y Fa', body:'Do mayor no altera ninguna nota. Sol mayor tiene un sostenido, el Fa. Fa mayor tiene un bemol, el Si.', questions:[
      {q:'¿Qué tonalidad no altera ninguna nota?', choices:['Sol mayor','Do mayor'], answer:1},
      {q:'Sol mayor altera…', choices:['El Fa','El Si'], answer:0},
      {q:'Fa mayor altera…', choices:['El Fa','El Si'], answer:1}
    ]},
    {id:'scales', title:'La escala de Do', body:'Do mayor es Do, Re, Mi, Fa, Sol, La, Si y Do agudo. Hay un semitono entre Mi y Fa, y entre Si y Do.', questions:[
      {q:'Después de Mi viene…', choices:['La nota Fa','La nota Sol'], answer:0},
      {q:'Entre Mi y Fa hay…', choices:['Un tono','Un semitono'], answer:1},
      {q:'La escala de Do mayor termina en…', choices:['La nota Si','Do agudo'], answer:1}
    ]}
  ];
  let earMode='hub', earRound=[], earIndex=0, earScore=0, echoAt=0, sightNotes=[], sightIndex=0, sightMiss=0, theoryId='', theoryQ=0, earXp=0;
  function startEar(kind){
    if(requirePremium()) return;
    const seed=(Date.now()%100000)+kind.length*13;
    earMode=kind; earIndex=0; earScore=0; echoAt=0; sightIndex=0; sightMiss=0;
    if(kind==='highlow') earRound=Array.from({length:4},(_,i)=>Music.earHighLow(seed+i*19));
    else if(kind==='interval') earRound=Array.from({length:4},(_,i)=>Music.earInterval(seed+i*23));
    else if(kind==='chord') earRound=Array.from({length:4},(_,i)=>Music.earChord(seed+i*29));
    else if(kind==='rhythm') earRound=[Music.echoPattern(seed, 4)];
    else if(kind==='sight'){
      sightNotes=Music.sightPhrase(state.placement&&state.placement.level||'beginner', seed);
      while(sightNotes[sightIndex]&&sightNotes[sightIndex].rest) sightIndex++;
      earRound=[];
    }
    navigate('musicianship');
    openMicForPractice();
  }
  function grantMusicianship(kind, xp){
    state.xp+=xp;
    if(kind==='theory'){
      if(!state.musicianship.theory.includes(theoryId)) state.musicianship.theory.push(theoryId);
    }else state.musicianship[kind]=(state.musicianship[kind]||0)+1;
    const today=dailyKey();
    if(!state.practiceDays.includes(today)) state.practiceDays.push(today);
    updateStreak();
    earXp=xp;
    earMode='done';
    save();
    navigate('musicianship');
    toast(`+${xp} XP`);
  }
  function finishEar(kind){
    const good=kind==='sight'?sightMiss<=1:kind==='rhythm'?true:earScore>=3;
    grantMusicianship(kind, good?8:3);
  }
  function playEarPrompt(){
    const item=earRound[earIndex];
    if(!item) return;
    if(earMode==='highlow'){playTone(item.a); setTimeout(()=>playTone(item.b), 520);}
    else if(earMode==='interval'){playTone(item.low); setTimeout(()=>playTone(item.high), 520);}
    else if(earMode==='chord') item.notes.forEach(playTone);
    else if(earMode==='rhythm') item.forEach((name,i)=>setTimeout(()=>playTone(name), i*460));
  }
  function answerEar(value){
    const item=earRound[earIndex];
    if(!item) return;
    const ok=earMode==='highlow'?(value==='first'?item.firstHigher:!item.firstHigher):earMode==='interval'?value===item.answer:value===item.quality;
    if(ok) earScore++;
    earIndex++;
    if(earIndex>=earRound.length) finishEar(earMode);
    else navigate('musicianship');
  }
  function musicianshipNote(note){
    if(earMode==='rhythm'){
      const want=earRound[0][echoAt];
      if(note===want){
        echoAt++;
        if(echoAt>=earRound[0].length) finishEar('rhythm');
        else navigate('musicianship');
      }else{echoAt=0; toast('Otra vez desde el principio.'); navigate('musicianship');}
      return;
    }
    if(earMode!=='sight') return;
    const step=sightNotes[sightIndex];
    if(!step||step.rest) return;
    const want=step.right[0]||step.left[0];
    if(note===want){
      sightIndex++;
      while(sightNotes[sightIndex]&&sightNotes[sightIndex].rest) sightIndex++;
      if(sightIndex>=sightNotes.length) finishEar('sight');
      else navigate('musicianship');
    }else{sightMiss++; toast('Busca la nota del pentagrama.');}
  }
  function openTheory(id){
    if(requirePremium()) return;
    theoryId=id; theoryQ=0; earScore=0; earMode='theory';
    navigate('musicianship');
  }
  function answerTheory(choice){
    const lesson=THEORY.find(item=>item.id===theoryId);
    if(!lesson) return;
    if(Number(choice)===lesson.questions[theoryQ].answer) earScore++;
    theoryQ++;
    if(theoryQ>=lesson.questions.length){
      const first=!state.musicianship.theory.includes(theoryId);
      grantMusicianship('theory', first&&earScore>=2?10:2);
    }else navigate('musicianship');
  }
  function musicianshipPage(){
    if(earMode==='done') return `${heading('Ronda lista','El XP ya está en tu perfil.')}<section class="plan-card"><h2>+${earXp} XP</h2><button class="btn" data-ear="hub">VOLVER A MÚSICOS</button></section>`;
    if(earMode==='theory'){
      const lesson=THEORY.find(item=>item.id===theoryId);
      const question=lesson.questions[theoryQ];
      return `${heading(lesson.title,'Mini lección')}<section class="plan-card"><p>${lesson.body}</p><h2>${question.q}</h2><div class="ear-actions">${question.choices.map((choice,index)=>`<button class="btn ${index?'secondary':''}" data-theory-choice="${index}">${choice}</button>`).join('')}</div></section>`;
    }
    if(earMode==='sight'){
      const step=sightNotes[sightIndex];
      const drawing=step?Music.drawCurrent(step):'';
      const bass=sightNotes.some(item=>Music.stepPitches(item).some(name=>String(name).endsWith('3')));
      const keys=`${bass?keyboardRow(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do'],'left'):''}${keyboardRow(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right')}`;
      return `${heading('Lectura a primera vista','Toca la nota que ves. El nivel sigue tu prueba de hoy.')}<section class="plan-card"><p>Nota ${Math.min(sightNotes.length, sightIndex+1)} de ${sightNotes.length}</p><div class="staff">${drawing}</div>${keys}</section>`;
    }
    if(earMode==='rhythm'){
      return `${heading('Eco de ritmo','Escucha y repite las notas en el mismo orden.')}<section class="plan-card"><p>Nota ${echoAt+1} de ${earRound[0].length}</p><button class="btn" id="playEar">ESCUCHAR</button>${keyboardRow(['Do','Re','Mi','Fa','Sol'],'right',[1,2,4])}</section>`;
    }
    if(earMode==='highlow'||earMode==='interval'||earMode==='chord'){
      const titles={highlow:'¿Cuál es más aguda?', interval:'¿Qué intervalo oyes?', chord:'¿Mayor o menor?'};
      const buttons=earMode==='highlow'
        ? `<button class="btn" data-ear-answer="first">LA PRIMERA</button><button class="btn secondary" data-ear-answer="second">LA SEGUNDA</button>`
        : earMode==='interval'
          ? `<button class="btn" data-ear-answer="2">SEGUNDA</button><button class="btn secondary" data-ear-answer="3">TERCERA</button><button class="btn secondary" data-ear-answer="5">QUINTA</button><button class="btn secondary" data-ear-answer="8">OCTAVA</button>`
          : `<button class="btn" data-ear-answer="mayor">MAYOR</button><button class="btn secondary" data-ear-answer="menor">MENOR</button>`;
      return `${heading(titles[earMode],`Pregunta ${earIndex+1} de ${earRound.length}`)}<section class="plan-card"><button class="btn" id="playEar">ESCUCHAR</button><div class="ear-actions">${buttons}</div></section>`;
    }
    const done=state.musicianship;
    return `${heading('Oído, teoría y lectura','Juegos cortos. Cada ronda suma XP.')}${proNotice()}${sightCard()}<section class="plan-card"><div class="plan-grid">
      <button class="plan-step" data-ear="highlow"><b>Agudo o grave${proBadge()}</b><small>${done.highlow} rondas</small></button>
      <button class="plan-step" data-ear="interval"><b>Intervalos${proBadge()}</b><small>${done.interval} rondas</small></button>
      <button class="plan-step" data-ear="chord"><b>Mayor o menor${proBadge()}</b><small>${done.chord} rondas</small></button>
      <button class="plan-step" data-ear="rhythm"><b>Eco${proBadge()}</b><small>${done.rhythm} rondas</small></button>
      <button class="plan-step" data-ear="sight"><b>Lectura${proBadge()}</b><small>${done.sight} rondas</small></button>
    </div><h2>Teoría</h2>${THEORY.map(item=>`<button class="btn ${done.theory.includes(item.id)?'secondary':''}" data-theory="${item.id}">${done.theory.includes(item.id)?'✓ ':''}${item.title}${proBadge()}</button>`).join('')}</section>`;
  }
  function textOf(value){return window.SonataI18n?window.SonataI18n.translate(String(value||'')):String(value||'');}
  function shareResult(){
    if(!activity) return;
    const accuracy=Math.round(activity.correct/Math.max(1,activity.attempts)*100);
    const stars=accuracy>=95?3:accuracy>=75?2:1;
    const rhythm=activity.timed?Math.round(activity.onTime/activity.timed*100):null;
    const canvas=document.createElement('canvas');
    canvas.width=640; canvas.height=360;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f4f9fd'; ctx.fillRect(0,0,640,360);
    ctx.fillStyle='#1686d9'; ctx.fillRect(0,0,640,10);
    ctx.fillStyle='#16324a'; ctx.font='700 34px sans-serif';
    ctx.fillText(textOf(activity.title).slice(0,28), 36, 78);
    ctx.fillStyle='#e2a51a'; ctx.font='64px sans-serif';
    ctx.fillText('★'.repeat(stars)+'☆'.repeat(3-stars), 36, 160);
    ctx.fillStyle='#16324a'; ctx.font='600 28px sans-serif';
    ctx.fillText(`${accuracy}%  ${textOf('Precisión')}`, 36, 220);
    ctx.fillText(rhythm==null?textOf('Sin ritmo'):`${rhythm}%  ${textOf('Ritmo')}`, 36, 264);
    ctx.fillStyle='#5d7688'; ctx.font='600 22px sans-serif';
    ctx.fillText('Sonata', 36, 320);
    canvas.toBlob(blob=>{
      if(!blob) return;
      const file=new File([blob],'sonata-resultado.png',{type:'image/png'});
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
        navigator.share({files:[file], title:'Sonata'}).catch(()=>{});
        return;
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url; link.download='sonata-resultado.png'; link.click();
      setTimeout(()=>URL.revokeObjectURL(url), 1000);
    });
  }
  function maybeRemind(){
    if(!state.reminders||typeof Notification==='undefined'||Notification.permission!=='granted') return;
    const today=dailyKey();
    if(state.reminderDate===today||state.practiceDays.includes(today)||new Date().getHours()<16) return;
    state.reminderDate=today;
    save();
    try{new Notification('Sonata',{body:textOf('Unos minutos de piano mantienen la racha.'), silent:true});}catch(e){}
  }
  function syncOffline(){
    const banner=document.getElementById('offlineBanner');
    if(banner) banner.hidden=navigator.onLine!==false;
  }
  function navigate(next){
    if(coachIntent==='hands'&&next!=='hands') coachIntent='';
    else if(coachIntent==='rhythm'&&next!=='rhythm') coachIntent='';
    else if((coachIntent==='sight'||coachIntent==='notes'||coachIntent==='scale')&&(next!=='play'||(activity&&activity.type!=='sight'&&activity.type!=='coach'))) coachIntent='';
    if(next!=='practice') cancelLatencyMeasure();
    clearTakePlayback();
    clearRhythmTimers();
    stopComposerPlayback();
    clearImprov();
    clearHands();
    if(next!=='placement') stopPlacePulse();
    const micNav=Mic.noteNavigation(micSession, next);
    if(micNav==='stop') stopInputs();
    else if(micNav==='resume-context') resumeKnownContexts();
    route=next;
    if(plat()) plat().keepAwake(plat().keepAwakeFor(next));
    const pages={home,path,songs,rewards,shop,missions,profile,family:familyPage,premium:paywall,play:playPage,result:resultPage,calibrate:calibratePage,diagnose:diagnosePage,placement:placementPage,musicianship:musicianshipPage,gym:gymPage,courses:coursesPage,course:coursePage,practice:practicePage,rhythm:rhythmPage,composer:composerPage,improv:improvPage,hands:handsPage,technique:techniqueHub,listen:listenHub,create:createHub};
    listenStateSource='';listenNoteSource='';
    if(next==='play'&&activity) skipOtherHand();
    main.innerHTML=(pages[next]||home)();
    paintMidiStatus();
    document.querySelectorAll('.nav-item').forEach(el=>{
      const on=el.dataset.nav===next||(next==='play'&&el.dataset.nav==='path')||((next==='courses'||next==='course')&&el.dataset.nav==='path');
      el.classList.toggle('selected', on);
      if(on) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    window.scrollTo({top:0,behavior:'instant'});
    syncHeader();
    if(next==='play' && activity){
      skipOtherHand();
      const nextStep=activity.notes[activity.index];
      const target=document.getElementById('targetNote');
      if(target) target.textContent=stepLabel(nextStep);
      const staff=document.getElementById('staffDrawing');
      if(staff&&nextStep){staff.innerHTML=staffDrawing(nextStep);staff.classList.toggle('grand',pieceIsGrand());}
      const bar=document.getElementById('activityBar');
      if(bar&&activity.notes.length){
        const percent=Math.round(activity.index/activity.notes.length*100);
        bar.style.width=`${percent}%`;
      }
      const info=document.querySelector('.lesson-header p');
      if(info&&activity.notes.length) info.textContent=`Nota ${activity.index+1} de ${activity.notes.length}`;
      updateFingerGuide();updateScore();beginPracticeClock();startMetronome();scheduleRest();armPerform();startFalling();playDuetForCurrent();playBackingForStep();paintChordSymbol();
    }
    else endPracticeClock();
    if(next==='rhythm'||next==='composer'||next==='improv'||next==='hands') openMicForPractice();
    if(next==='improv') paintImprovKeys();
    if(next==='hands') paintHands();
    armChestClock();
    focusOpenDialog();
    syncOrientation();
  }
  function playBackingTone(name){
    if(improvRun){
      const pc=String(name||'').replace(/[35]$/,'');
      improvRun.backingUntil=improvRun.backingUntil||{};
      if(pc){
        const latency=Math.min(250, Math.max(0, state.latencyMs||0));
        const beat=improvRun.beatMs||600;
        const hold=Math.min(450, Math.max(320, beat*0.55));
        improvRun.backingUntil[pc]=performance.now()+hold+latency;
      }
    }
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) return;
      audioContext ||= new Context();
      resumeKnownContexts();
      const osc=audioContext.createOscillator(), gain=audioContext.createGain();
      osc.type='triangle';
      osc.frequency.value=NOTES[name]||261.63;
      gain.gain.value=.001;
      osc.connect(gain); gain.connect(audioContext.destination);
      const t=audioContext.currentTime;
      gain.gain.exponentialRampToValueAtTime(.06, t+.01);
      gain.gain.exponentialRampToValueAtTime(.001, t+.07);
      osc.start(t); osc.stop(t+.08);
    } catch(e) {console.warn('Audio no disponible',e)}
  }
  function playTone(note, muteMs){
    const ms=muteMs==null?750:muteMs;
    // When Sonata plays lead melody in chord charts, we must not mute the microphone:
    // otherwise chord downbeats can be missed by microphone detection.
    if(ms>0) muteMic(ms);
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      audioContext ||= new Context();
      resumeKnownContexts();
      const osc=audioContext.createOscillator(),gain=audioContext.createGain();
      osc.type='sine';osc.frequency.value=NOTES[note]||261.63;gain.gain.value=.001;
      osc.connect(gain);gain.connect(audioContext.destination);
      const t=audioContext.currentTime;gain.gain.exponentialRampToValueAtTime(.16,t+.018);gain.gain.exponentialRampToValueAtTime(.001,t+.43);
      osc.start(t);osc.stop(t+.45);
    }catch(e){console.warn('Audio no disponible',e)}
  }
  function ensureAudio(){
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) return null;
      audioContext ||= new Context();
      resumeKnownContexts();
      return audioContext;
    }catch(e){return null;}
  }
  let noiseBuffer=null;
  function synthNote(note, when, dur, type, level){
    const osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type=type; osc.frequency.value=NOTES[note]||130.81;
    osc.connect(gain); gain.connect(audioContext.destination);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), when+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when+dur);
    osc.start(when); osc.stop(when+dur+0.02);
  }
  function synthKick(when){
    const osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(48, when+0.12);
    osc.connect(gain); gain.connect(audioContext.destination);
    gain.gain.setValueAtTime(0.1, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when+0.18);
    osc.start(when); osc.stop(when+0.2);
  }
  function synthBurst(when, dur, freq, level){
    const ctx=audioContext;
    if(!noiseBuffer||noiseBuffer.sampleRate!==ctx.sampleRate){
      noiseBuffer=ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data=noiseBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    const src=ctx.createBufferSource();
    src.buffer=noiseBuffer;
    const filter=ctx.createBiquadFilter();
    filter.type='highpass'; filter.frequency.value=freq;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(level, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when+dur);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(when); src.stop(when+dur+0.02);
  }
  function spawnBacking(beat){
    if(!state.backing||!activity||Number(beat)<0||playingChords()) return;
    const song=getSong(activity.id)||{meter:activity.meter||4, genre:activity.type==='song'?'tradicional':'original'};
    const ctx=ensureAudio();
    if(!ctx) return;
    muteMic(140);
    const t=ctx.currentTime+0.01;
    Music.backingEvents(song, beat, state.backingStyle).forEach(ev=>{
      if(ev.kind==='bass') ev.notes.forEach(name=>synthNote(name, t, 0.34, 'triangle', 0.06));
      if(ev.kind==='chord') ev.notes.forEach(name=>synthNote(name, t, 0.26, 'sine', 0.03));
      if(ev.kind==='kick') synthKick(t);
      if(ev.kind==='snare') synthBurst(t, 0.12, 700, 0.045);
      if(ev.kind==='hat') synthBurst(t, 0.04, 5000, 0.03);
    });
  }
  let duetTimer=null;
  function clearDuet(){clearTimeout(duetTimer);duetTimer=null;}
  function playDuetForCurrent(){
    if(!state.duet||!activity||activity.chooseHand||activity.placeHands) return;
    if(inTime()&&activity.origin==null) return;
    if(activity.duetIndex===activity.index) return;
    const step=activity.notes[activity.index];
    if(!step) return;
    if(step.rest) return;
    const focus=activity.handFocus||'both';
    const extra=Music.duetNotes(step, focus);
    let bass=[];
    if(!extra.length&&!state.backing&&focus!=='left'){
      const meter=activity.meter||4;
      const beat=activity.expectedBeat;
      if(Math.abs(beat-Math.round(beat))<0.05&&Math.round(beat)%meter===0){
        const found=Music.backingEvents(getSong(activity.id)||{meter, genre:'clásica'}, beat).find(ev=>ev.kind==='bass');
        bass=found?found.notes.slice():[];
      }
    }
    const mine=focus==='both'?Music.stepPitches(step):Music.focusedPitches(step, focus);
    // Mark duetIndex only when we actually sound the duet part.
    const shouldSound=inTime()||!mine.length;
    if(shouldSound) activity.duetIndex=activity.index;
    if(shouldSound) extra.concat(bass).forEach(soundDuet);
    if(!(extra.length&&!mine.length)) return;
    const wait=inTime()&&activity.origin!=null
      ? Math.max(80, activity.origin+(timelineBeat()+Music.beats(step.dur))*beatMs()-performance.now())
      : Math.max(260, Music.beats(step.dur)*beatMs());
    clearDuet();
    duetTimer=setTimeout(()=>{
      if(!state.duet||!activity||(activity.handFocus||'both')!==focus||activity.notes[activity.index]!==step||activity.waiting||activity.finished) return;
      activity.expectedBeat+=Music.beats(step.dur);
      activity.index++;
      activity.collected=[];
      advanceNote(false);
    }, wait);
  }
  let leadTimers=[];
  function playingChords(){
    if(state.leadRole!=='chords'||!activity||activity.type!=='song') return false;
    const song=getSong(activity.id);
    return !!(song&&Music.leadSymbol(song, 0));
  }
  function clearLeadMelody(){leadTimers.forEach(id=>clearTimeout(id));leadTimers=[];}
  function paintChordSymbol(){
    if(!activity) return;
    const step=activity.notes[activity.index];
    const song=activity.type==='song'?getSong(activity.id):null;
    const symbol=(step&&step.chord)||(song?Music.leadSymbol(song, activity.expectedBeat):'');
    const host=document.querySelector('.target-display');
    let node=document.querySelector('.chord-symbol');
    if(!symbol){node?.remove();return;}
    if(!node&&host){node=document.createElement('div');node.className='chord-symbol';host.prepend(node);}
    if(node) node.textContent=symbol;
  }
  function scheduleLeadNote(name, delay){
    // Mute mic briefly so Sonata's own melody doesn't get detected as user input.
    leadTimers.push(setTimeout(()=>playTone(name, 180), Math.max(0, delay)));
  }
  function playLeadMelody(){
    if(!playingChords()) return;
    const song=getSong(activity.id);
    if(!song) return;
    if(inTime()&&activity.origin!=null){
      const shift=activity.beatShift||0;
      const stamp=`${activity.origin}:${shift}`;
      if(activity.leadClock===stamp) return;
      clearLeadMelody();
      activity.leadClock=stamp;
      activity.leadBar=-1;
      const meter=activity.meter||4;
      const bars=Music.leadChartNotes(song)||[];
      const now=performance.now();
      bars.forEach((_, bar)=>{
        Music.leadMelody(song, bar).forEach(item=>{
          // beatShift keeps the logical chart aligned while the wall-clock keeps running (loops/tempo).
          const when=activity.origin+((bar*meter)+item.offset+shift)*beatMs();
          if(when-now<-80) return;
          scheduleLeadNote(item.name, when-now);
        });
      });
      return;
    }
    if(activity.leadBar===activity.index) return;
    const notes=Music.leadMelody(song, activity.index);
    if(!notes.length) return;
    activity.leadBar=activity.index;
    activity.leadClock=0;
    clearLeadMelody();
    notes.forEach(item=>scheduleLeadNote(item.name, item.offset*beatMs()));
  }
  function playBackingForStep(){
    if(!state.backing||!activity||inTime()||playingChords()) return;
    spawnBacking(activity.expectedBeat);
  }
  function showFeedback(status,message,note){
    const stage=document.getElementById('lessonStage'),label=document.getElementById('lessonFeedback');
    if(stage){stage.classList.remove('feedback-correct','feedback-wrong');if(status==='correct'||status==='wrong')stage.classList.add(status==='correct'?'feedback-correct':'feedback-wrong')}
    if(label){label.textContent=message;label.style.color=status==='correct'?'#138f53':status==='wrong'?'#d42d43':'#287fb9';}
    if(note){const key=Array.from(document.querySelectorAll('.white-key')).find(el=>el.dataset.note===note);if(status==='correct') key?.classList.add('correct-flash');else if(status==='wrong') key?.classList.add('wrong-flash');setTimeout(()=>key?.classList.remove('correct-flash','wrong-flash'),480)}
  }
  function noteView(){
    const mode=activity&&state.songViews&&state.songViews[activity.id];
    return mode==='fall'?'fall':'staff';
  }
  function inTime(){return !!(activity&&!state.rhythmOff&&(!state.waitMode||activity.perform||activity.keepTime));}
  function notePicture(step){
    const current=step||activity.notes[activity.index];
    if(noteView()==='fall') return `<div class="fall-board" id="fallBoard" aria-label="Notas que caen"><div class="fall-hit"></div><div class="fall-lanes" id="fallNotes"></div></div>`;
    return `<div class="staff ${pieceIsGrand()?'grand':''}" id="staffDrawing">${staffDrawing(current)}</div>`;
  }
  function timelineBeat(){return activity.expectedBeat+(activity.beatShift||0);}
  function fallNowBeat(){
    if(!activity) return 0;
    if(!inTime()||activity.origin==null) return activity.expectedBeat;
    const clock=(performance.now()-activity.origin)/beatMs()-(activity.beatShift||0);
    if(activity.perform) return clock;
    const step=activity.notes[activity.index];
    const hold=step&&step.rest?activity.expectedBeat+Music.beats(step.dur):activity.expectedBeat;
    return Math.min(clock, hold);
  }
  // Hit line at 78% of the board (148px on the classic 190px board) and a beat scale that shrinks with
  // the board, so short landscape phones keep the whole lane and the piano on one screen.
  function fallGeometry(board){
    const h=board&&board.clientHeight>40?board.clientHeight:190;
    return {hit:Math.round(h*0.78), px:Math.max(26, Math.round(h*0.295))};
  }
  function placeFalling(){
    const now=fallNowBeat();
    const geo=fallGeometry(document.getElementById('fallBoard'));
    const px=geo.px, hit=geo.hit;
    document.querySelectorAll('#fallNotes .fall-note').forEach(el=>{
      const beat=Number(el.dataset.beat), dur=Number(el.dataset.dur)||1;
      const height=Math.max(22, dur*px-8);
      const lane=Number(el.dataset.lane), count=Math.max(1, Number(el.dataset.lanes)||1);
      el.style.height=`${height}px`;
      el.style.top=`${hit+(now-beat)*px-height}px`;
      el.style.left=`${((lane+0.5)/count)*100}%`;
    });
  }
  function paintFalling(){
    const board=document.getElementById('fallNotes');
    if(!board||!activity) return;
    const loopStart=activity.loopEnabled?activity.loopStart:-1;
    const loopEnd=activity.loopEnabled?activity.loopEnd:-1;
    const windowNotes=Music.upcomingWindow(activity.notes, activity.index, activity.expectedBeat, loopStart, loopEnd, 8);
    const lanes=[];
    activity.notes.forEach(step=>Music.focusedPitches(step, activity.handFocus||'both').forEach(id=>{if(!lanes.includes(id)) lanes.push(id);}));
    lanes.sort((a,b)=>(NOTES[a]||0)-(NOTES[b]||0));
    if(!lanes.length) lanes.push('Do');
    const html=windowNotes.map(item=>{
      const step=activity.notes[item.index];
      const pitches=step.rest?[]:Music.focusedPitches(step, activity.handFocus||'both');
      return pitches.map(id=>{
        const lane=Math.max(0, lanes.indexOf(id));
        return `<div class="fall-note${item.current?' is-current':''}" data-beat="${item.beat}" data-dur="${item.dur}" data-lane="${lane}" data-lanes="${lanes.length}">${LETTER[id]||''}</div>`;
      }).join('');
    }).join('');
    if(board.dataset.markup!==html){board.dataset.markup=html;board.innerHTML=html;}
    placeFalling();
  }
  function stopFalling(){if(fallRaf) cancelAnimationFrame(fallRaf);fallRaf=0;}
  function fallingLite(){
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still';
    const cores=navigator.hardwareConcurrency||4;
    return cores<=4?'half':'full';
  }
  function startFalling(){
    stopFalling();
    if(route!=='play'||noteView()!=='fall') return;
    paintFalling();
    const pace=fallingLite();
    if(pace==='still') return;
    let skip=0;
    const tick=()=>{
      if(route!=='play'||noteView()!=='fall'){fallRaf=0;return;}
      if(document.hidden){fallRaf=0;return;}
      skip=(skip+1)%(pace==='half'?2:1);
      if(!skip) placeFalling();
      fallRaf=requestAnimationFrame(tick);
    };
    fallRaf=requestAnimationFrame(tick);
  }
  function toggleFallView(){
    if(!activity) return;
    state.songViews[activity.id]=noteView()==='fall'?'staff':'fall';
    save();
    const stage=document.getElementById('lessonStage');
    if(stage) stage.classList.toggle('fall-view', noteView()==='fall');
    const current=document.getElementById('fallBoard')||document.getElementById('staffDrawing');
    if(current) current.outerHTML=notePicture();
    const btn=document.getElementById('toggleFall');
    if(btn){btn.textContent=noteView()==='fall'?'PENTAGRAMA':'NOTAS QUE CAEN';btn.setAttribute('aria-pressed', noteView()==='fall'?'true':'false');}
    if(noteView()==='fall') startFalling(); else stopFalling();
  }
  function resetRun(){
    activity.index=0;
    activity.correct=0;
    activity.mistakes=0;
    activity.attempts=0;
    clearLeadMelody();
    activity.leadBar=-1;
    // Duet auto-advance depends on duetIndex/duetTimer; clear it when restarting the run.
    if(state.duet){clearDuet();activity.duetIndex=-1;}
    activity.onTime=0;
    activity.timed=0;
    activity.collected=[];
    activity.missLog=[];
    activity.stepMissed=false;
    activity.loopEnabled=false;
    activity.waiting=false;
    activity.finished=false;
    activity.expectedBeat=-(activity.pickup||0);
    activity.origin=null;
    activity.beatShift=0;
  }
  function togglePerform(){
    if(!activity||activity.type!=='song') return;
    activity.perform=!activity.perform;
    resetRun();
    navigate('play');
  }
  function beginMistakeRun(notes){
    if(!activity||!notes.length) return;
    const id=activity.id, title=activity.title.replace(/^Fallos de /,''), meter=activity.meter||4;
    stopInputs({mic:false});
    activity={type:'mistakes',id,title:`Fallos de ${title}`,notes,index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter,pickup:0,fixedHand:'',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  function replayMistakes(){
    if(!activity) return;
    beginMistakeRun((activity.missLog||[]).map(i=>activity.notes[i]).filter(Boolean));
  }
  function retryMistakes(){
    if(!activity) return;
    beginMistakeRun(activity.notes.slice());
  }
  function armPerform(){
    clearTimeout(performTimer);
    if(!activity?.perform||state.rhythmOff||route!=='play') return;
    const step=activity.notes[activity.index];
    if(!step||step.rest||activity.waiting||activity.chooseHand||activity.placeHands) return;
    if(state.duet&&(activity.handFocus||'both')!=='both'&&!Music.focusedPitches(step, activity.handFocus).length) return;
    const due=()=>{
      if(!activity?.perform||activity.notes[activity.index]!==step||activity.waiting) return;
      if(activity.origin==null){performTimer=setTimeout(due, 40);return;}
      const end=activity.origin+(timelineBeat()+Music.beats(step.dur))*beatMs()+(state.latencyMs||0);
      performTimer=setTimeout(()=>resolvePerform(step), Math.max(30, end-performance.now()));
    };
    due();
  }
  function resolvePerform(step){
    if(!activity?.perform||activity.notes[activity.index]!==step||activity.waiting) return;
    if(!activity.stepMissed){
      activity.stepMissed=true;
      activity.attempts++;
      activity.mistakes++;
      if(activity.loopEnabled) activity.passMistakes=(activity.passMistakes||0)+1;
      activity.missLog.push(activity.index);
      const pitches=Music.focusedPitches(step, activity.handFocus||'both');
      (pitches.length?pitches:[Music.leadPitch(step)]).filter(Boolean).forEach(rememberMiss);
      showFeedback('wrong',Music.scoreReason('missed'),'');
    }
    activity.timed++;
    activity.expectedBeat+=Music.beats(step.dur);
    activity.index++;
    activity.collected=[];
    activity.stepMissed=false;
    advanceNote(true);
  }
  function advanceNote(keepFeedback){
    if(route!=='play'||!activity)return;
    clearMicMiss();
    activity.waiting=false;
    if(activity.index>=activity.notes.length){activity.finished=true;finishActivity();return}
    if(activity.loopEnabled&&activity.loopStart>=0&&activity.index>=activity.loopEnd){
      const clean=!activity.passMistakes;
      if(clean){
        activity.loopClean=(activity.loopClean||0)+1;
        if(state.loopAutoTempo){
          const oldBeat=beatMs();
          const now=performance.now();
          const currentBeat=(activity.origin!=null)?(now-activity.origin)/oldBeat:null;
          if(activity.type==='gym') activity.gymTempo=Music.bumpTempo(activity.gymTempo);
          else{state.tempoScale=Music.bumpTempo(state.tempoScale);save();}
          const tempoNow=shownTempo();
          const read=document.getElementById('tempoRead');if(read) read.textContent=String(tempoNow);
          const range=document.getElementById('tempoScale');if(range) range.value=String(tempoNow);
          if(currentBeat!=null){
            const newBeat=beatMs();
            activity.origin=now-currentBeat*newBeat;
          }
        }
      }
      activity.passMistakes=0;
      if((activity.loopClean||0)>=(state.loopGoal||3)){
        activity.loopEnabled=false;
        const btn=document.getElementById('toggleLoop');
        if(btn){btn.textContent='⟳ REPETIR 4 NOTAS';btn.setAttribute('aria-pressed',String(false));}
        const status=document.getElementById('loopStatus');
        if(status) status.textContent='Sin fragmento';
        toast(`Fragmento limpio ${activity.loopClean} veces. Seguimos.`);
      }else{
        const loopBeats=activity.notes.slice(activity.loopStart,activity.loopEnd).reduce((sum,step)=>sum+Music.beats(step.dur),0);
        activity.index=activity.loopStart;
        activity.duetIndex=-1;
        activity.leadBar=-1;
        activity.leadClock=0;
        clearLeadMelody();
        activity.leadClock=0; // allow playLeadMelody() to rebuild timed timers for the loop
        activity.expectedBeat-=loopBeats;
        activity.beatShift=(activity.beatShift||0)+loopBeats;
      }
    }
    skipOtherHand();
    const next=activity.notes[activity.index];
    const target=document.getElementById('targetNote');
    if(target) target.textContent=stepLabel(next);
    const staff=document.getElementById('staffDrawing');
    if(staff){staff.innerHTML=staffDrawing(next);staff.classList.toggle('grand',pieceIsGrand());}
    if(noteView()==='fall') paintFalling();
    updateFingerGuide();updateScore();
    scheduleRest();
    if(!keepFeedback){
      const stage=document.getElementById('lessonStage');stage?.classList.remove('feedback-correct','feedback-wrong');
      const label=document.getElementById('lessonFeedback');if(label){label.textContent='🎹 Toca la siguiente nota';label.style.color='#287fb9'}
    }
    const bar=document.getElementById('activityBar');if(bar)bar.style.width=`${activity.index/activity.notes.length*100}%`;
    const info=document.querySelector('.lesson-header p');if(info)info.textContent=`Nota ${activity.index+1} de ${activity.notes.length}`;
    paintChordSymbol();
    armPerform();
    playDuetForCurrent();
    playBackingForStep();
    // In wait mode for chord charts, schedule lead melody from the chord hit (acceptStep),
    // not from the UI index advance (advanceNote), to avoid early bar starts.
    if(!(playingChords()&&state.waitMode&&!activity.perform)) playLeadMelody();
    maybeShiftPosition();
    updateHandRail();
  }
  function maybeShiftPosition(){
    if(!activity||activity.placeHands||activity.finished) return;
    const key=currentWindowKey();
    if(!key) return;
    activity.shownWindows=activity.shownWindows||{};
    if(activity.shownWindows[key]) return;
    // Never interrupt a song in progress: the live hand rail already shows the new position.
    activity.shownWindows[key]=true;
  }
  function updateHandRail(){
    if(route!=='play'||!activity||activity.placeHands||activity.finished) return;
    const rail=document.querySelector('.hand-rail');
    if(!rail) return;
    const frame=placementNow();
    if(!frame) return;
    rail.innerHTML=placementSvg(frame, true);
  }
  function beginPiece(){
    if(!activity) return;
    activity.placeHands=false;
    activity.shownWindows=activity.shownWindows||{};
    const key=currentWindowKey();
    if(key) activity.shownWindows[key]=true;
    navigate('play');
  }
  function rememberMiss(note){
    if(!note) return;
    state.missedNotes[note]=(state.missedNotes[note]||0)+1;
    state.reviewLog[note]=Music.scheduleReview(state.reviewLog[note], dailyKey(), false);
    save();
  }
  function shownTempo(){return activity&&activity.type==='gym'&&activity.gymTempo!=null?activity.gymTempo:state.tempoScale;}
  function beatMs(){return 60000/Music.effectiveBpm(state.bpm, shownTempo());}
  function gradeTiming(){
    if((state.waitMode&&!activity.perform&&!activity.keepTime)||state.rhythmOff||!activity||!activity.origin) return {mark:'',delta:0};
    const delta=(performance.now()-(state.latencyMs||0)-activity.origin)/beatMs()-timelineBeat();
    return {mark:Music.judgeTiming(delta),delta};
  }
  function acceptStep(note){
    const done=activity.notes[activity.index];
    // In wait mode for chord charts, advanceNote() runs right after acceptance.
    // Schedule lead melody from the chord hit timing (before we increment index).
    if(playingChords()&&state.waitMode&&!activity.perform) playLeadMelody();
    const focus=activity.handFocus||'both';
    if(activity.collected&&activity.collected.length>1&&done){
      const expected=Music.focusedPitches(done, focus);
      const chordNotes=expected.filter(n=>activity.collected.includes(n));
      if(chordNotes.length>1) rememberTake(chordNotes, true);
      else rememberTake(note, true);
    }else rememberTake(note, true);
    if(state.duet&&!inTime()&&activity.duetIndex!==activity.index){
      const duetFocus=activity.handFocus||'right';
      const extra=Music.duetNotes(done, duetFocus);
      let bass=[];
      if(!extra.length&&!state.backing&&duetFocus!=='left'){
        const meter=activity.meter||4;
        const beat=activity.expectedBeat;
        if(Math.abs(beat-Math.round(beat))<0.05&&Math.round(beat)%meter===0){
          const found=Music.backingEvents(getSong(activity.id)||{meter, genre:'clásica'}, beat).find(ev=>ev.kind==='bass');
          bass=found?found.notes.slice():[];
        }
      }
      extra.concat(bass).forEach(soundDuet);
      activity.duetIndex=activity.index;
    }
    clearMicMiss();
    let timing=gradeTiming();
    if(activity.lastGlitch&&timing.mark) timing={mark:'on',delta:0};
    if(activity.missLog) activity.missLog=activity.missLog.filter(i=>i!==activity.index);
    activity.stepMissed=false;
    activity.correct++;
    if(timing.mark){activity.timed++;if(timing.mark==='on')activity.onTime++;}
    activity.expectedBeat+=Music.beats(done.dur);
    activity.index++;
    activity.collected=[];
    // Lock input until the UI advances to the next highlighted note.
    activity.waiting=true;
    const mark=timing.mark;
    const ms=Math.round(Math.abs(timing.delta)*beatMs());
    const word=mark==='late'||mark==='early'?Music.scoreReason(mark,{ms,latency:state.latencyMs||0}):mark==='on'?Music.scoreReason('on'):'';
    const heardOctave=activity.lastGlitch===note;
    activity.lastGlitch='';
    showFeedback('correct',heardOctave?Music.scoreReason('octave'):word?word:'✓ ¡Correcto!',note);
    clearTimeout(feedbackTimer);
    const upcoming=activity.notes[activity.index];
    const gap=upcoming?Music.beats(upcoming.dur)*beatMs():beatMs();
    const hold=state.rhythmOff?420:Math.min(70, Math.round(gap*0.15));
    feedbackTimer=setTimeout(()=>advanceNote(true), hold);
  }
  function skipOtherHand(){
    const focus=activity&&activity.handFocus||'both';
    if(!activity||focus==='both'||state.duet) return;
    let guard=0;
    while(activity.index<activity.notes.length&&guard++<400){
      const step=activity.notes[activity.index];
      if(!step.rest&&Music.focusedPitches(step,focus).length) return;
      if(step.rest&&focus!=='both') return;
      activity.index++;
      activity.expectedBeat+=Music.beats(step.dur);
    }
  }
  function expectedNow(){
    const step=activity&&activity.notes[activity.index];
    return step?Music.focusedPitches(step, activity.handFocus||'both'):[];
  }
  function noteLabel(note){return `${LETTER[note]} (${Music.solfege(note)})`;}
  let micMissTimer=null,micMiss=null;
  function clearMicMiss(){clearTimeout(micMissTimer);micMissTimer=null;micMiss=null;}
  function queueMicMiss(note,expected){
    micMiss={note,expected,index:activity.index};
    clearTimeout(micMissTimer);
    micMissTimer=setTimeout(()=>{
      const pending=micMiss;
      micMissTimer=null;micMiss=null;
      if(!pending||route!=='play'||!activity||activity.finished||activity.waiting||activity.index!==pending.index) return;
      wrongNote(pending.note,pending.expected,'micrófono');
    },320);
  }
  function wrongNote(note,expected,source){
    clearMicMiss();
    rememberTake(note, false);
    const message=Music.scoreReason('wrong',{heard:note,expected,heardLabel:noteLabel(note),expectedLabel:noteLabel(expected),source:source||activity.source});
    if(activity.perform&&activity.stepMissed){
      showFeedback('wrong',message,note);
      return;
    }
    activity.attempts++;
    activity.mistakes++;
    if(activity.loopEnabled) activity.passMistakes=(activity.passMistakes||0)+1;
    if(activity.perform){activity.stepMissed=true;activity.missLog.push(activity.index);}
    rememberMiss(expected);
    showFeedback('wrong',message,note);
  }
  function handleNote(note,source='pantalla',confidence){
    if(route!=='play'||!activity||activity.finished||activity.waiting||activity.chooseHand||activity.placeHands)return;
    if(!(note in NOTES))return;
    const step=activity.notes[activity.index];
    if(!step)return;
    if(!state.rhythmOff&&activity.counting){showFeedback('wrong',Music.scoreReason('count'),'');return;}
    const pressed=Array.from(document.querySelectorAll('.white-key')).find(el=>el.dataset.note===note);
    pressed?.classList.add('pressed');if(pressed)setTimeout(()=>pressed.classList.remove('pressed'),160);
    if(source==='pantalla')playTone(note);
    if(step.rest){
      if(source==='micrófono'&&confidence!=null&&confidence<0.75){showFeedback('info',Music.scoreReason('weak'),note);return;}
      activity.attempts++;activity.mistakes++;showFeedback('wrong',Music.scoreReason('rest'),'');return;
    }
    const need=Music.focusedPitches(step, activity.handFocus||'both');
    if(!need.length){if(state.duet) return; clearMicMiss();activity.index++;activity.expectedBeat+=Music.beats(step.dur);advanceNote(false);return;}
    const root=need.slice().sort((a,b)=>NOTES[a]-NOTES[b])[0];
    if(source==='micrófono'){
      const penalty=Music.micPenalty(note, root, confidence);
      if(penalty==='octave'){activity.lastGlitch=root;note=root;clearMicMiss();}
      else if(penalty==='weak'){showFeedback('info',Music.scoreReason('weak'),note);return;}
      else if(need.length>1?note!==root:!need.includes(note)){queueMicMiss(note,need.length>1?root:need[0]);return;}
      else clearMicMiss();
    }
    if(need.length>1&&source==='micrófono'){
      if(note===root){activity.attempts++;acceptStep(note);}
      else wrongNote(note,root,source);
      return;
    }
    if(need.length>1){
      if(!need.includes(note)){wrongNote(note,need[0],source);return;}
      if(!activity.collected.includes(note)) activity.collected.push(note);
      paintKeyFingers();
      if(!need.every(name=>activity.collected.includes(name))){showFeedback('correct','Sigue el acorde.',note);return;}
      activity.attempts++;
      acceptStep(note);
      return;
    }
    if(note===need[0]){activity.attempts++;acceptStep(note);}
    else wrongNote(note,need[0],source);
  }
  function shiftDay(days){const d=new Date();d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  function updateStreak(){
    const today=dailyKey();
    if(state.lastDay===today)return;
    const yesterday=shiftDay(-1);
    const missedOne=state.lastDay&&state.lastDay===shiftDay(-2);
    if(state.lastDay===yesterday){state.streak+=1;state.streakFreezeReady=true;}
    else if(state.streakFreeze&&state.streakFreezeReady&&missedOne&&state.streak>0){state.streak+=1;state.streakFreezeReady=false;}
    else if(state.streakFreeze&&(state.freezeTokens||0)>0&&missedOne&&state.streak>0){state.streak+=1;state.freezeTokens-=1;}
    else state.streak=1;
    state.lastDay=today;
  }
  function stopMetronome(){clearTimeout(metroTimer);metroTimer=null;metroTick=null;clearTimeout(restTimer);restTimer=null;clearTimeout(performTimer);performTimer=null;if(activity)activity.counting=false;}
  function muteMic(ms){
    const until=performance.now()+ms;
    if(until>ignoreMicUntil) ignoreMicUntil=until;
    Mic.muteFor(micSession, ignoreMicUntil);
    // During improv, avoid resetting the pitch tracker; it can make notes close
    // to the groove downbeat get dropped or detected too late.
    if(micTracker && route!=='improv') micTracker.reset();
  }
  function resumeKnownContexts(){
    [audioContext, micContext].forEach(ctx=>{
      if(!ctx||ctx.state==='running'||ctx.state==='closed') return;
      const pending=ctx.resume();
      if(pending&&pending.then) pending.then(()=>{
        if(ctx===micContext) Mic.noteContext(micSession, ctx.state, performance.now());
        paintMicStatus();
      }).catch(()=>{micSession.resumePending=true;});
    });
  }
  function primePlayback(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context) return null;
    if(!audioContext||audioContext.state==='closed') audioContext=new Context();
    if(audioContext.state!=='running') audioContext.resume().catch(()=>{});
    return audioContext;
  }
  function applyComfort(){
    const root=document.documentElement;
    const size=state.fontSize==='lg'||state.fontSize==='xl'?state.fontSize:'md';
    root.classList.toggle('comfort-lg', size==='lg');
    root.classList.toggle('comfort-xl', size==='xl');
    root.classList.toggle('comfort-contrast', !!state.contrast);
    root.classList.toggle('comfort-left', !!state.leftHand);
  }
  function playClick(accent, force){
    if(state.quietFx&&!force) return;
    if(!force&&!state.metroClick) return;
    if(portraitHold) return;
    const shouldMuteMic=!(route==='composer'&&composerRun&&composerRun.recording);
    if(shouldMuteMic) muteMic(180);
    try{
      if(!primePlayback()) return;
      resumeKnownContexts();
      const osc=audioContext.createOscillator(),gain=audioContext.createGain();
      osc.frequency.value=accent?1400:880;osc.type='square';
      gain.gain.value=0.0001;
      osc.connect(gain);gain.connect(audioContext.destination);
      const t=audioContext.currentTime;
      gain.gain.exponentialRampToValueAtTime(accent?0.08:0.045,t+0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
      osc.start(t);osc.stop(t+0.06);
    }catch(e){}
  }
  function paintBeat(label, on){
    const beat=document.getElementById('metroBeat');
    const dot=document.getElementById('metroDot');
    if(beat&&beat.dataset.source!==String(label)){beat.dataset.source=String(label);beat.textContent=String(label);}
    if(dot) dot.classList.toggle('is-on',!!on);
  }
  function maybeAdvanceRest(){
    if(!activity||activity.waiting||state.rhythmOff||!activity.origin) return;
    const step=activity.notes[activity.index];
    if(!step||!step.rest) return;
    const ms=beatMs();
    const end=activity.origin+(timelineBeat()+Music.beats(step.dur))*ms;
    if(performance.now()+30<end) return;
    activity.expectedBeat+=Music.beats(step.dur);
    activity.index++;
    activity.waiting=false;
    clearTimeout(feedbackTimer);
    advanceNote(false);
  }
  function scheduleRest(){
    clearTimeout(restTimer);
    if(!activity) return;
    const step=activity.notes[activity.index];
    if(!step||!step.rest) return;
    if(state.rhythmOff){
      const wait=Music.beats(step.dur)*600;
      restTimer=setTimeout(()=>{
        if(!activity||activity.notes[activity.index]!==step||activity.waiting) return;
        activity.expectedBeat+=Music.beats(step.dur);
        activity.index++;
        activity.waiting=false;
        advanceNote(false);
      }, wait);
      return;
    }
    if(!activity.origin){
      if(activity.counting){
        restTimer=setTimeout(scheduleRest, 40);
        return;
      }
      const wait=Music.beats(step.dur)*beatMs();
      restTimer=setTimeout(()=>{
        if(!activity||activity.notes[activity.index]!==step||activity.waiting) return;
        activity.expectedBeat+=Music.beats(step.dur);
        activity.index++;
        activity.waiting=false;
        advanceNote(false);
      }, wait);
      return;
    }
    const ms=beatMs();
    const end=activity.origin+(timelineBeat()+Music.beats(step.dur))*ms;
    restTimer=setTimeout(maybeAdvanceRest, Math.max(40, end-performance.now()));
  }
  function startMetronome(){
    stopMetronome();
    const resuming=!!(activity&&activity.origin!=null);
    if(activity){
      // Reset lead melody timing whenever the metronome is (re)started,
      // so tempo/wait-mode changes don't keep stale timers.
      activity.leadBar=-1;
      if(!resuming) clearLeadMelody();
    }
    if(!activity||route!=='play'||activity.chooseHand||activity.placeHands||state.rhythmOff||(state.waitMode&&!activity.perform&&!activity.keepTime)){
      paintBeat(state.waitMode?'Espera':state.rhythmOff?'Sin ritmo':'—', false);
      if(activity){activity.origin=null;activity.counting=false;activity.leadClock=0;}
      clearLeadMelody();
      // In wait mode, start the lead melody only when the chord hit occurs (acceptStep),
      // not immediately when the play screen opens.
      if(state.rhythmOff&&activity&&!inTime()&&playingChords()) playLeadMelody();
      return;
    }
    if(!resuming){
      activity.origin=null;
      activity.leadClock=0;
      clearLeadMelody();
      activity.beatShift=0;
      activity.expectedBeat=-(activity.pickup||0);
    }
    activity.counting=true;
    let counted=0;
    const tick=()=>{
      if(route!=='play'||!activity||state.rhythmOff||(state.waitMode&&!activity.perform&&!activity.keepTime)) return;
      const ms=beatMs();
      const meter=activity.meter||4;
      const pickup=activity.pickup||0;
      if(!activity.origin){
        counted++;
        if(counted<=meter){
          paintBeat(counted, true);
          playClick(counted===1);
          setTimeout(()=>paintBeat(counted, false), 90);
          if(pickup && counted>=meter-pickup+1){
            activity.origin=performance.now()+(meter-counted+1)*ms;
            activity.counting=false;
            activity.expectedBeat=-pickup;
            armPerform();
            playDuetForCurrent();
            playLeadMelody();
          }
        }else{
          activity.origin=performance.now();
          activity.counting=false;
          activity.expectedBeat=0;
          paintBeat(1, true);
          playClick(true);
          setTimeout(()=>paintBeat(1, false), 90);
          armPerform();
          maybeAdvanceRest();
          if(state.backing) spawnBacking(0);
          playDuetForCurrent();
          playLeadMelody();
        }
      }else{
        const elapsed=Math.round((performance.now()-activity.origin)/ms);
        if(state.backing){
          const songBeat=Math.round((performance.now()-activity.origin)/ms-(activity.beatShift||0));
          if(songBeat>=0) spawnBacking(songBeat);
        }
        const beat=((elapsed%meter)+meter)%meter+1;
        paintBeat(beat, true);
        playClick(beat===1);
        setTimeout(()=>{const dot=document.getElementById('metroDot');if(dot)dot.classList.remove('is-on');}, 90);
        maybeAdvanceRest();
      }
      metroTimer=setTimeout(tick, ms);
    };
    metroTick=tick;
    tick();
  }
  let practiceFlush=null;
  function flushPracticeSlice(){
    if(!practiceStamp) return;
    const now=performance.now();
    const ms=Math.min(3*60*60*1000, now-practiceStamp);
    if(ms<1000) return;
    practiceStamp=now;
    const key=dailyKey();
    state.practiceLog[key]=(state.practiceLog[key]||0)+ms;
    save();
  }
  function beginPracticeClock(){
    if(practiceStamp||route!=='play'||!activity||activity.chooseHand||activity.placeHands) return;
    practiceStamp=performance.now();
    clearInterval(practiceFlush);
    practiceFlush=setInterval(flushPracticeSlice, 20000);
  }
  function endPracticeClock(){
    clearInterval(practiceFlush);practiceFlush=null;
    if(!practiceStamp) return;
    const ms=Math.min(3*60*60*1000, performance.now()-practiceStamp);
    practiceStamp=0;
    if(ms<400) return;
    const key=dailyKey();
    state.practiceLog[key]=(state.practiceLog[key]||0)+ms;
    save();
  }
  function msUntilMidnight(){
    const now=new Date();
    return new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now;
  }
  function armChestClock(){
    clearInterval(chestClock);chestClock=null;
    const node=document.getElementById('chestCountdown');
    if(!node) return;
    const paint=()=>{
      const total=Math.max(0,Math.floor(msUntilMidnight()/1000));
      const hh=String(Math.floor(total/3600)).padStart(2,'0');
      const mm=String(Math.floor((total%3600)/60)).padStart(2,'0');
      const ss=String(total%60).padStart(2,'0');
      const text=`${hh}:${mm}:${ss}`;
      if(node.dataset.source!==text){node.dataset.source=text;node.textContent=text;}
    };
    paint();
    chestClock=setInterval(paint,1000);
  }
  let chestFxTimer=null;
  function reducedMotion(){
    return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function playChestFanfare(){
    try{
      if(state.quietFx) return;
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) return;
      audioContext=audioContext||new Context();
      if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
      [523.25,659.25,783.99,1046.5].forEach((freq,index)=>{
        const osc=audioContext.createOscillator();
        const gain=audioContext.createGain();
        osc.type='triangle';
        osc.frequency.value=freq;
        gain.gain.value=0.0001;
        osc.connect(gain);
        gain.connect(audioContext.destination);
        const t=audioContext.currentTime+index*0.12;
        gain.gain.exponentialRampToValueAtTime(0.07,t+0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001,t+0.38);
        osc.start(t);
        osc.stop(t+0.4);
      });
    }catch(e){}
  }
  function chestBits(){
    const colors=['#f4c14d','#ff7a59','#7ec8ef','#b388ff','#7ddea0','#fff4d2'];
    let html='';
    for(let i=0;i<22;i++){
      const left=(6+Math.random()*88).toFixed(1);
      const delay=(Math.random()*0.22).toFixed(2);
      const dur=(0.85+Math.random()*0.45).toFixed(2);
      const drift=(-36+Math.random()*72).toFixed(0);
      html+=`<i class="chest-bit${i%3===0?' is-coin':''}" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;background:${colors[i%colors.length]};--drift:${drift}px"></i>`;
    }
    return html;
  }
  function showChestPrize({aria, eyebrow, icon, body}){
    const overlay=document.getElementById('rewardOverlay');
    if(!overlay) return;
    const calm=reducedMotion();
    clearTimeout(chestFxTimer);
    overlay.innerHTML=`<div class="prize chest-prize${calm?' is-open':' is-shake'}" role="dialog" aria-modal="true" aria-label="${aria}"><div class="chest-stage" aria-hidden="true"><span class="chest-glow"></span><span class="chest-box">${icon}</span><span class="chest-bits">${calm?'':chestBits()}</span></div><div class="eyebrow">${eyebrow}</div><h2>¡Qué recompensa!</h2>${body}<button class="btn" id="dismissPrize">¡GENIAL!</button></div>`;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden','false');
    const dialog=overlay.querySelector('.chest-prize');
    const dismiss=document.getElementById('dismissPrize');
    if(dismiss) dismiss.focus();
    if(calm) return;
    playChestFanfare();
    chestFxTimer=setTimeout(()=>{
      if(dialog&&dialog.isConnected){dialog.classList.remove('is-shake');dialog.classList.add('is-open');}
    },350);
  }
  function showDailyPrize(reward){
    const title=reward.tier==='gold'?'COFRE DE ORO':reward.tier==='silver'?'COFRE DE PLATA':'COFRE DE BRONCE';
    const bonus=reward.skinBonus?'<p>Bono de skin: +1 día de práctica en la tienda.</p>':'';
    showChestPrize({
      aria:'Cofre del día',
      eyebrow:title,
      icon:'<span class="chest-icon">🎁</span>',
      body:`<div class="big-reward">+${reward.xp} XP · +${reward.coins} ${coinIcon(28)}</div>${bonus}<p>Vuelve mañana para el siguiente cofre.</p>`
    });
  }
  function claimDailyChest(){
    const decision=Music.claimDecision({lastDate:state.dailyChestDate,today:dailyKey(),gate:state.dailyChestGate,practiced:todayPracticed(),streak:state.dailyChestStreak});
    if(!decision.ok){
      if(decision.reason==='future') toast('La fecha guardada es posterior a hoy. El cofre no se abre hasta que coincidan.');
      else if(decision.reason==='practice') toast('Completa un ejercicio hoy para abrir el cofre.');
      else toast('Ya lo has abierto hoy.');
      return;
    }
    const reward=Music.rollChestReward(decision.streak);
    state.dailyChestStreak=decision.streak;
    state.dailyChestDate=dailyKey();
    state.xp+=reward.xp;
    state.coins+=reward.coins;
    if(reward.skinBonus) state.skinBonusDays=(state.skinBonusDays||0)+1;
    save();
    navigate(route);
    showDailyPrize(reward);
  }
  function rampGym(accuracy){
    if(!activity||activity.type!=='gym'||activity.gymRamps>=2||accuracy<90||activity.gymTempo>=100) return false;
    activity.gymTempo=Music.bumpTempo(activity.gymTempo);
    activity.gymRamps+=1;
    activity.index=0;
    activity.correct=0;
    activity.mistakes=0;
    activity.attempts=0;
    activity.finished=false;
    activity.expectedBeat=0;
    activity.onTime=0;
    activity.timed=0;
    activity.origin=null;
    activity.counting=false;
    activity.collected=[];
    activity.missLog=[];
    activity.stepMissed=false;
    activity.placeHands=false;
    activity.waiting=false;
    toast(`Un poco más rápido: ${activity.gymTempo}% del tempo.`);
    navigate('play');
    return true;
  }
  function finishActivity(){
    if(!activity)return;
    // Capture the plan targets before we mutate progress,
    // so session credit doesn't accidentally reference the next unlock.
    const nextLessonBefore=nextPlanLesson();
    const warmLessonBefore=warmPlanLesson(nextLessonBefore);
    const todaySongBefore=todaySong();
    const accuracy=Math.round(activity.correct/Math.max(1,activity.attempts)*100);
    if(rampGym(accuracy)) return;
    const stars=accuracy>=95?3:accuracy>=75?2:1;
    let awardedXP=0,newChest=false;
    const today=dailyKey();
    const skillNow=nextPlanLesson();
    const warmNow=skillNow?warmPlanLesson(skillNow):null;
    const songNow=todaySong();
    const drillNow=techniqueOfDay();
    if(activity.type==='welcome'){
      if(!state.welcomeDone){awardedXP=30;state.xp+=awardedXP;state.welcomeDone=true;}
    }else if(activity.type==='lesson'){
      const old=state.completed[activity.id];
      if(!old){awardedXP=getLesson(activity.id).xp;state.xp+=awardedXP;const before=completedCount();state.completed[activity.id]={stars};const after=completedCount();newChest=CHESTS.some(c=>c.requires>before&&c.requires<=after&&!state.chests[c.id]);updateStreak()}
      else state.completed[activity.id]={stars:Math.max(old.stars,stars)};
    }else if(activity.type==='review'){
      const seen=new Set(activity.notes.flatMap(step=>Music.stepPitches(step)));
      seen.forEach(note=>{state.reviewLog[note]=Music.scheduleReview(state.reviewLog[note], today, true);});
    }else if(activity.type==='song') state.songScores[activity.id]=Math.max(state.songScores[activity.id]||0,stars);
    else if(activity.type==='gym'){
      if(!state.gym||typeof state.gym!=='object') state.gym={};
      const old=state.gym[activity.id];
      if(!old){awardedXP=activity.gymXp||25;state.xp+=awardedXP;}
      state.gym[activity.id]={stars:Math.max(old&&old.stars||0, stars)};
    }else if(activity.type==='sight'){
      awardedXP=accuracy>=90?20:accuracy>=75?12:6;
      state.xp+=awardedXP;
      state.sightLevel=Music.nextSightLevel(state.sightLevel, accuracy);
    }
    if(activity.type==='coach' || (activity.type==='sight' && coachIntent==='sight')){markSession('coach');coachIntent='';}
    if(activity.type==='warmup') markSession('warm');
    else if(activity.type==='review') markSession('review');
    else if(activity.type==='gym' && techniqueOfDay() && activity.id===techniqueOfDay().id) markSession('gym');
    else if(activity.type==='lesson' && warmLessonBefore && activity.id===warmLessonBefore.id){
      markSession('warm');
      if(nextLessonBefore && activity.id===nextLessonBefore.id) markSession('skill');
    }else if(activity.type==='lesson' && nextLessonBefore && activity.id===nextLessonBefore.id) markSession('skill');
    else if(activity.type==='song' && todaySongBefore && activity.id===todaySongBefore.id) markSession('song');
    if(!state.practiceDays.includes(today))state.practiceDays.push(today);
    updateStreak();
    trackMissionProgress(activity.type);
    const awardedCoins=state.dailyCoinDate===today?0:40;
    if(awardedCoins){state.coins+=awardedCoins;state.dailyCoinDate=today}
    activity.awardedCoins=awardedCoins;
    activity.awardedXP=awardedXP;activity.newChest=newChest;
    const rhythm=activity.timed?Math.round(activity.onTime/activity.timed*100):null;
    if(!state.sessionDays||typeof state.sessionDays!=='object') state.sessionDays={};
    const day=state.sessionDays[today]&&typeof state.sessionDays[today]==='object'?state.sessionDays[today]:{sessions:0,accuracySum:0,accuracyCount:0};
    day.sessions+=1;
    if(typeof accuracy==='number'&&Number.isFinite(accuracy)){day.accuracySum+=accuracy;day.accuracyCount+=1;}
    state.sessionDays[today]=day;
    state.sessionHistory.push({date:today,accuracy,rhythm:rhythm==null?null:rhythm,id:activity.id});
    state.sessionHistory=state.sessionHistory.slice(-30);
    endPracticeClock();
    if(activity.recording||(activity.recordEvents&&activity.recordEvents.length)) saveTake();
    if(activity.type==='lesson'&&activity.lessonBpmBefore!=null&&activity.lessonBpmApplied!=null&&state.bpm===activity.lessonBpmApplied){
      state.bpm=activity.lessonBpmBefore;
    }
    save();stopInputs();navigate('result');
  }
  function buyOrEquipSkin(id){
    const skin=SKINS.find(x=>x.id===id);if(!skin)return;
    if(!state.ownedSkins.includes(id)){
      if(practiceDayCount()<(skin.days||0)){toast(`Necesitas ${skin.days} días de práctica para desbloquear esta skin.`);return}
      if(state.coins<skin.price){toast('Necesitas más monedas. ¡Practica a diario y abre cofres!');return}
      state.coins-=skin.price;
      state.ownedSkins.push(id);
      toast(`¡Has comprado ${skin.name}!`);
    }else toast(`${skin.name} equipada en tu piano.`);
    state.equippedSkin=id;
    save();navigate('shop');
  }
  function buyOrEquipCosmetic(kind, id){
    const catalog=kind==='note'?NOTE_LOOKS:CELEBRATIONS;
    const ownedKey=kind==='note'?'ownedNoteSkins':'ownedCelebrations';
    const equippedKey=kind==='note'?'equippedNote':'equippedCelebration';
    const item=catalog.find(entry=>entry.id===id);
    if(!item) return;
    if(!Array.isArray(state[ownedKey])) state[ownedKey]=kind==='note'?['round']:['confetti'];
    if(!state[ownedKey].includes(id)){
      if(state.coins<item.price){toast('Necesitas más monedas. ¡Practica a diario y abre cofres!');return}
      state.coins-=item.price;
      state[ownedKey].push(id);
      toast(`¡Has comprado ${item.name}!`);
    }else toast(`${item.name} equipada en tu piano.`);
    state[equippedKey]=id;
    save();navigate('shop');
  }
  function openChest(id){
    const c=CHESTS.find(x=>x.id===id);if(!c||state.chests[id]||completedCount()<c.requires)return;
    const randomBetween=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
    const xp=randomBetween(...c.xp),coins=randomBetween(...c.coins);
    state.chests[id]={xp,coins};state.xp+=xp;state.coins+=coins;save();navigate('rewards');
    showChestPrize({
      aria:'Recompensa',
      eyebrow:`COFRE ${clean(c.name.toUpperCase())}`,
      icon:chestSvg(c,'-prize'),
      body:`<div class="big-reward">+${xp} XP · +${coins} ${coinIcon(28)}</div><p>¡Sigue aprendiendo para desbloquear el siguiente cofre!</p>`
    });
  }
  function dismissPrize(){
    clearTimeout(chestFxTimer);
    const ov=document.getElementById('rewardOverlay');
    if(!ov) return;
    ov.classList.remove('show');
    ov.setAttribute('aria-hidden','true');
    ov.innerHTML='';
  }
  function stopInputs({mic=true}={}){
    stopMetronome();
    clearDuet();
    clearLeadMelody();
    stopFalling();
    endPracticeClock();
    clearTimeout(feedbackTimer);feedbackTimer=null;clearTimeout(demoTimer);demoTimer=null;
    if(mic){
      micEpoch++;
      micOpening=null;
      if(micRaf)cancelAnimationFrame(micRaf);micRaf=null;
      if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}
      if(micNode){micNode.disconnect();micNode=null}
      if(micSource){micSource.disconnect();micSource=null}
      if(micContext){micContext.onstatechange=null;micContext.close().catch(()=>{});micContext=null}
      Mic.noteStopped(micSession);
    }
  }
  function stopMicrophoneOnly(){
    micEpoch++;
    micOpening=null;
    if(micRaf)cancelAnimationFrame(micRaf);micRaf=null;
    if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}
    if(micNode){micNode.disconnect();micNode=null}
    if(micSource){micSource.disconnect();micSource=null}
    if(micContext){micContext.onstatechange=null;micContext.close().catch(()=>{});micContext=null}
    Mic.noteStopped(micSession);
  }
  function paintMidiStatus(){
    const node=document.getElementById('pedalState');
    if(node) node.textContent=sustainDown?'Pedal pulsado':'Pedal suelto';
    const text=Music.midiStatus(midiInput&&{name:midiInput.name||'piano conectado'}, {wanted:!!state.midiOn, pedal:sustainDown, access:!!midiAccess});
    const status=document.getElementById('sourceStatus');
    if(status&&state.midiOn&&text) status.textContent=text;
    const button=document.getElementById('enableMidi');
    if(button){
      const label=midiInput?'🎹 MIDI CONECTADO':state.midiOn?'🎹 MIDI DESCONECTADO':'🎹 MIDI';
      if(button.textContent!==label) button.textContent=label;
      button.classList.toggle('midi-live', !!midiInput);
      button.classList.toggle('midi-wait', !!state.midiOn&&!midiInput);
    }
  }
  function paintPedal(){paintMidiStatus();}
  function onMidiMessage(event){
    const [status,data1,data2]=event.data||[];
    const message=Music.midiEvent(status,data1,data2);
    if(message.type==='sustain'){sustainDown=message.down;paintPedal();return;}
    if(message.type!=='note') return;
    if(route==='rhythm'){rhythmHit(performance.now(), true);return;}
    const name=Music.midiNoteName(data1);
    if(route==='composer'){if(name) composerNote(name, false, true);return;}
    if(route==='improv'){if(name) improvNote(name, false, true);return;}
    if(route==='hands'){if(name) handsHit(name, performance.now(), true);return;}
    if(name) handleNote(name,'midi');
  }
  function chooseMidiInput(id){
    const inputs=midiAccess?[...midiAccess.inputs.values()]:[];
    if(midiInput) midiInput.onmidimessage=null;
    midiInput=inputs.find(input=>input.id===id)||inputs.find(input=>input.id===state.midiId)||inputs[0]||null;
    sustainDown=false;
    if(!midiInput){paintMidiStatus();return;}
    midiInput.onmidimessage=onMidiMessage;
    paintMidiStatus();
  }
  async function enableMIDI(silent){
    if(!navigator.requestMIDIAccess){if(!silent)toast('MIDI no está disponible en este navegador.');paintMidiStatus();return}
    try{
      midiAccess=await navigator.requestMIDIAccess();
      state.midiOn=true;
      save();
      midiAccess.onstatechange=()=>{
        chooseMidiInput(state.midiId);
        paintMidiStatus();
        if(route==='practice'&&!latencyTimer) navigate('practice');
      };
      if(![...midiAccess.inputs.values()].length){
        if(!silent) toast('Conecta un piano MIDI y vuelve a probar.');
        paintMidiStatus();
        if(route==='practice'&&!latencyTimer) navigate('practice');
        return;
      }
      chooseMidiInput(state.midiId);
      if(!silent) toast('Piano MIDI conectado.');
      if(route==='practice'&&!latencyTimer) navigate('practice');
    }catch(e){
      paintMidiStatus();
      if(!silent) toast('No se pudo conectar el piano MIDI.');
    }
  }
  function cancelLatencyMeasure(){
    if(latencyTimer){clearTimeout(latencyTimer);latencyTimer=null;}
    latencyClickTimers.forEach(id=>clearTimeout(id));
    latencyClickTimers=[];
    latencyExpect=[];
    latencyHits=[];
  }
  function finishLatencyMeasure(){
    latencyTimer=null;
    latencyClickTimers.forEach(id=>clearTimeout(id));
    latencyClickTimers=[];
    const recorded=latencyHits.some(hit=>hit!=null);
    if(!recorded){
      toast('No se midió la latencia. El ajuste anterior se queda.');
      if(route==='practice') navigate('practice');
      return;
    }
    state.latencyMs=Music.latencyFromTaps(latencyExpect, latencyHits);
    save();
    toast(`Latencia guardada: ${state.latencyMs} ms.`);
    if(route==='practice') navigate('practice');
  }
  function startLatencyMeasure(){
    cancelLatencyMeasure();
    primePlayback();
    const start=performance.now()+700;
    for(let i=0;i<4;i++) latencyExpect.push(start+i*700);
    const tap=document.getElementById('latencyTap');
    if(tap) tap.hidden=false;
    latencyClickTimers=latencyExpect.map((at,index)=>setTimeout(()=>playClick(index===0, true), Math.max(0, at-performance.now())));
    latencyTimer=setTimeout(finishLatencyMeasure, latencyExpect[3]+900-performance.now());
  }
  function detectPlatform(){
    const ua=navigator.userAgent||'';
    if(/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)) return 'ios';
    if(/CrOS/.test(ua)) return 'chromebook';
    if(/Android/.test(ua)) return 'android';
    return 'desktop';
  }
  function micHelpCopy(kind){
    if(kind==='insecure') return 'El micrófono necesita una página HTTPS. Ábrela desde GitHub Pages, no como un archivo descargado.';
    if(kind==='missing') return 'No encontramos un micrófono en este dispositivo. Puedes seguir con el teclado de la pantalla o del ordenador.';
    if(kind==='busy') return 'El micrófono está ocupado por otra aplicación. Ciérrala y pulsa Activar micrófono otra vez.';
    if(kind==='unsupported') return 'Este navegador no puede usar el micrófono. Sigue con el teclado de la pantalla o del ordenador.';
    const where={
      ios:'En iPhone o iPad abre Ajustes, entra en Safari y permite el micrófono. Vuelve a Sonata y pulsa Activar micrófono.',
      android:'En Android toca el candado de la barra de direcciones, abre Permisos y permite el micrófono.',
      chromebook:'En Chromebook toca el candado, abre la configuración del sitio y permite el micrófono. Revisa también el micrófono en la configuración de ChromeOS.',
      desktop:'En el ordenador toca el candado de la barra de direcciones y permite el micrófono para este sitio.'
    };
    return where[detectPlatform()];
  }
  function classifyMicError(error){
    return Mic.classifyError(error&&error.name||'', window.isSecureContext);
  }
  function hideMicOverlay(){
    const overlay=document.getElementById('micOverlay');
    if(!overlay) return;
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML='';
    delete overlay.dataset.micHelp;
  }
  function showFunnel(){
    const overlay=document.getElementById('offerOverlay');
    if(!overlay) return;
    if(state.learnGoal&&state.email){openPremiumFlow();return;}
    const goal=state.learnGoal?'':`<div class="offer-card" role="dialog" aria-modal="true" aria-labelledby="funnelTitle"><h2 id="funnelTitle">¿Qué quieres tocar?</h2><p>Esto guarda tu preferencia en este dispositivo. Luego pedimos un correo, antes de la prueba.</p><button class="btn" type="button" data-funnel-goal="fun">Pasarlo bien</button><button class="btn secondary" type="button" data-funnel-goal="pop">Canciones populares</button><button class="btn secondary" type="button" data-funnel-goal="classical">Música clásica</button><button class="btn secondary" type="button" data-funnel-goal="reading">Leer música</button></div>`;
    const email=state.learnGoal?`<form id="funnelEmail" class="offer-card"><h2 id="funnelTitle">Tu correo</h2><p>Lo guardamos en este dispositivo antes de la prueba. Seguir gratis no crea una cuenta.</p><input id="funnelEmailInput" type="email" required autocomplete="email" placeholder="tu@email.com" aria-label="Correo" value="${clean(state.email)}"><button class="btn" type="submit">Continuar</button></form>`:'';
    overlay.innerHTML=`<div class="offer-dim">${goal||email}</div>`;
    overlay.hidden=false;
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('offer-open');
    const focus=overlay.querySelector('button, input');
    if(focus) focus.focus();
  }
  function showOnboarding(){
    const overlay=document.getElementById('micOverlay');
    if(!overlay) return;
    overlay.dataset.micHelp='ask';
    overlay.innerHTML=`<div class="mic-card" role="dialog" aria-modal="true" aria-label="Activar el micrófono"><div class="eyebrow">TU PIANO</div><h2>¿Podemos escuchar tu piano?</h2><p>Sonata avanza las lecciones y las canciones con las notas que tocas en un piano acústico o digital. El audio se queda en este dispositivo: no lo enviamos a ningún servidor.</p><p>Si prefieres, puedes tocar en la pantalla o con las letras del ordenador.</p><button class="btn" data-mic-ask>🎤 ACTIVAR MICRÓFONO</button><button class="btn ghost" id="micSkip">SEGUIR CON EL TECLADO</button></div>`;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden','false');
    focusOpenDialog();
  }
  function showMicHelp(kind){
    const overlay=document.getElementById('micOverlay');
    if(!overlay) return;
    if(overlay.classList.contains('show') && overlay.dataset.micHelp===kind) return;
    overlay.dataset.micHelp=kind;
    overlay.innerHTML=`<div class="mic-card" role="dialog" aria-modal="true" aria-label="Permiso del micrófono"><h2>No pudimos usar el micrófono</h2><p>${micHelpCopy(kind)}</p><button class="btn" data-mic-ask>🎤 ACTIVAR MICRÓFONO</button><button class="btn ghost" id="micSkip">SEGUIR CON EL TECLADO</button></div>`;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden','false');
    focusOpenDialog();
  }
  function focusOpenDialog(){
    const start=document.getElementById('startPiece');
    if(start){start.focus();return;}
    const button=document.querySelector('#micOverlay.show button, #handChooser button, #handsReady, #rewardOverlay.show button');
    if(button) button.focus();
  }
  let listenStateSource='',listenNoteSource='',quietSince=0,lastListenPaintAt=0;
  function paintMicStatus(){
    const label=micStatusNow();
    const text=Mic.copyKey(label);
    const dot=document.getElementById('listenDot');
    if(dot){
      dot.classList.toggle('live', label==='listening');
      dot.classList.toggle('paused', label==='paused');
      dot.classList.toggle('blocked', label==='blocked');
      dot.classList.toggle('nosignal', label==='nosignal');
    }
    const stateNode=document.getElementById('listenState');
    if(stateNode&&listenStateSource!==text){listenStateSource=text;stateNode.textContent=text;}
    const resume=document.getElementById('micResume');
    if(resume) resume.hidden=label==='listening';
    const button=document.getElementById('enableMic');
    if(button){
      const listening=label==='listening';
      const nextLabel=listening?'🎤 ESCUCHANDO':'🎤 ACTIVAR MICRÓFONO';
      if(button.textContent!==nextLabel) button.textContent=nextLabel;
      button.disabled=listening;
      if(listening) button.removeAttribute('data-mic-ask');
      else button.setAttribute('data-mic-ask','');
    }

    // Keep mic hint in sync even when the analyser loop is paused (permission denied, blocked, etc).
    const hint=document.getElementById('micHint');
    if(hint){
      // When actively listening, paintListen owns micHint (quiet/stalled timer).
      if(label==='listening') return;
      const now=performance.now();
      const pausedByMute=label==='paused' && micSession.ignoreUntil && now<micSession.ignoreUntil;
      const asked=micSession.wanted||micSession.permission==='granted'||micSession.permission==='denied'||label==='blocked'||label==='nosignal';
      const showHint=asked&&(label==='nosignal'||label==='blocked'||(label==='paused'&&!pausedByMute));
      const copy=showHint?Mic.quietCopy(label):'';
      if(hint.dataset.copy!==copy){hint.dataset.copy=copy;hint.textContent=copy;}
      hint.hidden=!showHint;
    }
  }
  function paintListen(level,note,frequency,confidence){
    const label=micStatusNow();
    const pct=Math.max(0,Math.min(100,Math.round((level||0)/0.2*100)));
    const fill=document.getElementById('levelFill');
    if(fill) fill.style.width=`${pct}%`;
    paintMicStatus();
    const now=performance.now();
    const quiet=!note && (level||0)<0.02;

    const hadGap=lastListenPaintAt && now-lastListenPaintAt>1000;
    // Start the "quiet" timer when we first observe quiet, or after we resume the analyser loop after a gap.
    if(label==='listening' && quiet && (quietSince===0 || hadGap)) quietSince=now;
    if(label!=='listening' || !quiet) quietSince=now;
    lastListenPaintAt=now;
    const stalled=label==='listening' && now-quietSince>2500;
    const asked=micSession.wanted||micSession.permission==='granted'||micSession.permission==='denied'||label==='blocked'||label==='nosignal';
    const pausedByMute=label==='paused' && micSession.ignoreUntil && now<micSession.ignoreUntil;
    const showHint=asked&&(label==='nosignal'||label==='blocked'||(label==='paused'&&!pausedByMute)||stalled);
    const hint=document.getElementById('micHint');
    if(hint){
      const copy=showHint?Mic.quietCopy(stalled?'quiet':label):'';
      hint.hidden=!showHint;
      if(hint.dataset.copy!==copy){hint.dataset.copy=copy;hint.textContent=copy;}
    }
    const heard=document.getElementById('heardNote');
    const solfege=note?Music.solfege(note):'';
    // Avoid aria-live spam by keeping the heard note text stable unless the detected note changes.
    const nextHeard=note?`${solfege} (${LETTER[note]})`:'—';
    if(heard&&listenNoteSource!==nextHeard){listenNoteSource=nextHeard;heard.textContent=nextHeard;}
    const expected=route==='play'&&activity?Music.stepPitches(activity.notes[activity.index]||{}):[];
    if(heard) heard.classList.toggle('heard-ok',!!(note&&expected.includes(note)));
    const debug=document.getElementById('micDebugLine');
    if(debug){
      debug.hidden=!state.micDebug;
      if(state.micDebug){
        const last=micSession.debug.length?micSession.debug[micSession.debug.length-1]:'';
        const freq=frequency?`${frequency.toFixed(1)} Hz · ${Math.round((confidence||0)*100)}%`:'';
        debug.textContent=[freq, last].filter(Boolean).join(' · ');
      }
    }
  }
  function watchMicContext(ctx){
    if(!ctx) return;
    ctx.onstatechange=()=>{
      Mic.noteContext(micSession, ctx.state, performance.now());
      paintMicStatus();
      if((ctx.state==='suspended'||ctx.state==='interrupted') && ctx.resume){
        ctx.resume().then(()=>{
          Mic.noteContext(micSession, ctx.state, performance.now());
          paintMicStatus();
        }).catch(()=>{micSession.resumePending=true;paintMicStatus();});
      }
    };
  }
  function bindMicTracks(stream){
    stream.getAudioTracks().forEach(track=>{
      track.onended=()=>{Mic.noteTrackEnded(micSession);paintMicStatus();};
      track.onmute=()=>{Mic.noteTrackMuted(micSession, true);paintMicStatus();};
      track.onunmute=()=>{Mic.noteTrackMuted(micSession, false);paintMicStatus();};
    });
  }
  function streamIsLive(stream){
    return !!(stream&&stream.getAudioTracks().some(track=>track.readyState==='live'&&!track.muted));
  }
  function markCalibrated(note){
    const node=document.getElementById('calibrateResult');
    if(node) node.innerHTML=`<span>¡Te oímos!</span> <span>${prettyName(note)}</span>`;
    const done=document.getElementById('calibrateDone');
    if(done) done.disabled=false;
  }
  function attachStream(stream){
    if(micRaf) cancelAnimationFrame(micRaf);
    micRaf=null;
    if(micStream&&micStream!==stream) micStream.getTracks().forEach(track=>track.stop());
    if(micNode) micNode.disconnect();
    if(micSource) micSource.disconnect();
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!micContext||micContext.state==='closed') micContext=new Context();
    micStream=stream;
    bindMicTracks(stream);
    micSource=micContext.createMediaStreamSource(stream);
    micNode=micContext.createAnalyser();
    micNode.fftSize=micContext.sampleRate>48000?8192:4096;
    micNode.smoothingTimeConstant=0;
    micSource.connect(micNode);
    watchMicContext(micContext);
    Mic.noteGranted(micSession, micContext.state);
    if(micContext.state!=='running') micContext.resume().then(()=>{Mic.noteContext(micSession, micContext.state, performance.now());paintMicStatus();}).catch(()=>{micSession.resumePending=true;});
    micTracker=window.SonataPitch.createTracker(NOTES,{
      getTolerance:()=>state.centsTolerance||45,
      getExpectedHz:()=>{
        if(route!=='play'||!activity||activity.chooseHand||activity.placeHands) return null;
        const step=activity.notes[activity.index];
        if(!step) return null;
        const focus=activity.handFocus||'both';
        const expected=Music.focusedPitches(step, focus)[0]||Music.leadPitch(step);
        return expected?NOTES[expected]:null;
      }
    });
    const buffer=new Float32Array(micNode.fftSize);
    let frameSkip=0;
    const listen=()=>{
      if(!micNode||!micTracker) return;
      micRaf=requestAnimationFrame(listen);
      frameSkip=(frameSkip+1)%2;
      if(frameSkip) return;
      micNode.getFloatTimeDomainData(buffer);
      const heardAt=performance.now();
      Mic.tick(micSession, heardAt);
      if(heardAt<ignoreMicUntil||(micSession.ignoreUntil&&heardAt<micSession.ignoreUntil)){
        // In improv, avoid resetting the pitch tracker so notes close to the groove downbeat don't get dropped.
        if(route!=='improv') micTracker.reset();
        paintListen(window.SonataPitch.rms(buffer),null,null,null);
        return;
      }
      Mic.noteFrame(micSession, heardAt);
      if(route!=='play'&&route!=='calibrate'&&route!=='diagnose'&&route!=='musicianship'&&route!=='rhythm'&&route!=='composer'&&route!=='improv'&&route!=='hands'){paintListen(window.SonataPitch.rms(buffer),null,null,null);return;}
      const frame=micTracker.push(buffer,micContext.sampleRate);
      paintListen(frame.level,frame.note,frame.frequency,frame.confidence);
      if(route==='diagnose') noteDiagnostic(frame);
      if(!frame.emit) return;
      if(route==='calibrate'&&(frame.emit==='Do'||frame.emit==='Do5')) markCalibrated(frame.emit);
      else if(route==='play') handleNote(frame.emit,'micrófono',frame.confidence);
      else if(route==='musicianship') musicianshipNote(frame.emit);
      else if(route==='rhythm') rhythmHit(heardAt, true);
      else if(route==='composer') composerNote(frame.emit, true, true);
      else if(route==='improv') improvNote(frame.emit, true, true);
      else if(route==='hands') handsHit(frame.emit, heardAt, true);
    };
    listen();
    paintListen(0,null);
    paintMicStatus();
  }
  let pitchReady=null;
  function ensurePitch(){
    if(window.SonataPitch){micSession.pitchReady=true;return Promise.resolve();}
    if(pitchReady) return pitchReady;
    pitchReady=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='./pitch.js';
      script.onload=()=>window.SonataPitch?resolve():reject(new Error('pitch'));
      script.onerror=()=>reject(new Error('pitch'));
      document.body.appendChild(script);
    }).then(()=>{micSession.pitchReady=true;}).catch(error=>{pitchReady=null;throw error;});
    return pitchReady;
  }
  const MIC_CONSTRAINTS={audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}};
  function primeMicContext(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context) return;
    if(!micContext||micContext.state==='closed') micContext=new Context();
    watchMicContext(micContext);
    if(micContext.state!=='running') micContext.resume().catch(()=>{micSession.resumePending=true;});
    Mic.noteContext(micSession, micContext.state, performance.now());
  }
  function openMicForPractice(){
    if(!micSession.wanted || micSession.permission!=='granted') return;
    if(streamIsLive(micStream) && micContext && micContext.state==='running' && window.SonataPitch) return;
    requestMic();
  }
  function holdMicPaused(){
    micSession.resumePending=true;
    micSession.reacquirePending=true;
    if(micSession.phase!=='blocked') micSession.phase='paused';
    paintMicStatus();
  }
  function requestMic(){
    const epoch=micEpoch;
    micSession.wanted=true;
    const queued=Mic.queueMicOpen({
      pending:!!micPending,
      sameEpoch:!!micOpening && micOpeningEpoch===epoch,
      gestureActive:!(navigator.userActivation&&navigator.userActivation.isActive===false),
      listening:Mic.listeningRoute(micSession.route),
      wanted:micSession.wanted
    });
    if(queued==='join') return micOpening;
    if(queued==='wait-then-open'||queued==='wait-then-pause'){
      const waiting=micPending;
      return waiting.catch(()=>'cancelled').then(()=>{
        const stillActive=!(navigator.userActivation&&navigator.userActivation.isActive===false);
        if(queued==='wait-then-pause'||!stillActive||micEpoch!==epoch||!micSession.wanted||!Mic.listeningRoute(micSession.route)){
          if(micSession.wanted) holdMicPaused();
          return 'paused';
        }
        return requestMic();
      });
    }
    primeMicContext();
    if(streamIsLive(micStream)&&micContext&&micContext.state==='running'&&window.SonataPitch){
      Mic.noteGranted(micSession, 'running');
      paintMicStatus();
      return Promise.resolve('granted');
    }
    const secure=window.isSecureContext||location.hostname==='localhost'||location.hostname==='127.0.0.1';
    if(!secure){Mic.noteBlocked(micSession,'insecure');showMicHelp('insecure');paintMicStatus();return Promise.resolve('insecure');}
    if(!navigator.mediaDevices?.getUserMedia){Mic.noteBlocked(micSession,'unsupported');showMicHelp('unsupported');paintMicStatus();return Promise.resolve('unsupported');}
    if(!window.SonataPitch){
      const allowAfterPitch=!!(navigator.userActivation&&navigator.userActivation.isActive);
      return ensurePitch().then(()=>{
        if(allowAfterPitch && navigator.userActivation && navigator.userActivation.isActive) return requestMic();
        return 'pitch-ready';
      }).catch(()=>{showMicHelp('unsupported');paintMicStatus();return 'unsupported';});
    }
    const open=constraints=>navigator.mediaDevices.getUserMedia(constraints);
    let opening;
    opening=open(MIC_CONSTRAINTS).catch(error=>{
      if(error&&error.name==='OverconstrainedError') return open({audio:true});
      throw error;
    }).then(stream=>{
      if(epoch!==micEpoch || !Mic.listeningRoute(micSession.route)){
        stream.getTracks().forEach(track=>track.stop());
        return 'cancelled';
      }
      attachStream(stream);
      state.micChoice='granted';
      save();
      paintMicStatus();
      return 'granted';
    }).catch(error=>{
      const name=error&&error.name||'';
      if(epoch!==micEpoch){
        if(micSession.wanted && micSession.phase!=='blocked') holdMicPaused();
        return 'cancelled';
      }
      if(name==='AbortError'){
        holdMicPaused();
        showMicHelp('busy');
        return 'paused';
      }
      const lostGesture=name==='NotAllowedError' && navigator.userActivation && navigator.userActivation.isActive===false;
      if(lostGesture){
        micSession.wanted=state.micChoice==='granted' || micSession.wanted;
        if(state.micChoice!=='denied') micSession.permission=state.micChoice==='granted'?'granted':micSession.permission;
        if(micSession.phase!=='blocked') micSession.phase='paused';
        micSession.resumePending=true;
        micSession.helpShown=false;
        paintMicStatus();
        return 'paused';
      }
      const known=name==='NotAllowedError'||name==='PermissionDeniedError'||name==='SecurityError'||name==='NotFoundError'||name==='DevicesNotFoundError'||name==='NotReadableError'||name==='TrackStartError'||name==='AbortError';
      if(!known){
        micSession.resumePending=true;
        micSession.reacquirePending=true;
        if(micSession.phase!=='blocked') micSession.phase='paused';
        Mic.log(micSession, 'No se pudo reabrir el micrófono');
        paintMicStatus();
        return 'paused';
      }
      const kind=classifyMicError(error);
      if(kind==='busy'){
        if(micSession.phase!=='blocked') micSession.phase='paused';
        micSession.resumePending=true;
        micSession.reacquirePending=true;
        showMicHelp('busy');
        paintMicStatus();
        return 'paused';
      }
      if(kind==='denied') state.micChoice='denied';
      Mic.noteBlocked(micSession, kind);
      save();
      if(!document.getElementById('micOverlay')?.classList.contains('show')) showMicHelp(kind);
      paintMicStatus();
      return kind;
    }).finally(()=>{
      if(micPending===opening) micPending=null;
      if(micOpening===opening) micOpening=null;
    });
    micPending=opening;
    micOpening=opening;
    micOpeningEpoch=epoch;
    return micOpening;
  }
  // Navegación y acciones delegadas (sobreviven a renderizados de pantalla).
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-mic-ask]')){
      const fromStart=!state.micChoice||state.micChoice==='unknown'||!!document.getElementById('micOverlay')?.classList.contains('show');
      requestMic().then(result=>{
        if(result!=='granted') return;
        hideMicOverlay();
        toast('Micrófono activado.');
        if(fromStart&&route!=='play'&&route!=='diagnose') navigate('calibrate');
        else if(route==='play'||route==='calibrate'||route==='diagnose') navigate(route);
      });
      return;
    }
    if(e.target.closest('#micSkip')){
      state.micChoice='skipped';
      save();
      applyMicChoice();
      hideMicOverlay();
      if(state.micChoice!=='granted' && (micOpening||micStream)) stopMicrophoneOnly();
      paintMicStatus();
      return;
    }
    if(e.target.closest('#calibrateDone')){navigate('path');return}
    const offered=e.target.closest('[data-offer]');
    if(offered){
      const act=offered.dataset.offer;
      if(act==='free'||(act==='close'&&offerFromFunnel)){finishFunnelFree();return}
      if(act==='close'){closeOffer();return}
      if(act==='next'){offerStep=offerStep==='gift'?'remind':'close';renderOffer();return}
      if(act==='plans'||act==='back'){offerStep='plans';renderOffer();return}
      if(act==='pick'){offerPlan=offered.dataset.plan==='month'?'month':'year';renderOffer();return}
      if(act==='store-manage'){plat()&&plat().billing.openManage();return}
      if(act==='checkout'){if(offered.dataset.plan) offerPlan=offered.dataset.plan==='month'?'month':'year';startCheckout();return}
      return;
    }
    if(e.target.closest('#payConfirm')){confirmCheckout();return}
    if(e.target.closest('#signOut')){
      signOutAccount();
      return;
    }
    if(e.target.closest('#deleteAccount')){deleteOwnAccount();return}
    if(e.target.closest('#googleSignIn')){startGoogleSignIn();return}
    const hubTab=e.target.closest('[data-hub-tab]');
    if(hubTab){
      const group=hubTab.dataset.hub;
      if(hubTabs[group]) hubTabs[group]=hubTab.dataset.hubTab;
      navigate(group);
      return;
    }
    const goalPick=e.target.closest('[data-funnel-goal]');
    if(goalPick){
      state.learnGoal=goalPick.dataset.funnelGoal;
      save();
      showFunnel();
      return;
    }
    const nav=e.target.closest('[data-nav]');if(nav){if(nav.dataset.nav==='premium'){openPremiumFlow();return}if(nav.dataset.nav==='musicianship') earMode='hub'; navigate(nav.dataset.nav);return}
    if(e.target.closest('#startSight')){startSight();return}
    if(e.target.closest('#rhythmStart')){startRhythmRound();return}
    if(e.target.closest('#improvStart')){startImprov();return}
    if(e.target.closest('#handsStart')){startHands();return}
    if(e.target.closest('#improvStop')){finishImprov();return}
    if(e.target.closest('#improvRecord')){
      if(requirePremium())return;
      if(!improvRun||!improvRun.live){toast('Empieza el acompañamiento antes de grabar.');return}
      const button=document.getElementById('improvRecord');
      if(!improvRun.recording){
        improvRun.recording=true;
        // Save takes relative to the groove origin (count-in ends at origin).
        improvRun.recordingStartT=Math.max(0, Math.round(performance.now()-improvRun.origin));
      }else{
        improvRun.recording=false;
        const recordingStartT=improvRun.recordingStartT;
        improvRun.recordingStartT=null;
        const notes=improvRun.notes||[];
        const takeNotes=recordingStartT==null ? notes : notes.filter(note=>note.t>=recordingStartT);
        if(takeNotes.length){
          const bpm=Math.round(Music.effectiveBpm(state.bpm, state.tempoScale));
          const groove=improvRun.groove;
          state.improvTakes=(state.improvTakes||[]).concat([{
            id:'i'+Math.random().toString(36).slice(2,8),
            at:new Date().toISOString(),
            groove,
            bpm,
            events:takeNotes.map(note=>({note:note.name, t:note.t, inScale:note.inScale, timing:note.timing}))
          }]).slice(-5);
          toast('La toma se guardó en este dispositivo.');
        }
      }
      if(button){
        button.textContent=improvRun.recording?'DETENER GRABACIÓN':'GRABAR';
        button.setAttribute('aria-pressed',improvRun.recording?'true':'false');
      }
      return;
    }
    const improvTake=e.target.closest('[data-improv-play]');if(improvTake){playImprovTake(improvTake.dataset.improvPlay);return}
    if(e.target.closest('#rhythmTap')){rhythmHit(performance.now());return}
    if(e.target.closest('#composerNew')){if(requirePremium())return;if((state.projects||[]).length>=8){toast('Ya tienes 8 bocetos.');return}const id='c'+Math.random().toString(36).slice(2,8);state.projects=(state.projects||[]).concat([{id, title:'Boceto', bpm:state.bpm||80, bars:4, quantize:'e', layers:[]}]);save();composerOpen=id;navigate('composer');return}
    const openComposer=e.target.closest('[data-composer-open]');if(openComposer){composerOpen=openComposer.dataset.composerOpen;navigate('composer');return}
    if(e.target.closest('#composerList')){composerOpen='';navigate('composer');return}
    if(e.target.closest('#composerRecord')){if(composerRun&&composerRun.recording) finishComposerRecord(); else startComposerRecord();return}
    if(e.target.closest('#composerPlay')){if(composerRun&&composerRun.recording){finishComposerRecord();return}if(composerRun&&composerRun.playing){stopComposerPlayback();navigate('composer');return}startComposerPlayback();return}
    if(e.target.closest('#composerExport')){if(requirePremium())return;downloadComposerMidi();return}
    if(e.target.closest('#composerShare')){if(requirePremium())return;const project=composerProject();const hash=project?Music.encodeShare('sketch', project):'';if(!hash){toast('Ese enlace no se puede abrir.');return}copyShare(hash);return}
    if(e.target.closest('#shareActivity')){
      if(!activity||(activity.type!=='song'&&activity.type!=='lesson'))return;
      let hash='';
      if(activity.type==='song'){
        const song=getSong(activity.id);
        hash=song&&/^u[a-z0-9]+$/.test(song.id)?Music.encodeShare('import', song):Music.encodeShare('song', activity.id);
      }else hash=Music.encodeShare('lesson', activity.id);
      if(!hash){toast('Ese enlace no se puede abrir.');return}
      copyShare(hash);
      return;
    }
    if(e.target.closest('#composerDelete')){if(requirePremium())return;const project=composerProject();if(!project)return;state.projects=(state.projects||[]).filter(item=>item.id!==project.id);composerOpen='';save();navigate('composer');return}
    const dropLayer=e.target.closest('[data-composer-drop]');if(dropLayer){if(requirePremium())return;const project=composerProject();if(!project)return;project.layers.splice(Number(dropLayer.dataset.composerDrop),1);rememberComposer(project);navigate('composer');return}
    const ear=e.target.closest('[data-ear]');if(ear){if(ear.dataset.ear==='hub'){earMode='hub';navigate('musicianship');}else startEar(ear.dataset.ear);return}
    const earAnswer=e.target.closest('[data-ear-answer]');if(earAnswer){answerEar(earAnswer.dataset.earAnswer);return}
    const theory=e.target.closest('[data-theory]');if(theory){openTheory(theory.dataset.theory);return}
    const theoryChoice=e.target.closest('[data-theory-choice]');if(theoryChoice){answerTheory(theoryChoice.dataset.theoryChoice);return}
    if(e.target.closest('#playEar')){playEarPrompt();return}
    const placeRead=e.target.closest('[data-place-read]');if(placeRead){placeReading=placeRead.dataset.placeRead;placeReadAt=0;placeReadMiss=0;placeScaleAt=0;placeScaleMiss=0;placePhase=placeReading==='no'?'scale':'read';navigate('placement');return}
    const goalChoice=e.target.closest('[data-goal-choice]');if(goalChoice){finishPlacement(goalChoice.dataset.goalChoice);return}
    if(e.target.closest('[data-review]')){startReview();return}
    if(e.target.closest('[data-coach]')){startCoach();return}
    if(e.target.closest('[data-warmup]')){startScaleWarmup();return}
    const placeKey=route==='placement'&&e.target.closest('[data-note]:not(html)');
    if(placeKey){
      const note=placeKey.dataset.note;
      if(placePhase==='read'){
        const want=PLACE_READ[placeReadAt];
        if(note===want){placeReadAt++;if(placeReadAt>=PLACE_READ.length){placeScaleAt=0;placePhase='scale';}}
        else placeReadMiss++;
      }else if(placePhase==='scale'){
        const want=PLACE_SCALE[placeScaleAt];
        if(note===want){placeScaleAt++;if(placeScaleAt>=PLACE_SCALE.length){placePhase='rhythm';}}
        else placeScaleMiss++;
      }else if(placePhase==='rhythm'){
        if(placeCountLeft===0&&(note==='Do'||note==='Do5')&&!placeHit){
          const delta=(performance.now()-placeBeatAt)/750;
          if(delta>=0&&delta<=1){placeHit=true;if(delta<=0.6) placeRhythmOn++;}
        }
        // During the pulse window we never restart the placement countdown on taps.
        return;
      }
      const startRhythm=placePhase==='rhythm';
      navigate('placement');
      if(startRhythm) startPlacePulse();
      return;
    }
    const lesson=e.target.closest('[data-lesson]');if(lesson){startActivity('lesson',lesson.dataset.lesson);return}
    const gym=e.target.closest('[data-gym]');if(gym){startGym(gym.dataset.gym);return}
    const courseBtn=e.target.closest('[data-course]');if(courseBtn){openCourseId=courseBtn.dataset.course;navigate('course');return}
    const fav=e.target.closest('[data-fav]');if(fav){const id=fav.dataset.fav;state.favourites=state.favourites.includes(id)?state.favourites.filter(item=>item!==id):state.favourites.concat(id);save();navigate('songs');return}
    const removeSong=e.target.closest('[data-delete-song]');if(removeSong){const ask='¿Quitar esta canción de tu lista?';if(confirm(window.SonataI18n?window.SonataI18n.translate(ask):ask)){const id=removeSong.dataset.deleteSong;state.userSongs=state.userSongs.filter(song=>song.id!==id);state.favourites=state.favourites.filter(item=>item!==id);state.recentSongs=state.recentSongs.filter(item=>item!==id);save();navigate('songs');toast('Canción quitada.');}return}
    const song=e.target.closest('[data-song]');if(song){startActivity('song',song.dataset.song);return}
    const mission=e.target.closest('[data-claim-mission]');if(mission){claimMission(mission.dataset.claimMission);return}
    const chest=e.target.closest('[data-chest]');if(chest){openChest(chest.dataset.chest);return}
    const skin=e.target.closest('[data-skin-action]');if(skin){buyOrEquipSkin(skin.dataset.skinAction);return}
    const noteLook=e.target.closest('[data-note-action]');if(noteLook){buyOrEquipCosmetic('note', noteLook.dataset.noteAction);return}
    const party=e.target.closest('[data-celebration-action]');if(party){buyOrEquipCosmetic('celebration', party.dataset.celebrationAction);return}
    const badge=e.target.closest('[data-badge-equip]');if(badge){
      const selected=ACHIEVEMENTS.find(a=>a.id===badge.dataset.badgeEquip);
      if(selected?.earned()){state.equippedBadge=selected.id;save();navigate(route);toast(`¡Insignia ${selected.name} equipada!`)}
      return;
    }
    if(e.target.closest('#buyFreeze')){if((state.freezeTokens||0)>=5){toast('Ya tienes 5 congelaciones.');return}if((state.coins||0)<60){toast('Necesitas más monedas. ¡Practica a diario y abre cofres!');return}state.coins-=60;state.freezeTokens=(state.freezeTokens||0)+1;save();navigate('profile');toast('Congelación comprada.');return}
    if(e.target.closest('#claimSeasonChest')){
      const today=dailyKey();
      const event=Music.seasonEvent(today);
      if(!event.key||state.eventChestMonth===event.key){toast('Ya has abierto el cofre de este mes.');return}
      const reward=Music.seasonReward(event.id);
      state.eventChestMonth=event.key;
      state.xp+=reward.xp;
      state.coins+=reward.coins;
      save();
      navigate('rewards');
      showChestPrize({
        aria:'Cofre de temporada',
        eyebrow:clean(event.name),
        icon:`<span class="chest-icon">${event.emoji||'🎁'}</span>`,
        body:`<div class="big-reward">+${reward.xp} XP · +${reward.coins} ${coinIcon(28)}</div><p>Un cofre al mes, pagado con la práctica.</p>`
      });
      return;
    }
    const note=e.target.closest('[data-note]:not(html)');if(note){
      if(route==='musicianship'){musicianshipNote(note.dataset.note);return}
      if(route==='composer'){composerNote(note.dataset.note, false, false);return}
      if(route==='improv'){improvNote(note.dataset.note, false, false);return}
      if(route==='hands'){const row=note.closest('[data-hand]');handsHit(note.dataset.note, performance.now(), false, row&&row.dataset.hand);return}
      handleNote(note.dataset.note);return
    }
    if(e.target.closest('#leaveLesson')){if(activity?.recording)saveTake();navigate(activity?.type==='song'||activity?.type==='mistakes'?'songs':activity?.type==='lesson'?'path':'home');return}
    if(e.target.closest('#toggleFall')){toggleFallView();return}
    if(e.target.closest('#togglePerform')){togglePerform();return}
    if(e.target.closest('#toggleRecord')){
      if(!activity||activity.type!=='song')return;
      if(activity.recording){const saved=saveTake();toast(saved?'La toma se guardó en este dispositivo.':'No hay tomas todavía.');}
      else{activity.recording=true;activity.recordEvents=[];activity.recordStarted=performance.now();}
      const recordButton=document.getElementById('toggleRecord');
      if(recordButton){recordButton.textContent=activity.recording?'DETENER TOMA':'GRABAR TOMA';recordButton.setAttribute('aria-pressed',activity.recording?'true':'false');}
      return;
    }
    const replay=e.target.closest('[data-play-take]');if(replay){playSavedTake(replay.dataset.playTake);return}
    if(e.target.closest('#replayMistakes')){replayMistakes();return}
    if(e.target.closest('#claimDailyChest')){claimDailyChest();return}
    const span=e.target.closest('[data-stats-span]');if(span){statsSpan=Number(span.dataset.statsSpan)||7;navigate('profile');return}
    const goal=e.target.closest('[data-goal]');if(goal){state.dailyGoal=Number(goal.dataset.goal);save();navigate('profile');return}
    if(e.target.closest('#hearTarget')&&activity){
      const step=activity.notes[activity.index];
      const focus=activity.handFocus||'both';
      const lead=(step?Music.focusedPitches(step, focus)[0]:null)||(step?Music.leadPitch(step):null);
      if(lead) playTone(lead);
      return;
    }
    if(e.target.closest('#enableMidi')){enableMIDI();return}
    if(e.target.closest('#measureLatency')){startLatencyMeasure();return}
    if(e.target.id==='latencyTap'){
      const index=Music.latencyTapIndex(latencyExpect, latencyHits, performance.now());
      if(index>=0) latencyHits[index]=performance.now();
      return;
    }
    if(e.target.closest('#startPiece')&&activity){beginPiece();return}
    if(e.target.closest('#handsReady')&&activity){beginPiece();return}
    const focus=e.target.closest('[data-focus]');if(focus&&activity){
      activity.handFocus=focus.dataset.focus;
      // Duet auto-advance depends on duetIndex/duetTimer; resync when the focus changes.
      if(state.duet){clearDuet();activity.duetIndex=-1;}
      activity.collected=[];navigate('play');return}
    if(e.target.closest('#markLoopStart')&&activity){activity.loopStart=activity.index;activity.loopEnd=Math.min(activity.notes.length,activity.index+4);activity.loopEnabled=true;activity.loopClean=0;activity.passMistakes=0;navigate('play');toast('Inicio del fragmento marcado.');return}
    if(e.target.closest('#markLoopEnd')&&activity){
      if(activity.loopStart<0) activity.loopStart=Math.max(0,activity.index-3);
      activity.loopEnd=Math.max(activity.loopStart+1,Math.min(activity.notes.length,activity.index+1));
      activity.loopEnabled=true;activity.loopClean=0;activity.passMistakes=0;navigate('play');toast('Fin del fragmento marcado.');return;
    }
    if(e.target.closest('#recalibrateMic')){diagStep=0;diagRows=[];diagNoise=[];diagPeak=0;if(micTracker)micTracker.reset();navigate('diagnose');toast('Medición reiniciada.');return}
    if(e.target.closest('#toggleLoop')&&activity){
      activity.loopEnabled=!activity.loopEnabled;
      if(activity.loopEnabled){
        activity.loopStart=activity.index;
        activity.loopEnd=Math.min(activity.notes.length,activity.index+4);
        activity.loopClean=0;
        activity.passMistakes=0;
      }else{
        activity.loopStart=-1;activity.loopEnd=-1;
      }
      const btn=document.getElementById('toggleLoop');btn.textContent=activity.loopEnabled?'⟳ QUITAR BUCLE':'⟳ REPETIR 4 NOTAS';btn.setAttribute('aria-pressed',String(activity.loopEnabled));
      const status=document.getElementById('loopStatus');
      if(status) status.textContent=activity.loopEnabled?`Repetición ${activity.loopClean||0} de ${state.loopGoal}`:'Sin fragmento';
      toast(activity.loopEnabled?'Repitiendo este fragmento de 4 notas.':'Repetición desactivada.');return;
    }
    if(e.target.closest('#demoSequence')&&activity){
      clearTimeout(demoTimer);
      const segment=activity.notes.slice(activity.index,activity.index+4);
      const beat=beatMs();
      muteMic((segment.length-1)*beat+750);
      segment.forEach((step,i)=>{const lead=Music.focusedPitches(step,activity.handFocus||'both')[0]||Music.leadPitch(step);if(lead)demoTimer=setTimeout(()=>playTone(lead),i*beat)});
      return;
    }
    if(e.target.closest('#dismissPrize')){dismissPrize();return}
    if(e.target.closest('#retryActivity')&&activity){if(activity.type==='welcome')startWelcome();else if(activity.type==='review')startReview();else if(activity.type==='warmup')startScaleWarmup();else if(activity.type==='gym')startGym(activity.id);else if(activity.type==='mistakes')retryMistakes();else if(activity.type==='sight')startSight();else if(activity.type==='coach')startCoach();else startActivity(activity.type,activity.id);return}
    if(e.target.closest('#startWelcome')){startWelcome();return}
    if(e.target.closest('#clearSongFilters')){libraryQuery='';libraryGrade='';libraryGenre='';libraryHand='';libraryFav=false;navigate('songs');return}
    if(e.target.closest('#shareResult')){shareResult();return}
    if(e.target.closest('#cancelPremium')){
      if(storeBilling()){plat().billing.openManage();return;}
      const facts=Music.billingFacts(window.SONATA_CONFIG, new Date());
      if(!facts||state.billingCanceled) return;
      state.billingCanceled=true;
      save();
      toast(facts.canceled);
      if(route==='premium'||route==='profile') navigate(route);
      return;
    }
    if(e.target.closest('#fakeCheckout')){toast('Todavía no se realizan pagos en el MVP.');return}
    if(e.target.closest('#resetProgress')){const ask='¿Quieres borrar el progreso de este perfil en este dispositivo?';if(confirm(window.SonataI18n?window.SonataI18n.translate(ask):ask)){cloud.replaceNext=true;const id=state.activeProfile;const fresh=hydrateLearner({});Object.assign(fresh,{micChoice:state.micChoice,centsTolerance:state.centsTolerance,micDebug:state.micDebug,bpm:state.bpm,metroClick:state.metroClick,rhythmOff:state.rhythmOff,dailyGoal:state.dailyGoal,streakFreeze:state.streakFreeze,dailyChestGate:state.dailyChestGate,waitMode:state.waitMode,tempoScale:state.tempoScale,loopGoal:state.loopGoal,loopAutoTempo:state.loopAutoTempo,noteNames:state.noteNames,noteNamesChosen:state.noteNamesChosen,backing:state.backing,duet:state.duet,reminders:state.reminders,latencyMs:state.latencyMs,midiId:state.midiId,midiOn:state.midiOn,fontSize:state.fontSize,contrast:state.contrast,quietFx:state.quietFx,leftHand:state.leftHand});fresh.activeProfile=id;fresh.roster=state.roster;fresh.library=state.library;state=fresh;coachIntent='';save();navigate('home');toast('Progreso de prueba borrado.')}return}
    const profileButton=e.target.closest('[data-profile]');if(profileButton&&profileButton.dataset.profile!==state.activeProfile){adoptProfile(profileButton.dataset.profile);navigate('profile');return}
    const avatarButton=e.target.closest('[data-new-avatar]');if(avatarButton){draftAvatar=avatarButton.dataset.newAvatar;document.querySelectorAll('[data-new-avatar]').forEach(btn=>{const on=btn.dataset.newAvatar===draftAvatar;btn.classList.toggle('selected', on);btn.setAttribute('aria-pressed', on?'true':'false');});return}
    const removeProfile=e.target.closest('[data-delete-profile]');if(removeProfile){const ask='¿Quitar este perfil de este dispositivo?';if(confirm(window.SonataI18n?window.SonataI18n.translate(ask):ask)){const id=removeProfile.dataset.deleteProfile;if(!id||(state.roster||[]).length<2)return;cloud.replaceNext=true;const removingActive=state.activeProfile===id;if(!removingActive)syncLibrary();state.roster=state.roster.filter(person=>person.id!==id);delete state.library[id];if(removingActive)adoptProfile(state.roster[0].id,{skipSync:true});else save();navigate('family');toast('Perfil quitado.');}return}
    if(e.target.id==='printReport'){window.print();return}
    if(e.target.id==='shareReport'){const text=reportText();const title='Informe de Sonata';if(navigator.share){navigator.share({title, text}).catch(()=>{});return}const blob=new Blob([text],{type:'text/plain'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='sonata-informe.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='centsTolerance'){
      state.centsTolerance=Math.min(80,Math.max(20,Number(e.target.value)||45));
      const read=document.getElementById('centsRead');
      if(read) read.textContent=String(state.centsTolerance);
      save();
    }
    if(e.target.id==='bpmRange'){
      const oldBeat=(route==='play'&&activity&&activity.origin!=null&&!activity.placeHands&&!activity.finished&&!state.rhythmOff)?beatMs():null;
      state.bpm=Math.min(160,Math.max(40,Number(e.target.value)||80));
      const read=document.getElementById('bpmRead');
      if(read) read.textContent=String(state.bpm);
      save();
      if(route==='play'){
        if(oldBeat!=null){
          const now=performance.now();
          const currentBeat=(activity.origin!=null)?(now-activity.origin)/oldBeat:null;
          if(currentBeat!=null){
            const newBeat=beatMs();
            activity.origin=now-currentBeat*newBeat;
          }
        }
        clearDuet();
        if(activity) activity.duetIndex=-1;
        clearLeadMelody();
        if(activity) activity.leadClock=0;
        startMetronome();
        playDuetForCurrent();
        playLeadMelody();
      }
    }
    if(e.target.id==='tempoScale'||e.target.id==='tempoScaleProfile'){
      const nextTempo=Math.min(100,Math.max(50,Number(e.target.value)||100));
      if(activity&&activity.type==='gym'&&e.target.id==='tempoScale') activity.gymTempo=nextTempo;
      else state.tempoScale=nextTempo;
      document.querySelectorAll('#tempoRead,#tempoReadProfile').forEach(node=>{node.textContent=String(e.target.id==='tempoScale'?shownTempo():state.tempoScale);});
      save();
      if(route==='play') startMetronome();
    }
    if(e.target.id==='latencyRange'){
      state.latencyMs=Math.min(250, Math.max(0, Math.round(Number(e.target.value)/10)*10));
      const read=document.getElementById('latencyRead');
      if(read) read.textContent=String(state.latencyMs);
      save();
    }
    if(e.target.id==='composerBpm'){
      const project=composerProject();
      if(project&&requirePremium()){navigate('composer');return;}
      if(project){
        project.bpm=Math.min(160,Math.max(40,Number(e.target.value)||80));
        const read=document.getElementById('composerBpmRead');if(read)read.textContent=String(project.bpm);
        rememberComposer(project);
        if(composerRun&&(composerRun.recording||composerRun.playing)){
          (composerRun.timers||[]).forEach(id=>clearTimeout(id));
          composerRun.timers=[];
          scheduleComposer(false);
        }
      }
    }
    if(e.target.id==='songSearch'){
      libraryQuery=e.target.value;
      const grid=document.getElementById('songGrid');
      const count=document.getElementById('songCount');
      if(grid) grid.innerHTML=libraryCards();
      if(count) count.textContent=`${visibleSongs().length} CANCIONES`;
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='composerTitle'){const project=composerProject();if(project&&requirePremium()){navigate('composer');return;}if(project){project.title=String(e.target.value||'').replace(/[<>]/g,'').trim().slice(0,40)||'Boceto';rememberComposer(project);}return}
    if(e.target.id==='composerBars'){const project=composerProject();if(project&&requirePremium()){navigate('composer');return;}if(project){project.bars=e.target.value==='2'?2:4;rememberComposer(project);navigate('composer');}return}
    if(e.target.id==='composerQuantize'){const project=composerProject();if(project&&requirePremium()){navigate('composer');return;}if(project){project.quantize=e.target.value==='q'?'q':e.target.value==='e'?'e':'off';rememberComposer(project);}return}
    if(e.target.id==='noteNames'){state.noteNames=e.target.value==='letter'?'letter':'solfege';state.noteNamesChosen=true;save();if(route==='play')navigate('play');else navigate('profile');return}
    if(e.target.id==='micDebug'){state.micDebug=!!e.target.checked;save();return}
    if(e.target.id==='metroClick'){state.metroClick=!!e.target.checked;save();return}
    if(e.target.id==='fontSize'){state.fontSize=e.target.value==='lg'||e.target.value==='xl'?e.target.value:'md';save();applyComfort();return}
    if(e.target.id==='contrastOn'){state.contrast=!!e.target.checked;save();applyComfort();return}
    if(e.target.id==='quietFx'){state.quietFx=!!e.target.checked;save();return}
    if(e.target.id==='leftHand'){state.leftHand=!!e.target.checked;save();applyComfort();return}
    if(e.target.id==='waitMode'||e.target.id==='waitModePlay'){state.waitMode=!!e.target.checked;save();if(route==='play'){startMetronome();scheduleRest();playDuetForCurrent();playBackingForStep();}if(e.target.id==='waitMode'&&route==='profile')navigate('profile');return}
    if(e.target.id==='backingPlay'){state.backing=!!e.target.checked;save();if(activity)activity.duetIndex=-1;if(route==='play')navigate('play');return}
    if(e.target.id==='backingStyle'){state.backingStyle=e.target.value;state.backing=true;save();if(route==='play')navigate('play');return}
    if(e.target.id==='leadRole'){state.leadRole=e.target.value==='chords'?'chords':'melody';save();if(activity&&activity.type==='song')startActivity('song',activity.id);return}
    if(e.target.id==='duetPlay'){state.duet=!!e.target.checked;if(state.duet&&activity){activity.handFocus=state.duetPart==='secondo'?'left':'right';activity.hand=activity.handFocus;}if(activity){activity.duetIndex=-1;clearDuet();}save();if(route==='play')navigate('play');return}
    if(e.target.id==='duetPart'){state.duetPart=e.target.value==='secondo'?'secondo':'primo';if(activity){activity.handFocus=state.duetPart==='secondo'?'left':'right';activity.hand=activity.handFocus;activity.duetIndex=-1;clearDuet();}save();if(route==='play')navigate('play');return}
    if(e.target.id==='loopAuto'||e.target.id==='loopAutoPlay'){state.loopAutoTempo=!!e.target.checked;save();return}
    if(e.target.id==='rhythmOff'||e.target.id==='rhythmOffPlay'){state.rhythmOff=!!e.target.checked;save();if(route==='play'){startMetronome();scheduleRest();}if(e.target.id==='rhythmOff'&&route==='profile')navigate('profile');return}
    if(e.target.id==='latencyRange'){
      state.latencyMs=Math.min(250, Math.max(0, Math.round(Number(e.target.value)/10)*10));
      const read=document.getElementById('latencyRead');
      if(read) read.textContent=String(state.latencyMs);
      save();
      return;
    }
    if(e.target.id==='midiDevice'){
      state.midiId=String(e.target.value||'').slice(0,120);
      save();
      if(midiAccess) chooseMidiInput(state.midiId);
      return;
    }
    if(e.target.id==='streakFreeze'){state.streakFreeze=!!e.target.checked;save();return}
    if(e.target.id==='chestGate'){state.dailyChestGate=!!e.target.checked;save();navigate('profile');return}
    if(e.target.id==='reminderToggle'){
      const want=!!e.target.checked;
      if(!want){state.reminders=false;save();return}
      if(typeof Notification==='undefined'){e.target.checked=false;toast('Este navegador no permite avisos.');return}
      Notification.requestPermission().then(permission=>{
        state.reminders=permission==='granted';
        if(!state.reminders) e.target.checked=false;
        save();
        toast(state.reminders?'Te avisaremos por la tarde si aún no has practicado.':'El aviso queda desactivado.');
      });
      return;
    }
    if(e.target.id==='improvGroove'){
      state.improvGroove=Music.improvGroove(e.target.value).id;
      save();
      const wasLive=!!(improvRun&&improvRun.live);
      if(wasLive && improvRun.recording){
        const recordingStartT=improvRun.recordingStartT;
        const notes=improvRun.notes||[];
        const takeNotes=recordingStartT==null ? notes : notes.filter(note=>note.t>=recordingStartT);
        if(takeNotes.length){
          const bpm=Math.round(Music.effectiveBpm(state.bpm, state.tempoScale));
          const groove=improvRun.groove;
          state.improvTakes=(state.improvTakes||[]).concat([{
            id:'i'+Math.random().toString(36).slice(2,8),
            at:new Date().toISOString(),
            groove,
            bpm,
            events:takeNotes.map(note=>({note:note.name, t:note.t, inScale:note.inScale, timing:note.timing}))
          }]).slice(-5);
          toast('La toma se guardó al cambiar el estilo.');
        }
      }
      clearImprov();
      navigate('improv');
      if(wasLive) startImprov();
      return;
    }
    if(e.target.id==='songGrade'){libraryGrade=e.target.value;navigate('songs');return}
    if(e.target.id==='songGenre'){libraryGenre=e.target.value;navigate('songs');return}
    if(e.target.id==='songHand'){libraryHand=e.target.value;navigate('songs');return}
    if(e.target.id==='songFav'){libraryFav=!!e.target.checked;navigate('songs');return}
    if(e.target.id==='importSong'&&e.target.files&&e.target.files[0]){const file=e.target.files[0];e.target.value='';importSongFile(file);}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='funnelEmail'){
      e.preventDefault();
      const email=normalize(document.getElementById('funnelEmailInput').value);
      if(!email.includes('@')||!email.includes('.')){toast('Escribe un correo válido.');return;}
      state.email=email;
      save();
      openPremiumFlow();
      return;
    }
    if(e.target.id==='emailForm'){
      e.preventDefault();
      const email=normalize(document.getElementById('emailInput').value);
      state.email=email;
      save();
      if(accountsOn()){sendMagicLink(email);return;}
      navigate('profile');
      toast('Correo de prueba guardado en este dispositivo.');
      return;
    }
    if(e.target.id==='profileForm'){e.preventDefault();const name=String(document.getElementById('profileName').value||'').replace(/[<>]/g,'').trim().slice(0,24);if(!name)return;syncLibrary();const id='p'+Math.random().toString(36).slice(2,8);const fresh=hydrateLearner({});fresh.noteNames=NOTE_BY_LANG[(window.SonataI18n&&SonataI18n.getLanguage())||'en']||'solfege';state.roster.push({id, name, avatar:Music.PROFILE_AVATARS.includes(draftAvatar)?draftAvatar:'🎹'});state.library[id]=learnerSnapshot(fresh);draftAvatar='🎹';adoptProfile(id);navigate('profile');return}
  });
  const LOWER_OCTAVE={c:'Do',d:'Re',e:'Mi',f:'Fa',g:'Sol',a:'La',b:'Si'};
  const UPPER_OCTAVE={c:'Do5',d:'Re5',e:'Mi5',f:'Fa5',g:'Sol5'};
  function noteFromComputerKey(event){
    if(event.key==='8')return 'Do5';
    if(event.key.length!==1)return;
    const letter=event.key.toLowerCase();
    const lower=LOWER_OCTAVE[letter];
    if(!lower)return;
    if(route==='musicianship'){
      const want=earMode==='rhythm'&&earRound[0]?earRound[0][echoAt]:earMode==='sight'&&sightNotes[sightIndex]&&!sightNotes[sightIndex].rest?(sightNotes[sightIndex].right[0]||sightNotes[sightIndex].left[0]):'';
      if(!event.shiftKey&&want&&LETTER[want]&&LETTER[want].toLowerCase()===letter) return want;
      if(event.shiftKey) return UPPER_OCTAVE[letter];
      return lower;
    }
    const need=(activity&&route==='play')?Music.focusedPitches(activity.notes[activity.index]||{}, activity.handFocus||'both'):[];
    const matches=need.filter(name=>LETTER[name]&&LETTER[name].toLowerCase()===letter);
    if(event.shiftKey){
      const upper=matches.find(name=>name.endsWith('5'));
      if(upper) return upper;
      if(UPPER_OCTAVE[letter]) return UPPER_OCTAVE[letter];
      // Lessons must not fall back to the lower octave. The composer has no higher A or B, so those keys record La and Si.
      if(route==='play') return;
      return lower;
    }
    if(activity&&route==='play'){
      const pending=matches.find(name=>!(activity.collected||[]).includes(name));
      if(pending) return pending;
    }
    if(matches[0]) return matches[0];
    return lower;
  }
  document.addEventListener('keydown',e=>{
    const offerBox=document.getElementById('offerOverlay');
    if(offerBox&&!offerBox.hidden){
      if(e.key==='Escape'){e.preventDefault();closeOffer();return}
      if(e.key==='Tab'){
        if(document.activeElement&&document.activeElement.tagName==='IFRAME') return;
        const nodes=[...offerBox.querySelectorAll('button, a[href]')].filter(el=>!el.disabled);
        if(!nodes.length) return;
        const first=nodes[0], last=nodes[nodes.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
      return;
    }
    const rotateBox=document.getElementById('rotateOverlay');
    if(e.key==='Escape'&&rotateBox&&!rotateBox.hidden){e.preventDefault();skipRotate();return}
    if(e.key==='Escape'){dismissPrize();return}
    if(route==='rhythm'){
      if(e.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
      if(noteFromComputerKey(e)){e.preventDefault();rhythmHit(performance.now());return;}
      const focused=document.activeElement?.id;
      if(e.code==='Space'&&focused!=='rhythmTap'&&focused!=='rhythmStart'){e.preventDefault();rhythmHit(performance.now());}
      return;
    }
    if(route==='composer'){
      if(e.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
      const note=noteFromComputerKey(e);
      if(note){e.preventDefault();composerNote(note, false);}
      return;
    }
    if(route==='improv'){
      if(e.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
      const note=noteFromComputerKey(e);
      if(note){e.preventDefault();improvNote(note, false, false);}
      return;
    }
    if(route==='hands'){
      if(e.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
      const note=noteFromComputerKey(e);
      if(note){e.preventDefault();handsHit(note, performance.now(), false, 'right');}
      return;
    }
    if((route!=='play'&&route!=='musicianship')||e.repeat||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;
    const note=noteFromComputerKey(e);
    if(note){e.preventDefault(); if(route==='musicianship') musicianshipNote(note); else handleNote(note)}
  });
  if((!plat()||plat().allowServiceWorker())&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(err=>console.warn('SW:',err)));
  }
  function needsMigration(){
    try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');return !!saved&&(saved.bpm==null||saved.waitMode==null||saved.tempoScale==null||saved.learnGoal==null||saved.reviewLog==null||saved.songViews==null||saved.userSongs==null||saved.favourites==null||saved.recentSongs==null||saved.reminders==null||saved.musicianship==null||saved.backing==null||saved.duet==null||saved.roster==null||saved.noteNames==null||saved.takes==null||saved.gym==null||saved.latencyMs==null||saved.midiId==null||saved.welcomeDone==null||saved.sessionDay==null);}catch{return false}
  }
  if(storedSkinsNeedCleanup()||needsMigration())save();
  document.querySelector('.bottom-nav')?.addEventListener('keydown',event=>{
    if(event.key!=='ArrowRight'&&event.key!=='ArrowLeft') return;
    const items=[...document.querySelectorAll('.nav-item')];
    const index=items.indexOf(document.activeElement);
    if(index<0) return;
    event.preventDefault();
    items[(index+(event.key==='ArrowRight'?1:-1)+items.length)%items.length].focus();
  });
  window.addEventListener('online', syncOffline);
  window.addEventListener('offline', syncOffline);
  syncOffline();
  maybeRemind();
  if(window.SonataI18n){
    SonataI18n.setNoteNames(state.noteNames||'solfege');
    SonataI18n.onLanguage(code=>{
      const next=NOTE_BY_LANG[code]||'solfege';
      syncLibrary();
      let changed=false;
      Object.values(state.library||{}).forEach(snap=>{
        if(!snap||snap.noteNamesChosen||snap.noteNames===next) return;
        snap.noteNames=next;
        changed=true;
      });
      if(!state.noteNamesChosen&&state.noteNames!==next){state.noteNames=next;changed=true;}
      if(!changed) return;
      save();
      if(route==='play'||route==='profile'||route==='family') navigate(route);
    });
  }
  function copyShare(hash){
    const url=(plat()?plat().shareBase(location):location.origin+location.pathname+location.search)+'#'+hash;
    // Avoid triggering the `hashchange` handler that would immediately re-open the shared activity.
    history.replaceState(null,'',location.pathname+location.search+'#'+hash);
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(url).catch(()=>{});
    toast('Enlace copiado.');
  }
  function openShare(){
    if(!location.hash||location.hash==='#') return;
    const parsed=Music.decodeShare(location.hash);
    history.replaceState(null,'', location.pathname+location.search);
    if(!parsed.ok){toast('Ese enlace no se puede abrir.');return;}
    if(parsed.kind==='song'||parsed.kind==='lesson'){
      const found=parsed.kind==='song'?getSong(parsed.id):getLesson(parsed.id);
      if(!found){toast('Ese enlace no se puede abrir.');return;}
      startActivity(parsed.kind, parsed.id);
      return;
    }
    if(parsed.kind==='import'){
      if((state.userSongs||[]).length>=40){toast('Ya tienes 40 canciones importadas.');return;}
      const id='u'+Math.random().toString(36).slice(2,8);
      state.userSongs=(state.userSongs||[]).concat([{...parsed.song, id}]);
      save();
      startActivity('song', id);
      toast('Canción compartida guardada.');
      return;
    }
    if(requirePremium()) return;
    if((state.projects||[]).length>=8){toast('Ya tienes 8 bocetos.');return;}
    const id='c'+Math.random().toString(36).slice(2,8);
    state.projects=(state.projects||[]).concat([{...parsed.project, id}]);
    save();
    composerOpen=id;
    navigate('composer');
    toast('Boceto guardado.');
  }
  function openChordLink(){
    const params=new URLSearchParams(location.search);
    const slug=params.get('chord');
    if(!slug) return;
    const drill=Music.chordDrill(slug);
    const url=new URL(location.href);
    url.searchParams.delete('chord');
    history.replaceState(null,'',url.pathname+url.search+url.hash);
    if(!drill) return;
    if(!drill.playable){
      toast('Este acorde usa una tecla negra. Las lecciones practican las blancas. El teclado de la guía sí lo toca.');
      return;
    }
    stopInputs({mic:false});
    activity={type:'welcome',id:'chord',title:drill.title,notes:Music.normalizeScore(drill.notes),index:0,correct:0,mistakes:0,attempts:0,source:'pantalla',finished:false,hand:'right',handFocus:'both',chooseHand:false,placeHands:false,waiting:false,loopStart:-1,loopEnd:-1,loopEnabled:false,loopClean:0,passMistakes:0,meter:4,pickup:0,fixedHand:'right',collected:[],expectedBeat:0,onTime:0,timed:0,origin:null,counting:false,perform:false,missLog:[],stepMissed:false,beatShift:0};
    navigate('play');
    openMicForPractice();
  }
  const freshLogin=captureAuthHash();
  scheduleSessionRefresh();
  // Mismo flujo tras cualquier inicio de sesión: usuario, dispositivo activo (+ logout de los demás), progreso y permisos.
  if(freshLogin) loadAuthUser(freshLogin).finally(()=>{pullCloudProgress().then(()=>repaintAfterSessionChange());});
  else pullCloudProgress();
  if(nativeApp()){
    // Enlace mágico en la app: app.pianosonata.sonata://auth#access_token=…
    plat().onAuthUrl(link=>{const session=captureAuthHash(link);if(session){toast('Sesión iniciada.');afterLogin(session);}});
    // Botón Atrás de Android: cierra la oferta, vuelve al inicio y solo sale de la app desde el inicio.
    plat().onBack(()=>{
      const overlay=document.getElementById('offerOverlay');
      if(overlay&&!overlay.hidden&&offerStep){if(offerFromFunnel) finishFunnelFree(); else closeOffer();return true;}
      if(route!=='home'){navigate('home');return true;}
      return false;
    });
  }
  const redirectStatus=(()=>{try{return new URLSearchParams(location.search).get('redirect_status')||'';}catch(e){return ''}})();
  refreshEntitlement().finally(()=>{
    syncHeader();navigate('home');applyComfort();document.documentElement.classList.add('sonata-interactiva');
    if(state.midiOn) enableMIDI(true);
    openChordLink();
    openShare();
    window.addEventListener('hashchange', openShare);
    if(redirectStatus) setTimeout(()=>refreshEntitlement(), 4000);
  });
  (function setupInstall(){
    const box=document.getElementById('installHint');
    if(!box) return;
    let dismissed=false;
    try{dismissed=localStorage.getItem('sonata_install_dismissed')==='1';}catch(e){}
    const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
    if(dismissed||standalone||(plat()&&!plat().allowInstallPrompt())) return;
    const text=document.getElementById('installText');
    const button=document.getElementById('installNow');
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    box.hidden=false;
    if(ios&&text) text.textContent='En iPhone o iPad, pulsa Compartir y luego Añadir a pantalla de inicio.';
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();
      window.__sonataInstall=event;
      if(button) button.hidden=false;
      if(text&&!ios) text.textContent=/Android/i.test(navigator.userAgent)?'En Android, pulsa Instalar para añadir Sonata a la pantalla de inicio.':'Pulsa Instalar para añadir Sonata a la pantalla de inicio.';
    });
    button?.addEventListener('click',async()=>{
      const prompt=window.__sonataInstall;
      if(!prompt) return;
      prompt.prompt();
      try{await prompt.userChoice;}catch(e){}
      window.__sonataInstall=null;
      box.hidden=true;
    });
    document.getElementById('installDismiss')?.addEventListener('click',()=>{
      box.hidden=true;
      try{localStorage.setItem('sonata_install_dismissed','1');}catch(e){}
    });
  })();
  if(needsFunnel()) showFunnel();
  else if(state.micChoice==='unknown') showOnboarding();
  function resumeMicFromGesture(event){
    const overlay=document.getElementById('micOverlay');
    const inOverlay=!!(overlay && overlay.classList.contains('show') && event && event.target && overlay.contains(event.target));
    if(inOverlay && !(event.target.closest && event.target.closest('[data-mic-ask]'))) return;
    if(overlay && overlay.classList.contains('show') && overlay.dataset.micHelp==='busy' && !inOverlay) return;
    if(window.SonataPitch) micSession.pitchReady=true;
    Mic.tick(micSession, performance.now());
    const action=Mic.onGesture(micSession);
    if(action==='none') return;
    if(action==='show-blocked'){showMicHelp(micSession.blockedKind||'denied');paintMicStatus();return;}
    if(action==='load-pitch'){
      const allowAfterPitch=!!(navigator.userActivation&&navigator.userActivation.isActive);
      ensurePitch().then(()=>{
        if(allowAfterPitch && navigator.userActivation && navigator.userActivation.isActive) resumeMicFromGesture();
      }).catch(()=>{});
      return;
    }
    if(action==='resume-context'){
      primeMicContext();
      resumeKnownContexts();
      if(!micSession.trackLive||micSession.reacquirePending) requestMic();
      else paintMicStatus();
      return;
    }
    if(action==='reacquire') requestMic();
  }
  function phoneTouch(){
    const coarse=window.matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
    return coarse && Math.min(window.innerWidth, window.innerHeight)<=520;
  }
  function phonePortrait(){return phoneTouch() && window.innerHeight>window.innerWidth;}
  let portraitSkip=false;
  function unlockOrientation(){
    // In the Android app the native ScreenOrientation plugin owns the orientation (see platform.js).
    const nativeApp=!!(plat()&&typeof plat().isNative==='function'&&plat().isNative());
    try{
      if(!nativeApp&&screen.orientation&&typeof screen.orientation.unlock==='function') screen.orientation.unlock();
    }catch(e){}
    try{
      if(document.fullscreenElement&&document.exitFullscreen){
        const pending=document.exitFullscreen();
        if(pending&&pending.catch) pending.catch(()=>{});
      }
    }catch(e){}
  }
  function skipRotate(){
    portraitSkip=true;
    syncOrientation();
  }
  function ensureRotateOverlay(){
    if(document.getElementById('rotateOverlay')) return;
    const node=document.createElement('div');
    node.id='rotateOverlay';
    node.className='rotate-overlay';
    node.hidden=true;
    node.setAttribute('role','dialog');
    node.setAttribute('aria-modal','true');
    node.setAttribute('aria-label','Gira el móvil');
    node.innerHTML='<div class="rotate-phone" aria-hidden="true"></div><h2>Gira el móvil</h2><p>Se practica mejor en horizontal.</p><button type="button" class="btn rotate-stay" id="rotateStay">Seguir en vertical</button>';
    document.body.appendChild(node);
    const stay=node.querySelector('#rotateStay');
    if(stay) stay.addEventListener('click',skipRotate);
  }
  // On the web rotation is only recommended, never forced: no orientation lock and no fullscreen request.
  // In the Android app, platform.js keeps menus in portrait and lets practice screens rotate freely.
  function holdClocks(){
    const now=performance.now();
    if(rhythmRun&&rhythmRun.live&&!rhythmRun.heldAt){rhythmRun.heldAt=now;if(rhythmRun.raf) cancelAnimationFrame(rhythmRun.raf);}
    if(handsRun&&handsRun.live&&!handsRun.heldAt){handsRun.heldAt=now;if(handsRun.raf) cancelAnimationFrame(handsRun.raf);}
    if(improvRun&&improvRun.live&&!improvRun.heldAt){improvRun.heldAt=now;(improvRun.timers||[]).forEach(id=>clearTimeout(id));improvRun.timers=[];}
    if(composerRun&&(composerRun.recording||composerRun.playing)&&!composerRun.heldAt){
      composerRun.heldAt=now;
      (composerRun.timers||[]).forEach(id=>clearTimeout(id));
      composerRun.timers=[];
    }
    if(practiceStamp){
      flushPracticeSlice();
      practiceStamp=0;
      practicePortraitHeld=true;
      clearInterval(practiceFlush);
      practiceFlush=null;
    }
    if(route==='play'&&activity&&activity.origin!=null&&!activity.placeHands&&!activity.finished&&!activity.heldAt){
      activity.heldAt=now;
    }
    stopMetronome();
    clearDuet();
    if(activity) activity.duetIndex=-1;
    clearLeadMelody();
    if(activity) activity.leadClock=0;
  }
  function releaseClocks(){
    const now=performance.now();
    if(rhythmRun&&rhythmRun.heldAt){rhythmRun.origin+=now-rhythmRun.heldAt;rhythmRun.heldAt=0;rhythmRun.raf=requestAnimationFrame(rhythmFrame);}
    if(handsRun&&handsRun.heldAt){handsRun.origin+=now-handsRun.heldAt;handsRun.heldAt=0;handsRun.raf=requestAnimationFrame(handsFrame);}
    if(improvRun&&improvRun.heldAt){improvRun.origin+=now-improvRun.heldAt;improvRun.heldAt=0;scheduleImprov();}
    if(composerRun&&composerRun.heldAt){
      composerRun.origin+=(now-composerRun.heldAt);
      composerRun.heldAt=0;
      if(composerRun.recording||composerRun.playing) scheduleComposer(true);
    }
    if(practicePortraitHeld){
      practicePortraitHeld=false;
      practiceStamp=performance.now();
      clearInterval(practiceFlush);
      practiceFlush=setInterval(flushPracticeSlice,20000);
    }
    if(route==='play'&&activity&&activity.heldAt&&activity.origin!=null&&!activity.placeHands&&!activity.finished){
      activity.origin+=now-activity.heldAt;
      activity.heldAt=0;
    }
    if(route==='play'&&activity&&!activity.placeHands&&!activity.finished){
      clearDuet();
      activity.duetIndex=-1;
      clearLeadMelody();
      activity.leadClock=0;
      startMetronome();
      playDuetForCurrent();
      playLeadMelody();
    }
  }
  function syncOrientation(){
    ensureRotateOverlay();
    const practicing=!!PRACTICE_ROUTES[route];
    const portrait=phonePortrait();
    if(!portrait||!practicing) portraitSkip=false;
    if(!practicing) unlockOrientation();
    // Android app: menus stay portrait; practice screens may rotate (the rotate prompt below still asks).
    if(plat()&&typeof plat().orientationFor==='function') plat().setOrientation(plat().orientationFor(route));
    const hold=portrait&&practicing&&!portraitSkip;
    const overlay=document.getElementById('rotateOverlay');
    if(overlay){
      const wasHidden=overlay.hidden;
      overlay.hidden=!hold;
      overlay.setAttribute('aria-hidden', hold?'false':'true');
      if(hold&&wasHidden){const stay=document.getElementById('rotateStay');if(stay) stay.focus();}
    }
    if(hold&&!portraitHold){portraitHold=true;holdClocks();}
    else if(!hold&&portraitHold){portraitHold=false;releaseClocks();}
  }
  ['pointerdown','keydown','touchend'].forEach(type=>document.addEventListener(type, resumeMicFromGesture, true));
  window.addEventListener('resize', syncOrientation);
  window.addEventListener('orientationchange', syncOrientation);
  try{if(screen.orientation&&screen.orientation.addEventListener) screen.orientation.addEventListener('change', syncOrientation);}catch(e){}
  ensureRotateOverlay();
  syncOrientation();
  document.addEventListener('visibilitychange',()=>{
    const visible=document.visibilityState==='visible';
    if(visible){scheduleSessionRefresh();refreshEntitlement();if(route!=='play') pullCloudProgress(); else checkActiveDevice();} else flushCloudProgress();
    const action=Mic.noteVisibility(micSession, visible);
    if(action==='resume-context') resumeKnownContexts();
    if(visible) startFalling(); else stopFalling();
    paintMicStatus();
  });
  window.addEventListener('pagehide',flushCloudProgress);
  window.addEventListener('online',()=>{scheduleSessionRefresh();refreshEntitlement();checkActiveDevice();});
  setInterval(()=>{
    if(document.visibilityState==='hidden'||navigator.onLine===false||!accountsOn()) return;
    checkActiveDevice();
  },60000);
  window.addEventListener('storage',event=>{
    if(event.key&&event.key===authStorageKey()){refreshEntitlement();if(syncSession()) pullCloudProgress(); else cloud.readyUid='';}
  });
  window.addEventListener('pageshow',()=>{
    const action=Mic.notePageShow(micSession);
    if(action==='resume-context') resumeKnownContexts();
    paintMicStatus();
  });
  window.addEventListener('focus',()=>{
    const action=Mic.noteFocus(micSession);
    if(action==='resume-context') resumeKnownContexts();
    paintMicStatus();
  });
  if(navigator.mediaDevices){
    navigator.mediaDevices.ondevicechange=()=>{
      const action=Mic.noteDeviceChange(micSession);
      paintMicStatus();
      if(action==='reacquire' && navigator.userActivation && navigator.userActivation.isActive) requestMic();
    };
  }
  if(navigator.permissions&&navigator.permissions.query){
    navigator.permissions.query({name:'microphone'}).then(status=>{
      status.onchange=()=>{
        if(status.state==='denied'){Mic.noteBlocked(micSession,'denied');state.micChoice='denied';save();showMicHelp('denied');paintMicStatus();}
        else if(status.state==='granted'){micSession.permission='granted';micSession.phase=micSession.wanted?'paused':'off';micSession.resumePending=!!micSession.wanted;paintMicStatus();}
      };
    }).catch(()=>{});
  }
  setInterval(()=>{
    const now=performance.now();
    Mic.tick(micSession, now);
    const action=Mic.watchdog(micSession, now);
    if(action==='resume-context') resumeKnownContexts();
    else if(action==='reacquire' && navigator.userActivation && navigator.userActivation.isActive) requestMic();
    if(action!=='none') paintMicStatus();
  }, 500);
  refreshEntitlement();
})();
