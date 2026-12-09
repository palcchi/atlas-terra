const circuits = {
  power: {
    label: 'Power',
    color: '#b96136',
    lead: 'Charge and play through one power path',
    nodes: ['USB-C · 5 V', 'CC + input protection', '1S charger / power path', 'SYS + sequenced rails', 'Media SoC / LCD / audio'],
    detail: 'The protected 1S pouch connects through BAT and a temperature-sense harness. SYS powers the product while the charger manages the cell. A PMIC sequences the SoC and memory. The display and amplifier have separately controlled loads.',
    checks: 'Validate source current, rail transients, battery temperature, backlight dimming and safe shutdown.',
    part: 'battery',
  },
  display: {
    label: 'Display',
    color: '#406d9c',
    lead: 'One display path for launcher, photos and video',
    nodes: ['eMMC / local media', 'SoC decode + compositor', 'MIPI DSI', 'Side flex · J1', 'IPS + backlight'],
    detail: 'The backlight rail follows its own driver and brightness PWM. A 0.5 mm backing bridge isolates the panel from grip and fastener loads. The nominal active window is 59 × 43 mm behind the glass.',
    checks: 'Confirm panel timing, flex retention, backlight noise and viewing angle with the chosen module.',
    part: 'lcd',
  },
  camera: {
    label: 'Camera',
    color: '#986645',
    lead: 'A compact camera head inside the rounded blade',
    nodes: ['Fixed-focus sensor', 'Dynamic flex · moving end', 'Pivot service loop', 'CSI flex · J2', 'SoC capture + eMMC'],
    detail: 'CSI-2 lanes, clock, control and sensor rails pass through the same hinge route. Clamp the flex at both ends and keep motion inside the service loop. The side clevis and shaft take structural loads.',
    checks: 'The rigid sweep is separate from flex qualification. Check bend radius, cycle life, signal integrity and focus through the window.',
    part: 'hinge',
  },
  audio: {
    label: 'Audio / Terra',
    color: '#646988',
    lead: 'Playback and microphone have separate signal paths',
    nodes: ['eMMC / local track', 'SoC audio pipeline', 'I²S', 'Class-D amplifier', 'Mono speaker'],
    detail: 'A bottom-port PDM microphone feeds speech input separately. Press Terra to start a short command session. Physical hardware needs a qualified recognizer and explicit microphone permission feedback.',
    checks: 'Check speaker enclosure, microphone isolation, echo, idle drain and language support.',
    part: 'speaker',
  },
  controls: {
    label: 'Controls',
    color: '#44775e',
    lead: 'The wheel and keys act independently of the screen',
    nodes: ['Side wheel A / B / press', 'Six dry-contact keys', 'Separate harnesses · J4', 'GPIO / debounce', 'Atlas launcher'],
    detail: 'The wheel emits quadrature steps and an independent click. D-pad, shutter and Terra are separate active-low contacts on the routed key board. The OS binds those events to browse, select, capture and voice.',
    checks: 'Test detent direction, duplicate-edge filtering and recovery across menu and playback modes.',
    part: 'controls',
  },
};

const section = document.querySelector('#signal-paths');
const view = section.querySelector('#signal-view');
const tabs = [...section.querySelectorAll('[data-circuit]')];
function showCircuit(id) {
  const circuit = circuits[id];
  for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.circuit === id));
  view.style.setProperty('--signal-color', circuit.color);
  view.innerHTML = `<h3>${circuit.lead}</h3>
    <ol class="signal-chain">${circuit.nodes.map(node => `<li>${node}</li>`).join('')}</ol>
    <p>${circuit.detail}</p>
    <p class="signal-check">${circuit.checks}</p>
    <button class="control" type="button" data-inspect="${circuit.part}">Inspect related component</button>`;
}
for (const button of tabs) button.addEventListener('click', () => showCircuit(button.dataset.circuit));
showCircuit('power');
