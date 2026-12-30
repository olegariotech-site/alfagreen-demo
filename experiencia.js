'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width:901px)');
  const clamp = n => Math.min(1, Math.max(0, n));
  const loader = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const image = entry.target;
      image.src = image.dataset.image;
      loader.unobserve(image);
    });
  }, {rootMargin: '220px 450px'});
  all('img[data-image]').forEach(image => loader.observe(image));
  const batteryFigure = $('.battery-cinema');
  const choicesPower = all('[data-tech]');
  choicesPower.forEach((button, i) => button.onclick = () => {
    choicesPower.forEach(b => b.setAttribute('aria-pressed',String(b===button)));
    batteryFigure.classList.toggle('lead-bank', i===0);
    $('#lead-product').setAttribute('aria-hidden', String(i!==0));
    $('#battery-product').setAttribute('aria-hidden',String(i===0));
    $('#battery-caption span').textContent = i===0 ?
      'Várias baterias trabalham em conjunto. Nos modelos inundados, é preciso verificar o nível de água.' :
      'Um módulo de lítio pode substituir o banco de baterias, conforme o projeto.';
  });
  const head = $('header');
  const menu = $('.menu');
  function openMenu(open) {
    head.classList.toggle('opened', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.onclick = () => openMenu(!head.classList.contains('opened'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) openMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && head.classList.contains('opened')) {
      openMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!head.contains(e.target)) openMenu(false);
  });
  menu.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && head.classList.contains('opened')) {
      e.preventDefault();
      $('nav a').focus();
    }
  });
  wide.addEventListener('change', () => openMenu(false));

  // A tela de abertura nunca bloqueia a rolagem ou a entrada por um link direto.
  const intro = $('#intro');
  const hero = $('.hero');
  const clips = all('.clip');
  const viewer = $('#viewer');
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) viewer.querySelector('video')?.pause();
  });
  function opening() {
    let done = false;
    let worker;
    const began = performance.now();
    function finish(immediate = false) {
      if (done) return;
      done = true;
      worker?.terminate();
      intro.classList.add('gone');
      if (immediate) intro.hidden = true;
      else setTimeout(() => { intro.hidden = true; }, 490);
      if (!reduced.matches && !location.hash) hero.classList.add('arrive');
    }
    if (reduced.matches || location.hash || scrollY > 30) return finish(true);
    intro.hidden = false;
    setTimeout(() => finish(), 2540);
    $('#intro button').onclick = () => finish(true);
    window.addEventListener('scroll', () => finish(true), {once:true, passive:true});
    document.addEventListener('keydown', e => {
      if (done) return;
      if (e.key === 'Tab' && document.activeElement === document.body) {
        e.preventDefault();
        $('#intro button').focus();
      } else if (e.key === 'Escape' || e.key === 'Tab') finish(true);
    });
    const mark = $('.origin img');
    const canvas = $('#intro canvas');

    mark.decode().then(() => {
      if (done) return;
      const w = canvas.width = innerWidth;
      const h = canvas.height = innerHeight;
      const size = mark.clientWidth;
      // A amostragem considera o canal alfa do logotipo fornecido, sem redesenhar a marca.
      setTimeout(() => { if (!done) intro.classList.add('locked'); },Math.max(0,1330-(performance.now()-began)));
      setTimeout(() => finish(), Math.max(0,2200-(performance.now()-began)));
      if (canvas.transferControlToOffscreen && window.Worker && location.protocol !== 'file:') {
        try {
          worker = new Worker('particulas.js');
          const surface = canvas.transferControlToOffscreen();
          worker.onerror = () => { if (!done) intro.classList.add('locked'); };
          createImageBitmap(mark).then(bitmap => {
            if (done) return bitmap.close();
            worker.postMessage({surface,bitmap,size,elapsed:performance.now()-began},[surface,bitmap]);
          }).catch(() => intro.classList.add('locked'));
          return;
        } catch { /* Degradação para canvas local quando disponível. */ }
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return finish(true);
      const mask = document.createElement('canvas');
      mask.width = 160;
      mask.height = 120;
      const m = mask.getContext('2d', {willReadFrequently:true});
      m.drawImage(mark, 0, 0, 160, 120);
      const pixels = m.getImageData(0, 0, 160, 120).data;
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
        if (done) return;
        if (reduced.matches || innerWidth !== w) return finish(true);
        if (now-lastFrame<28) return void requestAnimationFrame(draw);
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
        if (t < 1900) requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    }).catch(() => finish(true));
  }
  opening();

  // O documento continua a controlar a rolagem. Só mudam as transformações visuais.
  const steps = all('.journey li');
  const cards = all('.cards article');
  const tiles = all('.mosaic button');
  const macro = $('.macro img');
  const workshop = $('.workshop');
  workshop.addEventListener('toggle',schedule);
  // Mobile: apenas elementos próximos da tela recebem movimento.
  const chapters = all('#historia .history-copy h2, #servicos .heading h2, #recuperacao .heading h2, #corte h2, #energia h2, #mobilidade .heading h2, #filmes .heading h2, #assistencia h2');
  chapters.forEach(el=>el.classList.add('chapter-reveal'));
  const chapterPhoto = $('.history-photo');
  const mobilityFilm = $('.mobility-film');
  const mobileMotion = matchMedia('(max-width:900px)');
  const near = new Set();
  const motionTargets = [...chapters,...cards,...steps,...tiles,$('.macro'),batteryFigure,chapterPhoto,mobilityFilm].filter(Boolean);
  const motionObserver = new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting)near.add(e.target);else near.delete(e.target);});
    schedule();
  },{rootMargin:'220px 0px'});
  motionTargets.forEach(el=>motionObserver.observe(el));
  const relevant = el => near.has(el);
  const enterProgress = el => clamp((innerHeight*.94-el.getBoundingClientRect().top)/(innerHeight*.48));
  const sections = all('nav a').map(link => [link, $(link.hash)]);
  const reel = $('.reel');
  const meter = $('.meter span');
  function meterPosition() {
    if (!reel.clientWidth) return;
    const fraction = reel.clientWidth / reel.scrollWidth;
    meter.style.width = (100*fraction)+'%';
    meter.style.transform = 'translateX('+(reel.scrollLeft/reel.clientWidth*100)+'%)';
  }
  function moveReel(dir) {
    const width = clips[1].offsetLeft - clips[0].offsetLeft;
    const end = reel.scrollWidth - reel.clientWidth;
    const dest = dir > 0 && reel.scrollLeft > end-2 ? 0 :
      dir < 0 && reel.scrollLeft < 2 ? end : reel.scrollLeft + dir*width;
    reel.scrollTo({left:dest,behavior:reduced.matches?'instant':'smooth'});
  }
  reel.addEventListener('scroll', meterPosition, {passive:true});
  $('#filmes .next').onclick = () => moveReel(1);
  $('#filmes .prev').onclick = () => moveReel(-1);
  let waiting = false;
  let lastAtTop = true;
  const progress = el => {
    const box = el.getBoundingClientRect();
    return clamp((innerHeight-box.top)/(innerHeight+box.height));
  };
  function paint() {
    waiting = false;
    const animate = !reduced.matches && !navigator.connection?.saveData;
    head.classList.toggle('compact', scrollY > 44);
    for (const [link,section] of sections) {
      const box = section.getBoundingClientRect();
      if (box.top<=130 && box.bottom>=130) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    lastAtTop = scrollY < 8;
    // Cada etapa tem seu próprio espaço. O movimento é aplicado à fotografia,
    // nunca ao texto ou a uma camada sticky compartilhada com as outras etapas.
    if (workshop.open) steps.forEach(li => {
      const figure=li.querySelector('figure');
      if(!relevant(li) && animate)return;
      const p=animate?enterProgress(li):1;
      figure.style.setProperty('--step-scale',(0.985+.015*p).toFixed(3));
      figure.style.setProperty('--step-tilt',((1-p)*3).toFixed(2)+'deg');
      figure.style.setProperty('--step-glow',(0.76+.24*p).toFixed(3));
      li.classList.remove('past','current');
      figure.style.zIndex='';
      figure.style.transform='';
    });
    cards.forEach((card,i) => {
      if (!relevant(card)) return;
      const r = 1 - clamp(progress(card)*2.95 - (wide.matches?(i%3)*.11:0));
      card.style.transform = '';
      card.style.setProperty('--card-scale',(animate?1.045+r*.035:1).toFixed(3));
      card.style.setProperty('--card-tilt',(animate?r*2.5:0).toFixed(2)+'deg');
    });
    if(relevant($('.macro'))){const position=progress($('.macro'))-.5;macro.style.transform=animate?'scale(1.13) rotate('+position*11+'deg)':'';}
    const expansion = tiles.some(relevant) ? clamp(progress($('.mosaic'))*2.4) : 0;
    tiles.forEach((item,i) => {
      if(relevant(item))item.style.transform = animate ? 'scale('+(1-(1-expansion)*(i===2?.015:.035))+')' : '';
    });

    if (batteryFigure && (relevant(batteryFigure)||!animate)) {
      const p = animate ? clamp(progress(batteryFigure)*2.15) : 1;
      if (p > .68) batteryFigure.classList.add("revealed");
      batteryFigure.style.setProperty('--battery-y',((1-p)*32).toFixed(1)+'px');
      batteryFigure.style.setProperty('--battery-rx',((1-p)*9).toFixed(1)+'deg');
      batteryFigure.style.setProperty('--battery-scale',(0.93+.07*p).toFixed(3));
      batteryFigure.style.setProperty('--battery-glow',(0.5+.5*p).toFixed(2));
    }
    if(mobileMotion.matches) {
      chapters.forEach(el=>{
        if(!relevant(el)&&animate)return;
        const p=animate?enterProgress(el):1;
        el.style.setProperty('--chapter-y',((1-p)*22).toFixed(1)+'px');
        el.style.setProperty('--chapter-opacity',(0.76+.24*p).toFixed(3));
      });
      if(chapterPhoto&&relevant(chapterPhoto))chapterPhoto.style.setProperty('--photo-scale',(animate?1.025+(1-enterProgress(chapterPhoto))*.065:1).toFixed(3));
      if(mobilityFilm&&relevant(mobilityFilm))mobilityFilm.style.setProperty('--mobility-scale',(animate?1+(1-enterProgress(mobilityFilm))*.06:1).toFixed(3));
    }
  }
  function schedule() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  }
  function setupMotion() {
    document.body.classList.toggle('motion',!reduced.matches && !navigator.connection?.saveData);
    schedule();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize', () => { lastAtTop = false; setupMotion(); });
  reduced.addEventListener('change',() => {
    setupMotion();
  });
  setupMotion();
  new ResizeObserver(meterPosition).observe(reel);
  const cut = [
    $('#cut-info').textContent,
    'A retífica corrige irregularidades na geometria do cilindro ou da contrafaca. A inspeção determina se a peça pode ser recuperada.',
    'Informe a marca, o modelo ou o código da peça. A equipe pode conferir a compatibilidade de cilindros, contrafacas e outros componentes.'
  ];
  function selector(group,change) {
    const choices = all(group+' button');
    choices.forEach((button,i) => button.onclick = () => {
      choices.forEach(b => b.setAttribute('aria-pressed',String(b===button)));
      change(i);
    });
  }
  selector('#corte .options',i => { $('#cut-info').textContent = cut[i]; });

  const cars = all('.carousel-track figure');
  const gallery = $('#mobilidade');
  const track = $('.carousel');
  const flow = $('.carousel-flow');
  const scene = $('.carousel-scene');
  let index = 0;
  let concepts = false;
  let galleryFrame = false;
  const bounded = value => Math.max(0,Math.min(cars.length-1,value));
  function updateActive(next) {
    index = bounded(next);
    cars.forEach((item,i) => {
      const image = item.querySelector('img');
      const caption = item.querySelector('figcaption');
      const active = i===index;
      item.setAttribute('aria-label','Carrinho '+(i+1)+' de '+cars.length);
      item.setAttribute('aria-hidden',String(!active));
      caption.textContent = concepts ? item.dataset.captionIllustration : item.dataset.captionReal;
      image.alt = concepts ? 'Ilustração conceitual: '+image.dataset.realAlt : image.dataset.realAlt;
    });
    $('#count').textContent = 'Imagem '+(index+1)+' de '+cars.length+' · '+(concepts?'ilustração conceitual':'acervo real');
    $('.carts .prev').disabled = index===0;
    $('.carts .next').disabled = index===cars.length-1;
  }
  function centerSlide(target,behavior = reduced.matches?'instant':'smooth') {
    const card = cars[bounded(target)];
    const cardBox = card.getBoundingClientRect();
    const railBox = track.getBoundingClientRect();
    const offset = cardBox.left+cardBox.width/2-(railBox.left+railBox.width/2);
    track.scrollTo({left:track.scrollLeft+offset,behavior});
  }
  function usesFlow() { return gallery.classList.contains('cinematic-flow'); }
  function paintGallery() {
    galleryFrame = false;
    if (!usesFlow()) {
      const railCenter = track.getBoundingClientRect().left+track.clientWidth/2;
      const closest = cars.reduce((best,item,i) => {
        const box = item.getBoundingClientRect();
        const distance = Math.abs(box.left+box.width/2-railCenter);
        return distance<best.distance ? {i,distance} : best;
      },{i:index,distance:Infinity});
      if (closest.i!==index) updateActive(closest.i);
      return;
    }
    const runway = Math.max(1,flow.offsetHeight-scene.offsetHeight);
    const progress = bounded((-flow.getBoundingClientRect().top/runway)*(cars.length-1));
    const step = Math.max(280,Math.min(980,track.clientWidth*.66));
    cars.forEach((item,i) => {
      const delta = i-progress;
      const distance = Math.abs(delta);
      item.style.setProperty('--slide-x',(delta*distance*distance*step).toFixed(1)+'px');
      item.style.setProperty('--slide-scale',(1-Math.min(distance,1.55)*.18).toFixed(3));
      item.style.setProperty('--slide-opacity',Math.max(0,1-distance*.53).toFixed(3));
      item.style.setProperty('--slide-turn',(-Math.max(-1,Math.min(1,delta))*5).toFixed(2)+'deg');
      item.style.setProperty('--slide-z',String(Math.round(100-distance*10)));
      item.style.setProperty('--slide-caption-opacity',distance<.5?'1':'0');
    });
    const nearest = bounded(Math.round(progress));
    if (nearest!==index) updateActive(nearest);
  }
  function scheduleGallery() {
    if (galleryFrame) return;
    galleryFrame = true;
    requestAnimationFrame(paintGallery);
  }
  function updateFlowMode() {
    const enabled = wide.matches&&!reduced.matches&&!navigator.connection?.saveData;
    gallery.classList.toggle('cinematic-flow',enabled);
    cars.forEach(item => item.style.removeProperty('--slide-x'));
    if (enabled) scheduleGallery();
    else { updateActive(index); centerSlide(index,'instant'); }
  }
  function navigate(by) {
    const target = bounded(index+by);
    if (target===index) return;
    if (usesFlow()) {
      const runway = Math.max(0,flow.offsetHeight-scene.offsetHeight);
      const flowTop = flow.getBoundingClientRect().top+scrollY;
      window.scrollTo({top:flowTop+runway*target/(cars.length-1),behavior:reduced.matches?'instant':'smooth'});
    } else {
      updateActive(target);
      centerSlide(target);
    }
  }
  cars.forEach(item => { item.querySelector('img').dataset.realAlt = item.querySelector('img').alt; });
  track.addEventListener('keydown',event => {
    if (event.target!==track) return;
    if (event.key==='ArrowRight') { event.preventDefault(); navigate(1); }
    if (event.key==='ArrowLeft') { event.preventDefault(); navigate(-1); }
  });
  track.addEventListener('scroll',scheduleGallery,{passive:true});
  addEventListener('scroll',scheduleGallery,{passive:true});
  addEventListener('resize',scheduleGallery,{passive:true});
  wide.addEventListener('change',updateFlowMode);
  reduced.addEventListener('change',updateFlowMode);
  navigator.connection?.addEventListener?.('change',updateFlowMode);
  $('.carts .prev').onclick = () => navigate(-1);
  $('.carts .next').onclick = () => navigate(1);
  updateActive(0);
  updateFlowMode();
  selector('.types',i => {
    concepts = i===1;
    track.setAttribute('aria-label',concepts?'Ilustrações de carrinhos de golfe':'Fotos reais de carrinhos de golfe');
    cars.forEach(item => {
      const img = item.querySelector('img');
      loader.unobserve(img);
      img.src = concepts ? img.dataset.ia : img.dataset.real;
    });
    updateActive(index);
    if (!usesFlow()) centerSlide(index,'instant');
    scheduleGallery();
  });

  // Um único player sob demanda, com descrição equivalente dos vídeos sem som.
  function showMedia(node,caption) {
    $('.media').replaceChildren(node);
    $('#caption').textContent = caption;
    viewer.showModal();
    $('.close').focus();
  }
  tiles.forEach(tile => tile.onclick = () => {
    const img = tile.querySelector('img').cloneNode();
    img.loading = 'eager';
    img.src = img.dataset.image;
    showMedia(img,img.alt);
  });
  function play(clip) {
    const film = document.createElement('video');
    film.controls = film.playsInline = film.muted = true;
    film.setAttribute('aria-describedby','caption');
    film.setAttribute('aria-label',clip.querySelector('strong').textContent);
    film.poster = clip.querySelector('img').dataset.image;
    film.preload = 'metadata';
    film.src = clip.dataset.src;
    showMedia(film,clip.dataset.desc);
    film.play().catch(() => { /* Os controles nativos continuam disponíveis. */ });
  }
  clips.forEach(clip => clip.onclick = () => play(clip));
  $('#watch').onclick = () => play(clips[5]);
  $('.close').onclick = () => viewer.close();
  viewer.addEventListener('click',e => { if (e.target===viewer) viewer.close(); });
  viewer.addEventListener('close',() => {
    const film = viewer.querySelector('video');
    if (film) {
      film.pause();
      film.removeAttribute('src');
      film.load();
    }
    $('.media').replaceChildren();
  });

  // Os campos ficam nesta aba. O link só é composto após revisão e ação explícita.
  const form = $('#request');
  const fieldsets = all('fieldset');
  const stage = $('#stage');
  const back = $('#back');
  const review = $('#review');
  let step = 0;
  // O tipo de equipamento restringe os serviços e os campos que entram no pedido.
  const kind = $('#kind'), service = $('#service'), voltage = $('#voltage');
  const urgency = $('#urgency'), notes = $('#symptoms');
  const services = {
    machine:'Manutenção de máquina', preventive:'Manutenção preventiva',
    repair:'Manutenção corretiva', hydraulic:'Revisão hidráulica ou elétrica',
    restore:'Recuperação mecânica e estrutural', cut:'Afiação e retífica',
    parts:'Compra de peças', cart:'Manutenção de carrinho', rebuild:'Recuperação de carrinho',
    conversion:'Conversão para lítio', kit:'Kit completo de lítio', battery:'Bateria de lítio',
    charger:'Carregador ou indicador de carga', other:'Outra solicitação'
  };
  const choices = [
    [], ['machine','preventive','repair','hydraulic','restore','parts','other'],
    ['cut','parts','other'], ['cart','rebuild','conversion','kit','parts','other'],
    ['kit','battery','charger','conversion','other'], ['other']
  ];
  const picked = () => service.selectedOptions[0]?.dataset.key;
  function reveal(field, enabled) {
    field.closest('label').hidden = !enabled;
    field.disabled = !enabled;
    if (!enabled) field.value = '';
  }
  function tailor() {
    const key = picked();
    const energy = ['kit','battery','charger','conversion'].includes(key) || kind.selectedIndex===4;
    const fault = ['machine','repair','hydraulic','restore','cart','rebuild'].includes(key);
    reveal(voltage, energy);
    reveal(urgency, fault);
    notes.required = fault || key === 'other';
    const label = fault ? 'Sintomas ou motivo da revisão' : key==='parts' ? 'Peça ou código de referência' :
      energy ? 'Uso do veículo e autonomia desejada' : 'Detalhes do pedido';
    $('#detail-label').textContent = label+(notes.required?'':' (opcional)');
    notes.placeholder = fault?'O que mudou no funcionamento?':key==='parts'?'Qual componente você procura?':
      energy?'Descreva uma jornada típica de uso.':'Conte o que precisa.';
    $('#model').placeholder = kind.selectedIndex===1?'Ex.: Toro Greensmaster, se souber':'Se souber, informe a referência';
  }
  function populate(key) {
    const list = choices[kind.selectedIndex] || [];
    service.replaceChildren(new Option(list.length?'Selecione':'Escolha o equipamento',''));
    for (const k of list) {
      const option = new Option(services[k]);
      option.dataset.key = k;
      service.add(option);
    }
    service.disabled = !list.length;
    if (key || list.length===1) service.value = services[key||list[0]];
    tailor();
  }
  function clearDetails() {
    notes.value = urgency.value = voltage.value = '';
    $('#model').value = '';
    $('#quantity').value = '1';
  }
  kind.onchange = () => { clearDetails(); populate(); };
  service.onchange = () => { notes.value = ''; tailor(); };
  populate();
  all('[data-request]').forEach(link => link.addEventListener('click', () => {
    const key = link.dataset.request;
    const target = key === 'kit' ? 4 : choices.findIndex(list=>list.includes(key));
    if (kind.selectedIndex !== target) clearDetails();
    else if (picked()!==key) notes.value = '';
    kind.selectedIndex = target;
    populate(key);
    goTo(0);
  }));

  function message() {
    return ['Olá, AlfaGreen! Gostaria de solicitar assistência técnica.','',
      ...Array.from(new FormData(form), ([k,v]) =>
        (k==='Necessidade'?$('#detail-label').textContent.replace(' (opcional)',''):k)+': '+(v.trim()||'Não informado'))
    ].join('\n');
  }
  function goTo(n) {
    step = n;
    fieldsets.forEach((field,i) => { field.hidden = n!==i; });
    stage.textContent = ['Equipamento','Detalhes do pedido','Revise o pedido'][n];
    $('#page').textContent = '0'+(n+1)+' / 03';
    $('#advance span').textContent = ['Continuar','Revisar pedido','Abrir WhatsApp'][n];
    review.hidden = n!==2;
    if (n===2) $('#review p').textContent = message();
    back.hidden = n===0;
    stage.focus({preventScroll:true});
    form.scrollIntoView({block:'start',behavior:'instant'});
  }
  back.onclick = () => goTo(step-1);
  form.onsubmit = event => {
    event.preventDefault();
    if (step===2) {
      const dest = $('.whatsapp').href+'?text='+encodeURIComponent($('#review p').textContent);
      window.location.assign(dest);
      return;
    }
    for (const field of fieldsets[step].elements) {
      if (field.disabled) continue;
      if (field.type==='text' || field.type==='textarea') field.value = field.value.trim();
      if (!field.reportValidity()) return;
    }
    goTo(step+1);
  };
  form.hidden = false;
  // Sem JavaScript, os links preservam o contato direto. Com o formulário ativo,
  // o destino fica logo abaixo do cabeçalho, mesmo nas telas mais baixas.
  all('a[href="#assistencia"]').forEach(link => { link.hash = 'request'; });
  $('.pitch .primary').addEventListener('click', () => goTo(0));
  if (location.hash === '#request' || location.hash === '#assistencia') {
    form.scrollIntoView({block:'start',behavior:'instant'});
  }
})();
