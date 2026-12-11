/* Kuban AI — локальный Markdown-рендерер (без внешних библиотек).
   Поддержка: заголовки, списки (с вложенностью и чекбоксами), таблицы,
   цитаты, hr, ограждённые блоки кода с подсветкой и кнопкой «Копировать»,
   инлайн-код, жирный/курсив/зачёркивание, ссылки и автоссылки.
   Весь пользовательский текст экранируется — XSS исключён. */
(function () {
  'use strict';

  // надписи кнопок — задаёт app.js при смене языка
  var T = { copy: 'Копировать', copied: 'Скопировано' };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:\/\/|mailto:)/i.test(u) ? u : '#';
  }

  function renderInline(text) {
    var stash = [];
    function put(html) { stash.push(html); return '\u0000' + (stash.length - 1) + '\u0000'; }

    var s = escapeHtml(text);

    // `инлайн-код`
    s = s.replace(/`([^`\n]+)`/g, function (m, c) {
      return put('<code class="inline-code">' + c + '</code>');
    });

    // [текст](ссылка)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      return put('<a href="' + escapeHtml(safeUrl(url)) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>');
    });

    // автоссылки
    s = s.replace(/(^|[\s(])((?:https?:\/\/)[^\s<>"')]+)/g, function (m, pre, url) {
      return pre + put('<a href="' + escapeHtml(safeUrl(url)) + '" target="_blank" rel="noopener noreferrer">' + url + '</a>');
    });

    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_\w])_([^_\n]+)_(?![\w])/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return stash[+i]; });
  }

  function codeBlock(code, lang) {
    var body = null;
    if (window.kubanHighlight) {
      try { body = window.kubanHighlight(code, lang); } catch (e) { body = null; }
    }
    if (body === null || body === undefined) body = escapeHtml(code);
    var label = lang ? escapeHtml(String(lang).toLowerCase()) : 'text';
    return '<div class="code-block" data-raw="1">' +
      '<div class="code-head"><span class="code-lang">' + label + '</span>' +
      '<button class="code-copy" type="button"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>' +
      escapeHtml(T.copy) + '</span></button></div>' +
      '<pre><code>' + body + '</code></pre></div>';
  }

  function parseList(lines, start) {
    var itemRe = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/;
    var items = [];
    var i = start;

    while (i < lines.length) {
      var m = lines[i].match(itemRe);
      if (!m) break;
      items.push({
        indent: m[1].replace(/\t/g, '  ').length,
        ordered: /^\s*\d/.test(lines[i]),
        text: m[2]
      });
      i++;
      // строки-продолжения (отступ ≥ 2)
      while (i < lines.length && lines[i].trim() && !itemRe.test(lines[i]) && /^\s{2,}/.test(lines[i])) {
        items[items.length - 1].text += '\n' + lines[i].trim();
        i++;
      }
    }

    function build(idx, indent) {
      var orderedTop = items[idx].ordered;
      var html = orderedTop ? '<ol>' : '<ul>';
      while (idx < items.length && items[idx].indent >= indent) {
        if (items[idx].indent > indent) {
          var sub = build(idx, items[idx].indent);
          html += sub.html;
          idx = sub.next;
          continue;
        }
        var t = items[idx].text;
        var cb = t.match(/^\[( |x|X)\]\s+(.*)$/);
        var checkbox = '';
        if (cb) {
          checkbox = '<span class="task' + (cb[1].toLowerCase() === 'x' ? ' done' : '') + '"></span>';
          t = cb[2];
        }
        html += '<li>' + checkbox + renderInline(t).replace(/\n/g, '<br>');
        if (idx + 1 < items.length && items[idx + 1].indent > indent) {
          var sub2 = build(idx + 1, items[idx + 1].indent);
          html += sub2.html;
          idx = sub2.next;
        }
        html += '</li>';
        idx++;
      }
      html += orderedTop ? '</ol>' : '</ul>';
      return { html: html, next: idx };
    }

    var res = build(0, items[0].indent);
    return { html: res.html, next: i };
  }

  function render(src) {
    if (src === null || src === undefined || src === '') return '';
    var lines = String(src).replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      // ограждённый блок кода
      var fence = line.match(/^```\s*([\w+#.\/-]*)\s*$/);
      if (fence) {
        var lang = fence[1] || '';
        var buf = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++; // закрывающая ```
        out.push(codeBlock(buf.join('\n'), lang));
        continue;
      }

      // заголовок
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var lvl = h[1].length;
        out.push('<h' + lvl + '>' + renderInline(h[2]) + '</h' + lvl + '>');
        i++;
        continue;
      }

      // hr
      if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

      // цитата
      if (/^\s*>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          q.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + render(q.join('\n')) + '</blockquote>');
        continue;
      }

      // таблица
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length &&
          /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        function row(l) {
          return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
        }
        var head = row(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(row(lines[i])); i++; }
        var t = '<table class="md-table"><thead><tr>' +
          head.map(function (c) { return '<th>' + renderInline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>';
        rows.forEach(function (r) {
          t += '<tr>' + r.map(function (c) { return '<td>' + renderInline(c) + '</td>'; }).join('') + '</tr>';
        });
        t += '</tbody></table>';
        out.push(t);
        continue;
      }

      // списки
      if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) {
        var list = parseList(lines, i);
        out.push(list.html);
        i = list.next;
        continue;
      }

      // пустая строка
      if (!line.trim()) { i++; continue; }

      // абзац
      var p = [line];
      i++;
      while (i < lines.length && lines[i].trim() &&
             !/^(#{1,6}\s|```|\s*>|\s*(?:[-*+]|\d+[.)])\s|\s*\|)/.test(lines[i])) {
        p.push(lines[i]);
        i++;
      }
      out.push('<p>' + renderInline(p.join('\n')).replace(/\n/g, '<br>') + '</p>');
    }

    return out.join('\n');
  }

  window.kubanMarkdown = {
    render: render,
    escapeHtml: escapeHtml,
    setLabels: function (labels) { T = labels; }
  };
})();
