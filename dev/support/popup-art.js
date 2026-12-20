import {stickerPacks,stickerKey,stickerURL} from './popup-stickers.js?v=20261211-gallery';
const root = new URL('../',import.meta.url);
export const palette = {
  TeacherTiles: {
    coin: ['Coin','shop/coin.png'],
    crown: ['Premium crown','ui/subscriber-crown.svg'],
    logo: ['TeacherTiles','profile/teachertiles-profile-logo.png'],
    brush: ['Brush','draw-tools/brush.png'],
    pencil: ['Pencil','draw-tools/pencil.png'],
    lock: ['Lock','ui/lock.svg'],
    timer: ['Timer','tile-skins/freestanding-visual-timer.svg'],
    rainbow: ['Rainbow','tile-skins/rainbow-breath.svg'],
    planner: ['Planner','tile-skins/planner-book.svg'],
    eraser: ['Eraser','draw-tools/eraser.png']
  },
};
const art = new Map(Object.entries(palette.TeacherTiles));
for (const pack of stickerPacks) {
  const group = {};
  for (const item of pack.items) {
    const key = stickerKey(item);
    group[key] = [item.name,item];
    for(const variant of item.variants || [item]) art.set(stickerKey(variant),[variant.name,variant]);
  }
  palette[pack.name+' Stickers'] = {...palette[pack.name+' Stickers'], ...group};
}
export function graphicVariants(title,source) {
  const item = palette[title]?.[source]?.[1];
  return (item?.variants || []).map(v=>({key:stickerKey(v),emoji:v.emoji,src:v.src?stickerURL(v):undefined,name:v.name}));
}
export function graphicFamily(title,source) {
  return palette[title]?.[source]?.[1]?.family || source;
}
export function graphicURL(source) {
  if (art.has(source)) return source.startsWith('sticker-') ? stickerURL(art.get(source)[1]) : new URL('assets/'+art.get(source)[1],root).href;
  if (source?.startsWith('banners/')) return new URL(source,root).href;
  return '';
}
export function graphicName(source) {
  return art.get(source)?.[0] || decodeURIComponent(source.split('/').pop());
}
export function artFor(item) {
  // Existing designs derive their first block order from the old placement setting.
  const defaults = ['label','title','message'];
  defaults.splice(item.galleryPosition === 'bottom' ? 3 : item.galleryPosition === 'middle' ? 2 : 0,0,'gallery');
  const layout = item.layout || {};
  const blocks = layout.blocks || defaults.map(type => ({type,visible:true}));
  return {
    layout: {
      height: layout.height ?? 0, wide: !!layout.wide, align: layout.align || 'center',
      position: layout.position || 'center', blocks: blocks.map(block=>({...block}))
    },
    gallery: [...(item.gallery || (item.image ? [item.image] : []))],
    galleryPosition: item.galleryPosition || 'top',
    showIcon: item.showIcon !== false,
    graphics: (item.graphics || []).map(graphic => ({...graphic}))
  };
}
export function positionGraphic(image, graphic) {
  image.style.left = graphic.x+'%';
  image.style.top = graphic.y+'%';
  image.style.width = graphic.size+'%';
  image.style.transform = 'translate(-50%,-50%) rotate('+graphic.angle+'deg)';
}
export function graphicLayer(graphics) {
  const layer = document.createElement('div');
  layer.className = 'entrance-graphics';
  graphics.forEach((graphic,index) => {
    const src = graphicURL(graphic.source);
    if (!src) return;
    const image = new Image();
    image.src = src;
    image.alt = '';
    image.draggable = false;
    image.dataset.graphic = index;
    image.onerror = () => image.remove();
    positionGraphic(image,graphic);
    layer.append(image);
  });
  return layer;
}

export function imageGallery(paths, options) {
  const gallery = document.createElement('div');
  gallery.className = 'entrance-gallery';
  gallery.setAttribute('role','group');
  gallery.setAttribute('aria-label','Announcement images');
  const photo = new Image();
  photo.draggable = false;
  const missing = document.createElement('span');
  missing.textContent = 'Image unavailable';
  missing.hidden = true;
  photo.onerror = () => { photo.hidden = true; missing.hidden = false; };
  gallery.append(photo,missing);
  const controls = document.createElement('div');
  controls.className = 'entrance-gallery-nav';
  controls.innerHTML = `<button type="button" aria-label="Previous image"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>
    <span aria-live="polite"></span>
    <button type="button" aria-label="Next image"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>`;
  let index = Math.min(options.slide || 0, paths.length-1);
  function show(step) {
    index = (index + step + paths.length) % paths.length;
    photo.hidden = false;
    missing.hidden = true;
    photo.alt = graphicName(paths[index]).replace(/\.[^.]+$/,'');
    photo.src = graphicURL(paths[index]);
    controls.querySelector('span').textContent = (index+1)+' / '+paths.length;
    if (step) {
      options.changeSlide?.(index);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        photo.animate([{opacity:.45,transform:'translateX('+step*8+'px)'},{opacity:1,transform:'none'}],{duration:210});
      }
    }
  }
  if (paths.length > 1) {
    gallery.append(controls);
    controls.firstElementChild.onclick = () => show(-1);
    controls.lastElementChild.onclick = () => show(1);
    gallery.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      show(e.key === 'ArrowRight' ? 1 : -1);
    };
    let start;
    gallery.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
      start = e;
      gallery.setPointerCapture(e.pointerId);
    };
    gallery.onpointercancel = () => {start = null;};
    gallery.onpointerup = e => {
      if (start?.pointerId !== e.pointerId) return;
      const dx = e.clientX-start.clientX;
      if (Math.abs(dx)>35 && Math.abs(dx)>Math.abs(e.clientY-start.clientY)) show(dx>0 ? -1 : 1);
      start = null;
    };
  }
  show(0);
  return gallery;
}
