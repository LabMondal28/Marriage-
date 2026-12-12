'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Personalised greeting (?guest=Name) ---------- */
const guest = (new URLSearchParams(location.search).get('guest') || '').trim().slice(0, 40);
if (guest) {
  const g = $('#greet');
  g.textContent = 'Dear ' + guest;
  g.hidden = false;
  const nameInput = $('#rsvpForm [name=name]');
  if (nameInput) nameInput.value = guest;
}

/* ---------- Envelope intro ---------- */
const intro = $('#intro'), envelope = $('#envelope');
let opened = false;
$('#openBtn').addEventListener('click', () => {
  if (opened) return;
  opened = true;
  envelope.classList.add('open');
  // start music a moment later so the envelope animation never competes with audio loading
  setTimeout(() => Music.start(), 900);
  setTimeout(() => {
    intro.classList.add('hide');
    document.body.classList.remove('locked');
    startPetals();
    window.scrollTo(0, 0);
  }, reduceMotion ? 300 : 2600);
});

/* ---------- Countdown (to the wedding, 20 Jan 2027, evening ~6:00 PM IST) ---------- */
const target = new Date('2027-01-20T18:00:00+05:30').getTime();
const pad = n => String(n).padStart(2, '0');
function tick() {
  const s = Math.floor(Math.max(0, target - Date.now()) / 1000);
  $('#cd-d').textContent = pad(Math.floor(s / 86400));
  $('#cd-h').textContent = pad(Math.floor(s % 86400 / 3600));
  $('#cd-m').textContent = pad(Math.floor(s % 3600 / 60));
  $('#cd-s').textContent = pad(s % 60);
}
tick(); setInterval(tick, 1000);

/* ---------- Scroll reveal with stagger ---------- */
['.rituals .ritual', '.gallery .g', '.families .card', '.couple > *', '.hero-grid > *'].forEach(sel =>
  $$(sel).forEach((el, i) => { el.style.transitionDelay = (i % 4) * 0.14 + 's'; }));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .15 });
$$('.reveal').forEach(el => io.observe(el));

/* ---------- Progress bar, active nav, parallax ---------- */
const progress = $('#progress');
const links = $$('.nav a');
const sections = links.map(a => $(a.getAttribute('href')));
const par = $$('[data-parallax]');
let ticking = false;
function onScroll() {
  const h = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
  let cur = 0;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
  links.forEach((a, i) => a.classList.toggle('active', i === cur));
  if (!reduceMotion) par.forEach(el => {
    const box = el.parentElement.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const lim = box.height * (el.closest('.hero-photo') ? .05 : .12);
    const off = Math.max(-lim, Math.min(lim, (box.top + box.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax)));
    el.style.transform = el.closest('.hero-photo') ? `translate3d(0,${off}px,0) scale(1.12)` : `translate3d(0,${off}px,0)`;
  });
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* ---------- Calendar (.ics with every event) ---------- */
// [name, start, end, allDay, venue?]  (times in UTC; IST = UTC+5:30)
const events = [
  ['Narayan Puja (Groom side)', '20270116T033000Z', '20270116T053000Z'],
  ['Marwa Sthapna & Pujan (Groom side)', '20270116T060000Z', '20270116T080000Z'],
  ['Mati Mathkor (Groom side)', '20270116T100000Z', '20270116T113000Z'],
  ['Grithdhari (Groom side)', '20270116T113000Z', '20270116T130000Z'],
  ['Briddhi (Bride side)', '20270120', '20270121', true],
  ['Haldi (Bride side)', '20270120', '20270121', true],
  ['Wedding Ceremony & Reception', '20270120T123000Z', '20270120T173000Z', false, true]
];
$('#calBtn').addEventListener('click', e => {
  e.preventDefault();
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lab and Antara//EN'];
  events.forEach(([name, s, en, allDay, venue], i) => {
    ics.push('BEGIN:VEVENT', `UID:wedding-${i}@lab-antara`, 'DTSTAMP:20261212T000000Z',
      allDay ? `DTSTART;VALUE=DATE:${s}` : `DTSTART:${s}`,
      allDay ? `DTEND;VALUE=DATE:${en}` : `DTEND:${en}`,
      `SUMMARY:${name} - Lab & Antara`);
    if (venue) ics.push('LOCATION:Pranranjan Bhaban\\, Caltex More\\, Contai\\, West Bengal');
    ics.push('END:VEVENT');
  });
  ics.push('END:VCALENDAR');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics.join('\r\n')], { type: 'text/calendar' }));
  a.download = 'Lab-Antara-Wedding.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

