/* ============================================================
   WHO.DLE V1 - Career Shift game
   ============================================================

   Flow: start -> 2 quick questions -> 3 LinkedIn cases ->
   Job Bot summary + short questions.

   All tuning numbers are in CONFIG. Change them here.
   ============================================================ */

'use strict';

/* ------------------------------------------------------------
   TUNING - change these, not the code below.
   ------------------------------------------------------------ */
const CONFIG = {
    roundsPerShift: 3,          // cases in one level
    secondsPerCase: 20,         // time limit for each case
    startingLives: 3,           // wrong answers or timeouts allowed
    pointsPerCorrect: 100,      // base points for a correct match
    pointsPerSecondLeft: 5,     // time bonus per whole second left
    revealDelayMs: 1300,        // how long the answer stays on screen
    maxInterests: 2,            // interest chips a player can pick
    maxCuriousChars: 60,        // max characters in "what job are you curious about"
    maxQuestionChars: 280,      // max characters in a Job Bot question
    maxHistory: 6,              // recent chat messages sent back to the AI
    aiTimeoutMs: 28000          // give up waiting for Job Bot after this
};

/* ------------------------------------------------------------
   Small helpers
   ------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const SHAPES = ['shape-circle', 'shape-square', 'shape-triangle', 'shape-diamond'];

const TONE_KEYS = ['friendly', 'oldenglish', 'angelic', 'professional', 'kindoldwoman', 'drillsergeant'];
const TONE_LABELS = {
    friendly: 'Friendly',
    oldenglish: 'Old English',
    angelic: 'Angelic',
    professional: 'Professional',
    kindoldwoman: 'Kind Old Woman',
    drillsergeant: 'Drill Sergeant'
};
const BEEP_STYLES = {
    friendly: { type: 'square', base: 660, step: 40, volume: 0.025 },
    oldenglish: { type: 'triangle', base: 392, step: -30, volume: 0.04 },
    angelic: { type: 'sine', base: 784, step: 60, volume: 0.03 },
    professional: { type: 'square', base: 520, step: 20, volume: 0.022 },
    kindoldwoman: { type: 'triangle', base: 330, step: 15, volume: 0.04 },
    drillsergeant: { type: 'sawtooth', base: 196, step: -12, volume: 0.025 }
};

function normalizeTone(value) {
    return TONE_KEYS.includes(value) ? value : 'friendly';
}

function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function clampText(text, max) {
    return String(text || '').trim().slice(0, max);
}

/* Auto-hide emails and phone numbers before they are shown or sent.
   The server runs the same idea again. */
function redactPII(text) {
    return String(text || '')
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[hidden email]')
        .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[hidden number]')
        .replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g, '[hidden phone]')
        .replace(/\b(?:\d[ -]?){13,19}\b/g, '[hidden number]');
}

/* Crisis, abuse, and bullying disclosures stop the career topic. */
const CRISIS_PATTERNS = [
    /\b(kill|hurt|harm|cut)\s+(myself|me)\b/i,
    /\b(want|wanna|going|plan)\s+to\s+die\b/i,
    /\bbetter off (gone|dead)\b/i,
    /\bend (my life|it all)\b/i,
    /\bsuicid(e|al)\b/i,
    /\bself[-\s]?harm\b/i,
    /\bno (reason|point) (to|in) liv(e|ing)\b/i,
    /\bdon'?t want to (be here|live)\b/i,
    /\bthings are bad at home\b/i,
    /\b(hit|hits|hitting|hurt|hurts|beat|beats|abuse[sd]?|abusing)\s+(me|us)\b/i,
    /\b(bully|bullied|bullying)\b/i,
    /\b(afraid|scared) (to go|of going) home\b/i,
    /\b(domestic|child)\s+(violence|abuse)\b/i
];

function detectCrisis(text) {
    const value = String(text || '');
    return CRISIS_PATTERNS.some((pattern) => pattern.test(value));
}

function tone(frequency, duration, type, volume) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = tone.ctx || (tone.ctx = new AudioCtx());
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.value = frequency;
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(volume == null ? 0.08 : volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch { /* sound is optional */ }
}

function ensureAudio() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = tone.ctx || (tone.ctx = new AudioCtx());
        if (ctx.state === 'suspended') ctx.resume();
    } catch { /* sound is optional */ }
}

