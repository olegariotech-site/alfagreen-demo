'use strict';
(() => {
  const films=Array.from(document.querySelectorAll('.cinema-film'));
  const choices=Array.from(document.querySelectorAll('[data-choose]'));
  const hero=document.querySelector('.hero'), intro=document.querySelector('#intro');
  const viewer=document.querySelector('#viewer'), toggle=document.querySelector('#cinema-toggle');
  const number=document.querySelector('#cinema-number');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  const cart=document.querySelector('#mobility-video'), cartToggle=document.querySelector('#mobility-toggle');
  if(films.length!==3||choices.length!==3||!hero||!toggle||!cart||!cartToggle)return;
  let wanted=0,shown=-1,heroVisible=false,cartVisible=false;
  let paused=motion.matches||Boolean(connection?.saveData),cartPaused=paused;
  let version=0,pending=-1;
  function icon(button,isPaused,label){
    button.setAttribute('aria-label',(isPaused?'Reproduzir ':'Pausar ')+label);
    button.querySelector('use').setAttribute('href',isPaused?'#play':'#pause');
  }
  function load(video){
    if(!video.getAttribute('src')){video.muted=true;video.defaultMuted=true;video.src=video.dataset.src;}
  }
  function selection(i){
    number.textContent=String(i+1).padStart(2,'0');
    choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  function allowed(){return heroVisible&&!document.hidden&&!viewer.open&&(intro.hidden||intro.classList.contains('gone'))&&!paused;}
  function stopHero(){version++;pending=-1;films.forEach(v=>v.pause());}
  function syncHero(){
    icon(toggle,paused,'apresentação');
    if(!allowed()){stopHero();return;}
    if(pending===wanted)return;
    const target=films[wanted];
    if(shown===wanted&&!target.paused&&!target.ended)return;
    const id=++version,i=wanted;
    pending=i;
    films.forEach((v,j)=>{if(j!==i)v.pause();});
    load(target);
    if(target.ended){try{target.currentTime=0;}catch{}}
    target.play().then(()=>{
      if(id!==version||wanted!==i||!allowed()){if(wanted!==i||!allowed())target.pause();return;}
      pending=-1;
      // Só troca a camada depois de haver uma imagem decodificada.
      films.forEach((v,j)=>v.classList.toggle('is-visible',j===i));
      shown=i;
      selection(i);
    }).catch(()=>{
      if(id!==version)return;
      pending=-1;paused=true;icon(toggle,true,'apresentação');
    });
  }
  function choose(i){
    if(i!==wanted){version++;pending=-1;wanted=i;const v=films[i];if(v.readyState>0){try{v.currentTime=0;}catch{}}}
    selection(i);paused=false;syncHero();
  }
  choices.forEach((button,i)=>button.addEventListener('click',()=>choose(i)));
  toggle.addEventListener('click',()=>{paused=!paused;syncHero();});
  films.forEach((video,i)=>{
    video.addEventListener('ended',()=>{if(i===wanted&&allowed()){wanted=(i+1)%films.length;selection(wanted);syncHero();}});
    video.addEventListener('timeupdate',()=>{
      if(i!==wanted||paused||!allowed()||connection?.saveData||!Number.isFinite(video.duration))return;
      if(video.duration-video.currentTime<1.5){const next=films[(i+1)%films.length];if(!next.getAttribute('src')){next.preload='auto';load(next);}}
    });
  });
  function syncCart(){
    icon(cartToggle,cartPaused,'vídeo de mobilidade');
    if(!cartVisible||cartPaused||document.hidden||viewer.open||heroVisible){cart.pause();return;}
    load(cart);
    if(cart.paused)cart.play().catch(()=>{cartPaused=true;icon(cartToggle,true,'vídeo de mobilidade');});
  }
  cartToggle.addEventListener('click',()=>{cartPaused=!cartPaused;syncCart();});
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.target===hero)heroVisible=e.isIntersecting&&e.intersectionRatio>=.15;
      else cartVisible=e.isIntersecting&&e.intersectionRatio>=.2;
    }
    if(heroVisible&&!paused&&!connection?.saveData&&!films[0].getAttribute('src')){films[0].preload='auto';load(films[0]);}
    syncHero();syncCart();
  },{threshold:[0,.15,.2]});
  observer.observe(hero);observer.observe(cart);
  new MutationObserver(()=>{syncHero();syncCart();}).observe(intro,{attributes:true,attributeFilter:['hidden','class']});
  new MutationObserver(()=>{syncHero();syncCart();}).observe(viewer,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',()=>{syncHero();syncCart();});
  motion.addEventListener('change',()=>{paused=cartPaused=motion.matches||Boolean(connection?.saveData);syncHero();syncCart();});
  icon(toggle,paused,'apresentação');icon(cartToggle,cartPaused,'vídeo de mobilidade');
})();
