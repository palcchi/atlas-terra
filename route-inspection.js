const panel = document.querySelector('#route-inspection');
const picker = panel.querySelector('select');
const drawing = panel.querySelector('svg');
const caption = panel.querySelector('output');

function shape(tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function showRoute(data, index) {
  const route = data.routes[index];
  const xs = route.points.map(p => p[0]), ys = route.points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  const span = Math.max(width, height, 4);
  const scale = span / 12;
  drawing.setAttribute('viewBox', [left + width/2 - span*0.95, top + height/2 - span*0.65,
                                   span*1.9, span*1.3].join(' '));
  const terminals = new Set([route.source, route.destination]);
  const elements = (data.lands || []).map(([pin,d]) => shape('path', {d,
    fill:terminals.has(pin)?'#dfbd8d':'#e1e3de'}));
  elements.push(...data.copper.map(([a,b,stroke]) => shape('line', {
    x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:'#c6cbc6', 'stroke-width':stroke, 'stroke-linecap':'round'
  })));
  let length = 0;
  route.widths_mm.forEach((stroke,i) => {
    const a = route.points[i], b = route.points[i+1];
    length += Math.hypot(b[0]-a[0], b[1]-a[1]);
    elements.push(shape('line', {x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:'#ba531e',
                                 'stroke-width':stroke, 'stroke-linecap':'round'}));
  });
  [0,route.points.length-1].forEach((i,end) => {
    const [x,y] = route.points[i];
    elements.push(shape('circle',{cx:x,cy:y,r:scale*0.24,fill:'#282c29'}));
    const label = shape('text',{x, y:y+(end?1:-0.55)*scale,'text-anchor':'middle',
      'font-size':scale*0.96, fill:'#252823', stroke:'#fafbf7','stroke-width':scale*0.18,'paint-order':'stroke'});
    label.textContent = end ? route.destination : route.source;
    elements.push(label);
  });
  drawing.replaceChildren(...elements);
  caption.textContent = route.net + ' · ' + length.toFixed(2) + ' mm · ' + data.layer;
}

async function inspect() {
  const response = await fetch(new URL('./assets/engineering/m23/control-routing.json', import.meta.url));
  if (!response.ok) throw Error('Route data unavailable');
  const data = await response.json();
  data.routes.forEach((r,i) => picker.add(new Option(r.net+' · '+r.source+' → '+r.destination,i)));
  const initial = data.routes.findIndex(r=>r.source==='U1.8');
  picker.selectedIndex = Math.max(initial,0);
  picker.onchange = () => showRoute(data,picker.selectedIndex);
  picker.onchange();
  panel.hidden = false;
}
if (new URLSearchParams(location.search).get('pcb') !== 'bench') inspect().catch(console.warn);
