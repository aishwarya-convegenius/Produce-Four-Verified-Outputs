// Registered now (before saa-kit.js loads) so this page's own gate message runs before the
// kit's shared Next lock; the check itself is set up on DOMContentLoaded below.
document.addEventListener('click', function (e) { if (window.__mc2Gate) { window.__mc2Gate(e); } }, true);

// Produce Four Verified Outputs: 11 slides. The learner picks an arena, plans four different
// outputs, makes them, fills a 4-part verification record for each (source, comparison,
// correction, decision, plus a sum done by hand), reflects and downloads the evidence.
// Nothing is saved or sent anywhere.
document.addEventListener('DOMContentLoaded', function () {
  var COUNT = 4;
  var TYPES = {
    'Work or trade': [
      ['Job card draft', 'Job, steps in order, tools and parts, safety line, sign-off'],
      ['Estimate structure', 'Item, quantity, rate, line total, grand total'],
      ['Materials list', 'Item, size, quantity, unit'],
      ['Safety brief layout', 'Hazard, control, who is responsible, stop rule'],
      ['Handover note', 'Done, not done, risks, next step'],
      ['Inspection checklist', 'Check point, pass or fail, remark']
    ],
    'Study': [
      ['Syllabus notes', 'Syllabus topic, key points, one example'],
      ['Question set', 'Question, marks, answer key'],
      ['Revision plan', 'Day, topic, hours'],
      ['Project structure', 'Title, sections, word limits, dates'],
      ['Glossary list', 'Term, plain meaning, source page'],
      ['Study timetable', 'Date, subject, time slot']
    ],
    'Life admin': [
      ['Application checklist', 'Step, paper needed, last date'],
      ['Scheme information summary', 'What it is, who may apply, how to apply, source and date'],
      ['Schedule of dates', 'Task, start date, last date'],
      ['Budget', 'Item, amount, month total'],
      ['Document list', 'Document, copies, where kept'],
      ['Reminder message draft', 'Purpose, date, one request']
    ]
  };
  var SOURCES = {
    'Work or trade': ['The approved manual', 'The specification', 'The rate list', 'The supervisor instruction', 'Another named source'],
    'Study': ['The current syllabus', 'The teacher instruction', 'A named textbook', 'Another named source'],
    'Life admin': ['The current official portal', 'The official notification', 'My own bills and records', 'Another named source']
  };
  var AI_HELP = ['A first draft', 'The structure only', 'The wording only', 'I did not use AI'];
  var DECISIONS = ['Fit for use', 'Fit after my changes', 'Not fit for use'];
  var FLAG_MSG = 'Remove the private detail first. Use general words, with no names or numbers.';

  function blankOut() { return { type: '', format: '', source: '', purpose: '' }; }
  function blankMake() { return { made: '', ai: '', nums: '' }; }
  function blankVer() { return { src: '', cmp: '', sum: '', summatch: '', corr: '', corrText: '', dec: '', decWhy: '' }; }
  function many(f) { var a = []; for (var i = 0; i < COUNT; i++) { a.push(f()); } return a; }

  var state = {
    arena: '', outs: many(blankOut), make: many(blankMake), ver: many(blankVer),
    planCur: 0, makeCur: 0, verCur: 0, best: -1, downloaded: false
  };

  function $(id) { return document.getElementById(id); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function words(s) { return (s || '').split(/\s+/).filter(function (w) { return /\w/.test(w); }).length; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function looksPrivate(s) {
    return /\d[\d\s-]{5,}\d/.test(s || '') || /@/.test(s || '') || /password|passcode|\botp\b|aadhaar|aadhar|account number|\bpan card\b/i.test(s || '');
  }
  function today() { try { return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return new Date().toDateString(); } }
  function pressed(group, attr, v) {
    $$('[data-' + attr + ']', group).forEach(function (b) {
      var on = b.getAttribute('data-' + attr) === v;
      b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function pill(attr, value, label, cur) {
    return '<button type="button" class="mc2-pill' + (cur === value ? ' selected' : '') + '" data-' + attr + '="' + esc(value) + '" aria-pressed="' + (cur === value) + '">' + esc(label) + '</button>';
  }
  function opts(list, cur, ph) {
    return '<option value="">' + ph + '</option>' + list.map(function (o) { return '<option' + (cur === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
  }
  function formatHint(type) {
    var l = TYPES[state.arena] || [];
    for (var i = 0; i < l.length; i++) { if (l[i][0] === type) { return l[i][1]; } }
    return '';
  }
  function label(i) { return state.outs[i].type || ('Output ' + (i + 1)); }

  // ---------- slide deck ----------
  var pages = $$('.page');
  var backBtn = $('deck-back'), nextBtn = $('deck-next'), restartBtn = $('deck-restart');
  var dotsWrap = $('deck-dots'), count = $('deck-count');
  var total = pages.length, current = 0;
  pages.forEach(function () { var d = document.createElement('span'); d.className = 'progress-dot'; dotsWrap.appendChild(d); });
  var dots = dotsWrap.querySelectorAll('.progress-dot');

  function showPage(i) {
    current = Math.max(0, Math.min(total - 1, i));
    pages.forEach(function (p, n) { p.hidden = n !== current; p.classList.toggle('active', n === current); });
    dots.forEach(function (d, n) { d.classList.toggle('done', n < current); d.classList.toggle('active', n === current); });
    count.textContent = (current + 1) + ' / ' + total;
    backBtn.classList.toggle('is-hidden', current === 0);
    backBtn.disabled = current === 0;
    var last = current === total - 1;
    nextBtn.hidden = last; restartBtn.hidden = !last;
    onShow(current);
    refreshGates();
  }
  backBtn.addEventListener('click', function () { showPage(current - 1); });
  nextBtn.addEventListener('click', function () { showPage(current + 1); });
  restartBtn.addEventListener('click', function () { window.__mc2Leaving = true; location.reload(); });

  function onShow(i) {
    if (i === 5) { renderPlan(); }
    if (i === 6) { renderMake(); }
    if (i === 7) { renderVerify(); }
    if (i === 8) { renderBest(); }
    if (i === 9) { renderEvidence(); }
    if (i === 10) { $('mc2-done-arena').textContent = state.arena || '-'; }
  }

  // ---------- slide 6: plan four outputs ----------
  var planBox = $('mc2-plan');
  function dupTypes() {
    var seen = {}, dup = false;
    state.outs.forEach(function (o) { if (o.type) { if (seen[o.type]) { dup = true; } seen[o.type] = 1; } });
    return dup;
  }
  function outPlanOk(o) {
    return !!o.type && words(o.format) >= 3 && !!o.source && words(o.purpose) >= 3 && ![o.format, o.purpose].some(looksPrivate);
  }
  function planDone() { return state.outs.filter(outPlanOk).length; }
  function planOk() { return !!state.arena && planDone() === COUNT && !dupTypes(); }
  function planChips() {
    return state.outs.map(function (o, i) {
      var d = outPlanOk(o);
      return '<button type="button" class="mc2-chip' + (d ? ' done' : '') + (i === state.planCur ? ' cur' : '') + '" data-chip="' + i + '" aria-label="Output ' + (i + 1) + (d ? ', done' : ', not done') + '">' + (i + 1) + (d ? '<span aria-hidden="true"> ✓</span>' : '') + '</button>';
    }).join('');
  }
  function renderPlan() {
    if (!state.arena) {
      planBox.innerHTML = '<p class="mc2-none">Tap an arena first.</p>';
      $('mc2-plan-status').textContent = '';
      return;
    }
    var o = state.outs[state.planCur], types = TYPES[state.arena].map(function (t) { return t[0]; });
    var hint = formatHint(o.type);
    var isDup = !!o.type && state.outs.some(function (x, i) { return i !== state.planCur && x.type === o.type; });
    planBox.innerHTML =
      '<div class="mc2-chips" id="mc2-plan-chips" role="group" aria-label="Outputs">' + planChips() + '</div>' +
      '<div class="mc2-task-card">' +
        '<p class="mc2-tn">Output ' + (state.planCur + 1) + ' of ' + COUNT + '</p>' +
        '<label class="mc2-gl" for="pl-type">Type of output</label>' +
        '<select id="pl-type" data-pf="type">' + opts(types, o.type, 'Choose one') + '</select>' +
        (isDup ? '<p class="mc2-warn saa-k-why mc2-dup" aria-live="polite">You already picked this type. Choose a different one.</p>' : '') +
        '<label class="mc2-gl" for="pl-format">Format I will follow</label>' +
        (hint ? '<p class="mc2-hint"><b>Common format:</b> ' + esc(hint) + '</p><button type="button" class="mc2-link" data-usefmt="1">Use this format</button>' : '') +
        '<input type="text" id="pl-format" class="mc2-t" data-pf="format" maxlength="140" value="' + esc(o.format) + '" placeholder="Name the parts it will have">' +
        '<label class="mc2-gl" for="pl-source">Source I will check it against</label>' +
        '<select id="pl-source" data-pf="source">' + opts(SOURCES[state.arena], o.source, 'Choose one') + '</select>' +
        '<label class="mc2-gl" for="pl-purpose">What is it for?</label>' +
        '<input type="text" id="pl-purpose" class="mc2-t" data-pf="purpose" maxlength="140" value="' + esc(o.purpose) + '" placeholder="Example: for a made-up repair job">' +
        '<div class="mc2-nav"><button type="button" class="saa-btn-secondary" data-step="-1"' + (state.planCur === 0 ? ' disabled' : '') + '>Previous output</button>' +
        '<button type="button" class="saa-btn-secondary" data-step="1"' + (state.planCur === COUNT - 1 ? ' disabled' : '') + '>Next output</button></div>' +
      '</div>';
    updatePlanStatus();
    $$('.mc2-t', planBox).forEach(updateFlags);
  }
  function updatePlanStatus() {
    var c = $('mc2-plan-chips'); if (c) { c.innerHTML = planChips(); }
    $('mc2-plan-status').textContent = planDone() + ' of ' + COUNT + ' outputs done';
  }
  $('mc2-arena-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-arena]'); if (!b) { return; }
    var a = b.getAttribute('data-arena');
    if (a !== state.arena) {
      if (state.arena) { state.outs = many(blankOut); state.make = many(blankMake); state.ver = many(blankVer); state.best = -1; state.planCur = 0; state.makeCur = 0; state.verCur = 0; }
      state.arena = a;
    }
    pressed($('mc2-arena-seg'), 'arena', state.arena); renderPlan(); refreshGates();
  });
  planBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) { return; }
    if (b.hasAttribute('data-chip')) { state.planCur = +b.getAttribute('data-chip'); renderPlan(); return; }
    if (b.hasAttribute('data-step')) { state.planCur = Math.max(0, Math.min(COUNT - 1, state.planCur + (+b.getAttribute('data-step')))); renderPlan(); return; }
    if (b.hasAttribute('data-usefmt')) { var o = state.outs[state.planCur]; o.format = formatHint(o.type); renderPlan(); refreshGates(); return; }
  });
  planBox.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-pf');
    if (f && e.target.tagName !== 'SELECT') { state.outs[state.planCur][f] = e.target.value; updatePlanStatus(); }
  });
  planBox.addEventListener('change', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-pf');
    if (!f || e.target.tagName !== 'SELECT') { return; }
    state.outs[state.planCur][f] = e.target.value;
    if (f === 'type') { renderPlan(); var s = $('pl-type'); if (s) { s.focus(); } } else { updatePlanStatus(); }
    refreshGates();
  });

  // ---------- slide 7: make the outputs ----------
  var makeBox = $('mc2-make');
  function makeOk(i) { var m = state.make[i]; return words(m.made) >= 3 && !!m.ai && !!m.nums && !looksPrivate(m.made); }
  function makeDone() { var n = 0; for (var i = 0; i < COUNT; i++) { if (makeOk(i)) { n++; } } return n; }
  function anyNums() { return state.make.some(function (m) { return m.nums === 'Yes'; }); }
  function makeChips() {
    return state.outs.map(function (o, i) {
      var d = makeOk(i);
      return '<button type="button" class="mc2-chip' + (d ? ' done' : '') + (i === state.makeCur ? ' cur' : '') + '" data-chip="' + i + '" aria-label="Output ' + (i + 1) + (d ? ', done' : ', not done') + '">' + (i + 1) + (d ? '<span aria-hidden="true"> ✓</span>' : '') + '</button>';
    }).join('');
  }
  function renderMake() {
    if (planDone() < COUNT) { makeBox.innerHTML = '<p class="mc2-none">Finish your plan first.</p>'; return; }
    var o = state.outs[state.makeCur], m = state.make[state.makeCur];
    makeBox.innerHTML =
      '<div class="mc2-chips" id="mc2-make-chips" role="group" aria-label="Outputs">' + makeChips() + '</div>' +
      '<div class="mc2-task-card">' +
        '<p class="mc2-tn">Output ' + (state.makeCur + 1) + ' of ' + COUNT + '</p>' +
        '<p class="mc2-tname">' + esc(o.type) + '</p>' +
        '<ul class="mc2-plan-sum"><li><b>Format</b> ' + esc(o.format) + '</li><li><b>Check against</b> ' + esc(o.source) + '</li></ul>' +
        '<label class="mc2-gl" for="mk-made">What I made</label>' +
        '<input type="text" id="mk-made" class="mc2-t" data-mf="made" maxlength="140" value="' + esc(m.made) + '" placeholder="Say what it is, in a few words">' +
        '<label class="mc2-gl" for="mk-ai">The AI helped with</label>' +
        '<select id="mk-ai" data-mf="ai">' + opts(AI_HELP, m.ai, 'Choose one') + '</select>' +
        '<span class="mc2-gl">Does it have numbers, dates or totals?</span>' +
        '<div class="mc2-seg" role="group" aria-label="Numbers, dates or totals">' + pill('nums', 'Yes', 'Yes', m.nums) + pill('nums', 'No', 'No', m.nums) + '</div>' +
        '<div class="mc2-nav"><button type="button" class="saa-btn-secondary" data-step="-1"' + (state.makeCur === 0 ? ' disabled' : '') + '>Previous output</button>' +
        '<button type="button" class="saa-btn-secondary" data-step="1"' + (state.makeCur === COUNT - 1 ? ' disabled' : '') + '>Next output</button></div>' +
      '</div>';
    updateMakeStatus();
    $$('.mc2-t', makeBox).forEach(updateFlags);
  }
  function updateMakeStatus() {
    var c = $('mc2-make-chips'); if (c) { c.innerHTML = makeChips(); }
    $('mc2-make-status').textContent = makeDone() + ' of ' + COUNT + ' outputs done';
  }
  makeBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) { return; }
    if (b.hasAttribute('data-chip')) { state.makeCur = +b.getAttribute('data-chip'); renderMake(); return; }
    if (b.hasAttribute('data-step')) { state.makeCur = Math.max(0, Math.min(COUNT - 1, state.makeCur + (+b.getAttribute('data-step')))); renderMake(); return; }
    if (b.hasAttribute('data-nums')) {
      state.make[state.makeCur].nums = b.getAttribute('data-nums');
      if (state.make[state.makeCur].nums === 'No') { var v = state.ver[state.makeCur]; v.sum = ''; v.summatch = ''; }
      renderMake(); refreshGates(); return;
    }
  });
  makeBox.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-mf');
    if (f && e.target.tagName !== 'SELECT') { state.make[state.makeCur][f] = e.target.value; updateMakeStatus(); }
  });
  makeBox.addEventListener('change', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-mf');
    if (f && e.target.tagName === 'SELECT') { state.make[state.makeCur][f] = e.target.value; updateMakeStatus(); refreshGates(); }
  });

  // ---------- slide 8: verify each output ----------
  var verBox = $('mc2-verify');
  function verOk(i) {
    var v = state.ver[i], hasNums = state.make[i].nums === 'Yes';
    if (words(v.src) < 3 || words(v.cmp) < 4 || !v.corr || words(v.corrText) < 4 || !v.dec || words(v.decWhy) < 3) { return false; }
    if (hasNums) {
      if (words(v.sum) < 3 || !v.summatch) { return false; }
      if (v.summatch === 'No' && v.corr !== 'fixed') { return false; }
    }
    return ![v.src, v.cmp, v.sum, v.corrText, v.decWhy].some(looksPrivate);
  }
  function verDone() { var n = 0; for (var i = 0; i < COUNT; i++) { if (verOk(i)) { n++; } } return n; }
  function verLocked(i) { for (var j = 0; j < i; j++) { if (!verOk(j)) { return true; } } return false; }
  function verChips() {
    return state.outs.map(function (o, i) {
      var d = verOk(i), l = verLocked(i);
      return '<button type="button" class="mc2-chip' + (d ? ' done' : '') + (i === state.verCur ? ' cur' : '') + (l ? ' lock' : '') + '" data-chip="' + i + '"' + (l ? ' aria-disabled="true"' : '') + ' aria-label="Output ' + (i + 1) + (d ? ', done' : l ? ', locked' : ', not done') + '">' + (i + 1) + (d ? '<span aria-hidden="true"> ✓</span>' : l ? '<span aria-hidden="true"> \u{1F512}</span>' : '') + '</button>';
    }).join('');
  }
  function renderVerify() {
    if (makeDone() < COUNT) { verBox.innerHTML = '<p class="mc2-none">Finish making your outputs first.</p>'; return; }
    if (state.verCur >= COUNT || verLocked(state.verCur)) { state.verCur = 0; }
    var i = state.verCur, o = state.outs[i], m = state.make[i], v = state.ver[i], hasNums = m.nums === 'Yes';
    var mismatch = hasNums && v.summatch === 'No' && v.corr !== 'fixed';
    verBox.innerHTML =
      '<div class="mc2-chips" id="mc2-verify-chips" role="group" aria-label="Outputs">' + verChips() + '</div>' +
      '<div class="mc2-task-card">' +
        '<p class="mc2-tn">Output ' + (i + 1) + ' of ' + COUNT + '</p>' +
        '<p class="mc2-tname">' + esc(o.type) + '</p>' +
        '<ul class="mc2-plan-sum"><li><b>I made</b> ' + esc(m.made) + '</li><li><b>Planned source</b> ' + esc(o.source) + '</li></ul>' +
        '<label class="mc2-gl" for="vr-src">1. Source: name exactly what I checked against</label>' +
        '<input type="text" id="vr-src" class="mc2-t" data-vf="src" maxlength="140" value="' + esc(v.src) + '" placeholder="Example: the made-up rate list, page 2">' +
        '<label class="mc2-gl" for="vr-cmp">2. Comparison: what did I compare?</label>' +
        '<input type="text" id="vr-cmp" class="mc2-t" data-vf="cmp" maxlength="160" value="' + esc(v.cmp) + '" placeholder="Example: each line price against the rate list">' +
        (hasNums ?
          '<label class="mc2-gl" for="vr-sum">My own sum, worked by hand (not by the AI)</label>' +
          '<input type="text" id="vr-sum" class="mc2-t" data-vf="sum" maxlength="140" value="' + esc(v.sum) + '" placeholder="Example: 4 x 2 = 8, plus 2 spare = 10">' +
          '<span class="mc2-gl">Did my sum match the output?</span>' +
          '<div class="mc2-seg" role="group" aria-label="Did my sum match the output?">' + pill('sm', 'Yes', 'It matched', v.summatch) + pill('sm', 'No', 'It did not match', v.summatch) + '</div>' : '') +
        '<span class="mc2-gl">3. Correction</span>' +
        '<div class="mc2-seg" role="group" aria-label="Correction">' + pill('corr', 'fixed', 'Found an error and fixed it', v.corr) + pill('corr', 'none', 'No error found', v.corr) + '</div>' +
        (v.corr ? '<label class="mc2-gl" for="vr-corr">' + (v.corr === 'fixed' ? 'What was wrong, and what is true?' : 'What did I confirm, and how?') + '</label>' +
          '<input type="text" id="vr-corr" class="mc2-t" data-vf="corrText" maxlength="160" value="' + esc(v.corrText) + '" placeholder="' + (v.corr === 'fixed' ? 'Example: the total was 12, but it is 10' : 'Example: every price matched the rate list') + '">' : '') +
        (mismatch ? '<p class="mc2-warn saa-k-why" aria-live="polite">Your sum did not match. So there is an error to fix. Choose: Found an error and fixed it.</p>' : '') +
        '<span class="mc2-gl">4. Decision</span>' +
        '<div class="mc2-seg" role="group" aria-label="Decision">' + DECISIONS.map(function (d) { return pill('dec', d, d, v.dec); }).join('') + '</div>' +
        '<label class="mc2-gl" for="vr-why">Why?</label>' +
        '<input type="text" id="vr-why" class="mc2-t" data-vf="decWhy" maxlength="160" value="' + esc(v.decWhy) + '" placeholder="Example: it is safe once the total is fixed">' +
        '<p class="mc2-warn saa-k-why" id="mc2-ver-hint" aria-live="polite"></p>' +
        '<div class="mc2-nav"><button type="button" class="saa-btn-secondary" data-step="-1"' + (i === 0 ? ' disabled' : '') + '>Previous output</button>' +
        '<button type="button" class="saa-btn-secondary" data-step="1"' + (i === COUNT - 1 || !verOk(i) ? ' disabled' : '') + '>Next output</button></div>' +
      '</div>';
    updateVerStatus();
    $$('.mc2-t', verBox).forEach(updateFlags);
  }
  function updateVerStatus() {
    var c = $('mc2-verify-chips'); if (c) { c.innerHTML = verChips(); }
    $('mc2-verify-status').textContent = verDone() + ' of ' + COUNT + ' records done';
    var n = verBox.querySelector('[data-step="1"]');
    if (n) { n.disabled = state.verCur === COUNT - 1 || !verOk(state.verCur); }
  }
  verBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) { return; }
    if (b.hasAttribute('data-chip')) {
      var i = +b.getAttribute('data-chip');
      if (verLocked(i)) { var h = $('mc2-ver-hint'); if (h) { h.textContent = 'Finish the earlier output first.'; } return; }
      state.verCur = i; renderVerify(); return;
    }
    if (b.hasAttribute('data-step')) { state.verCur = Math.max(0, Math.min(COUNT - 1, state.verCur + (+b.getAttribute('data-step')))); renderVerify(); return; }
    var v = state.ver[state.verCur];
    if (b.hasAttribute('data-sm')) { v.summatch = b.getAttribute('data-sm'); renderVerify(); refreshGates(); return; }
    if (b.hasAttribute('data-corr')) { v.corr = b.getAttribute('data-corr'); renderVerify(); refreshGates(); return; }
    if (b.hasAttribute('data-dec')) { v.dec = b.getAttribute('data-dec'); renderVerify(); refreshGates(); return; }
  });
  verBox.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-vf');
    if (f) { state.ver[state.verCur][f] = e.target.value; updateVerStatus(); }
  });

  // ---------- slide 9: reflection ----------
  function renderBest() {
    var seg = $('mc2-best-seg');
    seg.innerHTML = state.outs.map(function (o, i) {
      return '<button type="button" class="mc2-pill' + (state.best === i ? ' selected' : '') + '" data-best="' + i + '" aria-pressed="' + (state.best === i) + '">' + esc(label(i)) + '</button>';
    }).join('');
  }
  $('mc2-best-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-best]'); if (!b) { return; }
    state.best = +b.getAttribute('data-best'); renderBest(); refreshGates();
  });

  // ---------- slide 10: evidence ----------
  function numsOutputs() { var r = []; for (var i = 0; i < COUNT; i++) { if (state.make[i].nums === 'Yes') { r.push(i); } } return r; }
  function numsOk() { var n = numsOutputs(); return n.length > 0 && n.every(function (i) { return verOk(i); }); }
  function decisionCounts() {
    var c = { 'Fit for use': 0, 'Fit after my changes': 0, 'Not fit for use': 0 };
    state.ver.forEach(function (v) { if (c[v.dec] !== undefined) { c[v.dec]++; } });
    return c;
  }
  function renderEvidence() {
    var dc = decisionCounts();
    var rows = [
      ['Plan', COUNT + ' different output types planned, each with a format and a source', planOk()],
      ['Outputs', makeDone() + ' of ' + COUNT + ' outputs made', makeDone() === COUNT],
      ['Verification records', verDone() + ' of ' + COUNT + ' records have source, comparison, correction and decision', verDone() === COUNT],
      ['Sums by hand', numsOutputs().length + ' output(s) with numbers, each with my own sum', numsOk()],
      ['Decisions', dc['Fit for use'] + ' fit, ' + dc['Fit after my changes'] + ' fit after changes, ' + dc['Not fit for use'] + ' not fit', verDone() === COUNT]
    ];
    $('mc2-ev').innerHTML = rows.map(function (r) {
      return '<li class="' + (r[2] ? 'ok' : 'todo') + '"><span class="mc2-ev-s">' + (r[2] ? 'Done' : 'Not done') + '</span><span><b>' + r[0] + '</b><small>' + esc(r[1]) + '</small></span></li>';
    }).join('');
  }
  function fileText() {
    var L = ['PRODUCE FOUR VERIFIED OUTPUTS', 'AAI-E-MC2-S02-LAB01 | PC 3.1 to 3.5', 'Date: ' + today(), '', 'Arena: ' + (state.arena || '-'), ''];
    for (var i = 0; i < COUNT; i++) {
      var o = state.outs[i], m = state.make[i], v = state.ver[i];
      L.push('OUTPUT ' + (i + 1) + ': ' + (o.type || '-'),
        '  Format I followed: ' + (o.format || '-'),
        '  What it is for: ' + (o.purpose || '-'),
        '  What I made: ' + (m.made || '-'),
        '  The AI helped with: ' + (m.ai || '-'),
        '  Planned source type: ' + (o.source || '-'),
        '  VERIFICATION RECORD',
        '  1. Source checked: ' + (v.src || '-'),
        '  2. Comparison made: ' + (v.cmp || '-'));
      if (m.nums === 'Yes') { L.push('     My own sum, by hand: ' + (v.sum || '-'), '     Matched the output: ' + (v.summatch === 'Yes' ? 'Yes' : v.summatch === 'No' ? 'No' : '-')); }
      else { L.push('     Numbers, dates or totals: none'); }
      L.push('  3. Correction: ' + (v.corr === 'fixed' ? 'Found an error and fixed it' : v.corr === 'none' ? 'No error found' : '-') + ' | ' + (v.corrText || '-'),
        '  4. Decision: ' + (v.dec || '-') + ' | ' + (v.decWhy || '-'), '');
    }
    L.push('REFLECTION', 'Output that needed the most checking: ' + (state.best >= 0 ? label(state.best) : '-'), 'What I will check first on a new task: ' + (val('mc2-change') || '-'), '');
    L.push('EVIDENCE CHECK FOR THE FACILITATOR (mandatory gates)');
    L.push((planOk() ? '[x]' : '[ ]') + ' G1  Four different outputs in one arena, each with a named format');
    L.push((verDone() === COUNT ? '[x]' : '[ ]') + ' G2  Each output has a named source and a specific comparison');
    L.push((numsOk() ? '[x]' : '[ ]') + ' G3  Numbers, dates and totals worked by hand, apart from the AI');
    L.push((verDone() === COUNT ? '[x]' : '[ ]') + ' G4  A correction (or what was confirmed) and a decision recorded for each');
    L.push('[ ] G5  Facilitator: no private or confidential details were typed into an AI tool');
    return L.join('\r\n');
  }
  function download() {
    var blob = new Blob([fileText()], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'four-verified-outputs-evidence.txt';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    state.downloaded = true;
    var fb = $('mc2-ev-fb'); fb.className = 'mc2-fb saa-k-why ok'; fb.textContent = 'Your file is downloaded. Show it to your facilitator.';
  }
  function fallbackCopy(text) {
    var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.top = '0'; t.style.left = '0'; t.style.opacity = '0';
    document.body.appendChild(t); t.focus(); t.select();
    try { document.execCommand('copy'); } catch (e) { /* clipboard unavailable */ }
    document.body.removeChild(t);
  }
  function copyText(text, btn) {
    function ok() { var l = btn.querySelector('.cp-l'), old = l.textContent; btn.classList.add('copied'); l.textContent = 'Copied'; setTimeout(function () { btn.classList.remove('copied'); l.textContent = old; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); }); } else { fallbackCopy(text); ok(); }
  }
  $('mc2-download').addEventListener('click', download);
  $('mc2-download-2').addEventListener('click', download);
  $('mc2-copy').addEventListener('click', function () { copyText(fileText(), $('mc2-copy')); });
  window.__lab = { state: state, planOk: planOk, makeDone: makeDone, verDone: verDone, fileText: fileText, TYPES: TYPES, SOURCES: SOURCES };

  // ---------- private-detail check on every free-text field ----------
  function updateFlags(target) {
    if (!target || !target.classList || !target.classList.contains('mc2-t')) { return; }
    var bad = looksPrivate(target.value);
    target.classList.toggle('is-flag', bad);
    if (bad) { target.setAttribute('aria-invalid', 'true'); } else { target.removeAttribute('aria-invalid'); }
    var page = target.closest('.page'), line = page.querySelector('.mc2-flagline');
    var any = !!page.querySelector('.mc2-t.is-flag');
    if (any && !line) {
      line = document.createElement('p'); line.className = 'mc2-flagline saa-k-why bad'; line.setAttribute('aria-live', 'polite');
      line.textContent = FLAG_MSG; page.appendChild(line);
    } else if (!any && line) { line.parentNode.removeChild(line); }
  }
  document.addEventListener('input', function (e) { updateFlags(e.target); refreshGates(); });

  // ---------- gates ----------
  var gates = $$('.ga-gate');
  function noFlag(page) { return !page.querySelector('.mc2-t.is-flag'); }
  function gateOk(g) {
    var kind = g.getAttribute('data-gate'), page = g.closest('.page');
    if (kind === 'plan') { return planOk() && noFlag(page); }
    if (kind === 'make') { return makeDone() === COUNT && anyNums() && noFlag(page); }
    if (kind === 'verify') { return verDone() === COUNT && noFlag(page); }
    if (kind === 'reflect') { return state.best >= 0 && words(val('mc2-change')) >= 4 && noFlag(page); }
    return true;
  }
  function refreshGates() {
    gates.forEach(function (g) {
      var d = gateOk(g);
      if (d !== g.classList.contains('is-done')) {
        g.classList.toggle('is-done', d);
        if (d) { g.removeAttribute('data-saa-locked'); } else { g.setAttribute('data-saa-locked', ''); }
        if (d) { g.textContent = ''; try { g.dispatchEvent(new CustomEvent('saa:done', { bubbles: true })); } catch (e) {} }
      }
    });
  }
  document.addEventListener('click', function () { setTimeout(refreshGates, 0); });
  document.addEventListener('change', refreshGates);
  // runs before the kit's own Next lock (registered at the top of this file)
  window.__mc2Gate = function (e) {
    if (!(e.target.closest && e.target.closest('#deck-next'))) { return; }
    refreshGates();
    var g = gates.filter(function (x) { return !x.classList.contains('is-done') && x.offsetParent !== null; })[0];
    if (!g) { return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var page = g.closest('.page');
    g.textContent = page.querySelector('.mc2-t.is-flag') ? FLAG_MSG : g.getAttribute('data-msg');
    g.classList.remove('ga-shake'); void g.offsetWidth; g.classList.add('ga-shake');
    var f = page.querySelector('.mc2-t.is-flag') || $$('input.mc2-t, textarea.mc2-t', page).filter(function (x) { return !x.value.trim(); })[0];
    if (f) { try { f.focus(); } catch (x) {} }
  };

  // typed work is lost on a refresh: ask first
  window.addEventListener('beforeunload', function (e) {
    if (window.__mc2Leaving) { return; }
    var typed = state.outs.some(function (o) { return o.format || o.purpose || o.type; }) || state.make.some(function (m) { return m.made; }) || state.ver.some(function (v) { return v.src; });
    if (typed && !state.downloaded) { e.preventDefault(); e.returnValue = ''; }
  });

  showPage(0);
});

// start screen: the four-outputs picture above the title (the overlay is built by the layer)
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var mid = document.querySelector('#saa-start .saa-mid');
    if (!mid || mid.querySelector('.mc2-start-hero')) { return; }
    var img = document.createElement('img');
    img.className = 'ga5-start-hero mc2-start-hero';
    img.src = 'assets/hero-four-outputs.svg';
    img.alt = 'Four different outputs, each checked against a named source.';
    mid.insertBefore(img, mid.firstChild);
  }, 0);
});
