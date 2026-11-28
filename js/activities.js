/* Activity players. Each is async (act, ctx) => void and never "fails" the child.
 *
 * Bilingual rule: English is always said first. Chinese follows via
 *   ctx.say(en, { zh, zmin })  -> Chinese spoken when the day's Chinese level >= zmin (default 4 = days 1–30)
 *   ctx.zh(text, min)          -> Chinese-only line (how to play / rescue)
 * Levels: 4 every sentence explained · 3 instructions + word meanings · 2 instructions + rescue · 1 rescue · 0 off
 * In quiz steps (tap the right one) the Chinese waits ~2.5 s so she first gets a chance to answer from English.
 */
(function () {
  'use strict';

  // ---------- helpers ----------
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const np = (w) => (w.np !== undefined ? w.np : w.name ? w.en : (/^[aeiou]/i.test(w.en) ? 'an ' : 'a ') + w.en);
  const the = (w) => (w.name || w.letter ? w.en : 'the ' + w.en);
  const where = (w) => w.q || (w.name ? `Where's ${w.en}?` : w.plural ? `Where are ${the(w)}?` : `Where's ${the(w)}?`);
  const zw = (w) => (w.letter ? `字母 ${w.letter}` : w.zh);
  const Z = (zh, zmin) => ({ zh, zmin });
  function fill(tpl, w) {
    return (tpl || '{where}')
      .replace(/\{En\}/g, cap(w.en)).replace(/\{en\}/g, w.en)
      .replace(/\{NP\}/g, cap(np(w))).replace(/\{np\}/g, np(w))
      .replace(/\{the\}/g, the(w)).replace(/\{where\}/g, where(w))
      .replace(/\{say\}/g, w.say || cap(w.en) + '!').replace(/\{sound\}/g, w.sound || '');
  }
  /** Chinese explanation of a quiz prompt */
  function zhAsk(w) {
    if (w.letter) return `字母 ${w.letter} 在哪裡？點點看！`;
    if (w.sound) return `誰會「${w.sound}」叫？是${w.zh}！點點看！`;
    return `${w.en} 是「${w.zh}」，點點看是哪一個！`;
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
  /** say an English question; on full-Chinese days, explain in Chinese if she hasn't tapped after a moment */
  async function askTap(ctx, els, en, zh, opts) {
    await ctx.say(en, opts);
    const p = tapOne(els, ctx);
    if (zh && ctx.zl >= 4) {
      const first = await ctx.w(Promise.race([p, wait(2500).then(() => null)]));
      if (first) return first;
      await ctx.zh(zh, 4);
    }
    return p;
  }
  function anim(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 700); }

  const PRAISE = [
    ['Great job, {name}!', '{name}你好棒！'], ['Yay! You did it!', '耶！你做到了！'], ['Super!', '超棒的！'],
    ['Wonderful!', '太厲害了！'], ['Good job!', '做得好！'], ['Wow, {name}! Amazing!', '哇，{name}好厲害！'],
    ['Yes! Well done!', '對了！很棒！'], ['Hooray!', '好耶！'],
  ];
  async function praise(ctx, extraEn, extraZh) {
    Sfx.ding();
    Teacher.flash('happy', 1300);
    confetti(ctx.root, 10);
    const [en, zh] = pick(PRAISE).map((t) => t.replace('{name}', ctx.name));
    // said as separate lines so each one can be a recorded clip
    await ctx.say(en, Z(zh));
    if (extraEn) await ctx.say(extraEn, Z(extraZh || ''));
  }
  const OOPS = [['Oops! Try again.', '喔喔，再試一次。'], ['Hmm, look again.', '嗯，再看一次。'], ['Almost! Try again.', '差一點點！再試試看。'], ["Let's try again!", '我們再試一次！']];
  async function gentle(ctx) {
    Sfx.boop();
    Teacher.flash('think', 1000);
    const [en, zh] = pick(OOPS);
    await ctx.say(en, Z(zh));
  }
  // Chinese meaning after she gets stuck (level >= 1)
  const rescue = (ctx, w) => ctx.zh(w.letter ? `是字母 ${w.letter} 喔！` : `${w.en}，就是「${w.zh}」喔！`, 1);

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

  // ---------- speaking drill: Lulu says it → she repeats it, several rounds; the tablet checks what it heard ----------
  const GOOD = [['Good!', '說對了！'], ['Yes!', '對了！'], ['Great!', '很棒！'], ['Perfect!', '完全正確！']];
  const ROUND_CUE = [null, ['Again!', '再一次！'], ['One more time!', '最後一次！'], ['Again!', '再一次！'], ['One more time!', '最後一次！']];

  /** one listening window → 'ok' | 'wrong' | 'silence' | 'skip' | 'unavailable' */
  async function listenOnce(ctx, ui, text) {
    ui.mic.classList.add('on');
    ui.heard.textContent = '';
    let res;
    if (ctx.recog && Recog.available) {
      const r = await ctx.w(Promise.race([Recog.listen(6000), ui.manual]));
      if (typeof r === 'string') res = r;
      else if (r.status === 'heard') {
        ui.heard.textContent = `聽到：「${r.alts[0]}」`;
        res = Recog.judge(text, r.alts) ? 'ok' : 'wrong';
      } else if (r.status === 'silence') res = 'silence';
      else res = null; // recogniser not usable → fall back to "did she make a sound"
    }
    if (!res) {
      const bar = ui.meter.querySelector('i');
      const v = await ctx.w(Promise.race([
        Mic.listen(5500, (lv) => { bar.style.width = Math.round(lv * 100) + '%'; }, () => ctx.aborted),
        ui.manual,
      ]));
      bar.style.width = '0';
      res = v === 'voice' ? 'ok' : v;
    }
    ui.mic.classList.remove('on');
    if (res === 'unavailable') {
      // no mic at all: the parent judges with the buttons
      ui.ok.classList.add('pulse');
      res = await ctx.w(ui.manual);
      ui.ok.classList.remove('pulse');
    }
    ui.resetManual();
    return res;
  }

  async function sayMoment(ctx, box, text, visual, zhMeaning) {
    text = cap(String(text).trim());
    const bare = text.replace(/[.!?。！？]+$/, '');
    const wrap = h('div', 'say-wrap');
    if (visual) wrap.appendChild(visual);
    const mic = h('button', 'mic', '🎤');
    mic.type = 'button';
    const meter = h('div', 'meter', '<i></i>');
    const heard = h('div', 'heard', '');
    const rounds = h('div', 'rounds', '');
    const tools = h('div', 'say-tools');
    const ok = h('button', 'small-btn', '✓ 說對了');
    const no = h('button', 'small-btn', '✗ 不太對');
    const skip = h('button', 'small-btn', '跳過 ▶');
    tools.append(ok, no, skip);
    wrap.append(mic, meter, rounds, heard, tools);
    box.appendChild(wrap);

    const ui = { mic, meter, heard, ok };
    const armManual = () => {
      ui.manual = new Promise((r) => { ok.onclick = () => r('ok'); no.onclick = () => r('wrong'); skip.onclick = () => r('skip'); });
    };
    ui.resetManual = armManual;
    armManual();

    const total = Math.max(1, ctx.repeats || 3);
    rounds.innerHTML = '<i></i>'.repeat(total);
    const dots = [...rounds.children];
    let passes = 0;
    for (let r = 0; r < total; r++) {
      dots.forEach((d, i) => d.classList.toggle('now', i === r));
      // 1) Lulu says it
      if (r === 0) {
        await ctx.say(text, { rate: 0.8, zh: zhMeaning ? `「${text}」的意思是「${zhMeaning}」。` : '', zmin: 3 });
        await ctx.say('Your turn! Say it.', Z('換你說說看！對著平板大聲說。', r === 0 ? 2 : 4));
      } else {
        const [cueEn, cueZh] = ROUND_CUE[r] || ROUND_CUE[1];
        await ctx.say(cueEn, Z(cueZh, 4));
        await ctx.say(text, { rate: 0.8 });
      }
      // 2) she repeats it, the tablet listens
      const res = await listenOnce(ctx, ui, text);
      if (res === 'skip') return false;
      const last = r === total - 1;
      if (res === 'ok') {
        passes++;
        dots[r].classList.add('pass');
        Sfx.ding();
        Teacher.flash('happy', 900);
        if (!last) { const [en, zh] = pick(GOOD); await ctx.say(en, Z(zh)); }
      } else if (res === 'wrong') {
        dots[r].classList.add('try');
        Sfx.boop();
        if (!last) await ctx.say('Almost! Listen.', Z('差一點點！再聽老師說一次。', 2));
      } else if (!last) {
        dots[r].classList.add('try');
        await ctx.say("Let's try again.", Z('沒關係，跟著老師說。', 2));
      }
    }
    // 3) always end on a happy note
    if (passes > 0) await praise(ctx, `${bare}!`, passes === total ? '每一次都說對了！' : '你說得很好！');
    else await ctx.say(`Good try! ${bare}.`, Z('有試就很棒！我們下次再練習。'));
    return passes > 0;
  }

  // ---------- activities ----------
  const A = {};

  A.greet = async (act, ctx) => {
    const box = layout(ctx, 'greet');
    Teacher.setMood('wave');
    box.appendChild(h('div', 'big-emoji wave-hand', '👋'));
    if (ctx.stage === 1) {
      await ctx.say(`Hello, ${ctx.name}! It's me, Lulu!`, Z(`哈囉 ${ctx.name}！是我，兔兔老師 Lulu！`, 3));
      if (ctx.day === 1) await ctx.zh('我們每天一起玩英文遊戲。老師先說英文，再說中文給你聽喔！', 2);
    } else {
      const [en, zh] = pick([[`Hello, ${ctx.name}!`, `哈囉 ${ctx.name}！`], [`Hi, ${ctx.name}! Nice to see you!`, `嗨 ${ctx.name}！很高興見到你！`], [`Good to see you, ${ctx.name}!`, `${ctx.name}，好高興看到你！`]]);
      await ctx.say(en, Z(zh, 3));
    }
    Teacher.setMood('idle');
    ctx.hint('問她今天心情如何，讓她點一個表情');
    await ctx.say('How are you today?', Z('你今天心情怎麼樣？', 2));
    box.innerHTML = '';
    const moods = [
      { e: '😊', en: 'happy', zh: '開心', reply: ["You're happy! Me too!", '你很開心！老師也很開心！'] },
      { e: '😴', en: 'sleepy', zh: '想睡覺', reply: ["You're sleepy? Let's wake up! Stretch, stretch!", '你想睡覺嗎？我們伸伸懶腰，醒過來！'] },
      { e: '😢', en: 'sad', zh: '難過', reply: ["Oh, you're sad. Here's a big hug!", '喔，你難過啊，老師抱抱你！'] },
    ];
    const row = h('div', 'row');
    const els = moods.map((m) => { const c = card(m, { label: m.en }); row.appendChild(c); return c; });
    box.appendChild(row);
    // introduce each face: English then Chinese meaning
    for (let i = 0; i < moods.length; i++) {
      anim(els[i], 'bounce');
      await ctx.say(cap(moods[i].en) + '?', Z(`${moods[i].en} 是「${moods[i].zh}」的意思。`, 3));
    }
    await ctx.zh('點一個表情告訴老師！', 2);
    const chosen = await tapOne(els, ctx);
    const m = moods[els.indexOf(chosen)];
    anim(chosen, 'bounce');
    if (m.en === 'sad') box.appendChild(h('div', 'big-emoji pop-in', '🤗'));
    Teacher.flash('happy');
    await ctx.say(m.reply[0], Z(m.reply[1], 3));
    if (ctx.stage >= 2 && Math.random() < 0.6) {
      box.innerHTML = '';
      await sayMoment(ctx, box, `I'm ${m.en}.`, card(m, { big: true }), `我很${m.zh}`);
    }
    const [en, zh] = pick([["Let's play!", '我們開始玩吧！'], ["Are you ready? Let's go!", '準備好了嗎？出發！'], ["Let's have fun!", '我們一起玩得開心！']]);
    await ctx.say(en, Z(zh, 3));
  };

  A.intro = async (act, ctx) => {
    const box = layout(ctx, 'intro');
    if (act.recap && act.recap.length) {
      const row = h('div', 'row small');
      act.recap.forEach((w) => row.appendChild(card(w)));
      box.appendChild(row);
      await ctx.say('Remember? ' + act.recap.map((w) => w.en).join(', ') + '!',
        Z('還記得嗎？' + act.recap.map((w) => `${w.en} 是${zw(w)}`).join('，') + '。', 3));
      box.innerHTML = '';
    }
    await ctx.zh('我們來認識新的英文！', 3);
    for (const w of act.words) {
      box.innerHTML = '';
      const c = card(w, { big: true, dots: !!w.num });
      c.classList.add('pop-in');
      box.appendChild(c);
      ctx.hint(w.zh);
      await ctx.say(fill(act.tpl || "Look! It's {np}. {En}!", w), Z(`你看！${w.en} 就是「${w.zh}」的意思。`, 3));
      await ctx.say(`${cap(w.en)}. Touch it!`, { rate: 0.75, zh: '用手指摸摸看！', zmin: w === act.words[0] ? 2 : 4 });
      const finger = h('div', 'finger', '👆');
      box.appendChild(finger);
      await tapOne([c], ctx);
      finger.remove();
      anim(c, 'bounce');
      Sfx.pop();
      await ctx.say(`${cap(w.en)}!`, { rate: 0.75, zh: `${w.zh}！`, zmin: 4 });
      if (w.num) { await countDots(c, w.num, ctx); }
      // every new word: Lulu says it, she repeats it (3 rounds, checked by the tablet)
      c.classList.remove('pop-in');
      await sayMoment(ctx, box, cap(w.en), c, zw(w));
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
      let el = await askTap(ctx, els, prompt, zhAsk(target));
      let miss = 0;
      while (el.dataset.en !== target.en) {
        miss++;
        anim(el, 'shake');
        await gentle(ctx);
        if (miss >= hintAfter) {
          els.find((e) => e.dataset.en === target.en).classList.add('glow');
          await ctx.say(`Here! ${cap(target.en)}!`, Z('在這裡！'));
          await rescue(ctx, target);
        } else await ctx.say(prompt, Z(zhAsk(target)));
        el = await tapOne(els, ctx);
      }
      anim(el, 'bounce');
      await praise(ctx, `${cap(target.en)}!`, `${zw(target)}！`);
    }
    ctx.hint('');
  };

  A.tpr = async (act, ctx) => {
    const box = layout(ctx, 'tpr');
    await ctx.zh(act.demo ? '站起來！跟著老師一起做動作，做完按綠色按鈕。' : '仔細聽英文，老師說什麼，你就做什麼動作！做完按綠色按鈕。', 2);
    for (const w of shuffle(act.words).slice(0, act.rounds || act.words.length)) {
      box.innerHTML = '';
      const c = card(w, { big: true });
      if (act.demo) c.classList.add('wiggle-loop');
      else c.classList.add('hidden-card');
      box.appendChild(c);
      if (!act.demo) box.appendChild(h('div', 'big-emoji listen', '👂'));
      ctx.hint(act.demo ? `${w.zh}（跟著做動作）` : `只聽英文做動作：${w.zh}`);
      Teacher.setMood(act.demo ? 'jump' : 'idle');
      if (act.demo) await ctx.say(`${w.say} Do it with me!`, Z(`${w.zh}！跟老師一起做！`, 3));
      else await ctx.say(`Listen! ${w.say}`);
      Teacher.setMood('idle');
      const done = h('button', 'done-btn', '✓ I did it!');
      done.type = 'button';
      const again = earButton(ctx, () => w.say);
      const tools = h('div', 'row');
      tools.append(again, done);
      box.appendChild(tools);
      // listen-only: give her a moment to act on the English first, then explain
      const doneP = tapOne([done], ctx);
      if (!act.demo && ctx.zl >= 4) {
        const first = await ctx.w(Promise.race([doneP, wait(3000).then(() => null)]));
        if (!first) await ctx.zh(`老師說「${w.zh}」，做做看！`, 4);
      }
      await doneP;
      if (!act.demo) { c.classList.remove('hidden-card'); c.classList.add('pop-in'); box.querySelector('.listen')?.remove(); }
      await praise(ctx, w.say, `${w.zh}！`);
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
      await ctx.say(q, Z(`${pair[0].en} 是${zw(pair[0])}，${pair[1].en} 是${zw(pair[1])}。`, 4));
      await ctx.zh('你喜歡哪一個？選一個！', 2);
      const el = await tapOne(els, ctx);
      const w = pair[els.indexOf(el)];
      els.forEach((e) => { if (e !== el) e.classList.add('dim'); });
      anim(el, 'bounce');
      Sfx.ding();
      Teacher.flash('happy');
      await ctx.say(`${cap(w.en)}! Good choice!`, Z(`你選了${zw(w)}！選得好！`));
      if (act.say) {
        box.innerHTML = '';
        const want = ctx.stage >= 3 && !w.letter && !w.num && !w.say && !w.q && !w.name;
        await sayMoment(ctx, box, want ? `I want ${np(w)}.` : cap(w.en), card(w, { big: true }), want ? `我想要${w.zh}` : zw(w));
      }
    }
    ctx.hint('');
  };

  A.say = async (act, ctx) => {
    const box = layout(ctx, 'say');
    if (ctx.stage === 1) ctx.hint('開口時間：不說也沒關係，聽就是學習（沉默期）');
    else ctx.hint('鼓勵她跟著說，說任何聲音都算');
    await ctx.zh('開口時間！老師說完，換你跟著說。', 2);
    for (const it of act.items) {
      box.innerHTML = '';
      const vis = it.w ? card(it.w, { big: true }) : h('div', 'big-emoji', it.e || '💬');
      await sayMoment(ctx, box, it.text, vis, it.w ? zw(it.w) : it.z);
    }
    ctx.hint('');
  };

  A.feed = async (act, ctx) => {
    const box = layout(ctx, 'feed');
    const friend = pick([{ e: '🐻', n: 'Bear', zh: '熊熊' }, { e: '🐼', n: 'Panda', zh: '貓熊' }, { e: '🐵', n: 'Monkey', zh: '小猴子' }, { e: '🐷', n: 'Piggy', zh: '小豬' }]);
    const order = shuffle(act.words);
    const fsay = (t, zh) => ctx.say(t, { pitch: 1.6, rate: 0.9, friend: true, zh });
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
        await ctx.say(`This is ${friend.n}. ${friend.n} is hungry!`, Z(`這是${friend.zh}，${friend.zh}肚子餓了！`, 3));
        await ctx.zh(`聽聽看${friend.zh}想要什麼，點一下拿給牠。`, 2);
      }
      const want = fill(act.want || 'I want {np}, please.', target);
      f.querySelector('.speech').textContent = target.e;
      anim(f, 'bounce');
      ctx.hint(`扮家家酒：朋友想要 ${target.zh}`);
      let el = await askTap(ctx, els, want, `${friend.zh}說：「我想要${target.zh}，請給我。」`, { pitch: 1.6, rate: 0.9, friend: true });
      while (el.dataset.en !== target.en) {
        anim(el, 'shake');
        Sfx.boop();
        await fsay(`No, thank you. ${want}`, '不是這個喔，謝謝。');
        els.find((e) => e.dataset.en === target.en).classList.add('glow');
        await ctx.zh(`牠想要的是 ${target.en}，就是「${target.zh}」喔！`, 1);
        el = await tapOne(els, ctx);
      }
      el.classList.add('fly-to-friend');
      Sfx.munch();
      await wait(500);
      const [ten, tzh] = pick([['Thank you! Yummy!', '謝謝！好好吃！'], ['Yum, yum! Thank you!', '嗯嗯好吃！謝謝你！'], ['Thank you so much!', '非常謝謝你！']]);
      await fsay(ten, tzh);
      Sfx.ding();
      confetti(ctx.root, 8);
      if (act.say) {
        box.innerHTML = '';
        ctx.hint('換她說：I want ..., please.');
        await ctx.say(`Now you, ${ctx.name}!`, Z(`現在換 ${ctx.name} 說！`, 2));
        await sayMoment(ctx, box, want, card(target, { big: true }), `我想要${target.zh}，請給我`);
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
      await ctx.say(q, Z(`${target.zh}在哪裡呢？`));
      for (;;) {
        const el = await tapOne(els.filter((e) => !e.classList.contains('open')), ctx);
        const i = els.indexOf(el);
        el.classList.add('open');
        if (i === hideAt) {
          el.querySelector('.hid').textContent = target.e;
          Sfx.cheer();
          const p = spots[i].p;
          await ctx.say(p ? `Here it is! ${cap(the(target))} is ${p}!` : `Here it is! ${cap(the(target))}!`,
            Z(p ? `找到了！${target.zh}在${spots[i].z}！` : `找到了！是${target.zh}！`));
          break;
        }
        el.querySelector('.hid').textContent = '💨';
        const [en, zh] = pick([['No, not here!', '不在這裡！'], ['Hmm, not here.', '嗯，這裡沒有。'], ['Nope! Where is it?', '沒有耶！在哪裡呢？']]);
        await ctx.say(en, Z(zh));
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
      if (pass === 0) await ctx.say("Let's chant! Listen.", Z('兒歌時間！先聽老師念，可以按拍手按鈕。', 2));
      else await ctx.say(`Your turn! Chant with me, ${ctx.name}! Clap, clap!`, Z('換你一起念，跟著拍手！', 2));
      for (const d of lines) {
        d.classList.add('now');
        Teacher.setMood('jump');
        await ctx.say(d.textContent, { rate: 0.8 });
        d.classList.remove('now');
        d.classList.add('sung');
      }
      Teacher.setMood('idle');
      lines.forEach((d) => d.classList.remove('sung'));
      if (pass === 0 && ch.zh) await ctx.zh(ch.zh, 4); // explain the whole chant once, keeps the rhythm intact
    }
    await praise(ctx);
    ctx.hint('');
  };

  A.story = async (act, ctx) => {
    const box = layout(ctx, 'story');
    ctx.hint('故事時間：讓她自己按箭頭翻頁');
    await ctx.say('Story time!', Z('故事時間！聽完一頁，按箭頭翻到下一頁。', 2));
    for (let i = 0; i < act.pages.length; i++) {
      const pg = act.pages[i];
      box.innerHTML = '';
      const page = h('div', 'page pop-in', `<div class="scene">${pg.e}</div><div class="page-text">${pg.t}</div>`);
      box.appendChild(page);
      page.addEventListener('click', () => Speech.say(pg.t, { rate: 0.8 }));
      await ctx.say(pg.t, { rate: 0.8, zh: pg.z });
      const next = h('button', 'next-btn pulse', i === act.pages.length - 1 ? '⭐' : '➜');
      next.type = 'button';
      box.appendChild(next);
      await tapOne([next], ctx);
    }
    box.innerHTML = '<div class="big-emoji pop-in">📖✨</div>';
    await ctx.say('The end!', Z('故事說完了！'));
    await praise(ctx);
    ctx.hint('');
  };

  A.bubbles = async (act, ctx) => {
    const box = layout(ctx, 'bubbles');
    const focus = shuffle(act.focus || act.words);
    if (act.review) {
      const [en, zh] = pick([["Let's remember!", '我們來複習！'], ['Do you remember these?', '你還記得這些嗎？'], ['Warm up time!', '暖身時間！']]);
      await ctx.say(en, Z(zh, 3));
    }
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
      let el = await askTap(ctx, els, prompt, zhAsk(target));
      let miss = 0;
      while (el.dataset.en !== target.en) {
        miss++;
        anim(el, 'shake');
        Sfx.boop();
        if (miss >= 2) {
          els.find((e) => e.dataset.en === target.en).classList.add('glow');
          await rescue(ctx, target);
        }
        await ctx.say(prompt, Z(zhAsk(target)));
        el = await tapOne(els, ctx);
      }
      el.classList.add('popped');
      Sfx.pop();
      await praise(ctx, cap(target.en) + '!', `${zw(target)}！`);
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
    await ctx.say(`How many? Let's count! Touch them one by one.`, Z('有幾個呢？我們來數數！一個一個點，跟老師一起用英文數。', 2));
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
    await ctx.say(`${cap(words[act.n - 1])}! ${cap(words[act.n - 1])}!`, Z(`${words[act.n - 1]} 就是 ${act.n}，一共 ${act.n} 個！`, 3));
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
      await ctx.say(`This is ${L.letter}. Big ${L.letter}, little ${L.letter.toLowerCase()}.`, Z(`這是字母 ${L.letter}，大寫 ${L.letter}，小寫 ${L.letter.toLowerCase()}。`, 3));
      const pic = card(L, { pic: true, label: L.word });
      pic.classList.add('pop-in');
      box.appendChild(pic);
      if (L.ends) await ctx.say(`${L.letter} says ${L.sound}, like in ${L.word}! ${L.word}!`, { rate: 0.75, zh: `${L.word} 是${L.wz}，最後的聲音就是 ${L.letter}。`, zmin: 3 });
      else await ctx.say(`${L.letter} says ${L.sound}, ${L.sound}. ${L.sound}, ${L.sound}, ${L.word}!`, { rate: 0.75, zh: `${L.word} 是${L.wz}，開頭的聲音就是 ${L.letter}。`, zmin: 3 });
      await ctx.say(`Touch ${L.letter}!`, { zh: `摸摸看字母 ${L.letter}！`, zmin: L === act.letters[0] ? 2 : 4 });
      await tapOne([c], ctx);
      anim(c, 'bounce');
      await ctx.say(`${L.letter}! ${L.word}!`, Z(`${L.letter}！${L.wz}！`));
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
      let el = await askTap(ctx, els, q, `哪一個的開頭聲音是 ${T.letter}？`, { rate: 0.75 });
      while (el.dataset.en !== T.en) {
        anim(el, 'shake');
        await gentle(ctx);
        els.find((e) => e.dataset.en === T.en).classList.add('glow');
        el = await tapOne(els, ctx);
      }
      await praise(ctx, `${T.sound}, ${T.sound}, ${T.word}!`, `${T.word} 是${T.wz}！`);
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
      await ctx.say(`Let's draw ${L.letter}! Use your finger.`, Z(`用手指沿著字母 ${L.letter} 畫畫看，畫完按綠色勾勾。`, 2));
      await tapOne([done], ctx);
      await praise(ctx, `Beautiful ${L.letter}!`, `${L.letter} 畫得好漂亮！`);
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
      await ctx.say(`Wow, ${ctx.name}! You finished ninety days! You are an English superstar!`, Z('哇！你完成九十天了！你是英文小超人！', 1));
      ctx.showCertificate();
    } else if (act.party) await ctx.say(`Party day! You get a special sticker! Hooray, ${ctx.name}!`, Z('今天是派對日！你得到一張特別的貼紙！好耶！', 2));
    else await ctx.say(`You get a sticker! Great job today, ${ctx.name}!`, Z('你得到一張貼紙！今天表現得好棒！', 2));
    Teacher.setMood('wave');
    await ctx.say(`Bye-bye, ${ctx.name}! See you tomorrow!`, Z(`掰掰 ${ctx.name}！明天再一起玩喔！`, 2));
    Teacher.setMood('idle');
  };

  window.Activities = A;
  window.ActUtil = { shuffle, pick, cap, np, where, fill, card, h, confetti };
})();
