'use strict';
(() => {
  const films=Array.from(document.querySelectorAll('.cinema-film'));
  const hero=document.querySelector('.hero'), intro=document.querySelector('#intro');
  const viewer=document.querySelector('#viewer'), toggle=document.querySelector('#cinema-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  const cart=document.querySelector('#mobility-video'), cartToggle=document.querySelector('#mobility-toggle');
  if(films.length!==3||!hero||!toggle||!cart||!cartToggle)return;
  let wanted=0,shown=-1,heroVisible=false,cartVisible=false;
  const save = () => motion.matches || connection?.saveData || ['slow-2g','2g'].includes(connection?.effectiveType);
  const compact = matchMedia('(max-width:900px)').matches || connection?.effectiveType==='3g';
  let paused=Boolean(save()),cartPaused=paused;
  let version=0,pending=-1;
  function icon(button,isPaused,label){
    button.setAttribute('aria-label',(isPaused?'Reproduzir ':'Pausar ')+label);
    button.querySelector('use').setAttribute('href',isPaused?'#play':'#pause');
  }
  function load(video){
    if(!video.getAttribute('src')){video.muted=true;video.defaultMuted=true;video.src=(compact||save())?video.dataset.src.replace('-1280','-864'):video.dataset.src;}
  }
  function allowed(){return heroVisible&&!document.hidden&&!viewer.open&&(intro.hidden||intro.classList.contains('gone'))&&!paused;}
  function stopHero(){version++;pending=-1;films.forEach(v=>v.pause());}
  function syncHero(){
    icon(toggle,paused,'filme de abertura');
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
    }).catch(()=>{
      if(id!==version)return;
      pending=-1;paused=true;icon(toggle,true,'filme de abertura');
    });
  }
  // Garante que um pôster continue visível se um filme não puder ser baixado.
  function fallback(video) {
    if(video===cart) {
      cartPaused=true;
      cartToggle.hidden=true;
      cart.hidden=true;
    } else {
      stopHero();
      paused=true;
      toggle.hidden=true;
      films.forEach(v=>v.classList.remove('is-visible'));
    }
  }
  [...films,cart].forEach(v=>v.addEventListener('error',()=>fallback(v)));
  toggle.addEventListener('click',()=>{paused=!paused;syncHero();});
  films.forEach((video,i)=>{
    video.addEventListener('ended',()=>{if(i===wanted&&allowed()){wanted=(i+1)%films.length;syncHero();}});
    // No WebKit, antecipar o carregamento de uma camada inativa pode suspender a decodificação.
    // A cena anterior continua no quadro até a reprodução da seguinte.
    if ('webkitSupportsFullscreen' in video) return;
    video.addEventListener('timeupdate',()=>{
      if(i!==wanted||paused||!allowed()||connection?.saveData||!Number.isFinite(video.duration))return;
      if(video.duration-video.currentTime<1.5){const next=films[(i+1)%films.length];if(!next.getAttribute('src')){next.preload='auto';load(next);}}
    });
  });
  function syncCart(){
    icon(cartToggle,cartPaused,'vídeo de mobilidade');
    if(!cartVisible||cartPaused||document.hidden||viewer.open||heroVisible){cart.pause();return;}
    load(cart);
    if(cart.paused)cart.play().catch(e=>{if(e.name==='AbortError')return;cartPaused=true;icon(cartToggle,true,'vídeo de mobilidade');});
  }
  cart.addEventListener('playing',()=>cart.classList.add('ready'),{once:true});
  cartToggle.addEventListener('click',()=>{cartPaused=!cartPaused;syncCart();});
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.target===hero)heroVisible=e.isIntersecting&&e.intersectionRatio>=.10;
      else cartVisible=e.isIntersecting&&e.intersectionRatio>=.2;
    }
    syncHero();syncCart();
  },{rootMargin:'-68px 0px 0px',threshold:[0,.10,.2]});
  observer.observe(hero);observer.observe(cart);
  new MutationObserver(()=>{syncHero();syncCart();}).observe(intro,{attributes:true,attributeFilter:['hidden','class']});
  new MutationObserver(()=>{syncHero();syncCart();}).observe(viewer,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',()=>{syncHero();syncCart();});
  function preferences(){
    if (save()) {paused=cartPaused=true;syncHero();syncCart();}
  }
  motion.addEventListener('change',preferences);
  connection?.addEventListener?.('change',preferences);
  icon(toggle,paused,'filme de abertura');icon(cartToggle,cartPaused,'vídeo de mobilidade');
})();
