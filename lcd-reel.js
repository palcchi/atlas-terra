import { apps, reelOffset } from './launcher.js';

export const lcdWidth = 217;
export const lcdHeight = 165;
export const dotUrl = './assets/reference/atlas-menu-dot.svg';
export const lcdBackground = '#cfcfcf';
const orange = '#ff7543';

// Centre, rotation and width of the capsules in Figma node 25:23.
const slots = [
  [9.22,42.47,-60,32.64], [23.24,57.35,-39,42.85],
  [29.09,79.65,-15,33], [42.5,102,0,55], [30.55,122.93,15,36],
  [24.63,143.08,30,39], [9.06,157.83,51,32.7],
];

function capsule(offset) {
  const slot = Math.max(0,Math.min(6,offset+3));
  const base = Math.floor(slot);
  const mix = slot-base;
  return slots[base].map((v,i)=>v+((slots[Math.min(6,base+1)][i])-v)*mix);
}

export function reelItems(position) {
  return apps.map((name,index)=>{
    const offset=reelOffset(position,index);
    const [x,y,angle,width]=capsule(offset);
    const distance=Math.abs(offset);
    return {
      name,x,y,angle,width,selected:distance<.5,
      opacity:Math.min(1,Math.max(0,(3.4-distance)*4)),
      label:offset > -1.55 && offset < 2.55,
    };
  });
}

export function drawReel(ctx, position, opacity, dot) {
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.fillStyle=lcdBackground;
  ctx.fillRect(0,0,lcdWidth,lcdHeight);
  // The physical 3D screen surround supplies the black frame.
  ctx.translate(-5*217/207,-5*165/155);
  ctx.scale(217/207,165/155);
  if (dot?.naturalWidth) ctx.drawImage(dot,8,99,5,5);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for (const item of reelItems(position)) {
    ctx.save();
    ctx.translate(item.x,item.y);
    ctx.rotate(item.angle*Math.PI/180);
    ctx.globalAlpha=opacity*item.opacity;
    ctx.fillStyle=item.selected?orange:'#000';
    ctx.beginPath();
    ctx.roundRect(-item.width/2,-7,item.width,14,7);
    ctx.fill();
    if (item.label) {
      ctx.fillStyle='#fff';
      ctx.font=item.selected?'600 11px Poppins, sans-serif':'400 9px Poppins, sans-serif';
      ctx.fillText(item.name,0,.6,item.width-4);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function reelMarkup() {
  return `<div class="sim-reel"><img src="${dotUrl}" alt="" width="5" height="5">${apps.map(name=>
    `<button type="button" data-app="${name}" aria-label="${name}"><span>${name}</span></button>`).join('')}</div>`;
}

export function positionReel(root, position) {
  const reel=root.querySelector('.sim-reel');
  if (!reel) return;
  for (const [i,item] of reelItems(position).entries()) {
    const button=reel.children[i+1];
    button.style.setProperty('--x',`${(item.x-5)/207*100}%`);
    button.style.setProperty('--y',`${(item.y-5)/155*100}%`);
    button.style.setProperty('--angle',`${item.angle}deg`);
    button.style.setProperty('--pill',`${item.width/207*100}cqw`);
    button.style.opacity=item.opacity;
    button.dataset.label=String(item.label);
    button.tabIndex=item.label?0:-1;
    button.setAttribute('aria-pressed',String(item.selected));
  }
}