/* ---------- RSVP -> WhatsApp ---------- */
$('#rsvpForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const text = `Hello! RSVP for Lab & Antara's wedding\nName: ${f.get('name')}\nGuests: ${f.get('guests')}\nStatus: ${f.get('attend')}` +
    (f.get('msg') ? `\nMessage: ${f.get('msg')}` : '');
  window.open(`https://wa.me/918777075404?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
});

/* ---------- Share invitation / location ---------- */
const venueText = 'Pranranjan Bhaban, Caltex More, Contai, West Bengal';
$('#shareLoc').href = 'https://wa.me/?text=' + encodeURIComponent('Wedding venue: ' + venueText + '\nhttps://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venueText));
$('#shareBtn').addEventListener('click', async () => {
  const data = { title: 'Lab & Antara - Wedding Invitation', text: 'You are warmly invited to the wedding of Lab & Antara, 16 & 20 January 2027.', url: location.href.split('?')[0] };
  if (navigator.share) { try { await navigator.share(data); } catch (_) {} }
  else window.open('https://wa.me/?text=' + encodeURIComponent(data.text + ' ' + data.url), '_blank', 'noopener');
});

/* ---------- Gallery lightbox ---------- */
const lb = $('#lightbox'), lbImg = $('img', lb);
const shots = $$('.g');
let cur = 0;
function show(i) {
  cur = (i + shots.length) % shots.length;
  lbImg.src = shots[cur].dataset.src;
  lbImg.alt = $('img', shots[cur]).alt;
}
shots.forEach((b, i) => b.addEventListener('click', () => { show(i); lb.hidden = false; }));
$('.x', lb).addEventListener('click', () => { lb.hidden = true; });
$('.pv', lb).addEventListener('click', () => show(cur - 1));
$('.nx', lb).addEventListener('click', () => show(cur + 1));
lb.addEventListener('click', e => { if (e.target === lb) lb.hidden = true; });
addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') lb.hidden = true;
  if (e.key === 'ArrowLeft') show(cur - 1);
  if (e.key === 'ArrowRight') show(cur + 1);
});

/* ---------- Falling petals ---------- */
function startPetals() {
  if (reduceMotion) return;
  const c = $('#petals'), x = c.getContext('2d');
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const colors = ['#d4af37', '#f3dc8a', '#e8a0a8', '#fff3c4'];
  const mk = rand => ({ x: Math.random() * c.width, y: rand ? Math.random() * c.height : -20,
    r: 4 + Math.random() * 6, vy: .5 + Math.random() * 1, vx: (Math.random() - .5) * .6,
    a: Math.random() * 6, va: (Math.random() - .5) * .04, col: colors[Math.random() * 4 | 0] });
  const ps = Array.from({ length: 26 }, () => mk(true));
  (function loop() {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach((p, i) => {
      p.y += p.vy; p.x += p.vx + Math.sin(p.y / 40) * .4; p.a += p.va;
      if (p.y > c.height + 20) ps[i] = mk(false);
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = .6; x.fillStyle = p.col;
      x.beginPath(); x.ellipse(0, 0, p.r, p.r / 2, 0, 0, 6.3); x.fill(); x.restore();
    });
    requestAnimationFrame(loop);
  })();
}

/* ---------- Music ----------
   Plays music.mp3 if you add one next to index.html.
   Otherwise a generated shehnai-style raga (Bhupali) with tanpura drone is used. */
