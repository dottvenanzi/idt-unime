/* Stringhe dell'interfaccia — app italiana. Le chiavi devono coincidere con strings-en.js. */
var S = {
  keyHistory: "itd-it-history", keyQuiz: "itd-it-quiz",
  course: "Malattie Infettive e Tropicali",
  homeMeta: "{c} capitoli · {q} domande",
  examSim: "Simulazione d’esame", recent: "Ultimi voti:", chapters: "Capitoli",
  loading: "Caricamento…", loadFail: "Impossibile caricare il capitolo.", secNotFound: "Sezione non trovata.",
  sections: "Sezioni", chapter: "Capitolo", keyPoints: "Punti chiave",
  redFlagsShort: "Campanelli d’allarme", redFlags: "Campanelli d’allarme e trappole frequenti all’esame", openQ: "Domande aperte", refs: "Bibliografia",
  fullText: "Testo completo", practice: "Domande ({n})", seeBelow: "vedi sotto", dayUnit: " gg",
  quizIntro: "{n} domande estratte a caso tra {q}. Sufficienza con {p} risposte corrette.",
  thCorrect: "Corrette", thGrade: "Voto", sameNumber: "Lo stesso numero, in trentesimi", insufficient: "Insufficiente", start: "Inizia",
  answered: "{n} con risposta", submit: "Consegna", prev: "Precedente", next: "Successiva", jump: "Vai alla domanda",
  missing1: "<b>1 senza risposta</b>, contata come errata.", missingN: "<b>{n} senza risposta</b>, contate come errate.", keepGoing: "Torna alle domande",
  passMark: "sufficienza {n}", score: "{c}/{n} corrette · {m} min", newQuiz: "Nuovo quiz", toRevise: "Da ripassare",
  review: "Revisione", fWrong: "Errate ({n})", fAll: "Tutte ({n})", yours: "(tua risposta)", notAnswered: "Senza risposta.",
  openInCh: "Apri nel capitolo", why: "Sezione della dispensa", noWrong: "Nessuna risposta errata.",
  curb: {
    items: [["C", "Confusione"], ["U", "Urea &gt;7 mmol/l (BUN &gt;19 mg/dl)"], ["R", "Frequenza respiratoria ≥30/min"], ["B", "PAS &lt;90 o PAD ≤60 mmHg"], ["65", "Età ≥65 anni"]],
    note: "Un punto per voce. Supporta il giudizio clinico, non lo sostituisce.",
    r0: "Ambulatoriale", r12: "In genere ricovero in reparto", age: "Un punteggio di 1 dovuto solo all'età può non richiedere il ricovero.", r3: "Ospedale; valutare la terapia intensiva"
  },
  cycle: {
    title: "Il ciclo vitale di <i>Plasmodium</i>",
    aria: "Ciclo vitale: puntura della zanzara, fase epatica, fase ematica, gametociti, ritorno alla zanzara",
    host: "Ospite<br>umano",
    n1: ["1 · Puntura della zanzara", "Sporozoiti", "<span>Femmina di <i>Anopheles</i>, dal tramonto all’alba</span>"],
    n2: ["2 · Fegato", "Schizonte epatocitario", "<span>Silente. Questa fase è l’<b>incubazione</b>.</span><div class=\"sub\"><b>Ipnozoiti</b> (<i>vivax</i>, <i>ovale</i>): quiescenti, recidive dopo settimane-mesi</div>"],
    n3: ["3 · Globuli rossi", "Fase ematica = sintomi", "<div class=\"ring\"><i>anello</i>→<i>trofozoite</i>→<i>schizonte</i>→<i>rottura</i></div><span>I merozoiti invadono nuovi globuli rossi</span>"],
    n4: ["4 · Trasmissione", "Gametociti", "<span>Assunti dalla zanzara; ciclo sessuato nel suo intestino</span>"]
  },
  pkpd: {
    title: "I tre indici PK/PD su un’unica curva di concentrazione",
    aria: "Curva concentrazione-tempo con linea della MIC, Cmax, tempo sopra la MIC e AUC",
    time: "tempo", conc: "concentrazione",
    cols: [["T &gt; MIC", "β-lattamici", "Mantenere i livelli sopra la MIC: infusione prolungata"], ["Cmax / MIC", "Aminoglicosidi", "Picco elevato: monosomministrazione giornaliera"], ["AUC / MIC", "Vancomicina, fluorochinoloni, linezolid", "Esposizione giornaliera totale"]]
  },
  incub: {
    title: "Incubazione dopo la puntura (giorni, in scala)", months: "→ mesi",
    typical: "tipica 12-14 gg", range: "intervallo 7-30 gg", late: "può manifestarsi dopo settimane o mesi (ipnozoiti)",
    note: "L’immunità parziale o una profilassi inadeguata possono prolungare l’incubazione."
  }
};

