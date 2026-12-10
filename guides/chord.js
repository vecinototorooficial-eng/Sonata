(function () {
  var LETTERS = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  var SOLFEGE = ['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'];
  var audio = null;

  function isBlack(midi) { return [1, 3, 6, 8, 10].indexOf(midi % 12) >= 0; }
  function frequency(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  function context() {
    var Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    if (!audio) audio = new Context();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }

  function play(midis) {
    var ctx = context();
    if (!ctx) return;
    var start = ctx.currentTime;
    midis.forEach(function (midi) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency(midi);
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.start(start);
      osc.stop(start + 0.72);
    });
  }

  function draw(board) {
    var notes = String(board.getAttribute('data-notes') || '').split(',').map(Number).filter(function (n) { return n > 0; });
    var fingers = String(board.getAttribute('data-fingers') || '1,3,5').split(',');
    var names = board.getAttribute('data-names') === 'es' ? SOLFEGE : LETTERS;
    var fingerWord = board.getAttribute('data-names') === 'es' ? 'dedo' : 'finger';
    var fingerAt = {};
    notes.forEach(function (midi, index) { fingerAt[midi] = fingers[index] || ''; });
    var whites = [];
    for (var midi = 60; midi <= 79; midi++) if (!isBlack(midi)) whites.push(midi);
    var place = {};
    whites.forEach(function (midi, index) { place[midi] = index; });

    var whiteRow = document.createElement('div');
    whiteRow.className = 'whites';
    whites.forEach(function (midi) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'key' + (fingerAt[midi] ? ' on' : '');
      button.appendChild(document.createTextNode(names[midi % 12]));
      if (fingerAt[midi]) {
        var mark = document.createElement('b');
        mark.textContent = fingerAt[midi];
        button.appendChild(mark);
      }
      button.setAttribute('aria-label', names[midi % 12] + (fingerAt[midi] ? ', ' + fingerWord + ' ' + fingerAt[midi] : ''));
      button.addEventListener('click', function () { play([midi]); });
      whiteRow.appendChild(button);
    });

    var blackRow = document.createElement('div');
    blackRow.className = 'blacks';
    for (var note = 60; note <= 79; note++) {
      if (!isBlack(note)) continue;
      var prev = note - 1;
      while (isBlack(prev)) prev--;
      var key = document.createElement('button');
      key.type = 'button';
      key.className = 'black' + (fingerAt[note] ? ' on' : '');
      key.style.left = ((place[prev] + 1) / whites.length * 100) + '%';
      key.setAttribute('data-midi', String(note));
      key.setAttribute('aria-label', names[note % 12] + (fingerAt[note] ? ', ' + fingerWord + ' ' + fingerAt[note] : ''));
      if (fingerAt[note]) key.textContent = fingerAt[note];
      key.addEventListener('click', function (event) {
        play([Number(event.currentTarget.getAttribute('data-midi'))]);
      });
      blackRow.appendChild(key);
    }

    board.appendChild(whiteRow);
    board.appendChild(blackRow);
    var row = board.parentElement;
    var playButton = row && row.querySelector('[data-play-chord]');
    if (playButton) playButton.addEventListener('click', function () { play(notes); });
  }

  document.querySelectorAll('.board[data-notes]').forEach(draw);
})();
