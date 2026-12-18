import './style.css';
import { clamp, ramp, effects } from './effects.js';
import { setupControls } from './controls.js';

const $ = (selector) => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width:760px), (max-aspect-ratio:4/5)');
const programs = [
  [
    'interval',
    'HIIT Burn',
    'Cardio / Fat-loss / 45 min',
    '12 weeks · All levels',
    '45 min',
    'High-intensity intervals with short recovery rounds.',
    'cardio · intervals · 45 min',
  ],
  [
    'strength',
    'Strength Lab',
    'Strength / Barbell / 60 min',
    '8 weeks · All levels',
    'Coach-led',
    'Progressive barbell training for real power.',
    'strength · barbell · 60 min',
  ],
  [
    'boxing',
    'Fight Fit',
    'Boxing / Conditioning / 45 min',
    '6 weeks · All levels',
    'Coach-led',
    'Boxing drills, bag work and full-body conditioning.',
    'boxing · conditioning · 45 min',
  ],
  [
    'cycle',
    'Spin Rush',
    'Cycling / Endurance / 30 min',
    '4 weeks · Beginner',
    'Live sessions',
    'Rhythm rides with live leaderboards.',
    'cycling · endurance · 30 min',
  ],
  [
    'run',
    'Run Club',
    'Running / Zones / Outdoor',
    '10 weeks · Intermediate',
    '5K to 21K',
    '5K to half-marathon training plans.',
    'running · zones · outdoor',
  ],
  [
    'mobility',
    'Flow & Recover',
    'Mobility / Yoga / Recovery',
    'Ongoing · All levels',
    'Any time',
    'Yoga, mobility and active recovery.',
    'mobility · yoga · recovery',
  ],
];
const services = [
  [
    'watch',
    'Smart coaching',
    'AI powered coach',
    'An AI coach that reads your heart-rate zones, sleep and recovery, then adjusts every session in real time — with human coaches one tap away.',
    'Syncs with Apple Watch, Garmin, WHOOP and Oura. Adaptive plans for strength, endurance and weight goals.',
  ],
  [
    'nutrition',
    'Nutrition plans',
    'Fuel the work',
    'Macro-smart meal plans built around your training load — high-protein recipes, grocery lists and a photo food log that does the maths for you.',
    'Plans for fat loss, lean bulk and performance, designed with registered dietitians.',
  ],
  [
    'club',
    'Personal\ntraining',
    'One-on-one',
    'Certified coaches who build your programme, fix your form and keep you accountable — in the club or by video, wherever you train.',
    'Form checks, weekly check-ins and progress reviews with the same coach every time.',
  ],
];
const anchors = { top: 0, programs: 2.55, about: 6.65, coaching: 10.28, club: 12.98, contact: 14.56 };
const end = anchors.contact;
const step = 0.56;
let distance,
  current = 0,
  activeProgram = -1,
  modelRefresh;
function measure() {
  distance = Math.max(480, innerHeight * 0.96);
  document.body.style.height = innerHeight + Math.ceil(end * distance) + 'px';
}
measure();
function seek(position, animate = true) {
  window.scrollTo({
    top: Math.round(position * distance),
    behavior: animate && !motion.matches ? 'smooth' : 'instant',
  });
}
function navigate(hash, animate = true) {
  const key = hash.slice(1);
  if (key in anchors) seek(anchors[key], animate);
}
document.querySelectorAll('a[href^="#"]').forEach(
  (a) =>
    (a.onclick = (e) => {
      e.preventDefault();
      history.pushState(null, '', a.hash);
      navigate(a.hash);
    }),
);
addEventListener('popstate', () => navigate(location.hash));
if (location.hash) navigate(location.hash, false);

const cards = programs.map(([photo, name, meta], i) => {
  const card = document.createElement('button');
  card.className = 'card';
  card.innerHTML =
    '<img alt="" draggable="false" src="/media/' +
    photo +
    '.webp"><h3>' +
    name.replaceAll(' ', '\n') +
    '</h3><small>VIVORA — ' +
    meta +
    '</small>';
  card.onclick = () => (i === activeProgram ? controls.trial(i) : goToProgram(i));
  $('.track').append(card);
  return card;
});
const strips = Array.from({ length: 16 }, (_, i) => {
  const strip = document.createElement('i');
  strip.style.cssText =
    'left:' +
    i * 6.4 +
    '%;background-image:url(/media/' +
    programs[i % 6][0] +
    '.webp);background-position:' +
    (i % 5) * 22 +
    '% 50%';
  $('.strips').append(strip);
  return strip;
});
const panels = services.map(([photo, title, label, body, note]) => {
  const block = document.createElement('article');
  block.className = 'service';
  block.innerHTML =
    '<img alt="" src="/media/' +
    photo +
    '.webp"><div><h2>' +
    title +
    '</h2><p>' +
    body +
    '</p><small>' +
    note +
    '</small></div><label>' +
    label +
    '</label>';
  $('.services').append(block);
  return block;
});
const goToProgram = (i) => seek(anchors.programs + step * Math.min(5, Math.max(0, i)));
const controls = setupControls(programs, () => Math.max(0, activeProgram), goToProgram);
let touchX, touchY;
$('.track').addEventListener(
  'touchstart',
  (e) => {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  },
  { passive: true },
);
$('.track').addEventListener('touchend', (e) => {
  const dx = touchX - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(touchY - e.changedTouches[0].clientY))
    goToProgram(activeProgram + Math.sign(dx));
});
addEventListener('keydown', (e) => {
  if ($('#panel').open || e.target.matches('input,select')) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const delta = e.key === 'ArrowRight' ? 1 : -1;
  if (current > 1.9 && current < 5.93) goToProgram(activeProgram + delta);
  if (current >= 9.8 && current < 12.1)
    seek(10.28 + 0.71 * Math.max(0, Math.min(2, Math.round((current - 10.28) / 0.71) + delta)));
});

