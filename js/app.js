/* App shell: screens, progress storage, lesson runner, parent area. */
(function () {
  'use strict';
  const { h, shuffle } = window.ActUtil;
  const C = window.Curriculum;
  const KEY = 'bunny-english-v1';
  const $ = (s) => document.querySelector(s);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // ---------------- state ----------------
  const defaults = {
    settings: { name: 'sweetie', rate: 0.85, voice: '', zh: 'auto', zhVoice: 'auto', captions: true, dailyLock: true, sfx: true, recorded: true, recog: true, repeats: 3 },
    done: {}, stickers: {}, lastNewDate: '', unlockDate: '',
  };
  let S = load();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return Object.assign({}, defaults, s, { settings: Object.assign({}, defaults.settings, s.settings || {}) });
    } catch (e) { return JSON.parse(JSON.stringify(defaults)); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
  }
  // ask the browser not to clear our data when the tablet is low on space
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const doneCount = () => Object.keys(S.done).length;
  const nextDay = () => { for (let d = 1; d <= 90; d++) if (!S.done[d]) return d; return null; };
  const canPlayNew = () => !S.settings.dailyLock || S.lastNewDate !== today() || S.unlockDate === today();
  // spoken Chinese guidance level: 4 = every English sentence explained, 3 = instructions + word meanings, 2 = instructions + rescue, 1 = rescue only, 0 = off
  const zhLevel = (day) => {
    const v = S.settings.zhVoice;
    if (v !== 'auto') return +v;
    return day <= 30 ? 4 : day <= 45 ? 3 : day <= 60 ? 2 : day <= 80 ? 1 : 0;
  };
  // a short breath after every sentence; longer when the parent picks a slower speed
  const pauseMs = () => Math.round(350 + Math.max(0, 0.85 - S.settings.rate) * 1800);
  const zhOn = (day) => S.settings.zh === 'on' || (S.settings.zh === 'auto' && day <= 30);

  // ---------------- screens ----------------
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  }

  // ---------------- start ----------------
  function initStart() {
    $('#start-lulu').innerHTML = window.LULU_SVG;
    $('#screen-start').addEventListener('click', () => {
      Sfx.unlock();
      Speech.unlock();
      Speech.unlockAudio();
      Speech.init(S.settings.voice);
      Speech.rate = S.settings.rate;
      Speech.name = S.settings.name;
      Speech.recorded = S.settings.recorded;
      Sfx.enabled = S.settings.sfx;
      Speech.prefetch(0);
      renderHome();
      show('screen-home');
      setTimeout(async () => {
        await Speech.say(`Hi, ${S.settings.name}! Let's play!`);
        const nd = nextDay();
        if (nd && zhLevel(nd) >= 3 && $('#screen-home').classList.contains('active')) Speech.say('嗨！我們來玩吧！按大大的粉紅色按鈕開始上課。', { lang: 'zh-TW' });
      }, 300);
    }, { once: true });
  }

  // ---------------- home ----------------
  function renderHome() {
    $('#home-lulu').innerHTML = window.LULU_SVG;
    const nd = nextDay();
    const play = $('#btn-play');
    const status = $('#home-status');
    const lulu = $('#home-lulu .lulu');
    if (nd === null) {
      play.innerHTML = '🏆 <span>All done!</span>';
      play.disabled = false;
      play.onclick = () => showCertificate();
      status.textContent = `${S.settings.name} 完成了全部 90 天！`;
    } else if (!canPlayNew()) {
      play.innerHTML = '🌙 <span>See you tomorrow!</span>';
      play.disabled = true;
      lulu && lulu.classList.add('sleep');
      status.textContent = '今天的課完成囉！明天再來找兔兔老師 🐰（家長區可解鎖）';
    } else {
      const L = C.LESSONS[nd - 1];
      play.innerHTML = `▶ <span>Day ${nd}</span>`;
      play.disabled = false;
      play.onclick = () => runLesson(nd, false);
      status.textContent = `第 ${nd} 天 · ${L.title}（${L.zh}）· 階段 ${L.stage}：${C.STAGES[L.stage].zh}`;
    }
    // map
    const map = $('#map');
    map.innerHTML = '';
    C.LESSONS.forEach((L) => {
      const b = h('button', `day s${L.stage}` + (S.done[L.day] ? ' done' : '') + (L.day === nd ? ' current' : ''));
      b.type = 'button';
      b.innerHTML = S.done[L.day] ? (S.stickers[L.day] || '⭐') : L.day;
      if (L.d === 5) b.classList.add('party');
      b.title = `Day ${L.day}: ${L.title}`;
      b.onclick = () => { if (L.day === nd && canPlayNew()) runLesson(nd, false); else Sfx.tap(); };
      map.appendChild(b);
    });
    const cur = map.querySelector('.current');
    if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }), 100);
    $('#sticker-count').textContent = doneCount();
  }

  // ---------------- lesson runner ----------------
  const ABORT = new Error('abort');
  let current = null;

  function makeCtx(L, sticker) {
    let rejectAbort;
    const abortP = new Promise((_, rej) => { rejectAbort = rej; });
    abortP.catch(() => {});
    const bubble = $('#bubble'), hint = $('#zh-hint');
    const ctx = {
      root: $('#stage'),
      stage: L.stage,
      zl: zhLevel(L.day),
      day: L.day,
      name: S.settings.name,
      sticker,
      recog: S.settings.recog,
      repeats: +S.settings.repeats || 3,
      aborted: false,
      abort() { ctx.aborted = true; Speech.stop(); rejectAbort(ABORT); },
      check() { if (ctx.aborted) throw ABORT; },
      w(p) { ctx.check(); return Promise.race([p, abortP]); },
      async say(text, opts) {
        ctx.check();
        if (S.settings.captions && !(opts && opts.friend)) { bubble.textContent = text; bubble.classList.add('show'); }
        await ctx.w(Speech.say(text, opts));
        ctx.check();
        await ctx.w(wait(pauseMs()));
        if (opts && opts.zh) await ctx.zh(opts.zh, opts.zmin || 4);
      },
      async zh(text, min) {
        if (zhLevel(L.day) < (min || 1)) return;
        ctx.check();
        if (S.settings.captions) { bubble.textContent = text; bubble.classList.add('show'); }
        await ctx.w(Speech.say(text, { lang: 'zh-TW' }));
        ctx.check();
        await ctx.w(wait(pauseMs()));
      },
      hint(t) {
        hint.textContent = t && zhOn(L.day) ? t : '';
        hint.classList.toggle('show', !!hint.textContent);
      },
      showCertificate,
    };
    return ctx;
  }

  async function runLesson(day, replay) {
    const L = C.LESSONS[day - 1];
    show('screen-lesson');
    Teacher.mount($('#teacher'));
    $('#bubble').classList.remove('show');
    $('#zh-hint').classList.remove('show');
    $('#lesson-title').textContent = `Day ${day} · ${L.title}`;
    const sticker = C.STICKERS[(day - 1) % C.STICKERS.length];
    Speech.prefetch(day);
    const ctx = makeCtx(L, sticker);
    current = ctx;
    const prog = $('#progress');
    prog.innerHTML = '';
    const dots = L.acts.map(() => { const d = h('span', 'dot'); prog.appendChild(d); return d; });
    let finished = false;
    try {
      for (let i = 0; i < L.acts.length; i++) {
        dots.forEach((d, j) => { d.classList.toggle('now', j === i); d.classList.toggle('past', j < i); });
        const act = L.acts[i];
        if (act.t === 'bye' && !replay) markDone(day, sticker); // count as done once she reaches goodbye
        try {
          await window.Activities[act.t](act, ctx);
        } catch (e) {
          if (e === ABORT) throw e;
          console.error('activity failed', act.t, e); // never block the child: skip to next
        }
      }
      finished = true;
    } catch (e) {
      if (e !== ABORT) console.error(e);
    }
    if (current !== ctx) return;
    current = null;
    if (finished) {
      const home = h('button', 'next-btn pulse', '🏠');
      home.type = 'button';
      home.onclick = () => { renderHome(); show('screen-home'); };
      $('#stage').appendChild(home);
      const tip = h('div', 'parent-tip', `<b>今日在家延伸（家長）</b><br>${L.home}`);
      $('#stage').appendChild(tip);
    }
  }

  function markDone(day, sticker) {
    if (S.done[day]) return;
    S.done[day] = today();
    S.stickers[day] = sticker;
    S.lastNewDate = today();
    save();
  }

  function initLesson() {
    const confirmBox = $('#exit-confirm');
    $('#btn-exit').onclick = () => confirmBox.classList.add('show');
    $('#exit-no').onclick = () => confirmBox.classList.remove('show');
    $('#exit-yes').onclick = () => {
      confirmBox.classList.remove('show');
      if (current) { current.abort(); current = null; }
      Speech.stop();
      renderHome();
      show('screen-home');
    };
  }

  // ---------------- stickers ----------------
  function renderStickers() {
    const g = $('#sticker-grid');
    g.innerHTML = '';
    for (let d = 1; d <= 90; d++) {
      const s = h('div', 'sticker' + (S.done[d] ? ' got' : ''), S.done[d] ? S.stickers[d] || '⭐' : '');
      s.title = `Day ${d}`;
      if (S.done[d]) s.onclick = () => { Sfx.pop(); s.classList.remove('bounce'); void s.offsetWidth; s.classList.add('bounce'); };
      g.appendChild(s);
    }
    $('#sticker-sum').textContent = `${doneCount()} / 90`;
  }

  // ---------------- certificate ----------------
  function showCertificate() {
    const c = $('#certificate');
    c.querySelector('.cert-name').textContent = S.settings.name;
    c.querySelector('.cert-date').textContent = today();
    c.classList.add('show');
  }

  // ---------------- parent gate & panel ----------------
  function parentGate(onOk) {
    const g = $('#gate');
    const a = 4 + Math.floor(Math.random() * 6), b = 5 + Math.floor(Math.random() * 5);
    const ans = a + b;
    g.querySelector('.q').textContent = `家長確認：${a} + ${b} = ?`;
    const opts = shuffle([ans, ans + 1, ans - 2, ans + 3]);
    const row = g.querySelector('.opts');
    row.innerHTML = '';
    opts.forEach((n) => {
      const btn = h('button', 'gate-opt', n);
      btn.type = 'button';
      btn.onclick = () => { g.classList.remove('show'); if (n === ans) onOk(); };
      row.appendChild(btn);
    });
    g.classList.add('show');
  }

  const speedLabel = (r) => (r <= 0.6 ? '最慢' : r <= 0.7 ? '很慢' : r <= 0.8 ? '慢' : r <= 0.9 ? '標準' : '快');

  function renderParent() {
    const st = S.settings;
    $('#p-name').value = st.name;
    $('#p-rate').value = st.rate;
    $('#p-rate-v').textContent = speedLabel(st.rate);
    $('#p-recog').checked = st.recog;
    $('#p-repeats').value = String(st.repeats);
    $('#p-recog-info').textContent = Recog.supported ? '這台平板支援語音辨識（需要網路）。' : '這個瀏覽器不支援語音辨識，會改成只偵測「有沒有出聲」，可由家長按 ✓ / ✗ 判斷。';
    $('#p-zh').value = st.zh;
    $('#p-zhv').value = st.zhVoice;
    $('#p-cap').checked = st.captions;
    $('#p-lock').checked = st.dailyLock;
    $('#p-sfx').checked = st.sfx;
    $('#p-rec').checked = st.recorded;
    $('#p-rec-info').textContent = Speech.manifest ? `已有 ${Object.keys(Speech.manifest.clips || {}).length} 句標準發音錄音` : '目前沒有錄音檔，使用平板內建聲音';
    const vs = $('#p-voice');
    vs.innerHTML = '<option value="">自動選擇</option>';
    Speech.voices().forEach((v) => {
      const o = h('option', '', `${v.name} (${v.lang})`);
      o.value = v.name;
      if (v.name === st.voice) o.selected = true;
      vs.appendChild(o);
    });
    // progress
    const nd = nextDay();
    $('#p-progress').innerHTML = `已完成 <b>${doneCount()}</b> / 90 天 · 下一課：${nd ? `第 ${nd} 天（${C.LESSONS[nd - 1].title}）` : '全部完成 🎉'}`;
    const ul = $('#p-units');
    ul.innerHTML = '';
    C.UNITS.forEach((u, i) => {
      const days = [1, 2, 3, 4, 5].map((d) => i * 5 + d);
      const n = days.filter((d) => S.done[d]).length;
      const words = (u.words || []).map((w) => w.en).join(', ');
      const li = h('li', n === 5 ? 'ok' : '', `<b>Day ${days[0]}–${days[4]}</b> ${u.title}（${u.zh}）<span class="u-prog">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span><br><small>${words || '綜合複習'}</small><br><small class="home-tip">🏠 ${u.home}</small>`);
      ul.appendChild(li);
    });
    const sel = $('#p-jump');
    sel.innerHTML = '';
    C.LESSONS.forEach((L) => {
      const o = h('option', '', `Day ${L.day} · ${L.title} (D${L.d})`);
      o.value = L.day;
      sel.appendChild(o);
    });
    if (nd) sel.value = nd;
  }

  function initParent() {
    $('#btn-parent').onclick = () => parentGate(() => { renderParent(); show('screen-parent'); });
    const st = () => S.settings;
    // read every field at once and save — runs on every keystroke/tap and again when leaving,
    // because on iPad tapping a button does not blur a text box (so 'change' never fired before)
    const readForm = () => {
      const s = st();
      s.name = $('#p-name').value.trim() || 'sweetie';
      s.rate = +$('#p-rate').value;
      s.voice = $('#p-voice').value;
      s.zh = $('#p-zh').value;
      s.zhVoice = $('#p-zhv').value;
      s.captions = $('#p-cap').checked;
      s.dailyLock = $('#p-lock').checked;
      s.sfx = $('#p-sfx').checked;
      s.recorded = $('#p-rec').checked;
      s.recog = $('#p-recog').checked;
      s.repeats = +$('#p-repeats').value;
      Speech.name = s.name; Speech.rate = s.rate; Speech.recorded = s.recorded; Sfx.enabled = s.sfx;
      $('#p-rate-v').textContent = speedLabel(s.rate);
      const okSaved = save();
      const t = $('#p-saved');
      t.textContent = okSaved ? '✓ 已儲存' : '⚠️ 無法儲存（請關閉 Safari 的「私密瀏覽」）';
      t.classList.add('show');
      clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1500);
    };
    const form = $('#screen-parent .parent-body');
    form.addEventListener('input', (e) => { if (e.target.closest('label')) readForm(); });
    form.addEventListener('change', (e) => { if (e.target.closest('label')) readForm(); });
    $('#p-voice').addEventListener('change', () => Speech.pickVoice(st().voice));
    $('#p-back').onclick = () => { if (document.activeElement) document.activeElement.blur(); readForm(); renderHome(); show('screen-home'); };
    $('#p-test-speed').onclick = () => Speech.say("Look! It's an apple. Apple!");
    $('#p-test-zh').onclick = () => Speech.say(`${st().name}，我是兔兔老師，我們一起來玩英文！`, { lang: 'zh-TW' });
    $('#p-test-voice').onclick = () => Speech.say(`Hello, ${st().name}! I'm Lulu. Let's play!`);
    $('#p-unlock').onclick = () => { S.unlockDate = today(); save(); alert('已解鎖：今天可以再上一課新課程。'); };
    $('#p-play').onclick = () => {
      const d = +$('#p-jump').value;
      runLesson(d, !!S.done[d] || d !== nextDay());
    };
    $('#p-mark').onclick = () => {
      const d = +$('#p-jump').value;
      for (let i = 1; i < d; i++) if (!S.done[i]) { S.done[i] = today(); S.stickers[i] = C.STICKERS[i - 1]; }
      save(); renderParent();
      alert(`已將第 1–${d - 1} 天標記為完成，下一課從第 ${d} 天開始。`);
    };
    $('#p-mic').onclick = async () => {
      const out = $('#p-mic-out');
      out.textContent = '請對平板說話…';
      const r = await Mic.listen(4000, (lv) => { out.textContent = '音量 ' + '▮'.repeat(Math.round(lv * 10)); });
      out.textContent = r === 'voice' ? '✅ 有偵測到聲音' : r === 'silence' ? '⚠️ 沒偵測到聲音（環境太安靜或太小聲）' : '❌ 麥克風不可用（需 https 或使用者拒絕權限）→ 課程會改用「✓ 她說了」按鈕';
    };
    $('#p-reset').onclick = () => {
      if (!confirm('確定要清除全部進度與貼紙嗎？此動作無法復原。')) return;
      const settings = S.settings;
      S = JSON.parse(JSON.stringify(defaults));
      S.settings = settings;
      save(); renderParent();
    };
  }

  // ---------------- boot ----------------
  function boot() {
    Speech.loadManifest();
    initStart();
    initLesson();
    initParent();
    $('#btn-stickers').onclick = () => { renderStickers(); show('screen-stickers'); };
    $('#stickers-back').onclick = () => show('screen-home');
    $('#certificate').onclick = () => $('#certificate').classList.remove('show');
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      // reload once when a new version takes over, so the tablet never keeps running old files
      const hadController = !!navigator.serviceWorker.controller;
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded && !current) { reloaded = true; location.reload(); } });
      navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {});
    }
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  boot();
})();
