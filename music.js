/* Notas, partituras, ritmo y cofre diario. Sin red ni audio. */
(() => {
  'use strict';
  const FREQ = {
    Do3:130.81, Re3:146.83, Mi3:164.81, Fa3:174.61, Sol3:196.00, La3:220.00, Si3:246.94,
    Do:261.63, Re:293.66, Mi:329.63, Fa:349.23, Sol:392.00, La:440, Si:493.88,
    Do5:523.25, Re5:587.33, Mi5:659.25, Fa5:698.46, Sol5:783.99
  };
  const LETTER = {
    Do3:'C', Re3:'D', Mi3:'E', Fa3:'F', Sol3:'G', La3:'A', Si3:'B',
    Do:'C', Re:'D', Mi:'E', Fa:'F', Sol:'G', La:'A', Si:'B',
    Do5:'C', Re5:'D', Mi5:'E', Fa5:'F', Sol5:'G'
  };
  const TREBLE_Y = {Do:104, Re:97, Mi:90, Fa:83, Sol:76, La:69, Si:62, Do5:55, Re5:48, Mi5:41, Fa5:34, Sol5:27};
  const BASS_Y = {Do3:69, Re3:62, Mi3:55, Fa3:48, Sol3:41, La3:34, Si3:27, Do:20, Re:13, Mi:6, Fa:-1};
  const BEATS = {e:0.5, q:1, h:2, t:3, w:4};
  const LINES = [34, 48, 62, 76, 90];

  function solfege(id){
    if(!id) return '';
    if(String(id).endsWith('3')) return id.replace('3',' grave');
    if(String(id).endsWith('5')) return id.replace('5',' agudo');
    return id;
  }
  function isBass(id){return /3$/.test(id);}
  function beats(dur){return BEATS[dur] || 1;}
  function effectiveBpm(bpm, scale){
    const base=Math.min(160, Math.max(40, Math.round(Number(bpm)||80)));
    const pct=Math.min(100, Math.max(50, Math.round(Number(scale)||100)));
    return Math.max(20, Math.round(base*pct/100));
  }
  function bumpTempo(scale){return Math.min(100, (Math.round(Number(scale)||100))+5);}
  function focusedPitches(step, focus){
    if(!step||step.rest) return [];
    if(focus==='left') return step.left.slice();
    if(focus==='right') return step.right.slice();
    return step.left.concat(step.right);
  }

  function normalizeEvent(item){
    if(typeof item==='string') return {right:[item], left:[], dur:'q', rest:false, chord:''};
    const dur = BEATS[item.dur] ? item.dur : 'q';
    if(item.rest){
      const hand = item.hand==='left' ? 'left' : 'right';
      return {right:[], left:[], dur, rest:true, chord:'', restHand:hand};
    }
    let right = Array.isArray(item.right) ? item.right.slice() : [];
    let left = Array.isArray(item.left) ? item.left.slice() : [];
    const pitches = item.pitches || item.notes || (item.note ? [item.note] : null);
    if(pitches){
      const hand = item.hand==='left' ? 'left' : 'right';
      if(hand==='left') left = pitches.slice();
      else right = pitches.slice();
    }
    const event={right, left, dur, rest:false, chord:item.chord||''};
    const finger=Math.round(Number(item.finger));
    if(finger>=1&&finger<=5) event.finger=finger;
    return event;
  }
  function normalizeScore(list){return (list||[]).map(normalizeEvent);}
  function stepPitches(step){
    if(!step || step.rest) return [];
    return step.left.concat(step.right);
  }
  function leadPitch(step){
    const all = stepPitches(step);
    if(!all.length) return '';
    return all.slice().sort((a,b)=>FREQ[a]-FREQ[b])[0];
  }
  function stepHand(step){
    if(!step || step.rest) return step && step.restHand==='left' ? 'left' : 'right';
    if(step.left.length && step.right.length) return 'both';
    return step.left.length ? 'left' : 'right';
  }

  function latencyTapIndex(expected, hits, now){
    const times=Array.isArray(expected)?expected:[];
    const done=Array.isArray(hits)?hits:[];
    const when=Number(now);
    if(!Number.isFinite(when)) return -1;
    let best=-1;
    let bestAbs=Infinity;
    let bestAt=NaN;
    for(let index=0; index<times.length; index++){
      if(done[index]!=null) continue;
      const at=Number(times[index]);
      if(!Number.isFinite(at)) continue;
      const next=Number.isFinite(Number(times[index+1]))?Number(times[index+1]):at+700;
      if(when<at-200 || when>=next-80) continue;
      const abs=Math.abs(when-at);
      if(abs<bestAbs || (abs===bestAbs && at>bestAt)){
        best=index;
        bestAbs=abs;
        bestAt=at;
      }
    }
    return best;
  }
  function latencyFromTaps(expected, actual){
    const deltas=[];
    const times=Array.isArray(expected)?expected:[];
    const hits=Array.isArray(actual)?actual:[];
    times.forEach((at,index)=>{
      const hit=Number(hits[index]);
      const when=Number(at);
      if(!Number.isFinite(hit)||!Number.isFinite(when)) return;
      deltas.push(hit-when);
    });
    if(!deltas.length) return 0;
    const mean=deltas.reduce((sum,value)=>sum+value,0)/deltas.length;
    return Math.min(250, Math.max(0, Math.round(mean/10)*10));
  }

  function midiStatus(input, options){
    const wanted=!!(options&&options.wanted);
    if(!wanted) return '';
    const name=input&&input.name?String(input.name):'';
    if(name) return `MIDI activo: ${name} · ${options&&options.pedal?'Pedal pulsado':'Pedal suelto'}`;
    if(options&&options.access) return 'MIDI desconectado. Se reconecta al volver a enchufar el piano.';
    return 'MIDI: intentando reconectar.';
  }
  function judgeTiming(deltaBeats){
    if(!Number.isFinite(deltaBeats)) return 'on';
    if(Math.abs(deltaBeats) <= 0.22) return 'on';
    return deltaBeats < 0 ? 'early' : 'late';
  }
  function pitchClass(name){
    return String(name||'').replace(/[35]$/,'');
  }
  function noteDistance(a, b){
    const names=Object.keys(FREQ);
    const ia=names.indexOf(a), ib=names.indexOf(b);
    if(ia<0||ib<0) return null;
    return ia-ib;
  }
  function micOctaveGlitch(heard, expected){
    return !!heard && !!expected && heard!==expected && pitchClass(heard)===pitchClass(expected);
  }
  function micPenalty(heard, expected, confidence){
    if(!heard||!expected||heard===expected) return '';
    if(micOctaveGlitch(heard, expected)) return 'octave';
    if(confidence!=null && Number(confidence)<0.75) return 'weak';
    return '';
  }
  function scoreReason(kind, detail){
    const d=detail||{};
    if(kind==='octave') return '✓ ¡Correcto! No cuenta como fallo: el micrófono oyó la misma nota en otra octava.';
    if(kind==='weak') return 'No baja la puntuación: la detección no fue clara.';
    if(kind==='late') return `✓ ¡Correcto! Tarde: llegó ${d.ms} ms después del pulso. La compensación guardada es ${d.latency} ms.`;
    if(kind==='early') return `✓ ¡Correcto! Pronto: llegó ${d.ms} ms antes del pulso.`;
    // Keep this exact token punctuation-free so i18n keys/patterns match correctly.
    if(kind==='on') return '✓ ¡Correcto! A tiempo';
    if(kind==='rest') return 'Es un silencio. Sonó una nota y por eso cuenta como fallo. Espera el pulso.';
    if(kind==='missed') return 'Se pasó la nota: el pulso terminó antes de oírla, así que cuenta como fallo.';
    if(kind==='count') return 'Escucha la cuenta del metrónomo. Esa nota no cuenta todavía.';
    if(kind==='wrong'){
      const dist=noteDistance(d.heard, d.expected);
      let why='No es la nota de este paso.';
      if(dist!=null && Math.abs(dist)===1) why='Está al lado de la nota pedida.';
      else if(pitchClass(d.heard)===pitchClass(d.expected)) why='Es la misma nota en otra octava.';
      let via='';
      if(d.source==='micrófono') via=' El micrófono la oyó así.';
      else if(d.source==='midi') via=' Llegó por MIDI.';
      return `✕ Has tocado ${d.heardLabel}. Busca ${d.expectedLabel}. ${why}${via}`;
    }
    return '';
  }

  function prevDate(iso){
    const [y,m,d] = iso.split('-').map(Number);
    const dt = new Date(y, m-1, d);
    dt.setDate(dt.getDate()-1);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  }
  function chestTier(streak){
    const n = Math.max(0, Number(streak)||0);
    if(n >= 7) return 'gold';
    if(n >= 3) return 'silver';
    return 'bronze';
  }
  const CHEST_RANGES = {
    bronze:{xp:[6,12], coins:[8,14]},
    silver:{xp:[14,24], coins:[18,30]},
    gold:{xp:[28,48], coins:[40,65]}
  };
  function rollBetween(pair, random){
    const span = pair[1]-pair[0]+1;
    return pair[0] + Math.min(span-1, Math.floor(random()*span));
  }
  function rollChestReward(streak, random){
    const tier = chestTier(streak);
    const range = CHEST_RANGES[tier];
    const roll = typeof random==='function' ? random : Math.random;
    return {
      tier,
      xp: rollBetween(range.xp, roll),
      coins: rollBetween(range.coins, roll),
      skinBonus: tier==='gold' && roll() < 0.3
    };
  }
  function claimDecision(input){
    const last = input.lastDate || '';
    const today = input.today;
    if(last && last > today) return {ok:false, reason:'future'};
    if(last === today) return {ok:false, reason:'claimed'};
    if(input.gate && !input.practiced) return {ok:false, reason:'practice'};
    const continueStreak = last === prevDate(today);
    return {ok:true, reason:'ready', streak: continueStreak ? (Number(input.streak)||0)+1 : 1};
  }
  const SEASON_EVENTS=[
    {id:'winter', months:[12,1,2], name:'Cofre de invierno', emoji:'❄️'},
    {id:'spring', months:[3,4,5], name:'Cofre de primavera', emoji:'🌱'},
    {id:'summer', months:[6,7,8], name:'Cofre de verano', emoji:'☀️'},
    {id:'autumn', months:[9,10,11], name:'Cofre de otoño', emoji:'🍂'}
  ];
  function seasonEvent(iso){
    const text=String(iso||'');
    const match=text.match(/^(\d{4})-(0[1-9]|1[0-2])/);
    const month=match?Number(match[2]):0;
    const found=SEASON_EVENTS.find(item=>item.months.includes(month))||SEASON_EVENTS[0];
    return {id:found.id, name:found.name, emoji:found.emoji, key:match?`${match[1]}-${match[2]}`:''};
  }
  function seasonReward(id, random){
    const ranges={winter:{xp:[10,18], coins:[12,22]}, spring:{xp:[10,18], coins:[12,22]}, summer:{xp:[12,20], coins:[14,24]}, autumn:{xp:[10,18], coins:[12,22]}};
    const range=ranges[id]||ranges.winter;
    const roll=typeof random==='function'?random:Math.random;
    return {xp:rollBetween(range.xp, roll), coins:rollBetween(range.coins, roll)};
  }

  function dateOk(value){return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value);}
  function finiteNumber(value){return typeof value==='number' && Number.isFinite(value);}
  function sanitizeSessionDays(source, history){
    const out={};
    const raw=source.sessionDays&&typeof source.sessionDays==='object'?source.sessionDays:null;
    const keep=row=>{
      if(!row||typeof row!=='object') return null;
      const sessions=Math.max(0, Math.min(500, Math.floor(Number(row.sessions)||0)));
      const accuracyCount=Math.max(0, Math.min(500, Math.floor(Number(row.accuracyCount)||0)));
      const accuracySum=Math.max(0, Math.min(50000, Math.round(Number(row.accuracySum)||0)));
      if(!sessions) return null;
      return {sessions, accuracySum, accuracyCount:Math.min(accuracyCount, sessions)};
    };
    if(raw){
      Object.entries(raw).forEach(([key,row])=>{
        if(!dateOk(key)) return;
        const clean=keep(row);
        if(clean) out[key]=clean;
      });
    }else{
      history.forEach(row=>{
        if(!row||!dateOk(row.date)) return;
        const day=out[row.date]||{sessions:0, accuracySum:0, accuracyCount:0};
        if(day.sessions>=500) return;
        day.sessions+=1;
        if(finiteNumber(row.accuracy)){
          day.accuracySum+=row.accuracy;
          day.accuracyCount+=1;
        }
        out[row.date]=day;
      });
    }
    const keys=Object.keys(out).sort();
    while(keys.length>90) delete out[keys.shift()];
    return out;
  }
  function sanitizeProgress(saved){
    const source = saved && typeof saved==='object' ? saved : {};
    const goals = [5,10,15];
    const goal = Number(source.dailyGoal);
    const log = {};
    if(source.practiceLog && typeof source.practiceLog==='object'){
      for(const [key, value] of Object.entries(source.practiceLog)){
        if(!dateOk(key)) continue;
        const ms = Number(value && value.ms!=null ? value.ms : value);
        if(Number.isFinite(ms) && ms>0) log[key] = Math.min(ms, 8*60*60*1000);
      }
    }
    const history = Array.isArray(source.sessionHistory) ? source.sessionHistory.filter(item=>item && typeof item==='object').slice(-30) : [];
    const missed = {};
    if(source.missedNotes && typeof source.missedNotes==='object'){
      for(const [name, count] of Object.entries(source.missedNotes)){
        if(FREQ[name] && Number(count)>0) missed[name] = Math.min(9999, Math.floor(Number(count)));
      }
    }
    return {
      bpm: Math.min(160, Math.max(40, Math.round(Number(source.bpm)||80))),
      metroClick: source.metroClick!==false,
      rhythmOff: source.rhythmOff===true,
      waitMode: source.waitMode!==false,
      tempoScale: Math.min(100, Math.max(50, Math.round(Number(source.tempoScale)||100))),
      loopGoal: Math.min(8, Math.max(1, Math.round(Number(source.loopGoal)||3))),
      loopAutoTempo: source.loopAutoTempo===true,
      dailyGoal: goals.includes(goal) ? goal : 10,
      practiceLog: log,
      sessionHistory: history,
      sessionDays: sanitizeSessionDays(source, history),
      missedNotes: missed,
      streakFreeze: source.streakFreeze!==false,
      streakFreezeReady: source.streakFreezeReady!==false,
      freezeTokens: Math.min(5, Math.max(0, Math.floor(Number(source.freezeTokens)||0))),
      eventChestMonth: /^\d{4}-(0[1-9]|1[0-2])$/.test(String(source.eventChestMonth||'')) ? source.eventChestMonth : '',
      dailyChestDate: dateOk(source.dailyChestDate) ? source.dailyChestDate : '',
      dailyChestStreak: Math.max(0, Math.floor(Number(source.dailyChestStreak)||0)),
      dailyChestGate: source.dailyChestGate!==false,
      backing: source.backing===true,
      backingStyle: source.backingStyle==='broken'?'broken':source.backingStyle==='waltz'?'waltz':'block',
      leadRole: source.leadRole==='chords'?'chords':'melody',
      duet: source.duet===true,
      duetPart: source.duetPart==='secondo'?'secondo':'primo',
      skinBonusDays: Math.max(0, Math.floor(Number(source.skinBonusDays)||0)),
      learnGoal: ['pop','classical','reading','fun'].includes(source.learnGoal) ? source.learnGoal : '',
      placement: source.placement && typeof source.placement==='object' && ['beginner','reading','rhythm','confident'].includes(source.placement.level) ? {level:source.placement.level, at: dateOk(source.placement.at)?source.placement.at:''} : null,
      reviewLog: sanitizeReview(source.reviewLog),
      songViews: sanitizeViews(source.songViews),
      userSongs: sanitizeUserSongs(source.userSongs),
      favourites: sanitizeIdList(source.favourites, 40),
      recentSongs: sanitizeIdList(source.recentSongs, 8),
      reminders: source.reminders===true,
      reminderDate: dateOk(source.reminderDate) ? source.reminderDate : '',
      noteNames: source.noteNames==='letter' ? 'letter' : 'solfege',
      noteNamesChosen: source.noteNamesChosen===true,
      musicianship: sanitizeMusicianship(source.musicianship),
      takes: sanitizeTakes(source.takes),
      gym: sanitizeGym(source.gym),
      latencyMs: Math.min(250, Math.max(0, Math.round((Number(source.latencyMs)||0)/10)*10)),
      midiId: String(source.midiId||'').replace(/[<>]/g,'').trim().slice(0, 120),
      midiOn: source.midiOn===true || !!String(source.midiId||'').replace(/[<>]/g,'').trim(),
      fontSize: source.fontSize==='lg'||source.fontSize==='xl'?source.fontSize:'md',
      contrast: source.contrast===true,
      quietFx: source.quietFx===true,
      leftHand: source.leftHand===true,
      billingCanceled: source.billingCanceled===true,
      email: String(source.email||'').replace(/[<>]/g,'').trim().toLowerCase().slice(0,120),
      funnelDone: source.funnelDone===true,
      welcomeDone: source.welcomeDone===true,
      sessionDay: dateOk(source.sessionDay) ? source.sessionDay : '',
      sessionSteps: ['warm','skill','song','review','gym','coach'].filter(id=>Array.isArray(source.sessionSteps)&&source.sessionSteps.includes(id)),
      sightLevel: Math.min(8, Math.max(1, Math.round(Number(source.sightLevel)||1))),
      rhythmLevel: Math.min(8, Math.max(1, Math.round(Number(source.rhythmLevel)||1))),
      handsLevel: Math.min(8, Math.max(1, Math.round(Number(source.handsLevel)||1))),
      projects: sanitizeProjects(source.projects),
      improvGroove: improvGroove(source.improvGroove).id,
      improvTakes: sanitizeImprovTakes(source.improvTakes),
      handPosSkip: sanitizeIdList(source.handPosSkip, 40),
      entitlement: sanitizeEntitlement(source.entitlement)
    };
  }
  function sanitizeEntitlement(value){
    if(!value||typeof value!=='object') return null;
    const status=['active','trialing','canceled','past_due','none'].includes(value.status)?value.status:'none';
    if(status==='none') return null;
    const until=Number(value.until);
    const trialEnd=Number(value.trialEnd);
    return {
      status,
      plan:value.plan==='month'?'month':'year',
      until:Number.isFinite(until)?until:0,
      trialEnd:Number.isFinite(trialEnd)?trialEnd:0,
      trialUsed:value.trialUsed===true
    };
  }
  function premiumOffer(config, locale){
    const cfg=config&&typeof config==='object'?config:{};
    const prices=cfg.prices||{};
    const month=Number(prices.month&&prices.month.amount);
    const year=Number(prices.year&&prices.year.amount);
    if(!(month>0)||!(year>0)) return null;
    let currency=String(cfg.currency||'EUR').toUpperCase();
    let monthAmount=month, yearAmount=year;
    let monthPriceId=String(prices.month&&prices.month.priceId||'');
    let yearPriceId=String(prices.year&&prices.year.priceId||'');
    const region=String(locale||'').toUpperCase().split('-').pop();
    const regionCurrency={NO:'NOK',SE:'SEK',DK:'DKK',GB:'GBP',US:'USD',CH:'CHF'};
    const options=cfg.currencyOptions&&typeof cfg.currencyOptions==='object'?cfg.currencyOptions:{};
    const guessed=regionCurrency[region];
    if(guessed&&options[guessed]&&Number(options[guessed].month)>0&&Number(options[guessed].year)>0){
      currency=guessed;
      monthAmount=Number(options[guessed].month);
      yearAmount=Number(options[guessed].year);
      const opt=options[guessed];
      const nextMonthId=String(opt.monthPriceId||opt.month&&opt.month.priceId||'');
      const nextYearId=String(opt.yearPriceId||opt.year&&opt.year.priceId||'');
      if(nextMonthId) monthPriceId=nextMonthId;
      if(nextYearId) yearPriceId=nextYearId;
    }
    const savings=Math.max(0, Math.round((1-(yearAmount/12)/monthAmount)*100));
    let fmt;
    try{fmt=new Intl.NumberFormat(locale||'es',{style:'currency',currency});}
    catch(e){fmt=new Intl.NumberFormat('es',{style:'currency',currency:'EUR'});}
    const money=amount=>fmt.format(amount/100);
    return {
      currency, monthAmount, yearAmount, savings,
      trialDays:Math.min(30, Math.max(1, Math.round(Number(cfg.trialDays)||7))),
      reminderDay:Math.min(6, Math.max(1, Math.round(Number(cfg.reminderDay)||5))),
      month:money(monthAmount), year:money(yearAmount), perMonth:money(yearAmount/12),
      monthPriceId,
      yearPriceId,
      hosted:cfg.hostedCheckout===true,
      merchant:String(cfg.merchantLegalName||'Sonata').replace(/[<>]/g,'').slice(0,80)
    };
  }
  function sanitizeGym(value){
    const out={};
    const allowed=new Set(TECHNIQUE.map(item=>item.id));
    if(!value||typeof value!=='object') return out;
    Object.entries(value).forEach(([id,row])=>{
      if(!allowed.has(id)||!row||typeof row!=='object') return;
      const stars=Math.min(3, Math.max(0, Math.round(Number(row.stars)||0)));
      if(stars) out[id]={stars};
    });
    return out;
  }
  const THEORY_IDS=['values','meter','accidentals','keys','scales'];
  const EAR_IDS=['highlow','interval','chord','rhythm','sight'];
  function sanitizeMusicianship(value){
    const src=value&&typeof value==='object'?value:{};
    const count=key=>Math.max(0, Math.min(9999, Math.floor(Number(src[key])||0)));
    const theory=Array.isArray(src.theory)?src.theory.filter(id=>THEORY_IDS.includes(id)):[];
    const out={theory};
    EAR_IDS.forEach(id=>{out[id]=count(id);});
    return out;
  }
  function mulberry32(seed){
    let a=Number(seed)||1;
    return function(){
      a|=0; a=a+0x6D2B79F5|0;
      let t=Math.imul(a^a>>>15, 1|a);
      t=t+Math.imul(t^t>>>7, 61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  }
  const PITCH_ORDER=['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do','Re','Mi','Fa','Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'];
  const INTERVALS=[{id:'2', steps:1},{id:'3', steps:2},{id:'5', steps:4},{id:'8', steps:7}];
  const TRIADS=[
    {root:'Do', third:'Mi', fifth:'Sol', quality:'mayor'},
    {root:'Fa', third:'La', fifth:'Do5', quality:'mayor'},
    {root:'Sol', third:'Si', fifth:'Re5', quality:'mayor'},
    {root:'Re', third:'Fa', fifth:'La', quality:'menor'},
    {root:'Mi', third:'Sol', fifth:'Si', quality:'menor'},
    {root:'La', third:'Do5', fifth:'Mi5', quality:'menor'}
  ];
  function earHighLow(seed){
    const rng=mulberry32(seed);
    const i=Math.floor(rng()*PITCH_ORDER.length);
    let j=Math.floor(rng()*PITCH_ORDER.length);
    if(j===i) j=(j+3)%PITCH_ORDER.length;
    const a=PITCH_ORDER[i], b=PITCH_ORDER[j];
    return {a, b, higher:FREQ[a]>=FREQ[b]?a:b, firstHigher:FREQ[a]>=FREQ[b]};
  }
  function earInterval(seed){
    const rng=mulberry32(seed);
    const kind=INTERVALS[Math.floor(rng()*INTERVALS.length)];
    const max=PITCH_ORDER.length-1-kind.steps;
    const i=Math.floor(rng()*(max+1));
    return {low:PITCH_ORDER[i], high:PITCH_ORDER[i+kind.steps], answer:kind.id};
  }
  function earChord(seed){
    const rng=mulberry32(seed);
    const triad=TRIADS[Math.floor(rng()*TRIADS.length)];
    return {notes:[triad.root, triad.third, triad.fifth], quality:triad.quality};
  }
  function echoPattern(seed, length){
    const rng=mulberry32(seed);
    const pool=['Do','Re','Mi','Fa','Sol'];
    const size=Math.min(6, Math.max(3, length||4));
    const notes=[];
    for(let i=0;i<size;i++) notes.push(pool[Math.floor(rng()*pool.length)]);
    return notes;
  }
  const SIGHT_LEVELS=[
    {level:1, hands:'right', key:'do', range:'five', rhythm:'q', count:4, meter:4},
    {level:2, hands:'right', key:'do', range:'five', rhythm:'qh', count:6, meter:4},
    {level:3, hands:'right', key:'sol', range:'five', rhythm:'q', count:6, meter:4},
    {level:4, hands:'left', key:'do', range:'five', rhythm:'q', count:6, meter:4},
    {level:5, hands:'right', key:'do', range:'octave', rhythm:'qe', count:8, meter:4},
    {level:6, hands:'both', key:'do', range:'five', rhythm:'q', count:8, meter:4},
    {level:7, hands:'both', key:'sol', range:'five', rhythm:'qh', count:8, meter:3},
    {level:8, hands:'both', key:'fa', range:'octave', rhythm:'qe', count:8, meter:4}
  ];
  const SIGHT_NOTES={
    do:{five:{right:['Do','Re','Mi','Fa','Sol'], left:['Do3','Re3','Mi3','Fa3','Sol3']}, octave:{right:['Do','Re','Mi','Fa','Sol','La','Si','Do5'], left:['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do']}},
    sol:{five:{right:['Sol','La','Si','Do5','Re5'], left:['Sol3','La3','Si3','Do','Re']}, octave:{right:['Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'], left:['Sol3','La3','Si3','Do']}},
    fa:{five:{right:['Fa','Sol','La','Si','Do5'], left:['Fa3','Sol3','La3','Si3','Do']}, octave:{right:['Fa','Sol','La','Si','Do5','Re5','Mi5','Fa5'], left:['Fa3','Sol3','La3','Si3','Do','Re','Mi','Fa']}}
  };
  function sightPlan(level){
    const n=Math.min(8, Math.max(1, Math.round(Number(level)||1)));
    return SIGHT_LEVELS[n-1];
  }
  function sightExercise(level, seed){
    const plan=sightPlan(level);
    const rng=mulberry32(seed);
    const durs=plan.rhythm==='qh'?['q','h']:plan.rhythm==='qe'?['q','e']:['q'];
    const pools=SIGHT_NOTES[plan.key][plan.range];
    const notes=[];
    for(let i=0;i<plan.count;i++){
      const dur=durs[Math.floor(rng()*durs.length)];
      const hand=plan.hands==='both'?(i%2?'left':'right'):plan.hands;
      const pool=pools[hand];
      const name=pool[Math.floor(rng()*pool.length)];
      notes.push({right:hand==='right'?[name]:[], left:hand==='left'?[name]:[], dur, rest:false});
    }
    return {level:plan.level, key:plan.key, hands:plan.hands, range:plan.range, rhythm:plan.rhythm, meter:plan.meter, notes};
  }
  function nextSightLevel(level, accuracy){
    const current=sightPlan(level).level;
    if(typeof accuracy!=='number'||!Number.isFinite(accuracy)) return current;
    const score=accuracy;
    if(score>=90) return Math.min(8, current+1);
    if(score<60) return Math.max(1, current-1);
    return current;
  }
  const RHYTHM_PLANS=[
    {level:1, meter:4, bars:1, pool:['q'], label:'Negras'},
    {level:2, meter:4, bars:2, pool:['q','h'], label:'Negras y blancas'},
    {level:3, meter:4, bars:2, pool:['q','e'], label:'Corcheas'},
    {level:4, meter:4, bars:2, pool:['q','rq','e'], label:'Silencios de negra'},
    {level:5, meter:4, bars:2, pool:['e','q','re','rq'], label:'Síncopa'},
    {level:6, meter:3, bars:2, pool:['q','e'], label:'Compás de tres'},
    {level:7, meter:4, bars:2, pool:['q','h','e','rq'], label:'Figuras mezcladas'},
    {level:8, meter:4, bars:2, pool:['e','re','q','rq'], label:'Síncopa con corcheas'}
  ];
  const RHYTHM_BEATS={q:1,h:2,e:0.5,rq:1,re:0.5};
  function rhythmPlan(level){
    const n=Math.min(8, Math.max(1, Math.round(Number(level)||1)));
    return RHYTHM_PLANS[n-1];
  }
  function rhythmCell(pool, room, rng){
    const fit=pool.filter(id=>RHYTHM_BEATS[id]<=room+1e-6);
    const choices=fit.length?fit:(room>=1?['q']:['e']);
    return choices[Math.floor(rng()*choices.length)];
  }
  function rhythmPattern(level, seed){
    const plan=rhythmPlan(level);
    const rng=mulberry32(seed);
    const total=plan.meter*plan.bars;
    const events=[];
    let beat=0;
    let guard=0;
    while(beat<total-1e-6 && guard++<64){
      const id=rhythmCell(plan.pool, total-beat, rng);
      const beats=RHYTHM_BEATS[id];
      const rest=id[0]==='r';
      events.push({beat:Math.round(beat*2)/2, beats, dur:rest?id.slice(1):id, rest});
      beat=Math.round((beat+beats)*2)/2;
    }
    return {level:plan.level, meter:plan.meter, bars:plan.bars, label:plan.label, events};
  }
  function rhythmLateLimit(gapBeats){
    const gap=Number(gapBeats);
    if(!Number.isFinite(gap)||gap<=0) return 0.45;
    return Math.min(0.45, gap/2);
  }
  function rhythmClose(beats, clockBeat, startIndex){
    const times=Array.isArray(beats)?beats:[];
    let index=Math.max(0, Math.round(Number(startIndex)||0));
    const missed=[];
    if(!Number.isFinite(clockBeat)) return {index, missed};
    while(index<times.length){
      const next=times[index+1];
      const limit=rhythmLateLimit(next==null?0:next-times[index]);
      if(clockBeat<=times[index]+limit) break;
      missed.push(index);
      index++;
    }
    return {index, missed};
  }
  function rhythmDelta(nowMs, originMs, latencyMs, beat, beatMs){
    const ms=Number(beatMs);
    if(!Number.isFinite(nowMs)||!Number.isFinite(originMs)||!Number.isFinite(ms)||ms<=0||!Number.isFinite(beat)) return 0;
    const latency=Math.min(250, Math.max(0, Number(latencyMs)||0));
    return (nowMs-latency-originMs)/ms-beat;
  }
  function nextRhythmLevel(level, accuracy){
    const current=rhythmPlan(level).level;
    if(typeof accuracy!=='number'||!Number.isFinite(accuracy)) return current;
    if(accuracy>=90) return Math.min(8, current+1);
    if(accuracy<60) return Math.max(1, current-1);
    return current;
  }
  const HANDS_LEVELS=[
    {level:1, meter:4, label:'Derecha en negras, izquierda en redonda', right:[{beat:0,beats:1,name:'Do'},{beat:1,beats:1,name:'Re'},{beat:2,beats:1,name:'Mi'},{beat:3,beats:1,name:'Fa'}], left:[{beat:0,beats:4,name:'Do3'}]},
    {level:2, meter:4, label:'Derecha en negras, izquierda en blancas', right:[{beat:0,beats:1,name:'Do'},{beat:1,beats:1,name:'Mi'},{beat:2,beats:1,name:'Sol'},{beat:3,beats:1,name:'Do5'}], left:[{beat:0,beats:2,name:'Do3'},{beat:2,beats:2,name:'Sol3'}]},
    {level:3, meter:4, label:'Derecha en corcheas, izquierda en negras', right:[{beat:0,beats:0.5,name:'Do'},{beat:0.5,beats:0.5,name:'Re'},{beat:1,beats:0.5,name:'Mi'},{beat:1.5,beats:0.5,name:'Fa'},{beat:2,beats:0.5,name:'Sol'},{beat:2.5,beats:0.5,name:'Fa'},{beat:3,beats:0.5,name:'Mi'},{beat:3.5,beats:0.5,name:'Re'}], left:[{beat:0,beats:1,name:'Do3'},{beat:1,beats:1,name:'Re3'},{beat:2,beats:1,name:'Mi3'},{beat:3,beats:1,name:'Fa3'}]},
    {level:4, meter:4, label:'Derecha seguida, izquierda en tiempos fuertes', right:[{beat:0,beats:1,name:'Sol'},{beat:1,beats:1,name:'La'},{beat:2,beats:1,name:'Si'},{beat:3,beats:1,name:'Do5'}], left:[{beat:0,beats:2,name:'Sol3'},{beat:2,beats:2,name:'Do3'}]},
    {level:5, meter:4, label:'Derecha a contratiempo, izquierda en negras', right:[{beat:0.5,beats:0.5,name:'Do'},{beat:1.5,beats:0.5,name:'Re'},{beat:2.5,beats:0.5,name:'Mi'},{beat:3.5,beats:0.5,name:'Fa'}], left:[{beat:0,beats:1,name:'Do3'},{beat:1,beats:1,name:'Mi3'},{beat:2,beats:1,name:'Sol3'},{beat:3,beats:1,name:'Do3'}]},
    {level:6, meter:3, label:'Compás de tres: derecha en negras, izquierda en blanca con puntillo', right:[{beat:0,beats:1,name:'Mi'},{beat:1,beats:1,name:'Fa'},{beat:2,beats:1,name:'Sol'}], left:[{beat:0,beats:3,name:'Do3'}]},
    {level:7, meter:4, label:'Derecha en negras, izquierda en corcheas', right:[{beat:0,beats:1,name:'Do'},{beat:1,beats:1,name:'Re'},{beat:2,beats:1,name:'Mi'},{beat:3,beats:1,name:'Fa'}], left:[{beat:0,beats:0.5,name:'Do3'},{beat:0.5,beats:0.5,name:'Re3'},{beat:1,beats:0.5,name:'Mi3'},{beat:1.5,beats:0.5,name:'Fa3'},{beat:2,beats:0.5,name:'Sol3'},{beat:2.5,beats:0.5,name:'Fa3'},{beat:3,beats:0.5,name:'Mi3'},{beat:3.5,beats:0.5,name:'Re3'}]},
    {level:8, meter:4, label:'Las dos manos con ritmos distintos', right:[{beat:0,beats:1,name:'Do'},{beat:1,beats:1,name:'Mi'},{beat:2,beats:1,name:'Sol'},{beat:3,beats:1,name:'Mi'}], left:[{beat:0,beats:2,name:'Fa3'},{beat:2,beats:2,name:'La3'}]}
  ];
  function handsPlan(level){
    const n=Math.min(8, Math.max(1, Math.round(Number(level)||1)));
    return HANDS_LEVELS[n-1];
  }
  function handsPattern(level){
    const plan=handsPlan(level);
    const events=plan.right.map(note=>({...note, hand:'right'})).concat(plan.left.map(note=>({...note, hand:'left'})));
    events.sort((a,b)=>a.beat-b.beat||(a.hand==='left'?1:-1));
    return {level:plan.level, meter:plan.meter, label:plan.label, events};
  }
  function nextHandsLevel(level, accuracy){
    const current=handsPlan(level).level;
    if(typeof accuracy!=='number'||!Number.isFinite(accuracy)) return current;
    if(accuracy>=90) return Math.min(8, current+1);
    if(accuracy<60) return Math.max(1, current-1);
    return current;
  }
  const IMPROV_CHORDS={
    Do:{bass:'Do3', notes:['Do','Mi','Sol']},
    Fa:{bass:'Fa3', notes:['Fa','La','Do5']},
    Sol:{bass:'Sol3', notes:['Sol','Si','Re5']},
    Re:{bass:'Re3', notes:['Re','Fa','La']},
    Mi:{bass:'Mi3', notes:['Mi','Sol','Si']},
    La:{bass:'La3', notes:['La','Do','Mi']}
  };
  const IMPROV_GROOVES=[
    {id:'blues-do', name:'Blues en Do', kind:'blues', bars:12, meter:4, scale:['La','Do','Re','Mi','Sol'], barsChords:['Do','Do','Do','Do','Fa','Fa','Do','Do','Sol','Fa','Do','Sol']},
    {id:'blues-la', name:'Blues en La', kind:'blues', bars:12, meter:4, scale:['La','Do','Re','Mi','Sol'], barsChords:['La','La','La','La','Re','Re','La','La','Mi','Re','La','Mi']},
    {id:'penta-do', name:'Pentatónica de Do', kind:'pentatonic', bars:4, meter:4, scale:['Do','Re','Mi','Sol','La'], barsChords:['Do','Do','Do','Do']},
    {id:'penta-sol', name:'Pentatónica de Sol', kind:'pentatonic', bars:4, meter:4, scale:['Sol','La','Si','Re','Mi'], barsChords:['Sol','Sol','Sol','Sol']},
    {id:'penta-fa', name:'Pentatónica de Fa', kind:'pentatonic', bars:4, meter:4, scale:['Fa','Sol','La','Do','Re'], barsChords:['Fa','Fa','Fa','Fa']},
    {id:'penta-re', name:'Pentatónica de Re', kind:'pentatonic', bars:4, meter:4, scale:['Re','Fa','Sol','La','Do'], barsChords:['Re','Re','Re','Re']},
    {id:'penta-mi', name:'Pentatónica de Mi', kind:'pentatonic', bars:4, meter:4, scale:['Mi','Sol','La','Si','Re'], barsChords:['Mi','Mi','Mi','Mi']}
  ];
  function improvPitchClass(name){return String(name||'').replace(/[35]$/,'');}
  function improvGroove(id){return IMPROV_GROOVES.find(item=>item.id===id)||IMPROV_GROOVES[0];}
  function improvList(){return IMPROV_GROOVES.map(item=>({id:item.id, name:item.name, kind:item.kind, bars:item.bars, meter:item.meter, scale:item.scale.slice()}));}
  function improvInScale(id, name){
    const pc=improvPitchClass(name);
    return !!FREQ[name] && improvGroove(id).scale.some(note=>improvPitchClass(note)===pc);
  }
  function improvBeatEvents(id, beat){
    const groove=improvGroove(id);
    const loop=groove.bars*groove.meter;
    const wrapped=((Number(beat)||0)%loop+loop)%loop;
    const chord=IMPROV_CHORDS[groove.barsChords[Math.floor(wrapped/groove.meter)]];
    if(!chord) return [];
    const pulse=wrapped%groove.meter;
    if(pulse===0||pulse===2) return [{kind:'bass', notes:[chord.bass]}];
    if(pulse===1||pulse===3) return [{kind:'chord', notes:chord.notes.slice()}];
    return [];
  }
  function improvScore(notes){
    const list=Array.isArray(notes)?notes:[];
    const total=list.length;
    const scale=list.filter(note=>note&&note.inScale).length;
    const beat=list.filter(note=>note&&note.timing==='on').length;
    return {total, scale, beat, loose:total?Math.round((scale+beat)/(total*2)*100):0};
  }
  function sanitizeImprovTakes(list){
    if(!Array.isArray(list)) return [];
    return list.filter(take=>take&&Array.isArray(take.events)).slice(-5).map(take=>({
      id:String(take.id||'t').replace(/[^a-z0-9]/gi,'').slice(0,16)||'t',
      at:typeof take.at==='string'?take.at.slice(0,24):'',
      groove:improvGroove(take.groove).id,
      bpm:Math.min(160, Math.max(40, Math.round(Number(take.bpm)||80))),
      events:take.events.filter(ev=>ev&&FREQ[ev.note]).slice(0,180).map(ev=>({
        note:ev.note,
        t:Math.max(0, Math.min(600000, Math.round(Number(ev.t)||0))),
        inScale:ev.inScale===true,
        timing:ev.timing==='early'||ev.timing==='late'?ev.timing:'on'
      }))
    })).filter(take=>take.events.length);
  }
  function sightPhrase(level, seed){
    const rng=mulberry32(seed);
    const pool=level==='confident'?['Do','Re','Mi','Fa','Sol','La','Sol3','Do3']:['Do','Re','Mi','Fa','Sol'];
    const durs=level==='reading'?['q','h']:level==='rhythm'||level==='confident'?['q','e']:['q'];
    const count=level==='confident'?8:level==='reading'?6:4;
    const notes=[];
    for(let i=0;i<count;i++){
      if((level==='rhythm'||level==='confident') && i===2){
        notes.push({rest:true, dur:'q', right:[], left:[]});
        continue;
      }
      const name=pool[Math.floor(rng()*pool.length)];
      const dur=durs[Math.floor(rng()*durs.length)];
      const left=String(name).endsWith('3');
      notes.push({right:left?[]:[name], left:left?[name]:[], dur, rest:false});
    }
    return notes;
  }
  function practiceMinutes(log, fromDay, toDay){
    if(!log || typeof log!=='object') return 0;
    let ms=0;
    Object.entries(log).forEach(([day, value])=>{
      if(typeof day!=='string' || day<fromDay || day>toDay) return;
      const amount=Number(value && value.ms!=null ? value.ms : value);
      if(Number.isFinite(amount) && amount>0) ms+=amount;
    });
    return Math.floor(ms/60000);
  }
  function sanitizeIdList(list, limit){
    if(!Array.isArray(list)) return [];
    const out=[];
    list.forEach(id=>{
      if(typeof id==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)?$/.test(id) && !out.includes(id)) out.push(id);
    });
    return out.slice(0, limit);
  }
  function sanitizeUserSongs(list){
    if(!Array.isArray(list)) return [];
    const grades=['fácil','medio','avanzado'];
    const out=[];
    list.slice(0, 40).forEach(song=>{
      if(!song || typeof song!=='object' || !/^u[a-z0-9]+$/.test(String(song.id||''))) return;
      const notes=normalizeScore(song.notes).filter(step=>{
        if(step.rest) return true;
        const pitches=stepPitches(step);
        return pitches.length>0 && pitches.every(name=>FREQ[name]);
      }).slice(0, 128);
      if(!notes.length) return;
      const title=String(song.title||'Mi canción').replace(/[<>]/g,'').trim().slice(0, 80)||'Mi canción';
      out.push({id:song.id, title, notes, meter:Math.min(6, Math.max(2, Math.round(Number(song.meter)||4))), grade:grades.includes(song.grade)?song.grade:'fácil', genre:'propia', emoji:'📄'});
    });
    return out;
  }
  const SONG_GENRE={
    s1:'original', s2:'original', s3:'original', s4:'original',
    birthday:'tradicional', twinkle:'tradicional', frere:'tradicional', mary:'tradicional', london:'tradicional', macdonald:'tradicional', saints:'tradicional', jingle:'tradicional',
    ode:'clásica', aura:'clásica', minuet:'clásica', canon:'clásica'
  };
  function songGenre(song){
    if(!song) return 'tradicional';
    if(song.genre==='propia'||song.genre==='original'||song.genre==='tradicional'||song.genre==='clásica') return song.genre;
    return SONG_GENRE[song.id]||'tradicional';
  }
  function songHand(song){
    if(!song) return 'right';
    if(song.fixedHand==='left'||song.fixedHand==='right'||song.fixedHand==='both') return song.fixedHand;
    let left=false, right=false;
    normalizeScore(song.notes).forEach(step=>{
      if(step.left.length) left=true;
      if(step.right.length) right=true;
    });
    if(left&&right) return 'both';
    if(left) return 'left';
    return 'right';
  }
  const KEYBOARD_NOTES=['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do','Re','Mi','Fa','Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'];
  const HAND_WINDOWS=[
    {id:'c', notes:['Do','Re','Mi','Fa','Sol']},
    {id:'f', notes:['Fa','Sol','La','Si','Do5']},
    {id:'g', notes:['Sol','La','Si','Do5','Re5']},
    {id:'c5', notes:['Do5','Re5','Mi5','Fa5','Sol5']},
    {id:'bass', notes:['Do3','Re3','Mi3','Fa3','Sol3']}
  ];
  function windowFor(note, pool){
    if(String(note).endsWith('3')) return HAND_WINDOWS[4];
    const candidates=HAND_WINDOWS.slice(0,4).filter(item=>item.notes.includes(note));
    if(!candidates.length) return HAND_WINDOWS[0];
    let best=candidates[0], score=-1;
    candidates.forEach(item=>{
      const overlap=item.notes.filter(name=>pool.includes(name)).length;
      const rank=overlap*10+(item.notes[0]===note?3:0);
      if(rank>score){score=rank; best=item;}
    });
    return best;
  }
  function placementFrame(notes, fixedHand, anchor, handAnchors){
    const score=normalizeScore(notes);
    const hands=songHand({notes:score, fixedHand});
    const pool=[];
    const rightPool=[];
    const leftPool=[];
    score.forEach(step=>{
      stepPitches(step).forEach(name=>{if(FREQ[name]&&!pool.includes(name)) pool.push(name);});
      (step.right||[]).forEach(name=>{if(FREQ[name]&&!rightPool.includes(name)) rightPool.push(name);});
      (step.left||[]).forEach(name=>{if(FREQ[name]&&!leftPool.includes(name)) leftPool.push(name);});
    });
    const firstStep=score.find(step=>focusedPitches(step, hands).length)||score.find(step=>stepPitches(step).length);
    const first=firstStep?(focusedPitches(firstStep, hands)[0]||leadPitch(firstStep)):'Do';
    const anchors=handAnchors&&typeof handAnchors==='object'?handAnchors:{};
    let highlightLeft=first;
    let highlightRight=first;
    // `handAnchors` is preferred because it can target each hand independently.
    if(anchors.left&&FREQ[anchors.left]) highlightLeft=anchors.left;
    if(anchors.right&&FREQ[anchors.right]) highlightRight=anchors.right;
    // Fallback to `anchor` for older callers.
    if(anchor){
      if(typeof anchor==='object'){
        if(anchor.left&&FREQ[anchor.left]) highlightLeft=anchor.left;
        if(anchor.right&&FREQ[anchor.right]) highlightRight=anchor.right;
      }else if(FREQ[anchor]){
        highlightLeft=highlightRight=anchor;
      }
    }
    const useRight=hands!=='left';
    const useLeft=hands!=='right';
    const rightNote=rightPool.includes(highlightRight)?highlightRight:(rightPool[0]||'');
    const leftNote=leftPool.includes(highlightLeft)?highlightLeft:(leftPool[0]||'');
    const right=useRight&&rightNote?windowFor(rightNote, rightPool):null;
    const left=useLeft&&leftNote?windowFor(leftNote, leftPool):null;
    const used=[];
    [right,left].forEach(item=>{if(item) item.notes.forEach(name=>{if(!used.includes(name)) used.push(name);});});
    const highlights=[highlightRight, highlightLeft].filter(name=>name&&FREQ[name]);
    highlights.forEach(name=>{if(!used.includes(name)) used.push(name);});
    let indexes=used.map(name=>KEYBOARD_NOTES.indexOf(name)).filter(index=>index>=0);
    if(!indexes.length) indexes=[KEYBOARD_NOTES.indexOf('Do')];
    let lo=Math.min.apply(null, indexes);
    let hi=Math.max.apply(null, indexes);
    const middle=KEYBOARD_NOTES.indexOf('Do');
    if(middle-lo<=6 && hi-middle<=6){lo=Math.min(lo, middle); hi=Math.max(hi, middle);}
    lo=Math.max(0, lo-1);
    hi=Math.min(KEYBOARD_NOTES.length-1, hi+1);
    while(hi-lo<7 && (lo>0||hi<KEYBOARD_NOTES.length-1)){
      if(lo>0) lo--;
      if(hi-lo<7 && hi<KEYBOARD_NOTES.length-1) hi++;
    }
    const fingers=item=>item?item.notes.map((name,index)=>({name, finger:item===left?5-index:index+1})):null;
    const firstShown=FREQ[highlightRight]?highlightRight:(FREQ[highlightLeft]?highlightLeft:'Do');
    return {hands, first:firstShown, keys:KEYBOARD_NOTES.slice(lo, hi+1), right:fingers(right), left:fingers(left)};
  }
  function lessonOpen(lesson, lessons, progress){
    const saved=progress&&typeof progress==='object'?progress:{};
    const completed=saved.completed&&typeof saved.completed==='object'?saved.completed:{};
    const list=Array.isArray(lessons)?lessons:LESSONS;
    if(!lesson||!lesson.id) return false;
    if(completed[lesson.id]) return true;
    const index=list.findIndex(item=>item&&item.id===lesson.id);
    const startId=placementStart(saved.placement&&saved.placement.level);
    const startIndex=list.findIndex(item=>item&&item.id===startId);
    const skipped=id=>{
      const at=list.findIndex(item=>item&&item.id===id);
      return startIndex>0&&at>=0&&at<startIndex;
    };
    if(skipped(lesson.id)) return true;
    const prevId=lesson.after||(index>0&&list[index-1]?list[index-1].id:'');
    if(prevId&&!completed[prevId]&&!skipped(prevId)) return false;
    if(list.some((item,i)=>i>index&&item&&completed[item.id])) return true;
    const need=Math.min(3, Math.max(1, Math.round(Number(lesson.minStars)||1)));
    if(!prevId) return true;
    const row=completed[prevId];
    const stars=row&&typeof row==='object'&&row.stars!=null?Number(row.stars):(row?2:(skipped(prevId)?2:0));
    return stars>=need;
  }
  function filterSongs(songs, opts){
    const options=opts||{};
    const query=String(options.query||'').trim().toLowerCase();
    const favs=Array.isArray(options.favourites)?options.favourites:[];
    return (songs||[]).filter(song=>{
      if(!song) return false;
      if(query){
        const hay=(String(song.title||'')+' '+String(song.desc||'')).toLowerCase();
        if(!hay.includes(query)) return false;
      }
      if(options.grade && (song.grade||'fácil')!==options.grade) return false;
      if(options.genre && songGenre(song)!==options.genre) return false;
      if(options.hand && songHand(song)!==options.hand) return false;
      if(options.favOnly && !favs.includes(song.id)) return false;
      return true;
    });
  }
  const WHITE=[0,2,4,5,7,9,11];
  const SOLFEGE=['Do','Re','Mi','Fa','Sol','La','Si'];
  function nameFromMidi(note){
    const pc=note%12, oct=Math.floor(note/12)-1, idx=WHITE.indexOf(pc);
    if(idx<0) return '';
    if(oct===3) return SOLFEGE[idx]+'3';
    if(oct===4) return SOLFEGE[idx];
    if(oct===5) return SOLFEGE[idx]+'5';
    return '';
  }
  function quantizeDur(value){
    const options=[['e',0.5],['q',1],['h',2],['t',3],['w',4]];
    let best='q', dist=99;
    options.forEach(pair=>{
      const gap=Math.abs(pair[1]-value);
      if(gap<dist){dist=gap; best=pair[0];}
    });
    return best;
  }
  function fitDown(value){
    const options=[['w',4],['t',3],['h',2],['q',1],['e',0.5]];
    const hit=options.find(pair=>pair[1]<=value+0.05);
    return hit?hit[0]:'';
  }
  function stepsFromGroups(groups){
    const playable=(groups||[]).filter(group=>group&&group.items&&group.items.length).slice().sort((a,b)=>a.beat-b.beat);
    const notes=[];
    let written=0;
    playable.forEach((group,index)=>{
      const onset=group.beat;
      const gap=onset-written;
      if(gap>=0.25){
        // Fill the whole silence with one-or-more rests so later onsets don't drift.
        let remaining=gap;
        while(remaining>=0.25 && notes.length<120){
          const restDur=fitDown(remaining);
          if(!restDur) break;
          notes.push({rest:true, dur:restDur, right:[], left:[]});
          written+=beats(restDur);
          const next=onset-written;
          if(next>=remaining-0.001) break;
          remaining=next;
        }
      }
      const right=[], left=[];
      let raw=0.25;
      group.items.forEach(item=>{
        raw=Math.max(raw, item.dur||0.25);
        const bag=item.hand==='left'?left:right;
        if(!bag.includes(item.name)) bag.push(item.name);
      });
      if(!right.length&&!left.length) return;
      const next=playable[index+1];
      const untilNext=next?Math.max(0.25, next.beat-onset):raw;
      const stepDur=fitDown(Math.min(raw, untilNext))||'e';
      notes.push({right, left, dur:stepDur, rest:false});
      written=onset+beats(stepDur);
    });
    return notes.slice(0, 128);
  }
  function readVLQ(bytes, index){
    let value=0, i=index, guard=0;
    while(i<bytes.length && guard++<4){
      const byte=bytes[i++];
      value=(value<<7)|(byte&0x7f);
      if((byte&0x80)===0) break;
    }
    return {value, i};
  }
  function parseMidi(input){
    const bytes=input instanceof Uint8Array ? input : new Uint8Array(input||[]);
    if(bytes.length<22) return {ok:false, error:'corto'};
    if(String.fromCharCode(bytes[0],bytes[1],bytes[2],bytes[3])!=='MThd') return {ok:false, error:'formato'};
    const format=(bytes[8]<<8)|bytes[9];
    const tracks=(bytes[10]<<8)|bytes[11];
    const division=(bytes[12]<<8)|bytes[13];
    if(format>1 || division<=0 || division>=0x8000) return {ok:false, error:'formato'};
    let i=14;
    const events=[];
    let title='', meter=4;
    for(let track=0; track<tracks && i+8<=bytes.length; track++){
      if(String.fromCharCode(bytes[i],bytes[i+1],bytes[i+2],bytes[i+3])!=='MTrk') break;
      const length=(bytes[i+4]<<24)|(bytes[i+5]<<16)|(bytes[i+6]<<8)|bytes[i+7];
      i+=8;
      const end=Math.min(bytes.length, i+length);
      let tick=0, status=0;
      const open=new Map();
      while(i<end){
        const delta=readVLQ(bytes, i);
        i=delta.i;
        tick+=delta.value;
        if(i>=end) break;
        let byte=bytes[i];
        if(byte<0x80){
          if(!status) break;
          byte=status;
        }else{
          status=byte;
          i++;
        }
        const kind=byte&0xf0;
        if(kind===0x90 || kind===0x80){
          const note=bytes[i++], vel=bytes[i++];
          const key=(byte&0x0f)+':'+note;
          if(kind===0x90 && vel>0) open.set(key, tick);
          else if(open.has(key)){
            events.push({start:open.get(key), dur:Math.max(1, tick-open.get(key)), note});
            open.delete(key);
          }
        }else if(kind===0xc0 || kind===0xd0) i+=1;
        else if(kind===0xa0 || kind===0xb0 || kind===0xe0) i+=2;
        else if(byte===0xff){
          const type=bytes[i++];
          const size=readVLQ(bytes, i);
          i=size.i;
          const data=bytes.slice(i, i+size.value);
          i+=size.value;
          status=0;
          if(type===0x03 && !title) title=String.fromCharCode.apply(null, data).replace(/\u0000/g,'').trim();
          if(type===0x58 && data.length) meter=Math.min(6, Math.max(2, data[0]||4));
          if(type===0x2f) break;
        }else if((byte&0xf0)===0xf0){
          status=0;
          const size=readVLQ(bytes, i);
          i=size.i+size.value;
        }else break;
      }
      i=end;
    }
    events.sort((a,b)=>a.start-b.start||a.note-b.note);
    const groups=[];
    events.forEach(event=>{
      const name=nameFromMidi(event.note);
      if(!name || !FREQ[name]) return;
      const beat=event.start/division;
      const item={name, dur:Math.max(0.25, event.dur/division), hand:event.note<60?'left':'right'};
      const last=groups[groups.length-1];
      if(last && Math.abs(last.beat-beat)<0.12) last.items.push(item);
      else groups.push({beat, items:[item]});
    });
    const notes=stepsFromGroups(groups);
    if(!notes.length) return {ok:false, error:'notas'};
    return {ok:true, title:title.slice(0,80), meter, notes};
  }
  function xmlName(step, octave){
    const map={C:'Do', D:'Re', E:'Mi', F:'Fa', G:'Sol', A:'La', B:'Si'};
    const base=map[step];
    if(!base) return '';
    if(octave===3) return base+'3';
    if(octave===4) return base;
    if(octave===5) return base+'5';
    return '';
  }
  function parseMusicXml(text){
    const src=String(text||'');
    if(!/<note[\s>]/i.test(src)) return {ok:false, error:'formato'};
    const titleMatch=src.match(/<work-title>([^<]*)<\/work-title>/i)||src.match(/<movement-title>([^<]*)<\/movement-title>/i);
    const title=titleMatch?titleMatch[1].replace(/&amp;/g,'&').trim():'';
    const beatsMatch=src.match(/<beats>(\d+)<\/beats>/i);
    const meter=beatsMatch?Math.min(6, Math.max(2, Number(beatsMatch[1])||4)):4;
    const tokens=src.match(/<divisions>\s*\d+\s*<\/divisions>|<part\b(?!-)[^>]*>|<\/part>|<backup\b[\s\S]*?<\/backup>|<forward\b[\s\S]*?<\/forward>|<note\b[\s\S]*?<\/note>/gi)||[];
    let divisions=1, beat=0, pending=null, partIndex=0;
    const groups=[];
    const push=()=>{
      if(!pending) return;
      if(pending.rest) groups.push({beat:pending.beat, items:[], rest:pending.dur});
      else if(pending.items.length) groups.push(pending);
      pending=null;
    };
    tokens.forEach(token=>{
      const div=token.match(/<divisions>\s*(\d+)/i);
      if(div && !/^<note/i.test(token)){
        divisions=Math.max(1, Number(div[1])||1);
        return;
      }
      if(/^<part\b(?!-)/i.test(token)){
        push();
        pending=null;
        partIndex+=1;
        beat=0;
        return;
      }
      const backupDur=token.match(/<backup\b[\s\S]*?<duration>\s*(\d+)\s*<\/duration>/i);
      if(backupDur){
        push();
        beat=Math.max(0, beat-Number(backupDur[1]||0)/divisions);
        return;
      }
      const forwardDur=token.match(/<forward\b[\s\S]*?<duration>\s*(\d+)\s*<\/duration>/i);
      if(forwardDur){
        push();
        beat+=Number(forwardDur[1]||0)/divisions;
        return;
      }
      if(!/^<note\b/i.test(token)) return;
      if(/<grace[\s/>]/i.test(token) || !/<duration>\s*\d+/i.test(token)) return;
      const isChord=/<chord\s*\/?>/i.test(token);
      const isRest=/<rest[\s/>]/i.test(token);
      const raw=Number((token.match(/<duration>\s*(\d+)/i)||[])[1]);
      const length=raw/divisions;
      if(!isChord){
        push();
        pending={beat, items:[], rest:isRest, dur:length};
        beat+=length;
      }
      if(!pending || isRest) return;
      const alter=Number((token.match(/<alter>\s*(-?\d+)/i)||[])[1]||0);
      const step=(token.match(/<step>\s*([A-G])/i)||[])[1];
      const octave=Number((token.match(/<octave>\s*(\d+)/i)||[])[1]||4);
      const staff=Number((token.match(/<staff>\s*(\d+)/i)||[])[1]||0);
      if(!step || alter) return;
      const name=xmlName(step, octave);
      if(!name || !FREQ[name]) return;
      pending.rest=false;
      pending.dur=Math.max(pending.dur||0, length);
      pending.items.push({name, dur:length, hand:staff===2||(!staff && (partIndex>=2||octave<4))?'left':'right'});
    });
    push();

    // Merge notes that land on the same beat (common for two-hand piano MusicXML and grace-note timing).
    const itemGroups=groups.filter(group=>group.items && group.items.length);
    const merged=[];
    itemGroups.forEach(group=>{
      const match=merged.find(m=>Math.abs(m.beat-group.beat)<1e-6);
      if(match) match.items=match.items.concat(group.items);
      else merged.push({beat:group.beat, items:group.items.slice()});
    });
    merged.sort((a,b)=>a.beat-b.beat);

    const notes=stepsFromGroups(merged);
    if(!notes.length) return {ok:false, error:'notas'};
    return {ok:true, title:title.slice(0,80), meter, notes};
  }
  function sanitizeViews(views){
    const out={};
    if(!views||typeof views!=='object') return out;
    for(const [id, mode] of Object.entries(views)){
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)?$/.test(id)) continue;
      if(mode==='fall'||mode==='staff') out[id]=mode;
    }
    return out;
  }
  function upcomingWindow(notes, index, expectedBeat, loopStart, loopEnd, limitBeats){
    const out=[];
    if(!Array.isArray(notes)||!notes.length) return out;
    let beat=Number(expectedBeat);
    if(!Number.isFinite(beat)) beat=0;
    let i=Math.max(0, index|0);
    const looping=loopStart>=0&&loopEnd>loopStart;
    const limit=beat+(Number(limitBeats)>0?Number(limitBeats):8);
    let guard=0;
    while(beat<limit&&guard++<100){
      if(i<0||i>=notes.length) break;
      const dur=beats(notes[i].dur);
      if(!dur) break;
      out.push({index:i, beat, dur, current:out.length===0});
      beat+=dur;
      i++;
      if(looping&&i>=loopEnd) i=loopStart;
      if(!looping&&i>=notes.length) break;
    }
    return out;
  }
  function sanitizeReview(log){
    const out={};
    if(!log||typeof log!=='object') return out;
    for(const [note, row] of Object.entries(log)){
      if(!FREQ[note]||!row||typeof row!=='object') continue;
      out[note]={interval:Math.max(0, Math.min(30, Math.floor(Number(row.interval)||0))), due: dateOk(row.due)?row.due:''};
    }
    return out;
  }
  function weekReport(progress, today){
    const saved=progress&&typeof progress==='object'?progress:{};
    const end=dateOk(today)?today:'2026-01-01';
    const start=addDays(end, -6);
    const days=[];
    for(let i=0;i<7;i++) days.push(addDays(start, i));
    const log=saved.practiceLog&&typeof saved.practiceLog==='object'?saved.practiceLog:{};
    let ms=0;
    days.forEach(day=>{
      const value=log[day];
      const amount=Number(value&&value.ms!=null?value.ms:value);
      if(Number.isFinite(amount)&&amount>0) ms+=amount;
    });
    let sessions=0, accuracySum=0, accuracyCount=0;
    const savedDays=saved.sessionDays&&typeof saved.sessionDays==='object'?saved.sessionDays:null;
    if(savedDays){
      days.forEach(day=>{
        const row=savedDays[day];
        if(!row||typeof row!=='object') return;
        const count=Number(row.sessions);
        if(Number.isFinite(count)&&count>0) sessions+=count;
        const sum=Number(row.accuracySum);
        const counted=Number(row.accuracyCount);
        if(Number.isFinite(sum)&&Number.isFinite(counted)&&counted>0){
          accuracySum+=sum;
          accuracyCount+=counted;
        }
      });
    }else{
      (Array.isArray(saved.sessionHistory)?saved.sessionHistory:[]).forEach(row=>{
        if(!row||!days.includes(row.date)) return;
        sessions+=1;
        if(finiteNumber(row.accuracy)){
          accuracySum+=row.accuracy;
          accuracyCount+=1;
        }
      });
    }
    return {
      start,
      end,
      minutes:Math.floor(ms/60000),
      sessions,
      accuracy:accuracyCount?Math.round(accuracySum/accuracyCount):null
    };
  }
  function addDays(iso, days){
    const [y,m,d]=String(iso||'').split('-').map(Number);
    const dt=new Date(y||2026, (m||1)-1, d||1);
    dt.setDate(dt.getDate()+days);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  }
  function coachDrill(progress){
    const saved=progress&&typeof progress==='object'?progress:{};
    const missed=Object.entries(saved.missedNotes||{})
      .filter(([name,count])=>FREQ[name]&&Number(count)>=3)
      .sort((a,b)=>Number(b[1])-Number(a[1]));
    if(missed.length) return {id:'notes', minutes:5, notes:missed.slice(0,3).map(([name])=>name)};
    const recent=(Array.isArray(saved.sessionHistory)?saved.sessionHistory:[]).slice(-12);
    const average=id=>{
      const rows=recent.filter(row=>row&&row.id===id&&finiteNumber(row.accuracy));
      if(!rows.length) return null;
      return rows.reduce((sum,row)=>sum+row.accuracy,0)/rows.length;
    };
    if(average('hands')!=null&&average('hands')<70) return {id:'hands', minutes:5, notes:[]};
    if(average('rhythm')!=null&&average('rhythm')<70) return {id:'rhythm', minutes:5, notes:[]};
    if(average('sight')!=null&&average('sight')<70) return {id:'sight', minutes:5, notes:[]};
    return {id:'scale', minutes:5, notes:['Do','Re','Mi','Fa','Sol']};
  }
  function planSlices(minutes){
    const goal=Number(minutes)||10;
    if(goal<=5) return {warm:1, skill:1, song:2, review:1};
    if(goal<=10) return {warm:2, skill:3, song:3, review:2};
    return {warm:3, skill:4, song:5, review:3};
  }
  const PLACEMENT_START={beginner:'l1', reading:'l9', rhythm:'l10', confident:'l11'};
  function placementStart(level){
    return PLACEMENT_START[level]||'l1';
  }
  function nextPlanIndex(lessons, progress, premium){
    const list=Array.isArray(lessons)?lessons:[];
    const completed=progress&&progress.completed&&typeof progress.completed==='object'?progress.completed:{};
    const startId=placementStart(progress&&progress.placement&&progress.placement.level);
    let start=list.findIndex(item=>item&&item.id===startId);
    if(start<0) start=0;
    const locked=lesson=>!!(lesson&&lesson.unit>1&&!lesson.free&&!premium);
    for(let i=start;i<list.length;i++){
      if(!list[i]||locked(list[i])||completed[list[i].id]) continue;
      return i;
    }
    for(let i=list.length-1;i>=start;i--){
      if(list[i]&&!locked(list[i])) return i;
    }
    return start;
  }
  function placedBefore(lessonId, lessons, progress){
    const list=Array.isArray(lessons)?lessons:LESSONS;
    const saved=progress&&typeof progress==='object'?progress:{};
    const startId=placementStart(saved.placement&&saved.placement.level);
    const start=list.findIndex(item=>item&&item.id===startId);
    const index=list.findIndex(item=>item&&item.id===lessonId);
    return start>0&&index>=0&&index<start;
  }
  function suggestLevel(input){
    const reading=input.reading;
    const scale=Number(input.scaleMistakes)||0;
    const tries=Number(input.rhythmTries)||0;
    const onTime=Number(input.rhythmOnTime)||0;
    const rhythm=tries?onTime/tries:0;
    const readMisses=Number(input.readMisses)||0;
    const readSkill=reading==='yes'&&readMisses>1?'bit':reading;
    if(readSkill==='no'||scale>2) return 'beginner';
    if(readSkill==='yes'&&scale===0&&rhythm>=0.6) return 'confident';
    if(tries&&rhythm<0.5) return 'rhythm';
    return 'reading';
  }
  function reviewDue(log, today){
    return Object.entries(log||{}).filter(([,row])=>row && (!row.due || row.due<=today)).map(([note])=>note);
  }
  function scheduleReview(row, today, correct){
    const prev=row&&row.interval||0;
    const interval=correct ? (prev<1?1:prev<3?3:7) : 0;
    return {interval, due: addDays(today, interval)};
  }
  const GOAL_SONGS={
    pop:['jingle','macdonald','saints','birthday'],
    classical:['ode','minuet','canon','aura'],
    reading:['twinkle','frere','london','mary'],
    fun:['twinkle','mary','frere','jingle']
  };

  function q(name){return {right:[name], dur:'q'};}
  function n(name, dur){return {right:[name], dur};}
  function rest(dur){return {rest:true, dur};}
  function chord(name, pitches, dur){return {right:pitches, dur:dur||'q', chord:name};}
  function seq(spec){
    return spec.trim().split(/\s+/).filter(Boolean).map(token=>{
      const bits=token.split(':');
      const name=bits[0];
      const dur=bits[1]||'q';
      if(name==='R') return rest(dur);
      if(name.charAt(0)==='+') return {left:[name.slice(1)], dur};
      return n(name, dur);
    });
  }

  const LESSONS = [
    {id:'l1',unit:1,title:'Conoce el piano',subtitle:'Las teclas blancas',emoji:'🎹',notes:['Do','Re','Mi','Do'],xp:50,tip:'Comienza por la tecla Do; la tecla se ilumina cuando aciertas.'},
    {id:'l2',unit:1,title:'Tus primeras notas',subtitle:'Do, Re y Mi',emoji:'♫',notes:['Do','Re','Mi','Mi','Re','Do'],xp:60,tip:'Toca cada nota en el orden indicado.'},
    {id:'l3',unit:1,title:'Encuentra el Do',subtitle:'Aprende a orientarte',emoji:'🎼',notes:['Do','Sol','Do','Mi','Do','Do'],xp:70,tip:'El Do está justo antes de dos teclas negras.'},
    {id:'l4',unit:1,title:'El primer ritmo',subtitle:'Practica una secuencia',emoji:'🥁',notes:['Do','Do','Re','Re','Mi','Re','Do'],xp:80,tip:'Primero la precisión; el ritmo exacto llegará más adelante.'},
    {id:'l5',unit:1,title:'Tu primera melodía',subtitle:'¡Completa la unidad!',emoji:'⭐',notes:['Do','Re','Mi','Sol','Mi','Re','Do','Do'],xp:100,tip:'Junta todo lo que ya has practicado.'},
    {id:'l6',unit:2,after:'l5',minStars:2,title:'Mano derecha',subtitle:'Nuevas combinaciones',emoji:'✋',challengeIntro:'Nuevo reto: más notas con la mano derecha.',notes:['Mi','Fa','Sol','La','Sol','Fa','Mi'],xp:120,tip:'Un paso más: practica usando varios dedos.'},
    {id:'l7',unit:2,after:'l6',title:'Melodías intermedias',subtitle:'Más notas, más música',emoji:'🎶',notes:['Do','Mi','Sol','La','Sol','Mi','Re','Do'],xp:135,tip:'Escucha cada nota y tócalas en orden.'},
    {id:'l8',unit:2,after:'l7',title:'Concierto Sonata',subtitle:'Reto de fin de unidad',emoji:'🏆',notes:['Do','Re','Mi','Fa','Sol','La','Sol','Fa','Mi','Re','Do'],xp:160,tip:'Tu concierto final de esta primera versión.'},
    {id:'l9',unit:3,after:'l8',minStars:2,title:'Leer en el pentagrama',subtitle:'Do, Mi y Sol',emoji:'🎼',challengeIntro:'Nuevo reto: leer en el pentagrama.',notes:['Do','Mi','Sol','Fa','Re','Sol','Mi','Do'],xp:80,tip:'Mira el pentagrama: el Do central va en la línea adicional de abajo.'},
    {id:'l10',unit:3,after:'l9',minStars:2,title:'Figuras de ritmo',subtitle:'Negra, blanca, redonda y corchea',emoji:'🥁',meter:4,rhythm:true,challengeIntro:'Nuevo reto: figuras de ritmo.',notes:[
      n('Do','q'), n('Do','h'), n('Do','w'), n('Mi','e'), n('Mi','e'), rest('q'), n('Sol','q'), n('Do','h')
    ],xp:90,tip:'La negra vale un pulso, la blanca dos, la redonda cuatro y la corchea medio pulso.'},
    {id:'l11',unit:3,after:'l10',title:'Posición de Do',subtitle:'Cinco dedos, de Do a Sol',emoji:'🤚',challengeIntro:'Nuevo reto: cinco dedos y un registro más amplio.',notes:[
      n('Do','q'), n('Re','q'), n('Mi','q'), n('Fa','q'), n('Sol','h'), n('Fa','q'), n('Mi','q'), n('Re','q'), n('Do','h')
    ],xp:90,tip:'Pulgar derecho en Do central. Los dedos 1 a 5 cubren Do, Re, Mi, Fa y Sol.'},
    {id:'l12',unit:3,after:'l11',title:'Posición de Sol',subtitle:'De Sol a Re agudo',emoji:'✋',notes:[
      n('Sol','q'), n('La','q'), n('Si','q'), n('Do5','q'), n('Re5','h'), n('Do5','q'), n('Si','q'), n('La','q'), n('Sol','h')
    ],xp:100,tip:'Mueve la mano: ahora el pulgar derecho va en Sol.'},
    {id:'l13',unit:3,after:'l12',minStars:2,fixedHand:'left',title:'Mano izquierda',subtitle:'Clave de fa, de Do grave a Sol grave',emoji:'🤚',challengeIntro:'Nuevo reto: la mano izquierda sola.',notes:[
      {left:['Do3'],dur:'q'}, {left:['Re3'],dur:'q'}, {left:['Mi3'],dur:'q'}, {left:['Fa3'],dur:'q'}, {left:['Sol3'],dur:'h'},
      {left:['Fa3'],dur:'q'}, {left:['Mi3'],dur:'q'}, {left:['Re3'],dur:'q'}, {left:['Do3'],dur:'h'}
    ],xp:100,tip:'En la clave de fa el pulgar izquierdo va en Sol grave, a la derecha de esa mano.'},
    {id:'l14',unit:3,after:'l13',minStars:2,fixedHand:'both',title:'Las dos manos',subtitle:'Pentagrama grande',emoji:'🙌',challengeIntro:'Nuevo reto: las dos manos, primero por turnos.',notes:[
      n('Do','q'), {left:['Do3'],dur:'q'}, n('Mi','q'), {left:['Mi3'],dur:'q'}, n('Sol','h'), {left:['Sol3'],dur:'h'},
      {right:['Do','Mi','Sol'], left:['Do3'], dur:'h', chord:'Do'},
      {right:['Sol','Si','Re5'], left:['Sol3'], dur:'h', chord:'Sol'}
    ],xp:120,tip:'Arriba, clave de sol. Abajo, clave de fa. Cuando suenan juntas, toca las dos manos.'},
    {id:'l15',unit:3,after:'l14',minStars:2,fixedHand:'right',title:'Acordes de Do, Fa, Sol y Lam',subtitle:'Tres notas a la vez',emoji:'🎹',chord:true,challengeIntro:'Nuevo reto: tres notas a la vez.',notes:[
      chord('Do',['Do','Mi','Sol'],'h'), chord('Fa',['Fa','La','Do5'],'h'), chord('Sol',['Sol','Si','Re5'],'h'), chord('Lam',['La','Do5','Mi5'],'h'),
      chord('Do',['Do','Mi','Sol'],'q'), chord('Fa',['Fa','La','Do5'],'q'), chord('Sol',['Sol','Si','Re5'],'q'), chord('Do',['Do','Mi','Sol'],'h')
    ],xp:120,tip:'En la pantalla, el teclado y el MIDI toca las tres notas. Con el micrófono basta la más grave: esa detección es aproximada.'},
    {id:'l16',unit:3,after:'l15',minStars:2,fixedHand:'both',title:'Dos ritmos',subtitle:'Las manos ya no van a la vez',emoji:'🙌',challengeIntro:'Nuevo reto: las dos manos con ritmos distintos.',notes:[
      n('Do','e'), n('Re','e'), {left:['Do3'],dur:'q'},
      n('Mi','e'), n('Fa','e'), {left:['Sol3'],dur:'q'},
      {right:['Sol'], left:['Do3'], dur:'q'},
      {right:['Mi'], left:['Sol3'], dur:'q'},
      n('Re','e'), n('Mi','e'), {left:['Fa3'],dur:'q'},
      {right:['Do'], left:['Do3'], dur:'h'}
    ],xp:140,tip:'La derecha va en corcheas y la izquierda en negras. Al final suenan juntas.'},
    {id:'l17',unit:3,after:'l16',minStars:2,fixedHand:'right',hints:false,keepTime:true,tempo:112,title:'Sin la guía',subtitle:'Más rápido y a tiempo',emoji:'⏱️',challengeIntro:'Nuevo reto: más rápido y sin la guía de los dedos.',notes:[
      n('Do','e'), n('Mi','e'), n('Sol','e'), n('Mi','e'),
      n('Fa','q'), n('Re','q'),
      n('Sol','e'), n('La','e'), n('Sol','q'),
      n('Mi','q'), n('Re','e'), n('Do','e'), n('Do','h')
    ],xp:150,tip:'El pentagrama sigue ahí. Los dedos ya no se encienden y el pulso cuenta.'}
  ];

  const SONGS = [
    {id:'s1',title:'Paseo de Do',emoji:'🌿',desc:'Melodía original · Fácil',premium:false,grade:'fácil',notes:['Do','Re','Mi','Sol','Mi','Re','Do']},
    {id:'s2',title:'Brisa azul',emoji:'☁️',desc:'Melodía original · Fácil',premium:false,grade:'fácil',notes:['Mi','Sol','La','Sol','Mi','Re','Do']},
    {id:'birthday',title:'Cumpleaños feliz',emoji:'🎂',desc:'Melodía tradicional · Fácil · Letras G A B C D E F',premium:false,grade:'fácil',notes:['Sol','Sol','La','Sol','Do5','Si','Sol','Sol','La','Sol','Re5','Do5','Sol','Sol','Sol5','Mi5','Do5','Si','La','Fa5','Fa5','Mi5','Do5','Re5','Do5'],keyboard:'birthday'},
    {id:'s3',title:'Camino al sol',emoji:'🌅',desc:'Melodía original · Intermedio',premium:true,grade:'medio',notes:['Do','Mi','Fa','Sol','La','Do5','La','Sol','Mi']},
    {id:'s4',title:'Estrellas Sonata',emoji:'✨',desc:'Melodía original · Intermedio',premium:true,grade:'medio',notes:['Sol','La','Si','Do5','Si','La','Sol','Mi','Do']},
    {id:'ode',title:'Himno de la alegría',emoji:'🎶',desc:'Fácil · Beethoven',premium:false,grade:'fácil',meter:4,notes:[
      n('Mi','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Sol','q'),n('Fa','q'),n('Mi','q'),n('Re','q'),
      n('Do','q'),n('Do','q'),n('Re','q'),n('Mi','q'), n('Mi','q'),n('Re','q'),n('Re','h'),
      n('Mi','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Sol','q'),n('Fa','q'),n('Mi','q'),n('Re','q'),
      n('Do','q'),n('Do','q'),n('Re','q'),n('Mi','q'), n('Re','q'),n('Do','q'),n('Do','h')
    ]},
    {id:'twinkle',title:'Estrellita',emoji:'⭐',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Do','q'),n('Do','q'),n('Sol','q'),n('Sol','q'), n('La','q'),n('La','q'),n('Sol','h'),
      n('Fa','q'),n('Fa','q'),n('Mi','q'),n('Mi','q'), n('Re','q'),n('Re','q'),n('Do','h'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Fa','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Fa','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Do','q'),n('Do','q'),n('Sol','q'),n('Sol','q'), n('La','q'),n('La','q'),n('Sol','h'),
      n('Fa','q'),n('Fa','q'),n('Mi','q'),n('Mi','q'), n('Re','q'),n('Re','q'),n('Do','h')
    ]},
    {id:'frere',title:'Frère Jacques',emoji:'🔔',desc:'Fácil · ronda francesa',premium:false,grade:'fácil',notes:[
      n('Do','q'),n('Re','q'),n('Mi','q'),n('Do','q'), n('Do','q'),n('Re','q'),n('Mi','q'),n('Do','q'),
      n('Mi','q'),n('Fa','q'),n('Sol','h'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Sol','e'),n('La','e'),n('Sol','e'),n('Fa','e'),n('Mi','q'),n('Do','q'),
      n('Sol','e'),n('La','e'),n('Sol','e'),n('Fa','e'),n('Mi','q'),n('Do','q'),
      n('Do','q'),{left:['Sol3'],dur:'q'},n('Do','h'),
      n('Do','q'),{left:['Sol3'],dur:'q'},n('Do','h')
    ]},
    {id:'jingle',title:'Jingle Bells',emoji:'🛷',desc:'Medio · Pierpont, 1857',premium:true,grade:'medio',notes:[
      n('Mi','q'),n('Mi','q'),n('Mi','h'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Mi','q'),n('Sol','q'),n('Do','q'),n('Re','q'), n('Mi','w'),
      n('Fa','q'),n('Fa','q'),n('Fa','q'),n('Fa','q'), n('Fa','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Mi','q'),n('Re','q'),n('Re','q'),n('Mi','q'), n('Re','h'),n('Sol','h'),
      n('Mi','q'),n('Mi','q'),n('Mi','h'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Mi','q'),n('Sol','q'),n('Do','q'),n('Re','q'), n('Mi','w'),
      n('Fa','q'),n('Fa','q'),n('Fa','q'),n('Fa','q'), n('Fa','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'mary',title:'Mary tenía un corderito',emoji:'🐑',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Mi','q'),n('Re','q'),n('Do','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Re','q'),n('Re','q'),n('Re','h'), n('Mi','q'),n('Sol','q'),n('Sol','h'),
      n('Mi','q'),n('Re','q'),n('Do','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Re','q'),n('Re','q'),n('Mi','q'),n('Re','q'), n('Do','h')
    ]},
    {id:'london',title:'London Bridge',emoji:'🌉',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Sol','q'),n('La','q'),n('Sol','q'),n('Fa','q'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Re','q'),n('Mi','q'),n('Fa','h'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Sol','q'),n('La','q'),n('Sol','q'),n('Fa','q'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Re','q'),n('Sol','q'),n('Mi','q'),n('Fa','q'), n('Re','q'),n('Do','h')
    ]},
    {id:'macdonald',title:'El viejo MacDonald',emoji:'🚜',desc:'Medio · canción tradicional',premium:true,grade:'medio',notes:[
      n('Sol','q'),n('Sol','q'),n('Sol','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Si','q'),n('Si','q'),n('La','q'),n('La','q'), n('Sol','h'),
      n('Re','q'),n('Re','q'),n('Sol','q'),n('Sol','q'), n('Sol','q'),n('Re','q'),n('Mi','q'),n('Mi','q'), n('Re','h'),
      n('Si','q'),n('Si','q'),n('La','q'),n('La','q'), n('Sol','h')
    ]},
    {id:'aura',title:'Aura Lee',emoji:'💜',desc:'Medio · simplificada, 1861',premium:true,grade:'medio',notes:[
      n('Mi','q'),n('Sol','q'),n('Do5','q'),n('Si','q'), n('La','q'),n('Sol','q'),n('Mi','q'),n('Do','q'),
      n('Re','q'),n('Fa','q'),n('Mi','q'),n('Re','q'), n('Do','h'),
      n('Mi','q'),n('Sol','q'),n('Do5','q'),n('Si','q'), n('La','q'),n('Sol','q'),n('Mi','q'),n('Do','q'),
      n('Re','q'),n('Fa','q'),n('Mi','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'saints',title:'When the Saints',emoji:'🎺',desc:'Medio · espiritual tradicional',premium:true,grade:'medio',notes:[
      n('Do','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Do5','q'),n('Do5','q'),n('Do5','h'),
      n('Mi','q'),n('Fa','q'),n('Sol','q'),n('Mi','q'), n('Do','q'),n('Mi','q'),n('Re','h'),
      n('Mi','q'),n('Mi','q'),n('Re','q'),n('Do','q'), n('Do','h'),
      n('Do','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Mi','q'),n('Do','q'),n('Mi','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'minuet',title:'Minueto en Sol',emoji:'🎻',desc:'Avanzado · Petzold, simplificado sin sostenidos',premium:true,grade:'avanzado',meter:3,pickup:1,notes:[
      n('Re5','q'),
      n('Si','q'),n('Sol','q'),n('La','q'), n('Si','q'),n('Do5','q'),n('Re5','q'), n('Do5','q'),n('Si','q'),n('La','q'), n('Si','t'),
      n('Re5','q'),n('Sol5','q'),n('Re5','q'), n('Sol5','q'),n('Re5','q'),n('Si','q'), n('La','q'),n('Re5','q'),n('Re5','q'), n('Sol','t')
    ]},
    {id:'canon',title:'Canon simplificado',emoji:'🔁',desc:'Avanzado · reducción en Do mayor del Canon de Pachelbel',premium:true,grade:'avanzado',fixedHand:'both',notes:[
      {left:['Do3'],dur:'h'}, {left:['Sol3'],dur:'h'},
      {left:['La3'],dur:'h'}, {left:['Mi3'],dur:'h'},
      {right:['Mi','Sol'], left:['Do3'], dur:'h'},
      {right:['Re','Sol'], left:['Sol3'], dur:'h'},
      {right:['Mi','La'], left:['La3'], dur:'h'},
      {right:['Mi','Sol'], left:['Mi3'], dur:'h'},
      {right:['Fa','La'], left:['Fa3'], dur:'h'},
      {right:['Mi','Sol'], left:['Do3'], dur:'h'},
      {right:['Fa','La'], left:['Fa3'], dur:'h'},
      {right:['Re','Sol'], left:['Sol3'], dur:'h'},
      {right:['Do','Mi','Sol'], left:['Do3'], dur:'w', chord:'Do'}
    ]},
    {id:'pollitos',title:'Los pollitos dicen',emoji:'🐤',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Re Mi Fa Sol Sol La La La La Sol Sol Fa Fa Fa Fa Mi Mi Re Re Re Re Do Do')},
    {id:'raspa',title:'La raspa',emoji:'💃',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Mi Mi Mi Re Do Mi Mi Mi Re Do Sol Sol Sol Fa Mi Do:h')},
    {id:'colores',title:'De colores',emoji:'🌈',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Sol Mi Do Re Mi Sol La Sol Mi Do Re Mi Fa Mi Re Do')},
    {id:'arroz',title:'Arroz con leche',emoji:'🍚',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Re Mi Fa Sol Fa Mi Re Mi Fa Sol La Sol Fa Mi Fa Sol:h Do:h')},
    {id:'boton',title:'Debajo de un botón',emoji:'🐭',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Mi Sol Sol Sol Mi Fa Fa Re Fa Mi Mi Do:h')},
    {id:'patio',title:'El patio de mi casa',emoji:'🏡',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Do Sol Sol La La Sol:h Fa Fa Mi Mi Re Re Do:h')},
    {id:'rana',title:'Cucú, cantaba la rana',emoji:'🐸',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Sol Do Sol Mi Sol Do:h Re La Re La Fa La Re:h Do Sol Do:h')},
    {id:'gato',title:'El señor don Gato',emoji:'🐱',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Mi Fa Sol Sol Fa Mi Fa Sol La Sol Fa Mi Re Do')},
    {id:'caballo',title:'Caballito blanco',emoji:'🐴',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Mi Sol La La Sol:h Fa Fa Re Fa Mi Do:h')},
    {id:'naranja',title:'Naranja dulce',emoji:'🍊',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Mi Re Do Re Mi Fa Mi Re Mi Re Do Re Mi Re Do:h')},
    {id:'aserrin',title:'Aserrín aserrán',emoji:'🪵',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Mi Do Sol Fa Re Sol Mi Do:h')},
    {id:'pinpon',title:'Pin Pon',emoji:'🧸',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Re Mi Do Re Mi Fa Re Mi Fa Sol Mi Do:h')},
    {id:'elefante',title:'Un elefante',emoji:'🐘',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Re Mi Fa Sol Fa Mi Re Mi Fa Sol La Sol Fa Do:h')},
    {id:'cocherito',title:'Al cocherito',emoji:'🚃',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Sol Mi Fa Fa Re:h Mi Mi Do:h Sol:h')},
    {id:'mambru',title:'Mambrú',emoji:'🥁',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Do Do Sol Sol La La Sol:h Fa Fa Mi Mi Re Re Do:h')},
    {id:'rema',title:'Rema, rema',emoji:'🚣',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Re Mi Mi Re Mi Fa Sol Do5 Do5 Do5 Sol Sol Sol Mi Mi Mi Do Do Do Sol Fa Mi Re Do:h')},
    {id:'bollos',title:'Bollos calientes',emoji:'🍞',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Mi Re Do:h Mi Re Do:h Do Do Do Do Re Re Re Re Mi Re Do:h')},
    {id:'yanqui',title:'Yanqui Doodle',emoji:'🎩',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Re Mi Do Mi Re Re Do Si Do Do Do Re Mi Do Mi Re Si Do:h')},
    {id:'bingo',title:'Bingo',emoji:'🐶',desc:'Fácil · canción tradicional',premium:false,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Sol Re Mi Mi Re:h Do Do Si La Sol Sol Mi Do:h')},
    {id:'montana',title:'La montaña',emoji:'⛰️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Mi Sol La Sol Mi Do Re Mi Sol Mi Re Do:h')},
    {id:'viejito',title:'Este viejo',emoji:'👞',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Mi Sol Sol La Sol Mi Re Mi Sol Mi Re Do:h')},
    {id:'granjero',title:'El granjero',emoji:'🌾',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Sol Mi La La La Sol Mi Mi Sol Re Do:h')},
    {id:'hickory',title:'El reloj de Hickory',emoji:'🐁',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol La Sol Fa Mi Re Mi Fa Sol Do:h')},
    {id:'arana',title:'La araña',emoji:'🕷️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Re Mi Mi Mi Re Do Re Mi Do Re Re Mi Do Do:h')},
    {id:'ruedas',title:'Las ruedas del bus',emoji:'🚌',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Fa Fa Fa Fa Mi Fa Sol Do Do Sol:h')},
    {id:'lavanda',title:'Lavanda azul',emoji:'💜',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Mi Sol Sol Mi Do:h Re Fa Mi Re Do:h')},
    {id:'gracia',title:'Sublime gracia',emoji:'✝️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Do Mi Do Mi Re Do Mi Sol La Sol Mi Do:h')},
    {id:'regocijo',title:'Regocijad',emoji:'🔔',desc:'Fácil · pieza clásica simplificada',premium:true,grade:'fácil',genre:'clásica',notes:seq('Do5 Si La Sol Fa Mi Re Do Sol La Sol Fa Mi Re Do:h')},
    {id:'noche',title:'Noche de paz',emoji:'🌟',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',meter:3,notes:seq('Sol La Sol Mi Sol La Sol Mi Re5:h Si Do5 La Sol:h')},
    {id:'kumbaya',title:'Kumbaya',emoji:'🔥',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Mi Sol La Sol Mi Fa Mi Re Do:h')},
    {id:'miguel',title:'Rema, Miguel',emoji:'⛵',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Mi Sol Mi Do Re Mi Sol Mi Re Do:h')},
    {id:'solecito',title:'Sol solecito',emoji:'☀️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Mi Sol La Sol Mi Fa Mi Re Do:h')},
    {id:'llueva',title:'Que llueva',emoji:'🌧️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Mi Sol Sol La Sol Mi Fa Re Do:h Mi Sol Sol Sol Mi Do:h')},
    {id:'cucaracha',title:'La cucaracha',emoji:'🦗',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Sol3 Sol3 Sol3 Do Mi Sol3 Sol3 Sol3 Do Mi Do Do Si3 Si3 La3 La3 Sol3 Sol3 Sol3 Sol3 Si3 Re Sol3 Sol3 Sol3 Si3 Re Sol La Sol Fa Mi Re Mi Do:h')},
    {id:'susana',title:'Oh Susana',emoji:'🪕',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Do Re Mi Sol Sol La Sol Mi Do Re Mi Mi Re Do Re Do Re Mi Sol Sol La Sol Mi Do Re Mi Mi Re Re Do:h')},
    {id:'clementina',title:'Clementina',emoji:'⛏️',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',meter:3,notes:seq('Do Do Do Sol La Sol Fa Fa Mi Re Re Do Sol Sol Sol La Sol Fa Mi Re Do:h')},
    {id:'camptown',title:'Carreras de Camptown',emoji:'🏇',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Sol Sol Mi Sol La La Sol Mi Do Re Mi Do Sol Sol Mi Sol La La Sol Do:h')},
    {id:'comadreja',title:'Pop va la comadreja',emoji:'🥁',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Do Do Do Re Mi Mi Re Do Sol Sol La Sol Mi:h Do:h')},
    {id:'columpio',title:'Baja el columpio',emoji:'🕊️',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Sol Sol Si Do5 Re5 Mi5 Re5 Do5 La Sol:h')},
    {id:'scarborough',title:'Feria de Scarborough',emoji:'🌿',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',meter:3,notes:seq('Re Re La La Sol Mi Fa Sol La Mi Re Do Re:h')},
    {id:'mangas',title:'Mangas verdes',emoji:'🧥',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',meter:3,notes:seq('La Do Re Mi Fa Mi Re Do Re Mi:h La Do Re Mi Fa Mi Re Mi Do La:h')},
    {id:'cielito',title:'Cielito lindo',emoji:'💖',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',meter:3,notes:seq('Do Mi Sol Do5 Do5 Do5 La Sol Mi Fa Sol La Sol Mi Re Do:h')},
    {id:'mananitas',title:'Las mañanitas',emoji:'🌅',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Do Mi Sol Sol Fa Mi Re Do Mi Sol Mi Re Do:h')},
    {id:'jarabe',title:'Jarabe tapatío',emoji:'🎩',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Mi Fa Sol La Sol Fa Mi Re Mi Fa Sol Fa Mi Re Do:h')},
    {id:'bamba',title:'La bamba',emoji:'🎸',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Do Mi Sol Sol La Sol Mi Fa Sol La Sol Mi Re Do:h')},
    {id:'navidades',title:'Ya llegan las navidades',emoji:'🎄',desc:'Medio · canción tradicional',premium:true,grade:'medio',genre:'tradicional',notes:seq('Sol Fa Mi Re Do Re Mi Do Re Mi Fa Re Mi Fa Sol:h')},
    {id:'serenata',title:'Pequeña serenata',emoji:'🎻',desc:'Medio · pieza clásica simplificada',premium:true,grade:'medio',genre:'clásica',notes:seq('Do:q Sol:e Do:e Sol:q Do:e Sol:e Do:q Mi:e Re:e Do:e Si:e Do:q Sol:h')},
    {id:'facile',title:'Sonata en Do',emoji:'🎼',desc:'Avanzado · pieza clásica simplificada',premium:true,grade:'avanzado',genre:'clásica',notes:seq('Do:e Mi:e Sol:e Do5:e Mi5:e Sol5:e Mi5:e Do5:e Do:e Re:e La:e Re5:e Fa5:e Re5:e La:e Fa:e Do:e Mi:e Sol:e Do5:h')},
    {id:'quinta',title:'Quinta sinfonía',emoji:'✊',desc:'Medio · pieza clásica simplificada',premium:true,grade:'medio',genre:'clásica',notes:seq('Re:e Re:e Re:e Si:h Do:e Do:e Do:e La:h Si:e Si:e Si:e Sol:h Re:w')},
    {id:'preludio',title:'Preludio en Do',emoji:'🎹',desc:'Avanzado · pieza clásica simplificada',premium:true,grade:'avanzado',genre:'clásica',fixedHand:'both',notes:seq('+Do3:e Mi:e Sol:e Do5:e +Do3:e Re:e La:e Fa:e +Si3:e Re:e Sol:e Fa:e +Do3:e Mi:e Sol:e Do5:e +Do3:e Mi:e La:e Do5:h')},
    {id:'musette',title:'Musette',emoji:'🪗',desc:'Medio · pieza clásica simplificada',premium:true,grade:'medio',genre:'clásica',fixedHand:'both',notes:seq('+Do3:h Do:q Mi:q Sol:q Do5:q +Do3:h Si:q Do:q Re:q Mi:q +Sol3:h Re:q Do:q Si:q La:q +Do3:w Sol:h')},
    {id:'gymnopedie',title:'Gymnopédie n.º 1',emoji:'🌙',desc:'Avanzado · pieza clásica simplificada',premium:true,grade:'avanzado',genre:'clásica',meter:3,fixedHand:'both',notes:seq('+Fa3:h Mi5:q Sol5:q Fa5:q Mi5:q +Do3:q Si:q La:q +Fa3:q Si:q Do5:q Sol:h')},
    {id:'cuna',title:'Canción de cuna',emoji:'💤',desc:'Medio · pieza clásica simplificada',premium:true,grade:'medio',genre:'clásica',meter:3,notes:seq('Mi:q Sol:q Sol:q Mi:q Sol:q Sol:q Mi:q Sol:q Do5:q Si:q La:q Sol:q Fa:q La:q La:q Sol:q Mi:q Do:h')},
    {id:'auclair',title:'A la luz de la luna',emoji:'🌙',desc:'Fácil · canción tradicional francesa',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Re Mi Re Do Mi Re Re Do Do Do Do Re Mi Re Do Mi Re Re Do Re Re Re Re La La Re Do Mi Re Re Do')},
    {id:'avignon',title:'En el puente de Aviñón',emoji:'🌉',desc:'Fácil · canción tradicional, simplificada en Do mayor',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Re Mi Do Mi Re Do Do Do Do Re Mi Do Mi Re Do Fa Fa Mi Re Mi Re Do')},
    {id:'lightly',title:'Rema con calma',emoji:'🚣',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Re Mi Mi Re Re Do Do Mi Sol Sol Mi Do Do Do Do Re Mi Mi Re Re Do Do Mi Do')},
    {id:'hacetiempo',title:'Hace mucho tiempo',emoji:'⏳',desc:'Fácil · Bayly, 1833, simplificada en Do mayor',premium:true,grade:'fácil',genre:'clásica',notes:seq('Do Do Do Re Mi Sol Sol Mi Re Re Fa Mi Re Do Do Do Do Re Mi Sol Sol Mi Re Fa Mi Re Do')},
    {id:'rhody',title:'Ve y dile a la tía',emoji:'🪿',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Mi Mi Re Do Re Mi Do Do Mi Mi Re Re Do Mi Mi Sol Sol Mi Do Re Mi Do Do Mi Mi Re Re Do')},
    {id:'skilou',title:'Salta, Luis',emoji:'👟',desc:'Fácil · canción tradicional',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Do Sol La Sol Mi Do Do Do Sol La Sol Mi Re Re Re La Sol Mi Do Do Do Do Sol La Sol Mi')},
    {id:'muffin',title:'El panadero',emoji:'🍞',desc:'Fácil · canción tradicional inglesa',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Sol Sol Sol La Si Do5 Si La Sol Sol Sol La Si La Sol')},
    {id:'fontaine',title:'A la clara fuente',emoji:'💧',desc:'Medio · canción tradicional francesa',premium:true,grade:'medio',genre:'tradicional',notes:seq('Do Re Mi Mi Re Do Re Mi Sol Sol Fa Mi Re Do Do Re Mi Mi Fa Mi Re Do')},
    {id:'fresno',title:'El fresno',emoji:'🌳',desc:'Medio · canción tradicional galesa, simplificada en Do mayor',premium:true,grade:'medio',genre:'tradicional',notes:seq('Sol Sol Do Re Mi Re Do Sol Sol Do Re Mi Re Do Mi Mi Sol Fa Mi Re Do Re Re Mi Re Do')},
    {id:'diossalve',title:'Dios salve',emoji:'👑',desc:'Fácil · melodía tradicional de 1744',premium:true,grade:'fácil',genre:'tradicional',notes:seq('Do Do Re Si3 Do Re Mi Mi Fa Mi Re Do Re Mi Do Re Mi Fa Fa Mi Re Do')},
    {id:'palillos',title:'Palillos',emoji:'🥢',desc:'Fácil · arreglo fácil de Allen, 1877',premium:true,grade:'fácil',genre:'clásica',notes:seq('Mi Fa Sol Do5 Re Mi Fa Si Do Re Mi La Si Do Re Sol')},
    {id:'palillos-m',title:'Palillos, intermedio',emoji:'🥢',desc:'Medio · arreglo intermedio de Allen, 1877',premium:true,grade:'medio',genre:'clásica',notes:seq('Mi:e Fa:e Sol:e Do5:e Re:e Mi:e Fa:e Si:e Do:e Re:e Mi:e La:e Si:e Do:e Re:e Sol:q Mi:e Fa:e Sol:e Do5:h')},
    {id:'palillos-a',title:'Palillos, avanzado',emoji:'🥢',desc:'Avanzado · arreglo a dos manos de Allen, 1877',premium:true,grade:'avanzado',genre:'clásica',fixedHand:'both',notes:seq('+Sol3:q Mi:e Fa:e +Fa3:q Sol:e Do5:e +Mi3:q Re:e Mi:e +Re3:q Fa:e Si:q +Do3:h Do:h')},
    {id:'danubio',title:'El Danubio',emoji:'🌊',desc:'Fácil · arreglo fácil de Strauss, 1867, en Do mayor',premium:true,grade:'fácil',genre:'clásica',meter:3,notes:seq('Do Mi Sol Sol Mi Do Mi Sol Sol Mi Re Fa La La Fa Mi Sol Do5')},
    {id:'danubio-m',title:'El Danubio, intermedio',emoji:'🌊',desc:'Medio · arreglo intermedio de Strauss, 1867, en Do mayor',premium:true,grade:'medio',genre:'clásica',meter:3,notes:seq('Do:q Mi:q Sol:h Sol:q Mi:q Do:h Do:q Mi:q Sol:h Re:q Fa:q La:h Mi:q Sol:q Do5:h')},
    {id:'danubio-a',title:'El Danubio, avanzado',emoji:'🌊',desc:'Avanzado · arreglo a dos manos de Strauss, 1867, en Do mayor',premium:true,grade:'avanzado',genre:'clásica',meter:3,fixedHand:'both',notes:seq('+Do3:h Mi:q Sol:q +Do3:h Sol:q Mi:q +Sol3:h Re:q Fa:q +Do3:h Mi:q Do5:h')},
    {id:'cancan',title:'El cancán',emoji:'💃',desc:'Fácil · arreglo fácil de Offenbach, 1858, en Do mayor',premium:true,grade:'fácil',genre:'clásica',notes:seq('Sol Sol Sol La Sol Fa Mi Fa Fa Fa Sol Fa Mi Re Mi Mi Mi Fa Mi Re Do')},
    {id:'cancan-m',title:'El cancán, intermedio',emoji:'💃',desc:'Medio · arreglo intermedio de Offenbach, 1858, en Do mayor',premium:true,grade:'medio',genre:'clásica',notes:seq('Sol:e Sol:e Sol:e La:e Sol:q Fa:e Mi:q Fa:e Fa:e Fa:e Sol:e Fa:q Mi:e Re:q Mi:e Mi:e Mi:e Fa:e Mi:q Re:e Do:h')},
    {id:'cancan-a',title:'El cancán, avanzado',emoji:'💃',desc:'Avanzado · arreglo a dos manos de Offenbach, 1858, en Do mayor',premium:true,grade:'avanzado',genre:'clásica',fixedHand:'both',notes:seq('+Sol3:q Sol:e Sol:e +Do3:q La:e Sol:e +Fa3:q Fa:e Mi:e +Sol3:q Sol:e Fa:e +Do3:h Do:h')},
    {id:'animador',title:'El animador',emoji:'🎩',desc:'Fácil · arreglo fácil de Joplin, 1902, sin cromatismos',premium:true,grade:'fácil',genre:'clásica',notes:seq('Mi Re Do Re Mi Do Re Mi Fa Mi Re Do Mi Re Do Re Mi Do Re Mi Re Do Do')},
    {id:'animador-m',title:'El animador, intermedio',emoji:'🎩',desc:'Medio · arreglo intermedio de Joplin, 1902, sin cromatismos',premium:true,grade:'medio',genre:'clásica',notes:seq('Mi:e Re:e Do:e Re:e Mi:q Do:e Re:e Mi:e Fa:e Mi:q Re:e Do:q Mi:e Re:e Do:e Re:e Mi:q Do:h')},
    {id:'animador-a',title:'El animador, avanzado',emoji:'🎩',desc:'Avanzado · arreglo a dos manos de Joplin, 1902, sin cromatismos',premium:true,grade:'avanzado',genre:'clásica',fixedHand:'both',notes:seq('+Do3:q Mi:e Re:e +Sol3:q Do:e Re:e +Fa3:q Mi:e Fa:e +Do3:q Re:e Do:e +Do3:h Do:h')}
  ];

  function ledger(y, x1, x2, top, bottom){
    const gap=14, ys=[];
    for(let ly=bottom+gap; ly<=y+3; ly+=gap) ys.push(ly);
    for(let ly=top-gap; ly>=y-3; ly-=gap) ys.push(ly);
    return ys.map(ly=>`<line x1="${x1}" y1="${ly}" x2="${x2}" y2="${ly}" stroke="#7795a7" stroke-width="1.6"/>`).join('');
  }
  function staffLines(x1, x2, dy){
    return LINES.map(pos=>`<line x1="${x1}" y1="${pos+dy}" x2="${x2}" y2="${pos+dy}" stroke="#a9bfcc" stroke-width="1.5"/>`).join('');
  }
  function pitchY(id, clef){
    if(clef==='bass') return (BASS_Y[id]!=null ? BASS_Y[id] : 62);
    return TREBLE_Y[id]!=null ? TREBLE_Y[id] : 76;
  }
  function glyph(step, x, dy, color){
    if(step.rest){
      const y = 76+dy;
      if(step.dur==='w') return `<rect x="${x-8}" y="${y-6}" width="16" height="6" fill="${color}"/>`;
      if(step.dur==='h'||step.dur==='t') return `<rect x="${x-8}" y="${y}" width="16" height="6" fill="${color}"/>`;
      if(step.dur==='e') return `<path d="M${x-6} ${y-16} q10 6 2 14 q8 2 4 10" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
      return `<path d="M${x+5} ${y-17}C${x-6} ${y-14} ${x+1} ${y-8} ${x-3} ${y-5}C${x+7} ${y-3} ${x-1} ${y+3} ${x+2} ${y+7}C${x-5} ${y+9} ${x+3} ${y+16} ${x-1} ${y+18}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const clef = step.left.length && !step.right.length ? 'bass' : 'treble';
    const ids = clef==='bass' ? step.left : step.right;
    const ys = ids.map(id=>pitchY(id, clef)+dy);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const filled = step.dur==='q' || step.dur==='e';
    const stemUp = bottom > 62+dy;
    const stemX = stemUp ? x+9 : x-9;
    const stemY = stemUp ? top-36 : bottom+36;
    const heads = ids.map(id=>{
      const y = pitchY(id, clef)+dy;
      return `${ledger(y, x-16, x+16, LINES[0]+dy, LINES[LINES.length-1]+dy)}<ellipse class="note-head" cx="${x}" cy="${y}" rx="11" ry="8" transform="rotate(-18 ${x} ${y})" fill="${filled?color:'none'}" stroke="${color}" stroke-width="2.2"/>`;
    }).join('');
    const stem = step.dur==='w' ? '' : `<line class="note-stem" x1="${stemX}" y1="${stemUp?top-1:bottom+1}" x2="${stemX}" y2="${stemY}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`;
    const flag = step.dur==='e' ? `<path class="note-flag" d="M${stemX} ${stemY} q12 8 4 18" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>` : '';
    const dot = step.dur==='t' ? `<circle class="note-dot" cx="${x+18}" cy="${bottom-6}" r="2.6" fill="${color}"/>` : '';
    return heads+stem+flag+dot;
  }

  function drawCurrent(step, options){
    const both = step && step.left && step.left.length && step.right && step.right.length;
    const force = !!(options && options.grand);
    const bassOnly = !force && step && step.left && step.left.length && (!step.right || !step.right.length);
    if(both || force){
      const treble = {right:step.right||[], left:[], dur:step.dur||'q', rest:!(step.right&&step.right.length), chord:step.chord||''};
      const bass = {right:[], left:step.left||[], dur:step.dur||'q', rest:!(step.left&&step.left.length), chord:''};
      return `<svg class="music-staff-svg grand" viewBox="0 0 360 250" role="img" aria-label="Pentagrama grande">${staffLines(28,340,0)}<text x="34" y="86" font-size="58" font-family="Georgia,serif" fill="#50758c">𝄞</text>${glyph(treble,190,0,'#1686d9')}${staffLines(28,340,120)}<text x="34" y="206" font-size="52" font-family="Georgia,serif" fill="#50758c">𝄢</text>${glyph(bass,190,120,'#1686d9')}<line x1="24" y1="34" x2="24" y2="210" stroke="#8eacbd" stroke-width="2"/></svg>`;
    }
    if(bassOnly){
      return `<svg class="music-staff-svg" viewBox="0 -18 360 148" role="img" aria-label="Partitura en clave de fa">${staffLines(24,336,0)}<text x="32" y="96" font-size="54" font-family="Georgia,serif" fill="#50758c">𝄢</text>${glyph(step,186,0,'#1686d9')}</svg>`;
    }
    const event = step && step.rest ? step : (step || {right:['Do'], left:[], dur:'q', rest:false});
    return `<svg class="music-staff-svg" viewBox="0 0 360 130" role="img" aria-label="Partitura en clave de sol">${staffLines(24,336,0)}<text x="34" y="88" font-size="60" font-family="Georgia,serif" fill="#50758c">𝄞</text>${glyph(event,186,0,'#1686d9')}</svg>`;
  }

  const BACKING_ROOTS=['Do3','Fa3','Sol3','Do3'];
  const BACKING_CHORDS=[['Do','Mi','Sol'],['Fa','La','Do5'],['Sol','Si','Re5'],['Do','Mi','Sol']];
  const LEAD_TRIADS={
    Do:{root:'Do3', tones:['Do','Mi','Sol']},
    Fa:{root:'Fa3', tones:['Fa','La','Do5']},
    Sol:{root:'Sol3', tones:['Sol','Si','Re5']},
    Lam:{root:'La3', tones:['La','Do5','Mi5']}
  };
  const LEAD={
    twinkle:['Do','Do','Fa','Do','Do','Do','Do','Do','Do','Do','Fa','Do'],
    ode:['Do','Sol','Do','Do','Do','Sol','Do','Do'],
    frere:['Do','Do','Do','Do','Do','Do','Do','Do'],
    london:['Do','Do','Sol','Do','Do','Do','Sol','Do']
  };
  function leadMeter(song){return Math.min(6, Math.max(2, Math.round(Number(song&&song.meter)||4)));}
  function leadSymbol(song, beat){
    const chart=song&&LEAD[song.id];
    if(!chart||!chart.length) return '';
    const meter=leadMeter(song);
    const bar=Math.max(0, Math.floor(Number(beat)/meter));
    return chart[Math.min(chart.length-1, bar)]||'';
  }
  function leadChartNotes(song){
    const chart=song&&LEAD[song.id];
    if(!chart) return null;
    const meter=leadMeter(song);
    const dur=meter>=4?'w':meter===3?'t':'h';
    return chart.map(symbol=>{
      const triad=LEAD_TRIADS[symbol]||LEAD_TRIADS.Do;
      return {right:triad.tones.slice(), left:[triad.root], dur, chord:symbol};
    });
  }
  function leadMelody(song, bar){
    const chart=song&&LEAD[song.id];
    if(!chart) return [];
    const meter=leadMeter(song);
    const start=Math.max(0, bar|0)*meter;
    const end=start+meter;
    let beat=0;
    const out=[];
    normalizeScore(song.notes).forEach(step=>{
      const at=beat;
      beat+=beats(step.dur);
      if(at<start||at>=end||step.rest) return;
      const name=leadPitch(step);
      if(name) out.push({name, offset:at-start});
    });
    return out;
  }
  function legacyBacking(song, beat){
    const meter=leadMeter(song);
    const whole=Number.isFinite(Number(beat))?Number(beat):0;
    const beatInt=Math.floor(whole);
    const isWholeBeat=Math.abs(whole-beatInt)<1e-9;
    const pos=((beatInt % meter)+meter)%meter;
    const bar=Math.abs(Math.floor(beatInt/meter))%4;
    const classical=songGenre(song)==='clásica'||songGenre(song)==='original';
    const events=[];
    if(isWholeBeat){
      if(pos===0) events.push({kind:'bass', notes:[BACKING_ROOTS[bar]]});
      if(pos===0||pos===Math.floor(meter/2)) events.push({kind:'chord', notes:BACKING_CHORDS[bar].slice()});
      if(!classical){
        if(pos===0) events.push({kind:'kick'});
        if(pos===Math.floor(meter/2)) events.push({kind:'snare'});
        if(pos!==0) events.push({kind:'hat'});
      }
    }
    return events;
  }
  function backingEvents(song, beat, style){
    const charted=!!(song&&LEAD[song.id]);
    const named=style==='block'||style==='broken'||style==='waltz';
    if(!charted||!named) return legacyBacking(song, beat);
    const meter=leadMeter(song);
    const whole=Number.isFinite(Number(beat))?Number(beat):0;
    const beatInt=Math.floor(whole);
    if(Math.abs(whole-beatInt)>1e-9) return [];
    const pos=((beatInt % meter)+meter)%meter;
    const symbol=leadSymbol(song, beat)||['Do','Fa','Sol','Do'][Math.abs(Math.floor(beatInt/meter))%4];
    const triad=LEAD_TRIADS[symbol]||LEAD_TRIADS.Do;
    const events=[];
    if(style==='broken'){
      const tone=pos===0?triad.root:triad.tones[(pos-1)%triad.tones.length];
      events.push({kind:pos===0?'bass':'chord', notes:[tone]});
      return events;
    }
    if(style==='waltz'){
      if(pos%3===0) events.push({kind:'bass', notes:[triad.root]});
      else events.push({kind:'chord', notes:triad.tones.slice()});
      return events;
    }
    if(pos===0) events.push({kind:'bass', notes:[triad.root]});
    if(pos===0||pos===Math.floor(meter/2)) events.push({kind:'chord', notes:triad.tones.slice()});
    const classical=songGenre(song)==='clásica'||songGenre(song)==='original';
    if(!classical){
      if(pos===0) events.push({kind:'kick'});
      if(pos===Math.floor(meter/2)) events.push({kind:'snare'});
      if(pos!==0) events.push({kind:'hat'});
    }
    return events;
  }
  function duetNotes(step, focus){
    if(!step||step.rest) return [];
    if(focus==='left') return (step.right||[]).slice();
    if(focus==='right') return (step.left||[]).slice();
    return [];
  }

  const PROFILE_AVATARS=['🎹','🎵','🌙','🐱','🌟','🐻','🦊','🐸','🌈','🎸'];
  function attachProfiles(saved){
    const source=saved&&typeof saved==='object'?saved:{};
    const library=source.library&&typeof source.library==='object'?source.library:null;
    const roster=Array.isArray(source.roster)?source.roster.filter(item=>item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<40).slice(0,12):[];
    const active=typeof source.activeProfile==='string'?source.activeProfile:'';
    if(roster.length&&library&&library[active]){
      return {
        activeProfile:active,
        roster:roster.map(item=>({
          id:item.id,
          name:String(item.name||'Perfil').replace(/[<>]/g,'').trim().slice(0,24)||'Perfil',
          avatar:PROFILE_AVATARS.includes(item.avatar)?item.avatar:'🎹'
        })),
        library
      };
    }
    const snap={};
    Object.entries(source).forEach(([key,value])=>{
      if(key!=='roster'&&key!=='library'&&key!=='activeProfile') snap[key]=value;
    });
    return {activeProfile:'p1', roster:[{id:'p1', name:'Perfil 1', avatar:'🎹'}], library:{p1:snap}};
  }

  function sanitizeTakes(value){
    const out={};
    if(!value||typeof value!=='object') return out;
    Object.entries(value).forEach(([songId, list])=>{
      if(!/^[a-z0-9_-]{1,40}$/i.test(songId)||!Array.isArray(list)) return;
      const takes=list.filter(take=>take&&Array.isArray(take.events)).slice(-5).map(take=>({
        id:String(take.id||'t').replace(/[^a-z0-9]/gi,'').slice(0,16)||'t',
        at:typeof take.at==='string'?take.at.slice(0,24):'',
        bpm:Math.min(160, Math.max(40, Math.round(Number(take.bpm)||80))),
        hand:take.hand==='left'||take.hand==='right'?take.hand:'both',
        events:take.events.filter(ev=>ev&&FREQ[ev.note]&&Number.isFinite(Number(ev.t))).slice(0,180).map(ev=>({
          note:ev.note,
          t:Math.max(0, Math.min(600000, Math.round(Number(ev.t)))),
          ok:ev.ok===true,
          app:ev.app===true
        }))
      })).filter(take=>take.events.length);
      if(takes.length) out[songId]=takes;
    });
    return out;
  }
  function takeOverlay(notes, events, focusOrOptions){
    const expected=[];
    const raw=(focusOrOptions && typeof focusOrOptions==='object' && !Array.isArray(focusOrOptions))
      ? focusOrOptions.focus
      : focusOrOptions;
    const focus=raw==='left'||raw==='right'?raw:'both';
    normalizeScore(notes).forEach(step=>{
      if(step.rest) return;
      focusedPitches(step, focus).forEach(note=>expected.push(note));
    });
    const played=(events||[]).filter(ev=>!(ev&&ev.app)).map(ev=>ev&&ev.note).filter(Boolean);
    const rows=[];
    const length=Math.min(80, Math.max(expected.length, played.length));
    for(let i=0;i<length;i++){
      rows.push({ref:expected[i]||'', played:played[i]||'', match:!!(expected[i]&&played[i]&&expected[i]===played[i])});
    }
    return {rows, matched:rows.filter(row=>row.match).length, expected:expected.length};
  }

  function cosmeticSet(savedIds, equipped, catalog, freeId){
    const allowed=new Set(catalog);
    const owned=[];
    const add=id=>{if(allowed.has(id)&&!owned.includes(id)) owned.push(id);};
    add(freeId);
    if(Array.isArray(savedIds)) savedIds.forEach(add);
    const wear=allowed.has(equipped)&&owned.includes(equipped)?equipped:freeId;
    return {owned, equipped:wear};
  }
  function validateCatalog(){
    const errors = [];
    const ids = new Set();
    for(const song of SONGS.concat(LESSONS)){
      if(ids.has(song.id)) errors.push('id repetido '+song.id);
      ids.add(song.id);
      for(const event of normalizeScore(song.notes)){
        if(!BEATS[event.dur]) errors.push(song.id+' figura '+event.dur);
        for(const pitch of stepPitches(event)){
          if(!FREQ[pitch]) errors.push(song.id+' nota desconocida '+pitch);
        }
      }
    }
    return errors;
  }

  function techniqueLine(names, hand, up, down){
    const step=(name,finger)=>({[hand]:[name], dur:'q', finger});
    const ascent=names.map((name,i)=>step(name, up[i]));
    const descent=names.slice().reverse().slice(1).map((name,i)=>step(name, down.slice(1)[i]));
    return ascent.concat(descent);
  }
  const FIVE=[1,2,3,4,5];
  const FIVE_BACK=[5,4,3,2,1];
  const ARP4=[1,2,3,5];
  const ARP4_BACK=[5,3,2,1];
  const TECHNIQUE = [
    {id:'c-scale', kind:'scale', hand:'right', title:'Escala de Do', subtitle:'Una octava con la derecha, sube y baja', emoji:'🎹', xp:40, hands:'La derecha empieza con el pulgar en Do. El pulgar cruza y vuelve a caer en Fa.', notes:techniqueLine(['Do','Re','Mi','Fa','Sol','La','Si','Do5'],'right',[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1])},
    {id:'c-scale-lh', kind:'scale', hand:'left', title:'Escala de Do con la izquierda', subtitle:'De Do grave a Do central', emoji:'🤚', xp:40, hands:'La izquierda empieza con el meñique en Do grave. El pulgar cruza en Fa grave.', notes:techniqueLine(['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do'],'left',[5,4,3,2,1,3,2,1],[1,2,3,1,2,3,4,5])},
    {id:'am-five', kind:'scale', hand:'right', title:'La menor, cinco dedos', subtitle:'La, Si, Do, Re y Mi agudos', emoji:'🌙', xp:30, hands:'El pulgar derecho va en La. Los dedos 1 a 5 cubren La, Si, Do, Re y Mi.', notes:techniqueLine(['La','Si','Do5','Re5','Mi5'],'right',FIVE,FIVE_BACK)},
    {id:'c-arp', kind:'arpeggio', hand:'right', title:'Arpegio de Do', subtitle:'Do, Mi, Sol y Do agudo', emoji:'🎹', xp:35, hands:'En el arpegio de Do, el pulgar va en Do y el meñique en Do agudo.', notes:techniqueLine(['Do','Mi','Sol','Do5'],'right',ARP4,ARP4_BACK)},
    {id:'g-arp', kind:'arpeggio', hand:'right', title:'Arpegio de Sol', subtitle:'Sol, Si, Re y Sol agudo', emoji:'🎹', xp:35, hands:'En el arpegio de Sol, el pulgar va en Sol y el meñique en Sol agudo.', notes:techniqueLine(['Sol','Si','Re5','Sol5'],'right',ARP4,ARP4_BACK)},
    {id:'f-arp', kind:'arpeggio', hand:'right', title:'Arpegio de Fa', subtitle:'Fa, La, Do y Fa agudo', emoji:'🎹', xp:35, hands:'En el arpegio de Fa, el pulgar va en Fa y el meñique en Fa agudo.', notes:techniqueLine(['Fa','La','Do5','Fa5'],'right',ARP4,ARP4_BACK)},
    {id:'am-arp', kind:'arpeggio', hand:'right', title:'Arpegio de La menor', subtitle:'La, Do y Mi agudos', emoji:'🌙', xp:35, hands:'En el arpegio de La menor, el pulgar va en La, el medio en Do y el meñique en Mi.', notes:techniqueLine(['La','Do5','Mi5'],'right',[1,3,5],[5,3,1])},
    {id:'g-five', kind:'drill', hand:'right', title:'Cinco dedos en Sol', subtitle:'Las cinco primeras notas de Sol mayor', emoji:'✋', xp:30, hands:'El pulgar derecho va en Sol. Los dedos 1 a 5 cubren Sol, La, Si, Do y Re.', notes:techniqueLine(['Sol','La','Si','Do5','Re5'],'right',FIVE,FIVE_BACK)},
    {id:'c-turn', kind:'drill', hand:'right', title:'Giro de Do', subtitle:'Cinco dedos, ida y vuelta', emoji:'🔄', xp:25, hands:'El pulgar derecho va en Do central. Los dedos 1 a 5 cubren Do, Re, Mi, Fa y Sol.', notes:techniqueLine(['Do','Re','Mi','Fa','Sol'],'right',FIVE,FIVE_BACK)}
  ];
  const COURSES = [
    {id:'month', title:'El primer mes', subtitle:'Del primer Do a leer el pentagrama', emoji:'📅', blurb:'La mano derecha, más notas y la lectura. Lo que ya completaste sigue contando.', steps:[
      {kind:'lesson', id:'l1'}, {kind:'lesson', id:'l2'}, {kind:'lesson', id:'l3'}, {kind:'lesson', id:'l4'}, {kind:'lesson', id:'l5'},
      {kind:'lesson', id:'l6'}, {kind:'lesson', id:'l7'}, {kind:'lesson', id:'l8'},
      {kind:'song', id:'twinkle'}, {kind:'lesson', id:'l9'}
    ]},
    {id:'left', title:'La mano izquierda', subtitle:'Clave de fa y las dos manos', emoji:'🤚', blurb:'La posición de Do, la clave de fa, la escala grave y una pieza a dos manos.', steps:[
      {kind:'lesson', id:'l11'}, {kind:'lesson', id:'l12'}, {kind:'lesson', id:'l13'}, {kind:'gym', id:'c-scale-lh'}, {kind:'lesson', id:'l14'}, {kind:'song', id:'musette'}
    ]},
    {id:'rhythm', title:'Leer el ritmo', subtitle:'Figuras, compases y canciones', emoji:'🥁', blurb:'De las figuras de la lección a piezas con negras, blancas y compás de tres.', steps:[
      {kind:'lesson', id:'l9'}, {kind:'lesson', id:'l10'}, {kind:'song', id:'ode'}, {kind:'song', id:'quinta'}, {kind:'song', id:'cuna'}, {kind:'song', id:'minuet'}
    ]}
  ];
  function midiEvent(status, data1, data2){
    const command=Number(status)&0xf0;
    if(command===0xb0&&Number(data1)===64) return {type:'sustain', down:Number(data2)>=64};
    if(command===0x90&&Number(data2)>0) return {type:'note', note:Number(data1)};
    return {type:'ignore'};
  }
  function midiNoteName(number){
    const value=Number(number);
    if(!Number.isInteger(value)) return null;
    const octave=Math.floor(value/12)-1;
    const key=['Do',null,'Re',null,'Mi','Fa',null,'Sol',null,'La',null,'Si'][value%12];
    if(!key) return null;
    const name=octave===3?key+'3':octave===4?key:octave===5?key+'5':null;
    return name&&FREQ[name]?name:null;
  }
  function skillScores(progress){
    const saved=progress&&typeof progress==='object'?progress:{};
    const history=Array.isArray(saved.sessionHistory)?saved.sessionHistory:[];
    const average=key=>{
      const nums=history.map(row=>row&&row[key]).filter(finiteNumber);
      if(!nums.length) return 0;
      return Math.round(nums.reduce((sum,n)=>sum+n,0)/nums.length);
    };
    const completed=saved.completed&&typeof saved.completed==='object'?saved.completed:{};
    const readingIds=['l9','l10','l11','l12'];
    const reading=Math.round(readingIds.filter(id=>completed[id]).length/readingIds.length*100);
    const gym=saved.gym&&typeof saved.gym==='object'?saved.gym:{};
    const stars=Object.values(gym).reduce((sum,row)=>sum+(Number(row&&row.stars)||0),0);
    const cap=Math.max(1, TECHNIQUE.length*3);
    return {reading, rhythm:average('rhythm'), accuracy:average('accuracy'), technique:Math.min(100, Math.round(stars/cap*100))};
  }
  function courseStepDone(step, progress){
    const saved=progress&&typeof progress==='object'?progress:{};
    if(!step) return false;
    if(step.kind==='lesson') return !!(saved.completed && saved.completed[step.id]);
    if(step.kind==='song') return !!(saved.songScores && Number(saved.songScores[step.id])>=1);
    if(step.kind==='gym') return !!(saved.gym && saved.gym[step.id] && Number(saved.gym[step.id].stars)>=1);
    return false;
  }

  function quantizeBeat(beat, grid, loopBeats){
    const loop=Math.max(1, Number(loopBeats)||16);
    const wrapped=((Number(beat)||0)%loop+loop)%loop;
    if(grid!=='q'&&grid!=='e'){
      const quant=Math.round(wrapped*100)/100;
      // Keep within [0, loop) even when rounding lands exactly on the loop boundary.
      return quant>=loop ? loop-0.01 : quant;
    }
    const step=grid==='q'?1:0.5;
    const snapped=Math.round(wrapped/step)*step;
    return Math.round((snapped%loop)*4)/4;
  }
  function midiFromName(name){
    const text=String(name||'');
    const high=text.endsWith('5');
    const low=text.endsWith('3');
    const base=high||low?text.slice(0,-1):text;
    const index=SOLFEGE.indexOf(base);
    if(index<0) return null;
    const octave=low?3:high?5:4;
    return (octave+1)*12+WHITE[index];
  }
  function sanitizeProjects(list){
    if(!Array.isArray(list)) return [];
    const out=[];
    list.forEach(project=>{
      if(!project||typeof project!=='object') return;
      const id=String(project.id||'').replace(/[^a-z0-9]/g,'').slice(0,12);
      if(!id) return;
      const title=String(project.title||'Boceto').replace(/[<>]/g,'').trim().slice(0,40)||'Boceto';
      const bpm=Math.min(160, Math.max(40, Math.round(Number(project.bpm)||80)));
      const bars=project.bars===2?2:4;
      const quantize=project.quantize==='q'?'q':project.quantize==='e'?'e':'off';
      const loop=bars*4;
      const layers=[];
      (Array.isArray(project.layers)?project.layers:[]).slice(0,4).forEach(layer=>{
        const notes=[];
        (Array.isArray(layer&&layer.notes)?layer.notes:[]).slice(0,64).forEach(note=>{
          const name=String(note&&note.name||'');
          if(!FREQ[name]||midiFromName(name)==null) return;
          let beat=((Number(note.beat)||0)%loop+loop)%loop;
          beat=Math.round(beat*100)/100;
          if(beat>=loop) beat=0;
          let beats=Math.min(4, Math.max(0.05, Number(note.beats)||1));
          if(beat+beats>loop) beats=Math.round((loop-beat)*100)/100;
          if(beats<=0) return;
          notes.push({name, beat, beats});
        });
        if(notes.length) layers.push({notes});
      });
      out.push({id, title, bpm, bars, quantize, layers});
    });
    return out.slice(-8);
  }
  function writeVLQ(value){
    let n=Math.max(0, value|0);
    const bytes=[n&0x7f];
    n>>=7;
    while(n>0){
      bytes.push((n&0x7f)|0x80);
      n>>=7;
    }
    return bytes.reverse();
  }
  function encodeMidi(project){
    const clean=sanitizeProjects([project])[0];
    if(!clean) return new Uint8Array();
    const division=480;
    const tempo=Math.round(60000000/clean.bpm);
    const title=clean.title.split('').map(ch=>ch.charCodeAt(0)).filter(code=>code>=32&&code<=255).slice(0,40);
    const label=title.length?title:[...'Sonata'].map(ch=>ch.charCodeAt(0));
    const endTick=clean.bars*4*division;
    const timed=[
      {tick:0, data:[0xff,0x51,0x03,(tempo>>16)&0xff,(tempo>>8)&0xff,tempo&0xff]},
      {tick:0, data:[0xff,0x58,0x04,4,2,24,8]},
      {tick:0, data:[0xff,0x03,label.length].concat(label)}
    ];
    const notesByNum=new Map();
    clean.layers.forEach(layer=>{
      layer.notes.forEach(note=>{
        const num=midiFromName(note.name);
        if(num==null) return;
        const start=Math.round(note.beat*division);
        // MIDI exports must have non-zero duration, but extending to a full sixteenth can
        // accidentally create overlap between adjacent short notes of the same pitch.
        const minEnd=start+1;
        const endCandidate=Math.round((note.beat+note.beats)*division);
        const end=Math.min(endTick, Math.max(minEnd, endCandidate));
        if(end<=start) return;
        const arr=notesByNum.get(num)||[];
        arr.push({start, end});
        notesByNum.set(num, arr);
      });
    });

    // MIDI note-offs (same pitch/channel) cut off any overlapping notes for that pitch.
    Array.from(notesByNum.entries()).forEach(([num, arr])=>{
      arr.sort((a,b)=>a.start-b.start||a.end-b.end);
      let compStart=arr[0].start, compEnd=arr[0].end;
      // 0.05 beats is the shortest stored note. A smaller overlap is rounding, not a held note.
      const TINY=24;
      const emit=(start,end)=>{
        if(end<=start) return;
        timed.push({tick:start, data:[0x90, num, 80]});
        timed.push({tick:end, data:[0x80, num, 0]});
      };
      for(let i=1;i<arr.length;i++){
        let {start, end}=arr[i];
        // A tick or two of overlap is rounding, not one held note. Keep both attacks.
        if(start<compEnd-TINY){
          compEnd=Math.max(compEnd, end);
          continue;
        }
        if(start<compEnd){
          if(start>compStart) compEnd=start;
          else{
            compEnd=compStart+1;
            if(start<compEnd) start=compEnd;
          }
        }
        emit(compStart, compEnd);
        compStart=start;
        compEnd=Math.max(end, start+1);
      }
      emit(compStart, compEnd);
    });
    timed.push({tick:endTick, data:[0xff,0x2f,0x00]});
    timed.sort((a,b)=>a.tick-b.tick||a.data[0]-b.data[0]);
    const track=[];
    let last=0;
    timed.forEach(item=>{
      writeVLQ(item.tick-last).forEach(byte=>track.push(byte));
      last=item.tick;
      item.data.forEach(byte=>track.push(byte));
    });
    const header=[0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,(division>>8)&0xff,division&0xff];
    const length=track.length;
    const chunk=[0x4d,0x54,0x72,0x6b,(length>>24)&0xff,(length>>16)&0xff,(length>>8)&0xff,length&0xff].concat(track);
    return Uint8Array.from(header.concat(chunk));
  }
  function bytesToB64Url(text){
    const bytes=new TextEncoder().encode(String(text));
    let bin='';
    bytes.forEach(byte=>{bin+=String.fromCharCode(byte);});
    return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function b64UrlToText(value){
    const clean=String(value||'').replace(/-/g,'+').replace(/_/g,'/');
    if(!/^[A-Za-z0-9+/]*$/.test(clean)) throw new Error('bad');
    const pad=clean.length%4?'='.repeat(4-(clean.length%4)):'';
    const bin=atob(clean+pad);
    const bytes=Uint8Array.from(bin, ch=>ch.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function shareIdOk(id, kind){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)?$/.test(id)) return false;
    const list=kind==='song'?SONGS:LESSONS;
    return list.some(item=>item.id===id);
  }
  function encodeShare(kind, value){
    if(kind==='song'||kind==='lesson'){
      const id=String(value||'');
      return shareIdOk(id, kind)?`v1.${kind}.${id}`:'';
    }
    if(kind==='import'){
      const clean=sanitizeUserSongs([value])[0];
      if(!clean) return '';
      const packed=bytesToB64Url(JSON.stringify({title:clean.title, notes:clean.notes, meter:clean.meter, grade:clean.grade}));
      const hash=`v1.import.${packed}`;
      return hash.length>1800?'':hash;
    }
    if(kind!=='sketch') return '';
    const clean=sanitizeProjects([value])[0];
    if(!clean||!clean.layers.length) return '';
    const packed=bytesToB64Url(JSON.stringify({title:clean.title,bpm:clean.bpm,bars:clean.bars,quantize:clean.quantize,layers:clean.layers}));
    const hash=`v1.sketch.${packed}`;
    return hash.length>1800?'':hash;
  }
  function decodeShare(hash){
    const text=String(hash||'').replace(/^#/,'').slice(0,1800);
    const parts=text.split('.');
    if(parts.length<3||parts[0]!=='v1') return {ok:false};
    const kind=parts[1];
    if(kind==='song'||kind==='lesson'){
      const id=parts.slice(2).join('.');
      if(!shareIdOk(id, kind)) return {ok:false};
      return {ok:true, kind, id};
    }
    if(kind==='import'){
      try{
        const payload=parts.slice(2).join('.');
        if(payload.length>1790) return {ok:false};
        const json=b64UrlToText(payload);
        if(json.length>12000) return {ok:false};
        const raw=JSON.parse(json);
        if(!raw||typeof raw!=='object'||Array.isArray(raw)) return {ok:false};
        const clean=sanitizeUserSongs([{id:'u0', title:raw.title, notes:raw.notes, meter:raw.meter, grade:raw.grade}])[0];
        if(!clean) return {ok:false};
        return {ok:true, kind, song:{title:clean.title, notes:clean.notes, meter:clean.meter, grade:clean.grade, genre:'propia', emoji:'📄'}};
      }catch(e){
        return {ok:false};
      }
    }
    if(kind!=='sketch') return {ok:false};
    try{
      const payload=parts.slice(2).join('.');
      if(payload.length>1790) return {ok:false};
      const json=b64UrlToText(payload);
      if(json.length>6000) return {ok:false};
      const raw=JSON.parse(json);
      if(!raw||typeof raw!=='object'||Array.isArray(raw)) return {ok:false};
      const clean=sanitizeProjects([{id:'shared', title:raw.title, bpm:raw.bpm, bars:raw.bars, quantize:raw.quantize, layers:raw.layers}])[0];
      if(!clean||!clean.layers.length) return {ok:false};
      return {ok:true, kind, project:clean};
    }catch(e){
      return {ok:false};
    }
  }
  const CHORD_ROOTS = [
    {slug:'c', en:'C', es:'Do', semi:0},
    {slug:'c-sharp', en:'C♯', es:'Do♯', semi:1},
    {slug:'d', en:'D', es:'Re', semi:2},
    {slug:'e-flat', en:'E♭', es:'Mi♭', semi:3},
    {slug:'e', en:'E', es:'Mi', semi:4},
    {slug:'f', en:'F', es:'Fa', semi:5},
    {slug:'f-sharp', en:'F♯', es:'Fa♯', semi:6},
    {slug:'g', en:'G', es:'Sol', semi:7},
    {slug:'a-flat', en:'A♭', es:'La♭', semi:8},
    {slug:'a', en:'A', es:'La', semi:9},
    {slug:'b-flat', en:'B♭', es:'Si♭', semi:10},
    {slug:'b', en:'B', es:'Si', semi:11}
  ];
  const TAUGHT_NOTE = {
    60:'Do', 62:'Re', 64:'Mi', 65:'Fa', 67:'Sol', 69:'La', 71:'Si',
    72:'Do5', 74:'Re5', 76:'Mi5', 77:'Fa5', 79:'Sol5'
  };
  function chordBySlug(slug){
    const match=String(slug||'').match(/^([a-g](?:-sharp|-flat)?)-(major|minor)$/);
    if(!match) return null;
    const root=CHORD_ROOTS.find(item=>item.slug===match[1]);
    if(!root) return null;
    const minor=match[2]==='minor';
    const midis=[0, minor?3:4, 7].map(step=>60+root.semi+step);
    const notes=midis.map(midi=>TAUGHT_NOTE[midi]||null);
    return {
      slug:`${root.slug}-${match[2]}`,
      minor,
      root:root.en,
      esRoot:root.es,
      midis,
      notes:notes.every(Boolean)?notes:null
    };
  }
  function chordDrill(slug){
    const chord=chordBySlug(slug);
    if(!chord) return null;
    const name=chord.minor?`${chord.esRoot} menor`:`${chord.esRoot} mayor`;
    if(!chord.notes) return {playable:false, title:`Acorde de ${name}`};
    return {playable:true, title:`Acorde de ${name}`, notes:chord.notes.slice()};
  }
  function euroAmount(cents){
    const n=Math.max(0, Math.round(Number(cents)||0));
    return `${Math.floor(n/100)},${String(n%100).padStart(2,'0')} €`;
  }
  function billingFacts(cfg, now){
    if(!cfg||cfg.payments!==true) return null;
    const month=euroAmount(cfg.prices&&cfg.prices.month&&cfg.prices.month.amount);
    const year=euroAmount(cfg.prices&&cfg.prices.year&&cfg.prices.year.amount);
    const start=now instanceof Date?now:new Date();
    const end=new Date(start.getFullYear(), start.getMonth(), start.getDate());
    end.setDate(end.getDate()+Math.max(1, Math.round(Number(cfg.trialDays)||7)));
    const trialEnd=`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}-${String(end.getDate()).padStart(2,'0')}`;
    return {
      month, year, trialEnd,
      summary:`Premium cuesta ${month} al mes o ${year} al año. La prueba de 7 días es solo del plan anual y termina el ${trialEnd}.`,
      cancel:`Para cancelar, abre Perfil y pulsa Cancelar suscripción. Es un solo toque. Si lo haces antes del ${trialEnd}, el año no se cobra.`,
      canceled:`Suscripción cancelada. El año que empezaría el ${trialEnd} no se cobra.`
    };
  }
  // ---- Sincronización de progreso entre dispositivos ----
  const SYNC_DEVICE_KEYS=['entitlement','email','micChoice','micDebug','midiId','midiOn','latencyMs','centsTolerance','takes','billingCanceled','survey'];
  const SYNC_MAX=['xp','coins','streak','bestStreak','dailyChestStreak','freezeTokens','skinBonusDays','sightLevel','rhythmLevel','handsLevel'];
  const SYNC_DATES=['lastDay','dailyCoinDate','dailyChestDate','eventChestMonth','reminderDate'];
  const SYNC_UNION=['ownedSkins','ownedNoteSkins','ownedCelebrations','favourites','recentSongs','practiceDays','invites','handPosSkip','userSongs','projects','improvTakes','sessionHistory'];
  const SYNC_DEEP=['completed','gym','songScores','chests','practiceLog','missedNotes','sessionDays','missionStats','claimedMissions','musicianship'];
  const SYNC_OR=['welcomeDone','funnelDone','noteNamesChosen'];
  const SYNC_CAPS={recentSongs:12,improvTakes:20,sessionHistory:30,projects:8,userSongs:60};
  const isPlain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const clone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
  function profilesOf(source){
    const attached=attachProfiles(source);
    const library={};
    Object.entries(attached.library).forEach(([id,snap])=>{if(isPlain(snap)) library[id]=snap;});
    const roster=attached.roster.filter(item=>library[item.id]);
    return {activeProfile:library[attached.activeProfile]?attached.activeProfile:(roster[0]&&roster[0].id)||'p1', roster, library};
  }
  function learnerHasProgress(learner){
    const s=isPlain(learner)?learner:{};
    const count=value=>isPlain(value)?Object.keys(value).length:(Array.isArray(value)?value.length:0);
    return (Number(s.xp)||0)>0||(Number(s.coins)||0)>0||(Number(s.streak)||0)>0
      ||['completed','songScores','chests','gym','practiceLog','sessionDays','claimedMissions'].some(key=>count(s[key])>0)
      ||['userSongs','favourites','projects','improvTakes','practiceDays','ownedSkins'].some(key=>key==='ownedSkins'?count(s[key])>1:count(s[key])>0);
  }
  function hasMeaningfulProgress(state){
    const profiles=profilesOf(state);
    return Object.values(profiles.library).some(learnerHasProgress);
  }
  function progressPayload(state){
    const profiles=profilesOf(state);
    const library={};
    Object.entries(profiles.library).forEach(([id,snap])=>{
      const copy=clone(snap)||{};
      SYNC_DEVICE_KEYS.forEach(key=>{delete copy[key];});
      if(copy.noteNamesChosen!==true) delete copy.noteNames; // sigue al idioma de cada dispositivo
      library[id]=copy;
    });
    return {version:1, activeProfile:profiles.activeProfile, roster:clone(profiles.roster), library};
  }
  function unionList(key,first,second){
    const out=[];const seen=new Set();
    [first,second].forEach(list=>{
      (Array.isArray(list)?list:[]).forEach(item=>{
        if(item==null) return;
        const id=isPlain(item)&&item.id!=null?'id:'+item.id:JSON.stringify(item);
        if(seen.has(id)) return;
        seen.add(id);out.push(item);
      });
    });
    if(key==='practiceDays') out.sort();
    const cap=SYNC_CAPS[key];
    return cap&&out.length>cap?(key==='recentSongs'?out.slice(0,cap):out.slice(-cap)):out;
  }
  function deepMerge(first,second){
    if(isPlain(first)&&isPlain(second)){
      const out={};
      new Set([...Object.keys(first),...Object.keys(second)]).forEach(key=>{
        out[key]=key in first?(key in second?deepMerge(first[key],second[key]):first[key]):second[key];
      });
      return out;
    }
    if(typeof first==='number'&&typeof second==='number') return Math.max(first,second);
    if(Array.isArray(first)&&Array.isArray(second)) return unionList('',first,second);
    return first===undefined||first===null?second:first;
  }
  // first = lado preferido en los valores sueltos (ajustes, perfil); nunca se pierde progreso del otro.
  function mergeLearner(first,second){
    const a=isPlain(first)?first:{};
    const b=isPlain(second)?second:{};
    const out={...b,...a};
    new Set([...Object.keys(a),...Object.keys(b)]).forEach(key=>{
      const x=a[key],y=b[key];
      if(SYNC_MAX.includes(key)) out[key]=Math.max(Number(x)||0,Number(y)||0);
      else if(SYNC_DATES.includes(key)) out[key]=[x,y].filter(v=>typeof v==='string'&&v).sort().pop()||'';
      else if(SYNC_UNION.includes(key)) out[key]=unionList(key,x,y);
      else if(SYNC_DEEP.includes(key)) out[key]=deepMerge(x,y)||{};
      else if(SYNC_OR.includes(key)) out[key]=!!(x||y);
      else if(x===undefined||x===null) out[key]=y;
    });
    return out;
  }
  // local y cloud: estados completos o cargas de progressPayload. preferCloud decide ajustes sueltos y perfil.
  function mergeProgressStates(local, cloud, options){
    const opts=options||{};
    const here=profilesOf(local);
    const there=profilesOf(cloud);
    const cloudOnly=cloud&&isPlain(cloud)&&Object.keys(cloud).length>0;
    if(!cloudOnly) return {activeProfile:here.activeProfile, roster:here.roster, library:here.library};
    const localHas=Object.values(here.library).some(learnerHasProgress);
    const adopt=opts.adoptCloud===true||!localHas;
    const preferCloud=adopt||opts.preferCloud===true;
    const keepDevice=(id,learner)=>{
      const mine=here.library[id];
      SYNC_DEVICE_KEYS.forEach(key=>{
        if(mine&&key in mine) learner[key]=mine[key]; else delete learner[key];
      });
      return learner;
    };
    const library={};
    const ids=[...new Set([...(preferCloud?[...Object.keys(there.library),...Object.keys(here.library)]:[...Object.keys(here.library),...Object.keys(there.library)])])];
    ids.forEach(id=>{
      const mine=here.library[id],theirs=there.library[id];
      if(adopt) library[id]=keepDevice(id,clone(theirs||mine));
      else if(mine&&theirs) library[id]=keepDevice(id,mergeLearner(preferCloud?theirs:mine,preferCloud?mine:theirs));
      else library[id]=clone(mine||theirs);
    });
    const order=preferCloud?[there.roster,here.roster]:[here.roster,there.roster];
    const roster=[];
    order.forEach(list=>list.forEach(item=>{
      if(library[item.id]&&!roster.some(r=>r.id===item.id)&&roster.length<12) roster.push(clone(item));
    }));
    const wanted=adopt?there.activeProfile:here.activeProfile;
    const activeProfile=roster.some(r=>r.id===wanted)?wanted:(roster[0]&&roster[0].id)||'p1';
    return {activeProfile, roster, library};
  }

  const api = {
    NOTES:FREQ, LETTER, TREBLE_Y, BASS_Y, BEATS, LINES, LESSONS, SONGS, TECHNIQUE, COURSES, CHEST_RANGES,
    solfege, isBass, beats, effectiveBpm, bumpTempo, focusedPitches, normalizeEvent, normalizeScore, stepPitches, leadPitch, stepHand,
    planSlices, suggestLevel, placementStart, placedBefore, nextPlanIndex, reviewDue, scheduleReview, addDays, GOAL_SONGS, upcomingWindow,
    songGenre, songHand, filterSongs, placementFrame, lessonOpen, parseMidi, parseMusicXml, practiceMinutes, backingEvents, leadSymbol, leadChartNotes, leadMelody, duetNotes, courseStepDone, latencyFromTaps, latencyTapIndex, weekReport, skillScores, coachDrill, midiEvent, midiNoteName,
    earHighLow, earInterval, earChord, echoPattern, sightPhrase, sightPlan, sightExercise, nextSightLevel,
    rhythmPlan, rhythmPattern, rhythmDelta, rhythmLateLimit, rhythmClose, nextRhythmLevel,
    handsPlan, handsPattern, nextHandsLevel,
    improvGroove, improvList, improvInScale, improvBeatEvents, improvScore,
    quantizeBeat, sanitizeProjects, encodeMidi, midiFromName, encodeShare, decodeShare,
    judgeTiming, midiStatus, pitchClass, noteDistance, micOctaveGlitch, micPenalty, scoreReason, chordBySlug, chordDrill, euroAmount, billingFacts, prevDate, chestTier, rollChestReward, claimDecision, seasonEvent, seasonReward, sanitizeProgress, premiumOffer, attachProfiles, PROFILE_AVATARS, sanitizeTakes, takeOverlay,
    drawCurrent, glyph, validateCatalog, cosmeticSet,
    mergeProgressStates, progressPayload, hasMeaningfulProgress, SYNC_DEVICE_KEYS
  };
  if(typeof window!=='undefined') window.SonataMusic = api;
  if(typeof module!=='undefined') module.exports = api;
})();
