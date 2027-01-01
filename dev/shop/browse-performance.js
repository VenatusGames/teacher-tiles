/* Suspend hover-only work during a scroll gesture, then restore it at rest. */
(() => {
  const selector='.sticker-picker-results,.theme-picker-results,.shop-content';
  const timers=new WeakMap();
  document.addEventListener('scroll',event=>{
    const scroller=event.target;
    if(!(scroller instanceof Element)||!scroller.matches(selector))return;
    if(!timers.has(scroller))scroller.classList.add('is-browse-scrolling');
    clearTimeout(timers.get(scroller));
    timers.set(scroller,setTimeout(()=>{
      timers.delete(scroller);
      scroller.classList.remove('is-browse-scrolling');
    },160));
  },{capture:true,passive:true});

  // First-time emoji shaping can block opening the gallery. Measure only the
  // category glyphs, using their real fonts, in small idle slices after load.
  if(!window.requestIdleCallback||window.TeacherTilesDemo)return;
  window.addEventListener('load',()=>{
    let glyphs,context,index=0,stalls=0;
    function prepare(deadline){
      if(document.hidden)return;
      // Short deadlines are common during startup animations. Wait for a real
      // idle gap before touching computed styles, and give up on a busy page.
      if(deadline.timeRemaining()<5){
        if(++stalls<80)setTimeout(queue,60);
        return;
      }
      if(!glyphs){
        glyphs=[...document.querySelectorAll('.shop-category__art--stickers b'),
                ...document.querySelectorAll('.sticker-picker-art i')];
        if(!glyphs.length)return;
        context=document.createElement('canvas').getContext('2d');
        if(!context)return;
      }
      const start=performance.now();
      while(index<glyphs.length&&deadline.timeRemaining()>4&&performance.now()-start<6){
        const glyph=glyphs[index++];
        if(!glyph.isConnected||!glyph.textContent||glyph.closest('#sticker-shelf-content.is-active,#shop-modal.is-open'))continue;
        const css=getComputedStyle(glyph);
        context.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
        context.measureText(glyph.textContent);
      }
      if(index<glyphs.length)queue();
    }
    function queue(){requestIdleCallback(prepare)}
    setTimeout(queue,500);
  },{once:true});
})();
