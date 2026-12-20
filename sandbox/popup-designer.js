import {artFor, graphicLayer, graphicName, graphicURL, graphicFamily, graphicVariants, palette, positionGraphic} from '../support/popup-art.js?v=20261211-layout';
import {createBannerPicker} from './banner-picker.js?v=20261211-entrance';

const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
function button(label,action,icon) {
  const b = document.createElement('button');
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label',label);
  b.textContent = icon || label;
  b.onclick = action;
  return b;
}

export function createDesigner(form, preview) {
  const find = selector => form.querySelector(selector);
  const controls = find('.popup-inspector');
  const stage = find('.popup-preview');
  const galleryList = find('.popup-slides');
  const tray = find('.popup-palette');
  const status = find('.popup-design-status');
  const size = find('[name=graphicSize]');
  const angle = find('[name=graphicAngle]');
  const tabs = [...form.querySelectorAll('[data-design-tab]')];
  let state, slide = 0, selected = -1, drag, ghost;
  function panel(name) {
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.designTab === name));
    for (const pane of form.querySelectorAll('[data-design-pane]')) pane.hidden = pane.dataset.designPane !== name;
    find('.popup-fields').scrollTop = 0;
    status.textContent = '';
    if (name === 'graphics') loadImages();
    else select(-1);
  }
  tabs.forEach(tab => tab.onclick = () => panel(tab.dataset.designTab));

  // Gallery order is independent of the free-positioned decorations.
  function slides() {
    galleryList.replaceChildren();
    find('.popup-icon-toggle').hidden = !!state.gallery.length;
    state.gallery.forEach((path,i) => {
      const row = document.createElement('div');
      const choose = button('Show image '+(i+1),()=>{slide = i; preview(); markSlide();});
      choose.textContent = '';
      const thumb = new Image();
      thumb.alt = '';
      thumb.src = graphicURL(path);
      const name = document.createElement('span');
      name.textContent = graphicName(path);
      choose.append(thumb,name);
      const move = delta => {
        state.gallery.splice(i,1);
        state.gallery.splice(i+delta,0,path);
        slide = i+delta;
        slides();
      };
      const up = button('Move image up',()=>move(-1),'↑');
      const down = button('Move image down',()=>move(1),'↓');
      up.disabled = i === 0;
      down.disabled = i === state.gallery.length-1;
      row.append(choose,up,down,button('Remove image',()=>{
        state.gallery.splice(i,1);
        slide = clamp(slide,0,Math.max(0,state.gallery.length-1));
        slides();
      },'×'));
      galleryList.append(row);
    });
    markSlide();
    preview();
  }
  function markSlide() {
    [...galleryList.children].forEach((row,i)=>row.firstElementChild.setAttribute('aria-pressed',String(i===slide)));
  }
  const blockList = find('.popup-block-list');
  const blockNames = {title:'Title',message:'Description',label:'Category Label',gallery:'Image Gallery',
    text:'Text',heading:'Heading',space:'Space',divider:'Divider'};
  const addButtons = form.querySelectorAll('[data-add-block]');
  function displayHeight() {
    find('[data-height]').textContent = state.layout.height ? state.layout.height+'% of width' : 'Auto';
  }
  for (const name of ['align','position','wide','canvasHeight']) {
    const input = form.elements[name];
    input.oninput = () => {
      if (name === 'canvasHeight') state.layout.height = +input.value;
      else state.layout[name] = name === 'wide' ? input.checked : input.value;
      displayHeight();
      preview();
    };
  }
  function showBlocks() {
    const blocks = state.layout.blocks;
    blockList.replaceChildren();
    for (const add of addButtons) add.disabled = blocks.length >= 16;
    blocks.forEach((block,i) => {
      const row = document.createElement('div');
      const bar = document.createElement('div');
      const label = document.createElement('strong');
      const name = blockNames[block.type];
      label.textContent = name;
      bar.append(label);
      function move(delta) {
        blocks.splice(i,1);
        blocks.splice(i+delta,0,block);
        showBlocks();
        preview();
        blockList.children[i+delta].scrollIntoView({block:'nearest'});
      }
      const up = button('Move '+name+' up',()=>move(-1),'↑');
      const down = button('Move '+name+' down',()=>move(1),'↓');
      up.disabled = !i;
      down.disabled = i === blocks.length-1;
      bar.append(up,down);
      row.append(bar);
      if (block.type === 'gallery') {
        bar.append(button('Edit gallery',()=>panel('content'),'Edit'));
      } else if ('visible' in block) {
        const toggle = button((block.visible?'Hide ':'Show ')+name,()=>{
          block.visible = !block.visible;
          showBlocks();
          preview();
        },block.visible?'Hide':'Show');
        toggle.setAttribute('aria-pressed',String(block.visible));
        bar.append(toggle);
      } else {
        bar.append(button('Remove '+name,()=>{
          blocks.splice(i,1);
          showBlocks();
          preview();
        },'×'));
        if (block.type !== 'divider') {
          const spacer = block.type === 'space';
          const input = document.createElement(spacer?'input':'textarea');
          if (spacer) {
            input.type = 'range';
            input.min = 1;
            input.max = 50;
            input.value = block.size;
          } else {
            input.rows = block.type === 'heading' ? 1 : 3;
            input.maxLength = block.type === 'heading' ? 90 : 600;
            input.value = block.text;
            input.placeholder = 'Enter '+name.toLowerCase()+'…';
          }
          input.setAttribute('aria-label',name);
          input.oninput = () => {
            if (spacer) block.size = +input.value;
            else block.text = input.value;
            preview();
          };
          row.append(input);
        }
      }
      blockList.append(row);
    });
  }
  for (const add of addButtons) add.onclick = () => {
    const type = add.dataset.addBlock;
    const block = {type};
    if (type === 'space') block.size = 12;
    if (type === 'text' || type === 'heading') block.text = '';
    state.layout.blocks.push(block);
    showBlocks();
    preview();
    blockList.lastElementChild.scrollIntoView({block:'nearest'});
    blockList.lastElementChild.querySelector('textarea')?.focus();
  };
  find('[name=icon]').onchange = event => {state.showIcon = event.target.checked; preview();};

  const fields = find('.popup-fields');
  const search = find('.popup-graphic-search input');
  const collection = find('.popup-graphic-search select');
  const groups = new Map([['TeacherTiles',[]],['Your Images',[]]]);
  function indexGroup(title,sources) {
    groups.set(title,sources.map(source=>{
      const name = graphicName(source);
      const variants=graphicVariants(title,source);
      if(!variants.length)variants.push({key:source,name});
      return {source,name,family:graphicFamily(title,source),variants,
        searchable:[title,...variants.map(v=>v.name)].join(' ').toLowerCase()};
    }));
  }
  for (const [title,items] of Object.entries(palette)) indexGroup(title,Object.keys(items));
  for (const title of groups.keys()) collection.add(new Option(title,title));

  const colors = new Map();
  const chunks = new WeakMap();
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!tray.contains(target)) continue;
      if (isIntersecting && !target.firstChild) {
        target.replaceChildren(...chunks.get(target).map(({source,name,family,variants})=>{
          const index=Math.max(0,variants.findIndex(v=>v.key===colors.get(family)));
          source=variants[index].key;
          const tile = button(name,event=>{if (!event.detail) add(source);});
          tile.dataset.source = source;
          const image = new Image();
          image.decoding = 'async';
          image.draggable = false;
          image.alt = '';
          image.src = graphicURL(source);
          tile.replaceChildren(image);
          if(variants.length===1)return tile;
          const entry=document.createElement('div');
          entry.className='popup-graphic-variants';
          function choose(i){
            const v=variants[i];
            source=v.key;
            colors.set(family,source);
            tile.dataset.source=source;
            tile.title=v.name;
            tile.setAttribute('aria-label',v.name);
            image.src=graphicURL(source);
          }
          choose(index);
          entry.append(tile,window.TeacherTilesStickerFamilies.selector(name,variants,index,choose));
          return entry;
        }));
      } else if (!isIntersecting && !target.contains(document.activeElement)) {
        target.replaceChildren();
      }
    }
  },{root:fields,rootMargin:'300px 0px'});

  let columns = 0;
  const columnCount = width=>Math.max(1,Math.floor((width+8)/70));
  function filterGraphics() {
    if (!tray.clientWidth) return;
    observer.disconnect();
    columns = columnCount(tray.clientWidth);
    tray.style.setProperty('--graphic-columns',columns);
    const query = search.value.trim().toLowerCase();
    const sections = [];
    const families = new Map();
    for (const [title,items] of groups) {
      if (collection.value && collection.value !== title) continue;
      const matches=[];
      for(const item of items){
        if(query&&!item.searchable.includes(query))continue;
        let entry=families.get(item.family);
        if(!entry){
          entry={...item,variants:[]};
          families.set(item.family,entry);
          matches.push(entry);
        }
        for(const variant of item.variants){
          if(!entry.variants.some(v=>v.key===variant.key))entry.variants.push(variant);
        }
      }
      if (!matches.length) continue;
      const section = document.createElement('section');
      const heading = document.createElement('strong');
      heading.textContent = title;
      section.append(heading);
      for (let i=0;i<matches.length;i+=columns*4) {
        const entries = matches.slice(i,i+columns*4);
        const chunk = document.createElement('div');
        const rows = Math.ceil(entries.length/columns);
        // Square buttons and 8px gutters give offscreen rows the same height as live rows.
        chunk.style.setProperty('--reserved-height','calc('+rows*100/columns+'% + '+(rows/columns-1)*8+'px)');
        chunks.set(chunk,entries);
        section.append(chunk);
        observer.observe(chunk);
      }
      sections.push(section);
    }
    tray.replaceChildren(...sections);
    if (!sections.length) tray.textContent = 'No matching graphics.';
  }
  new ResizeObserver(([entry])=>{
    if (entry.contentRect.width && columnCount(entry.contentRect.width)!==columns) filterGraphics();
  }).observe(tray);
  search.oninput = collection.onchange = ()=>{fields.scrollTop = 0;filterGraphics();};
  search.onkeydown = event => {if (event.key === 'Enter') event.preventDefault();};
  let loading = false;
  async function loadImages() {
    if (!tray.childElementCount) filterGraphics();
    if (loading) return;
    loading = true;
    try {
      const response = await fetch(new URL('../banners/index.json',import.meta.url),{cache:'no-store'});
      if (!response.ok) throw Error();
      const {images} = await response.json();
      const paths = images.map(image=>image.path).filter(path=>path.startsWith('banners/'));
      indexGroup('Your Images',paths);
      filterGraphics();
    } catch {
      loading = false;
      status.textContent = 'Could not load your banner images. Reopen Graphics to retry.';
    }
  }

  function currentGraphic() {return stage.querySelector('[data-graphic="'+selected+'"]');}
  function select(index) {
    selected = index;
    const graphic = state.graphics[index];
    controls.hidden = !graphic;
    for (const image of stage.querySelectorAll('[data-graphic]')) {
      image.classList.toggle('is-selected',Number(image.dataset.graphic) === index);
      image.tabIndex = 0;
      image.setAttribute('role','button');
      image.setAttribute('aria-label','Move '+graphicName(state.graphics[Number(image.dataset.graphic)].source));
    }
    if (!graphic) return;
    if (find('[data-design-pane=graphics]').hidden) panel('graphics');
    size.value = graphic.size;
    angle.value = graphic.angle;
    update();
  }
  function update() {
    const graphic = state.graphics[selected];
    if (!graphic || !currentGraphic()) return;
    positionGraphic(currentGraphic(),graphic);
    controls.querySelector('[data-size]').textContent = graphic.size+'%';
    controls.querySelector('[data-angle]').textContent = graphic.angle+'°';
  }
  function redraw(index) {
    stage.querySelector('.entrance-graphics').replaceWith(graphicLayer(state.graphics));
    form.querySelector('.popup-toolbar [role=status]').textContent = '';
    select(index);
    status.textContent = '';
  }
  function add(source, x, y, original) {
    if (state.graphics.length >= 24) {
      status.textContent = 'Up to 24 graphics fit in one design.';
      return;
    }
    const i = state.graphics.length;
    const graphic = {source,size:15,angle:0,...original,x:x??(i%2?85:15),y:y??(16+Math.floor(i/2)%4*20)};
    state.graphics.push(graphic);
    redraw(i);
  }
  function remove() {
    if (selected < 0) return;
    state.graphics.splice(selected,1);
    redraw(-1);
  }
  size.oninput = () => {state.graphics[selected].size = +size.value; update();};
  angle.oninput = () => {state.graphics[selected].angle = +angle.value; update();};
  find('[data-delete-art]').onclick = remove;
  find('[data-copy-art]').onclick = () => {
    const g = state.graphics[selected];
    add(g.source,g.x+(g.x>88?-6:6),g.y+(g.y>88?-6:6),g);
  };
  for (const action of ['front','back']) {
    find('[data-'+action+']').onclick = () => {
      const index = action === 'front' ? state.graphics.length-1 : 0;
      const [graphic] = state.graphics.splice(selected,1);
      state.graphics.splice(index,0,graphic);
      redraw(index);
    };
  }

  // Position in percentages of the same artwork area used by the viewer.
  function point(event) {
    const rect = stage.querySelector('.entrance-design').getBoundingClientRect();
    return {
      x:100*(event.clientX-rect.left)/rect.width,
      y:100*(event.clientY-rect.top)/rect.height
    };
  }
  form.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const target = event.target.closest('[data-source],[data-graphic]');
    if (!target) {
      if (event.target.closest('.entrance-design')) select(-1);
      return;
    }
    event.preventDefault();
    const source = target.dataset.source;
    if (source) {
      ghost = new Image();
      ghost.className = 'popup-art-ghost';
      ghost.alt = '';
      ghost.src = graphicURL(source);
      ghost.hidden = true;
      form.append(ghost);
    } else {
      select(Number(target.dataset.graphic));
      target.focus({preventScroll:true});
    }
    drag = {id:event.pointerId,source,start:event,origin:point(event),graphic:{...state.graphics[selected]}};
    form.setPointerCapture(event.pointerId);
  });
  form.addEventListener('pointermove',event=>{
    if (event.pointerId !== drag?.id) return;
    if (drag.source) {
      if (Math.hypot(event.clientX-drag.start.clientX,event.clientY-drag.start.clientY)<5) return;
      ghost.hidden = false;
      ghost.style.left = event.clientX+'px';
      ghost.style.top = event.clientY+'px';
    } else {
      const {x,y} = point(event);
      const graphic = state.graphics[selected];
      graphic.x = clamp(drag.graphic.x+x-drag.origin.x,0,100);
      graphic.y = clamp(drag.graphic.y+y-drag.origin.y,0,100);
      update();
    }
  });
  function endDrag(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type === 'pointerup' && drag.source) {
      const {x,y} = point(event);
      if (ghost.hidden) add(drag.source);
      else if (x>=0 && y>=0 && x<=100 && y<=100) add(drag.source,x,y);
    }
    ghost?.remove();
    ghost = drag = null;
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) form.addEventListener(name,endDrag);
  stage.addEventListener('keydown', event=>{
    if (!event.target.matches('[data-graphic]')) return;
    const keys = ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Delete','Backspace','Enter',' '];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    select(Number(event.target.dataset.graphic));
    if (['Delete','Backspace'].includes(event.key)) return remove();
    const graphic = state.graphics[selected];
    const step = event.shiftKey ? 5 : 1;
    graphic.x = clamp(graphic.x+step*((event.key==='ArrowRight')-(event.key==='ArrowLeft')),0,100);
    graphic.y = clamp(graphic.y+step*((event.key==='ArrowDown')-(event.key==='ArrowUp')),0,100);
    update();
  });
  return {
    open(item) {
      stage.replaceChildren();
      search.value = collection.value = '';
      observer.disconnect();
      tray.replaceChildren();
      state = artFor(item);
      form.elements.canvasHeight.value = state.layout.height;
      form.elements.wide.checked = state.layout.wide;
      form.elements.align.value = state.layout.align;
      form.elements.position.value = state.layout.position;
      displayHeight();
      showBlocks();
      slide = 0;
      panel('content');
      const picker = createBannerPicker({label:'Image Gallery'});
      picker.element.querySelector('.banner-picker-current').hidden = true;
      picker.element.querySelector('.banner-picker-controls button').textContent = '+ Add Image';
      picker.element.addEventListener('change',()=>{
        status.textContent = '';
        if (state.gallery.length>=10) {
          status.textContent = 'Choose up to 10 gallery images.';
          return;
        }
        state.gallery.push(picker.value());
        slide = state.gallery.length-1;
        slides();
      });
      find('.popup-image').replaceChildren(picker.element);
      find('[name=icon]').checked = state.showIcon;
      slides();
      stage.scrollTop = 0;
    },
    options() {return {slide,changeSlide(i){slide = i; markSlide();}};},
    values() {return {...state,image:state.gallery[0]||''};},
    refresh() {select(selected);}
  };
}
