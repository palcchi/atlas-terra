import { apps as menus, appIndex, commandIntent } from './launcher.js';
const scenes = [
  { title: 'Ridgeline', sky: '#f5ac6f', near: '#383e45', far: '#7e6376' },
  { title: 'Blue hour', sky: '#91b8cd', near: '#283954', far: '#55739c' },
  { title: 'Terra portrait', sky: '#e89776', near: '#4c343d', far: '#a65c66' },
];

export function createSimulator({ showMenuOnModel, showScreenOnModel, flipCamera, getCameraSide }) {
  const root = document.querySelector('#device-sim');
  const screen = root.querySelector('#device-screen');
  const media = root.querySelector('#device-media');
  const video = media.querySelector('video');
  const audio = media.querySelector('audio');
  const status = root.querySelector('#device-status');
  const dial = root.querySelector('#device-dial');
  const terra = root.querySelector('#terra-command');
  const voiceButton = terra.querySelector('[data-action="listen"]');
  const recognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition;
  let listening = false;
  let page = 'Home';
  let powered = true;
  let shutterTimer;
  let selected = 1;
  let frame = 0;
  let wifi = false;
  let album = [];
  let notes = [];
  let photoIndex = 0;
  const fileUrls = new Map();
  let target = 2;
  let lane = 1;
  let score = 0;
  let audioContext;
  let playingDemo = false;

  function announce(text) {
    status.textContent = text;
  }

  function landscape(index) {
    const image = scenes[index];
    return `<svg class="viewfinder" viewBox="0 0 180 84" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${image.title}">
      <rect width="180" height="84" fill="${image.sky}"/>
      <circle cx="130" cy="23" r="12" fill="#ffe2a7"/>
      <path d="M0 73 45 29 64 49 89 34 157 80 180 63V84H0Z" fill="${image.far}"/>
      <path d="M0 79 33 55 59 68 94 49 146 82 180 71V84H0Z" fill="${image.near}"/>
    </svg>`;
  }

  function setPage(next) {
    clearTimeout(shutterTimer);
    shutterTimer = undefined;
    page = next;
    if (next !== 'Terra') stopListening();
    if (next !== 'Videos') video.pause();
    render();
  }

  function setMenu(position) {
    if (!powered) return;
    clearTimeout(shutterTimer);
    shutterTimer = undefined;
    if (page === 'Videos') video.pause();
    stopListening();
    page = 'Menu';
    selected = position;
    render();
  }

  function choose(direction) {
    if (!powered) return;
    if (page === 'Games') {
      lane = (lane + direction + 3) % 3;
      render();
    } else if (page === 'Album' && album.length) {
      photoIndex = (photoIndex + direction + album.length) % album.length;
      render();
    } else if (page === 'Camera') {
      frame = (frame + direction + 2) % 2;
      render();
    } else {
      setMenu(selected + direction);
    }
  }

  function currentApp() {
    return menus[appIndex(selected)];
  }

  function confirm() {
    if (!powered) return;
    if (page === 'Menu') {
      setPage(currentApp());
    } else if (page === 'Games') {
      if (lane === target) {
        score += 1;
        target = (target + (score % 2 ? 1 : 2)) % 3;
        announce('Signal caught.');
      } else {
        announce('Move the marker to the signal and press select.');
      }
      render();
    } else if (page === 'Camera') {
      shutter();
    } else if (page === 'Home') {
      setMenu(selected);
    }
  }

  function shutter() {
    if (!powered) return;
    if (page !== 'Camera') {
      setPage('Camera');
      return;
    }
    album = [...album, { frame: getCameraSide() ? 2 : frame, side: getCameraSide() ? 'Front' : 'Rear' }].slice(-24);
    photoIndex = album.length - 1;
    announce(`Photo ${album.length} saved for this session.`);
    render();
  }

  function pressShutter() {
    if (!powered) return;
    if (shutterTimer !== undefined) {
      setPage('Home');
      return;
    }
    shutterTimer = setTimeout(() => {
      shutterTimer = undefined;
      shutter();
    }, 280);
  }

  function togglePower() {
    powered = !powered;
    if (!powered) {
      audio.pause();
      video.pause();
      stopDemo();
    }
    setPage('Home');
    announce(powered ? 'Atlas is on.' : 'Atlas is off.');
  }

  function wheelClick() {
    if (!powered) return;
    if (page === 'Menu') {
      confirm();
    } else {
      setMenu(selected);
    }
  }

  function render() {
    const app = currentApp();
    let markup = '';
    let modelTitle = page;
    let modelDetail = '';
    if (!powered) {
      markup = '<div class="sim-off"></div>';
      modelTitle = 'Off';
    } else if (page === 'Home') {
      markup = '<div class="sim-home"><img src="./assets/reference/atlas-logo.svg" alt="Atlas"><span>Press wheel to browse</span></div>';
    } else if (page === 'Menu') {
      markup = `<div class="sim-launcher"><div class="sim-launcher-status"><span>Library</span><span>${appIndex(selected)+1} / ${menus.length}</span></div><div class="sim-list">${menus.map(name =>
        `<button type="button" data-app="${name}" aria-pressed="${name === app}" class="${name === app ? 'current' : ''}">${name}</button>`).join('')}</div></div>`;
    } else {
      const photo = album[photoIndex];
      const content = {
        Terra: `<p>${listening ? 'Listening for one command…' : 'Say “play music” or “putar lagu”.'}</p>`,
        Camera: `${landscape(getCameraSide() ? 2 : frame)}<div class="sim-meta">${getCameraSide() ? 'Front' : 'Rear'} preview · <button data-action="capture" type="button">Capture</button></div>`,
        Music: '<p>Play the test melody or choose an MP3 from your device.</p><button data-action="melody" type="button">Play test melody</button>',
        Album: photo ? `${landscape(photo.frame)}<div class="sim-meta">${photo.side} · ${photoIndex + 1} of ${album.length}</div>` : '<p>Use the shutter to save a simulated photo.</p>',
        Videos: '<p>Choose a local MP4 clip to play.</p>',
        Games: `<p class="sim-score">Signal Catch · ${score} pts</p><div class="game-lanes" aria-label="Signal lanes">${[0,1,2].map(i => `<button type="button" data-lane="${i}" aria-pressed="${lane === i}" aria-label="Lane ${i + 1}${target === i ? ', signal' : ''}">${target === i ? '◆' : '·'}</button>`).join('')}</div>`,
        Network: `<p>${wifi ? 'Wi-Fi connected in simulation. A streaming service would be integrated here.' : 'Offline library available. Online playback is a future feature.'}</p><button type="button" data-action="wifi">${wifi ? 'Disconnect Wi-Fi demo' : 'Connect Wi-Fi demo'}</button>`,
      };
      markup = `<div class="sim-app"><h3>${page}</h3>${content[page]}</div>`;
      modelDetail = ({
        Terra: listening ? 'Listening…' : 'Music commands', Camera: getCameraSide() ? 'Front preview' : 'Rear preview',
        Music: playingDemo || !audio.paused ? 'Playing' : 'Local audio', Album: `${album.length} photos`, Videos: !video.paused ? 'Playing' : 'Local video',
        Games: `Signal Catch · ${score} pts`, Network: wifi ? 'Wi-Fi demo connected' : 'Offline',
      })[page];
    }
    screen.classList.toggle('sim-menu-active', page === 'Menu' && powered);
    screen.innerHTML = markup;
    if (page === 'Menu') {
      dial.setAttribute('aria-label', 'Scroll wheel. Selected ' + app);
      showMenuOnModel(selected);
    } else {
      dial.setAttribute('aria-label', 'Press scroll wheel');
      showScreenOnModel(modelTitle, modelDetail);
    }
    terra.hidden = !powered || page !== 'Terra';
    voiceButton.textContent = listening ? 'Stop listening' : 'Use microphone';
    voiceButton.setAttribute('aria-pressed', String(listening));
    media.hidden = !powered || !['Music', 'Videos'].includes(page);
    video.hidden = page !== 'Videos' || !video.getAttribute('src');
    audio.hidden = page !== 'Music' || !audio.getAttribute('src');
    media.querySelector('label').textContent = page === 'Videos' ? 'Open local MP4' : 'Open local MP3';
    const input = media.querySelector('input');
    input.accept = page === 'Videos' ? 'video/mp4,.mp4' : 'audio/mpeg,.mp3';
  }

  function stopDemo() {
    for (const note of notes) note.stop();
    notes = [];
    playingDemo = false;
  }

  async function playDemo() {
    audio.pause();
    stopDemo();
    try {
      audioContext ??= new AudioContext();
      await audioContext.resume();
      if (!powered || page !== 'Music') return;
      const melody = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66];
      const start = audioContext.currentTime + 0.04;
      notes = melody.map((hz, index) => {
        const voice = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const time = start + index * 0.24;
        voice.type = 'sine';
        voice.frequency.value = hz;
        volume.gain.setValueAtTime(0.001, time);
        volume.gain.exponentialRampToValueAtTime(0.16, time + 0.025);
        volume.gain.exponentialRampToValueAtTime(0.001, time + 0.30);
        voice.connect(volume).connect(audioContext.destination);
        voice.start(time);
        voice.stop(time + 0.31);
        return voice;
      });
      const last = notes.at(-1);
      last.onended = () => {
        if (notes.at(-1) !== last) return;
        notes = [];
        playingDemo = false;
        render();
      };
      playingDemo = true;
      announce('Playing the Atlas test melody.');
      render();
    } catch {
      announce('Audio is unavailable in this browser.');
    }
  }

  function selectLocal(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const element = page === 'Videos' ? video : audio;
    const other = element === video ? audio : video;
    other.pause();
    stopDemo();
    if (fileUrls.has(element)) URL.revokeObjectURL(fileUrls.get(element));
    const url = URL.createObjectURL(file);
    fileUrls.set(element, url);
    element.src = url;
    render();
    element.play().then(() => {
      if (fileUrls.get(element) === url) announce(`Playing ${file.name}`);
    }).catch(() => {
      if (fileUrls.get(element) === url && powered && ['Music','Videos'].includes(page) && element.error) {
        announce('This file could not be played. Try MP3 audio or H.264/AAC video in MP4.');
      }
    });
  }

  function stopListening() {
    const instance = recognition;
    recognition = undefined;
    listening = false;
    instance?.abort();
  }

  function listen() {
    if (!powered || page !== 'Terra') return;
    if (listening) {
      stopListening();
      announce('Microphone stopped.');
      render();
      return;
    }
    if (!recognitionClass) {
      announce('Speech recognition is unavailable in this browser. Type a command instead.');
      return;
    }
    const instance = new recognitionClass();
    recognition = instance;
    instance.lang = terra.querySelector('select').value;
    instance.continuous = false;
    instance.interimResults = false;
    instance.onresult = event => {
      if (recognition !== instance) return;
      const text = event.results[0][0].transcript;
      runCommand(text);
    };
    instance.onerror = event => {
      if (recognition !== instance) return;
      announce(event.error === 'not-allowed' ? 'Microphone permission was denied. Type a command instead.' : 'Speech recognition could not finish. Type a command instead.');
    };
    instance.onend = () => {
      if (recognition !== instance) return;
      recognition = undefined;
      listening = false;
      render();
    };
    try {
      instance.start();
      listening = true;
      announce('Listening for a single command.');
      render();
    } catch {
      recognition = undefined;
      announce('Unable to start the microphone. Type a command instead.');
    }
  }

  async function runCommand(text) {
    const intent = commandIntent(text);
    if (!intent) {
      announce('Try “play music”, “putar lagu”, or “jeda musik”.');
      return;
    }
    setPage('Music');
    if (intent === 'pause') {
      audio.pause();
      stopDemo();
      announce('Music paused.');
      render();
    }
    if (intent === 'play') {
      if (!audio.getAttribute('src')) return playDemo();
      stopDemo();
      try {
        await audio.play();
        announce('Playing your local track.');
      } catch {
        announce('Press play in the media controls to start your local track.');
      }
    }
  }

  terra.addEventListener('submit', event => {
    event.preventDefault();
    if (!powered || page !== 'Terra') return;
    const field = terra.querySelector('input');
    void runCommand(field.value);
    field.value = '';
  });

  const actions = {
    previous: () => choose(-1),
    next: () => choose(1),
    select: confirm,
    wheel: wheelClick,
    home: () => powered && setPage('Home'),
    shutter: pressShutter,
    capture: shutter,
    terra: () => powered && setPage('Terra'),
    power: togglePower,
    flip: () => { flipCamera(); render(); },
    melody: playDemo,
    listen,
    wifi: () => {
      wifi = !wifi;
      render();
      screen.querySelector('[data-action="wifi"]').focus();
    },
  };

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.app && powered) {
      setPage(button.dataset.app);
      root.querySelector('[data-action="select"]').focus();
    }
    if (button.dataset.lane !== undefined && powered) {
      lane = Number(button.dataset.lane);
      confirm();
      screen.querySelector(`[data-lane="${lane}"]`).focus();
    }
    if (button.dataset.action) actions[button.dataset.action]?.();
  });
  root.addEventListener('keydown', event => {
    if (event.target !== dial) return;
    const keyAction = { ArrowLeft: 'previous', ArrowUp: 'previous', ArrowRight: 'next', ArrowDown: 'next', Enter: 'wheel', ' ': 'wheel', Escape: 'home' }[event.key];
    if (keyAction) {
      event.preventDefault();
      actions[keyAction]();
    }
  });
  dial.addEventListener('wheel', event => {
    if (!event.deltaY) return;
    event.preventDefault();
    choose(-Math.sign(event.deltaY));
  }, { passive: false });
  media.querySelector('input').addEventListener('change', selectLocal);
  for (const player of [audio, video]) {
    player.addEventListener('play', render);
    player.addEventListener('pause', render);
  }
  render();
  return { turn: setMenu, press: wheelClick, activate: name => actions[name]?.() };
}
