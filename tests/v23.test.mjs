import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

function vlq(value){
  const bytes=[];
  let rest=value;
  bytes.push(rest&0x7f);
  rest>>=7;
  while(rest>0){bytes.push((rest&0x7f)|0x80); rest>>=7;}
  return bytes.reverse();
}
function midi(events){
  const body=[];
  const push=list=>list.forEach(byte=>body.push(byte));
  events.forEach(event=>{
    push(vlq(event.delta));
    if(event.kind==='on') body.push(0x90, event.note, event.vel||80);
    else if(event.kind==='off') body.push(0x80, event.note, 0);
    else if(event.kind==='meter'){push([0xff,0x58,0x04,event.beats||4,0x02,0x18,0x08]);}
    else if(event.kind==='name'){
      const chars=[...event.text].map(ch=>ch.charCodeAt(0));
      push([0xff,0x03,chars.length,...chars]);
    }
  });
  push([0x00,0xff,0x2f,0x00]);
  const track=[0x4d,0x54,0x72,0x6b,(body.length>>24)&255,(body.length>>16)&255,(body.length>>8)&255,body.length&255,...body];
  const header=[0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,0x01,0xe0];
  return new Uint8Array([...header, ...track]);
}

const parsed=music.parseMidi(midi([
  {delta:0, kind:'name', text:'Prueba'},
  {delta:0, kind:'meter', beats:3},
  {delta:0, kind:'on', note:60},
  {delta:480, kind:'off', note:60},
  {delta:0, kind:'on', note:64},
  {delta:0, kind:'on', note:67},
  {delta:240, kind:'off', note:64},
  {delta:0, kind:'off', note:67},
  {delta:480, kind:'on', note:48},
  {delta:960, kind:'off', note:48}
]));
assert.equal(parsed.ok, true);
assert.equal(parsed.title, 'Prueba');
assert.equal(parsed.meter, 3);
assert.equal(parsed.notes[0].right[0], 'Do');
assert.equal(parsed.notes[0].dur, 'q');
assert.deepEqual(parsed.notes[1].right.slice().sort(), ['Mi','Sol']);
assert.equal(parsed.notes[1].dur, 'e');
assert.equal(parsed.notes[2].rest, true);
assert.equal(parsed.notes[3].left[0], 'Do3');
assert.equal(parsed.notes[3].dur, 'h');

const xml=`<score-partwise><work><work-title>Escala</work-title></work><part><measure>
<attributes><divisions>2</divisions><time><beats>4</beats></time></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration></note>
<note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note>
<note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration></note>
<note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>1</duration></note>
<note><rest/><duration>2</duration></note>
<note><pitch><step>C</step><octave>3</octave></pitch><duration>2</duration><staff>2</staff></note>
</measure></part></score-partwise>`;
const fromXml=music.parseMusicXml(xml);
assert.equal(fromXml.ok, true);
assert.equal(fromXml.title, 'Escala');
assert.equal(fromXml.notes[0].right[0], 'Do');
assert.deepEqual(fromXml.notes[1].right.slice().sort(), ['Mi','Sol']);
assert.equal(fromXml.notes.some(step=>step.rest), true);
assert.equal(fromXml.notes[fromXml.notes.length-1].left[0], 'Do3');
assert.equal(music.parseMusicXml('<score/>').ok, false);

const hands=`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><staff>1</staff></note>
<backup><duration>1</duration></backup>
<note><pitch><step>C</step><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note>
</measure></part></score-partwise>`;
const together=music.parseMusicXml(hands);
assert.equal(together.notes.length, 1);
assert.deepEqual(together.notes[0].right, ['Do']);
assert.deepEqual(together.notes[0].left, ['Do3']);

const parts=`<score-partwise>
<part id="P1"><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration></note>
</measure></part>
<part id="P2"><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note>
<note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration></note>
</measure></part></score-partwise>`;
const aligned=music.parseMusicXml(parts);
assert.equal(aligned.notes.length, 2);
assert.deepEqual(aligned.notes[0].right, ['Do']);
assert.deepEqual(aligned.notes[0].left, ['Mi']);
assert.deepEqual(aligned.notes[1].right, ['Re']);
assert.deepEqual(aligned.notes[1].left, ['Fa']);