const Music = (() => {
  const btn = $('#musicBtn'), el = $('#bgm');
  let mode = null, on = false, ctx, master, timer, queue = [], qi = 0;

  function setUI(v) { on = v; btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', String(v)); }

  // Bhupali (Sa Re Ga Pa Dha) with Sa = D
  const BASE = 293.66;
  const N = { S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3, S2: 2, R2: 9 / 4, G2: 5 / 2, D_: 5 / 6, P_: 3 / 4 };
  const A = [['G', 1], ['R', .5], ['S', .5], ['R', 1], ['G', 1], ['P', 2], ['G', 1], ['R', .5], ['S', .5], ['D_', 1], ['S', 3]];
  const B = [['P', 1], ['D', 1], ['S2', 2], ['D', 1], ['P', 1], ['G', 2], ['P', .5], ['G', .5], ['R', 1], ['S', 3]];
  const C = [['S2', 1], ['D', .5], ['P', .5], ['G', 1], ['P', 1], ['D', 1], ['S2', 1], ['R2', 2], ['S2', 1], ['D', 1], ['P', 2], ['G', 1], ['R', .5], ['S', .5], ['S', 3]];
  const BEAT = .85;
  const song = [].concat(A, [['-', 1]], B, [['-', 1]], C, [['-', 1]], B, [['-', 2]]);

  function impulse(c, secs = 3) {
    const len = c.sampleRate * secs, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5); }
    return b;
  }

  function buildSynth() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    const verb = ctx.createConvolver(); verb.buffer = impulse(ctx);
    const wet = ctx.createGain(); wet.gain.value = .45;
    master.connect(comp); master.connect(verb); verb.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    // Tanpura-like drone: Sa, Pa, Sa'
    [[146.83 / 2, .16], [146.83 * 1.5 / 2, .11], [146.83, .1], [146.83, .08]].forEach(([f, g], i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = i * 4 - 4;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      const gn = ctx.createGain(); gn.gain.value = g;
      const lfo = ctx.createOscillator(); lfo.frequency.value = .18 + i * .07;
      const lg = ctx.createGain(); lg.gain.value = g * .5;
      lfo.connect(lg); lg.connect(gn.gain);
      o.connect(lp); lp.connect(gn); gn.connect(master); o.start(); lfo.start();
    });
    queue = []; let t = 0;
    song.forEach(([n, beats]) => { if (n !== '-') queue.push({ f: BASE * N[n], t, d: beats * BEAT }); t += beats * BEAT; });
    queue.total = t;
  }

  function reed(f0, f1, t, d) {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(.55, t + .09);
    out.gain.setValueAtTime(.5, t + Math.max(.1, d - .18));
    out.gain.linearRampToValueAtTime(0, t + d + .12);
    const formants = [[950, 3, .9], [2300, 5, .6], [3600, 6, .25]];
    const sum = ctx.createGain(); sum.gain.value = .55;
    formants.forEach(([fr, q, g]) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q;
      const gg = ctx.createGain(); gg.gain.value = g; bp.connect(gg); gg.connect(sum);
      sum.__in = (sum.__in || []).concat(bp);
    });
    ['sawtooth', 'square'].forEach((type, k) => {
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f1, t + Math.min(.14, d * .4));
      o.detune.value = k ? 7 : -3;
      const vib = ctx.createOscillator(); vib.frequency.value = 5.4;
      const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f1 * .008, t + Math.min(.6, d));
      vib.connect(vg); vg.connect(o.frequency);
      const og = ctx.createGain(); og.gain.value = k ? .35 : .65;
      o.connect(og); sum.__in.forEach(bp => og.connect(bp));
      o.start(t); vib.start(t); o.stop(t + d + .2); vib.stop(t + d + .2);
    });
    sum.connect(out); out.connect(master);
  }

  // Absolute-time scheduler using a moving cursor
  let cycleStart = 0;
  function pump() {
    while (true) {
      const n = queue[qi];
      const when = cycleStart + n.t;
      if (when > ctx.currentTime + 2.5) break;
      const prev = queue[(qi + queue.length - 1) % queue.length];
      reed(qi === 0 ? n.f : prev.f, n.f, Math.max(when, ctx.currentTime + .02), n.d);
      qi++;
      if (qi >= queue.length) { qi = 0; cycleStart += queue.total + 2; }
    }
  }

  async function startSynth() {
    if (!ctx) buildSynth();
    await ctx.resume();
    mode = 'synth';
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(.5, ctx.currentTime + 2);
    qi = 0; cycleStart = ctx.currentTime + 1.5;
    clearInterval(timer); timer = setInterval(pump, 500); pump();
    setUI(true);
  }

  function stop() {
    if (mode === 'file') el.pause();
    if (mode === 'synth' && ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + .5);
      clearInterval(timer);
      setTimeout(() => ctx.suspend(), 600);
    }
    setUI(false);
  }

  let fade;
  async function start() {
    try {
      if (mode !== 'synth') {
        el.volume = 0; await el.play(); mode = 'file'; setUI(true);
        clearInterval(fade);
        fade = setInterval(() => {              // gentle 3-second fade-in
          el.volume = Math.min(.7, el.volume + .035);
          if (el.volume >= .7) clearInterval(fade);
        }, 150);
        return;
      }
    } catch (_) { /* music.mp3 missing or blocked -> generated music */ }
    try { await startSynth(); } catch (_) { setUI(false); }
  }

  btn.addEventListener('click', () => { on ? stop() : start(); });
  return { start };
})();