function speakBeep(index, toneKey, loud) {
    if (!state.soundOn || document.hidden) return;
    const style = BEEP_STYLES[normalizeTone(toneKey)] || BEEP_STYLES.friendly;
    const frequency = Math.max(110, style.base + (index % 5) * style.step);
    tone(frequency, loud ? 0.09 : 0.035, style.type, loud ? 0.05 : style.volume);
}

/* ------------------------------------------------------------
   State
   ------------------------------------------------------------ */
const state = {
    screen: 'screenStart',
    interests: [],
    curious: '',
    score: 0,
    lives: CONFIG.startingLives,
    caseIndex: 0,
    cases: [],
    current: null,
    results: [],
    history: [],
    tone: 'friendly',
    soundOn: true,
    typing: null,
    botExpanded: false,
    botHome: null,
    locked: false,
    paused: false,
    aiBusy: false,
    shiftEnded: false,
    outOfLives: false,
    summaryStarted: false,
    deadline: 0,
    remainingMs: CONFIG.secondsPerCase * 1000,
    timerId: null,
    revealTimer: null,
    crisisReturn: 'screenBrief'
};

/* ------------------------------------------------------------
   Voice and sound preferences
   ------------------------------------------------------------ */
function loadPreferences() {
    try {
        state.tone = normalizeTone(localStorage.getItem('whodle-tone'));
        state.soundOn = localStorage.getItem('whodle-sound') !== 'off';
    } catch {
        state.tone = 'friendly';
        state.soundOn = true;
    }
}

function updateSoundBtn() {
    const btn = $('soundBtn');
    if (!btn) return;
    btn.textContent = state.soundOn ? 'BEEP ON' : 'BEEP OFF';
    btn.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
}

function applyTone(toneKey, withBeep) {
    state.tone = normalizeTone(toneKey);
    try { localStorage.setItem('whodle-tone', state.tone); } catch { /* optional */ }

    document.querySelectorAll('.tone-btn').forEach((btn) => {
        const on = btn.dataset.tone === state.tone;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const select = $('toneSelect');
    if (select) select.value = state.tone;

    if (withBeep) {
        ensureAudio();
        for (let i = 0; i < 3; i++) {
            setTimeout(() => speakBeep(i, state.tone), i * 70);
        }
    }
}

function setupTonePicker() {
    document.querySelectorAll('.tone-btn').forEach((btn) => {
        btn.addEventListener('click', () => applyTone(btn.dataset.tone, true));
    });
    const select = $('toneSelect');
    if (select) select.addEventListener('change', () => applyTone(select.value, true));
    applyTone(state.tone, false);
}

function setupSound() {
    updateSoundBtn();
    const btn = $('soundBtn');
    if (btn) {
        btn.addEventListener('click', () => {
            state.soundOn = !state.soundOn;
            try { localStorage.setItem('whodle-sound', state.soundOn ? 'on' : 'off'); } catch { /* optional */ }
            updateSoundBtn();
            if (state.soundOn) {
                ensureAudio();
                speakBeep(0, state.tone, true);
            }
        });
    }
    document.addEventListener('pointerdown', ensureAudio, { once: true, passive: true });
    document.addEventListener('keydown', ensureAudio, { once: true });
}

/* ------------------------------------------------------------
   Full-screen Job Bot
   The bot card is moved to <body> while expanded so the office
   screen's CSS scale cannot shrink it, then put back on close.
   ------------------------------------------------------------ */
function setBotExpanded(on, restoreFocus) {
    const card = document.querySelector('.bot-card');
    const btn = $('expandBotBtn');
    if (!card || !btn || on === state.botExpanded) return;

    state.botExpanded = on;
    const shell = $('screenOverlay');
    if (on) {
        state.botHome = { parent: card.parentNode, next: card.nextSibling };
        document.body.appendChild(card);
        card.classList.add('is-expanded');
        document.body.classList.add('bot-expanded');
        if (shell) shell.inert = true;
        btn.textContent = 'CLOSE';
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', 'Close full-screen Job Bot');
    } else {
        if (shell) shell.inert = false;
        card.classList.remove('is-expanded');
        document.body.classList.remove('bot-expanded');
        if (state.botHome && state.botHome.parent) {
            state.botHome.parent.insertBefore(card, state.botHome.next);
        }
        state.botHome = null;
        btn.textContent = 'EXPAND';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Expand Job Bot');
    }

    if (restoreFocus !== false) {
        const target = on ? btn : (state.screen === 'screenSummary' ? btn : null);
        if (target) target.focus({ preventScroll: true });
    }
}

/* ------------------------------------------------------------
   Screens
   ------------------------------------------------------------ */
function showScreen(id) {
    if (state.botExpanded) setBotExpanded(false, false);
    document.querySelectorAll('.screen').forEach((screen) => {
        screen.classList.toggle('is-active', screen.id === id);
    });
    state.screen = id;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const wrap = $('screenWrap');
    if (wrap) wrap.scrollTop = 0;
}

function showStart() {
    clearTimers();
    cancelTyping();
    state.locked = true;
    state.paused = false;
    state.aiBusy = false;
    setThinking(false);
    showScreen('screenStart');
    const btn = $('startBtn');
    if (btn) btn.focus({ preventScroll: true });
}

function showBrief() {
    clearTimers();
    cancelTyping();
    state.locked = true;
    state.paused = false;
    state.aiBusy = false;
    setThinking(false);
    showScreen('screenBrief');
    $('curiousInput').value = state.curious || '';
    syncChips();
}

/* ------------------------------------------------------------
   Step 1 - questions about their job
   ------------------------------------------------------------ */
function setupChips() {
    const chips = $('interestChips');
    if (!chips) return;
    chips.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip');
        if (!chip) return;
        const value = chip.dataset.interest;
        const index = state.interests.indexOf(value);
        if (index >= 0) {
            state.interests.splice(index, 1);
        } else {
            if (state.interests.length >= CONFIG.maxInterests) state.interests.shift();
            state.interests.push(value);
        }
        syncChips();
        tone(720, 0.05, 'square');
    });
}

