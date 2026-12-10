/* Decide when the microphone should listen, pause, or be asked for again. No audio hardware. */
(() => {
  'use strict';
  const LISTENING_ROUTES = {play:true, calibrate:true, diagnose:true, musicianship:true, rhythm:true, composer:true, improv:true, hands:true};
  const SILENCE_MS = 2000;

  function createSession(){
    return {
      wanted:false,
      permission:'unknown',
      phase:'off',
      route:'home',
      contextState:'closed',
      trackLive:false,
      trackMuted:false,
      pitchReady:false,
      ignoreUntil:0,
      lastFrameAt:0,
      resumePending:false,
      reacquirePending:false,
      blockedKind:'',
      helpShown:false,
      watchdogNoted:false,
      debug:[]
    };
  }

  function log(session, message){
    session.debug.push(message);
    if(session.debug.length>12) session.debug.shift();
  }

  function listeningRoute(route){return !!LISTENING_ROUTES[route];}

  function statusLabel(session, now){
    if(session.phase==='blocked' || session.permission==='denied' || session.permission==='insecure' || session.permission==='unsupported') return 'blocked';
    if(session.ignoreUntil && now<session.ignoreUntil) return 'paused';
    if(session.phase==='nosignal') return 'nosignal';
    if(session.phase==='listening' && session.trackLive && !session.trackMuted && session.contextState==='running') return 'listening';
    if(session.wanted || session.phase==='paused') return 'paused';
    return 'paused';
  }

  function copyKey(label){
    if(label==='listening') return 'Escuchando tu piano';
    if(label==='blocked') return 'Micrófono bloqueado';
    if(label==='nosignal') return 'Sin señal de micrófono';
    return 'Micrófono en pausa';
  }

  function quietCopy(label){
    if(label==='blocked') return 'No te oímos: el permiso del micrófono está bloqueado. Ábrelo con el candado de la barra y pulsa Activar micrófono, o toca en la pantalla.';
    if(label==='paused') return 'El micrófono está en pausa, así que no te oímos. Pulsa Activar micrófono. Si el permiso está denegado, ábrelo en el candado de la barra.';
    return 'No te oímos. Acerca el dispositivo al piano, sube el volumen si es digital y comprueba que el micrófono no está silenciado. Si sigue en silencio, toca en la pantalla o con las letras.';
  }

  function noteContext(session, state, now){
    session.contextState=state||'closed';
    if(state==='suspended' || state==='interrupted'){
      session.resumePending=true;
      if(session.phase==='listening' || session.phase==='nosignal') session.phase='paused';
      log(session, state==='interrupted'?'El audio se interrumpió':'El audio quedó suspendido');
    }else if(state==='running' && session.trackLive && !session.trackMuted && !(session.ignoreUntil && now<session.ignoreUntil)){
      session.resumePending=false;
      session.phase='listening';
      session.watchdogNoted=false;
    }
    return session;
  }

  function noteVisibility(session, visible){
    if(!session.wanted) return 'none';
    if(!visible){
      log(session, 'La página quedó oculta');
      return 'none';
    }
    session.resumePending=true;
    log(session, 'La página volvió: reanudar el audio');
    if(session.trackLive && !session.trackMuted) return 'resume-context';
    session.reacquirePending=true;
    session.phase='paused';
    return 'reacquire';
  }

  function notePageShow(session){return noteVisibility(session, true);}
  function noteFocus(session){return noteVisibility(session, true);}

  function noteTrackEnded(session){
    session.trackLive=false;
    session.reacquirePending=true;
    session.resumePending=true;
    if(session.wanted && session.phase!=='blocked') session.phase='paused';
    log(session, 'La pista del micrófono terminó');
    return 'reacquire';
  }

  function noteTrackMuted(session, muted){
    session.trackMuted=!!muted;
    if(muted){
      session.reacquirePending=true;
      if(session.wanted && session.phase!=='blocked') session.phase='paused';
      log(session, 'La pista del micrófono quedó en silencio');
      return 'reacquire';
    }
    if(session.contextState==='running' && session.trackLive) session.phase='listening';
    return 'none';
  }

  function noteDeviceChange(session){
    if(!session.wanted) return 'none';
    session.reacquirePending=true;
    session.resumePending=true;
    session.phase='paused';
    log(session, 'Cambió el dispositivo de audio');
    return 'reacquire';
  }

  function noteFrame(session, now){
    session.lastFrameAt=now;
    session.watchdogNoted=false;
    if(session.ignoreUntil && now<session.ignoreUntil) return;
    if(session.trackLive && !session.trackMuted && session.contextState==='running' && session.phase!=='blocked'){
      session.phase='listening';
      session.resumePending=false;
      session.reacquirePending=false;
    }
  }

  function muteFor(session, until){
    if(until>session.ignoreUntil) session.ignoreUntil=until;
    log(session, 'Pausa breve para no oír el ejemplo');
  }

  function tick(session, now){
    if(!session.ignoreUntil || now<session.ignoreUntil) return 'paused';
    session.ignoreUntil=0;
    if(session.trackLive && !session.trackMuted && session.contextState==='running'){
      session.phase='listening';
      session.resumePending=false;
      log(session, 'El micrófono vuelve después del ejemplo');
      return 'listening';
    }
    if(session.wanted && session.phase!=='blocked'){
      session.resumePending=true;
      session.phase='paused';
    }
    return 'paused';
  }

  function watchdog(session, now){
    if(!session.wanted || session.phase==='blocked' || session.permission==='denied') return 'none';
    if(!listeningRoute(session.route)) return 'none';
    if(session.ignoreUntil && now<session.ignoreUntil) return 'none';
    const silent=!session.lastFrameAt || now-session.lastFrameAt>SILENCE_MS;
    if(!silent){
      session.watchdogNoted=false;
      return 'none';
    }
    if(session.watchdogNoted) return 'none';
    session.watchdogNoted=true;
    session.phase='nosignal';
    log(session, 'Sin fotogramas de audio: reintentar');
    if(!session.trackLive || session.trackMuted){
      session.reacquirePending=true;
      return 'reacquire';
    }
    session.resumePending=true;
    return 'resume-context';
  }

  function syncChoice(session, choice){
    const next=choice==='granted'||choice==='denied'||choice==='skipped'?choice:'unknown';
    session.helpShown=false;
    session.resumePending=false;
    session.reacquirePending=false;
    session.permission=next;
    session.wanted=next==='granted';
    if(next==='denied'){
      session.phase='blocked';
      session.blockedKind='denied';
      session.wanted=false;
      return 'stop';
    }
    if(next==='granted'){
      const live=session.trackLive && !session.trackMuted && session.contextState==='running';
      session.phase=live?'listening':'paused';
      if(!live) session.reacquirePending=true;
      return live?'keep':'wait-gesture';
    }
    session.phase='off';
    return 'stop';
  }

  function queueMicOpen(input){
    if(!input.pending) return 'open';
    if(input.sameEpoch) return 'join';
    if(input.gestureActive && input.listening && input.wanted) return 'wait-then-open';
    return 'wait-then-pause';
  }

  function onGesture(session){
    if(!listeningRoute(session.route)) return 'none';
    if(session.phase==='blocked' || session.permission==='denied' || session.permission==='insecure' || session.permission==='unsupported') return 'none';
    if(!session.wanted) return 'none';
    if(!session.pitchReady) return 'load-pitch';
    if(!session.trackLive || session.trackMuted || session.reacquirePending) return 'reacquire';
    if(session.resumePending || session.contextState==='suspended' || session.contextState==='interrupted') return 'resume-context';
    if(session.phase==='paused' || session.phase==='nosignal') return 'reacquire';
    return 'none';
  }

  function noteNavigation(session, route){
    session.route=route;
    if(!listeningRoute(route)){
      if(session.trackLive || session.phase==='listening') log(session, 'Micrófono en pausa al salir de la práctica');
      if(session.phase!=='blocked') session.phase=session.wanted?'paused':'off';
      return 'stop';
    }
    if(!session.wanted || session.permission!=='granted' || session.phase==='blocked') return 'none';
    if(!session.trackLive || session.trackMuted){
      session.reacquirePending=true;
      session.resumePending=true;
      session.phase='paused';
      log(session, 'Falta la pista al entrar en la práctica');
      return 'wait-gesture';
    }
    if(session.contextState==='suspended' || session.contextState==='interrupted'){
      session.resumePending=true;
      session.phase='paused';
      return 'resume-context';
    }
    session.phase='listening';
    return 'none';
  }

  function noteStopped(session){
    session.trackLive=false;
    session.trackMuted=false;
    session.contextState='closed';
    if(session.phase!=='blocked') session.phase=session.wanted?'paused':'off';
  }

  function noteGranted(session, contextState){
    session.wanted=true;
    session.permission='granted';
    session.trackLive=true;
    session.trackMuted=false;
    session.reacquirePending=false;
    session.blockedKind='';
    session.helpShown=false;
    session.contextState=contextState||'running';
    if(session.contextState==='running'){
      session.phase='listening';
      session.resumePending=false;
    }else{
      session.phase='paused';
      session.resumePending=true;
    }
  }

  function classifyError(name, secure){
    const secureContext=secure!==false;
    if(name==='NotAllowedError'||name==='PermissionDeniedError'||(name==='SecurityError'&&!secureContext)) return name==='SecurityError'?'insecure':'denied';
    if(name==='NotFoundError'||name==='DevicesNotFoundError') return 'missing';
    if(name==='NotReadableError'||name==='TrackStartError'||name==='AbortError') return 'busy';
    if(name==='SecurityError') return 'insecure';
    return 'denied';
  }
  function noteBlocked(session, kind){
    session.phase='blocked';
    session.blockedKind=kind||'denied';
    session.helpShown=true;
    session.trackLive=false;
    if(kind==='denied' || kind==='insecure' || kind==='unsupported') session.permission=kind;
    log(session, 'Permiso del micrófono: '+(session.blockedKind||'denied'));
  }

  const api={
    createSession, LISTENING_ROUTES, SILENCE_MS, listeningRoute, statusLabel, copyKey, quietCopy, log,
    noteContext, noteVisibility, notePageShow, noteFocus, noteTrackEnded, noteTrackMuted, noteDeviceChange,
    noteFrame, muteFor, tick, watchdog, onGesture, noteNavigation, noteStopped, noteGranted, noteBlocked, classifyError, syncChoice, queueMicOpen
  };
  if(typeof window!=='undefined') window.SonataMic=api;
  if(typeof module!=='undefined') module.exports=api;
})();