/* ---------- Language (English / Bengali / Hindi) ---------- */
const T = {
  bn: {
    bless_title: 'আশীর্বাদ বর্ষণ করুন', bless_verse: 'দম্পতির জন্য ফুল, প্রদীপ ও ভালোবাসা পাঠাতে এখানে যেকোনো জায়গায় ট্যাপ করুন।',
    bless_btn: 'আশীর্বাদ পাঠান', bless_label: 'টি আশীর্বাদ আপনি পাঠিয়েছেন',
    groom_side: 'বরপক্ষ', bride_side: 'কনেপক্ষ', mondal_fam: 'মণ্ডল পরিবার', saha_fam: 'সাহা পরিবার',
    day2: 'বুধবার, ২০ জানুয়ারি ২০২৭', time_note: 'সময় পরিবারের পক্ষ থেকে জানানো হবে।',
    venue_for: 'শুভ বিবাহ ও সংবর্ধনা · ২০ জানুয়ারি ২০২৭',
    nav_home: 'হোম', nav_couple: 'দম্পতি', nav_events: 'অনুষ্ঠান', nav_gallery: 'গ্যালারি', nav_venue: 'স্থান', nav_rsvp: 'উত্তর',
    intro_sub: 'দুই পরিবার আপনাকে সাদর আমন্ত্রণ জানাচ্ছে', intro_hint: 'খুলতে সিলে ট্যাপ করুন',
    eyebrow: 'বিবাহের আমন্ত্রণ',
    blessing: 'ভগবান গণেশের আশীর্বাদে, মণ্ডল ও সাহা পরিবার তাদের প্রিয় সন্তানদের বিবাহ উৎসবে আপনাকে সানন্দে আমন্ত্রণ জানাচ্ছে।',
    cd_d: 'দিন', cd_h: 'ঘণ্টা', cd_m: 'মিনিট', cd_s: 'সেকেন্ড', rsvp_now: 'উত্তর জানান',
    couple_title: 'দুটি আত্মা, একটি যাত্রা', groom: 'বর', bride: 'কনে', save_date: 'তারিখটি মনে রাখুন',
    note_title: 'আমাদের পরিবারের পক্ষ থেকে',
    note_text: 'বিবাহ দুটি হৃদয় ও দুটি পরিবারের মিলন। Lab ও Antara যখন এই সুন্দর যাত্রা শুরু করছে, তখন আপনার আশীর্বাদ ও উষ্ণ উপস্থিতি প্রতিটি মুহূর্তকে স্মরণীয় করে তুলবে।',
    events_title: 'বিবাহের কর্মসূচি', day1: 'শনিবার, ১৬ জানুয়ারি ২০২৭',
    grand_role: 'বুধবার, ২০ জানুয়ারি ২০২৭ · সন্ধ্যা', grand_title: 'শুভ বিবাহ ও সংবর্ধনা',
    grand_text: 'আমাদের সঙ্গে এই আনন্দের মুহূর্তে যোগ দিন।', add_cal: 'সব অনুষ্ঠান ক্যালেন্ডারে যোগ করুন',
    dress_title: 'পোশাকবিধি', dress_text: 'ঐতিহ্যবাহী ভারতীয় পোশাক। লাল, মেরুন ও সোনালি রং বিশেষভাবে স্বাগত।',
    gallery_title: 'আমাদের মুহূর্ত', venue_title: 'অনুষ্ঠানস্থল', directions: 'পথনির্দেশ', share_loc: 'লোকেশন পাঠান',
    fam_title: 'ভালোবাসা ও আশীর্বাদসহ', fam_verse: 'দুই পরিবার, একটি উৎসব।',
    blessed_by: 'আশীর্বাদক', with_love: 'ভালোবাসা ও আশীর্বাদে', address: 'ঠিকানা',
    rsvp_title: 'অনুগ্রহ করে জানান', rsvp_verse: 'আপনার উপস্থিতি ও আশীর্বাদ আমাদের উৎসবকে সত্যিই বিশেষ করে তুলবে।',
    f_name: 'আপনার নাম', f_guests: 'অতিথির সংখ্যা', f_attend: 'আপনি কি আসবেন?', f_msg: 'দম্পতির জন্য বার্তা (ঐচ্ছিক)',
    send_wa: 'হোয়াটসঅ্যাপে পাঠান', contact: 'যেকোনো প্রশ্নে ফোন করুন', share_btn: 'আমন্ত্রণ শেয়ার করুন',
    foot_text: 'আপনাদের সঙ্গে এই আনন্দের উপলক্ষ উদযাপনের অপেক্ষায় রইলাম।', regards: 'শুভেচ্ছাসহ,', foot_names: 'মণ্ডল ও সাহা পরিবার'
  },
  hi: {
    bless_title: 'आशीर्वाद बरसाइए', bless_verse: 'जोड़े के लिए फूल, दीप और प्यार भेजने हेतु यहाँ कहीं भी छुएँ।',
    bless_btn: 'आशीर्वाद भेजें', bless_label: 'आशीर्वाद आपने भेजे',
    groom_side: 'वर पक्ष', bride_side: 'वधू पक्ष', mondal_fam: 'मंडल परिवार', saha_fam: 'साहा परिवार',
    day2: 'बुधवार, 20 जनवरी 2027', time_note: 'समय परिवार की ओर से बताया जाएगा।',
    venue_for: 'विवाह समारोह एवं रिसेप्शन · 20 जनवरी 2027',
    nav_home: 'होम', nav_couple: 'जोड़ी', nav_events: 'कार्यक्रम', nav_gallery: 'गैलरी', nav_venue: 'स्थान', nav_rsvp: 'उत्तर',
    intro_sub: 'दो परिवार आपको सादर आमंत्रित करते हैं', intro_hint: 'खोलने के लिए मुहर को छुएँ',
    eyebrow: 'विवाह निमंत्रण',
    blessing: 'भगवान गणेश के आशीर्वाद से, मंडल और साहा परिवार अपने प्रिय बच्चों के विवाह उत्सव में आपको सहर्ष आमंत्रित करते हैं।',
    cd_d: 'दिन', cd_h: 'घंटे', cd_m: 'मिनट', cd_s: 'सेकंड', rsvp_now: 'उत्तर दें',
    couple_title: 'दो आत्माएँ, एक यात्रा', groom: 'दूल्हा', bride: 'दुल्हन', save_date: 'तारीख़ सुरक्षित करें',
    note_title: 'हमारे परिवारों की ओर से',
    note_text: 'विवाह दो दिलों और दो परिवारों का मिलन है। जब Lab और Antara इस सुंदर यात्रा की शुरुआत कर रहे हैं, तब आपका आशीर्वाद और स्नेहपूर्ण उपस्थिति हर पल को यादगार बना देगी।',
    events_title: 'विवाह कार्यक्रम', day1: 'शनिवार, 16 जनवरी 2027',
    grand_role: 'बुधवार, 20 जनवरी 2027 · शाम', grand_title: 'विवाह समारोह एवं रिसेप्शन',
    grand_text: 'हमारे साथ इस आनंदमय अवसर का उत्सव मनाइए।', add_cal: 'सभी कार्यक्रम कैलेंडर में जोड़ें',
    dress_title: 'परिधान', dress_text: 'पारंपरिक भारतीय परिधान। लाल, मैरून और सुनहरे रंग विशेष रूप से स्वागत योग्य हैं।',
    gallery_title: 'हमारे पल', venue_title: 'समारोह स्थल', directions: 'दिशा-निर्देश', share_loc: 'लोकेशन भेजें',
    fam_title: 'प्रेम और आशीर्वाद सहित', fam_verse: 'दो परिवार, एक उत्सव।',
    blessed_by: 'आशीर्वाद से', with_love: 'प्रेम और आशीर्वाद सहित', address: 'पता',
    rsvp_title: 'कृपया उत्तर दें', rsvp_verse: 'आपकी गरिमामय उपस्थिति और आशीर्वाद हमारे उत्सव को सचमुच विशेष बना देंगे।',
    f_name: 'आपका नाम', f_guests: 'अतिथियों की संख्या', f_attend: 'क्या आप आएँगे?', f_msg: 'जोड़े के लिए संदेश (वैकल्पिक)',
    send_wa: 'व्हाट्सऐप से भेजें', contact: 'किसी भी जानकारी के लिए कॉल करें', share_btn: 'निमंत्रण साझा करें',
    foot_text: 'इस आनंदमय अवसर पर आपके साथ उत्सव मनाने की प्रतीक्षा रहेगी।', regards: 'सस्नेह,', foot_names: 'मंडल एवं साहा परिवार'
  }
};
const i18nEls = $$('[data-i18n]');
i18nEls.forEach(el => { el.dataset.en = el.innerHTML; });
function setLang(l) {
  document.documentElement.lang = l;
  i18nEls.forEach(el => {
    const k = el.dataset.i18n;
    el.innerHTML = (l !== 'en' && T[l] && T[l][k]) ? T[l][k] : el.dataset.en;
  });
  $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === l));
  try { localStorage.setItem('lang', l); } catch (_) {}
}
$$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
try { const l = localStorage.getItem('lang'); if (l && l !== 'en') setLang(l); } catch (_) {}

