import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

assert.equal(music.practiceMinutes({
  '2026-12-01': 10*60000,
  '2026-12-07': 15*60000,
  '2026-12-08': 5*60000
}, '2026-12-07', '2026-12-13'), 20);
assert.equal(music.sanitizeProgress({reminders:true, reminderDate:'2026-12-07'}).reminders, true);
assert.equal(music.sanitizeProgress({}).reminders, false);
console.log('v24 tests ok');
