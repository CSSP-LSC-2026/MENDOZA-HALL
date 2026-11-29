// One sheet, one timeline: unseal -> flip the flap -> lift -> expand to read.
// CSS animates transforms/opacity; JS only measures once and manages focus/state.
export function bindWelcomeLetter({doc=document,reducedMotion=false}={}){
  const win=doc.defaultView,intro=doc.getElementById('intro'),envelope=doc.getElementById('envelope'),paper=doc.getElementById('paper'),seal=doc.getElementById('seal');
  let fallback,autoTimer,focusFrame,returnFocus;
  function finish(){
    win.clearTimeout(fallback);
    if(!intro.classList.contains('show')||!intro.classList.contains('opening'))return;
    intro.classList.add('reading');paper.inert=false;paper.scrollTop=0;paper.focus({preventScroll:true});
  }
  function showIntro(){
    win.clearTimeout(fallback);win.clearTimeout(autoTimer);win.cancelAnimationFrame(focusFrame);returnFocus=doc.activeElement;
    intro.classList.remove('opening','reading');intro.classList.add('show');intro.inert=false;intro.setAttribute('aria-hidden','false');
    paper.inert=true;paper.scrollTop=0;seal.setAttribute('aria-expanded','false');
    const focusSeal=()=>{
      if(!intro.classList.contains('show')||intro.classList.contains('opening'))return;
      // Visibility remains hidden until the first transition frame is painted.
      if(win.getComputedStyle(seal).visibility==='visible')seal.focus({preventScroll:true});
      else focusFrame=win.requestAnimationFrame(focusSeal);
    };
    focusFrame=win.requestAnimationFrame(focusSeal);
  }
  function openLetter(){
    if(intro.classList.contains('opening'))return;
    win.clearTimeout(autoTimer);win.cancelAnimationFrame(focusFrame);
    // The folded sheet fits the pocket's width; extraction stays on screen even
    // on a short landscape phone. Final centering uses the same paper element.
    const width=Math.min(320,win.innerWidth-48),scale=Math.min(.68,(width-28)/paper.offsetWidth);
    const height=paper.offsetHeight;
    envelope.style.setProperty('--letter-scale',scale);
    envelope.style.setProperty('--letter-lift',`${-Math.min(height*scale*.88,win.innerHeight/2-24)}px`);
    envelope.style.setProperty('--letter-end',`${-height/2}px`);
    intro.classList.add('opening');seal.setAttribute('aria-expanded','true');envelope.focus({preventScroll:true});
    if(reducedMotion)finish();else fallback=win.setTimeout(finish,1900);
  }
  function closeIntro(){
    win.clearTimeout(fallback);win.clearTimeout(autoTimer);win.cancelAnimationFrame(focusFrame);
    if(doc.getElementById('introHide').checked)try{win.localStorage.setItem('mendoza_welcome_hidden','1');}catch{}
    intro.classList.remove('show');intro.inert=true;intro.setAttribute('aria-hidden','true');paper.inert=true;
    const target=returnFocus&&returnFocus!==doc.body&&returnFocus.isConnected?returnFocus:doc.getElementById('brandTitle');target.focus({preventScroll:true});
  }
  paper.addEventListener('animationend',e=>{if(e.target===paper&&e.animationName==='letterOpen')finish();});
  seal.onclick=openLetter;doc.getElementById('introGo').onclick=closeIntro;doc.getElementById('brandTitle').onclick=showIntro;
  doc.getElementById('brandTitle').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showIntro();}});
  intro.onclick=e=>{if(e.target===intro||e.target===envelope){if(intro.classList.contains('reading'))closeIntro();}};
  intro.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const controls=intro.classList.contains('reading')?[...paper.querySelectorAll('input,button')]:[intro.classList.contains('opening')?envelope:seal];
    const index=controls.indexOf(doc.activeElement),next=controls[(index+(e.shiftKey?-1:1)+controls.length)%controls.length];
    e.preventDefault();next.focus({preventScroll:true});
  });
  win.addEventListener('resize',()=>{if(intro.classList.contains('opening')&&!intro.classList.contains('reading'))finish();});
  intro.inert=true;intro.setAttribute('aria-hidden','true');
  // Cancel this pending first-visit opening whenever the letter is manually
  // opened or dismissed; otherwise a fast visit can reopen it over the map.
  try{if(win.localStorage.getItem('mendoza_welcome_hidden')!=='1')autoTimer=win.setTimeout(showIntro,700);}catch{autoTimer=win.setTimeout(showIntro,700);}
  return {showIntro,openLetter,closeIntro};
}