/* ---------- Interactive effects: sparkles, ripple, blessings, tilt ---------- */
const fx = $('#fx');
const canAnimate = !reduceMotion && typeof Element.prototype.animate === 'function';
const rand = (a, b) => a + Math.random() * (b - a);

function spawn(text, x, y, cls, frames, opts) {
  if (!canAnimate || fx.childElementCount > 90) return;
  const el = document.createElement('span');
  el.className = 'fx-p ' + cls;
  if (text) el.textContent = text;
  el.style.transform = `translate(${x}px,${y}px)`;
  fx.appendChild(el);
  el.animate(frames, opts).onfinish = () => el.remove();
}

// Ripple on every tap / click
addEventListener('pointerdown', e => {
  if (document.body.classList.contains('locked')) return;
  spawn('', e.clientX, e.clientY, 'fx-ripple', [
    { transform: `translate(${e.clientX}px,${e.clientY}px) scale(1)`, opacity: .9 },
    { transform: `translate(${e.clientX}px,${e.clientY}px) scale(4)`, opacity: 0 }
  ], { duration: 650, easing: 'ease-out' });
}, { passive: true });

// Gold sparkle trail (mouse only)
let lastSpark = 0;
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || document.body.classList.contains('locked')) return;
  const now = performance.now();
  if (now - lastSpark < 45) return;
  lastSpark = now;
  const x = e.clientX + rand(-6, 6), y = e.clientY + rand(-6, 6);
  spawn(Math.random() > .5 ? '✦' : '✧', x, y, 'fx-spark', [
    { transform: `translate(${x}px,${y}px) scale(1) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${x + rand(-14, 14)}px,${y + rand(14, 34)}px) scale(.2) rotate(120deg)`, opacity: 0 }
  ], { duration: 750, easing: 'ease-out' });
}, { passive: true });

