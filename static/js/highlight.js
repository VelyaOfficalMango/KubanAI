/* Kuban AI — лёгкая подсветка синтаксиса без внешних библиотек.
   Возвращает HTML со span-токенами либо null, если язык не распознан
   как «обычный» (тогда вызов производит подсветку по общим правилам). */
(function () {
  'use strict';

  var KEYWORDS = {
    python: 'def class if elif else for while return import from as with try except finally raise lambda yield global nonlocal assert pass break continue in is not and or None True False async await match case print self del',
    javascript: 'function var let const if else for while do return class extends new this import export from default try catch finally throw async await typeof instanceof delete of in null undefined true false yield static get set switch case break continue debugger void',
    json: 'true false null',
    bash: 'if then else elif fi for while until do done case esac function in select time echo export cd sudo apt apt-get pip pip3 python python3 git curl wget ls mkdir rm cp mv cat grep sed awk chmod chown source return exit local read set unset trap kill service systemctl',
    sql: 'select from where insert into values update set delete create table drop alter add join inner left right outer full on group by order having limit offset as and or not null is in like between distinct union all primary key foreign references default index view begin commit rollback case when then else end',
    c: 'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while class public private protected virtual override namespace using template typename new delete this bool true false nullptr include define ifndef endif pragma',
    go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false string int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 float32 float64 bool byte rune error make new len cap append',
    java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var true false null record sealed'
  };

  var ALIAS = {
    py: 'python', py3: 'python', python3: 'python',
    js: 'javascript', jsx: 'javascript', ts: 'javascript', tsx: 'javascript',
    node: 'javascript', mjs: 'javascript', cjs: 'javascript',
    sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', terminal: 'bash',
    'c++': 'c', cpp: 'c', cc: 'c', cxx: 'c', h: 'c', hpp: 'c',
    cs: 'c', csharp: 'c', rust: 'c', rs: 'c', kotlin: 'java', kt: 'java',
    yml: 'json', yaml: 'json', toml: 'json', ini: 'json',
    postgres: 'sql', postgresql: 'sql', mysql: 'sql', sqlite: 'sql', plsql: 'sql',
    golang: 'go', dockerfile: 'bash', makefile: 'bash'
  };

  var C_LIKE = { javascript: 1, c: 1, go: 1, java: 1 };

  function rulesFor(lang) {
    var kw = KEYWORDS[lang];
    var rules = [];

    if (lang === 'python' || lang === 'bash') {
      rules.push({ t: 'com', re: /#[^\n]*/ });
    } else if (lang === 'sql') {
      rules.push({ t: 'com', re: /--[^\n]*/ });
    } else if (C_LIKE[lang]) {
      rules.push({ t: 'com', re: /\/\/[^\n]*|\/\*[\s\S]*?\*\// });
    }

    if (lang === 'python') {
      rules.push({ t: 'str', re: /"""[\s\S]*?"""|'''[\s\S]*?'''|r?b?"(?:[^"\\\n]|\\.)*"|r?b?'(?:[^'\\\n]|\\.)*'/ });
    } else if (lang === 'json') {
      rules.push({ t: 'str', re: /"(?:[^"\\\n]|\\.)*"/ });
    } else if (lang === 'bash') {
      rules.push({ t: 'str', re: /"(?:[^"\\]|\\.)*"|'[^']*'/ });
    } else {
      rules.push({ t: 'str', re: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/ });
    }

    if (kw) {
      rules.push({ t: 'kw', re: new RegExp('\\b(?:' + kw.split(/\s+/).join('|') + ')\\b') });
    }
    rules.push({ t: 'num', re: /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/ });
    return rules;
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function run(code, rules) {
    var master = new RegExp(rules.map(function (r) { return '(' + r.re.source + ')'; }).join('|'), 'gm');
    var out = '', last = 0, m;
    while ((m = master.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      var type = 'plain';
      for (var g = 1; g < m.length; g++) {
        if (m[g] !== undefined) { type = rules[g - 1].t; break; }
      }
      out += '<span class="tok-' + type + '">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
      if (m[0].length === 0) master.lastIndex++;
    }
    out += esc(code.slice(last));
    return out;
  }

  function highlight(code, langRaw) {
    var lang = (ALIAS[String(langRaw || '').toLowerCase()] || String(langRaw || '').toLowerCase());
    if (KEYWORDS[lang]) return run(code, rulesFor(lang));
    // универсальные правила: строки, комментарии, числа
    return run(code, [
      { t: 'com', re: /#[^\n]*|\/\/[^\n]*|--[^\n]*/ },
      { t: 'str', re: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/ },
      { t: 'num', re: /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b/ }
    ]);
  }

  window.kubanHighlight = highlight;
})();