/* IDT UniMe — shared app code for the EN and IT apps. Built by app-shared/make.py into app/app.js and app-it/app.js,
   prefixed by the language strings (app-shared/strings-en.js or strings-it.js, which define `var S`).
   Data: data/index.js (CHAPTERS), data/questions.js (QBANK), data/chapters/chNN.js (full text, on demand),
   revision/chNN.js (revision schemes). Do not edit app/app.js or app-it/app.js by hand. */
(function () {
  "use strict";
  var CH = window.CHAPTERS || [], QB = window.QBANK || [], REV = window.REVISION || {};
  var QUIZ_SIZE = 31, PASS = 18;
  var SC = window, view = document.getElementById("view"), navSlot = document.getElementById("secnav-slot");
  var L = ["A", "B", "C", "D"];
  var chByNum = {}; CH.forEach(function (c) { chByNum[c.num] = c; });

  /* ---------- storage (optional, per device) ---------- */
  function sget(store, k, d) { try { var v = window[store].getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function sset(store, k, v) { try { window[store].setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- helpers ---------- */
  function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function strip(s) { var d = document.createElement("div"); d.innerHTML = s; return d.textContent; }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(t, o) { return t.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  var loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res;
      s.onerror = function () { delete loaded[src]; rej(new Error(S.loadFail)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function loadChapter(n) {
    window.CHDATA = window.CHDATA || {};
    if (window.CHDATA[n]) return Promise.resolve(window.CHDATA[n]);
    return loadScript("data/chapters/ch" + pad(n) + ".js").then(function () { return window.CHDATA[n]; });
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* Grading (unchanged): 31/31 = 30 e lode; 18-30 = that grade out of 30; <18 = insufficient. */
  function gradeOf(correct) {
    if (correct === QUIZ_SIZE) return { label: "30 e lode", cls: "lode", note: "" };
    if (correct >= PASS) return { label: correct + "/30", cls: "", note: "" };
    return { label: S.insufficient, cls: "fail", note: fmt(S.passMark, { n: PASS }) };
  }
  /* Sticker bands (by correct answers): 31, 27-30, 24-26, 21-23, 18-20, <18. Images in stickers/, English for both apps. */
  function stickerOf(correct) {
    var bands = [[31, "lode", "30 e lode"], [27, "outstanding", "Outstanding!"], [24, "great", "Great job"], [21, "welldone", "Well done"], [18, "passed", "Passed"], [0, "tryagain", "Try again!"]];
    for (var i = 0; i < bands.length; i++) if (correct >= bands[i][0]) return { src: "stickers/" + bands[i][1] + ".webp", alt: bands[i][2] };
  }
  function secLabel(id) { return /^\d/.test(id) ? "§" + id : id; }
  function sectionMatches(qsec, secId) {
    return qsec.some(function (s) {
      s = s.replace(/–.*/, "");
      return s === secId || s.split(".")[0] === secId;
    });
  }
  function sectionHtml(data, id) {
    id = id.replace(/–.*/, "");
    for (var i = 0; i < data.sections.length; i++) {
      var s = data.sections[i];
      if (s.id === id) return s.html + s.subs.map(function (u) { return "<h3>" + u.id + " " + u.title + "</h3>" + u.html; }).join("");
      for (var j = 0; j < s.subs.length; j++) if (s.subs[j].id === id) return "<h3>" + s.subs[j].id + " " + s.subs[j].title + "</h3>" + s.subs[j].html;
    }
    return "";
  }

  /* ---------- visual components for revision schemes ---------- */
  var ARROW_D = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v11M3 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function title(v) { return v.title ? '<p class="vtitle">' + v.title + "</p>" : ""; }
  function cap(v) { return v.caption ? '<p class="vcap">' + v.caption + "</p>" : ""; }
  var VIS = {
    stats: function (v) { return title(v) + '<div class="stats">' + v.items.map(function (i) { return '<div class="stat"><b>' + i.v + "</b><span>" + i.l + "</span></div>"; }).join("") + "</div>" + cap(v); },
    cards: function (v) { return title(v) + '<div class="cards">' + v.items.map(function (i) { return '<div class="card ' + (i.tone || "") + '"><h4>' + i.h + "</h4><p>" + i.p + "</p>" + (i.tag ? '<span class="tag">' + i.tag + "</span>" : "") + "</div>"; }).join("") + "</div>" + cap(v); },
    grid: function (v) { return title(v) + '<div class="grid8">' + v.items.map(function (i) { return '<div class="card"><h4>' + i.h + "</h4><p>" + i.p + "</p></div>"; }).join("") + "</div>" + cap(v); },
    chips: function (v) { return title(v) + '<div class="chips">' + v.groups.map(function (g) { return '<div class="chipgrp">' + (g.h ? "<b>" + g.h + "</b>" : "") + g.items.map(function (i) { return '<span class="chip">' + i + "</span>"; }).join("") + "</div>"; }).join("") + "</div>" + cap(v); },
    compare: function (v) { return title(v) + '<div class="compare">' + v.cols.map(function (c) { return '<div class="col ' + (c.tone || "") + '"><h4>' + c.h + (c.tag ? ' <span class="tag">' + c.tag + "</span>" : "") + "</h4><ul>" + c.items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul></div>"; }).join("") + "</div>" + cap(v); },
    flow: function (v) {
      var steps = v.steps.map(function (s) { return '<div class="fstep ' + (s.tone || "") + '"><b>' + s.h + "</b>" + (s.p ? "<span>" + s.p + "</span>" : "") + "</div>"; });
      return title(v) + '<div class="flow ' + (v.dir === "row" ? "row" : "") + '">' + (v.dir === "row" ? steps.join("") : steps.join('<div class="farrow">' + ARROW_D + "</div>")) + "</div>" + cap(v);
    },
    timeline: function (v) { return title(v) + '<div class="timeline">' + v.points.map(function (p) { return '<div class="tpt ' + (p.tone || "") + '"><div class="at">' + p.at + "</div><b>" + p.h + "</b>" + (p.p ? "<span>" + p.p + "</span>" : "") + "</div>"; }).join("") + "</div>" + cap(v); },
    algo: function (v) {
      return title(v) + '<div class="algo">' + v.nodes.map(function (n) {
        return '<div class="anode"><div class="q">' + n.q + '</div><div class="opts">' + n.opts.map(function (o) {
          return '<div class="aopt ' + (o.tone || "") + '"><span class="w">' + o.when + "</span><b>" + o.to + "</b>" + (o.next ? '<span class="nx">' + S.seeBelow + "</span>" : "") + "</div>";
        }).join("") + "</div></div>";
      }).join('<div class="farrow">' + ARROW_D + "</div>") + "</div>" + cap(v);
    },
    table: function (v) { return title(v) + '<div class="tbl"><table><thead><tr>' + v.head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" + v.rows.map(function (r) { return "<tr>" + r.map(function (x, i) { return (i === 0 ? "<th scope=\"row\">" : "<td>") + x + (i === 0 ? "</th>" : "</td>"); }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + cap(v); },
    ladder: function (v) { return title(v) + '<div class="ladder">' + v.steps.map(function (s) { return '<div class="rung ' + (s.tone || "") + '"><b>' + s.h + "</b><span>" + s.p + "</span></div>"; }).join("") + "</div>" + cap(v); },
    note: function (v) { return '<div class="note"><b>' + v.h + "</b><p>" + v.p + "</p></div>"; },
    curb65: function () {
      var c = S.curb;
      return '<div class="calc" data-calc="curb65"><h4>CURB-65</h4>' + c.items.map(function (it, i) {
        return '<label><input type="checkbox" id="curb-' + i + '"><b>' + it[0] + "</b><span>" + it[1] + "</span></label>";
      }).join("") + '<div class="out"><span class="sc">0</span><span class="res"></span></div><p class="vcap" style="margin:0">' + c.note + "</p></div>";
    },
    lifecycle: function () {
      var c = S.cycle;
      function node(n, cls) { return '<div class="cnode ' + (cls || "") + '"><span class="step">' + n[0] + "</span><b>" + n[1] + "</b>" + n[2] + "</div>"; }
      return '<p class="vtitle">' + c.title + '</p><div class="cycle" role="img" aria-label="' + c.aria + '">' +
        node(c.n1) + '<div class="carr">→</div>' + node(c.n2) +
        '<div class="carr">↑</div><div class="ccenter">' + c.host + '</div><div class="carr">↓</div>' +
        node(c.n4) + '<div class="carr">←</div>' + node(c.n3, "blood") + "</div>";
    },
    ranges: function (v) {
      var max = v.max; function x(d) { return (d / max * 100).toFixed(2) + "%"; }
      return title(v) + '<div class="incub ranges">' + v.rows.map(function (r) {
        var w = Math.max(r.to - r.from, max / 30);
        var val = r.txt || (r.note ? r.note + " " : "") + (r.from === r.to ? r.from : r.from + "–" + r.to) + (v.unit || S.dayUnit);
        return '<div class="irow"><b>' + r.label + ' <span class="val">' + val + '</span></b><div class="track"><span class="typ' + (r.tone === "warn" ? " w" : "") + '" style="left:' + x(Math.min(r.from, max - w)) + ";width:" + x(w) + '"></span></div></div>';
      }).join("") + '<div class="axis">' + v.ticks.map(function (d) { return d === max ? '<span class="end">' + d + '</span>' : '<span style="left:' + x(d) + '">' + d + '</span>'; }).join("") + "</div></div>" + cap(v);
    },
    bars: function (v) {
      var max = v.max || Math.max.apply(null, v.rows.map(function (r) { return r.v; }));
      return title(v) + '<div class="incub ranges bars">' + v.rows.map(function (r) {
        return '<div class="irow"><b>' + r.label + '</b><div class="track"><span class="typ' + (r.tone === "warn" ? " w" : "") + '" style="left:0;width:' + (r.v / max * 100).toFixed(1) + '%"></span><span class="bv">' + (r.t || r.v + (v.unit || "")) + "</span></div></div>";
      }).join("") + "</div>" + cap(v);
    },
    pkpd: function () {
      var P = S.pkpd;
      var W = 360, H = 200, x0 = 34, y0 = 170, xs = 300, ys = 140, pts = [], mic = 0.32, cross = [];
      function c(t) { return 1.55 * (Math.exp(-0.45 * t) - Math.exp(-3 * t)); }
      var prev = null;
      for (var i = 0; i <= 120; i++) { var t = i / 120 * 8, v = c(t); pts.push([x0 + t / 8 * xs, y0 - v * ys]); if (prev !== null && (prev - mic) * (v - mic) < 0) cross.push(x0 + t / 8 * xs); prev = v; }
      var peak = pts.reduce(function (a, b) { return b[1] < a[1] ? b : a; });
      var line = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
      var my = y0 - mic * ys;
      return '<p class="vtitle">' + P.title + '</p><div class="pkpd"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + P.aria + '">' +
        '<path d="' + line + " L" + (x0 + xs) + " " + y0 + " L" + x0 + " " + y0 + ' Z" class="auc"/>' +
        '<path d="' + line + '" class="curve"/>' +
        '<line x1="' + x0 + '" y1="' + my + '" x2="' + (x0 + xs) + '" y2="' + my + '" class="mic"/>' +
        '<text x="' + (x0 + xs) + '" y="' + (my - 6) + '" text-anchor="end" class="lbl warnt">MIC</text>' +
        '<line x1="' + cross[0] + '" y1="' + (y0 + 8) + '" x2="' + cross[1] + '" y2="' + (y0 + 8) + '" class="tmic"/>' +
        '<line x1="' + cross[0] + '" y1="' + my + '" x2="' + cross[0] + '" y2="' + (y0 + 8) + '" class="guide"/><line x1="' + cross[1] + '" y1="' + my + '" x2="' + cross[1] + '" y2="' + (y0 + 8) + '" class="guide"/>' +
        '<text x="' + ((cross[0] + cross[1]) / 2) + '" y="' + (y0 + 24) + '" text-anchor="middle" class="lbl">T &gt; MIC</text>' +
        '<circle cx="' + peak[0] + '" cy="' + peak[1] + '" r="4" class="pk"/><text x="' + (peak[0] + 8) + '" y="' + (peak[1] + 4) + '" class="lbl">Cmax</text>' +
        '<text x="' + (x0 + 70) + '" y="' + (y0 - 30) + '" class="lbl soft">AUC</text>' +
        '<line x1="' + x0 + '" y1="10" x2="' + x0 + '" y2="' + y0 + '" class="ax"/><line x1="' + x0 + '" y1="' + y0 + '" x2="' + (x0 + xs) + '" y2="' + y0 + '" class="ax"/>' +
        '<text x="' + (x0 + xs) + '" y="' + (y0 + 24) + '" text-anchor="end" class="lbl soft">' + P.time + "</text>" +
        '<text x="12" y="' + (y0 / 2 + 10) + '" transform="rotate(-90 12 ' + (y0 / 2 + 10) + ')" text-anchor="middle" class="lbl soft">' + P.conc + "</text>" +
        '</svg></div><div class="compare">' +
        P.cols.map(function (c, k) { return '<div class="col' + (k === 0 ? " accent" : "") + '"><h4>' + c[0] + "</h4><ul><li>" + c[1] + "</li><li>" + c[2] + "</li></ul></div>"; }).join("") + "</div>";
    },
    incubation: function () {
      var I = S.incub, max = 42; function x(d) { return (d / max * 100).toFixed(2) + "%"; }
      return '<p class="vtitle">' + I.title + '</p><div class="incub">' +
        '<div class="irow"><b><i>P. falciparum</i></b><div class="track"><span class="rng" style="left:' + x(7) + ";width:" + x(23) + '"></span><span class="typ" style="left:' + x(12) + ";width:" + x(2) + '"></span></div></div>' +
        '<div class="irow"><b><i>P. vivax</i>, <i>P. ovale</i></b><div class="track"><span class="late" style="left:' + x(21) + ';right:0"></span></div></div>' +
        '<div class="axis">' + [0, 7, 14, 21, 28].map(function (d) { return '<span style="left:' + x(d) + '">' + d + "</span>"; }).join("") + '<span class="end">' + I.months + "</span></div>" +
        '<div class="ilegend"><span><i style="background:var(--accent)"></i>' + I.typical + '</span><span><i style="background:color-mix(in srgb,var(--accent) 35%,var(--bg))"></i>' + I.range + '</span><span><i style="background:repeating-linear-gradient(90deg,var(--warn) 0 6px,transparent 6px 10px)"></i>' + I.late + "</span></div>" +
        '<p class="vcap" style="margin:0">' + I.note + "</p></div>";
    }
  };
  function wireCalc(root) {
    root.querySelectorAll('[data-calc="curb65"]').forEach(function (c) {
      function upd() {
        var boxes = c.querySelectorAll("input"), n = 0; boxes.forEach(function (b) { if (b.checked) n++; });
        var onlyAge = n === 1 && boxes[4].checked;
        c.querySelector(".sc").textContent = n;
        c.querySelector(".res").innerHTML = n === 0 ? "<b>" + S.curb.r0 + "</b>" : n <= 2 ? "<b>" + S.curb.r12 + "</b>" + (onlyAge ? "<br>" + S.curb.age : "") : "<b>" + S.curb.r3 + "</b>";
      }
      c.addEventListener("change", upd); upd();
    });
  }

  /* ---------- practice questions (inline, per section) ---------- */
  function practiceBlock(qs) {
    return qs.map(function (q) {
      return '<div class="mcq" data-a="' + q.a + '"><div class="stem">' + q.stem + '</div><div class="opts">' + q.opts.map(function (o, i) {
        return '<button class="opt" data-i="' + i + '"><span class="L">' + L[i] + "</span><span>" + o + "</span></button>";
      }).join("") + "</div></div>";
    }).join("");
  }
  function wirePractice(root) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest(".mcq .opt"); if (!b || b.disabled) return;
      var m = b.closest(".mcq"), a = +m.dataset.a, i = +b.dataset.i;
      m.querySelectorAll(".opt").forEach(function (o, k) { o.disabled = true; if (k === a) o.classList.add("right"); });
      if (i !== a) b.classList.add("wrong");
    });
  }

  /* ---------- views ---------- */
  function setNav(which) {
    document.querySelectorAll("[data-nav]").forEach(function (a) { if (a.dataset.nav === which) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  }

  function renderHome() {
    setNav("home"); navSlot.innerHTML = "";
    var hist = sget("localStorage", S.keyHistory, []);
    view.innerHTML = "";
    view.appendChild(h(
      '<section class="intro"><h1>' + S.course + "</h1>" +
      '<p class="meta" style="margin:0">' + fmt(S.homeMeta, { c: CH.length, q: QB.length }) + "</p>" +
      '<div class="actions"><a class="btn" href="#quiz">' + S.examSim + "</a>" +
      (hist.length ? '<span class="history">' + S.recent + " " + hist.slice(-5).reverse().map(function (r) { return "<b>" + esc(r.grade) + "</b>"; }).join(" · ") + "</span>" : "") +
      "</div></section>" +
      '<div class="h-row"><h2>' + S.chapters + "</h2></div>" +
      '<ul class="chlist">' + CH.map(function (c) {
        return '<li><a href="#ch-' + c.num + '"><span class="chnum">' + c.num + '</span><span class="t">' + c.title + "</span></a></li>";
      }).join("") + "</ul>"
    ));
  }

  var pendingScroll = null, spy = null;
  function renderChapter(n) {
    setNav("home");
    var meta = chByNum[n];
    if (!meta) { location.hash = "home"; return; }
    view.innerHTML = '<p class="loading">' + S.loading + "</p>"; navSlot.innerHTML = "";
    loadChapter(n).then(function (d) {
      var rev = REV[n];
      var secs = d.sections;
      navSlot.innerHTML = '<nav class="secnav" aria-label="' + S.sections + '"><div class="wrap">' +
        (d.keyPoints ? '<button data-go="kp">' + S.keyPoints + "</button>" : "") +
        secs.map(function (s) { return '<button data-go="s-' + s.id + '">' + strip(s.title) + "</button>"; }).join("") +
        (d.redFlags ? '<button data-go="rf">' + S.redFlagsShort + "</button>" : "") +
        (d.open.length ? '<button data-go="oq">' + S.openQ + "</button>" : "") + "</div></nav>";
      var html = '<header class="chhead"><span class="meta">' + S.chapter + " " + n + "</span><h1>" + d.title + "</h1></header>";
      html += '<div class="stack">';
      if (d.keyPoints) html += '<section class="keypts sec" id="kp"><h2>' + S.keyPoints + "</h2>" + d.keyPoints + "</section>";
      if (d.intro && !rev) html += '<div class="prose">' + d.intro + "</div>";
      secs.forEach(function (s) {
        var r = rev && rev.sections[s.id];
        var full = s.html + s.subs.map(function (u) { return '<h3><span class="muted">' + u.id + "</span> " + u.title + "</h3>" + u.html; }).join("");
        var qs = QB.filter(function (q) { return q.ch === n && sectionMatches(q.sec, s.id); });
        html += '<section class="sec" id="s-' + s.id + '"><div class="sechead"><h2>' + (/^\d+$/.test(s.id) ? '<span class="secno">' + s.id + "</span>" : "") + s.title + "</h2></div>";
        if (r) {
          html += '<ul class="summary">' + r.summary.map(function (b) { return "<li>" + b + "</li>"; }).join("") + "</ul>";
          (r.visuals || []).forEach(function (v) { html += "<div>" + (VIS[v.type] ? VIS[v.type](v) : "") + "</div>"; });
          html += "<div>";
          html += '<details class="more"><summary>' + S.fullText + '</summary><div class="inner prose">' + full + "</div></details>";
        } else {
          html += '<div class="prose">' + full + "</div><div>";
        }
        if (qs.length) html += '<details class="more"><summary>' + fmt(S.practice, { n: qs.length }) + '</summary><div class="inner">' + practiceBlock(qs) + "</div></details>";
        html += "</div></section>";
      });
      if (d.redFlags) html += '<section class="flags sec" id="rf"><h2>' + S.redFlags + "</h2>" + d.redFlags + "</section>";
      if (d.open.length) html += '<section class="oq sec" id="oq"><h2>' + S.openQ + '</h2><ol class="openq">' + d.open.map(function (o) { return "<li>" + o + "</li>"; }).join("") + "</ol></section>";
      if (d.refs) html += '<details class="more"><summary>' + S.refs + '</summary><div class="inner prose refs">' + d.refs + "</div></details>";
      html += "</div>";
      view.innerHTML = html;
      wireCalc(view); wirePractice(view);
      navSlot.querySelectorAll("[data-go]").forEach(function (b) {
        b.addEventListener("click", function () { var t = document.getElementById(b.dataset.go); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); });
      });
      // highlight current section tab
      if (spy) spy.disconnect();
      if ("IntersectionObserver" in window) {
        spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            navSlot.querySelectorAll("[data-go]").forEach(function (b) {
              var on = b.dataset.go === en.target.id, was = b.classList.contains("active");
              b.classList.toggle("active", on);
              // Scroll only the tab row sideways. scrollIntoView would also move the page
              // and, on iPhone, stops the user's swipe and jumps back.
              if (on && !was && b.parentNode) {
                var row = b.parentNode;
                row.scrollLeft = Math.max(0, b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2);
              }
            });
          });
        }, { rootMargin: "-130px 0px -65% 0px" });
        view.querySelectorAll(".sec").forEach(function (s) { spy.observe(s); });
      }
      if (pendingScroll) { var t = document.getElementById("s-" + pendingScroll.split(".")[0]); pendingScroll = null; if (t) setTimeout(function () { t.scrollIntoView({ block: "start" }); }, 30); }
      else SC.scrollTo(0, 0);
    }).catch(function (e) { view.innerHTML = '<p class="loading">' + esc(e.message) + "</p>"; });
  }

  /* ---------- quiz ---------- */
  var quiz = sget("sessionStorage", S.keyQuiz, null);
  function saveQuiz() { sset("sessionStorage", S.keyQuiz, quiz); }
  function newQuiz() {
    quiz = { ids: shuffle(QB).slice(0, QUIZ_SIZE).map(function (q) { return q.id; }), ans: {}, cur: 0, done: false, started: Date.now() };
    saveQuiz();
  }
  var qById = {}; QB.forEach(function (q) { qById[q.id] = q; });

  function renderQuiz() {
    setNav("quiz"); navSlot.innerHTML = "";
    if (!quiz || !quiz.ids.every(function (id) { return qById[id]; })) quiz = null;
    if (!quiz) {
      view.innerHTML = "";
      view.appendChild(h('<section class="intro"><h1>' + S.examSim + "</h1>" +
        '<p class="meta" style="margin:0">' + fmt(S.quizIntro, { n: QUIZ_SIZE, q: QB.length, p: PASS }) + "</p>" +
        '<div class="tbl" style="max-width:420px"><table><thead><tr><th>' + S.thCorrect + "</th><th>" + S.thGrade + '</th></tr></thead><tbody><tr><th scope="row">31/31</th><td>30 e lode</td></tr><tr><th scope="row">18–30</th><td>' + S.sameNumber + '</td></tr><tr><th scope="row">0–17</th><td>' + S.insufficient + "</td></tr></tbody></table></div>" +
        '<div class="actions"><button class="btn" id="go">' + S.start + "</button></div></section>"));
      document.getElementById("go").onclick = function () { newQuiz(); renderQuiz(); };
      return;
    }
    if (quiz.done) { location.hash = "results"; return; }
    var q = qById[quiz.ids[quiz.cur]], answered = Object.keys(quiz.ans).length, chosen = quiz.ans[q.id];
    view.innerHTML = "";
    view.appendChild(h('<div class="quiztop"><div class="qmeta"><span><b>' + (quiz.cur + 1) + " / " + QUIZ_SIZE + '</b> <span class="meta">· ' + fmt(S.answered, { n: answered }) + "</span></span>" +
      '<button class="btn ghost sm" id="finish">' + S.submit + "</button></div>" +
      '<div class="prog"><i style="width:' + (answered / QUIZ_SIZE * 100) + '%"></i></div></div>' +
      '<div id="confirm-slot"></div>' +
      '<div class="qbody"><div class="stem">' + q.stem + '</div><div class="opts" role="radiogroup">' + q.opts.map(function (o, i) {
        return '<button class="opt' + (chosen === i ? " sel" : "") + '" role="radio" aria-checked="' + (chosen === i) + '" data-i="' + i + '"><span class="L">' + L[i] + "</span><span>" + o + "</span></button>";
      }).join("") + '</div><div class="qnav"><button class="btn ghost" id="prev"' + (quiz.cur === 0 ? " disabled" : "") + ">" + S.prev + "</button>" +
      '<button class="btn" id="next"' + (quiz.cur === QUIZ_SIZE - 1 ? " disabled" : "") + ">" + S.next + "</button></div></div>" +
      '<div class="dots" aria-label="' + S.jump + '">' + quiz.ids.map(function (id, i) { return '<button class="' + (quiz.ans[id] !== undefined ? "done " : "") + (i === quiz.cur ? "cur" : "") + '" data-j="' + i + '">' + (i + 1) + "</button>"; }).join("") + "</div>"));
    view.querySelectorAll(".opts .opt").forEach(function (b) {
      b.onclick = function () { quiz.ans[q.id] = +b.dataset.i; saveQuiz(); renderQuiz(); };
    });
    var go = function (i) { quiz.cur = i; saveQuiz(); renderQuiz(); SC.scrollTo(0, 0); };
    var p = document.getElementById("prev"); if (p) p.onclick = function () { go(quiz.cur - 1); };
    var nx = document.getElementById("next"); if (nx) nx.onclick = function () { go(quiz.cur + 1); };
    view.querySelectorAll("[data-j]").forEach(function (b) { b.onclick = function () { go(+b.dataset.j); }; });
    function finish() {
      var missing = QUIZ_SIZE - Object.keys(quiz.ans).length;
      if (missing > 0) {
        var slot = document.getElementById("confirm-slot");
        slot.innerHTML = '<div class="confirm"><span>' + fmt(missing === 1 ? S.missing1 : S.missingN, { n: missing }) + '</span><span class="acts"><button class="btn ghost sm" id="keep">' + S.keepGoing + '</button><button class="btn sm" id="sure">' + S.submit + "</button></span></div>";
        document.getElementById("keep").onclick = function () { slot.innerHTML = ""; };
        document.getElementById("sure").onclick = submit;
        slot.scrollIntoView({ block: "center" });
      } else submit();
    }
    function submit() {
      quiz.done = true; quiz.finished = Date.now();
      var correct = quiz.ids.filter(function (id) { return quiz.ans[id] === qById[id].a; }).length;
      var hist = sget("localStorage", S.keyHistory, []); hist.push({ t: quiz.finished, correct: correct, grade: gradeOf(correct).label }); sset("localStorage", S.keyHistory, hist.slice(-20));
      saveQuiz(); location.hash = "results";
    }
    document.getElementById("finish").onclick = finish;
  }

  var resFilter = "wrong";
  function renderResults() {
    setNav("quiz"); navSlot.innerHTML = "";
    if (!quiz || !quiz.done) { location.hash = "quiz"; return; }
    var items = quiz.ids.map(function (id) { var q = qById[id]; return { q: q, a: quiz.ans[id], ok: quiz.ans[id] === q.a }; });
    var correct = items.filter(function (i) { return i.ok; }).length, g = gradeOf(correct);
    var mins = Math.max(1, Math.round((quiz.finished - quiz.started) / 60000));
    var weak = {}; items.forEach(function (i) { if (!i.ok) weak[i.q.ch] = (weak[i.q.ch] || 0) + 1; });
    var weakList = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a] || a - b; });
    var list = items.filter(function (i) { return resFilter === "all" || !i.ok; });
    view.innerHTML = "";
    var st = stickerOf(correct);
    view.appendChild(h('<div class="stack"><div class="grade has-sticker ' + g.cls + '"><img class="sticker" src="' + st.src + '" alt="' + st.alt + '" width="340" height="320"><div class="gtext"><div class="g">' + g.label + "</div>" +
      '<p>' + fmt(S.score, { c: correct, n: QUIZ_SIZE, m: mins }) + (g.note ? " · " + g.note : "") + "</p>" +
      '<div class="actions" style="margin-top:16px"><button class="btn" id="again">' + S.newQuiz + "</button></div></div></div>" +
      (weakList.length ? '<div><h2 style="font-size:20px;margin-bottom:8px">' + S.toRevise + '</h2><ul class="weak">' + weakList.map(function (c) { return '<li><a href="#ch-' + c + '">' + c + " · " + chByNum[c].title + "<span>" + weak[c] + "</span></a></li>"; }).join("") + "</ul></div>" : "") +
      '<div><div class="h-row" style="margin:0 0 16px"><h2 style="font-size:20px">' + S.review + '</h2><div class="tabs"><button data-f="wrong" class="' + (resFilter === "wrong" ? "active" : "") + '">' + fmt(S.fWrong, { n: QUIZ_SIZE - correct }) + '</button><button data-f="all" class="' + (resFilter === "all" ? "active" : "") + '">' + fmt(S.fAll, { n: QUIZ_SIZE }) + "</button></div></div>" +
      '<div class="revlist">' + (list.length ? list.map(function (it) {
        var q = it.q, c = chByNum[q.ch];
        return '<article class="rev ' + (it.ok ? "" : "ko") + '"><div class="stem">' + q.stem + '</div><div class="opts">' + q.opts.map(function (o, i) {
          var cls = i === q.a ? "right" : (i === it.a ? "wrong" : "");
          return '<button class="opt ' + cls + '" disabled><span class="L">' + L[i] + "</span><span>" + o + (i === it.a && !it.ok ? ' <span class="muted">' + S.yours + "</span>" : "") + "</span></button>";
        }).join("") + "</div>" + (it.a === undefined ? '<p class="muted" style="margin:0">' + S.notAnswered + "</p>" : "") +
          '<div class="src">' + q.ch + " · " + c.title + " · " + q.sec.map(secLabel).join(", ") +
          ' <a href="#ch-' + q.ch + '" data-sec="' + q.sec[0] + '">' + S.openInCh + "</a></div>" +
          '<details class="more" data-why="' + q.ch + "|" + esc(q.sec[0]) + '"><summary>' + S.why + '</summary><div class="inner"><div class="why prose">' + S.loading + "</div></div></details></article>";
      }).join("") : '<p class="muted">' + S.noWrong + "</p>") + "</div></div></div>"));
    document.getElementById("again").onclick = function () { newQuiz(); location.hash = "quiz"; };
    view.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { resFilter = b.dataset.f; renderResults(); }; });
    view.querySelectorAll("[data-sec]").forEach(function (a) { a.addEventListener("click", function () { pendingScroll = a.dataset.sec; }); });
    view.querySelectorAll("[data-why]").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (!d.open || d.dataset.ld) return; d.dataset.ld = 1;
        var p = d.dataset.why.split("|"), box = d.querySelector(".why");
        loadChapter(+p[0]).then(function (data) { box.innerHTML = sectionHtml(data, p[1]) || S.secNotFound; wireCalc(box); })
          .catch(function () { box.textContent = S.loadFail; });
      });
    });
    SC.scrollTo(0, 0);
  }

  /* ---------- router ---------- */
  function route() {
    var r = (location.hash || "").replace(/^#/, "");
    var m = /^ch-(\d+)$/.exec(r);
    if (m) renderChapter(+m[1]);
    else if (r === "quiz") renderQuiz();
    else if (r === "results") renderResults();
    else renderHome();
    if (!m) SC.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
