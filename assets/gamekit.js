/* Drobní pomocníci společní pro novější hry: rekordy, zvuk, hlášky, WebGL. */
const Kit = (() => {
  const read = (key) => {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, value); } catch (error) { /* úložiště je blokované */ }
  };

  const best = {
    get(key) { return parseInt(read(`${key}-best`), 10) || 0; },
    /* Uloží rekord a vrátí true, pokud byl překonán. */
    submit(key, value) {
      if (value <= best.get(key)) return false;
      write(`${key}-best`, String(Math.round(value)));
      return true;
    },
  };

  let audio = null;
  let muted = read('minigames-muted') === '1';
  const tone = (freq, duration = 0.12, type = 'sine', volume = 0.12, delay = 0) => {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const start = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    } catch (error) { /* bez zvuku se dá hrát také */ }
  };
  const chord = (notes) => notes.forEach((note, i) => tone(note, 0.35, 'triangle', 0.1, i * 0.08));

  const muteButton = (button) => {
    const render = () => { button.textContent = muted ? 'Zapnout zvuk' : 'Vypnout zvuk'; };
    button.addEventListener('click', () => {
      muted = !muted;
      write('minigames-muted', muted ? '1' : '0');
      render();
      button.blur();
    });
    render();
  };

  const toaster = (element) => {
    let timer = 0;
    return (text, ms = 1600) => {
      element.textContent = text;
      element.classList.add('is-on');
      clearTimeout(timer);
      timer = setTimeout(() => element.classList.remove('is-on'), ms);
    };
  };

  /* Vytvoří renderer uvnitř scény, nebo vysvětlí, proč to nejde. */
  const renderer = (stage) => {
    try {
      const gl = new THREE.WebGLRenderer({ antialias: true });
      gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      stage.prepend(gl.domElement);
      return gl;
    } catch (error) {
      const overlay = document.createElement('div');
      overlay.className = 'stage-overlay';
      const card = document.createElement('div');
      card.className = 'stage-card';
      const title = document.createElement('h2');
      title.textContent = '3D se nepodařilo spustit';
      const text = document.createElement('p');
      text.textContent = 'Prohlížeč nepovolil WebGL. Zkuste zapnout hardwarovou akceleraci nebo jiný prohlížeč.';
      card.append(title, text);
      overlay.append(card);
      stage.append(overlay);
      throw error;
    }
  };

  /* Zavolá callback při každé změně velikosti scény (a hned poprvé). */
  const onResize = (stage, callback) => {
    const run = () => callback(stage.clientWidth, stage.clientHeight);
    new ResizeObserver(run).observe(stage);
    run();
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const shuffle = (items) => {
    const list = items.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };

  return { best, tone, chord, muteButton, toaster, renderer, onResize, clamp, shuffle };
})();
