/* Kuban AI — логика интерфейса: чат со стримингом, история, настройки,
   идеи и формулировки от локальной модели, i18n RU/EN, ASCII-логотип. */
(function () {
  'use strict';

  /* ============================== i18n ============================== */

  var I18N = {
    ru: {
      docTitle: 'Kuban AI — локальный клиент для Ollama',
      newChat: 'Новый чат',
      chatsEmpty: 'Чатов пока нет. Напишите что-нибудь — и чат появится здесь',
      searchPlaceholder: 'Поиск по чатам',
      searchEmpty: 'Ничего не найдено',
      groupToday: 'Сегодня',
      groupYesterday: 'Вчера',
      groupEarlier: 'Ранее',
      online: 'Ollama на связи',
      offline: 'Нет связи с Ollama',
      checking: 'Проверяем связь…',
      noModels: 'Модели не найдены',
      noModelsHint: 'Выполните: ollama pull llama3.2',
      modelSelectTitle: 'Модель',
      settings: 'Настройки',
      langTitle: 'Язык интерфейса / Language',
      inputPlaceholder: 'Спросите что угодно…',
      hintEnter: 'Enter — отправить · Shift+Enter — новая строка · Ctrl+K — новый чат',
      welcomeSub: 'Приватный чат с локальными моделями через Ollama. Выберите модель сверху — и начинайте.',
      chips: [
        'Объясни простыми словами, как работают трансформеры',
        'Напиши функцию быстрой сортировки на Python с комментариями',
        'Составь план статьи «Кубань — жемчужина юга России»',
        'Придумай 5 идей для чат-бота поддержки интернет-магазина'
      ],
      asciiHint: 'Клик по логотипу — сменить вариант · {n} из {total} · {name}',
      ideasLabelModel: 'Идеи от {model}',
      ideasLabelStatic: 'Стартовые идеи',
      ideasRefresh: 'Другие идеи',
      ideasBusy: 'Модель думает…',
      ideaTitle: 'Придумать запрос',
      improveTitle: 'Улучшить формулировку',
      panelIdeas: 'Идеи для старта',
      panelExpand: 'Варианты формулировки',
      panelLoading: 'Спрашиваем модель…',
      panelEmpty: 'Модель не предложила вариантов',
      panelPick: 'Клик — подставить в поле ввода',
      copy: 'Копировать',
      copied: 'Скопировано',
      regenerate: 'Заново',
      retry: 'Повторить',
      stopped: 'генерация остановлена',
      streamingNow: 'печатает',
      errorPrefix: 'Ошибка',
      offlineHint: 'Запустите Ollama командой «ollama serve» и попробуйте снова.',
      modelHint: 'Проверьте имя модели: ollama list',
      errOffline: 'Нет связи с Ollama',
      errModelMissing: 'Модель не установлена',
      errNoModels: 'Не установлено ни одной модели',
      errTimeout: 'Ollama не ответила вовремя',
      errTimeoutHint: 'Модель могла не загрузиться — попробуйте ещё раз',
      errOOM: 'Модели не хватило памяти',
      errOOMHint: 'Выберите модель поменьше или закройте лишние программы',
      temperature: 'Температура',
      numCtx: 'Размер контекста (токены)',
      systemPrompt: 'Системный промпт',
      systemPlaceholder: 'Например: Ты — Кубань ИИ, дружелюбный ассистент. Отвечай кратко и по делу.',
      save: 'Сохранить',
      reset: 'Сбросить',
      rename: 'Переименовать',
      del: 'Удалить',
      confirmDelete: 'Удалить чат «{t}»?',
      tokensShort: 'ток.',
      tps: 'ток/с',
      secShort: 'с',
      charShort: 'симв.',
      msgsShort: 'сообщ.',
      renamePlaceholder: 'Название чата',
      langBtn: 'EN',
      toastCopied: 'Скопировано в буфер',
      toastIdeasFailed: 'Идеи недоступны: модель не ответила',
      toastChatGone: 'Чат не найден — открыл новый',
      toastFailed: 'Не получилось — попробуйте ещё раз',
      sendTitle: 'Отправить',
      stopTitle: 'Остановить генерацию'
    },
    en: {
      docTitle: 'Kuban AI — local Ollama client',
      newChat: 'New chat',
      chatsEmpty: 'No chats yet. Type something — the chat will appear here',
      searchPlaceholder: 'Search chats',
      searchEmpty: 'Nothing found',
      groupToday: 'Today',
      groupYesterday: 'Yesterday',
      groupEarlier: 'Earlier',
      online: 'Ollama connected',
      offline: 'Cannot reach Ollama',
      checking: 'Checking…',
      noModels: 'No models found',
      noModelsHint: 'Run: ollama pull llama3.2',
      modelSelectTitle: 'Model',
      settings: 'Settings',
      langTitle: 'Language / Язык',
      inputPlaceholder: 'Ask anything…',
      hintEnter: 'Enter to send · Shift+Enter for a new line · Ctrl+K for a new chat',
      welcomeSub: 'Private chat with local models via Ollama. Pick a model above and start.',
      chips: [
        'Explain how transformers work in simple words',
        'Write a commented Python quicksort function',
        'Draft an article outline: “Kuban — the pearl of southern Russia”',
        'Suggest 5 ideas for an e-commerce support chatbot'
      ],
      asciiHint: 'Click the logo to switch · {n} of {total} · {name}',
      ideasLabelModel: 'Ideas from {model}',
      ideasLabelStatic: 'Starter ideas',
      ideasRefresh: 'More ideas',
      ideasBusy: 'Model is thinking…',
      ideaTitle: 'Suggest a prompt',
      improveTitle: 'Improve wording',
      panelIdeas: 'Starting ideas',
      panelExpand: 'Reworded variants',
      panelLoading: 'Asking the model…',
      panelEmpty: 'The model suggested nothing',
      panelPick: 'Click to put it into the input',
      copy: 'Copy',
      copied: 'Copied',
      regenerate: 'Regenerate',
      retry: 'Retry',
      stopped: 'generation stopped',
      streamingNow: 'typing',
      errorPrefix: 'Error',
      offlineHint: 'Start Ollama with “ollama serve” and try again.',
      modelHint: 'Check the model name: ollama list',
      errOffline: 'Cannot reach Ollama',
      errModelMissing: 'Model is not installed',
      errNoModels: 'No models installed',
      errTimeout: 'Ollama did not answer in time',
      errTimeoutHint: 'The model may have failed to load — try again',
      errOOM: 'The model ran out of memory',
      errOOMHint: 'Pick a smaller model or close other apps',
      temperature: 'Temperature',
      numCtx: 'Context size (tokens)',
      systemPrompt: 'System prompt',
      systemPlaceholder: 'e.g. You are Kuban AI, a friendly assistant. Answer briefly and to the point.',
      save: 'Save',
      reset: 'Reset',
      rename: 'Rename',
      del: 'Delete',
      confirmDelete: 'Delete chat “{t}”?',
      tokensShort: 'tok',
      tps: 'tok/s',
      secShort: 's',
      charShort: 'chars',
      msgsShort: 'msgs',
      renamePlaceholder: 'Chat name',
      langBtn: 'RU',
      toastCopied: 'Copied to clipboard',
      toastIdeasFailed: 'Ideas unavailable: no answer from the model',
      toastChatGone: 'Chat not found — opened a new one',
      toastFailed: 'Something went wrong — try again',
      sendTitle: 'Send',
      stopTitle: 'Stop generation'
    }
  };

  var TOPICS = {
    ru: ['код и отладка', 'тексты и редактура', 'учёба и объяснения',
         'идеи и планы', 'данные и таблицы', 'работа и продуктивность'],
    en: ['code and debugging', 'writing and editing', 'learning and explaining',
         'ideas and plans', 'data and spreadsheets', 'work and productivity']
  };

  var DEFAULT_SETTINGS = { temperature: 0.8, top_p: 0.9, num_ctx: 4096, system_prompt: '' };
  var IDEAS_TTL = 60 * 60 * 1000;
  var STORE_LAST_CHAT = 'kuban.lastChat';

  var state = {
    lang: localStorage.getItem('kuban.lang') ||
      (navigator.language && navigator.language.toLowerCase().indexOf('ru') === 0 ? 'ru' : 'en'),
    messages: [],
    chatId: null,
    streaming: false,
    controller: null,
    models: [],
    model: localStorage.getItem('kuban.model') || '',
    settings: loadSettings(),
    online: null,
    chats: [],
    query: '',
    asciiId: null,
    asciiArt: '',
    asciiMax: 30,
    ideasLoading: false
  };

  function t(key) {
    var dict = I18N[state.lang] || I18N.ru;
    var value = dict[key];
    return value === undefined ? key : value;
  }

  function loadSettings() {
    try {
      var raw = JSON.parse(localStorage.getItem('kuban.settings') || '{}');
      return Object.assign({}, DEFAULT_SETTINGS, raw || {});
    } catch (e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function saveSettings() {
    localStorage.setItem('kuban.settings', JSON.stringify(state.settings));
  }

  /* ============================== элементы ============================== */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var view = $('#view');
  var input = $('#input');
  var btnSend = $('#btn-send');
  var btnIdea = $('#btn-idea');
  var modelSelect = $('#model-select');
  var chatList = $('#chat-list');
  var chatSearch = $('#chat-search');
  var statusPill = $('#status-pill');
  var statusText = $('#status-text');
  var statusHost = $('#status-host');
  var sidebarDot = $('#sidebar-dot');
  var btnLang = $('#btn-lang');
  var settingsModal = $('#settings-modal');
  var toasts = $('#toasts');
  var panel = {
    node: $('#suggest-panel'),
    title: $('#suggest-panel-title'),
    body: $('#suggest-panel-body')
  };

  var ICONS = {
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
    pencil: '<svg viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    regenerate: '<svg viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
    close: '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  };

  /* ============================== утилиты ============================== */

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function esc(text) {
    if (window.kubanMarkdown && kubanMarkdown.escapeHtml) return kubanMarkdown.escapeHtml(text);
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fmtStats(s) {
    if (!s) return '';
    var parts = [];
    var count = s.eval_count || 0;
    var speed = s.tokens_per_second || 0;
    var totalMs = s.total_ms || (s.total_duration ? s.total_duration / 1e6 : 0);
    if (!speed && count && s.eval_duration) {
      speed = count / (s.eval_duration / 1e9);
    }
    if (count) parts.push(count + ' ' + t('tokensShort'));
    if (speed) parts.push(speed.toFixed(1) + ' ' + t('tps'));
    if (totalMs) parts.push((totalMs / 1000).toFixed(1) + ' ' + t('secShort'));
    return parts.join(' · ');
  }

  function nearBottom() {
    return view.scrollTop + view.clientHeight >= view.scrollHeight - 90;
  }

  function scrollBottom(force) {
    if (force || nearBottom()) view.scrollTop = view.scrollHeight;
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  function throttle(fn, wait) {
    var last = 0, timer = null;
    return function () {
      var now = Date.now();
      if (now - last >= wait) {
        last = now;
        fn();
        return;
      }
      if (timer) return;
      timer = setTimeout(function () {
        timer = null;
        last = Date.now();
        fn();
      }, wait - (now - last));
    };
  }

  function toast(text, kind) {
    if (!toasts) return;
    var node = el('div', 'toast' + (kind ? ' ' + kind : ''), esc(text));
    toasts.appendChild(node);
    setTimeout(function () {
      node.classList.add('out');
      setTimeout(function () { node.remove(); }, 220);
    }, 2600);
  }

  function copyText(text) {
    function done() { toast(t('toastCopied'), 'ok'); }
    if (navigator.clipboard && window.isSecureContext !== false) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    var area = el('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (e) { /* noop */ }
    area.remove();
  }

  function getJSON(url) {
    return fetch(url).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw Object.assign(new Error(data.error || ('HTTP ' + res.status)), data);
        return data;
      });
    });
  }

  function postJSON(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        data = data || {};
        if (!res.ok && !data.items) {
          throw Object.assign(new Error(data.error || ('HTTP ' + res.status)), data);
        }
        return data;
      });
    });
  }

  /* ============================== i18n применение ============================== */

  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.title = t('docTitle');

    $$('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (I18N[state.lang][key] !== undefined) node.textContent = I18N[state.lang][key];
    });
    $$('[data-i18n-ph]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-ph');
      if (I18N[state.lang][key] !== undefined) node.setAttribute('placeholder', I18N[state.lang][key]);
    });
    $$('[data-i18n-title]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-title');
      if (I18N[state.lang][key] !== undefined) node.setAttribute('title', I18N[state.lang][key]);
    });

    btnLang.textContent = t('langBtn');
    if (window.kubanMarkdown && kubanMarkdown.setLabels) {
      kubanMarkdown.setLabels({ copy: t('copy'), copied: t('copied') });
    }
    updateStatusUI();
    renderModelSelect();
    renderChatList();
    updateSendBtn();
    if (!state.messages.length) {
      renderWelcome();
    } else {
      rerenderConversation();
    }
  }

  /* ============================== статус / модели ============================== */

  function updateStatusUI() {
    var cls = state.online === true ? 'ok' : state.online === false ? 'err' : 'wait';
    sidebarDot.className = 'dot ' + cls;
    statusPill.querySelector('.dot').className = 'dot ' + cls;
    statusText.textContent = state.online === true ? t('online')
      : state.online === false ? t('offline') : t('checking');
    statusPill.classList.toggle('ok', state.online === true);
    statusPill.classList.toggle('err', state.online === false);
    statusPill.title = state.online === false ? t('offlineHint') : statusHost.textContent;
  }

  function health() {
    return fetch('/api/health').then(function (r) { return r.json(); }).then(function (data) {
      var was = state.online;
      state.online = !!data.ok;
      if (data.host) statusHost.textContent = data.host.replace(/^https?:\/\//, '');
      if (was !== state.online) loadModels();
      updateStatusUI();
      return state.online;
    }).catch(function () {
      state.online = false;
      updateStatusUI();
      return false;
    });
  }

  function loadModels() {
    return getJSON('/api/models').then(function (data) {
      state.models = data.ok ? (data.models || []) : [];
      renderModelSelect();
    }).catch(function () {
      state.models = [];
      renderModelSelect();
    });
  }

  function renderModelSelect() {
    modelSelect.innerHTML = '';
    if (!state.models.length) {
      var opt = el('option', null, esc(t('noModels')));
      opt.value = '';
      modelSelect.appendChild(opt);
      modelSelect.disabled = true;
      modelSelect.title = t('noModelsHint');
      return;
    }
    modelSelect.disabled = false;
    modelSelect.title = t('modelSelectTitle');
    state.models.forEach(function (m) {
      var label = m.name + (m.parameter_size ? ' · ' + m.parameter_size : '');
      var opt = el('option', null, esc(label));
      opt.value = m.name;
      modelSelect.appendChild(opt);
    });
    var known = state.models.some(function (m) { return m.name === state.model; });
    if (!known) state.model = state.models[0].name;
    modelSelect.value = state.model;
  }

  /* ============================== ASCII-логотип ============================== */

  var measureCtx = null;

  function charRatio(pre) {
    if (!measureCtx) {
      var canvas = document.createElement('canvas');
      measureCtx = canvas.getContext('2d');
    }
    var family = window.getComputedStyle(pre).fontFamily || 'monospace';
    measureCtx.font = '100px ' + family;
    var width = measureCtx.measureText('MMMMMMMMMM').width / 10;
    return width > 0 ? width / 100 : 0.6;
  }

  function fitAscii() {
    var pre = $('#ascii-pre');
    var wrap = $('#ascii-wrap');
    if (!pre || !wrap || !state.asciiArt) return;

    var lines = state.asciiArt.split('\n');
    var maxLen = lines.reduce(function (max, line) { return Math.max(max, line.length); }, 1);
    var availW = Math.max(wrap.clientWidth - 12, 120);
    var availH = Math.max(window.innerHeight * 0.31, 90);
    var ratio = charRatio(pre);
    var byWidth = availW / (maxLen * ratio);
    var byHeight = availH / (lines.length * 1.12);
    var size = Math.max(3.6, Math.min(state.asciiMax || 30, byWidth, byHeight));
    pre.style.fontSize = size.toFixed(2) + 'px';
    pre.style.lineHeight = '1.12';
  }

  function showAscii(variant, animate) {
    var pre = $('#ascii-pre');
    var hint = $('#ascii-hint');
    var dots = $('#ascii-dots');
    if (!pre || !variant) return;

    state.asciiId = variant.id;
    state.asciiArt = variant.art;
    state.asciiMax = variant.maxSize || 30;
    pre.textContent = variant.art;
    pre.style.fontSize = '12px';

    if (animate) {
      pre.classList.remove('sweep');
      void pre.offsetWidth;
      pre.classList.add('sweep');
    }

    var index = window.KubanAscii ? KubanAscii.indexOf(variant.id) : 0;
    var total = window.KubanAscii ? KubanAscii.variants.length : 1;
    if (hint) {
      hint.textContent = t('asciiHint')
        .replace('{n}', index + 1)
        .replace('{total}', total)
        .replace('{name}', variant.name);
    }
    if (dots) {
      $$('button', dots).forEach(function (btn, i) {
        btn.classList.toggle('active', i === index);
        btn.setAttribute('aria-pressed', i === index ? 'true' : 'false');
      });
    }
    fitAscii();
  }

  function nextAscii() {
    if (!window.KubanAscii) return;
    var variants = KubanAscii.variants;
    var index = KubanAscii.indexOf(state.asciiId);
    showAscii(variants[(index + 1) % variants.length], true);
  }

  /* ============================== приветствие ============================== */

  function renderWelcome() {
    view.innerHTML = '';
    var wrap = el('div', 'welcome');

    var variant = window.KubanAscii
      ? (KubanAscii.byId(state.asciiId) || KubanAscii.random())
      : null;
    var dots = '';
    if (window.KubanAscii) {
      dots = KubanAscii.variants.map(function (v) {
        return '<button type="button" class="ascii-dot" aria-label="' + esc(v.name) + '"></button>';
      }).join('');
    }

    wrap.innerHTML =
      '<div class="ascii-wrap" id="ascii-wrap" role="button" tabindex="0">' +
        '<pre id="ascii-pre" aria-hidden="true"></pre>' +
      '</div>' +
      '<div class="ascii-dots" id="ascii-dots">' + dots + '</div>' +
      '<div class="ascii-hint" id="ascii-hint"></div>' +
      '<div class="welcome-sub">' + esc(t('welcomeSub')) + '</div>' +
      '<div class="ideas">' +
        '<div class="ideas-head">' +
          '<span class="ideas-label" id="ideas-label"></span>' +
          '<button type="button" class="ideas-refresh" id="ideas-refresh">' +
            ICONS.refresh + '<span>' + esc(t('ideasRefresh')) + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="chips" id="chips"></div>' +
      '</div>';

    view.appendChild(wrap);

    if (variant) showAscii(variant, false);

    var asciiWrap = $('#ascii-wrap');
    asciiWrap.addEventListener('click', nextAscii);
    asciiWrap.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        nextAscii();
      }
    });

    var dotsBox = $('#ascii-dots');
    if (dotsBox) {
      dotsBox.addEventListener('click', function (e) {
        var btn = e.target.closest('.ascii-dot');
        if (!btn || !window.KubanAscii) return;
        var index = $$('.ascii-dot', dotsBox).indexOf(btn);
        showAscii(KubanAscii.variants[index], true);
      });
    }

    var refresh = $('#ideas-refresh');
    refresh.addEventListener('click', function () { loadIdeas(true, false); });

    renderChips(t('chips'), { source: 'static' });
    loadIdeas(false, true);
  }

  /* ============================== идеи от модели ============================== */

  function ideasKey() {
    return 'kuban.ideas.' + state.lang + '.' + (state.model || 'auto');
  }

  function readIdeaCache() {
    try {
      var data = JSON.parse(localStorage.getItem(ideasKey()) || 'null');
      if (!data || !data.items || !data.items.length) return null;
      if (Date.now() - (data.ts || 0) > IDEAS_TTL) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function writeIdeaCache(payload) {
    try {
      localStorage.setItem(ideasKey(), JSON.stringify({
        ts: Date.now(),
        items: payload.items,
        source: payload.source,
        model: payload.model || state.model,
        topic: payload.topic || ''
      }));
    } catch (e) { /* переполнение localStorage не критично */ }
  }

  function randomTopic() {
    var list = TOPICS[state.lang] || TOPICS.ru;
    return list[Math.floor(Math.random() * list.length)];
  }

  function renderChips(items, meta) {
    var chips = $('#chips');
    if (!chips) return;
    chips.innerHTML = '';
    (items || []).forEach(function (text) {
      var btn = el('button', 'chip');
      btn.type = 'button';
      btn.textContent = text;
      btn.addEventListener('click', function () { send(text); });
      chips.appendChild(btn);
    });

    var label = $('#ideas-label');
    if (!label) return;
    var fromModel = meta && meta.source === 'model';
    label.textContent = fromModel && meta.model
      ? t('ideasLabelModel').replace('{model}', meta.model)
      : t('ideasLabelStatic');
    label.classList.toggle('is-static', !fromModel);
  }

  function setIdeasBusy(busy) {
    var refresh = $('#ideas-refresh');
    if (!refresh) return;
    refresh.disabled = busy;
    refresh.classList.toggle('busy', busy);
    var span = refresh.querySelector('span');
    if (span) span.textContent = busy ? t('ideasBusy') : t('ideasRefresh');
  }

  function loadIdeas(force, silent) {
    var cached = readIdeaCache();
    if (!force && cached) {
      renderChips(cached.items, cached);
      return;
    }
    if (state.ideasLoading) return;

    state.ideasLoading = true;
    setIdeasBusy(true);

    postJSON('/api/suggest', {
      mode: 'ideas',
      lang: state.lang,
      model: state.model,
      topic: randomTopic()
    }).then(function (data) {
      if (data && data.items && data.items.length) {
        renderChips(data.items, data);
        writeIdeaCache(data);
        if (!silent && data.source !== 'model') toast(t('toastIdeasFailed'), 'warn');
        return;
      }
      renderChips(t('chips'), { source: 'static' });
      if (!silent) toast((data && (data.error || t('toastIdeasFailed'))) || t('toastIdeasFailed'), 'warn');
    }).catch(function () {
      renderChips(t('chips'), { source: 'static' });
      if (!silent) toast(t('toastIdeasFailed'), 'warn');
    }).then(function () {
      state.ideasLoading = false;
      setIdeasBusy(false);
    });
  }

  /* ============================== панель идей ============================== */

  function openPanel(titleText) {
    if (!panel.node) return;
    panel.node.hidden = false;
    panel.title.textContent = titleText;
    panel.body.innerHTML = '<div class="panel-state"><span class="spinner"></span>' +
      esc(t('panelLoading')) + '</div>';
  }

  function closePanel() {
    if (!panel.node) return;
    panel.node.hidden = true;
    panel.body.innerHTML = '';
  }

  function panelItems(items, onPick, meta) {
    panel.body.innerHTML = '';
    items.forEach(function (text) {
      var btn = el('button', 'panel-item');
      btn.type = 'button';
      btn.textContent = text;
      btn.addEventListener('click', function () { onPick(text); });
      panel.body.appendChild(btn);
    });
    var note = el('div', 'panel-note');
    note.innerHTML = meta && meta.source === 'model' && meta.model
      ? esc(t('panelPick')) + ' · <b>' + esc(meta.model) + '</b>'
      : esc(t('panelPick'));
    panel.body.appendChild(note);
  }

  function askModel(mode) {
    var draft = input.value.trim();
    if (mode === 'expand' && draft.length < 3) mode = 'ideas';
    openPanel(mode === 'expand' ? t('panelExpand') : t('panelIdeas'));

    postJSON('/api/suggest', {
      mode: mode,
      lang: state.lang,
      model: state.model,
      text: draft,
      topic: randomTopic()
    }).then(function (data) {
      var items = (data && data.items) || [];
      if (!items.length) {
        panel.body.innerHTML = '<div class="panel-state">' +
          esc((data && (data.error || t('panelEmpty'))) || t('panelEmpty')) + '</div>';
        return;
      }
      panelItems(items, function (text) {
        input.value = text;
        autoResize();
        updateSendBtn();
        input.focus();
        closePanel();
      }, data);
    }).catch(function (err) {
      panel.body.innerHTML = '<div class="panel-state">' +
        esc(err && err.message ? err.message : t('panelEmpty')) + '</div>';
    });
  }

  /* ============================== рендер сообщений ============================== */

  function chatScroll() {
    return $('#chat-scroll');
  }

  function clearViewToChat() {
    view.innerHTML = '<div class="chat-scroll" id="chat-scroll" role="log" aria-live="polite"></div>';
  }

  function renderUser(msg) {
    var node = el('div', 'msg user');
    node.innerHTML = '<div class="bubble"></div>';
    node.querySelector('.bubble').textContent = msg.content;
    chatScroll().appendChild(node);
    return node;
  }

  function metaButton(cls, icon, label) {
    var btn = el('button', 'meta-btn ' + cls);
    btn.type = 'button';
    btn.innerHTML = icon + '<span></span>';
    btn.querySelector('span').textContent = label;
    return btn;
  }

  function renderAssistant(msg, streaming, canRegenerate) {
    var node = el('div', 'msg assistant' + (streaming ? ' streaming' : ''));
    node.innerHTML =
      '<div class="avatar" aria-hidden="true">K</div>' +
      '<div class="bubble"><div class="md"></div><div class="msg-meta"></div></div>';
    chatScroll().appendChild(node);
    fillAssistant(node, msg, streaming, canRegenerate);
    return node;
  }

  function fillAssistant(node, msg, streaming, canRegenerate) {
    node.classList.toggle('streaming', !!streaming);
    node.querySelector('.md').innerHTML = kubanMarkdown.render(msg.content || '');

    var meta = node.querySelector('.msg-meta');
    meta.innerHTML = '';
    if (streaming) return;

    var stats = fmtStats(msg._stats);
    if (stats) {
      var statsNode = el('span', 'meta-stats');
      statsNode.textContent = stats;
      meta.appendChild(statsNode);
    }

    var copyBtn = metaButton('act-copy', ICONS.copy, t('copy'));
    copyBtn.addEventListener('click', function () {
      copyText(msg.content);
      var span = copyBtn.querySelector('span');
      span.textContent = t('copied');
      copyBtn.classList.add('ok');
      setTimeout(function () { span.textContent = t('copy'); copyBtn.classList.remove('ok'); }, 1400);
    });
    meta.appendChild(copyBtn);

    if (canRegenerate) {
      var regenBtn = metaButton('act-regen', ICONS.regenerate, t('regenerate'));
      regenBtn.addEventListener('click', regenerateLast);
      meta.appendChild(regenBtn);
    }
  }

  function localizedError(info) {
    var code = info && info.code;
    if (code === 'offline') return { error: t('errOffline'), hint: t('offlineHint') };
    if (code === 'model_not_found') {
      return { error: t('errModelMissing') + (state.model ? ': ' + state.model : ''),
               hint: t('modelHint') };
    }
    if (code === 'no_models') return { error: t('errNoModels'), hint: t('noModelsHint') };
    if (code === 'timeout') return { error: t('errTimeout'), hint: t('errTimeoutHint') };
    if (code === 'out_of_memory') return { error: t('errOOM'), hint: t('errOOMHint') };
    return {
      error: (info && (info.error || info.message)) || 'unknown',
      hint: info && info.hint
    };
  }

  function showError(node, info, partial) {
    node.classList.remove('streaming');
    var localized = localizedError(info);
    var bubble = node.querySelector('.bubble');
    bubble.innerHTML =
      '<div class="error-card">' +
        '<div class="err-title">' + esc(t('errorPrefix')) + '</div>' +
        '<div class="err-text">' + esc(localized.error) + '</div>' +
        (localized.hint ? '<div class="err-hint">' + esc(localized.hint) + '</div>' : '') +
        '<div class="err-actions"></div>' +
      '</div>';

    if (partial && partial.content) {
      var md = el('div', 'md');
      md.innerHTML = kubanMarkdown.render(partial.content);
      bubble.appendChild(md);
    }

    var retry = el('button', 'btn ghost small');
    retry.type = 'button';
    retry.textContent = t('retry');
    retry.addEventListener('click', function () { retryTurn(node); });
    bubble.querySelector('.err-actions').appendChild(retry);
  }

  function rerenderConversation() {
    clearViewToChat();
    state.messages.forEach(function (msg, index) {
      if (msg.role === 'user') {
        renderUser(msg);
      } else {
        renderAssistant(msg, false, index === state.messages.length - 1);
      }
    });
    scrollBottom(true);
  }

  /* кнопка «Копировать» в блоках кода */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.code-copy');
    if (!btn) return;
    var block = btn.closest('.code-block');
    var code = block ? block.querySelector('pre code') : null;
    if (!code) return;
    copyText(code.textContent);
    var span = btn.querySelector('span');
    if (span) {
      span.textContent = t('copied');
      btn.classList.add('ok');
      setTimeout(function () { span.textContent = t('copy'); btn.classList.remove('ok'); }, 1400);
    }
  });

  /* ============================== стриминг ============================== */

  function setStreaming(on) {
    state.streaming = on;
    document.body.classList.toggle('is-streaming', on);
    updateSendBtn();
    btnSend.title = on ? t('stopTitle') : t('sendTitle');
    if (btnIdea) btnIdea.disabled = on;
  }

  function historyForRequest() {
    return state.messages
      .filter(function (m) { return m.role === 'user' || m.role === 'assistant'; })
      .map(function (m) { return { role: m.role, content: m.content || '' }; });
  }

  function readStream(body, onEvent) {
    var reader = body.getReader();
    var decoder = new TextDecoder();
    var buffer = '';

    function handleBlock(block) {
      block.split('\n').forEach(function (line) {
        line = line.trim();
        if (line.indexOf('data:') !== 0) return;   // ": ping" и прочие комментарии
        var payload = line.slice(5).trim();
        if (!payload) return;
        try { onEvent(JSON.parse(payload)); } catch (e) { /* битое событие пропускаем */ }
      });
    }

    function pump() {
      return reader.read().then(function (chunk) {
        if (chunk.done) {
          var tail = buffer + decoder.decode();
          if (tail.trim()) handleBlock(tail.replace(/\r\n?/g, '\n'));
          return;
        }
        buffer += decoder.decode(chunk.value, { stream: true }).replace(/\r\n?/g, '\n');
        var index;
        while ((index = buffer.indexOf('\n\n')) >= 0) {
          handleBlock(buffer.slice(0, index));
          buffer = buffer.slice(index + 2);
        }
        return pump();
      });
    }
    return pump();
  }

  function startAssistantTurn() {
    if (!state.model && state.models.length) state.model = state.models[0].name;

    var history = historyForRequest();
    var asst = { role: 'assistant', content: '' };
    state.messages.push(asst);

    var node = renderAssistant(asst, true, false);
    scrollBottom(true);
    setStreaming(true);
    var controller = new AbortController();
    state.controller = controller;

    var stats = null;
    var errorInfo = null;
    var stopped = false;
    var startedAt = Date.now();
    var md = node.querySelector('.md');
    var meta = node.querySelector('.msg-meta');

    var renderDelta = throttle(function () {
      md.innerHTML = kubanMarkdown.render(asst.content);
      scrollBottom(false);
    }, 90);

    var liveTimer = setInterval(function () {
      if (!node.isConnected) return;
      var elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
      meta.textContent = '▍ ' + t('streamingNow') + ' · ' + elapsed + ' ' + t('secShort') +
        (asst.content ? ' · ' + asst.content.length + ' ' + t('charShort') : '');
    }, 450);

    function isActiveTurn() {
      return node.isConnected && state.messages[state.messages.length - 1] === asst;
    }

    function handleEvent(evt) {
      if (evt.type === 'meta') {
        if (!state.chatId && isActiveTurn()) state.chatId = evt.chat_id;
      } else if (evt.type === 'delta') {
        asst.content += evt.content || '';
        renderDelta();
      } else if (evt.type === 'done') {
        stats = evt.stats || null;
      } else if (evt.type === 'error') {
        errorInfo = evt;
      } else if (evt.type === 'saved' && evt.chat) {
        if (!isActiveTurn()) return;   // поток от чата, от которого уже ушли
        state.chatId = evt.chat.id;
        localStorage.setItem(STORE_LAST_CHAT, evt.chat.id);
        loadChats();
      }
    }

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: state.chatId,
        model: state.model,
        messages: history,
        options: {
          temperature: state.settings.temperature,
          top_p: state.settings.top_p,
          num_ctx: state.settings.num_ctx,
          system_prompt: state.settings.system_prompt
        }
      }),
      signal: controller.signal
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          throw Object.assign(new Error(data.error || ('HTTP ' + res.status)), data);
        });
      }
      if (!res.body) throw new Error('Streaming is not supported by this browser');
      return readStream(res.body, handleEvent);
    }).catch(function (err) {
      if (err && err.name === 'AbortError') stopped = true;
      else errorInfo = {
        error: err && err.message ? err.message : String(err),
        hint: err && err.hint,
        code: err && err.code
      };
    }).then(function () {
      clearInterval(liveTimer);
      if (state.controller === controller) state.controller = null;
      setStreaming(false);

      // пользователь уже открыл другой чат — его состояние не трогаем
      if (!node.isConnected) {
        loadChats();
        return;
      }

      var isCurrent = state.messages[state.messages.length - 1] === asst;
      md.innerHTML = kubanMarkdown.render(asst.content);
      node.classList.remove('streaming');

      if (errorInfo) {
        if (!asst.content && isCurrent) state.messages.pop();
        showError(node, errorInfo, asst.content ? asst : null);
      } else {
        if (stopped && asst.content) {
          asst.content += '\n\n*' + t('stopped') + '*';
        }
        if (!asst.content) {
          if (isCurrent) state.messages.pop();
          node.remove();
        } else {
          asst._stats = stats;
          fillAssistant(node, asst, false, true);
        }
      }
      loadChats();
      scrollBottom(false);
      input.focus();
    });
  }

  function send(text) {
    text = (text || '').trim();
    if (!text || state.streaming) return;

    closePanel();
    if (!state.messages.length) clearViewToChat();

    var userMsg = { role: 'user', content: text };
    state.messages.push(userMsg);
    renderUser(userMsg);
    input.value = '';
    autoResize();
    updateSendBtn();
    scrollBottom(true);

    startAssistantTurn();
  }

  function regenerateLast() {
    if (state.streaming) return;
    var last = state.messages[state.messages.length - 1];
    if (!last || last.role !== 'assistant') return;
    state.messages.pop();
    var nodes = $$('.msg.assistant', chatScroll());
    var node = nodes[nodes.length - 1];
    if (node) node.remove();
    startAssistantTurn();
  }

  function retryTurn(node) {
    if (state.streaming) return;
    var last = state.messages[state.messages.length - 1];
    if (last && last.role === 'assistant') state.messages.pop();
    if (node && node.isConnected) node.remove();
    startAssistantTurn();
  }

  function stopStreaming() {
    if (state.controller) state.controller.abort();
  }

  /* ============================== история чатов ============================== */

  function loadChats() {
    var query = state.query ? '?q=' + encodeURIComponent(state.query) : '';
    return fetch('/api/chats' + query).then(function (r) { return r.json(); }).then(function (data) {
      state.chats = data.chats || [];
      renderChatList();
    }).catch(function () {
      state.chats = [];
      renderChatList();
    });
  }

  function dayGroup(seconds) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var date = new Date((seconds || 0) * 1000);
    var day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    if (day >= today) return 'groupToday';
    if (day >= today - 86400000) return 'groupYesterday';
    return 'groupEarlier';
  }

  function groupChats(chats) {
    var order = ['groupToday', 'groupYesterday', 'groupEarlier'];
    var buckets = {};
    chats.forEach(function (chat) {
      var key = dayGroup(chat.updated_at);
      (buckets[key] = buckets[key] || []).push(chat);
    });
    return order.filter(function (key) { return buckets[key]; })
      .map(function (key) { return { key: key, items: buckets[key] }; });
  }

  function renderChatList() {
    if (!chatList) return;
    chatList.innerHTML = '';

    if (!state.chats.length) {
      var text = state.query ? t('searchEmpty') : t('chatsEmpty');
      chatList.appendChild(el('div', 'chat-list-empty', esc(text)));
      return;
    }

    groupChats(state.chats).forEach(function (group) {
      var head = el('div', 'chat-group', esc(t(group.key)));
      chatList.appendChild(head);
      group.items.forEach(function (chat) {
        chatList.appendChild(chatItem(chat));
      });
    });
  }

  function chatItem(chat) {
    var item = el('div', 'chat-item' + (chat.id === state.chatId ? ' active' : ''));
    item.dataset.id = chat.id;
    item.innerHTML =
      '<div class="chat-title"></div>' +
      '<div class="chat-sub"></div>' +
      '<div class="chat-actions">' +
        '<button type="button" class="act-rename" title="' + esc(t('rename')) + '">' + ICONS.pencil + '</button>' +
        '<button type="button" class="danger act-del" title="' + esc(t('del')) + '">' + ICONS.trash + '</button>' +
      '</div>';

    item.querySelector('.chat-title').textContent = chat.title || t('newChat');
    var sub = [chat.model, chat.message_count ? chat.message_count + ' ' + t('msgsShort') : '']
      .filter(Boolean).join(' · ');
    item.querySelector('.chat-sub').textContent = sub;

    item.addEventListener('click', function (e) {
      if (e.target.closest('.chat-actions')) return;
      if (state.chatId !== chat.id) openChat(chat.id);
    });
    item.querySelector('.act-del').addEventListener('click', function (e) {
      e.stopPropagation();
      if (!window.confirm(t('confirmDelete').replace('{t}', chat.title))) return;
      deleteChat(chat.id);
    });
    item.querySelector('.act-rename').addEventListener('click', function (e) {
      e.stopPropagation();
      startRename(item, chat);
    });
    return item;
  }

  function markActiveChat() {
    $$('.chat-item', chatList).forEach(function (node) {
      node.classList.toggle('active', node.dataset.id === state.chatId);
    });
  }

  function startRename(item, chat) {
    var titleNode = item.querySelector('.chat-title');
    var editor = el('input', 'chat-rename-input');
    editor.value = chat.title || '';
    editor.setAttribute('placeholder', t('renamePlaceholder'));
    titleNode.replaceWith(editor);
    editor.focus();
    editor.select();

    var committed = false;
    function commit() {
      if (committed) return;
      committed = true;
      var value = editor.value.trim();
      if (value && value !== chat.title) {
        postJSON('/api/chats/' + encodeURIComponent(chat.id) + '/rename', { title: value })
          .then(function () { loadChats(); })
          .catch(function () { loadChats(); });
      } else {
        loadChats();
      }
    }

    editor.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); editor.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); committed = true; loadChats(); }
    });
    editor.addEventListener('blur', commit);
  }

  function deleteChat(id) {
    fetch('/api/chats/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function () {
        if (state.chatId === id) newChat();
        loadChats();
      })
      .catch(function () { toast(t('toastFailed'), 'warn'); });
  }

  function openChat(id) {
    if (state.streaming) stopStreaming();
    fetch('/api/chats/' + encodeURIComponent(id)).then(function (res) {
      if (!res.ok) throw new Error('not found');
      return res.json();
    }).then(function (data) {
      state.chatId = data.id;
      state.messages = (data.messages || []).map(function (m) {
        return { role: m.role, content: m.content || '', _stats: m.stats || null };
      });
      if (data.model && state.models.some(function (m) { return m.name === data.model; })) {
        state.model = data.model;
        modelSelect.value = data.model;
      }
      closePanel();
      rerenderConversation();
      markActiveChat();
      state.query = '';
      if (chatSearch) chatSearch.value = '';
      localStorage.setItem(STORE_LAST_CHAT, data.id);
      closeSidebarMobile();
      loadChats();
    }).catch(function () {
      toast(t('toastChatGone'), 'warn');
      newChat();
    });
  }

  function newChat() {
    if (state.streaming) stopStreaming();
    state.messages = [];
    state.chatId = null;
    state.query = '';
    if (chatSearch) chatSearch.value = '';
    localStorage.removeItem(STORE_LAST_CHAT);
    renderWelcome();
    loadChats();
    input.focus();
    closeSidebarMobile();
  }

  /* ============================== настройки ============================== */

  function openSettings() {
    $('#set-temp').value = state.settings.temperature;
    $('#val-temp').textContent = state.settings.temperature;
    $('#set-topp').value = state.settings.top_p;
    $('#val-topp').textContent = state.settings.top_p;
    $('#set-ctx').value = state.settings.num_ctx;
    $('#set-sys').value = state.settings.system_prompt;
    settingsModal.hidden = false;
  }

  function closeSettings() {
    settingsModal.hidden = true;
  }

  function bindSettings() {
    $('#btn-settings').addEventListener('click', openSettings);
    $('#btn-close-settings').addEventListener('click', closeSettings);
    settingsModal.addEventListener('click', function (e) {
      if (e.target === settingsModal) closeSettings();
    });
    $('#set-temp').addEventListener('input', function () {
      $('#val-temp').textContent = this.value;
    });
    $('#set-topp').addEventListener('input', function () {
      $('#val-topp').textContent = this.value;
    });
    $('#btn-save').addEventListener('click', function () {
      var temperature = parseFloat($('#set-temp').value);
      var topP = parseFloat($('#set-topp').value);
      var ctx = parseInt($('#set-ctx').value, 10);
      state.settings.temperature = isFinite(temperature) ? Math.max(0, Math.min(2, temperature)) : 0.8;
      state.settings.top_p = isFinite(topP) ? Math.max(0, Math.min(1, topP)) : 0.9;
      state.settings.num_ctx = ctx >= 512 && ctx <= 131072 ? ctx : 4096;
      state.settings.system_prompt = $('#set-sys').value.trim();
      saveSettings();
      closeSettings();
    });
    $('#btn-reset').addEventListener('click', function () {
      state.settings = Object.assign({}, DEFAULT_SETTINGS);
      saveSettings();
      openSettings();
    });
  }

  /* ============================== язык ============================== */

  function toggleLang() {
    if (state.streaming) stopStreaming();   // не перерисовываем DOM под активным потоком
    state.lang = state.lang === 'ru' ? 'en' : 'ru';
    localStorage.setItem('kuban.lang', state.lang);
    applyI18n();
    loadChats();
  }

  /* ============================== композер ============================== */

  function autoResize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 200) + 'px';
  }

  function updateSendBtn() {
    var empty = !input.value.trim();
    btnSend.disabled = state.streaming ? false : empty;
    btnSend.title = state.streaming ? t('stopTitle') : t('sendTitle');
    btnSend.setAttribute('aria-label', btnSend.title);
    if (btnIdea) {
      btnIdea.title = empty ? t('ideaTitle') : t('improveTitle');
      btnIdea.setAttribute('aria-label', btnIdea.title);
    }
  }

  /* ============================== мобильный сайдбар ============================== */

  function closeSidebarMobile() {
    $('#sidebar').classList.remove('open');
    $('#sidebar-overlay').classList.remove('show');
  }

  function openSidebarMobile() {
    $('#sidebar').classList.add('open');
    $('#sidebar-overlay').classList.add('show');
  }

  /* ============================== инициализация ============================== */

  function init() {
    applyI18n();
    bindSettings();

    $('#btn-new').addEventListener('click', newChat);
    $('#btn-burger').addEventListener('click', openSidebarMobile);
    $('#btn-close-sidebar').addEventListener('click', closeSidebarMobile);
    $('#sidebar-overlay').addEventListener('click', closeSidebarMobile);
    btnLang.addEventListener('click', toggleLang);

    modelSelect.addEventListener('change', function () {
      state.model = this.value;
      localStorage.setItem('kuban.model', state.model);
      if (!state.messages.length) loadIdeas(false, true);
    });

    input.addEventListener('input', function () {
      autoResize();
      updateSendBtn();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (state.streaming) stopStreaming();
        else send(input.value);
      }
    });

    btnSend.addEventListener('click', function () {
      if (state.streaming) stopStreaming();
      else send(input.value);
    });

    btnIdea.addEventListener('click', function () {
      if (state.streaming) return;
      askModel(input.value.trim() ? 'expand' : 'ideas');
    });

    if (panel.node) {
      $('#suggest-panel-close').addEventListener('click', closePanel);
    }

    document.addEventListener('click', function (e) {
      if (!panel.node || panel.node.hidden) return;
      if (panel.node.contains(e.target) || e.target === btnIdea || btnIdea.contains(e.target)) return;
      closePanel();
    });

    if (chatSearch) {
      chatSearch.addEventListener('input', debounce(function () {
        state.query = chatSearch.value.trim();
        loadChats();
      }, 250));
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!settingsModal.hidden) { closeSettings(); return; }
        if (panel.node && !panel.node.hidden) { closePanel(); return; }
        if (state.streaming) stopStreaming();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        newChat();
      }
    });

    window.addEventListener('resize', debounce(fitAscii, 120));
    if (window.ResizeObserver) {
      var wrap = document.getElementById('view');
      if (wrap) new ResizeObserver(function () { fitAscii(); }).observe(wrap);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitAscii).catch(function () { /* noop */ });
    }

    health();
    loadModels();
    loadChats();
    setInterval(health, 8000);

    input.focus();
    updateSendBtn();

    var lastChat = localStorage.getItem(STORE_LAST_CHAT);
    if (lastChat) {
      setTimeout(function () {
        if (!state.messages.length && !state.chatId) openChat(lastChat);
      }, 250);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