function syncChips() {
    document.querySelectorAll('#interestChips .chip').forEach((chip) => {
        const on = state.interests.includes(chip.dataset.interest);
        chip.classList.toggle('is-on', on);
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
}

function beginBrief() {
    const raw = clampText($('curiousInput').value, CONFIG.maxCuriousChars);
    const safe = redactPII(raw);
    if (detectCrisis(safe)) {
        state.crisisReturn = 'screenBrief';
        showCrisis();
        return;
    }
    state.curious = safe;
    startShift();
}

/* ------------------------------------------------------------
   Step 2 - the game
   ------------------------------------------------------------ */
function clearTimers() {
    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }
    if (state.revealTimer) {
        clearTimeout(state.revealTimer);
        state.revealTimer = null;
    }
}

function pickCases() {
    return shuffle(window.CAREER_CASES || []).slice(0, CONFIG.roundsPerShift);
}

function startShift() {
    clearTimers();
    cancelTyping();
    state.score = 0;
    state.lives = CONFIG.startingLives;
    state.caseIndex = 0;
    state.results = [];
    state.history = [];
    state.locked = false;
    state.paused = false;
    state.aiBusy = false;
    state.shiftEnded = false;
    state.outOfLives = false;
    state.summaryStarted = false;
    state.cases = pickCases();
    state.remainingMs = CONFIG.secondsPerCase * 1000;
    $('botMessages').innerHTML = '';
    $('sources').innerHTML = '';
    $('askInput').value = '';
    setThinking(false);
    updateHud();
    showScreen('screenGame');
    startCase();
}

function updateHud() {
    $('score').textContent = state.score;
    $('lives').textContent = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(Math.max(0, CONFIG.startingLives - state.lives));
    $('caseNum').textContent = Math.min(state.caseIndex + 1, CONFIG.roundsPerShift);
    $('caseTotal').textContent = CONFIG.roundsPerShift;
}

function startCase() {
    clearTimers();
    state.locked = false;
    state.paused = false;
    state.remainingMs = CONFIG.secondsPerCase * 1000;
    state.current = state.cases[state.caseIndex] || null;
    if (!state.current) {
        endShift(false);
        return;
    }
    renderCase();
    updateHud();
    $('feedback').textContent = '';
    $('feedback').classList.remove('bad');
    startTimer();
}

function renderCase() {
    const c = state.current;
    $('caseTag').textContent = 'CASE 0' + (state.caseIndex + 1) + ' · LINKEDIN RECORD';
    $('initials').textContent = c.initials;
    $('avatarShape').textContent = c.initials;
    $('location').textContent = c.location;
    $('employer').textContent = c.employer;
    $('skills').textContent = c.skills.join(' · ');
    $('education').textContent = c.education;
    $('career').textContent = c.career + ' · ' + c.years;
    $('caseClock').textContent = CONFIG.secondsPerCase + 's';
    $('timerBar').style.width = '100%';

    const options = [c.role];
    const pool = shuffle((window.CAREER_CASES || []).filter((item) => item.role !== c.role));
    for (const item of pool) {
        if (options.length >= 4) break;
        if (!options.includes(item.role)) options.push(item.role);
    }

    const container = $('options');
    container.innerHTML = '';
    container.setAttribute('role', 'group');
    container.setAttribute('aria-label', 'Job choices');
    shuffle(options).forEach((role, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option';
        btn.dataset.role = role;

        const key = document.createElement('span');
        key.className = 'option-key';
        key.textContent = String(index + 1);

        const shape = document.createElement('span');
        shape.className = 'option-shape ' + SHAPES[index % SHAPES.length];
        shape.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.className = 'option-label';
        label.textContent = role;

        btn.append(key, shape, label);
        btn.addEventListener('click', () => answer(role, btn));
        container.appendChild(btn);
    });
}

function startTimer() {
    if (state.timerId) clearInterval(state.timerId);
    state.deadline = Date.now() + state.remainingMs;
    state.timerId = setInterval(tick, 100);
    tick();
}

function tick() {
    if (state.paused || state.locked || state.aiBusy) return;
    const left = Math.max(0, state.deadline - Date.now());
    state.remainingMs = left;
    const pct = (left / (CONFIG.secondsPerCase * 1000)) * 100;
    $('timerBar').style.width = Math.max(0, pct) + '%';
    $('caseClock').textContent = Math.ceil(left / 1000) + 's';
    if (left <= 0) {
        clearTimers();
        handleTimeout();
    }
}

function markOptions(chosenRole, correctRole) {
    document.querySelectorAll('#options .option').forEach((btn) => {
        btn.disabled = true;
        if (btn.dataset.role === correctRole) btn.classList.add('is-correct');
        else if (btn.dataset.role === chosenRole) btn.classList.add('is-wrong');
        else btn.classList.add('is-dim');
    });
}

function answer(chosenRole, btn) {
    if (state.locked || state.paused || state.aiBusy) return;
    state.locked = true;
    clearTimers();

    const leftMs = Math.max(0, state.deadline - Date.now());
    const isCorrect = chosenRole === state.current.role;
    let points = 0;

    if (isCorrect) {
        points = CONFIG.pointsPerCorrect + Math.ceil(leftMs / 1000) * CONFIG.pointsPerSecondLeft;
        state.score += points;
        $('feedback').textContent = 'MATCH. ' + state.current.role + ' · +' + points + ' points';
        $('feedback').classList.remove('bad');
        tone(523, 0.09);
        setTimeout(() => tone(784, 0.12), 70);
    } else {
        state.lives -= 1;
        $('feedback').textContent = 'Not quite. This profile matches ' + state.current.role + '.';
        $('feedback').classList.add('bad');
        tone(220, 0.18, 'sawtooth');
    }

    markOptions(chosenRole, state.current.role);
    state.results.push({
        role: state.current.role,
        chosen: chosenRole,
        correct: isCorrect,
        points,
        secondsLeft: Math.ceil(leftMs / 1000)
    });
    updateHud();

    if (state.lives <= 0) {
        state.outOfLives = true;
        state.revealTimer = setTimeout(() => endShift(true), CONFIG.revealDelayMs);
        return;
    }
    if (state.caseIndex >= CONFIG.roundsPerShift - 1) {
        state.revealTimer = setTimeout(() => endShift(false), CONFIG.revealDelayMs);
        return;
    }
    state.revealTimer = setTimeout(() => {
        state.caseIndex += 1;
        startCase();
    }, CONFIG.revealDelayMs);
}

function handleTimeout() {
    if (state.locked) return;
    state.locked = true;
    state.lives -= 1;
    $('feedback').textContent = 'Time! This profile matches ' + state.current.role + '.';
    $('feedback').classList.add('bad');
    markOptions(null, state.current.role);
    state.results.push({
        role: state.current.role,
        chosen: 'No answer',
        correct: false,
        points: 0,
        secondsLeft: 0
    });
    updateHud();
    tone(180, 0.2, 'sawtooth');

    if (state.lives <= 0) {
        state.outOfLives = true;
        state.revealTimer = setTimeout(() => endShift(true), CONFIG.revealDelayMs);
        return;
    }
    if (state.caseIndex >= CONFIG.roundsPerShift - 1) {
        state.revealTimer = setTimeout(() => endShift(false), CONFIG.revealDelayMs);
        return;
    }
    state.revealTimer = setTimeout(() => {
        state.caseIndex += 1;
        startCase();
    }, CONFIG.revealDelayMs);
}

/* Keep the level from running while Job Bot is answering. */
function pauseGame() {
    if (state.paused) return;
    if (state.screen === 'screenGame' && !state.locked) {
        state.remainingMs = Math.max(0, state.deadline - Date.now());
        state.paused = true;
        if (state.timerId) {
            clearInterval(state.timerId);
            state.timerId = null;
        }
    }
}

function resumeGame() {
    if (!state.paused) return;
    state.paused = false;
    if (state.screen === 'screenGame' && !state.locked) startTimer();
}

/* ------------------------------------------------------------
   Step 3 - summary and Job Bot
   ------------------------------------------------------------ */
function endShift(outOfLives) {
    clearTimers();
    state.shiftEnded = true;
    state.locked = true;
    state.outOfLives = outOfLives;
    state.paused = false;
    showScreen('screenSummary');

    const totalPossible = CONFIG.roundsPerShift * (CONFIG.pointsPerCorrect + CONFIG.secondsPerCase * CONFIG.pointsPerSecondLeft);
    $('finalScore').textContent = state.score;
    $('summaryTitle').textContent = outOfLives ? 'Game over' : 'Shift complete';
    $('endLine').textContent = outOfLives
        ? 'You ran out of lives. Job Bot still has notes for you.'
        : (state.score >= totalPossible * 0.7
            ? 'Strong shift. You read those profiles well.'
            : 'Shift done. The misses are the useful part.');

    renderBreakdown();
    renderSources();
    startSummaryChat();
}

function renderBreakdown() {
    const box = $('roundBreakdown');
    box.innerHTML = '';
    state.results.forEach((result, index) => {
        const row = document.createElement('div');
        row.className = 'breakdown-row';
        const left = document.createElement('span');
        left.innerHTML = '<b>CASE 0' + (index + 1) + '</b> ' + result.role;
        const right = document.createElement('span');
        right.className = result.correct ? 'ok' : 'bad';
        right.textContent = result.correct
            ? '✓ +' + result.points
            : '✕ you picked ' + result.chosen;
        row.append(left, right);
        box.appendChild(row);
    });
}

function renderSources() {
    const box = $('sources');
    box.innerHTML = '';
    const title = document.createElement('b');
    title.textContent = 'SOURCES · BLS OOH · CHECKED ' + (window.CAREER_CHECKED || '2026-12-04');
    box.appendChild(title);
    const list = document.createElement('ul');
    const seen = new Set();
    state.cases.forEach((c) => {
        if (seen.has(c.bls)) return;
        seen.add(c.bls);
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = c.bls;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = c.blsTitle;
        a.title = 'BLS OOH · checked ' + (window.CAREER_CHECKED || '2026-12-04');
        li.appendChild(a);
        list.appendChild(li);
    });
    box.appendChild(list);
}

function buildRecap() {
    return {
        interests: state.interests.slice(0, CONFIG.maxInterests),
        curious: state.curious,
        score: state.score,
        total: CONFIG.roundsPerShift,
        correct: state.results.filter((r) => r.correct).length,
        results: state.results.map((r) => ({
            role: r.role,
            chosen: r.chosen,
            correct: r.correct
        })),
        roles: state.cases.map((c) => c.role)
    };
}

function setThinking(on) {
    state.aiBusy = on;
    const thinking = $('thinking');
    const banner = $('pauseBanner');
    if (thinking) thinking.hidden = !on;
    if (banner) banner.hidden = !on;
    ['askBtn', 'askInput', 'againBtn'].forEach((id) => {
        const el = $(id);
        if (el) el.disabled = on;
    });
    document.querySelectorAll('#suggested button').forEach((btn) => {
        btn.disabled = on;
    });
    if (on) pauseGame();
    else resumeGame();
}

function addMessage(role, text, extraClass) {
    const box = $('botMessages');
    const msg = document.createElement('div');
    msg.className = 'msg ' + role + (extraClass ? ' ' + extraClass : '');
    msg.textContent = text;
    box.appendChild(msg);
    box.scrollTop = box.scrollHeight;
    return msg;
}

function scrollBot() {
    const box = $('botMessages');
    if (box) box.scrollTop = box.scrollHeight;
}

function setTalking(on) {
    const face = $('botFace');
    if (face) face.classList.toggle('is-talking', on);
    document.querySelectorAll('.mascot-card').forEach((card) => {
        card.classList.toggle('is-talking', on);
    });
}

function cancelTyping() {
    const typing = state.typing;
    if (!typing) return;
    clearInterval(typing.timer);
    state.typing = null;
    setTalking(false);
    const host = typing.el.closest('.msg');
    if (host) host.classList.remove('is-typing');
    if (typing.resolve) typing.resolve();
}

function finishTyping() {
    const typing = state.typing;
    if (!typing) return;
    clearInterval(typing.timer);
    typing.el.textContent = typing.text;
    state.typing = null;
    setTalking(false);
    const host = typing.el.closest('.msg');
    if (host) host.classList.remove('is-typing');
    scrollBot();
    if (typing.resolve) typing.resolve();
}

function typeInto(el, text) {
    return new Promise((resolve) => {
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || !text) {
            el.textContent = text;
            resolve();
            return;
        }
        const chunk = Math.max(3, Math.ceil(text.length / 70));
        let shown = 0;
        let tick = 0;
        setTalking(true);
        const timer = setInterval(() => {
            shown = Math.min(text.length, shown + chunk);
            el.textContent = text.slice(0, shown);
            scrollBot();
            if (tick % 4 === 0) speakBeep(Math.floor(tick / 4), state.tone);
            tick++;
            if (shown >= text.length) {
                clearInterval(timer);
                if (state.typing && state.typing.timer === timer) state.typing = null;
                setTalking(false);
                resolve();
            }
        }, 26);
        state.typing = { el, text, timer, resolve };
    });
}

