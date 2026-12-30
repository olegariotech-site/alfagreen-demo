'use strict';
(() => {
  const historyCount = document.querySelector('[data-history-count]');
  if (historyCount) {
    const target = 15;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, started = false, complete = false, observer;
    function finish() {
      complete = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      observer?.disconnect();
      historyCount.textContent = String(target);
    }
    function start() {
      if (started || complete) return;
      started = true;
      observer.disconnect();
      if (motion.matches || document.hidden) return finish();
      historyCount.textContent = '0';
      const began = performance.now();
      function tick(now) {
        if (complete) return;
        const progress = Math.min(1,Math.max(0,(now-began)/1500));
        historyCount.textContent = String(Math.round(target*(1-Math.pow(1-progress,3))));
        if (progress<1) frame = requestAnimationFrame(tick);
        else finish();
      }
      frame = requestAnimationFrame(tick);
    }
    if (motion.matches || !('IntersectionObserver' in window)) finish();
    else {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.2)) start();
      },{threshold:[0,.2]});
      observer.observe(document.querySelector('#historia'));
      motion.addEventListener('change',()=>{if(motion.matches)finish();});
      document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)finish();});
    }
  }
  const group = document.querySelector('.lithium-voltages');
  if (!group) return;
  const items = Array.from(group.querySelectorAll('[data-voltage]')).map(node => ({node,target:Number(node.dataset.voltage)}));
  if (!items.length || items.some(({target}) => !Number.isFinite(target) || target <= 0)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, started = false, complete = false, observer;
  const set = (ratio) => items.forEach(({node,target}) => {node.textContent=String(Math.round(target*ratio));});
  function finish() {
    complete = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    set(1);
  }
  if (motion.matches || !('IntersectionObserver' in window)) return finish();
  function start() {
    if (started || complete) return;
    started = true;
    observer.disconnect();
    if (motion.matches || document.hidden) return finish();
    set(0);
    const began = performance.now();
    function tick(now) {
      if (complete) return;
      const p = Math.min(1,Math.max(0,(now-began)/1600));
      set(1-Math.pow(1-p,3));
      if (p < 1) frame = requestAnimationFrame(tick);
      else finish();
    }
    frame = requestAnimationFrame(tick);
  }
  observer = new IntersectionObserver(entries => {
    if (entries.some(e=>e.isIntersecting && e.intersectionRatio>=.25)) start();
  },{threshold:[0,.25]});
  observer.observe(group);
  motion.addEventListener('change',()=>{if(motion.matches)finish();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)finish();});
})();
