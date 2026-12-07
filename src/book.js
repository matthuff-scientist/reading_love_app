/* The Book I Couldn't Put Down — a storybook told in data.
   Pure DOM/SVG, no libraries, no CDN. Input rows:
   { Book, Author, Format, Era, Genre, Hours, Rank, Fav }  (Era = 'Paper era' | 'Audible era') */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var NF = { 'Leadership': 1, 'Running': 1, 'Food': 1, 'Data Visualization': 1 };
  var FIC = ['#3f566b', '#4b6580', '#34495e', '#56708a'];
  var NFC = ['#b4682f', '#c27a3d', '#9c5726', '#d08a4c'];

  // Model "day in the life": [label, startMin, endMin, readingBefore, readingAfter] (-1 = work)
  var DAY = [
    ['Commute', 0, 30, 0, 1], ['Exercise', 30, 80, 0, 1], ['Get ready', 80, 120, 0, 0],
    ['Reflection', 120, 150, 1, 1], ['Work', 150, 390, -1, -1], ['Lunch', 390, 450, 1, 1],
    ['Work', 450, 690, -1, -1], ['Commute', 690, 735, 0, 1], ['Family', 735, 840, 0, 0], ['Flex', 840, 930, 0, 0]
  ];
  var SPAN = 930;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text != null) { n.textContent = text; } return n; }
  function sv(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) { n.textContent = text; }
    return n;
  }
  function pct(x) { return Math.round(x * 100); }
  function rich(parent, parts) { // parts: strings or [string, className]
    parts.forEach(function (p) {
      if (typeof p === 'string') { parent.appendChild(document.createTextNode(p)); }
      else { parent.appendChild(el('span', p[1], p[0])); }
    });
    return parent;
  }
  function para(parts, cls) { return rich(el('p', cls || ''), parts); }
  function narrate(text, cls) { // word-by-word fade, like a story being read aloud
    var p = el('p', 'narr ' + (cls || ''));
    text.split(' ').forEach(function (w, i) { var s = el('span', 'w', w + ' '); s.style.transitionDelay = (0.9 + i * 0.07) + 's'; p.appendChild(s); });
    return p;
  }
  function orn(w) {
    var s = sv('svg', { 'class': 'orn', viewBox: '0 0 120 18', width: w || 120, height: 18 });
    s.appendChild(sv('path', { d: 'M4 9 H46 M74 9 H116', stroke: 'currentColor', 'stroke-width': 1, fill: 'none' }));
    s.appendChild(sv('path', { d: 'M60 2 L66 9 L60 16 L54 9 Z', fill: 'currentColor' }));
    s.appendChild(sv('circle', { cx: 46, cy: 9, r: 2, fill: 'currentColor' }));
    s.appendChild(sv('circle', { cx: 74, cy: 9, r: 2, fill: 'currentColor' }));
    return s;
  }
  function star(cx, cy, r, fill) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1)); }
    return sv('polygon', { points: pts.join(' '), fill: fill || '#c99a3b', stroke: '#8a6420', 'stroke-width': 0.8 });
  }
  function chrome(node, head, folio) {
    if (head) { node.appendChild(el('div', 'runhead', head)); }
    if (folio) { node.appendChild(el('div', 'folio', String(folio))); }
  }

  // ---------- numbers ----------
  function compute(rows) {
    var S = { n: rows.length, hours: 0, cells: {}, faves: [], authors: {}, longest: null, era: {} };
    rows.forEach(function (r) {
      r.nf = !!NF[r.Genre]; S.hours += r.Hours;
      var key = r.Era + '|' + (r.nf ? 'nf' : 'fic');
      var c = S.cells[key] || (S.cells[key] = { n: 0, hours: 0, fav: 0 });
      c.n++; c.hours += r.Hours; c.fav += r.Fav ? 1 : 0;
      var e = S.era[r.Era] || (S.era[r.Era] = { n: 0, hours: 0, fav: 0 });
      e.n++; e.hours += r.Hours; e.fav += r.Fav ? 1 : 0;
      var a = S.authors[r.Author] || (S.authors[r.Author] = []); a.push(r);
      if (r.Fav) { S.faves.push(r); }
      if (!S.longest || r.Hours > S.longest.Hours) { S.longest = r; }
    });
    S.faves.sort(function (a, b) { return a.Rank - b.Rank; });
    var sum = function (f) { var o = { n: 0, hours: 0, fav: 0 }; Object.keys(S.cells).forEach(function (k) { if (f(k)) { ['n', 'hours', 'fav'].forEach(function (m) { o[m] += S.cells[k][m]; }); } }); return o; };
    S.nf = sum(function (k) { return /nf$/.test(k); });
    S.fic = sum(function (k) { return /fic$/.test(k); });
    var nonWork = 0, pre = 0, post = 0;
    DAY.forEach(function (d) { if (d[3] === -1) { return; } var m = d[2] - d[1]; nonWork += m; pre += d[3] ? m : 0; post += d[4] ? m : 0; });
    S.day = { nonWork: nonWork, pre: pre, post: post, work: SPAN - nonWork };
    var P = S.era['Paper era'], A = S.era['Audible era'];
    S.paperDays = (P.hours / P.n) / (pre / 60);
    S.audioDays = (A.hours / A.n) / (post / 60);
    S.binge = Object.keys(S.authors).filter(function (k) { return S.authors[k].length >= 3; }).sort(function (a, b) { return S.authors[b].length - S.authors[a].length; });
    S.bestAuthor = S.binge.slice().sort(function (a, b) {
      var fa = S.authors[a].filter(function (r) { return r.Fav; }).length / S.authors[a].length, fb = S.authors[b].filter(function (r) { return r.Fav; }).length / S.authors[b].length;
      return fb - fa;
    })[0];
    return S;
  }
  function cell(S, era, t) { return S.cells[era + '|' + t] || { n: 0, hours: 0, fav: 0 }; }

  // ---------- covers ----------
  function filigree(w, h) {
    var s = sv('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, style: 'position:absolute;left:0;top:0;pointer-events:none' });
    var curl = 'M6 6 H64 M6 6 V64 M14 14 C44 14 56 26 56 44 C56 58 42 62 36 54 C30 46 38 38 46 43 M14 14 C14 44 26 56 44 56 C58 56 62 42 54 36 C46 30 38 38 43 46';
    [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(function (c) {
      s.appendChild(sv('path', { d: curl, transform: 'translate(' + c[0] + ',' + c[1] + ') scale(' + c[2] + ',' + c[3] + ')', fill: 'none', stroke: '#f0cf7a', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    });
    [[w / 2, 6], [w / 2, h - 6]].forEach(function (p) { s.appendChild(sv('path', { d: 'M' + (p[0] - 7) + ' ' + p[1] + ' L' + p[0] + ' ' + (p[1] - 5) + ' L' + (p[0] + 7) + ' ' + p[1] + ' L' + p[0] + ' ' + (p[1] + 5) + ' Z', fill: '#f0cf7a' })); });
    return s;
  }
  function emblem() {
    var s = sv('svg', { viewBox: '0 0 160 100', width: 150, height: 94 });
    for (var i = 0; i < 13; i++) {
      var a = Math.PI + (i / 12) * Math.PI, x2 = 80 + 70 * Math.cos(a), y2 = 70 + 62 * Math.sin(a);
      s.appendChild(sv('line', { x1: 80, y1: 66, x2: x2, y2: y2, stroke: '#f0cf7a', 'stroke-width': i % 2 ? 0.8 : 1.6, opacity: 0.8 }));
    }
    s.appendChild(sv('path', { d: 'M80 74 C62 64 36 64 18 72 V94 C36 86 62 86 80 96 C98 86 124 86 142 94 V72 C124 64 98 64 80 74 Z', fill: '#4a1511', stroke: '#f0cf7a', 'stroke-width': 2 }));
    s.appendChild(sv('path', { d: 'M80 74 V96', stroke: '#f0cf7a', 'stroke-width': 1.6 }));
    s.appendChild(sv('circle', { cx: 80, cy: 52, r: 9, fill: '#f0cf7a' }));
    return s;
  }
  function frontCover() {
    var n = el('div', 'frame');
    n.appendChild(filigree(428, 588));
    n.appendChild(el('div', 'kicker foil', 'A TALE TOLD IN NUMBERS'));
    var o = orn(120); o.style.color = '#f0cf7a'; n.appendChild(o);
    n.appendChild(emblem());
    n.appendChild(el('h1', 'foil', "The Book I Couldn't Put Down"));
    var o2 = orn(120); o2.style.color = '#f0cf7a'; n.appendChild(o2);
    n.appendChild(el('div', 'sub foil', 'Being a true account of seventy-three books, one reader, and the ten he loved'));
    n.appendChild(el('div', 'open foil', 'tap the cover to open \u2192'));
    return { node: n, cover: true };
  }
  function backCover() {
    var n = el('div', 'frame');
    n.appendChild(filigree(428, 588));
    n.appendChild(el('div', 'foil', 'The End'));
    n.lastChild.style.cssText = "font-family:'FellSC';font-size:44px;letter-spacing:.2em";
    var o = orn(140); o.style.color = '#f0cf7a'; n.appendChild(o);
    n.appendChild(el('div', 'sub foil', 'and they read, mostly, happily ever after'));
    return { node: n, cover: true };
  }

  // ---------- painted frontispiece ----------
  function painted() {
    var n = el('div', 'illum pic');
    n.appendChild(el('div', 'runhead', 'Plate the First'));
    var s = sv('svg', { viewBox: '0 0 400 440', width: 400, height: 440, style: 'display:block;margin:34px auto 0;border:1px solid #c99a3b;outline:1px solid #c99a3b;outline-offset:4px' });
    var d = sv('defs');
    d.innerHTML = '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d4f86"/><stop offset=".45" stop-color="#cf8a7c"/><stop offset="1" stop-color="#f9dba0"/></linearGradient>' +
      '<radialGradient id="sun"><stop offset="0" stop-color="#fff1b8"/><stop offset=".7" stop-color="#f3c566"/><stop offset="1" stop-color="#e29a43"/></radialGradient>' +
      '<radialGradient id="glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1708" stop-opacity=".45"/></radialGradient>' +
      '<filter id="paint"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>' +
      '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .22 0"/></filter>';
    s.appendChild(d);
    s.appendChild(sv('rect', { width: 400, height: 440, fill: 'url(#sky)' }));
    var g = sv('g', { filter: 'url(#paint)' });
    for (var i = 0; i < 26; i++) { g.appendChild(sv('circle', { cx: (i * 97) % 400, cy: 8 + ((i * 53) % 120), r: i % 3 ? 0.9 : 1.5, fill: '#fff6d8', opacity: 0.8 })); }
    g.appendChild(sv('circle', { cx: 290, cy: 190, r: 96, fill: 'url(#glow)' }));
    g.appendChild(sv('circle', { cx: 290, cy: 190, r: 46, fill: 'url(#sun)', stroke: '#a86a22', 'stroke-width': 2 }));
    for (var t = 0; t < 12; t++) { var a = t * Math.PI / 6; g.appendChild(sv('line', { x1: 290 + 38 * Math.sin(a), y1: 190 - 38 * Math.cos(a), x2: 290 + 44 * Math.sin(a), y2: 190 - 44 * Math.cos(a), stroke: '#7a4a12', 'stroke-width': 1.5 })); }
    g.appendChild(sv('line', { x1: 290, y1: 190, x2: 290 + 20 * Math.sin(Math.PI * 0.92), y2: 190 - 20 * Math.cos(Math.PI * 0.92), stroke: '#5a3410', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    g.appendChild(sv('line', { x1: 290, y1: 190, x2: 290, y2: 190 + 30, stroke: '#5a3410', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    g.appendChild(sv('path', { d: 'M0 250 C70 215 130 245 200 232 C270 218 340 250 400 232 V440 H0 Z', fill: '#7a8a78', opacity: 0.85 }));
    g.appendChild(sv('path', { d: 'M0 300 C60 262 150 300 230 280 C310 262 360 285 400 276 V440 H0 Z', fill: '#58774e' }));
    // tower of books on the middle hill
    var cols = ['#3f566b', '#b4682f', '#8c2b24', '#4d6e45', '#6a4a7c', '#c99a3b', '#35527c', '#a24a3a', '#47604f'];
    var y = 292, bx = 92;
    for (var k = 0; k < 9; k++) {
      var w = 62 - (k % 3) * 6, h = 15 - (k % 2) * 2, off = ((k * 37) % 13) - 6;
      g.appendChild(sv('rect', { x: bx + off - w / 2, y: y - h, width: w, height: h, fill: cols[k], stroke: '#1f130b', 'stroke-width': 0.8, transform: 'rotate(' + (((k * 7) % 5) - 2) + ' ' + bx + ' ' + (y - h / 2) + ')' }));
      g.appendChild(sv('line', { x1: bx + off - w / 2 + 6, x2: bx + off + w / 2 - 6, y1: y - h / 2, y2: y - h / 2, stroke: '#f0cf7a', 'stroke-width': 0.8, opacity: 0.7 }));
      y -= h;
    }
    g.appendChild(sv('line', { x1: bx, y1: y, x2: bx, y2: y - 26, stroke: '#2a1a10', 'stroke-width': 1.5 }));
    g.appendChild(sv('path', { d: 'M' + bx + ' ' + (y - 26) + ' l22 7 l-22 7 z', fill: '#8c2b24' }));
    g.appendChild(sv('path', { d: 'M0 360 C80 318 170 352 250 338 C320 326 370 345 400 336 V440 H0 Z', fill: '#3d5c3a' }));
    // tree + reader + lantern
    g.appendChild(sv('rect', { x: 296, y: 296, width: 11, height: 70, fill: '#4a2f1a' }));
    [[300, 280, 42], [276, 296, 30], [326, 298, 30], [300, 262, 28]].forEach(function (c) { g.appendChild(sv('circle', { cx: c[0], cy: c[1], r: c[2], fill: '#2f4f33' })); g.appendChild(sv('circle', { cx: c[0] - 6, cy: c[1] - 6, r: c[2] * 0.6, fill: '#3e6a40', opacity: 0.7 })); });
    g.appendChild(sv('circle', { cx: 236, cy: 372, r: 30, fill: 'url(#glow)' }));
    g.appendChild(sv('circle', { cx: 236, cy: 366, r: 5, fill: '#ffd96a' }));
    g.appendChild(sv('circle', { cx: 262, cy: 346, r: 7, fill: '#e8c4a0' }));
    g.appendChild(sv('path', { d: 'M252 356 C252 346 272 346 272 356 L274 376 H250 Z', fill: '#8c2b24' }));
    g.appendChild(sv('path', { d: 'M254 362 l9 -5 l9 5 v8 l-9 -4 l-9 4 z', fill: '#f2e7ce', stroke: '#2a1a10', 'stroke-width': 0.8 }));
    [[60, 110], [86, 96], [120, 118]].forEach(function (b) { g.appendChild(sv('path', { d: 'M' + b[0] + ' ' + b[1] + ' q5 -6 10 0 q5 -6 10 0', fill: 'none', stroke: '#3a2a3a', 'stroke-width': 1.4 })); });
    s.appendChild(g);
    s.appendChild(sv('rect', { width: 400, height: 440, filter: 'url(#grain)', opacity: 0.6 }));
    s.appendChild(sv('rect', { width: 400, height: 440, fill: 'url(#vig)' }));
    n.appendChild(s);
    n.appendChild(el('div', 'caption', 'The Kingdom of Fifteen Hours'));
    return { node: n };
  }

  function onceUpon(S) {
    var n = el('div', 'illum');
    n.appendChild(el('div', 'runhead', 'Prologue'));
    var wrap = el('div', 'once');
    var cap = el('div', 'initial', 'O');
    wrap.appendChild(cap);
    wrap.appendChild(narrate('nce upon a time, in a land of long workdays, there lived a reader who had almost no time to read.', 'lead'));
    n.appendChild(wrap);
    var o = orn(110); o.style.cssText = 'color:#c99a3b;margin:8px auto'; n.appendChild(o);
    var p2 = narrate(S.n + ' books and ' + Math.round(S.hours) + ' hours later, only ' + S.faves.length + ' were ever truly loved. This is the tale of which ones, and what it cost him to find out.', 'hook');
    n.appendChild(p2);
    n.appendChild(el('span', 'hand late', 'psst... there is a twist.'));
    n.appendChild(el('div', 'turn', 'turn the page \u2192'));
    var page = { node: n };
    page.show = function () { n.classList.add('in'); };
    page.hide = function () { n.classList.remove('in'); };
    return page;
  }

  // ---------- day clock ----------
  function arc(cx, cy, r, a0, a1) {
    var p = function (a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    var s = p(a0), e = p(a1), large = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + s[0] + ' ' + s[1] + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + e[0] + ' ' + e[1];
  }
  var clockId = 0;
  function clockPage(S, plate, caption, startMode, autoPost, head, folio) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'plate-title', plate));
    var id = 'h' + (++clockId);
    var svg = sv('svg', { viewBox: '0 0 400 400', width: 400, height: 400 });
    var defs = sv('defs');
    defs.innerHTML = '<pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#d9c79c"/><line x1="0" y1="0" x2="0" y2="6" stroke="#5a4430" stroke-width="3"/></pattern>';
    svg.appendChild(defs);
    svg.appendChild(sv('circle', { cx: 200, cy: 200, r: 188, fill: 'none', stroke: '#6b5440', 'stroke-width': 1 }));
    svg.appendChild(sv('circle', { cx: 200, cy: 200, r: 122, fill: 'none', stroke: '#6b5440', 'stroke-width': 1 }));
    var segs = [];
    DAY.forEach(function (d) {
      var a0 = -Math.PI / 2 + (d[1] / SPAN) * 2 * Math.PI + 0.012, a1 = -Math.PI / 2 + (d[2] / SPAN) * 2 * Math.PI - 0.012;
      var p = sv('path', { d: arc(200, 200, 155, a0, a1), fill: 'none', 'stroke-width': 56, 'class': 'seg' });
      p.setAttribute('stroke', d[3] === -1 ? 'url(#' + id + ')' : '#e6d6b0');
      svg.appendChild(p); segs.push({ p: p, d: d });
    });
    var pctT = sv('text', { x: 200, y: 212, 'text-anchor': 'middle', 'font-size': 62 }, '');
    svg.appendChild(pctT);
    svg.appendChild(sv('text', { x: 200, y: 238, 'text-anchor': 'middle', 'font-size': 14, 'class': 'soft' }, 'of his free hours'));
    svg.appendChild(sv('text', { x: 200, y: 256, 'text-anchor': 'middle', 'font-size': 14, 'class': 'soft' }, 'given to books'));
    svg.appendChild(sv('text', { x: 200, y: 8, 'text-anchor': 'middle', 'font-size': 13, 'class': 'sc soft' }, 'DAWN \u00b7 5:30'));
    svg.appendChild(sv('text', { x: 200, y: 398, 'text-anchor': 'middle', 'font-size': 13, 'class': 'sc soft' }, 'DUSK \u00b7 9:00'));
    function set(mode) {
      segs.forEach(function (s) { if (s.d[3] !== -1) { s.p.setAttribute('stroke', (mode === 'post' ? s.d[4] : s.d[3]) ? '#d9a441' : '#e6d6b0'); } });
      pctT.textContent = pct((mode === 'post' ? S.day.post : S.day.pre) / S.day.nonWork) + '%';
    }
    set(startMode);
    var f = el('div', 'fig'); f.appendChild(svg); n.appendChild(f);
    var lg = el('div', 'legend');
    [['#5a4430', 'work'], ['#e6d6b0', 'free time'], ['#d9a441', 'reading']].forEach(function (x) { var s = el('span'); var i = el('i'); i.style.background = x[0]; s.appendChild(i); s.appendChild(document.createTextNode(x[1])); lg.appendChild(s); });
    n.appendChild(lg); n.appendChild(el('div', 'caption', caption));
    var page = { node: n };
    if (autoPost) { page.show = function () { setTimeout(function () { set('post'); }, 700); }; page.hide = function () { set('pre'); }; }
    return page;
  }

  function textPage(chap, title, bodyNodes, head, folio, extra) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'chap', chap));
    n.appendChild(el('h2', 'title', title));
    var o = orn(100); o.style.cssText = 'color:#8c2b24;margin:0 auto 12px'; n.appendChild(o);
    var b = el('div', 'body'); bodyNodes.forEach(function (x) { b.appendChild(x); }); n.appendChild(b);
    if (extra) { extra.forEach(function (x) { n.appendChild(x); }); }
    return { node: n };
  }

  // ---------- shelf ----------
  function shelfPage(rows, head, folio) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'plate-title', 'Plate the Third \u00b7 The Shelf'));
    var svg = sv('svg', { viewBox: '0 0 400 450', width: 400, height: 450 });
    var tip = el('div', 'tipline hand', '');
    var spines = [];
    var eras = [['Paper era', 205], ['Audible era', 430]];
    eras.forEach(function (er, ei) {
      var list = rows.filter(function (r) { return r.Era === er[0]; });
      var w = 384 / 45;
      list.forEach(function (r, i) {
        var h = 14 + r.Hours * 2.9, x = 8 + i * w, pal = r.nf ? NFC : FIC;
        var g = sv('g', { 'class': 'spine' + (r.Format === 'Audible' ? ' audio' : '') });
        g.appendChild(sv('rect', { x: x, y: er[1] - h, width: w * 0.88, height: h, fill: pal[(i * 7 + ei) % 4], stroke: '#1f130b', 'stroke-width': 0.7 }));
        g.appendChild(sv('rect', { x: x, y: er[1] - h + 4, width: w * 0.88, height: 2, fill: '#f0cf7a', opacity: 0.55 }));
        g.addEventListener('mouseenter', function () { tip.textContent = r.Book + ' \u2014 ' + r.Author + ' (' + (r.Hours ? r.Hours.toFixed(1) + ' hrs' : 'no listen time') + ')'; });
        svg.appendChild(g); spines.push({ g: g, r: r });
      });
      svg.appendChild(sv('rect', { x: 0, y: er[1], width: 400, height: 9, fill: '#7a4e28', stroke: '#3a2412', 'stroke-width': 1 }));
      svg.appendChild(sv('text', { x: 392, y: er[1] + 24, 'text-anchor': 'end', 'font-size': 13, 'class': 'soft', 'font-style': 'italic' }, (ei ? 'the years of listening \u00b7 ' : 'the paper years \u00b7 ') + list.length + ' books'));
    });
    var f = el('div', 'fig'); f.appendChild(svg); n.appendChild(f); n.appendChild(tip);
    return { node: n, hideAudio: function (on) { spines.forEach(function (s) { s.g.classList.toggle('hid', on && s.r.Format === 'Audible'); }); } };
  }

  // ---------- the twist plate ----------
  function twistPlate(S, head, folio) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'plate-title', 'Plate the Fourth \u00b7 Where the Hours Went'));
    var svg = sv('svg', { viewBox: '0 0 400 440', width: 400, height: 440 });
    var base = 350, sc = 0.62, bw = 112;
    var cols = [['Paper era', 'the paper years', 62], ['Audible era', 'the years of listening', 226]];
    var stars = [];
    cols.forEach(function (c) {
      var y = base;
      ['nf', 'fic'].forEach(function (t) {
        var ce = cell(S, c[0], t), h = ce.hours * sc;
        var rect = sv('rect', { x: c[2], y: y - h, width: bw, height: h, fill: t === 'nf' ? '#b4682f' : '#3f566b', stroke: '#1f130b', 'stroke-width': 1, 'class': 'rise' });
        svg.appendChild(rect);
        var lab = sv('text', { x: c[2] + bw / 2, y: y - h / 2 + 5, 'text-anchor': 'middle', 'font-size': 14, fill: '#fff6e0', style: 'fill:#fff6e0' }, h > 30 ? Math.round(ce.hours) + ' hrs ' + (t === 'nf' ? 'lessons' : 'stories') : '');
        svg.appendChild(lab);
        if (h <= 30) { svg.appendChild(sv('text', { x: c[2] - 8, y: y - h / 2 + 5, 'text-anchor': 'end', 'font-size': 13, 'class': 'soft' }, Math.round(ce.hours) + ' hrs lessons')); }
        for (var k = 0; k < ce.fav; k++) { var st = star(c[2] + bw + 18, y - h / 2 + (k - (ce.fav - 1) / 2) * 20, 9); st.setAttribute('class', 'starpop'); st.style.transitionDelay = (1.2 + k * 0.25) + 's'; svg.appendChild(st); stars.push(st); }
        y -= h;
      });
      svg.appendChild(sv('text', { x: c[2] + bw / 2, y: base + 24, 'text-anchor': 'middle', 'font-size': 16 }, c[1]));
      svg.appendChild(sv('text', { x: c[2] + bw / 2, y: base + 42, 'text-anchor': 'middle', 'font-size': 13, 'class': 'soft' }, Math.round(S.era[c[0]].hours) + ' hours \u00b7 ' + S.era[c[0]].n + ' books'));
    });
    svg.appendChild(sv('line', { x1: 30, x2: 380, y1: base, y2: base, stroke: '#2b1d14', 'stroke-width': 1.5 }));
    var f = el('div', 'fig twist'); f.appendChild(svg); n.appendChild(f);
    var lg = el('div', 'legend');
    [['#3f566b', 'stories (fiction)'], ['#b4682f', 'lessons (nonfiction)']].forEach(function (x) { var s = el('span'); var i = el('i'); i.style.background = x[0]; s.appendChild(i); s.appendChild(document.createTextNode(x[1])); lg.appendChild(s); });
    var ls = el('span', null, '\u2605 a top-ten favorite'); ls.style.color = '#8a6420'; lg.appendChild(ls);
    n.appendChild(lg);
    var page = { node: n };
    page.show = function () { setTimeout(function () { n.classList.add('shown'); }, 350); };
    page.hide = function () { n.classList.remove('shown'); };
    return page;
  }

  // ---------- ledger ----------
  function ledgerPage(S, head, folio) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'plate-title', 'Plate the Fifth \u00b7 The Ledger'));
    var card = el('div', 'card');
    card.appendChild(el('div', 'hd', 'HOURS SPENT TO FIND ONE FAVORITE'));
    var per = function (c) { return c.fav ? c.hours / c.fav : 0; };
    var P = S.era['Paper era'], A = S.era['Audible era'];
    var rows = [['Lessons', per(S.nf), false], ['Stories', per(S.fic), false], ['Paper years', per(P), true], ['Audible years', per(A), false]];
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }));
    rows.forEach(function (r, i) {
      var row = el('div', 'crow' + (i === 2 ? ' sep' : ''));
      row.appendChild(el('span', null, r[0]));
      var cellb = el('div'); var bar = el('div', 'bar'); bar.style.setProperty('--w', Math.max(r[1] / max * 100, 3).toFixed(1) + '%'); cellb.appendChild(bar); row.appendChild(cellb);
      row.appendChild(el('span', 'v', Math.round(r[1]) + 'h'));
      card.appendChild(row);
    });
    card.appendChild(el('div', 'times', (per(S.fic) / per(S.nf)).toFixed(1) + '\u00d7'));
    n.appendChild(card);
    var au = el('div', 'authors');
    au.appendChild(el('div', 'plate-title', 'Authors He Returned To'));
    S.binge.forEach(function (a) {
      var row = el('div', 'arow'); row.appendChild(el('span', null, a));
      var dots = el('div', 'dots');
      S.authors[a].forEach(function (r) { dots.appendChild(el('span', 'dot' + (r.Fav ? ' love' : ''))); });
      row.appendChild(dots); au.appendChild(row);
    });
    au.appendChild(el('div', 'caption', 'gold with a ribbon = a favorite'));
    n.appendChild(au);
    var page = { node: n };
    page.show = function () { setTimeout(function () { n.classList.add('shown'); }, 350); };
    page.hide = function () { n.classList.remove('shown'); };
    return page;
  }

  function tenPage(S, head, folio) {
    var n = el('div'); chrome(n, head, folio);
    n.appendChild(el('div', 'plate-title', 'The Bedside Shelf'));
    n.appendChild(el('div', 'caption', 'the ten worth keeping, in his order of love'));
    var ul = el('ul', 'faves');
    S.faves.forEach(function (r) {
      var li = el('li'); li.appendChild(el('span', 'rk', String(r.Rank)));
      var t = el('div', 'tt'); t.appendChild(document.createTextNode(r.Book));
      var sm = el('small'); var tag = el('span', 'tag'); tag.style.background = r.nf ? '#b4682f' : '#3f566b'; sm.appendChild(tag); sm.appendChild(document.createTextNode(r.Author)); t.appendChild(sm);
      li.appendChild(t); li.appendChild(el('span', 'hh', r.Hours ? Math.round(r.Hours) + ' hrs' : '\u2014'));
      ul.appendChild(li);
    });
    n.appendChild(ul);
    return { node: n };
  }

  // ---------- assemble ----------
  function render(root, rows) {
    var S = compute(rows);
    var P = S.era['Paper era'], A = S.era['Audible era'];
    var aFic = cell(S, 'Audible era', 'fic'), aNf = cell(S, 'Audible era', 'nf');
    root.textContent = '';
    var pg = [];

    pg[0] = frontCover();
    pg[1] = painted();
    pg[2] = onceUpon(S);
    pg[3] = clockPage(S, 'Plate the Second \u00b7 A Day, Before', 'five-thirty to nine; reading in gold', 'pre', false, 'The Book I Couldn\u2019t Put Down', 3);
    pg[4] = textPage('Chapter the First', 'The Thin Ribbon', [
      para(['Every day held ', [(SPAN / 60).toFixed(1), 'n'], ' waking hours, and work claimed ', [pct(S.day.work / SPAN) + '%', 'n'], ' of them. What was left was a thin ribbon of time: a quiet half hour at dawn, and lunch.'], 'first'),
      para(['Ninety minutes in all. That was ', [pct(S.day.pre / S.day.nonWork) + '%', 'n'], ' of his free time, and every page he read.']),
      el('span', 'hand', 'not much, was it?')
    ], 'Chapter I', 4);
    pg[5] = clockPage(S, 'Plate the Second \u00b7 A Day, After', 'the same day, with a visitor', 'pre', true, 'The Book I Couldn\u2019t Put Down', 5);
    pg[6] = textPage('Chapter the Second', 'The Visitor', [
      para(['Then one evening ', ['Audible', 'n'], ' came to stay. It rode along on the commute and ran beside him at dawn.'], 'first'),
      para(['The ribbon became a river. Reading rose from ', [pct(S.day.pre / S.day.nonWork) + '%', 'n'], ' of his free time to ', [pct(S.day.post / S.day.nonWork) + '%', 'n'], ', and the average book, once ', [S.paperDays.toFixed(1) + ' days', 'n'], ' in the making, was finished in ', [S.audioDays.toFixed(1) + '.', 'n']]),
      el('span', 'hand', '(a modeled day, not a diary)')
    ], 'Chapter II', 6);
    var shelf = shelfPage(rows, 'The Book I Couldn\u2019t Put Down', 7);
    pg[7] = shelf;
    var tip = el('div', 'tipline');
    var tabs = el('div', 'tabs');
    var tYes = el('button', 'tab on', 'Listening counts'), tNo = el('button', 'tab', 'Paper only');
    function pick(no) { tNo.classList.toggle('on', no); tYes.classList.toggle('on', !no); shelf.hideAudio(no); }
    [[tYes, false], [tNo, true]].forEach(function (x) { x[0].addEventListener('click', function (e) { e.stopPropagation(); pick(x[1]); }); tabs.appendChild(x[0]); });
    pg[8] = textPage('Chapter the Third', 'The Shelf', [
      para(['Here they all stand: ', [S.n + ' books', 'n'], ', ', [Math.round(S.hours) + ' hours', 'n'], ', each spine as tall as it was long. ', P.n + ' came from the paper years, ' + A.n + ' from the years of listening.'], 'first'),
      para(['Some say listening is not reading. You decide:'])
    ], 'Chapter III', 8, [tabs, para(['Either way, a shelf this full must mean a great love of reading. Turn the page. It does not, quite.'], 'closing')]);
    pg[9] = twistPlate(S, 'The Book I Couldn\u2019t Put Down', 9);
    var stamp = el('div', 'stampwrap'); stamp.appendChild(el('span', 'stamp', 'The Twist'));
    pg[10] = textPage('Chapter the Fourth', 'Stories and Lessons', [
      stamp,
      para(['Count the hours instead of the titles and the tale turns. In the Audible years, ', [pct(aFic.hours / A.hours) + '%', 'n'], ' of every listening hour went to fiction: ', [Math.round(aFic.hours) + ' hours', 'n'], ' that yielded ', [String(aFic.fav), 'n'], ' favorite.']),
      para(['The lessons got ', [pct(aNf.hours / A.hours) + '%', 'n'], ' of the hours and earned ', [aNf.fav + ' of ' + A.fav, 'n'], '.']),
      el('div', 'pull', 'He had mistaken a full shelf for a loved one.')
    ], 'Chapter IV', 10);
    pg[11] = ledgerPage(S, 'The Book I Couldn\u2019t Put Down', 11);
    var perNf = S.nf.hours / S.nf.fav, perFic = S.fic.hours / S.fic.fav;
    var ba = S.authors[S.bestAuthor], baFav = ba.filter(function (r) { return r.Fav; }).length;
    pg[12] = textPage('Chapter the Fifth', 'The Price of a Favorite', [
      para(['Spend hours as the currency and the ledger is plain. A favorite lesson cost him about ', [Math.round(perNf) + ' hours', 'n'], ' to find. A favorite story cost ', [Math.round(perFic), 'n'], ', which is ', [(perFic / perNf).toFixed(1) + ' times', 'n'], ' as much.'], 'first'),
      para(['Even loyalty did not pay. Five books by one author, five by another, and not a single favorite between them. Only ', [S.bestAuthor, 'n'], ' repaid the habit: ', ba.length + ' books, ' + baFav + ' favorites.'])
    ], 'Chapter V', 12);
    pg[13] = tenPage(S, 'The Book I Couldn\u2019t Put Down', 13);
    var col = el('div', 'colophon small');
    col.textContent = 'Set in IM Fell English. 73 titles, one reader, no read dates: a tale, not a proof. Genres recoded; stories = science fiction, thrillers, classics; lessons = leadership, running, food, data visualization. Hours are Audible-equivalent and the day is modeled.';
    pg[14] = textPage('Epilogue', 'The Last Page', [
      para(['So does he really love to read? He does, the way one loves a few good friends rather than a crowded room.'], 'first'),
      para(['The longest book he ever finished, ', [Math.round(S.longest.Hours) + ' hours', 'n'], ' of ' + S.longest.Author.split(' ').pop() + ', is on the list of ten. Length was never the trouble. Only the choosing.']),
      para(['So tonight, pick a lesson, then a story, and let the series go. And the reader? The reader was me. Goodnight.']),
      col
    ], 'Epilogue', 14);
    pg[15] = backCover();

    var desk = el('div', 'desk'), stage = el('div', 'stage'), book = el('div', 'book');
    stage.appendChild(book); desk.appendChild(stage); root.appendChild(desk);
    var bloom = el('div', 'bloom'); desk.appendChild(bloom);

    var leaves = [], N = pg.length / 2, state = 0, visible = {};
    function face(p, side) {
      var f = el('div', 'face ' + side + (p.cover ? ' cover' : ' page'));
      f.appendChild(p.node); return f;
    }
    for (var i = 0; i < N; i++) {
      var leaf = el('div', 'leaf');
      leaf.appendChild(face(pg[2 * i], 'front')); leaf.appendChild(face(pg[2 * i + 1], 'back'));
      (function (idx) { leaf.addEventListener('click', function () { goto(idx < state ? idx : idx + 1); }); })(i);
      leaves.push(leaf); book.appendChild(leaf);
    }
    var label = el('span');
    var prev = el('button', null, '\u2039 turn back'), next = el('button', null, 'turn on \u203a');
    var nav = el('div', 'nav'); nav.appendChild(prev); nav.appendChild(label); nav.appendChild(next); desk.appendChild(nav);
    var lamp = el('button', 'lampbtn', '\u263e lamplight'); lamp.addEventListener('click', function () { desk.classList.toggle('lamp-off'); }); desk.appendChild(lamp);
    prev.addEventListener('click', function () { goto(state - 1); }); next.addEventListener('click', function () { goto(state + 1); });
    document.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { goto(state + 1); } else if (e.key === 'ArrowLeft') { goto(state - 1); } });

    function visIdx(s) { return s === 0 ? [0] : s >= N ? [pg.length - 1] : [2 * s - 1, 2 * s]; }
    function goto(s) {
      s = Math.max(0, Math.min(N, s)); if (s === state && Object.keys(visible).length) { return; }
      var old = state; state = s;
      leaves.forEach(function (lf, i) {
        var fl = i < s; lf.classList.toggle('flipped', fl);
        if ((i < old) !== fl) { lf.style.zIndex = 200; setTimeout(function (z, el2) { el2.style.zIndex = z; }.bind(null, fl ? i + 1 : 100 - i, lf), 1200); } else { lf.style.zIndex = fl ? i + 1 : 100 - i; }
      });
      book.style.transform = s === 0 ? 'translateX(-240px)' : s >= N ? 'translateX(240px)' : 'translateX(0)';
      var now = {}; visIdx(s).forEach(function (k) { now[k] = 1; });
      Object.keys(visible).forEach(function (k) { if (!now[k] && pg[k].hide) { pg[k].hide(); } });
      Object.keys(now).forEach(function (k) { if (!visible[k] && pg[k].show) { setTimeout(function () { if (state === s && pg[k].show) { pg[k].show(); } }, 750); } });
      visible = now;
      label.textContent = s === 0 ? 'the cover' : s >= N ? 'the end' : 'pages ' + (2 * s - 1) + ' \u2013 ' + (2 * s);
      prev.disabled = s === 0; next.disabled = s >= N;
    }
    function fit() { var sc = Math.min(root.clientWidth / 1000, (root.clientHeight - 54) / 700); stage.style.transform = 'scale(' + Math.max(sc, 0.3) + ')'; }
    window.addEventListener('resize', fit); fit();
    goto(0);
    // like the storybooks of old, it opens by itself
    setTimeout(function () { if (state === 0) { bloom.classList.add('go'); goto(1); } }, 2600);
  }

  window.renderStory = render;
})();
