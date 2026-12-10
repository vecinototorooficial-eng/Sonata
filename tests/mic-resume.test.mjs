import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const Mic = require('../mic-session.js');

function listening(){
  const session = Mic.createSession();
  session.wanted = true;
  session.permission = 'granted';
  session.pitchReady = true;
  session.trackLive = true;
  session.contextState = 'running';
  session.phase = 'listening';
  session.route = 'play';
  session.lastFrameAt = 1000;
  return session;
}

const suspended = listening();
Mic.noteContext(suspended, 'suspended', 2000);
assert.equal(suspended.phase, 'paused');
assert.equal(suspended.resumePending, true);
assert.equal(Mic.onGesture(suspended), 'resume-context');
assert.equal(Mic.statusLabel(suspended, 2000), 'paused');

const interrupted = listening();
Mic.noteContext(interrupted, 'interrupted', 2000);
assert.equal(interrupted.phase, 'paused');
assert.equal(Mic.onGesture(interrupted), 'resume-context');
assert.equal(Mic.copyKey('paused'), 'Micrófono en pausa');

const ended = listening();
assert.equal(Mic.noteTrackEnded(ended), 'reacquire');
assert.equal(ended.trackLive, false);
assert.equal(ended.phase, 'paused');
assert.equal(Mic.onGesture(ended), 'reacquire');

const hidden = listening();
assert.equal(Mic.noteVisibility(hidden, false), 'none');
assert.equal(Mic.noteVisibility(hidden, true), 'resume-context');
const endedAway = listening();
Mic.noteTrackEnded(endedAway);
assert.equal(Mic.notePageShow(endedAway), 'reacquire');
assert.equal(Mic.noteFocus(endedAway), 'reacquire');

const travel = listening();
assert.equal(Mic.noteNavigation(travel, 'home'), 'stop');
assert.equal(travel.phase, 'paused');
Mic.noteStopped(travel);
assert.equal(travel.trackLive, false);
assert.equal(Mic.noteNavigation(travel, 'play'), 'wait-gesture');
assert.equal(Mic.onGesture(travel), 'reacquire');
assert.equal(Mic.statusLabel(travel, 3000), 'paused');

const heard = listening();
Mic.muteFor(heard, 5000);
assert.equal(Mic.statusLabel(heard, 4000), 'paused');
assert.equal(Mic.tick(heard, 4000), 'paused');
assert.equal(Mic.tick(heard, 5000), 'listening');
assert.equal(heard.ignoreUntil, 0);
assert.equal(Mic.statusLabel(heard, 5000), 'listening');
assert.equal(Mic.onGesture(heard), 'none');

const afterExample = listening();
Mic.noteContext(afterExample, 'suspended', 1000);
Mic.muteFor(afterExample, 2000);
assert.equal(Mic.tick(afterExample, 2000), 'paused');
assert.equal(Mic.onGesture(afterExample), 'resume-context');

for (const input of ['keydown', 'pointerdown', 'touchend']) {
  const session = listening();
  Mic.noteContext(session, 'interrupted', 1500);
  assert.equal(Mic.onGesture(session, input), 'resume-context');
  Mic.noteTrackEnded(session);
  assert.equal(Mic.onGesture(session, input), 'reacquire');
}

const quiet = listening();
quiet.lastFrameAt = 0;
assert.equal(Mic.watchdog(quiet, 3000), 'resume-context');
assert.equal(quiet.phase, 'nosignal');
assert.equal(Mic.copyKey(Mic.statusLabel(quiet, 3000)), 'Sin señal de micrófono');
assert.equal(Mic.watchdog(quiet, 3600), 'none');
assert.ok(quiet.debug.some(line => line.includes('Sin fotogramas')));

const dead = listening();
Mic.noteTrackEnded(dead);
dead.route = 'play';
dead.watchdogNoted = false;
dead.lastFrameAt = 0;
assert.equal(Mic.watchdog(dead, 4000), 'reacquire');

const blocked = listening();
Mic.noteBlocked(blocked, 'denied');
assert.equal(Mic.statusLabel(blocked, 1000), 'blocked');
assert.equal(Mic.copyKey('blocked'), 'Micrófono bloqueado');
assert.ok(Mic.quietCopy('blocked').includes('No te oímos'));
assert.ok(Mic.quietCopy('nosignal').includes('Acerca el dispositivo'));
assert.ok(Mic.quietCopy('paused').includes('en pausa'));
assert.equal(Mic.onGesture(blocked, 'keydown'), 'none');
assert.equal(Mic.onGesture(blocked, 'pointerdown'), 'none');

const away = listening();
Mic.noteTrackEnded(away);
away.route = 'home';
assert.equal(Mic.onGesture(away, 'pointerdown'), 'none');
assert.equal(Mic.onGesture(away, 'keydown'), 'none');

const other = listening();
assert.equal(Mic.syncChoice(other, 'skipped'), 'stop');
assert.equal(other.wanted, false);
assert.equal(other.phase, 'off');
const kept = listening();
assert.equal(Mic.syncChoice(kept, 'granted'), 'keep');
assert.equal(kept.wanted, true);
const denied = listening();
assert.equal(Mic.syncChoice(denied, 'denied'), 'stop');
assert.equal(denied.wanted, false);
assert.equal(Mic.onGesture(denied), 'none');

assert.equal(Mic.queueMicOpen({pending:false, sameEpoch:false, gestureActive:true, listening:true, wanted:true}), 'open');
assert.equal(Mic.queueMicOpen({pending:true, sameEpoch:true, gestureActive:true, listening:true, wanted:true}), 'join');
assert.equal(Mic.queueMicOpen({pending:true, sameEpoch:false, gestureActive:true, listening:true, wanted:true}), 'wait-then-open');
assert.equal(Mic.queueMicOpen({pending:true, sameEpoch:false, gestureActive:false, listening:true, wanted:true}), 'wait-then-pause');
assert.equal(Mic.queueMicOpen({pending:true, sameEpoch:false, gestureActive:true, listening:false, wanted:true}), 'wait-then-pause');

const fresh = Mic.createSession();
assert.equal(Mic.onGesture(fresh, 'keydown'), 'none');
assert.equal(Mic.noteNavigation(fresh, 'songs'), 'stop');

console.log('mic resume tests ok');