const grace=`<score-partwise><part><measure><attributes><divisions>1</divisions></attributes>
<note><grace/><pitch><step>B</step><octave>4</octave></pitch></note>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note>
</measure></part></score-partwise>`;
const noGrace=music.parseMusicXml(grace);
assert.equal(noGrace.notes.length, 1);
assert.equal(noGrace.notes[0].right[0], 'Do');

const dotted=`<score-partwise><part><measure><attributes><divisions>2</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>3</duration></note>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration></note>
</measure></part></score-partwise>`;
const dottedNotes=music.parseMusicXml(dotted);
assert.equal(dottedNotes.notes[0].dur, 'q');
assert.equal(dottedNotes.notes[1].rest, true);
assert.equal(dottedNotes.notes[1].dur, 'e');
assert.equal(dottedNotes.notes[2].right[0], 'Re');

const held=`<score-partwise><part><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><staff>1</staff></note>
<backup><duration>4</duration></backup>
<note><pitch><step>C</step><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note>
<note><pitch><step>D</step><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note>
<note><pitch><step>E</step><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note>
<note><pitch><step>F</step><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note>
</measure></part></score-partwise>`;
const heldNotes=music.parseMusicXml(held);
assert.equal(heldNotes.notes.length, 4);
assert.deepEqual(heldNotes.notes.map(step=>step.dur), ['q','q','q','q']);
assert.deepEqual(heldNotes.notes[0].right, ['Do']);
assert.deepEqual(heldNotes.notes[1].left, ['Re3']);
assert.equal(heldNotes.notes[1].right.length, 0);

const tight=`<score-partwise><part><measure><attributes><divisions>10</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>10</duration></note>
<forward><duration>3</duration></forward>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>10</duration></note>
</measure></part></score-partwise>`;
const tightNotes=music.parseMusicXml(tight);
assert.equal(tightNotes.notes.some(step=>step.rest), false);
assert.deepEqual(tightNotes.notes.map(step=>step.right[0]), ['Do','Re']);

const dottedRest=`<score-partwise><part><measure><attributes><divisions>2</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration></note>
<forward><duration>3</duration></forward>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration></note>
</measure></part></score-partwise>`;
const restNotes=music.parseMusicXml(dottedRest);
assert.deepEqual(restNotes.notes.map(step=>step.rest?`r${step.dur}`:step.right[0]), ['Do','rq','re','Re']);

const longRest=`<score-partwise><part><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note>
<forward><duration>10</duration></forward>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration></note>
</measure></part></score-partwise>`;
const longNotes=music.parseMusicXml(longRest);
assert.deepEqual(longNotes.notes.map(step=>step.rest?`r${step.dur}`:step.right[0]), ['Do','rw','rw','rh','Re']);

const both={notes:[{right:['Do'], left:['Do3'], dur:'q'}]};
assert.equal(music.songHand(both), 'both');
assert.equal(music.songHand({fixedHand:'left', notes:['Do']}), 'left');
assert.equal(music.songGenre({id:'ode'}), 'clásica');
assert.equal(music.songGenre({id:'u1', genre:'propia'}), 'propia');
const filtered=music.filterSongs([
  {id:'twinkle', title:'Estrellita', grade:'fácil', desc:'tradicional'},
  {id:'ode', title:'Himno', grade:'fácil'},
  {id:'minuet', title:'Minueto', grade:'avanzado'}
], {query:'estre', grade:'fácil', genre:'tradicional'});
assert.deepEqual(filtered.map(song=>song.id), ['twinkle']);

const saved=music.sanitizeProgress({userSongs:[{id:'uabc', title:'Mia', notes:['Do','Re'], meter:3}], favourites:['twinkle','../x'], recentSongs:['ode','ode']});
assert.equal(saved.userSongs[0].title, 'Mia');
assert.equal(saved.userSongs[0].notes[0].right[0], 'Do');
assert.deepEqual(saved.favourites, ['twinkle']);
assert.deepEqual(saved.recentSongs, ['ode']);
console.log('v23 tests ok');
