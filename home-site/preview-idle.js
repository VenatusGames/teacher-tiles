// Each live example parses a full board. Defer speculative loads while the
// visitor is moving through sections. Explicit clicks bypass this delay.
let lastScroll=0;
window.addEventListener('scroll',()=>{lastScroll=performance.now()},{passive:true});

export function afterScroll(start,delay=300){
  let timer;
  function check(){
    const remaining=delay-(performance.now()-lastScroll);
    if(remaining>0)timer=setTimeout(check,remaining);
    else start();
  }
  timer=setTimeout(check,delay);
  return ()=>clearTimeout(timer);
}

export function warmWhenVisible(element,start,delay){
  let cancel;
  const observer=new IntersectionObserver(([entry])=>{
    cancel?.();
    if(entry.isIntersecting)cancel=afterScroll(()=>{
      observer.disconnect();
      start();
    },delay);
  });
  observer.observe(element);
}