async function addBotMessage(text, extraClass) {
    const box = $('botMessages');
    const msg = document.createElement('div');
    msg.className = 'msg bot is-typing' + (extraClass ? ' ' + extraClass : '');

    const visual = document.createElement('span');
    visual.className = 'msg-typing';
    visual.setAttribute('aria-hidden', 'true');

    const spoken = document.createElement('span');
    spoken.className = 'sr-only';
    spoken.textContent = text;

    msg.append(visual, spoken);
    box.appendChild(msg);
    scrollBot();
    await typeInto(visual, text);
    msg.classList.remove('is-typing');
    return msg;
}

async function callJobBot(payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.aiTimeoutMs);
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
        });
        let data = null;
        try { data = await response.json(); } catch { data = null; }
        if (!response.ok) {
            // Prefer the server's own message (for example the key helper's).
            const serverMessage = data && typeof data.error === 'string' ? data.error.trim() : '';
            if (serverMessage) throw new Error(serverMessage);
            // A bare gateway/proxy failure means we never really reached Job Bot.
            throw new Error('failed to fetch');
        }
        if (!data || (!data.reply && !data.crisis)) {
            throw new Error('Job Bot sent an empty answer. Try again.');
        }
        return data;
    } finally {
        clearTimeout(timeout);
    }
}

