const $ = (selector) => document.querySelector(selector);
const panel = $('#panel'),
  content = $('#content');

function show(markup) {
  content.innerHTML = markup;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function menu(open) {
  $('#drawer').hidden = !open;
  $('#menu').setAttribute('aria-expanded', String(open));
}
function workout() {
  const wave = $('#wave'),
    ctx = wave.getContext('2d');
  let tick = 0;
  function trace() {
    if (document.hidden || $('#workout').inert) return;
    const value = Math.round(154 + 4 * Math.cos(tick / 90));
    $('#bpm').textContent = value;
    $('#kcal').textContent = 414 + Math.floor(tick / 165);
    $('.zone span').textContent = value >= 155 ? 'Z4 · Threshold' : 'Z3 · Tempo';
    ctx.clearRect(0, 0, 400, 92);
    ctx.beginPath();
    for (let x = 0; x < 400; x++) {
      const t = (x + tick * 4) % 163;
      const peak = (center, w) => Math.exp(-((t - center) ** 2) / (w * w));
      const pulse = 42 * peak(43, 1.7) - 14 * peak(47, 2.6) + 8 * peak(31, 3.5) + 6 * peak(68, 6);
      ctx.lineTo(x, 49 - pulse + Math.sin((x + tick * 4) * 0.77) * 1.1);
    }
    ctx.lineWidth = 2;
    ctx.shadowBlur = 7;
    ctx.shadowColor = '#dcfa68';
    ctx.strokeStyle = '#e6ee8d';
    ctx.stroke();
    tick++;
  }
  trace();
  setInterval(trace, 92);
}
function audioControls() {
  let sound;
  const prompt = $('#audio-prompt');
  const dismiss = () => {
    prompt.hidden = true;
  };
  async function toggle() {
    dismiss();
    if (!sound) {
      sound = new AudioContext();
      const master = sound.createGain();
      master.gain.value = 0.045;
      master.connect(sound.destination);
      for (const frequency of [55, 82.41, 110.3, 164.81]) {
        const voice = sound.createOscillator();
        const gain = sound.createGain();
        const pulse = sound.createOscillator();
        const volume = sound.createGain();
        voice.frequency.value = frequency;
        gain.gain.value = 0.36;
        volume.gain.value = 0.35;
        pulse.frequency.value = frequency / 225;
        pulse.connect(volume).connect(gain.gain);
        voice.connect(gain).connect(master);
        pulse.start();
        voice.start();
      }
      await sound.resume();
    } else if (sound.state === 'running') await sound.suspend();
    else await sound.resume();
    const on = sound.state === 'running';
    $('#sound').textContent = on ? 'Turn sound off' : 'Turn sound on';
    $('#sound').setAttribute('aria-pressed', String(on));
  }
  $('#enable').onclick = $('#sound').onclick = toggle;
  $('#skip').onclick = dismiss;
  addEventListener('scroll', dismiss, { once: true });
  setTimeout(dismiss, 2300);
}
export function setupControls(programs, getProgram, select) {
  workout();
  audioControls();
  $('#menu').onclick = () => menu($('#drawer').hidden);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#menu,#drawer button')) menu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu(false);
  });
  $('.close').onclick = () => panel.close();
  panel.onclick = (e) => {
    const box = panel.getBoundingClientRect();
    if (
      e.target === panel &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    )
      panel.close();
  };
  function trial(index) {
    show(
      '<h2>Start free trial</h2><p>Create a personal pass for your first week at VivoClub.</p><form><label>Your name<input required maxlength="64" autocomplete="given-name" name="name" pattern=".*\\S.*"></label><label>Program<select name="program"></select></label><button class="pill">Create trial pass ↗</button></form>',
    );
    programs.forEach(([, name]) => $('select').add(new Option(name, name)));
    $('select').selectedIndex = index;
    $('form').onsubmit = (e) => {
      e.preventDefault();
      const data = new FormData(e.target);
      const pass = data.get('name').trim() + ' — ' + data.get('program');
      show(
        '<h2>VivoClub<br>Trial pass</h2><p id="person"></p><small>This preview pass does not reserve a class.</small><br><a download="vivora-trial.txt" class="pill">Download pass</a>',
      );
      $('#person').textContent = pass;
      $('#content a').href =
        'data:text/plain;charset=utf-8,' +
        encodeURIComponent('VIVORA / VivoClub\nFree week trial\n' + pass + '\nPreview pass only.');
    };
  }
  document.querySelectorAll('[data-trial]').forEach((b) => (b.onclick = () => trial(getProgram())));
  document
    .querySelectorAll('[data-session]')
    .forEach((b) => (b.onclick = () => trial(+b.dataset.session)));
  $('.all').onclick = () => {
    show('<h2>All programs</h2>');
    programs.forEach(([photo, name], i) => {
      const button = document.createElement('button');
      button.className = 'choice';
      button.innerHTML = '<img alt="" src="/media/' + photo + '.webp">' + name;
      button.onclick = () => {
        panel.close();
        select(i);
      };
      content.append(button);
    });
  };
  const info = {
    Contact: 'Club hours are 5am to midnight. Contact details are pending.',
    'Become a coach': 'Coaching applications are closed in this preview.',
    'Privacy Policy':
      'This preview creates your pass locally in your browser. The form does not transmit or store your name.',
    License:
      'Vivora landing page design by Zee Palm Labs. Built from the supplied reference with authorization.',
  };
  document.querySelectorAll('[data-info]').forEach(
    (b) =>
      (b.onclick = () => {
        const name = b.dataset.info;
        show(
          '<h2>' +
            name +
            '</h2><p>' +
            (info[name] || 'The official Vivora ' + name + ' profile has not been linked yet.') +
            '</p>',
        );
      }),
  );
  return { trial };
}
