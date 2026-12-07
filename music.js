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
  const BASS_Y = {Do3:69, Re3:62, Mi3:55, Fa3:48, Sol3:41, La3:34, Si3:27, Do:20};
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
    return {right, left, dur, rest:false, chord:item.chord||''};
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

  function judgeTiming(deltaBeats){
    if(!Number.isFinite(deltaBeats)) return 'on';
    if(Math.abs(deltaBeats) <= 0.22) return 'on';
    return deltaBeats < 0 ? 'early' : 'late';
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

  function dateOk(value){return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value);}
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
      missedNotes: missed,
      streakFreeze: source.streakFreeze!==false,
      streakFreezeReady: source.streakFreezeReady!==false,
      dailyChestDate: dateOk(source.dailyChestDate) ? source.dailyChestDate : '',
      dailyChestStreak: Math.max(0, Math.floor(Number(source.dailyChestStreak)||0)),
      dailyChestGate: source.dailyChestGate!==false,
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
      musicianship: sanitizeMusicianship(source.musicianship)
    };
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
      if(typeof id==='string' && /^[a-z0-9]+$/.test(id) && !out.includes(id)) out.push(id);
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
      if(!/^[a-z0-9]+$/.test(id)) continue;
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
  function addDays(iso, days){
    const [y,m,d]=String(iso||'').split('-').map(Number);
    const dt=new Date(y||2026, (m||1)-1, d||1);
    dt.setDate(dt.getDate()+days);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  }
  function planSlices(minutes){
    const goal=Number(minutes)||10;
    if(goal<=5) return {warm:1, skill:1, song:2, review:1};
    if(goal<=10) return {warm:2, skill:3, song:3, review:2};
    return {warm:3, skill:4, song:5, review:3};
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

  const LESSONS = [
    {id:'l1',unit:1,title:'Conoce el piano',subtitle:'Las teclas blancas',emoji:'🎹',notes:['Do','Re','Mi','Do'],xp:50,tip:'Comienza por la tecla Do; la tecla se ilumina cuando aciertas.'},
    {id:'l2',unit:1,title:'Tus primeras notas',subtitle:'Do, Re y Mi',emoji:'♫',notes:['Do','Re','Mi','Mi','Re','Do'],xp:60,tip:'Toca cada nota en el orden indicado.'},
    {id:'l3',unit:1,title:'Encuentra el Do',subtitle:'Aprende a orientarte',emoji:'🎼',notes:['Do','Sol','Do','Mi','Do','Do'],xp:70,tip:'El Do está justo antes de dos teclas negras.'},
    {id:'l4',unit:1,title:'El primer ritmo',subtitle:'Practica una secuencia',emoji:'🥁',notes:['Do','Do','Re','Re','Mi','Re','Do'],xp:80,tip:'Primero la precisión; el ritmo exacto llegará más adelante.'},
    {id:'l5',unit:1,title:'Tu primera melodía',subtitle:'¡Completa la unidad!',emoji:'⭐',notes:['Do','Re','Mi','Sol','Mi','Re','Do','Do'],xp:100,tip:'Junta todo lo que ya has practicado.'},
    {id:'l6',unit:2,title:'Mano derecha',subtitle:'Nuevas combinaciones',emoji:'✋',notes:['Mi','Fa','Sol','La','Sol','Fa','Mi'],xp:120,tip:'Un paso más: practica usando varios dedos.'},
    {id:'l7',unit:2,title:'Melodías intermedias',subtitle:'Más notas, más música',emoji:'🎶',notes:['Do','Mi','Sol','La','Sol','Mi','Re','Do'],xp:135,tip:'Escucha cada nota y tócalas en orden.'},
    {id:'l8',unit:2,title:'Concierto Sonata',subtitle:'Reto de fin de unidad',emoji:'🏆',notes:['Do','Re','Mi','Fa','Sol','La','Sol','Fa','Mi','Re','Do'],xp:160,tip:'Tu concierto final de esta primera versión.'},
    {id:'l9',unit:3,free:true,after:'l5',title:'Leer en el pentagrama',subtitle:'Do, Mi y Sol',emoji:'🎼',notes:['Do','Mi','Sol','Fa','Re','Sol','Mi','Do'],xp:80,tip:'Mira el pentagrama: el Do central va en la línea adicional de abajo.'},
    {id:'l10',unit:3,free:true,after:'l9',title:'Figuras de ritmo',subtitle:'Negra, blanca, redonda y corchea',emoji:'🥁',meter:4,rhythm:true,notes:[
      n('Do','q'), n('Do','h'), n('Do','w'), n('Mi','e'), n('Mi','e'), rest('q'), n('Sol','q'), n('Do','h')
    ],xp:90,tip:'La negra vale un pulso, la blanca dos, la redonda cuatro y la corchea medio pulso.'},
    {id:'l11',unit:3,free:true,after:'l10',title:'Posición de Do',subtitle:'Cinco dedos, de Do a Sol',emoji:'🤚',notes:[
      n('Do','q'), n('Re','q'), n('Mi','q'), n('Fa','q'), n('Sol','h'), n('Fa','q'), n('Mi','q'), n('Re','q'), n('Do','h')
    ],xp:90,tip:'Pulgar derecho en Do central. Los dedos 1 a 5 cubren Do, Re, Mi, Fa y Sol.'},
    {id:'l12',unit:3,free:true,after:'l11',title:'Posición de Sol',subtitle:'De Sol a Re agudo',emoji:'✋',notes:[
      n('Sol','q'), n('La','q'), n('Si','q'), n('Do5','q'), n('Re5','h'), n('Do5','q'), n('Si','q'), n('La','q'), n('Sol','h')
    ],xp:100,tip:'Mueve la mano: ahora el pulgar derecho va en Sol.'},
    {id:'l13',unit:3,free:true,after:'l12',fixedHand:'left',title:'Mano izquierda',subtitle:'Clave de fa, de Do grave a Sol grave',emoji:'🤚',notes:[
      {left:['Do3'],dur:'q'}, {left:['Re3'],dur:'q'}, {left:['Mi3'],dur:'q'}, {left:['Fa3'],dur:'q'}, {left:['Sol3'],dur:'h'},
      {left:['Fa3'],dur:'q'}, {left:['Mi3'],dur:'q'}, {left:['Re3'],dur:'q'}, {left:['Do3'],dur:'h'}
    ],xp:100,tip:'En la clave de fa el pulgar izquierdo va en Sol grave, a la derecha de esa mano.'},
    {id:'l14',unit:3,free:true,after:'l13',fixedHand:'both',title:'Las dos manos',subtitle:'Pentagrama grande',emoji:'🙌',notes:[
      n('Do','q'), {left:['Do3'],dur:'q'}, n('Mi','q'), {left:['Mi3'],dur:'q'}, n('Sol','h'), {left:['Sol3'],dur:'h'},
      {right:['Do','Mi','Sol'], left:['Do3'], dur:'h', chord:'Do'},
      {right:['Sol','Si','Re5'], left:['Sol3'], dur:'h', chord:'Sol'}
    ],xp:120,tip:'Arriba, clave de sol. Abajo, clave de fa. Cuando suenan juntas, toca las dos manos.'},
    {id:'l15',unit:3,free:true,after:'l14',fixedHand:'right',title:'Acordes de Do, Fa, Sol y Lam',subtitle:'Tres notas a la vez',emoji:'🎹',chord:true,notes:[
      chord('Do',['Do','Mi','Sol'],'h'), chord('Fa',['Fa','La','Do5'],'h'), chord('Sol',['Sol','Si','Re5'],'h'), chord('Lam',['La','Do5','Mi5'],'h'),
      chord('Do',['Do','Mi','Sol'],'q'), chord('Fa',['Fa','La','Do5'],'q'), chord('Sol',['Sol','Si','Re5'],'q'), chord('Do',['Do','Mi','Sol'],'h')
    ],xp:120,tip:'En la pantalla, el teclado y el MIDI toca las tres notas. Con el micrófono basta la más grave: esa detección es aproximada.'}
  ];

  const SONGS = [
    {id:'s1',title:'Paseo de Do',emoji:'🌿',desc:'Melodía original · Fácil',premium:false,grade:'fácil',notes:['Do','Re','Mi','Sol','Mi','Re','Do']},
    {id:'s2',title:'Brisa azul',emoji:'☁️',desc:'Melodía original · Fácil',premium:false,grade:'fácil',notes:['Mi','Sol','La','Sol','Mi','Re','Do']},
    {id:'birthday',title:'Cumpleaños feliz',emoji:'🎂',desc:'Melodía tradicional · Fácil · Letras G A B C D E F',premium:false,grade:'fácil',notes:['Sol','Sol','La','Sol','Do5','Si','Sol','Sol','La','Sol','Re5','Do5','Sol','Sol','Sol5','Mi5','Do5','Si','La','Fa5','Fa5','Mi5','Do5','Re5','Do5'],keyboard:'birthday'},
    {id:'s3',title:'Camino al sol',emoji:'🌅',desc:'Melodía original · Intermedio',premium:true,grade:'medio',notes:['Do','Mi','Fa','Sol','La','Do5','La','Sol','Mi']},
    {id:'s4',title:'Estrellas Sonata',emoji:'✨',desc:'Melodía original · Intermedio',premium:true,grade:'medio',notes:['Sol','La','Si','Do5','Si','La','Sol','Mi','Do']},
    {id:'ode',title:'Himno de la alegría',emoji:'🎶',desc:'Dominio público · Fácil · Beethoven',premium:false,grade:'fácil',meter:4,notes:[
      n('Mi','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Sol','q'),n('Fa','q'),n('Mi','q'),n('Re','q'),
      n('Do','q'),n('Do','q'),n('Re','q'),n('Mi','q'), n('Mi','q'),n('Re','q'),n('Re','h'),
      n('Mi','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Sol','q'),n('Fa','q'),n('Mi','q'),n('Re','q'),
      n('Do','q'),n('Do','q'),n('Re','q'),n('Mi','q'), n('Re','q'),n('Do','q'),n('Do','h')
    ]},
    {id:'twinkle',title:'Estrellita',emoji:'⭐',desc:'Dominio público · Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Do','q'),n('Do','q'),n('Sol','q'),n('Sol','q'), n('La','q'),n('La','q'),n('Sol','h'),
      n('Fa','q'),n('Fa','q'),n('Mi','q'),n('Mi','q'), n('Re','q'),n('Re','q'),n('Do','h'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Fa','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Fa','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Do','q'),n('Do','q'),n('Sol','q'),n('Sol','q'), n('La','q'),n('La','q'),n('Sol','h'),
      n('Fa','q'),n('Fa','q'),n('Mi','q'),n('Mi','q'), n('Re','q'),n('Re','q'),n('Do','h')
    ]},
    {id:'frere',title:'Frère Jacques',emoji:'🔔',desc:'Dominio público · Fácil · ronda francesa',premium:false,grade:'fácil',notes:[
      n('Do','q'),n('Re','q'),n('Mi','q'),n('Do','q'), n('Do','q'),n('Re','q'),n('Mi','q'),n('Do','q'),
      n('Mi','q'),n('Fa','q'),n('Sol','h'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Sol','e'),n('La','e'),n('Sol','e'),n('Fa','e'),n('Mi','q'),n('Do','q'),
      n('Sol','e'),n('La','e'),n('Sol','e'),n('Fa','e'),n('Mi','q'),n('Do','q'),
      n('Do','q'),{left:['Sol3'],dur:'q'},n('Do','h'),
      n('Do','q'),{left:['Sol3'],dur:'q'},n('Do','h')
    ]},
    {id:'jingle',title:'Jingle Bells',emoji:'🛷',desc:'Dominio público · Medio · Pierpont, 1857',premium:false,grade:'medio',notes:[
      n('Mi','q'),n('Mi','q'),n('Mi','h'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Mi','q'),n('Sol','q'),n('Do','q'),n('Re','q'), n('Mi','w'),
      n('Fa','q'),n('Fa','q'),n('Fa','q'),n('Fa','q'), n('Fa','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Mi','q'),n('Re','q'),n('Re','q'),n('Mi','q'), n('Re','h'),n('Sol','h'),
      n('Mi','q'),n('Mi','q'),n('Mi','h'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Mi','q'),n('Sol','q'),n('Do','q'),n('Re','q'), n('Mi','w'),
      n('Fa','q'),n('Fa','q'),n('Fa','q'),n('Fa','q'), n('Fa','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Sol','q'),n('Sol','q'),n('Fa','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'mary',title:'Mary tenía un corderito',emoji:'🐑',desc:'Dominio público · Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Mi','q'),n('Re','q'),n('Do','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Mi','h'),
      n('Re','q'),n('Re','q'),n('Re','h'), n('Mi','q'),n('Sol','q'),n('Sol','h'),
      n('Mi','q'),n('Re','q'),n('Do','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Mi','q'),n('Mi','q'),
      n('Re','q'),n('Re','q'),n('Mi','q'),n('Re','q'), n('Do','h')
    ]},
    {id:'london',title:'London Bridge',emoji:'🌉',desc:'Dominio público · Fácil · canción tradicional',premium:false,grade:'fácil',notes:[
      n('Sol','q'),n('La','q'),n('Sol','q'),n('Fa','q'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Re','q'),n('Mi','q'),n('Fa','h'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Sol','q'),n('La','q'),n('Sol','q'),n('Fa','q'), n('Mi','q'),n('Fa','q'),n('Sol','h'),
      n('Re','q'),n('Sol','q'),n('Mi','q'),n('Fa','q'), n('Re','q'),n('Do','h')
    ]},
    {id:'macdonald',title:'El viejo MacDonald',emoji:'🚜',desc:'Dominio público · Medio · canción tradicional',premium:false,grade:'medio',notes:[
      n('Sol','q'),n('Sol','q'),n('Sol','q'),n('Re','q'), n('Mi','q'),n('Mi','q'),n('Re','h'),
      n('Si','q'),n('Si','q'),n('La','q'),n('La','q'), n('Sol','h'),
      n('Re','q'),n('Re','q'),n('Sol','q'),n('Sol','q'), n('Sol','q'),n('Re','q'),n('Mi','q'),n('Mi','q'), n('Re','h'),
      n('Si','q'),n('Si','q'),n('La','q'),n('La','q'), n('Sol','h')
    ]},
    {id:'aura',title:'Aura Lee',emoji:'💜',desc:'Dominio público · Medio · simplificada, 1861',premium:false,grade:'medio',notes:[
      n('Mi','q'),n('Sol','q'),n('Do5','q'),n('Si','q'), n('La','q'),n('Sol','q'),n('Mi','q'),n('Do','q'),
      n('Re','q'),n('Fa','q'),n('Mi','q'),n('Re','q'), n('Do','h'),
      n('Mi','q'),n('Sol','q'),n('Do5','q'),n('Si','q'), n('La','q'),n('Sol','q'),n('Mi','q'),n('Do','q'),
      n('Re','q'),n('Fa','q'),n('Mi','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'saints',title:'When the Saints',emoji:'🎺',desc:'Dominio público · Medio · espiritual tradicional',premium:false,grade:'medio',notes:[
      n('Do','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Do5','q'),n('Do5','q'),n('Do5','h'),
      n('Mi','q'),n('Fa','q'),n('Sol','q'),n('Mi','q'), n('Do','q'),n('Mi','q'),n('Re','h'),
      n('Mi','q'),n('Mi','q'),n('Re','q'),n('Do','q'), n('Do','h'),
      n('Do','q'),n('Mi','q'),n('Fa','q'),n('Sol','q'), n('Mi','q'),n('Do','q'),n('Mi','q'),n('Re','q'), n('Do','w')
    ]},
    {id:'minuet',title:'Minueto en Sol',emoji:'🎻',desc:'Dominio público · Avanzado · Petzold, simplificado sin sostenidos',premium:false,grade:'avanzado',meter:3,pickup:1,notes:[
      n('Re5','q'),
      n('Si','q'),n('Sol','q'),n('La','q'), n('Si','q'),n('Do5','q'),n('Re5','q'), n('Do5','q'),n('Si','q'),n('La','q'), n('Si','t'),
      n('Re5','q'),n('Sol5','q'),n('Re5','q'), n('Sol5','q'),n('Re5','q'),n('Si','q'), n('La','q'),n('Re5','q'),n('Re5','q'), n('Sol','t')
    ]},
    {id:'canon',title:'Canon simplificado',emoji:'🔁',desc:'Dominio público · Avanzado · reducción en Do mayor del Canon de Pachelbel',premium:false,grade:'avanzado',fixedHand:'both',notes:[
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
    ]}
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
      return `<path d="M${x-7} ${y-18} l8 8 l-6 3 l8 10 l-10 -2 l4 -8 l-8 -3 z" fill="${color}"/>`;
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
      return `${ledger(y, x-16, x+16, LINES[0]+dy, LINES[LINES.length-1]+dy)}<ellipse cx="${x}" cy="${y}" rx="11" ry="8" transform="rotate(-18 ${x} ${y})" fill="${filled?color:'none'}" stroke="${color}" stroke-width="2.2"/>`;
    }).join('');
    const stem = step.dur==='w' ? '' : `<line x1="${stemX}" y1="${stemUp?top-1:bottom+1}" x2="${stemX}" y2="${stemY}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`;
    const flag = step.dur==='e' ? `<path d="M${stemX} ${stemY} q12 8 4 18" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>` : '';
    const dot = step.dur==='t' ? `<circle cx="${x+18}" cy="${bottom-6}" r="2.6" fill="${color}"/>` : '';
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
      return `<svg class="music-staff-svg" viewBox="0 0 360 130" role="img" aria-label="Partitura en clave de fa">${staffLines(24,336,0)}<text x="32" y="96" font-size="54" font-family="Georgia,serif" fill="#50758c">𝄢</text>${glyph(step,186,0,'#1686d9')}</svg>`;
    }
    const event = step && step.rest ? step : (step || {right:['Do'], left:[], dur:'q', rest:false});
    return `<svg class="music-staff-svg" viewBox="0 0 360 130" role="img" aria-label="Partitura en clave de sol">${staffLines(24,336,0)}<text x="34" y="88" font-size="60" font-family="Georgia,serif" fill="#50758c">𝄞</text>${glyph(event,186,0,'#1686d9')}</svg>`;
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

  const api = {
    NOTES:FREQ, LETTER, TREBLE_Y, BASS_Y, BEATS, LINES, LESSONS, SONGS, CHEST_RANGES,
    solfege, isBass, beats, effectiveBpm, bumpTempo, focusedPitches, normalizeEvent, normalizeScore, stepPitches, leadPitch, stepHand,
    planSlices, suggestLevel, reviewDue, scheduleReview, addDays, GOAL_SONGS, upcomingWindow,
    songGenre, songHand, filterSongs, parseMidi, parseMusicXml, practiceMinutes,
    earHighLow, earInterval, earChord, echoPattern, sightPhrase,
    judgeTiming, prevDate, chestTier, rollChestReward, claimDecision, sanitizeProgress,
    drawCurrent, glyph, validateCatalog
  };
  if(typeof window!=='undefined') window.SonataMusic = api;
  if(typeof module!=='undefined') module.exports = api;
})();
