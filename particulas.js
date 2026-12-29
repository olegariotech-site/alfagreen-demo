'use strict';
self.onmessage = ({data}) => {
  const {surface,bitmap:mark,size,elapsed} = data;
  const ctx = surface.getContext('2d', {alpha:false});
  const w = surface.width, h = surface.height;
  const clamp = n => Math.min(1,Math.max(0,n));
  const began = performance.now()-elapsed;
  const scheduleFrame = fn => setTimeout(() => fn(performance.now()), 32);
  const mask = new OffscreenCanvas(160,120);
  const m = mask.getContext('2d', {willReadFrequently:true});
  m.drawImage(mark, 0, 0, 160, 120);
  const pixels = m.getImageData(0, 0, 160, 120).data;
  mark.close();
  const points = [];
  const colors = ['#a2ed79','#76bb95','#dfe6e0','#d1b378','#349b62'];
  const density = w < 680 ? 4 : 2;
  for (let y = 0; y < 120; y += density) {
    for (let x = 0; x < 160; x += density) {
      if (pixels[(y*160+x)*4+3] < 125) continue;
      points.push({
        x:(x-80)*size/160, y:(y-60)*size/160, r:Math.random()*.8+.2,
        a:Math.random()*Math.PI*2, z:Math.random(), c:colors[points.length%5]
      });
    }
  }
  points.sort((a,b) => a.c > b.c ? 1 : a.c < b.c ? -1 : 0);
  let lastFrame = 0;
  function draw(now) {

    if (now-lastFrame<28) return void scheduleFrame(draw);
    lastFrame = now;
    const t = now-began;
    const fade = clamp((1900-t)/520);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#010101';
    ctx.fillRect(0,0,w,h);
    ctx.globalAlpha = fade * clamp(t/420);
    let currentColor;
    for (const p of points) {
      const d = (1-clamp((t-p.z*260)/1230))**2;
      const a = p.a + 2*d;
      const r = d*p.r*Math.max(w,h)*.83;
      const size = (1.6+1.65*p.z)*(1+d*1.4);
      if (currentColor !== p.c) ctx.fillStyle = currentColor = p.c;
      ctx.fillRect(Math.round(w/2+p.x+r*Math.cos(a)),Math.round(h/2+p.y+r*Math.sin(a)),Math.round(size),Math.round(size));
    }
    if (t < 1900) scheduleFrame(draw);
  }
  scheduleFrame(draw);

};