async function startSummaryChat() {
    if (state.summaryStarted) return;
    state.summaryStarted = true;

    if (detectCrisis(state.curious)) {
        state.crisisReturn = 'screenSummary';
        showCrisis();
        return;
    }

    addMessage('bot', 'Reading your shift…');
    setThinking(true);
    try {
        const data = await callJobBot({
            mode: 'summary',
            recap: buildRecap(),
            tone: state.tone,
            question: '',
            history: []
        });
        $('botMessages').innerHTML = '';
        if (data.crisis) {
            state.crisisReturn = 'screenSummary';
            showCrisis();
            return;
        }
        await addBotMessage(data.reply);
    } catch (err) {
        $('botMessages').innerHTML = '';
        await addBotMessage(friendlyError(err), 'error');
    } finally {
        setThinking(false);
    }
}

function friendlyError(err) {
    const message = err && err.message ? String(err.message) : '';
    if (message && !/failed to fetch|networkerror|abort/i.test(message)) return message;
    return "I couldn't reach the internet. Check your connection, then try again.";
}

async function sendQuestion(rawText) {
    if (state.aiBusy) return;
    const raw = clampText(rawText, CONFIG.maxQuestionChars);
    if (!raw) return;
    const text = redactPII(raw);
    $('askInput').value = '';

    if (detectCrisis(text)) {
        addMessage('user', text);
        state.crisisReturn = 'screenSummary';
        showCrisis();
        return;
    }

    addMessage('user', text);
    state.history.push({ role: 'user', content: text });
    state.history = state.history.slice(-CONFIG.maxHistory);

    setThinking(true);
    try {
        const data = await callJobBot({
            mode: 'question',
            recap: buildRecap(),
            tone: state.tone,
            question: text,
            history: state.history.slice(0, -1)
        });
        if (data.crisis) {
            state.crisisReturn = 'screenSummary';
            showCrisis();
            return;
        }
        await addBotMessage(data.reply);
        state.history.push({ role: 'assistant', content: data.reply });
        state.history = state.history.slice(-CONFIG.maxHistory);
    } catch (err) {
        await addBotMessage(friendlyError(err), 'error');
    } finally {
        setThinking(false);
    }
}

