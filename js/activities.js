/* Activity players. Each is async (act, ctx) => void and never "fails" the child. */
(function () {
  'use strict';

  // ---------- helpers ----------
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const np = (w) => (w.np !== undefined ? w.np : w.name ? w.en : (/^[aeiou]/i.test(w.en) ? 'an ' : 'a ') + w.en);
  const the = (w) => (w.name || w.letter ? w.en : 'the ' + w.en);
  const where = (w) => w.q || (w.name ? `Where's ${w.en}?` : w.plural ? `Where are ${the(w)}?` : `Where's ${the(w)}?`);
  function fill(tpl, w) {
    return (tpl || '{where}')
      .replace(/\{En\}/g, cap(w.en)).replace(/\{en\}/g, w.en)
      .replace(/\{NP\}/g, cap(np(w))).replace(/\{np\}/g, np(w))
      .replace(/\{the\}/g, the(w)).replace(/\{where\}/g, where(w))
      .replace(/\{say\}/g, w.say || cap(w.en) + '!').replace(/\{sound\}/g, w.sound || '');
  }
  function h(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  /** visual card for any word (emoji / color swatch / number / letter) */
  function card(w, opts) {
    opts = opts || {};
    const b = h('button', 'card' + (opts.big ? ' big' : '') + (opts.cls ? ' ' + opts.cls : ''));
    b.type = 'button';
    let inner;
    if (w.color) inner = `<span class="swatch" style="background:${w.color}"></span>`;
    else if (w.num) inner = `<span class="num">${w.num}</span>${opts.dots ? `<span class="dots">${'●'.repeat(w.num)}</span>` : ''}`;
    else if (w.letter && !opts.pic) inner = `<span class="letter">${w.letter}<small>${w.letter.toLowerCase()}</small></span>`;
    else inner = `<span class="emoji">${w.e}</span>`;
    b.innerHTML = inner + (opts.label ? `<span class="label">${opts.label}</span>` : '');
    b.dataset.en = w.en;
    return b;
  }
  function confetti(root, n) {
    const set = ['⭐', '✨', '💖', '🌟', '🎉', '🌸'];
    for (let i = 0; i < (n || 14); i++) {
      const s = h('span', 'confetti', pick(set));
      s.style.left = 30 + Math.random() * 40 + '%';
      s.style.top = 35 + Math.random() * 20 + '%';
      s.style.setProperty('--dx', (Math.random() * 2 - 1) * 260 + 'px');
      s.style.setProperty('--dy', -(80 + Math.random() * 220) + 'px');
      s.style.animationDelay = Math.random() * 0.15 + 's';
      root.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    }
  }
  /** resolves with the clicked element among `els` */
  function tapOne(els, ctx) {
    return ctx.w(new Promise((res) => {
      const hs = [];
      const done = (el) => { hs.forEach(([x, f]) => x.removeEventListener('click', f)); Sfx.tap(); res(el); };
      els.forEach((el) => { const f = () => done(el); hs.push([el, f]); el.addEventListener('click', f); });
    }));
  }
  function anim(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 700); }

  const PRAISE = ['Great job, {name}!', 'Yay! You did it!', 'Super!', 'Wonderful!', 'Good job!', 'Wow, {name}! Amazing!', 'Yes! Well done!', 'Hooray!'];
  async function praise(ctx, extra) {
    Sfx.ding();
    Teacher.flash('happy', 1300);
    confetti(ctx.root, 10);
    await ctx.say(pick(PRAISE).replace('{name}', ctx.name) + (extra ? ' ' + extra : ''));
  }
  async function gentle(ctx) {
    Sfx.boop();
    Teacher.flash('think', 1000);
    await ctx.say(pick(['Oops! Try again.', 'Hmm, look again.', 'Almost! Try again.', "Let's try again!"]));
  }
  // Chinese rescue after she gets stuck: give the meaning only after listening first
  const rescueText = (w) => (w.letter ? `是字母 ${w.letter} 喔！` : `就是「${w.zh}」喔！`);
  function layout(ctx, cls) {
    ctx.root.innerHTML = '';
    const box = h('div', 'act ' + (cls || ''));
    ctx.root.appendChild(box);
    return box;
  }
  function earButton(ctx, getText) {
    const b = h('button', 'ear-btn', '👂');
    b.type = 'button';
    b.setAttribute('aria-label', 'listen again');
    b.addEventListener('click', () => { Sfx.tap(); Speech.say(getText()); });
    return b;
  }

  // ---------- speaking moment (mic) ----------
  async function sayMoment(ctx, box, text, visual) {
    const wrap = h('div', 'say-wrap');
    if (visual) wrap.appendChild(visual);
    const mic = h('button', 'mic', '🎤');
    mic.type = 'button';
    const meter = h('div', 'meter', '<i></i>');
    const tools = h('div', 'say-tools');
    const skip = h('button', 'small-btn', '跳過 ▶');
    const did = h('button', 'small-btn', '✓ 她說了');
    tools.append(did, skip);
    wrap.append(mic, meter, tools);
    box.appendChild(wrap);

    let manual = null;
    const manualP = new Promise((r) => { manual = r; });
    skip.onclick = () => manual('skip');
    did.onclick = () => manual('voice');

    for (let attempt = 0; attempt < 2; attempt++) {
      await ctx.say(attempt === 0 ? `Say: ${text}` : `Listen. ${text}`);
      await ctx.say('Your turn!', { rate: 0.95 });
      if (attempt === 0) await ctx.zh('換你說說看！', 2);
      mic.classList.add('on');
      const bar = meter.querySelector('i');
      const res = await ctx.w(Promise.race([
        Mic.listen(5500, (lv) => { bar.style.width = Math.round(lv * 100) + '%'; }, () => ctx.aborted),
        manualP,
      ]));
      mic.classList.remove('on');
      bar.style.width = '0';
      if (res === 'voice') {
        await praise(ctx, attempt ? '' : `${text}!`);
        return true;
      }
      if (res === 'skip') return false;
      if (res === 'unavailable') {
        // no mic: wait for the parent's button (or skip)
        did.classList.add('pulse');
        const r = await ctx.w(manualP);
        if (r === 'voice') await praise(ctx);
        return r === 'voice';
      }
      if (attempt === 0) { await ctx.say("That's okay!"); await ctx.zh('沒關係，再聽一次，跟著說。', 2); }
    }
    await ctx.say(`Good listening! ${text}.`);
    return false;
  }

  // ---------- activities ----------
  const A = {};

  A.greet = async (act, ctx) => {
    const box = layout(ctx, 'greet');
    Teacher.setMood('wave');
    const hello = ctx.stage === 1 ? `Hello, ${ctx.name}! It's me, Lulu!` : pick([`Hello, ${ctx.name}!`, `Hi, ${ctx.name}! Nice to see you!`, `Good to see you, ${ctx.name}!`]);
    box.appendChild(h('div', 'big-emoji wave-hand', '👋'));
    await ctx.say(hello);
    await ctx.zh(ctx.day === 1 ? `哈囉 ${ctx.name}！我是兔兔老師 Lulu，我們每天一起玩英文遊戲喔！` : `哈囉 ${ctx.name}！兔兔老師好想你！`, 2);
    Teacher.setMood('idle');
    ctx.hint('問她今天心情如何，讓她點一個表情');
    await ctx.say('How are you today?');
    await ctx.zh('你今天心情怎麼樣？點一個表情告訴我！', 2);
    box.innerHTML = '';
    const moods = [
      { e: '😊', en: 'happy', reply: "You're happy! Me too!" },
      { e: '😴', en: 'sleepy', reply: "You're sleepy? Let's wake up! Stretch, stretch!" },
      { e: '😢', en: 'sad', reply: "Oh, you're sad. Here's a big hug!" },
    ];
    const row = h('div', 'row');
    const els = moods.map((m) => { const c = card(m, { label: m.en }); row.appendChild(c); return c; });
    box.appendChild(row);
    const chosen = await tapOne(els, ctx);
    const m = moods[els.indexOf(chosen)];
    anim(chosen, 'bounce');
    if (m.en === 'sad') box.appendChild(h('div', 'big-emoji pop-in', '🤗'));
    Teacher.flash('happy');
    await ctx.say(m.reply);
    if (ctx.stage >= 2 && Math.random() < 0.6) {
      box.innerHTML = '';
      await sayMoment(ctx, box, `I'm ${m.en}.`, card(m, { big: true }));
    }
    await ctx.say(pick(["Let's play!", "Are you ready? Let's go!", "Let's have fun!"]));
    await ctx.zh('我們開始玩吧！', 3);
  };

  A.intro = async (act, ctx) => {
    const box = layout(ctx, 'intro');
    if (act.recap && act.recap.length) {
      const row = h('div', 'row small');
      act.recap.forEach((w) => row.appendChild(card(w)));
      box.appendChild(row);
      await ctx.say('Remember? ' + act.recap.map((w) => w.en).join(', ') + '!');
      box.innerHTML = '';
    }
    for (const w of act.words) {
      box.innerHTML = '';
      const c = card(w, { big: true, dots: !!w.num });
      c.classList.add('pop-in');
      box.appendChild(c);
      ctx.hint(w.zh);
      await ctx.say(fill(act.tpl || "Look! It's {np}. {En}!", w));
      await ctx.zh(`${w.en}，就是「${w.zh}」。`, 3);
      await ctx.say(`${cap(w.en)}. Touch it!`, { rate: 0.75 });
      if (w === act.words[0]) await ctx.zh('用手指摸摸看！', 2);
      const finger = h('div', 'finger', '👆');
      box.appendChild(finger);
      await tapOne([c], ctx);
      finger.remove();
      anim(c, 'bounce');
      Sfx.pop();
      await ctx.say(`${cap(w.en)}!`, { rate: 0.75 });
      if (w.num) { await countDots(c, w.num, ctx); }
      confetti(ctx.root, 6);
      await wait(300);
    }
    ctx.hint('');
  };

  async function countDots(c, n, ctx) {
    const dots = c.querySelector('.dots');
    if (!dots || n > 5) return;
    const words = ['one', 'two', 'three', 'four', 'five'];
    for (let i = 0; i < n; i++) { await ctx.say(words[i], { rate: 1 }); }
  }

  A.tap = async (act, ctx) => {
    const box = layout(ctx, 'tap');
    const order = shuffle(act.words);
    const n = Math.min(act.n || 2, act.words.length);
    const hintAfter = act.noHint ? 3 : ctx.stage === 1 ? 1 : 2;
    for (let r = 0; r < (act.rounds || 3); r++) {
      const target = order[r % order.length];
      const opts = shuffle([target].concat(shuffle(act.words.filter((x) => x !== target)).slice(0, n - 1)));
      box.innerHTML = '';
      const prompt = fill(act.ask, target);
      box.appendChild(earButton(ctx, () => prompt));
      const row = h('div', 'row');
      const els = opts.map((w) => { const c = card(w); row.appendChild(c); return c; });
      box.appendChild(row);
      ctx.hint(target.zh);
      if (r === 0) await ctx.zh('仔細聽喔，老師說哪一個，你就點哪一個！', 2);
      await ctx.say(prompt);
      let miss = 0;
      for (;;) {
        const el = await tapOne(els, ctx);
        if (el.dataset.en === target.en) { anim(el, 'bounce'); break; }
        miss++;
        anim(el, 'shake');
        await gentle(ctx);
        if (miss >= hintAfter) {
          const right = els.find((e) => e.dataset.en === target.en);
          right.classList.add('glow');
          await ctx.say(`Here! ${cap(target.en)}!`);
          await ctx.zh(`${target.en}，${rescueText(target)}`, 1);
        } else await ctx.say(prompt);
      }
      await praise(ctx, `${cap(target.en)}!`);
    }
    ctx.hint('');
  };

  A.tpr = async (act, ctx) => {
    const box = layout(ctx, 'tpr');
    await ctx.zh(act.demo ? '站起來！跟著老師一起做動作，做完按綠色按鈕。' : '仔細聽英文，老師說什麼，你就做什麼動作！', 2);
    for (const w of shuffle(act.words).slice(0, act.rounds || act.words.length)) {
      box.innerHTML = '';
      const c = card(w, { big: true });
      if (act.demo) c.classList.add('wiggle-loop');
      else c.classList.add('hidden-card');
      box.appendChild(c);
      if (!act.demo) box.appendChild(h('div', 'big-emoji listen', '👂'));
      ctx.hint(act.demo ? `${w.zh}（跟著做動作）` : `只聽英文做動作：${w.zh}`);
      Teacher.setMood(act.demo ? 'jump' : 'idle');
      await ctx.say(act.demo ? `${w.say} Do it with me!` : `Listen! ${w.say}`);
      if (act.demo) await ctx.zh(`${w.zh}！`, 3);
      Teacher.setMood('idle');
      const done = h('button', 'done-btn', '✓ I did it!');
      done.type = 'button';
      const again = earButton(ctx, () => w.say);
      const tools = h('div', 'row');
      tools.append(again, done);
      box.appendChild(tools);
      await tapOne([done], ctx);
      if (!act.demo) { c.classList.remove('hidden-card'); c.classList.add('pop-in'); box.querySelector('.listen')?.remove(); }
      await praise(ctx, w.say);
    }
    ctx.hint('');
  };

  A.choice = async (act, ctx) => {
    const box = layout(ctx, 'choice');
    for (const pair of act.pairs) {
      box.innerHTML = '';
      const row = h('div', 'row');
      const els = pair.map((w) => { const c = card(w, { big: true }); row.appendChild(c); return c; });
      const orTag = h('div', 'or', 'or');
      row.insertBefore(orTag, els[1]);
      box.appendChild(row);
      const q = `${cap(pair[0].en)} or ${pair[1].en}?`;
      ctx.hint(`二選一：${pair[0].zh} 還是 ${pair[1].zh}？選哪個都對`);
      await ctx.say(q);
      await ctx.zh('你喜歡哪一個？選一個！', 2);
      const el = await tapOne(els, ctx);
      const w = pair[els.indexOf(el)];
      els.forEach((e) => { if (e !== el) e.classList.add('dim'); });
      anim(el, 'bounce');
      Sfx.ding();
      Teacher.flash('happy');
      await ctx.say(`${cap(w.en)}! Good choice!`);
      if (act.say) {
        box.innerHTML = '';
        const text = ctx.stage >= 3 && !w.letter && !w.num && !w.say && !w.q && !w.name ? `I want ${np(w)}.` : cap(w.en);
        await sayMoment(ctx, box, text, card(w, { big: true }));
      }
    }
    ctx.hint('');
  };

  A.say = async (act, ctx) => {
    const box = layout(ctx, 'say');
    if (ctx.stage === 1) ctx.hint('開口時間：不說也沒關係，聽就是學習（沉默期）');
    else ctx.hint('鼓勵她跟著說，說任何聲音都算');
    for (const it of act.items) {
      box.innerHTML = '';
      const vis = it.w ? card(it.w, { big: true }) : h('div', 'big-emoji', it.e || '💬');
      await sayMoment(ctx, box, it.text, vis);
    }
    ctx.hint('');
  };

  A.feed = async (act, ctx) => {
    const box = layout(ctx, 'feed');
    const friend = pick([{ e: '🐻', n: 'Bear', zh: '熊熊' }, { e: '🐼', n: 'Panda', zh: '貓熊' }, { e: '🐵', n: 'Monkey', zh: '小猴子' }, { e: '🐷', n: 'Piggy', zh: '小豬' }]);
    const order = shuffle(act.words);
    const fsay = (t) => ctx.say(t, { pitch: 1.6, rate: 0.9, friend: true });
    for (let r = 0; r < (act.rounds || 2); r++) {
      const target = order[r % order.length];
      box.innerHTML = '';
      const f = h('div', 'friend', `<span>${friend.e}</span><div class="speech"></div>`);
      box.appendChild(f);
      const opts = shuffle([target].concat(shuffle(act.words.filter((x) => x !== target)).slice(0, 2)));
      const row = h('div', 'row');
      const els = opts.map((w) => { const c = card(w); row.appendChild(c); return c; });
      box.appendChild(row);
      if (r === 0) {
        await ctx.say(`This is ${friend.n}. ${friend.n} is hungry!`);
        await ctx.zh(`${friend.zh}肚子餓了！聽聽看牠想要什麼，點一下拿給牠。`, 2);
      }
      const want = fill(act.want || 'I want {np}, please.', target);
      f.querySelector('.speech').textContent = target.e;
      anim(f, 'bounce');
      ctx.hint(`扮家家酒：朋友想要 ${target.zh}`);
      await fsay(want);
      for (;;) {
        const el = await tapOne(els, ctx);
        if (el.dataset.en === target.en) {
          el.classList.add('fly-to-friend');
          Sfx.munch();
          await wait(500);
          await fsay(pick(['Thank you! Yummy!', 'Yum, yum! Thank you!', 'Thank you so much!']));
          break;
        }
        anim(el, 'shake');
        Sfx.boop();
        await fsay(`No, thank you. ${want}`);
        await ctx.zh(`牠想要的是 ${target.en}，${rescueText(target)}`, 1);
        els.find((e) => e.dataset.en === target.en).classList.add('glow');
      }
      Sfx.ding();
      confetti(ctx.root, 8);
      if (act.say) {
        box.innerHTML = '';
        ctx.hint('換她說：I want ..., please.');
        await ctx.say(`Now you, ${ctx.name}!`);
        await sayMoment(ctx, box, want, card(target, { big: true }));
      }
    }
    ctx.hint('');
  };

  A.find = async (act, ctx) => {
    const box = layout(ctx, 'find');
    const defaultSpots = [{ e: '🎁' }, { e: '🎁' }, { e: '🎁' }];
    const order = shuffle(act.words);
    for (let r = 0; r < (act.rounds || 2); r++) {
      const target = order[r % order.length];
      const spots = act.spots ? shuffle(act.spots).slice(0, 3) : defaultSpots;
      const hideAt = Math.floor(Math.random() * spots.length);
      box.innerHTML = '';
      const row = h('div', 'row');
      const els = spots.map((s) => {
        const b = h('button', 'spot', `<span class="cover">${s.e}</span><span class="hid"></span>`);
        b.type = 'button';
        row.appendChild(b);
        return b;
      });
      box.appendChild(row);
      const q = where(target);
      box.prepend(earButton(ctx, () => q));
      ctx.hint(`找找看：${target.zh} 在哪裡？`);
      if (r === 0) await ctx.zh('東西藏起來了！猜猜看在哪裡，點點看！', 2);
      await ctx.say(q);
      for (;;) {
        const el = await tapOne(els.filter((e) => !e.classList.contains('open')), ctx);
        const i = els.indexOf(el);
        el.classList.add('open');
        if (i === hideAt) {
          el.querySelector('.hid').textContent = target.e;
          Sfx.cheer();
          const p = spots[i].p;
          await ctx.say(p ? `Here it is! ${cap(the(target))} is ${p}!` : `Here it is! ${cap(the(target))}!`);
          break;
        }
        el.querySelector('.hid').textContent = '💨';
        await ctx.say(pick(['No, not here!', 'Hmm, not here.', 'Nope! Where is it?']));
      }
      await praise(ctx);
    }
    ctx.hint('');
  };

  A.chant = async (act, ctx) => {
    const box = layout(ctx, 'chant');
    const ch = act.chant;
    box.appendChild(h('div', 'chant-title', '🎵 ' + ch.title));
    const lines = ch.lines.map((l) => { const d = h('div', 'chant-line', l); box.appendChild(d); return d; });
    const clap = h('button', 'clap-btn', '👏');
    clap.type = 'button';
    clap.addEventListener('click', () => { Sfx.clap(); anim(clap, 'bounce', 300); confetti(ctx.root, 3); });
    box.appendChild(clap);
    ctx.hint('兒歌時間：一起拍手、跟著念');
    for (let pass = 0; pass < 2; pass++) {
      await ctx.say(pass === 0 ? "Let's chant! Listen." : `Your turn! Chant with me, ${ctx.name}! Clap, clap!`);
      await ctx.zh(pass === 0 ? '兒歌時間！先聽老師念，可以按拍手按鈕。' : '換你一起念，跟著拍手！', 2);
      for (const d of lines) {
        d.classList.add('now');
        Teacher.setMood('jump');
        await ctx.say(d.textContent, { rate: 0.8 });
        d.classList.remove('now');
        d.classList.add('sung');
      }
      Teacher.setMood('idle');
      lines.forEach((d) => d.classList.remove('sung'));
    }
    await praise(ctx);
    ctx.hint('');
  };

  A.story = async (act, ctx) => {
    const box = layout(ctx, 'story');
    ctx.hint('故事時間：讓她自己按箭頭翻頁');
    await ctx.say('Story time!');
    await ctx.zh('故事時間！聽完故事，按箭頭翻到下一頁。', 2);
    for (let i = 0; i < act.pages.length; i++) {
      const pg = act.pages[i];
      box.innerHTML = '';
      const page = h('div', 'page pop-in', `<div class="scene">${pg.e}</div><div class="page-text">${pg.t}</div>`);
      box.appendChild(page);
      page.addEventListener('click', () => Speech.say(pg.t, { rate: 0.8 }));
      await ctx.say(pg.t, { rate: 0.8 });
      const next = h('button', 'next-btn pulse', i === act.pages.length - 1 ? '⭐' : '➜');
      next.type = 'button';
      box.appendChild(next);
      await tapOne([next], ctx);
    }
    box.innerHTML = '<div class="big-emoji pop-in">📖✨</div>';
    await ctx.say('The end!');
    await praise(ctx);
    ctx.hint('');
  };

  A.bubbles = async (act, ctx) => {
    const box = layout(ctx, 'bubbles');
    const focus = shuffle(act.focus || act.words);
    if (act.review) await ctx.say(pick(["Let's remember!", 'Do you remember these?', 'Warm up time!']));
    for (let r = 0; r < (act.rounds || 4); r++) {
      const target = focus[r % focus.length];
      const others = shuffle(act.words.filter((x) => x.en !== target.en)).slice(0, 2);
      const opts = shuffle([target].concat(others));
      box.innerHTML = '';
      const els = opts.map((w, i) => {
        const b = card(w, { cls: 'floater' });
        b.style.left = 8 + i * 31 + Math.random() * 6 + '%';
        b.style.animationDelay = -Math.random() * 2 + 's';
        box.appendChild(b);
        return b;
      });
      const prompt = act.mixed ? (target.say || where(target)) : fill(act.ask, target);
      box.appendChild(earButton(ctx, () => prompt));
      ctx.hint(target.zh);
      if (r === 0) await ctx.zh('泡泡飛出來了！把老師說的那一個戳破！', 2);
      await ctx.say(prompt);
      let miss = 0;
      for (;;) {
        const el = await tapOne(els, ctx);
        if (el.dataset.en === target.en) {
          el.classList.add('popped');
          Sfx.pop();
          break;
        }
        miss++;
        anim(el, 'shake');
        Sfx.boop();
        if (miss >= 2) {
          els.find((e) => e.dataset.en === target.en).classList.add('glow');
          await ctx.zh(`${target.en}，${rescueText(target)}`, 1);
        }
        await ctx.say(prompt);
      }
      await praise(ctx, cap(target.en) + '!');
    }
    ctx.hint('');
  };

  A.count = async (act, ctx) => {
    const box = layout(ctx, 'count');
    const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
    const grid = h('div', 'count-grid');
    const items = [];
    for (let i = 0; i < act.n; i++) {
      const b = h('button', 'count-item', act.item);
      b.type = 'button';
      grid.appendChild(b);
      items.push(b);
    }
    box.appendChild(grid);
    const counter = h('div', 'counter', '');
    box.appendChild(counter);
    ctx.hint('一個一個點，一起數');
    await ctx.say(`How many? Let's count! Touch them one by one.`);
    await ctx.zh('我們來數數！一個一個點，跟老師一起數。', 2);
    let k = 0;
    await ctx.w(new Promise((res) => {
      items.forEach((b) => b.addEventListener('click', () => {
        if (b.classList.contains('counted')) return;
        b.classList.add('counted');
        Sfx.pop();
        counter.textContent = k + 1;
        Speech.say(words[k], { rate: 1 });
        k++;
        if (k === act.n) setTimeout(res, 700);
      }));
    }));
    await ctx.say(`${cap(words[act.n - 1])}! ${cap(words[act.n - 1])}!`);
    await praise(ctx);
    ctx.hint('');
  };

  A.letter = async (act, ctx) => {
    const box = layout(ctx, 'letter');
    for (const L of act.letters) {
      box.innerHTML = '';
      const c = card(L, { big: true });
      c.classList.add('pop-in');
      box.appendChild(c);
      ctx.hint(`字母 ${L.letter}：唸名稱、發音、例字`);
      await ctx.say(`This is ${L.letter}. Big ${L.letter}, little ${L.letter.toLowerCase()}.`);
      await ctx.zh(`這是字母 ${L.letter}，聽聽看它的聲音。`, 3);
      const pic = card(L, { pic: true, label: L.word });
      pic.classList.add('pop-in');
      box.appendChild(pic);
      if (L.ends) await ctx.say(`${L.letter} says ${L.sound}, like in ${L.word}! ${L.word}!`, { rate: 0.75 });
      else await ctx.say(`${L.letter} says ${L.sound}, ${L.sound}. ${L.sound}, ${L.sound}, ${L.word}!`, { rate: 0.75 });
      await ctx.say(`Touch ${L.letter}!`);
      if (L === act.letters[0]) await ctx.zh('摸摸看這個字母！', 2);
      await tapOne([c], ctx);
      anim(c, 'bounce');
      await ctx.say(`${L.letter}! ${L.word}!`);
      confetti(ctx.root, 6);
    }
    ctx.hint('');
  };

  A.sound = async (act, ctx) => {
    const box = layout(ctx, 'sound');
    const pool = act.letters.filter((L) => !L.ends);
    if (pool.length < 2) return;
    const order = shuffle(pool);
    for (let r = 0; r < (act.rounds || 3); r++) {
      const T = order[r % order.length];
      const D = pick(pool.filter((x) => x !== T));
      box.innerHTML = '';
      const row = h('div', 'row');
      const opts = shuffle([T, D]);
      const els = opts.map((L) => { const c = card(L, { pic: true }); row.appendChild(c); return c; });
      box.appendChild(row);
      const q = `${T.sound}, ${T.sound}… Which one starts with ${T.sound}?`;
      box.prepend(earButton(ctx, () => q));
      ctx.hint(`哪一個是 ${T.letter} 的音開頭？`);
      if (r === 0) await ctx.zh('聽聽看開頭的聲音，是哪一個圖片？', 2);
      await ctx.say(q, { rate: 0.75 });
      let miss = 0;
      for (;;) {
        const el = await tapOne(els, ctx);
        if (el.dataset.en === T.en) break;
        miss++;
        anim(el, 'shake');
        await gentle(ctx);
        if (miss >= 1) els.find((e) => e.dataset.en === T.en).classList.add('glow');
      }
      await praise(ctx, `${T.sound}, ${T.sound}, ${T.word}!`);
    }
    ctx.hint('');
  };

  A.trace = async (act, ctx) => {
    for (const L of act.letters) {
      const box = layout(ctx, 'trace');
      const cv = h('canvas', 'trace-canvas');
      box.appendChild(cv);
      const done = h('button', 'done-btn', '✓');
      done.type = 'button';
      done.style.visibility = 'hidden';
      box.appendChild(done);
      const rect = box.getBoundingClientRect();
      const size = Math.min(rect.width * 0.9, rect.height * 0.78, 520);
      const dpr = window.devicePixelRatio || 1;
      cv.width = size * dpr; cv.height = size * dpr;
      cv.style.width = size + 'px'; cv.style.height = size + 'px';
      const g = cv.getContext('2d');
      g.scale(dpr, dpr);
      g.fillStyle = '#efe6f7';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${size * 0.8}px "Arial Rounded MT Bold", Arial, sans-serif`;
      g.fillText(L.letter, size / 2, size / 2 + size * 0.04);
      g.strokeStyle = '#ff6fa3'; g.lineWidth = size * 0.05; g.lineCap = 'round'; g.lineJoin = 'round';
      let drawing = false, lx = 0, ly = 0, len = 0;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', (e) => { drawing = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const [x, y] = pos(e);
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke();
        len += Math.hypot(x - lx, y - ly); lx = x; ly = y;
        if (len > size * 1.2) done.style.visibility = 'visible';
      });
      cv.addEventListener('pointerup', () => { drawing = false; });
      ctx.hint(`用手指描字母 ${L.letter}（畫完按 ✓）`);
      await ctx.say(`Let's draw ${L.letter}! Use your finger.`);
      await ctx.zh(`用手指沿著字母 ${L.letter} 畫畫看，畫完按綠色勾勾。`, 2);
      await tapOne([done], ctx);
      await praise(ctx, `Beautiful ${L.letter}!`);
    }
    ctx.hint('');
  };

  A.bye = async (act, ctx) => {
    const box = layout(ctx, 'bye');
    const st = h('div', 'sticker-reveal', ctx.sticker);
    box.appendChild(st);
    Sfx.cheer();
    confetti(ctx.root, 24);
    Teacher.setMood('jump');
    if (act.final) {
      await ctx.say(`Wow, ${ctx.name}! You finished ninety days! You are an English superstar!`);
      ctx.showCertificate();
    } else if (act.party) await ctx.say(`Party day! You get a special sticker! Hooray, ${ctx.name}!`);
    else await ctx.say(`You get a sticker! Great job today, ${ctx.name}!`);
    await ctx.zh(act.final ? '你完成九十天了！你是英文小超人！' : '你好棒！得到一張貼紙！', 2);
    Teacher.setMood('wave');
    await ctx.say(`Bye-bye, ${ctx.name}! See you tomorrow!`);
    await ctx.zh('掰掰！明天再一起玩喔！', 2);
    Teacher.setMood('idle');
  };

  window.Activities = A;
  window.ActUtil = { shuffle, pick, cap, np, where, fill, card, h, confetti };
})();