function fade(el, opacity) {
  el.style.opacity = opacity;
  el.style.visibility = opacity <= 0.001 ? 'hidden' : 'visible';
  el.inert = opacity < 0.05;
}
function updateProgram(index) {
  if (activeProgram === index) return;
  activeProgram = index;
  const [, name, , facts, highlight, body, tags] = programs[index];
  revealTitle($('.caption h2'), name);
  $('.caption p').textContent = name + ' — ' + body;
  $('.facts').innerHTML = facts + ' &nbsp; <mark>' + highlight + '</mark>';
  $('.tags').innerHTML = tags
    .split(' · ')
    .map((t) => '<span>' + t + '</span>')
    .join('');
}
const reveals = new WeakMap();
function revealTitle(element, title) {
  clearInterval(reveals.get(element));
  element.textContent = title;
  if (motion.matches) return;
  let fixed = 0;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const timer = setInterval(() => {
    fixed += 2;
    const tail = title
      .slice(fixed)
      .replace(/[a-z]/gi, () => alphabet[Math.floor(Math.random() * alphabet.length)]);
    element.textContent = title.slice(0, fixed) + tail;
    if (fixed >= title.length) clearInterval(timer);
  }, 34);
  reveals.set(element, timer);
}
function gallery(p) {
  const startup = ramp(p, 1.74, 2.17);
  const pos = clamp((p - 2.55) / (5 * step)) * 5;
  const mobile = compact.matches;
  const index = Math.round(pos);
  updateProgram(index);
  const fringe = Math.abs(pos - index);
  cards.forEach((card, i) => {
    const offset = i - pos;
    const translation = offset * (mobile ? 88 : 57);
    const angle = -Math.max(-1, Math.min(1, offset)) * 17;
    const tilt = motion.matches ? 0 : angle;
    card.style.transform =
      'translate3d(' +
      translation +
      'vw,-50%,0) rotateY(' +
      tilt +
      'deg) scale(' +
      (motion.matches ? 1 : 0.61 + 0.39 * startup) +
      ')';
    card.style.opacity = 1 - Math.min(0.48, Math.abs(offset) * 0.31);
    card.tabIndex = index === i ? 0 : -1;
    card.querySelector('h3').style.textShadow =
      fringe > 0.07 && !motion.matches ? '-0.045em 0 #ff3015,0.05em 0 #007aff' : '';
  });
  fade($('.caption'), ramp(p, 2.11, 2.46) * (1 - ramp(p, 5.44, 5.65)));
  fade($('.all'), ramp(p, 2.09, 2.4) * (1 - ramp(p, 5.44, 5.65)));
}
function timeline(p) {
  const heroExit = ramp(p, 1.12, 1.65);
  fade($('#hero'), 1 - heroExit);
  fade($('.overlay'), 1 - ramp(p, 0.91, 1.43));
  $('h1').style.transform = 'translate(-50%,-50%) scale(' + (1 + 0.32 * heroExit) + ')';
  fade($('#workout'), 1 - ramp(p, 5.39, 5.8));
  const train = ramp(p, 1.29, 1.62) * (1 - ramp(p, 1.84, 2.08));
  fade($('.train'), train);
  if (train > 0) {
    $('.train strong').style.transform = 'scale(' + (1 + 0.48 * ramp(p, 1.65, 2.06)) + ')';
    strips.forEach((strip, i) => {
      const fly = 1 - ramp(p, 1.3, 1.61) + ramp(p, 1.7, 1.99);
      const y = 27 * Math.sin(i * 8.1) + (i % 2 ? 1 : -1) * fly * 105;
      strip.style.transform =
        'translateY(' +
        y +
        'vh) rotate(' +
        Math.sin(i * 23) * 17 +
        'deg) rotateY(' +
        (i * 33 + p * 80) +
        'deg)';
    });
  }
  fade($('#gallery'), ramp(p, 1.74, 2.17) * (1 - ramp(p, 6, 6.4)));
  if (p >= 1.74 && p <= 6.4) gallery(p);
  const whiteEnter = ramp(p, 5.37, 6.35);
  const whiteExit = ramp(p, 9.38, 9.98);
  fade($('#paper'), p > 5.37 && p < 9.98 ? 1 : 0);
  if (whiteEnter > 0 && whiteExit < 1) {
    const paper = $('#paper');
    paper.style.clipPath = whiteEnter < 1 ? 'ellipse(111% ' + whiteEnter * 143 + '% at 50% 119%)' : '';
    paper.style.transform = 'translateY(' + -whiteExit * 100 + '%)';
    fade($('.manifesto'), ramp(p, 5.94, 6.35) * (1 - ramp(p, 6.8, 7.06)));
    $('.manifesto').style.transform = 'translateY(' + (1 - whiteEnter) * 63 + 'vh)';
    fade($('.vision'), ramp(p, 6.95, 7.27) * (1 - ramp(p, 7.7, 7.94)));
    const expand = ramp(p, 7.56, 8.18);
    fade($('#heat'), ramp(p, 7.06, 7.29) * (1 - ramp(p, 8.56, 8.94)));
    $('#heat').style.transform =
      'rotate(' +
      (16 - 16 * expand) +
      'deg) scale(' +
      (0.102 + expand * 1.1) +
      ',' +
      (0.72 + expand * 0.48) +
      ')';
    $('#heat').style.translate = '0 ' + -105 * ramp(p, 8.42, 8.98) + '%';
    fade($('#wire'), ramp(p, 6.15, 6.5) * (1 - ramp(p, 8.43, 8.73)));
    const tile = ramp(p, 8.69, 9.35);
    fade($('.coaching-title'), ramp(p, 8.57, 8.87));
    $('.coaching-title').style.transform =
      'rotate(' + (1 - tile) * 10 + 'deg) scale(' + (tile * 0.99 + 0.04) + ')';
  }
  fade($('#coaches'), p > 9.38 && p < 13 ? 1 : 0);
  $('#coaches').style.transform = 'translateY(' + (1 - whiteExit) * 100 + '%)';
  panels.forEach((block, i) => {
    const d = (p - 10.28) / 0.71 - i;
    const opacity = 1 - ramp(Math.abs(d), 0.27, 0.62);
    if (opacity > 0.45 && block.dataset.revealed !== 'yes') {
      revealTitle(block.querySelector('h2'), services[i][1]);
      block.dataset.revealed = 'yes';
    } else if (opacity === 0) block.dataset.revealed = 'no';
    fade(block, opacity);
    if (opacity > 0) block.style.transform = 'translateY(' + -d * 8 + '%) scale(' + (1 + d * 0.11) + ')';
  });
  const clubIn = ramp(p, 12.02, 12.72),
    clubOut = ramp(p, 13.45, 14.08);
  fade($('#members'), clubIn > 0 ? 1 - clubOut : 0);
  $('#members').style.transform = 'translateY(' + (1 - clubIn) * 100 + '%)';
  $('.club-bg').style.transform = 'scale(' + (1 + 0.055 * ramp(p, 12.3, 13.65)) + ')';
  fade($('footer'), ramp(p, 13.62, 14.06));
  const guide = ramp(p, 14.02, 14.5);
  for (const el of document.querySelectorAll('footer>*:not(.v)')) el.style.opacity = guide;
  document.body.classList.toggle('light', p > 6.27 && p < 9.12);
  const ruler = $('#ruler span');
  const [section, at] =
    p < 1.5
      ? ['Top', 0]
      : p < 6.05
        ? ['Programs', 0.2]
        : p < 6.96
          ? ['About', 0.4]
          : p < 8.91
            ? ['Vision', 0.6]
            : p < 13.3
              ? ['Coaching', 0.8]
              : ['Club', 1];
  ruler.textContent = section.toUpperCase();
  ruler.style.top = at * 100 + '%';
  if (p < 1.7) modelRefresh?.();
}
let last = -1;
function tick(now) {
  const target = Math.min(end, scrollY / distance);
  const delta = target - current;
  current =
    motion.matches || Math.abs(delta) < 0.0006 || Math.abs(delta) > 1.35
      ? target
      : current + delta * 0.23;
  if (current !== last) {
    timeline(current);
    last = current;
  }
  effects(current, now);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => {
  measure();
  seek(current, false);
  last = -1;
});
requestAnimationFrame(tick);
import('./model.js')
  .then(({ createDumbbell }) => {
    modelRefresh = createDumbbell($('#model'), $('#rotation'), motion, () => current);
  })
  .catch(() => {
    $('#model').classList.add('fallback');
    $('#material').hidden = true;
    $('#rotation').hidden = true;
  });
