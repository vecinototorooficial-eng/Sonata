import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const progress = {
  xp: 15,
  favourites: ['ode'],
  completed: {l9: {stars: 2}, l10: {stars: 1}},
  practiceLog: {'2026-12-07': 30 * 60000, '2026-12-02': 10 * 60000, '2026-11-01': 90 * 60000},
  sessionHistory: [
    {date: '2026-12-07', accuracy: 80, rhythm: 50},
    {date: '2026-12-08', accuracy: 100, rhythm: 70},
    {date: '2026-11-01', accuracy: 10, rhythm: 10}
  ],
  gym: {'c-scale': {stars: 3}, 'c-turn': {stars: 3}}
};
const week = music.weekReport(progress, '2026-12-08');
assert.equal(week.minutes, 40);
assert.equal(week.sessions, 2);
assert.equal(week.accuracy, 90);
assert.equal(week.start, '2026-12-02');
const empty = music.weekReport({}, '2026-12-08');
assert.equal(empty.minutes, 0);
assert.equal(empty.sessions, 0);
assert.equal(empty.accuracy, null);
const skills = music.skillScores(progress);
assert.equal(skills.reading, 50);
assert.equal(skills.accuracy, 63);
assert.equal(skills.rhythm, 43);
assert.ok(skills.technique > 0 && skills.technique <= 100);
const migrated = {...{xp: 15, favourites: ['ode']}, ...music.sanitizeProgress({xp: 15, favourites: ['ode']})};
assert.equal(migrated.xp, 15);
assert.deepEqual(migrated.favourites, ['ode']);
const waited = music.skillScores({sessionHistory:[{accuracy:80, rhythm:80},{accuracy:100, rhythm:null}]});
assert.equal(waited.rhythm, 80);
assert.equal(waited.accuracy, 90);
const busy = {
  sessionDays: {'2026-12-08': {sessions: 31, accuracySum: 2480, accuracyCount: 31}},
  sessionHistory: Array.from({length: 30}, () => ({date: '2026-12-08', accuracy: 50, rhythm: 10})),
  practiceLog: {'2026-12-08': 60 * 60000}
};
assert.equal(music.weekReport(busy, '2026-12-08').sessions, 31);
assert.equal(music.weekReport(busy, '2026-12-08').accuracy, 80);
const kept = music.sanitizeProgress(busy);
assert.equal(kept.sessionDays['2026-12-08'].sessions, 31);
assert.equal(kept.sessionHistory.length, 30);
const filled = music.sanitizeProgress({sessionHistory:[{date:'2026-12-08', accuracy:80, rhythm:null},{date:'2026-12-08', accuracy:100, rhythm:50}]});
assert.equal(filled.sessionDays['2026-12-08'].sessions, 2);
assert.equal(filled.sessionDays['2026-12-08'].accuracySum, 180);
const futureFirst = [
  ...Array.from({length: 30}, () => ({date: '2099-01-01', accuracy: 10, rhythm: 10})),
  ...Array.from({length: 10}, () => ({date: '2026-12-08', accuracy: 90, rhythm: 80}))
];
const capped = music.sanitizeProgress({sessionHistory: futureFirst});
assert.equal(capped.sessionHistory.length, 30);
assert.equal(capped.sessionHistory.filter(row => row.date === '2026-12-08').length, 10);
const busyWeek = music.sanitizeProgress({sessionHistory: Array.from({length: 40}, () => ({date: '2026-12-08', accuracy: 80, rhythm: 70}))});
assert.equal(busyWeek.sessionHistory.length, 30);
console.log('v35 tests ok');