/* ------------------------------------------------------------
   Crisis screen
   ------------------------------------------------------------ */
function showCrisis() {
    clearTimers();
    cancelTyping();
    state.paused = true;
    showScreen('screenCrisis');
    const btn = $('crisisBackBtn');
    if (btn) btn.focus({ preventScroll: true });
}

function leaveCrisis() {
    if (state.crisisReturn === 'screenSummary' && state.shiftEnded) {
        showScreen('screenSummary');
    } else {
        $('curiousInput').value = '';
        state.curious = '';
        showBrief();
    }
}

/* ------------------------------------------------------------
   Wiring
   ------------------------------------------------------------ */
function setupEvents() {
    $('startBtn').addEventListener('click', showBrief);
    $('briefBtn').addEventListener('click', beginBrief);
    $('briefBackBtn').addEventListener('click', showStart);

    $('curiousInput').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            beginBrief();
        }
    });

    $('askBtn').addEventListener('click', () => sendQuestion($('askInput').value));
    $('askInput').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            sendQuestion($('askInput').value);
        }
    });

    $('suggested').addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-q]');
        if (!btn) return;
        $('askInput').value = btn.dataset.q;
        sendQuestion(btn.dataset.q);
    });

    $('againBtn').addEventListener('click', startShift);
    $('crisisBackBtn').addEventListener('click', leaveCrisis);
    $('botMessages').addEventListener('click', finishTyping);
    $('expandBotBtn').addEventListener('click', () => setBotExpanded(!state.botExpanded));

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && state.botExpanded) {
            event.preventDefault();
            setBotExpanded(false);
            return;
        }
        if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;

        if (state.screen === 'screenStart' && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            showBrief();
            return;
        }
        if (state.screen === 'screenBrief' && event.key === 'Enter') {
            event.preventDefault();
            beginBrief();
            return;
        }
        if (state.screen === 'screenGame' && /^[1-4]$/.test(event.key) && !state.locked && !state.aiBusy) {
            const btn = document.querySelectorAll('#options .option')[Number(event.key) - 1];
            if (btn) {
                event.preventDefault();
                btn.click();
            }
        }
    });
}

function updateClock() {
    const el = $('clock');
    if (!el) return;
    el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* Expose a tiny read-only debug hook for testing. No secrets live here. */
window.__WHODLE__ = { state, CONFIG, detectCrisis, redactPII };

document.addEventListener('DOMContentLoaded', () => {
    if (!window.CAREER_CASES || !window.CAREER_CASES.length) {
        document.body.innerHTML = '<p style="padding:24px;color:#ff5a4a;font-family:monospace">Career data did not load. Check career_cases.js.</p>';
        return;
    }
    $('caseTotal').textContent = CONFIG.roundsPerShift;
    loadPreferences();
    setupChips();
    setupTonePicker();
    setupSound();
    setupEvents();
    updateClock();
    setInterval(updateClock, 30000);
    showStart();
});
