/* Bunny English — 90-day curriculum (data-driven).
 * Works in the browser (window.Curriculum) and in Node (module.exports) so docs can be generated.
 */
(function (root) {
  'use strict';

  const W = (en, e, zh, extra) => Object.assign({ en, e, zh }, extra || {});

  // kind: action | noun | color | number | letter | review
  const UNITS = [
    {
      id: 1, kind: 'action', title: 'Hello & Actions', zh: '打招呼與動作',
      intro: 'Look! {say}',
      words: [
        W('clap', '👏', '拍手', { say: 'Clap your hands!' }),
        W('jump', '🦘', '跳', { say: 'Jump!' }),
        W('stand up', '🧍', '站起來', { say: 'Stand up!' }),
        W('sit down', '🪑', '坐下', { say: 'Sit down!' }),
        W('wave', '👋', '揮手', { say: 'Wave hello!' }),
      ],
      ask: '{say}',
      sentences: [{ t: 'Hello!', e: '👋' }, { t: 'Jump!', e: '🦘' }],
      chant: { title: 'Hello Chant', lines: ['Hello, hello, hello to you!', 'Clap, clap, clap! Jump, jump, too!', 'Stand up tall, and sit down small.', 'Wave, wave, wave! Hello to all!'] },
      story: [
        { e: '🐰👋', t: 'Hello! I am Lulu.' },
        { e: '🐰👏', t: 'Lulu can clap. Clap, clap!' },
        { e: '🐰🦘', t: 'Lulu can jump. Jump, jump!' },
        { e: '🐰🪑', t: 'Now Lulu sits down. Bye-bye!' },
      ],
      home: '邊示範邊說英文（Jump! Clap!），她跟著做就擊掌。熟悉後只說英文、不示範，看她能不能自己做。',
    },
    {
      id: 2, kind: 'action', title: 'Move Your Body', zh: '動一動',
      intro: 'Look! {say}',
      words: [
        W('walk', '🚶', '走路', { say: 'Walk, walk, walk.' }),
        W('run', '🏃', '跑', { say: 'Run, run, run!' }),
        W('stop', '✋', '停', { say: 'Stop!' }),
        W('turn around', '🔄', '轉一圈', { say: 'Turn around!' }),
        W('dance', '💃', '跳舞', { say: "Let's dance!" }),
      ],
      ask: '{say}',
      sentences: [{ t: 'Stop!', e: '✋' }, { t: "Let's dance!", e: '💃' }],
      chant: { title: 'Walk and Stop', lines: ['Walk, walk, walk, walk. Stop!', 'Run, run, run, run. Stop!', 'Turn around, turn around.', 'Dance, dance, dance. Hooray!'] },
      story: [
        { e: '🐰🚶', t: 'Lulu walks to the park.' },
        { e: '🐰🏃', t: 'Lulu runs. Run, run, run!' },
        { e: '✋🦆', t: 'Stop! A little duck!' },
        { e: '🐰💃🦆', t: 'Lulu and Duck dance. Hooray!' },
      ],
      home: '玩「紅綠燈」：大人說 Walk / Run / Stop，她照做；再角色互換，讓她當老師下指令。',
    },
    {
      id: 3, kind: 'color', title: 'Colors', zh: '顏色',
      intro: "Look! It's {en}. {En}!",
      words: [
        W('red', '', '紅色', { color: '#ef4444', np: 'red' }),
        W('blue', '', '藍色', { color: '#3b82f6', np: 'blue' }),
        W('yellow', '', '黃色', { color: '#facc15', np: 'yellow' }),
        W('green', '', '綠色', { color: '#22c55e', np: 'green' }),
        W('pink', '', '粉紅色', { color: '#f472b6', np: 'pink' }),
      ],
      ask: 'Touch {en}!',
      sentences: [{ t: "It's red!", e: '🍎' }, { t: "It's blue!", e: '🐳' }],
      chant: { title: 'Color Chant', lines: ['Red, red, red. Touch red!', 'Blue, blue, blue. Touch blue!', 'Yellow, green, and pink, too.', 'Colors, colors, I love you!'] },
      story: [
        { e: '🍎', t: 'Red, red. A red apple.' },
        { e: '🐳', t: 'Blue, blue. A blue whale.' },
        { e: '🍌', t: 'Yellow, yellow. A yellow banana.' },
        { e: '🐸', t: 'Green, green. A green frog. Ribbit!' },
        { e: '🌸', t: 'Pink, pink. A pink flower.' },
      ],
      home: '在家找顏色：說「Find something red!」讓她去拿紅色的東西來，拿對就說 Yes! It\'s red!',
    },
    {
      id: 4, kind: 'noun', title: 'Yummy Fruits', zh: '水果', play: 'feed',
      words: [
        W('apple', '🍎', '蘋果'),
        W('banana', '🍌', '香蕉'),
        W('orange', '🍊', '橘子'),
        W('grapes', '🍇', '葡萄', { np: 'grapes', plural: true }),
        W('strawberry', '🍓', '草莓'),
      ],
      want: 'I want {np}, please.',
      sentences: [{ t: 'I want an apple.', e: '🍎' }, { t: 'Apple, please!', e: '🍎' }],
      chant: { title: 'Fruit Chant', lines: ['Apple, apple, crunch, crunch, crunch!', 'Banana, banana, munch, munch, munch!', 'Orange and grapes, yummy, yum!', 'Strawberry, strawberry, in my tum!'] },
      story: [
        { e: '🐻', t: 'Bear is hungry.' },
        { e: '🐻🍎', t: 'Bear eats an apple. Crunch!' },
        { e: '🐻🍌', t: 'Bear eats a banana. Munch!' },
        { e: '🐻😊', t: 'Bear is happy. Yummy!' },
      ],
      home: '吃水果時問「Apple or banana?」，她用指的也可以；指了就幫她說出那個字。',
    },
    {
      id: 5, kind: 'noun', title: 'Animal Friends', zh: '動物',
      intro: "Look! It's {np}. The {en} says {sound}!",
      words: [
        W('cat', '🐱', '貓', { sound: 'meow' }),
        W('dog', '🐶', '狗', { sound: 'woof, woof' }),
        W('duck', '🦆', '鴨子', { sound: 'quack, quack' }),
        W('cow', '🐮', '牛', { sound: 'moo' }),
        W('bird', '🐦', '小鳥', { sound: 'tweet, tweet' }),
      ],
      ask: 'Who says {sound}?',
      sentences: [{ t: 'The cat says meow!', e: '🐱' }, { t: 'Hello, dog!', e: '🐶' }],
      chant: { title: 'Animal Sounds', lines: ['The cat says meow, meow, meow.', 'The dog says woof, woof, woof.', 'The duck says quack, the cow says moo.', 'The bird says tweet, tweet, tweet!'] },
      story: [
        { e: '🐱', t: 'The cat says meow. Hello, cat!' },
        { e: '🐶', t: 'The dog says woof. Hello, dog!' },
        { e: '🦆', t: 'The duck says quack. Hello, duck!' },
        { e: '🐱🐶🦆', t: "Let's play together!" },
      ],
      home: '看動物繪本或玩偶時問「Where\'s the dog?」讓她指；再問「What does the dog say?」',
    },
    {
      id: 6, kind: 'action', title: 'My Body', zh: '身體',
      intro: 'Look! {En}! {say}',
      words: [
        W('eyes', '👀', '眼睛', { say: 'Touch your eyes!', plural: true }),
        W('ears', '👂', '耳朵', { say: 'Touch your ears!', plural: true }),
        W('nose', '👃', '鼻子', { say: 'Touch your nose!' }),
        W('mouth', '👄', '嘴巴', { say: 'Touch your mouth!' }),
        W('hands', '🙌', '手', { say: 'Shake your hands!', plural: true }),
      ],
      ask: '{where}',
      sentences: [{ t: 'Touch your nose!', e: '👃' }, { t: 'I have two eyes.', e: '👀' }],
      chant: { title: 'My Body Chant', lines: ['Eyes, eyes, I can see!', 'Ears, ears, I can hear!', 'Nose, nose, sniff, sniff, sniff!', 'Mouth, mouth, yum, yum, yum!'] },
      story: [
        { e: '🐰👀', t: 'Lulu has two eyes. Blink, blink!' },
        { e: '🐰👂', t: 'Lulu has two long ears!' },
        { e: '🐰👃', t: 'Lulu has a little nose. Sniff, sniff!' },
        { e: '🐰🥕', t: 'Lulu has a mouth. Crunch! A carrot!' },
      ],
      home: '洗澡或穿衣時玩「Touch your nose!」，大人故意摸錯讓她糾正，最好笑也最記得住。',
    },
    // ---------------- Stage 2 ----------------
    {
      id: 7, kind: 'noun', title: 'My Family', zh: '家人',
      intro: 'This is {en}. {En}!',
      words: [
        W('mommy', '👩', '媽媽', { name: true }),
        W('daddy', '👨', '爸爸', { name: true }),
        W('baby', '👶', '寶寶', { name: true }),
        W('grandma', '👵', '奶奶/外婆', { name: true }),
        W('grandpa', '👴', '爺爺/外公', { name: true }),
      ],
      ask: "Where's {en}?",
      sentences: [{ t: 'I love you, mommy!', e: '👩' }, { t: 'I love you, daddy!', e: '👨' }],
      chant: { title: 'I Love You', lines: ['Mommy, mommy, I love you!', 'Daddy, daddy, I love you!', 'Grandma, grandpa, baby, too.', 'My family, I love you!'] },
      story: [
        { e: '🏠', t: 'This is my house.' },
        { e: '👩👨', t: 'This is mommy. This is daddy.' },
        { e: '👶', t: 'This is baby. Shh! Baby is sleeping.' },
        { e: '👵👴🤗', t: 'Grandma and grandpa! Big hug!' },
      ],
      home: '看家庭照片問「Who is it?」讓她指或說；睡前一起說「I love you, mommy / daddy.」',
    },
    {
      id: 8, kind: 'noun', title: 'My Toys', zh: '玩具', play: 'feed',
      words: [
        W('ball', '⚽', '球'),
        W('car', '🚗', '車子'),
        W('teddy bear', '🧸', '泰迪熊'),
        W('balloon', '🎈', '氣球'),
        W('blocks', '🧱', '積木', { np: 'blocks', plural: true }),
      ],
      want: 'I want {np}, please.',
      sentences: [{ t: 'I want the ball.', e: '⚽' }, { t: 'I like my teddy bear.', e: '🧸' }],
      chant: { title: 'Toy Chant', lines: ['Ball, ball, bounce, bounce, bounce!', 'Car, car, zoom, zoom, zoom!', 'Teddy bear, teddy bear, hug, hug, hug!', 'Balloon, balloon, up, up, up!'] },
      story: [
        { e: '🐰🧺', t: 'Lulu has a toy box.' },
        { e: '⚽', t: 'A ball! Bounce, bounce!' },
        { e: '🚗', t: 'A car! Zoom, zoom!' },
        { e: '🐰🧸', t: 'A teddy bear! Lulu hugs it. Good night!' },
      ],
      home: '收玩具時問「Ball or car?」讓她選一個先收；她說出英文就給她一個大擊掌。',
    },
    {
      id: 9, kind: 'noun', title: 'Snack Time: I want…', zh: '點心時間', play: 'feed',
      words: [
        W('cookie', '🍪', '餅乾'),
        W('milk', '🥛', '牛奶', { np: 'milk', mass: true }),
        W('juice', '🧃', '果汁', { np: 'juice', mass: true }),
        W('cake', '🍰', '蛋糕', { np: 'cake', mass: true }),
        W('ice cream', '🍦', '冰淇淋', { np: 'ice cream', mass: true }),
      ],
      want: 'I want {np}, please.',
      sentences: [{ t: 'I want a cookie, please.', e: '🍪' }, { t: 'Thank you!', e: '🙏' }],
      chant: { title: 'Please and Thank You', lines: ['Cookie, cookie, I want a cookie!', 'Milk, milk, I want milk!', 'Please, please, yes, please!', 'Thank you, thank you! Yummy, yum!'] },
      story: [
        { e: '🐼', t: 'Panda is hungry.' },
        { e: '🐼🍪', t: 'I want a cookie, please!' },
        { e: '🐼🥛', t: 'I want milk, please!' },
        { e: '🐼😊', t: 'Thank you! Yummy!' },
      ],
      home: '點心時間扮家家酒：大人示範「I want a cookie, please.」，她只要說 cookie 或 please 就給她（從單字慢慢長成句子）。',
    },
    {
      id: 10, kind: 'noun', title: "Where's the…?", zh: '在哪裡？',
      words: [
        W('box', '📦', '箱子'),
        W('bed', '🛏️', '床'),
        W('chair', '🪑', '椅子'),
        W('bag', '🎒', '書包'),
        W('cup', '🥤', '杯子'),
      ],
      spots: [
        { e: '📦', p: 'in the box', z: '箱子裡面' },
        { e: '🛏️', p: 'under the bed', z: '床底下' },
        { e: '🪑', p: 'on the chair', z: '椅子上面' },
        { e: '🎒', p: 'in the bag', z: '書包裡面' },
      ],
      findItems: 'prev', // hide words from earlier units
      sentences: [{ t: "Where's the cat?", e: '🐱' }, { t: 'Here it is!', e: '🎉' }],
      chant: { title: "Where's the Cat?", lines: ["Where's the cat? Where's the cat?", 'Is it in the box? No, no, no!', 'Is it under the bed? Yes, yes, yes!', 'Here it is! Here it is!'] },
      story: [
        { e: '🐰❓', t: "Where's my teddy bear?" },
        { e: '📦', t: 'Is it in the box? No!' },
        { e: '🪑', t: 'Is it on the chair? No!' },
        { e: '🛏️🧸', t: 'Is it under the bed? Yes! Here it is!' },
      ],
      home: '玩躲貓貓找玩具：把玩偶藏起來問「Where\'s teddy?」找到時一起大聲說「Here it is!」',
    },
    {
      id: 11, kind: 'action', title: 'Feelings', zh: '心情',
      intro: 'Look! {En}! {say}',
      words: [
        W('happy', '😊', '開心', { say: 'Show me happy!' }),
        W('sad', '😢', '難過', { say: 'Show me sad.' }),
        W('angry', '😠', '生氣', { say: 'Show me angry! Grr!' }),
        W('sleepy', '😴', '想睡', { say: 'Show me sleepy. Yawn!' }),
        W('scared', '😨', '害怕', { say: 'Show me scared! Oh no!' }),
      ],
      ask: 'Who is {en}?',
      sentences: [{ t: "I'm happy!", e: '😊' }, { t: "I'm sleepy.", e: '😴' }],
      chant: { title: 'Feelings Chant', lines: ['Happy, happy, smile, smile, smile!', 'Sad, sad, cry, cry, cry.', 'Angry, angry, grr, grr, grr!', 'Sleepy, sleepy, yawn… good night!'] },
      story: [
        { e: '🐰🎈😊', t: 'Lulu is happy. She has a balloon!' },
        { e: '🎈💨', t: 'Oh no! The balloon flies away.' },
        { e: '🐰😢', t: 'Lulu is sad.' },
        { e: '🐻🎈🐰', t: 'Bear brings the balloon. Lulu is happy again!' },
      ],
      home: '看繪本時問「Is she happy or sad?」；她有情緒時也幫她說出來：「You\'re angry. It\'s okay.」',
    },
    {
      id: 12, kind: 'number', title: 'Numbers 1–10', zh: '數字 1–10',
      words: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
        .map((en, i) => W(en, '', String(i + 1), { num: i + 1, np: en })),
      countItems: ['🍎', '⭐', '🐟', '🎈', '🦆', '🍪'],
      ask: 'Find {en}!',
      sentences: [{ t: 'One, two, three!', e: '🔢' }, { t: 'I am four!', e: '🎂' }],
      chant: { title: 'Counting Chant', lines: ['One, two, three, four, five,', 'I can count, I can count!', 'Six, seven, eight, nine, ten,', "Let's count again!"] },
      story: [
        { e: '⭐', t: 'One star.' },
        { e: '🐟🐟', t: 'Two fish.' },
        { e: '🦆🦆🦆', t: 'Three ducks. Quack, quack, quack!' },
        { e: '🎈🎈🎈🎈🎈', t: 'Five balloons! Pop!' },
      ],
      home: '上下樓梯一起數「One, two, three…」；吃葡萄時數數看有幾顆。',
    },
    // ---------------- Stage 3 ----------------
    {
      id: 13, kind: 'noun', title: 'Weather & Clothes', zh: '天氣與衣服',
      words: [
        W('sunny', '☀️', '晴天', { np: 'sunny', q: 'Which one is sunny?' }),
        W('rainy', '🌧️', '下雨', { np: 'rainy', q: 'Which one is rainy?' }),
        W('hat', '🧢', '帽子'),
        W('coat', '🧥', '外套'),
        W('umbrella', '☂️', '雨傘'),
      ],
      ask: '{where}',
      sentences: [{ t: "It's sunny! Put on your hat.", e: '☀️' }, { t: "It's rainy! I need an umbrella.", e: '☂️' }],
      chant: { title: 'Sunny and Rainy', lines: ['Sunny, sunny, put on your hat!', 'Rainy, rainy, where is my umbrella?', 'Cold, cold, put on your coat!', 'Sunny or rainy, I can play!'] },
      story: [
        { e: '☀️🐰🧢', t: "It's sunny. Lulu puts on her hat." },
        { e: '🌧️', t: "Oh! It's rainy now." },
        { e: '🐰☂️', t: 'Lulu opens her umbrella.' },
        { e: '🌈', t: 'Look! A rainbow!' },
      ],
      home: '出門前看窗外問「Is it sunny or rainy?」；穿外套時說「Put on your coat!」',
    },
    { id: 14, kind: 'letter', title: 'Letters A–F', zh: '字母 A–F', letters: 'ABCDEF' },
    { id: 15, kind: 'letter', title: 'Letters G–M', zh: '字母 G–M', letters: 'GHIJKLM' },
    { id: 16, kind: 'letter', title: 'Letters N–S', zh: '字母 N–S', letters: 'NOPQRS' },
    { id: 17, kind: 'letter', title: 'Letters T–Z', zh: '字母 T–Z', letters: 'TUVWXYZ' },
    {
      id: 18, kind: 'review', title: 'Big Review: My Day', zh: '總複習：我的一天',
      story: [
        { e: '🌅', t: 'Good morning! I wake up.' },
        { e: '🥛', t: 'I drink milk.' },
        { e: '🎒', t: 'I go to school.' },
        { e: '🏃', t: 'I run and play with my friends.' },
        { e: '🍎', t: 'I eat an apple. Yummy!' },
        { e: '🌙', t: 'Good night! I love you, mommy!' },
      ],
      home: '睡前一起回顧今天：「I ate an apple. I played with a ball.」她說單字就好，你幫她說完整句子。',
    },
  ];

  // Letter data: letter, simple sound for TTS, example word, emoji, chinese
  const LETTERS = {
    A: ['ah', 'apple', '🍎', '蘋果'], B: ['buh', 'ball', '⚽', '球'], C: ['kuh', 'cat', '🐱', '貓'],
    D: ['duh', 'dog', '🐶', '狗'], E: ['eh', 'egg', '🥚', '蛋'], F: ['fuh', 'fish', '🐟', '魚'],
    G: ['guh', 'goat', '🐐', '山羊'], H: ['huh', 'hat', '🧢', '帽子'], I: ['ih', 'insect', '🐛', '昆蟲'],
    J: ['juh', 'juice', '🧃', '果汁'], K: ['kuh', 'kite', '🪁', '風箏'], L: ['luh', 'lion', '🦁', '獅子'],
    M: ['mmm', 'milk', '🥛', '牛奶'], N: ['nnn', 'nose', '👃', '鼻子'], O: ['aw', 'octopus', '🐙', '章魚'],
    P: ['puh', 'panda', '🐼', '貓熊'], Q: ['kwuh', 'queen', '👸', '皇后'], R: ['ruh', 'rabbit', '🐰', '兔子'],
    S: ['sss', 'sun', '☀️', '太陽'], T: ['tuh', 'tiger', '🐯', '老虎'], U: ['uh', 'umbrella', '☂️', '雨傘'],
    V: ['vuh', 'van', '🚐', '廂型車'], W: ['wuh', 'water', '💧', '水'], X: ['ks', 'box', '📦', '箱子', true],
    Y: ['yuh', 'yo-yo', '🪀', '溜溜球'], Z: ['zzz', 'zebra', '🦓', '斑馬'],
  };
  const letterWord = (L) => {
    const [sound, word, e, zh, ends] = LETTERS[L];
    return { en: L, letter: L, sound, word, wz: zh, e, zh: `${L}（${zh} ${word}）`, ends: !!ends };
  };
  UNITS.forEach((u) => {
    if (u.kind !== 'letter') return;
    u.words = u.letters.split('').map(letterWord);
    u.ask = 'Pop the letter {en}!';
    const ls = u.letters.split('');
    u.chant = {
      title: 'ABC Chant',
      lines: [ls.join(', ') + '!', ...ls.map((L) => `${L} is for ${LETTERS[L][1]}. ${LETTERS[L][0]}, ${LETTERS[L][0]}, ${LETTERS[L][1]}!`)].slice(0, 5),
    };
    u.story = ls.map((L) => ({ e: `${L}${LETTERS[L][2]}`, t: `${L} is for ${LETTERS[L][1]}!`, z: `${L} 是 ${LETTERS[L][3]} 的 ${L}！` }));
    u.chant.zh = `這首在念字母 ${ls.join('、')}，還有它們的聲音和例字。`;
    u.home = `睡前用手指在她背上寫 ${ls.join('、')}，讓她猜；或在家找「${ls.map((L) => LETTERS[L][1]).join(', ')}」這些東西，說出開頭的音。`;
  });

  // ---------------- Chinese explanations (spoken on days 1–30) ----------------
  const ZH = {"Hello! I am Lulu.":"哈囉！我是 Lulu。","Lulu can clap. Clap, clap!":"Lulu 會拍手，拍拍拍！","Lulu can jump. Jump, jump!":"Lulu 會跳，跳跳跳！","Now Lulu sits down. Bye-bye!":"Lulu 坐下來了，掰掰！","Lulu walks to the park.":"Lulu 走路去公園。","Lulu runs. Run, run, run!":"Lulu 在跑步，跑跑跑！","Stop! A little duck!":"停！有一隻小鴨子！","Lulu and Duck dance. Hooray!":"Lulu 和小鴨子一起跳舞，好耶！","Red, red. A red apple.":"紅色，紅色的蘋果。","Blue, blue. A blue whale.":"藍色，藍色的鯨魚。","Yellow, yellow. A yellow banana.":"黃色，黃色的香蕉。","Green, green. A green frog. Ribbit!":"綠色，綠色的青蛙，呱呱！","Pink, pink. A pink flower.":"粉紅色，粉紅色的花。","Bear is hungry.":"熊熊肚子餓了。","Bear eats an apple. Crunch!":"熊熊吃蘋果，喀滋！","Bear eats a banana. Munch!":"熊熊吃香蕉，嚼嚼嚼！","Bear is happy. Yummy!":"熊熊好開心，好好吃！","The cat says meow. Hello, cat!":"貓咪喵喵叫，貓咪你好！","The dog says woof. Hello, dog!":"小狗汪汪叫，小狗你好！","The duck says quack. Hello, duck!":"鴨子呱呱叫，鴨子你好！","Let's play together!":"我們一起玩吧！","Lulu has two eyes. Blink, blink!":"Lulu 有兩個眼睛，眨眨眼！","Lulu has two long ears!":"Lulu 有兩隻長長的耳朵！","Lulu has a little nose. Sniff, sniff!":"Lulu 有一個小鼻子，聞聞聞！","Lulu has a mouth. Crunch! A carrot!":"Lulu 有一張嘴巴，喀滋！在吃紅蘿蔔！","This is my house.":"這是我的家。","This is mommy. This is daddy.":"這是媽媽，這是爸爸。","This is baby. Shh! Baby is sleeping.":"這是寶寶，噓！寶寶在睡覺。","Grandma and grandpa! Big hug!":"奶奶和爺爺！抱一個！","Lulu has a toy box.":"Lulu 有一個玩具箱。","A ball! Bounce, bounce!":"一顆球！彈彈彈！","A car! Zoom, zoom!":"一台車！咻咻咻！","A teddy bear! Lulu hugs it. Good night!":"一隻泰迪熊！Lulu 抱著它，晚安！","Panda is hungry.":"貓熊肚子餓了。","I want a cookie, please!":"我想要餅乾，請給我！","I want milk, please!":"我想要牛奶，請給我！","Thank you! Yummy!":"謝謝！好好吃！","Where's my teddy bear?":"我的泰迪熊在哪裡？","Is it in the box? No!":"在箱子裡嗎？沒有！","Is it on the chair? No!":"在椅子上嗎？沒有！","Is it under the bed? Yes! Here it is!":"在床底下嗎？有！找到了！","Lulu is happy. She has a balloon!":"Lulu 很開心，她有一顆氣球！","Oh no! The balloon flies away.":"喔不！氣球飛走了。","Lulu is sad.":"Lulu 好難過。","Bear brings the balloon. Lulu is happy again!":"熊熊把氣球拿回來，Lulu 又開心了！","One star.":"一顆星星。","Two fish.":"兩條魚。","Three ducks. Quack, quack, quack!":"三隻鴨子，呱呱呱！","Five balloons! Pop!":"五顆氣球！砰！","It's sunny. Lulu puts on her hat.":"出太陽了，Lulu 戴上帽子。","Oh! It's rainy now.":"喔！現在下雨了。","Lulu opens her umbrella.":"Lulu 打開雨傘。","Look! A rainbow!":"你看！有彩虹！","Good morning! I wake up.":"早安！我起床了。","I drink milk.":"我喝牛奶。","I go to school.":"我去上學。","I run and play with my friends.":"我和朋友一起跑跑玩玩。","I eat an apple. Yummy!":"我吃蘋果，好好吃！","Good night! I love you, mommy!":"晚安！媽媽我愛你！","Hello!":"哈囉！你好！","Jump!":"跳！","Stop!":"停！","Let's dance!":"我們來跳舞！","It's red!":"是紅色！","It's blue!":"是藍色！","I want an apple.":"我想要蘋果。","Apple, please!":"請給我蘋果！","The cat says meow!":"貓咪喵喵叫！","Hello, dog!":"小狗你好！","Touch your nose!":"摸摸你的鼻子！","I have two eyes.":"我有兩個眼睛。","I love you, mommy!":"媽媽我愛你！","I love you, daddy!":"爸爸我愛你！","I want the ball.":"我想要那顆球。","I like my teddy bear.":"我喜歡我的泰迪熊。","I want a cookie, please.":"我想要餅乾，請給我。","Thank you!":"謝謝！","Where's the cat?":"貓咪在哪裡？","Here it is!":"找到了！","I'm happy!":"我很開心！","I'm sleepy.":"我好想睡覺。","One, two, three!":"一、二、三！","I am four!":"我四歲！","It's sunny! Put on your hat.":"出太陽了！戴上你的帽子。","It's rainy! I need an umbrella.":"下雨了！我需要雨傘。"};
  const CHANT_ZH = {"Hello Chant":"這首兒歌在說：哈囉！拍拍手、跳一跳、站起來、坐下來、揮揮手。","Walk and Stop":"這首兒歌在說：走一走，停！跑一跑，停！轉一圈，跳跳舞！","Color Chant":"這首兒歌在說：紅色、藍色、黃色、綠色、粉紅色，摸摸看！","Fruit Chant":"這首兒歌在說：蘋果、香蕉、橘子、葡萄、草莓，好好吃！","Animal Sounds":"這首兒歌在說：貓咪喵喵叫、小狗汪汪叫、鴨子呱呱叫、牛哞哞叫、小鳥啾啾叫。","My Body Chant":"這首兒歌在說：眼睛會看、耳朵會聽、鼻子會聞、嘴巴會吃。","I Love You":"這首兒歌在說：媽媽、爸爸、爺爺、奶奶、寶寶，我愛你們！","Toy Chant":"這首兒歌在說：球彈彈彈、車子咻咻咻、泰迪熊抱抱、氣球飛高高。","Please and Thank You":"這首兒歌在說：我想要餅乾、我想要牛奶，請給我，謝謝你！","Where's the Cat?":"這首兒歌在說：貓咪在哪裡？在箱子裡嗎？不是！在床底下嗎？對！找到了！","Feelings Chant":"這首兒歌在說：開心笑一笑、難過哭哭、生氣吼吼吼、想睡覺打哈欠。","Counting Chant":"這首兒歌在數數：一、二、三，一直數到十，我會數數！","Sunny and Rainy":"這首兒歌在說：出太陽戴帽子，下雨撐雨傘，冷了穿外套。"};
  UNITS.forEach((u) => {
    (u.story || []).forEach((p) => { if (!p.z) p.z = ZH[p.t] || ''; });
    (u.sentences || []).forEach((x) => { if (!x.z) x.z = ZH[x.t] || ''; });
    if (u.chant && !u.chant.zh) u.chant.zh = CHANT_ZH[u.chant.title] || '';
  });

  // ---------------- lesson generator ----------------
  const unitById = (id) => UNITS.find((u) => u.id === id);
  const nounish = (u) => u && ['noun', 'color', 'action'].includes(u.kind);

  function genStd(u, d, stage, prev) {
    const w = u.words, A = [{ t: 'greet' }];
    const pu = prev[prev.length - 1];
    const sayItems = (ws) => ws.map((x) => ({ text: x.en, w: x }));
    const isAct = u.kind === 'action';
    if (d === 1) {
      if (pu) A.push({ t: 'bubbles', words: pu.words, rounds: 3, ask: pu.ask, review: true });
      A.push({ t: 'intro', words: w.slice(0, 3), tpl: u.intro });
      A.push(isAct ? { t: 'tpr', words: w.slice(0, 3), demo: true } : { t: 'tap', words: w.slice(0, 3), rounds: 3, n: 2, ask: u.ask });
      A.push({ t: 'chant', chant: u.chant });
    } else if (d === 2) {
      A.push({ t: 'intro', words: w.slice(3), tpl: u.intro, recap: w.slice(0, 3) });
      A.push({ t: 'tap', words: w, rounds: 4, n: 3, ask: u.ask });
      if (isAct) A.push({ t: 'tpr', words: w.slice(2), demo: stage === 1 });
      A.push({ t: 'say', items: sayItems(w.slice(0, 2)) });
    } else if (d === 3) {
      if (isAct) A.push({ t: 'tpr', words: w, demo: false });
      else A.push({ t: 'tap', words: w, rounds: 3, n: 3, ask: u.ask, noHint: true });
      A.push({ t: 'choice', pairs: [[w[0], w[1]], [w[2], w[3]]], say: true });
      if (u.play === 'feed') A.push({ t: 'feed', words: w, rounds: 3, want: u.want, say: stage >= 2 });
      A.push({ t: 'chant', chant: u.chant });
    } else if (d === 4) {
      A.push({ t: 'story', pages: u.story });
      if (u.kind === 'noun') {
        let items = w, spots = u.spots;
        if (u.findItems === 'prev') items = [unitById(5).words[0], unitById(8).words[0], unitById(8).words[2], unitById(5).words[2]];
        A.push({ t: 'find', words: items, rounds: 2, spots });
      } else {
        A.push(isAct ? { t: 'tpr', words: w.slice().reverse(), demo: false } : { t: 'tap', words: w, rounds: 4, n: 3, ask: u.ask, noHint: true });
      }
      A.push({ t: 'say', items: stage === 1 ? sayItems(w.slice(2, 4)) : u.sentences.map((s) => ({ text: s.t, e: s.e, z: s.z })) });
    } else {
      const pool = w.concat(...prev.map((p) => p.words.slice(0, 2)));
      A.push({ t: 'bubbles', words: pool, focus: w, rounds: 6, ask: u.ask });
      A.push({ t: 'choice', pairs: [[w[4], w[0]]], say: true });
      if (u.play === 'feed') A.push({ t: 'feed', words: w, rounds: 2, want: u.want, say: stage >= 2 });
      if (stage >= 2) A.push({ t: 'say', items: u.sentences.slice(0, 1).map((s) => ({ text: s.t, e: s.e, z: s.z })) });
      A.push({ t: 'chant', chant: u.chant });
    }
    A.push({ t: 'bye', party: d === 5 });
    return A;
  }

  function genNumber(u, d, stage, prev) {
    const w = u.words, A = [{ t: 'greet' }], items = u.countItems;
    const pu = prev[prev.length - 1];
    if (d === 1) {
      if (pu) A.push({ t: 'bubbles', words: pu.words, rounds: 3, ask: pu.ask, review: true });
      A.push({ t: 'intro', words: w.slice(0, 3), tpl: '{En}!' });
      A.push({ t: 'count', n: 3, item: items[0] });
      A.push({ t: 'chant', chant: u.chant });
    } else if (d === 2) {
      A.push({ t: 'intro', words: w.slice(3, 5), tpl: '{En}!', recap: w.slice(0, 3) });
      A.push({ t: 'count', n: 5, item: items[1] });
      A.push({ t: 'tap', words: w.slice(0, 5), rounds: 3, n: 3, ask: u.ask });
      A.push({ t: 'say', items: [{ text: 'One, two, three, four, five!', e: '🖐️', z: '一、二、三、四、五！' }] });
    } else if (d === 3) {
      A.push({ t: 'intro', words: w.slice(5, 8), tpl: '{En}!' });
      A.push({ t: 'count', n: 7, item: items[2] });
      A.push({ t: 'tap', words: w.slice(0, 8), rounds: 3, n: 3, ask: u.ask });
      A.push({ t: 'chant', chant: u.chant });
    } else if (d === 4) {
      A.push({ t: 'intro', words: w.slice(8), tpl: '{En}!' });
      A.push({ t: 'count', n: 10, item: items[3] });
      A.push({ t: 'story', pages: u.story });
      A.push({ t: 'say', items: [{ text: 'I am four!', e: '🎂', z: '我四歲！' }] });
    } else {
      A.push({ t: 'bubbles', words: w, rounds: 5, ask: u.ask });
      A.push({ t: 'count', n: 6, item: items[4] });
      A.push({ t: 'count', n: 9, item: items[5] });
      A.push({ t: 'chant', chant: u.chant });
    }
    A.push({ t: 'bye', party: d === 5 });
    return A;
  }

  function genLetter(u, d, stage, prev, ui) {
    const w = u.words, A = [{ t: 'greet' }];
    const groups = [w.slice(0, 2), w.slice(2, 4), w.slice(4)];
    const sofar = (k) => w.slice(0, Math.min(w.length, 2 * k + 2));
    // spiral review of an earlier vocabulary unit
    const reviewUnits = [3, 4, 5, 7, 8, 9, 13, 6];
    const ru = unitById(reviewUnits[(ui * 5 + d) % reviewUnits.length]);
    if (d <= 3) {
      if (d === 1) A.push({ t: 'bubbles', words: ru.words, rounds: 3, ask: ru.ask, review: true });
      A.push({ t: 'letter', letters: groups[d - 1] });
      A.push({ t: 'trace', letters: groups[d - 1] });
      if (d >= 2) A.push({ t: 'sound', letters: sofar(d - 1), rounds: 3 });
      if (d === 3) A.push({ t: 'say', items: groups[2].map((L) => ({ text: `${L.en} is for ${L.word}!`, e: L.e, z: `${L.en} 是 ${L.wz} 的 ${L.en}！` })) });
      if (d !== 2) A.push({ t: 'chant', chant: u.chant });
      if (d === 2) A.push({ t: 'tap', words: ru.words, rounds: 2, n: 3, ask: ru.ask, review: true });
    } else if (d === 4) {
      A.push({ t: 'story', pages: u.story });
      A.push({ t: 'sound', letters: w, rounds: 4 });
      A.push({ t: 'trace', letters: [w[w.length - 1], w[0]] });
      A.push({ t: 'say', items: [{ text: w.map((L) => L.en).join(', ') + '!', e: '🔤', z: '一起念字母！' }] });
    } else {
      A.push({ t: 'bubbles', words: w, rounds: 5, ask: u.ask });
      A.push({ t: 'sound', letters: w, rounds: 3 });
      A.push({ t: 'chant', chant: u.chant });
    }
    A.push({ t: 'bye', party: d === 5 });
    return A;
  }

  function genReview(u, d) {
    const groups = [[1, 3, 4], [5, 6, 7], [8, 9, 11], [12, 13, 14, 15, 16, 17], [3, 4, 5, 7, 8, 9, 11, 13]];
    const units = groups[d - 1].map(unitById);
    const vocab = units.filter(nounish);
    const pool = [].concat(...vocab.map((x) => x.words));
    const A = [{ t: 'greet' }];
    A.push({ t: 'bubbles', words: pool, rounds: 6, ask: '{where}', mixed: true });
    const v = vocab.length ? vocab : [unitById(4)];
    A.push({ t: 'choice', pairs: [[v[0].words[0], v[v.length - 1].words[1]]], say: true });
    if (d === 4) {
      const lw = [].concat(...units.filter((x) => x.kind === 'letter').map((x) => x.words));
      A.push({ t: 'sound', letters: lw, rounds: 4 });
    } else {
      const food = unitById(d % 2 ? 9 : 4);
      A.push({ t: 'feed', words: food.words, rounds: 2, want: food.want, say: true });
    }
    if (d === 3) A.push({ t: 'count', n: 8, item: '🍪' });
    A.push({ t: 'story', pages: d === 5 ? u.story : (vocab[0] || units[0]).story });
    A.push({ t: 'say', items: d === 5 ? [{ text: 'Good night! I love you!', e: '🌙', z: '晚安！我愛你！' }] : (vocab[0] || unitById(7)).sentences.map((s) => ({ text: s.t, e: s.e, z: s.z })) });
    A.push({ t: 'chant', chant: d === 5 ? unitById(1).chant : (vocab[vocab.length - 1] || units[0]).chant });
    A.push({ t: 'bye', party: true, final: d === 5 });
    return A;
  }

  function build() {
    const lessons = [];
    UNITS.forEach((u, ui) => {
      const prev = UNITS.slice(0, ui).filter(nounish).slice(-2);
      for (let d = 1; d <= 5; d++) {
        const day = ui * 5 + d;
        const stage = day <= 30 ? 1 : day <= 60 ? 2 : 3;
        let acts;
        if (u.kind === 'letter') acts = genLetter(u, d, stage, prev, ui);
        else if (u.kind === 'number') acts = genNumber(u, d, stage, prev);
        else if (u.kind === 'review') acts = genReview(u, d);
        else acts = genStd(u, d, stage, prev);
        lessons.push({ day, unit: u.id, d, stage, title: u.title, zh: u.zh, home: u.home, acts });
      }
    });
    return lessons;
  }

  const STAGES = {
    1: { en: 'Listen & Do', zh: '聽懂與動作', days: '1–30' },
    2: { en: 'Respond & Say', zh: '回應到開口', days: '31–60' },
    3: { en: 'Use & Letters', zh: '運用與字母聲音', days: '61–90' },
  };

  // 90 stickers, one per day
  const STICKERS = '🌟 🦄 🌈 🍓 🐣 🎀 🌸 🐶 🐱 🦋 🍭 🧁 🐰 🐼 🐨 🦊 🐯 🦁 🐸 🐵 🐧 🐳 🐬 🐠 🐞 🌻 🌷 🍀 🍉 🍒 🍑 🍦 🍩 🎈 🎁 🧸 🪁 🚂 🚀 ⛵ 🏰 🎠 🎡 👑 💎 🌙 ☀️ ⭐ 🍄 🌵 🐢 🦖 🐙 🦀 🐝 🐌 🦔 🐿️ 🦩 🦜 🐤 🐥 🐹 🐻 🐮 🐷 🐔 🦒 🐘 🦓 🦘 🎂 🍰 🍪 🥕 🌽 🍎 🍌 🍇 🥝 🍍 🎨 🎵 🎹 🥁 🧩 🪀 ⚽ 🏀 🛼'.split(' ');

  const Curriculum = { UNITS, LETTERS, STAGES, STICKERS, LESSONS: build(), unitById };
  if (typeof module !== 'undefined' && module.exports) module.exports = Curriculum;
  else root.Curriculum = Curriculum;
})(typeof window !== 'undefined' ? window : globalThis);
