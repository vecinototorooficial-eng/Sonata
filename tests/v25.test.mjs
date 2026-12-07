import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');
const order=['Do3','Re3','Mi3','Fa3','Sol3','La3','Si3','Do','Re','Mi','Fa','Sol','La','Si','Do5','Re5','Mi5','Fa5','Sol5'];
const steps={2:1, 3:2, 5:4, 8:7};

for(let seed=1; seed<=12; seed++){
  const pair=music.earHighLow(seed);
  assert.equal(pair.firstHigher, music.NOTES[pair.a]>=music.NOTES[pair.b]);
  const gap=music.earInterval(seed+20);
  assert.equal(order.indexOf(gap.high)-order.indexOf(gap.low), steps[gap.answer]);
  const chord=music.earChord(seed+40);
  chord.notes.forEach(name=>assert.ok(music.NOTES[name]));
  assert.ok(chord.quality==='mayor'||chord.quality==='menor');
}
const echo=music.echoPattern(7, 4);
assert.equal(echo.length, 4);
echo.forEach(name=>assert.ok(['Do','Re','Mi','Fa','Sol'].includes(name)));
for(const level of ['beginner','reading','rhythm','confident']){
  const phrase=music.sightPhrase(level, 9);
  phrase.forEach(step=>{
    (step.right||[]).concat(step.left||[]).forEach(name=>assert.ok(music.NOTES[name], name));
    assert.ok(music.BEATS[step.dur]);
  });
}
const clean=music.sanitizeProgress({xp:15, completed:{l1:{stars:2}}});
assert.equal(clean.musicianship.highlow, 0);
assert.deepEqual(clean.musicianship.theory, []);
assert.equal({xp:15, ...clean}.xp, 15);
const kept=music.sanitizeProgress({musicianship:{highlow:3, theory:['values','nope'], sight:1}});
assert.equal(kept.musicianship.highlow, 3);
assert.deepEqual(kept.musicianship.theory, ['values']);
console.log('v25 tests ok');
