/* Store URLs. Leave a string empty until that store listing exists. */
var SONATA_STORES = {
  web: 'app.html',
  android: '',
  apple: ''
};

(function () {
  var STRINGS = {
    en: {
      'meta.title': 'Sonata — Learn piano in the browser',
      'meta.desc': 'Sonata listens with the microphone or MIDI and answers straight away. Unit 1 and 20 starter songs are free. No account.',
      'nav.how': 'How it works',
      'nav.price': 'Plans',
      'nav.faq': 'Questions',
      'nav.guides': 'Guides',
      'cta.start': 'Start free',
      'cta.plans': 'See plans',
      'cta.open': 'Open app',
      'lang.label': 'Language',
      'lang.button': 'Español',
      'hero.kicker': 'Piano in the browser',
      'hero.title': 'Learn piano on the instrument you already have',
      'hero.lead': 'Sonata hears each note through the microphone or a MIDI keyboard and tells you at once whether it was right. No account. Unit 1 and 20 starter songs are free.',
      'hero.alt': 'Sonata home screen on a phone',
      'facts.1': 'The microphone stays on the device',
      'facts.2': 'No account',
      'facts.3': 'Public-domain songs and original melodies',
      'how.title': 'How it works',
      'how.1.t': 'It listens',
      'how.1.b': 'Use the microphone or a MIDI keyboard. The sound is analysed on the device and is not uploaded.',
      'how.2.t': 'It answers',
      'how.2.b': 'You know straight away if the note was right, and what comes next.',
      'how.3.t': 'A plan for today',
      'how.3.b': 'A short session, with the lesson that is yours for the day.',
      'feat.title': 'What is inside',
      'feat.1.t': 'Courses and songs',
      'feat.1.b': 'A path of lessons, plus public-domain tunes and original melodies, ordered by level.',
      'feat.2.t': 'Games',
      'feat.2.b': 'A rhythm game and a technique gym, so practice is not only one long piece.',
      'feat.3.t': 'Chests and streaks',
      'feat.3.b': 'Finish the day, open a chest and keep the streak on this device.',
      'feat.4.t': 'Coloured fingers',
      'feat.4.b': 'Hand guides mark each finger, from the thumb to the little finger, on the key you need.',
      'feat.5.t': 'MIDI',
      'feat.5.b': 'A digital piano can connect with MIDI where the browser allows it. The on-screen keys and the letter keys still work.',
      'feat.6.t': 'Works offline',
      'feat.6.b': 'After the first visit, Sonata opens without a network. It can be installed as an app.',
      'show.title': 'Real songs and real levels',
      'show.lead': 'These pieces and lessons are in the app now. Nothing here is a sample we do not ship.',
      'show.1': 'Happy Birthday',
      'show.1.m': 'Traditional · easy',
      'show.2': 'Twinkle, Twinkle',
      'show.2.m': 'Public domain · easy',
      'show.3': 'Ode to Joy',
      'show.3.m': 'Public domain · Beethoven',
      'show.4': 'Meet the piano',
      'show.4.m': 'First course · white keys',
      'show.5': 'Both hands',
      'show.5.m': 'Grand staff',
      'show.6': 'Rhythm figures',
      'show.6.m': 'Quarter, half, whole, eighth',
      'who.title': 'Who it is for',
      'who.1.t': 'You are starting',
      'who.1.b': 'The first course begins on the white keys. You can use the screen if you do not have a piano yet.',
      'who.2.t': 'You used to play',
      'who.2.b': 'Pick songs, read the staff and put both hands together when you are ready. The path does not restart you at zero unless you want that.',
      'who.3.t': 'At home, including kids',
      'who.3.b': 'Each person can keep a profile on this device. Coloured fingers show which one to use. There is no account to create.',
      'price.title': 'Plain prices',
      'price.lead': 'No trial buried in small print. The 7-day trial is only on the yearly plan.',
      'price.free.k': 'Free',
      'nav.diff': 'Why Sonata',
      'nav.game': 'Rewards',
      'price.free.n': '€0',
      'price.free.b': 'Unit 1, 20 starter songs, the placement test, and the microphone or keyboard. No account required.',
      'price.free.c': 'Start free',
      'price.pro.k': 'Premium',
      'price.pro.n': '€7.99 / month',
      'price.pro.y': 'or €49.99 / year',
      'price.pro.b': 'All 3 units, 90+ songs, the courses, scales, ear training, sight-reading, rhythm, two hands, improvisation and the composer. The yearly plan includes 7 days of trial. The monthly plan does not.',
      'price.pro.note': 'If you cancel during those 7 days, the year is not charged. Questions: hello@pianosonata.app.',
      'price.pro.c': 'See Premium in the app',
      'faq.title': 'Questions',
      'faq.1.q': 'Do I need an account?',
      'faq.1.a': 'Practice progress, profiles and settings stay in this browser. Subscribing emails you a sign-in link. No password is needed.',
      'faq.2.q': 'Is the microphone uploaded?',
      'faq.2.a': 'No. The sound is processed on the device to recognise the note. It is not recorded and it is not sent to a server.',
      'faq.3.q': 'Which piano do I need?',
      'faq.3.a': 'An acoustic piano, a digital piano, the on-screen keys or the computer letters. MIDI works where the browser supports it.',
      'faq.4.q': 'Does it work offline?',
      'faq.4.a': 'After the first visit, yes. Sonata is a web app you can install and open without a network.',
      'faq.5.q': 'How much does it cost?',
      'faq.5.a': 'Free, with no account, covers Unit 1, 20 starter songs, the placement test and the microphone or keyboard. Premium is €7.99 a month or €49.99 a year and unlocks the rest. The 7-day trial is only on the yearly plan.',
      'faq.7.q': 'Are the coins real money?',
      'faq.7.a': 'No. Coins come from practice and chests. The shop spends them on looks. They are not sold for real money, and they do not unlock lessons.',
      'diff.title': 'Why Sonata is different',
      'diff.lead': 'These are things Sonata does today. The other column is only a general picture of many piano apps, not a review of any one of them, and it does not quote their prices.',
      'diff.cap': 'What Sonata does, next to many other piano apps',
      'diff.h0': ' ',
      'diff.h2': 'Many piano apps',
      'diff.r1.k': 'Getting started',
      'diff.r1.us': 'Opens in the browser. You can add it to your home screen, and you do not have to install it from a store first.',
      'diff.r1.them': 'Often start with an app-store download.',
      'diff.r2.k': 'Offline',
      'diff.r2.us': 'After the first visit, the app opens with no network.',
      'diff.r2.them': 'Depends on the app.',
      'diff.r3.k': 'Listening',
      'diff.r3.us': 'Microphone or MIDI. Microphone audio is processed on the device. It is not recorded and it is not uploaded.',
      'diff.r3.them': 'Many listen with a microphone. What happens to that audio varies.',
      'diff.r4.k': 'Fingers',
      'diff.r4.us': 'Lessons can show a hand guide that colours each finger on the key.',
      'diff.r4.them': 'Not something this page claims about other apps.',
      'diff.r5.k': 'Free to start',
      'diff.r5.us': 'Unit 1, 20 starter songs, the placement test and the microphone or keyboard are free, with no account. The other units, 71 songs and the advanced modes are Premium.',
      'diff.r5.them': 'Free tiers differ. This page does not list them.',
      'diff.r6.k': 'Price',
      'diff.r6.us': '€7.99 a month, or €49.99 a year. The 7-day trial is only on the yearly plan. Cancel during those days and the year is not charged.',
      'diff.r6.them': 'Prices are not compared here.',
      'diff.r7.k': 'Account',
      'diff.r7.us': 'Practice progress stays in this browser. A subscription asks you to sign in by email.',
      'diff.r7.them': 'Many apps ask you to create an account before you play.',
      'game.title': 'Learning that feels like a game',
      'game.lead': 'Practice, then earn, then open a chest, then spend the coins in the shop. The coins are not real money, and the shop does not sell them.',
      'game.1.t': 'Practise',
      'game.1.b': 'Finish a lesson, a song, or a short game: rhythm, sight-reading or the technique gym.',
      'game.2.t': 'Earn',
      'game.2.b': 'You receive XP. The first exercise you finish each day also gives 40 coins, and daily or weekly missions add more. A practice streak counts on the home screen.',
      'game.3.t': 'Open a chest',
      'game.3.b': 'The daily chest opens once after you practise. Five more chests open a single time, after enough lessons. Miss a day and the chest streak returns to bronze. What you already earned stays.',
      'game.4.t': 'Spend in the shop',
      'game.4.b': 'Coins buy keyboard looks, note styles and a celebration when you finish. They do not unlock lessons, and they are not bought with real money.',
      'cap.hands': 'Finger colours',
      'cap.fall': 'Falling notes',
      'cap.daily': 'Daily plan',
      'cap.chest': 'A chest',
      'cap.rewards': 'Rewards',
      'cap.shop': 'Shop',
      'cap.rhythm': 'Rhythm game',
      'cap.gym': 'Technique gym',
      'alt.hands': 'Coloured finger guide before a Sonata lesson',
      'alt.fall': 'A Sonata lesson with falling notes',
      'alt.daily': 'Sonata daily plan and chest streak',
      'alt.chest': 'Opening a chest in Sonata',
      'alt.rewards': 'Sonata chest collection and coins',
      'alt.shop': 'Sonata shop, where coins buy keyboard looks',
      'alt.rhythm': 'Sonata rhythm game',
      'alt.gym': 'Sonata technique gym',
      'faq.6.q': 'When will it be in the stores?',
      'faq.6.a': 'The web app is available now. The App Store and Google Play listings are not published yet.',
      'sheet.title': 'Get Sonata',
      'sheet.lead': 'Choose where to use it. The web app opens now.',
      'sheet.close': 'Close',
      'sheet.web.k': 'Available now',
      'sheet.web.t': 'Web app',
      'sheet.web.b': 'Opens in this browser. You can install it on the home screen.',
      'sheet.and.t': 'Android',
      'sheet.and.b': 'Google Play',
      'sheet.apple.t': 'Apple',
      'sheet.apple.b': 'App Store',
      'soon': 'Coming soon',
      'suggest': 'Suggested for this device',
      'foot.blurb': 'Piano practice in the browser.',
      'foot.privacy': 'Privacy',
      'foot.terms': 'Terms',
      'foot.stores': 'Stores'
    }
  };

  var LANGS = ['en', 'es', 'fr', 'de', 'pt', 'it'];
  var extra = window.SONATA_SITE_LANGS || {};
  Object.keys(extra).forEach(function (code) { STRINGS[code] = extra[code]; });
  var NAMES = {en:'English', es:'Español', fr:'Français', de:'Deutsch', pt:'Português', it:'Italiano'};
  var sheet = document.getElementById('getSheet');
  var langButton = document.getElementById('langButton');
  var langList = document.getElementById('langList');
  var activeLang = 'en';
  var lastFocus = null;

  function known(value) {
    return LANGS.indexOf(value) >= 0 ? value : '';
  }

  function queryLang() {
    return known(new URLSearchParams(location.search).get('lang'));
  }

  function storedLang() {
    try { return known(localStorage.getItem('sonata_ui_language')); }
    catch (error) { return ''; }
  }

  function browserLang() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      var code = known(String(list[i] || '').toLowerCase().split('-')[0]);
      if (code) return code;
    }
    return 'en';
  }

  function phrase(lang, key) {
    var pack = STRINGS[lang] || {};
    return pack[key] || (STRINGS.en && STRINGS.en[key]) || '';
  }

  function currentLang() { return activeLang; }

  function apply(lang) {
    activeLang = known(lang) || 'en';
    document.documentElement.lang = activeLang;
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var text = phrase(activeLang, node.getAttribute('data-i18n'));
      if (text) node.textContent = text;
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(function (node) {
      var text = phrase(activeLang, node.getAttribute('data-i18n-alt'));
      if (text) node.setAttribute('alt', text);
    });
    var title = phrase(activeLang, 'meta.title');
    var description = phrase(activeLang, 'meta.desc');
    if (title) document.title = title;
    var desc = document.querySelector('meta[name="description"]');
    if (desc && description) desc.setAttribute('content', description);
    var href = activeLang === 'en' ? 'https://pianosonata.app/' : 'https://pianosonata.app/?lang=' + activeLang;
    var canon = document.getElementById('canonical');
    if (canon) canon.setAttribute('href', href);
    var og = document.querySelector('meta[property="og:url"]');
    if (og) og.setAttribute('content', href);
    document.querySelectorAll('[data-guides]').forEach(function (node) {
      node.setAttribute('href', activeLang === 'es' ? '/es/guias/' : '/guides/');
    });
    document.querySelectorAll('img[data-shot]').forEach(function (img) {
      var name = img.getAttribute('data-shot');
      var folder = activeLang === 'es' ? 'es/' : '';
      img.setAttribute('src', './images/marketing/' + folder + name + '.webp?v=70');
    });
    if (langButton) langButton.textContent = NAMES[activeLang] || 'English';
    if (langList) {
      langList.querySelectorAll('[data-lang]').forEach(function (item) {
        item.setAttribute('aria-selected', item.getAttribute('data-lang') === activeLang ? 'true' : 'false');
      });
    }
    buildStores();
  }

  function setLangOpen(open) {
    if (!langList || !langButton) return;
    langList.hidden = !open;
    langButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function deviceStore() {
    var ua = navigator.userAgent || '';
    var iPad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    if (/iPad|iPhone|iPod/.test(ua) || iPad) return 'apple';
    if (/Android/i.test(ua)) return 'android';
    return 'web';
  }

  function storeHref(id) {
    if (id === 'web') return SONATA_STORES.web || 'app.html';
    if (id === 'android') return SONATA_STORES.android || '';
    if (id === 'apple') return SONATA_STORES.apple || '';
    return '';
  }

  function buildStores() {
    var lang = currentLang();
    var soon = phrase(lang, 'soon');
    var suggest = phrase(lang, 'suggest');
    var preferred = deviceStore();
    document.querySelectorAll('[data-store]').forEach(function (card) {
      var id = card.getAttribute('data-store');
      var href = storeHref(id);
      var ready = id === 'web' || !!href;
      card.classList.toggle('is-suggested', id === preferred);
      card.setAttribute('aria-disabled', ready ? 'false' : 'true');
      if (card.tagName === 'A') {
        if (ready && href) {
          card.setAttribute('href', href);
          if (id === 'web') card.removeAttribute('target');
          else {
            card.setAttribute('target', '_blank');
            card.setAttribute('rel', 'noopener noreferrer');
          }
        } else {
          card.removeAttribute('href');
        }
      }
      else if (ready && href) {
        // For store cards implemented as <button>, navigate manually when ready.
        card.onclick = function (event) {
          event.preventDefault();
          if (id === 'web') window.location.href = href;
          else window.open(href, '_blank', 'noopener noreferrer');
        };
      } else {
        card.onclick = null;
      }
      var flag = card.querySelector('[data-soon]');
      if (flag) flag.hidden = ready;
      var hint = card.querySelector('[data-suggest]');
      if (hint) {
        hint.hidden = id !== preferred;
        hint.textContent = suggest;
      }
      if (!ready && flag) flag.textContent = soon;
    });
  }

  function focusables() {
    return Array.prototype.slice.call(sheet.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])')).filter(function (node) {
      return !node.disabled && !node.hidden;
    });
  }

  function setPageInert(on) {
    ['siteHeader', 'contenido', 'siteFooter'].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) node.inert = on;
    });
    document.body.classList.toggle('sheet-open', on);
  }

  function openSheet(opener) {
    lastFocus = opener || document.activeElement;
    sheet.hidden = false;
    setPageInert(true);
    buildStores();
    var nodes = focusables();
    var suggested = sheet.querySelector('.is-suggested');
    (suggested || nodes[0] || sheet).focus();
  }

  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    setPageInert(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (event) {
    var blocked = event.target.closest('[data-store][aria-disabled="true"]');
    if (blocked) {
      event.preventDefault();
      return;
    }
    var opener = event.target.closest('[data-get-app]');
    if (opener) {
      event.preventDefault();
      openSheet(opener);
      return;
    }
    if (event.target === sheet || event.target.closest('[data-sheet-close]')) closeSheet();
  });

  document.addEventListener('keydown', function (event) {
    if (sheet.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSheet();
      return;
    }
    if (event.key !== 'Tab') return;
    var nodes = focusables();
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function remember(next) {
    try { localStorage.setItem('sonata_ui_language', next); } catch (error) {}
    var url = new URL(location.href);
    if (next === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', next);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    apply(next);
  }

  if (langButton && langList) {
    langButton.addEventListener('click', function () { setLangOpen(langList.hidden); });
    langList.addEventListener('click', function (event) {
      var item = event.target.closest('[data-lang]');
      if (!item) return;
      setLangOpen(false);
      remember(item.getAttribute('data-lang'));
    });
    document.addEventListener('click', function (event) {
      if (!event.target.closest('.lang-menu')) setLangOpen(false);
    });
    langButton.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setLangOpen(true);
        var current = langList.querySelector('[aria-selected="true"]') || langList.querySelector('[data-lang]');
        if (current) current.focus();
      }
    });
    langList.addEventListener('keydown', function (event) {
      var items = Array.prototype.slice.call(langList.querySelectorAll('[data-lang]'));
      var index = items.indexOf(document.activeElement);
      if (event.key === 'Escape') { event.preventDefault(); setLangOpen(false); langButton.focus(); }
      if (event.key === 'ArrowDown' && index < items.length - 1) { event.preventDefault(); items[index + 1].focus(); }
      if (event.key === 'ArrowUp' && index > 0) { event.preventDefault(); items[index - 1].focus(); }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        var item = items[index];
        if (item) { setLangOpen(false); remember(item.getAttribute('data-lang')); langButton.focus(); }
      }
    });
  }

  var fromQuery = queryLang();
  var fromStore = storedLang();
  var initial = fromQuery || fromStore || browserLang();
  if (!fromStore || fromQuery) {
    try { localStorage.setItem('sonata_ui_language', initial); } catch (error) {}
  }
  apply(initial);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./service-worker.js').catch(function () {});
    });
  }
})();
