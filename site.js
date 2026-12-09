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
      'meta.desc': 'Sonata listens with the microphone or MIDI and answers straight away. The first course, the daily plan, chests and basic games are free.',
      'nav.how': 'How it works',
      'nav.price': 'Plans',
      'nav.faq': 'Questions',
      'cta.start': 'Start free',
      'cta.plans': 'See plans',
      'cta.open': 'Open app',
      'lang.label': 'Language',
      'lang.button': 'Español',
      'hero.kicker': 'Piano in the browser',
      'hero.title': 'Learn piano on the instrument you already have',
      'hero.lead': 'Sonata hears each note through the microphone or a MIDI keyboard and tells you at once whether it was right. No account. The first course is free.',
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
      'feat.4.b': 'Hand guides paint each finger, from the thumb to the little finger, on the key you need.',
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
      'price.free.n': '0 €',
      'price.free.b': 'The first course, the daily plan, chests and the basic games.',
      'price.free.c': 'Start free',
      'price.pro.k': 'Premium',
      'price.pro.n': '7,99 € / month',
      'price.pro.y': 'or 49,99 € / year',
      'price.pro.b': 'The rest of the courses, the song library and the full practice tools. The yearly plan includes 7 days of trial. The monthly plan does not.',
      'price.pro.note': 'If you cancel during those 7 days, the year is not charged. Until in-app checkout is connected, nothing is billed: the button inside the app still says the purchase is not available.',
      'price.pro.c': 'See Premium in the app',
      'faq.title': 'Questions',
      'faq.1.q': 'Do I need an account?',
      'faq.1.a': 'No. Progress, profiles and settings stay in this browser.',
      'faq.2.q': 'Is the microphone uploaded?',
      'faq.2.a': 'No. The sound is processed on the device to recognise the note. It is not recorded and it is not sent to a server.',
      'faq.3.q': 'Which piano do I need?',
      'faq.3.a': 'An acoustic piano, a digital piano, the on-screen keys or the computer letters. MIDI works where the browser supports it.',
      'faq.4.q': 'Does it work offline?',
      'faq.4.a': 'After the first visit, yes. Sonata is a web app you can install and open without a network.',
      'faq.5.q': 'How much does it cost?',
      'faq.5.a': 'Free covers the first course, the daily plan, chests and the basic games. Premium is 7,99 € a month or 49,99 € a year. The 7-day trial is only on the yearly plan. Cancel during the trial and the year is not charged.',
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
      'foot.blurb': 'Piano practice in the browser. Made by José Valdivieso.',
      'foot.privacy': 'Privacy',
      'foot.terms': 'Terms',
      'foot.stores': 'Stores'
    }
  };

  // Keep the original Spanish content so we can restore it when switching back
  // without requiring a full STRINGS.es pack.
  var esFallback = null;

  var sheet = document.getElementById('getSheet');
  var langButton = document.getElementById('langToggle');
  var lastFocus = null;

  function queryLang() {
    var value = new URLSearchParams(location.search).get('lang');
    return value === 'en' || value === 'es' ? value : '';
  }

  function storedLang() {
    try {
      var value = localStorage.getItem('sonata_ui_language');
      return value === 'en' || value === 'es' ? value : '';
    } catch (error) {
      return '';
    }
  }

  function currentLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'es';
  }

  function captureEsFallback() {
    var metaTitle = document.title;
    var desc = document.querySelector('meta[name="description"]');
    var metaDesc = desc ? desc.getAttribute('content') : '';
    var i18n = {};
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (!key || i18n[key] != null) return;
      i18n[key] = node.textContent;
    });
    var i18nAlt = {};
    document.querySelectorAll('[data-i18n-alt]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-alt');
      if (!key || i18nAlt[key] != null) return;
      i18nAlt[key] = node.getAttribute('alt') || '';
    });
    esFallback = { metaTitle: metaTitle, metaDesc: metaDesc, i18n: i18n, i18nAlt: i18nAlt };
  }

  function apply(lang) {
    document.documentElement.lang = lang;
    var pack = STRINGS[lang];
    if (pack) {
      document.querySelectorAll('[data-i18n]').forEach(function (node) {
        var text = pack[node.getAttribute('data-i18n')];
        if (text) node.textContent = text;
      });
      document.querySelectorAll('[data-i18n-alt]').forEach(function (node) {
        var text = pack[node.getAttribute('data-i18n-alt')];
        if (text) node.setAttribute('alt', text);
      });
      if (pack['meta.title']) document.title = pack['meta.title'];
      var desc = document.querySelector('meta[name="description"]');
      if (desc && pack['meta.desc']) desc.setAttribute('content', pack['meta.desc']);
    } else if (lang === 'es' && esFallback) {
      // Restore the original Spanish copy for the current DOM, which is already
      // server-rendered in Spanish.
      document.querySelectorAll('[data-i18n]').forEach(function (node) {
        var key = node.getAttribute('data-i18n');
        var text = esFallback.i18n[key];
        if (text) node.textContent = text;
      });
      document.querySelectorAll('[data-i18n-alt]').forEach(function (node) {
        var key = node.getAttribute('data-i18n-alt');
        var text = esFallback.i18nAlt[key];
        if (text != null) node.setAttribute('alt', text);
      });
      if (esFallback.metaTitle) document.title = esFallback.metaTitle;
      var desc = document.querySelector('meta[name="description"]');
      if (desc && esFallback.metaDesc != null) desc.setAttribute('content', esFallback.metaDesc);
    }
    if (langButton) {
      langButton.textContent = lang === 'en' ? 'Español' : 'English';
      langButton.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
      langButton.setAttribute('aria-label', lang === 'en' ? 'Cambiar a español' : 'Switch to English');
    }
    buildStores();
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
    var soon = lang === 'en' ? 'Coming soon' : 'Próximamente';
    var suggest = lang === 'en' ? 'Suggested for this device' : 'Sugerido para este dispositivo';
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

  if (langButton) {
    langButton.addEventListener('click', function () {
      var next = currentLang() === 'en' ? 'es' : 'en';
      try { localStorage.setItem('sonata_ui_language', next); } catch (error) {}
      var url = new URL(location.href);
      url.searchParams.set('lang', next);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
      apply(next);
    });
  }

  var initial = queryLang() || storedLang() || 'es';
  captureEsFallback();
  apply(initial);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./service-worker.js').catch(function () {});
    });
  }
})();