// Blessings: flowers, diyas and hearts float up from the tap
const blessZone = $('#blessZone'), blessBtn = $('#blessBtn'), blessN = $('#blessN');
const icons = ['🌸', '🪔', '❤️', '🌼', '✨', '💛', '🌺'];
let blessCount = 0;
try { blessCount = parseInt(localStorage.getItem('blessCount') || '0', 10) || 0; } catch (_) {}
blessN.textContent = blessCount;
function bless(x, y) {
  blessCount++;
  blessN.textContent = blessCount;
  try { localStorage.setItem('blessCount', blessCount); } catch (_) {}
  for (let i = 0; i < 7; i++) {
    const dx = rand(-110, 110), rise = rand(150, 320), rot = rand(-50, 50), sz = rand(1.3, 2.2);
    spawn(icons[Math.random() * icons.length | 0], x, y, '', [
      { transform: `translate(${x}px,${y}px) scale(.4) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${x + dx * .4}px,${y - rise * .35}px) scale(${sz}) rotate(${rot / 2}deg)`, opacity: 1, offset: .25 },
      { transform: `translate(${x + dx}px,${y - rise}px) scale(${sz * .9}) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: rand(1500, 2600), easing: 'cubic-bezier(.2,.7,.3,1)', delay: i * 40 });
  }
}
blessZone.addEventListener('pointerdown', e => bless(e.clientX, e.clientY));
blessBtn.addEventListener('click', e => {            // keyboard activation (Enter / Space)
  if (e.detail === 0) { const r = blessBtn.getBoundingClientRect(); bless(r.left + r.width / 2, r.top + r.height / 2); }
});

// Tilt photo frames toward the mouse (desktop only)
if (!reduceMotion && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  $$('.g, .arch, .hero-photo').forEach(el => {
    el.addEventListener('pointerenter', () => { el.style.transitionDelay = '0s'; el.style.transition = 'transform .18s ease-out, box-shadow .4s, opacity 1s'; });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg) scale(1.03)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}
