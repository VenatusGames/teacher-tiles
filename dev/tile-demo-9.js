(()=>{'use strict';
const cog='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 3-.6 3-2 1-2.8-1-2 3.5 2.2 2v2L1.6 16l2 3.5 2.8-1 2 1L9 22h4l.6-2.5 2-1 2.8 1 2-3.5-2.2-2.5v-2l2.2-2-2-3.5-2.8 1-2-1L13 3Z"/><circle cx="11" cy="12.5" r="3"/></svg>';
function setup(m,button){if(!button)return;button.innerHTML=cog;button.setAttribute('aria-label',button.getAttribute('aria-label')||'Tile Settings');
const panel=m.querySelector('.tile-settings-panel,.collection-settings,.classmeter-settings,.highfrequency-settings');if(!panel||panel.dataset.settingsPositioned)return;panel.dataset.settingsPositioned='true';panel.classList.add('tile-settings-floating');panel.setAttribute('popover','manual');let frame=0;
const resetScale=m.querySelector('.tile-reset-scale');if(resetScale){resetScale.innerHTML='<span class="tile-reset-scale-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 3H3v5M3 3l6 6M16 21h5v-5m0 5-6-6M21 8V3h-5m5 0-6 6M3 16v5h5m-5 0 6-6"/></svg></span><span>Reset Scale</span>';panel.append(resetScale);}
function hide(){cancelAnimationFrame(frame);if(panel.matches(':popover-open'))panel.hidePopover();}
function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');m.classList.remove('has-tile-settings-open');hide()}
if(resetScale)resetScale.addEventListener('click',close);
function position(){cancelAnimationFrame(frame);if(panel.hidden||!m.isConnected){hide();return}const rect=button.getBoundingClientRect();const width=panel.offsetWidth,height=panel.offsetHeight;panel.style.setProperty('left',`${Math.max(8,Math.min(rect.left,innerWidth-width-8))}px`,'important');panel.style.setProperty('top',`${Math.max(8,Math.min(rect.top-height-8>=8?rect.top-height-8:rect.bottom+8,innerHeight-height-8))}px`,'important');frame=requestAnimationFrame(position)}
function sync(){if(panel.hidden){hide();return}if(!m.isConnected)return;if(!panel.matches(':popover-open'))panel.showPopover();position()}
const observer=new MutationObserver(sync);observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
const outside=e=>{if(!panel.hidden&&!panel.contains(e.target)&&!button.contains(e.target))close()};const key=e=>{if(!panel.hidden&&e.key==='Escape'){e.stopPropagation();close();button.focus({preventScroll:true})}};
document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);panel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
m._positionTileSettings=sync;sync();const deactivate=m._deactivate;m._deactivate=()=>{close();deactivate?.()};const cleanup=m._cleanup;m._cleanup=()=>{close();observer.disconnect();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);cleanup?.()};
}
function addHeadingToggle(m,heading){
    if(!m||!heading||m.dataset.type==='sticker')return;
    ensure(m);
    const panel=m.querySelector('.tile-settings-panel,.collection-settings,.classmeter-settings,.highfrequency-settings');
    if(!panel||panel.querySelector('.tile-heading-visibility-setting'))return;
    const row=document.createElement('div');
    row.className='tile-settings-switch-row tile-heading-visibility-setting';
    const label=document.createElement('span');label.textContent='Show Heading';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='tile-settings-switch';toggle.setAttribute('role','switch');
    const knob=document.createElement('i');knob.setAttribute('aria-hidden','true');toggle.append(knob);row.append(label,toggle);
    const resetScale=panel.querySelector('.tile-reset-scale');
    if(resetScale)panel.insertBefore(row,resetScale);else panel.append(row);
    const hiddenByDefault=['soundboxes','dreidel','menorah','countdown','lavalamp','pumpkincarving','thankfulturkey','wordcloud','respond','livepolls','moodcheckin'].includes(m.dataset.type);
    const apply=()=>{
      const visible=m.dataset.tileHeadingHidden!=='true'&&(!hiddenByDefault||m.dataset.tileHeadingHidden==='false');
      heading.classList.toggle('tile-heading-hidden',!visible);
      heading.setAttribute('aria-hidden',String(!visible));
      toggle.setAttribute('aria-checked',String(visible));
      toggle.setAttribute('aria-label',visible?'Hide tile heading':'Show tile heading');
    };
    toggle.addEventListener('click',()=>{
      const visible=m.dataset.tileHeadingHidden!=='true'&&(!hiddenByDefault||m.dataset.tileHeadingHidden==='false');
      if(visible)m.dataset.tileHeadingHidden='true';else if(hiddenByDefault)m.dataset.tileHeadingHidden='false';else delete m.dataset.tileHeadingHidden;
      apply();
      if(typeof notifyBoardChanged==='function')notifyBoardChanged('tile-heading-visibility');
    });
    apply();
}

function ensure(m){
    if(m.dataset.type==='sticker')return;
    let settings=m.querySelector('.tile-settings-toggle,.collection-settings-toggle,.classmeter-settings-toggle,.highfrequency-settings-button');
    if(!settings){
      const wrap=document.createElement('div');wrap.className='tile-settings-wrap';
      settings=document.createElement('button');settings.type='button';settings.className='tile-settings-toggle';settings.title='Settings';settings.setAttribute('aria-expanded','false');
      const panel=document.createElement('div');panel.className='tile-settings-panel';panel.hidden=true;
      const heading=document.createElement('strong');heading.textContent='Tile Settings';panel.append(heading);
      settings.addEventListener('click',event=>{event.stopPropagation();panel.hidden=!panel.hidden;settings.setAttribute('aria-expanded',String(!panel.hidden));m.classList.toggle('has-tile-settings-open',!panel.hidden);});
      wrap.append(settings,panel);m.append(wrap);
    }
    if(settings){
      if(settings.classList.contains('highfrequency-settings-button')){settings.textContent='⚙';settings.setAttribute('aria-label','Open settings');settings.title='Settings'}
      const anchor=settings.closest('.tile-settings-wrap,.collection-settings-wrap,.classmeter-settings-wrap')||settings;
      anchor.classList.add('tile-settings-beside-brush');m.appendChild(anchor);
      setup(m,settings);
    }

}
window.TeacherTilesSettings={setup,ensure,addHeadingToggle};})();

;
(()=>{
  const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 19h8a2 2 0 0 0 2-2V9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  let active=null;
  function setup(m,{catalog,owned,apply}){
    if(m.querySelector(':scope > .tile-skins-toggle'))return;
    const button=document.createElement('button');button.type='button';button.className='tile-skins-toggle';button.innerHTML=icon;button.title='Tile Skins';button.setAttribute('aria-label','Tile Skins');button.setAttribute('aria-expanded','false');m.append(button);
    let drawer=null,frame=0;
    function close(focus=false){if(!drawer)return;cancelAnimationFrame(frame);drawer.remove();drawer=null;m.classList.remove('is-skins-open');button.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',keyboard,true);document.removeEventListener('fullscreenchange',fullscreenChanged);if(active===close)active=null;if(focus&&m.isConnected)button.focus();}
    function fullscreenChanged(){close();}
    function outside(e){if(drawer&&!drawer.contains(e.target)&&!button.contains(e.target))close();}
    function keyboard(e){if(e.key==='Escape'){e.preventDefault();close(true);}}
    function position(){if(!m.isConnected){close();return;}drawer.querySelectorAll('.tile-skins-choice-preview').forEach(preview=>{const art=preview.querySelector('.tile-skin-art,.classic-magnifier-art');if(!art)return;const scale=Math.min(1,(preview.clientWidth-24)/art.offsetWidth,(preview.clientHeight-24)/art.offsetHeight);art.style.transform=`translate(-50%,-50%) scale(${Math.max(0,scale)})`;});const r=button.getBoundingClientRect(),d=drawer.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(innerWidth-d.width-8,r.left))+'px';drawer.style.top=Math.max(8,Math.min(innerHeight-d.height-8,r.top-d.height-8))+'px';frame=requestAnimationFrame(position);}
    function render(){
      drawer.replaceChildren();const header=document.createElement('header'),title=document.createElement('strong'),x=document.createElement('button');title.textContent='Tile Skins';x.type='button';x.textContent='×';x.setAttribute('aria-label','Close Skins');x.onclick=()=>close(true);header.append(title,x);drawer.append(header);
      const grid=document.createElement('div');grid.className='tile-skins-drawer-grid';drawer.append(grid);grid.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
      for(const skin of [null,...catalog.filter(s=>tileSkinSupportsType(s,m.dataset.type))]){
        const id=skin?.id||'',locked=skin&&!owned(skin),selected=(m.dataset.tileSkin||'')===id,card=document.createElement('button');card.type='button';card.className='tile-skins-choice';card.classList.toggle('is-locked',!!locked);card.setAttribute('aria-pressed',String(selected));card.title=skin?.description||'Original tile appearance';
        const preview=document.createElement('span');preview.className='tile-skins-choice-preview';
        const source=skin&&document.querySelector(`.shop-product[data-shop-product="${skin.productId}"] .shop-product__preview`);
        if(source){const clone=source.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));preview.append(clone);}else if(!skin&&m.dataset.type==='pumpkinpatch'){const img=document.createElement('img');img.src='tiles/halloween/assets/farm-scene.png';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:10px';preview.append(img);}else if(skin?.preview){const img=document.createElement('img');img.src=skin.preview;img.style.cssText='width:100%;height:100%;object-fit:contain';preview.append(img);}else preview.innerHTML=icon;
        const name=document.createElement('strong'),status=document.createElement('small');name.textContent=skin?.name||(m.dataset.type==='pumpkinpatch'?'Farm':'Default');status.textContent=locked?'🔒 Locked · Shop':selected?'✓ Applied':'Apply Skin';card.append(preview,name,status);card.onclick=async()=>{if(skin&&!owned(skin)){close();window.TeacherTilesShop?.openProduct(skin.productId);return;}const fullscreen=document.fullscreenElement===m;close();if(fullscreen){try{await document.exitFullscreen();}catch{return;}}const next=apply(m,id);if(fullscreen&&next)next.querySelector(':scope > .module-fullscreen')?.click();next?.querySelector(':scope > .tile-skins-toggle')?.focus();};grid.append(card);if(skin)markSubscriptionAccess(card,skin.productId);
      }
    }
    button.addEventListener('pointerdown',e=>e.stopPropagation());button.addEventListener('click',e=>{e.stopPropagation();if(drawer){close();return;}active?.();active=close;drawer=document.createElement('section');drawer.className='tile-skins-drawer';drawer.setAttribute('role','dialog');drawer.setAttribute('aria-label','Tile Skins');drawer.setAttribute('popover','manual');(document.fullscreenElement||document.body).append(drawer);drawer.addEventListener('pointerdown',event=>event.stopPropagation());drawer.showPopover();m.classList.add('is-skins-open');button.setAttribute('aria-expanded','true');render();position();document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',keyboard,true);document.addEventListener('fullscreenchange',fullscreenChanged);drawer.querySelector('header button').focus();});
    const refresh=()=>{if(drawer)render();};window.addEventListener('teachertiles:shopownershipchange',refresh);window.addEventListener('teachertiles:accountchange',refresh);
    const deactivate=m._deactivate,cleanup=m._cleanup;m._deactivate=function(...args){close();return deactivate?.apply(this,args);};m._cleanup=function(...args){close();window.removeEventListener('teachertiles:shopownershipchange',refresh);window.removeEventListener('teachertiles:accountchange',refresh);return cleanup?.apply(this,args);};
  }
  window.TeacherTilesSkins={setup};
})();

;
(() => {
  'use strict';
  const backgrounds={white:'#ffffff',cream:'#fff5dc',orange:'#ffdfc2',blue:'#dfeeff',pink:'#ffe0ea',green:'#e1f5e5',lavender:'#eee3ff',charcoal:'#25282e'};
  const texts={dark:'#17191d',soft:'#5d6470',blue:'#244d78',rose:'#8b4055',white:'#f7f8fa',cream:'#fff0d6',red:'#b42332',orange:'#b54708',gold:'#92700c',green:'#287442',teal:'#087e8b',purple:'#7543a8',brown:'#79523b'};
  const barColors={blue:'#74b4f0',green:'#74c69d',amber:'#e9b44c',rose:'#ed8ba3',purple:'#ac8de3',aqua:'#65ccd1'};
  const notes={yellow:'#fff2aa',pink:'#ffdbe5',blue:'#dbeeff',green:'#ddf4df',lavender:'#eadfff'};
  const fontNames={lexend:'Lexend',pacifico:'Pacifico',calibri:'Calibri',inter:'Inter',poppins:'Poppins',nunito:'Nunito',quicksand:'Quicksand',oswald:'Oswald',lora:'Lora',merriweather:'Merriweather',playfair:'Playfair Display',caveat:'Caveat',phantom:'Phantom Guardians',dm:'DM Sans',space:'Space Grotesk',mono:'Roboto Mono'};
  let active=null,frame=0,hideTimer=0,keyboard=false;
  const flyout=document.createElement('div');flyout.className='tile-appearance-flyout';flyout.hidden=true;flyout.setAttribute('popover','manual');flyout.setAttribute('role','group');flyout.setAttribute('aria-label','Tile appearance');
  const rail=document.createElement('div');rail.className='tile-appearance-rail';
  const picker=document.createElement('div');picker.className='tile-appearance-picker';picker.hidden=true;
  flyout.append(rail,picker);document.body.appendChild(flyout);
  const titleCase=value=>value[0].toUpperCase()+value.slice(1);
  function close(){
    clearTimeout(hideTimer);cancelAnimationFrame(frame);
    if(active){active.button.setAttribute('aria-expanded','false');active.module.classList.remove('is-appearance-open')}
    active=null;if(flyout.matches(':popover-open'))flyout.hidePopover();flyout.hidden=true;document.body.appendChild(flyout);picker.hidden=true;rail.replaceChildren();picker.replaceChildren();
  }
  function deferClose(){clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(!flyout.matches(':hover')&&!active?.module.matches(':hover')&&!(keyboard&&(flyout.matches(':focus-within')||active?.module.matches(':has(:focus-visible)'))))close()},240)}
  function position(){
    if(!active)return;
    if(!active.module.isConnected){close();return}
    const rect=active.module.getBoundingClientRect(),anchor=active.button.getBoundingClientRect();
    const fullscreen=document.fullscreenElement===active.module;
    const left=Math.max(8,Math.min(fullscreen?anchor.left:rect.left-48,innerWidth-48)),top=Math.max(8,Math.min((fullscreen?anchor.top-8:anchor.bottom)-rail.offsetHeight,innerHeight-rail.offsetHeight-8));
    flyout.style.left=`${left}px`;flyout.style.top=`${top}px`;
    if(!picker.hidden){
      const w=picker.offsetWidth,h=picker.offsetHeight;
      const desired=left-w-8;
      picker.style.left=`${Math.max(8,Math.min(desired>=8?desired:left+48,innerWidth-w-8))-left}px`;
      picker.style.top=`${Math.max(8,Math.min(top+rail.offsetHeight-h,innerHeight-h-8))-top}px`;
    }
    frame=requestAnimationFrame(position);
  }
  function showPicker(control){
    if(!active)return;
    picker.replaceChildren();picker.hidden=false;
    const heading=document.createElement('strong');heading.className='tile-appearance-heading';heading.textContent=control.label;picker.appendChild(heading);
    const choices=document.createElement('div');choices.className=control.key==='font'?'tile-appearance-fonts':'tile-appearance-colors';
    const m=active.module;
    for(const value of control.values){
      const option=document.createElement('button');option.type='button';option.className='tile-appearance-option';
      const name=control.key==='font'?(fontNames[value]||titleCase(value)):titleCase(value);
      option.setAttribute('aria-label',name);option.setAttribute('aria-pressed',String((m.dataset[control.key]||control.values[0])===value));
      if(control.key==='font')option.style.fontFamily=`"${fontNames[value]||value}",sans-serif`;
      else{const swatch=document.createElement('i');swatch.style.background=control.colors[value];swatch.setAttribute('aria-hidden','true');option.appendChild(swatch)}
      const label=document.createElement('span');label.textContent=name;option.appendChild(label);
      option.addEventListener('click',()=>{
        if(!active||!m.isConnected)return;
        // Keep tile-specific redraw and text-fitting callbacks, choosing instead of cycling.
        m._appearanceChoice={key:control.key,value};
        try{control.original.click()}finally{delete m._appearanceChoice}
        active.onChange('tile-appearance');
        choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===option)));
      });
      choices.appendChild(option);
    }
    picker.appendChild(choices);
    rail.querySelectorAll('button').forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.appearanceKey===control.key)));
    picker.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function borderPicker(){
    if(!active)return;
    const m=active.module;picker.replaceChildren();picker.hidden=false;
    rail.querySelectorAll('button').forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.appearanceKey==='border')));
    const heading=document.createElement('strong');heading.className='tile-appearance-heading';heading.textContent='Border';picker.appendChild(heading);
    const legacy=m.querySelector('.image-border-style');
    const legacyStyle=legacy?.value||'none';
    const current={style:m.dataset.appearanceBorderStyle||(legacyStyle==='double'?'double':legacyStyle==='none'?'none':'solid'),size:m.dataset.appearanceBorderSize||({thin:2,medium:4,thick:8,double:6}[legacyStyle]||2),color:m.dataset.appearanceBorderColor||m.querySelector('.image-border-color')?.value||'#17191d'};
    const fields={};
    for(const [key,label] of [['style','Style'],['size','Size (px)'],['color','Color']]){
      const row=document.createElement('label');row.className='tile-appearance-field';row.textContent=label;
      const input=document.createElement(key==='style'?'select':'input');input.setAttribute('aria-label',`Border ${label}`);
      if(key==='style')for(const value of ['none','solid','dashed','dotted','double']){const option=document.createElement('option');option.value=value;option.textContent=titleCase(value);input.appendChild(option)}
      else input.type=key==='size'?'number':'color';
      if(key==='size'){input.min='1';input.max='20';input.step='1'}
      input.value=current[key];fields[key]=input;row.appendChild(input);picker.appendChild(row);
      input.addEventListener('input',()=>{
        const size=Math.max(1,Math.min(20,Number(fields.size.value)||2));
        m.dataset.appearanceBorderStyle=fields.style.value;m.dataset.appearanceBorderSize=String(size);m.dataset.appearanceBorderColor=fields.color.value;
        if(legacy){legacy.value='none';legacy.dispatchEvent(new Event('change'))}
        applyBorder(m);active?.onChange('tile-border');
      });
    }
  }
  function applyBorder(m){
    const style=m.dataset.appearanceBorderStyle;
    if(!style||style==='none'){m.style.removeProperty('outline');m.style.removeProperty('outline-offset');return}
    const size=Math.max(1,Math.min(20,Number(m.dataset.appearanceBorderSize)||2));
    const color=/^#[0-9a-f]{6}$/i.test(m.dataset.appearanceBorderColor||'')?m.dataset.appearanceBorderColor:'#17191d';
    if(!['solid','dashed','dotted','double'].includes(style))return;
    m.style.setProperty('outline',`${size}px ${style} ${color}`,'important');m.style.setProperty('outline-offset','0px');
  }
  function resetAppearance(){
    const state=active,m=state.module;
    for(const control of state.controls){
      const value=state.defaults[control.key]||control.values[0];
      m._appearanceChoice={key:control.key,value};
      try{control.original.click()}finally{delete m._appearanceChoice}
    }
    for(const key of ['appearanceBorderStyle','appearanceBorderSize','appearanceBorderColor'])delete m.dataset[key];
    const legacy=m.querySelector('.image-border-style');if(legacy){legacy.value='none';legacy.dispatchEvent(new Event('change'))}
    const color=m.querySelector('.image-border-color');if(color){color.value='#17191d';color.dispatchEvent(new Event('change'))}
    applyBorder(m);state.onChange('tile-appearance-reset');picker.hidden=true;
    rail.querySelectorAll('button').forEach(button=>button.setAttribute('aria-expanded','false'));
  }
  function open(state){
    if(active===state){close();return}
    close();active=state;state.button.setAttribute('aria-expanded','true');state.module.classList.add('is-appearance-open');(document.fullscreenElement||document.body).appendChild(flyout);flyout.hidden=false;flyout.showPopover();
    state.controls.forEach(control=>{
      const button=document.createElement('button');button.type='button';button.className='tile-appearance-tool';button.dataset.appearanceKey=control.key;
      button.setAttribute('aria-label',control.label);button.title=control.label;button.setAttribute('aria-expanded','false');
      const icon=control.original.querySelector('.icon-font,.icon-palette,.icon-text-color');
      if(icon)button.appendChild(icon.cloneNode(true));
      else if(['color','barColor'].includes(control.key)){const palette=document.createElement('span');palette.className='icon-palette';palette.setAttribute('aria-hidden','true');button.appendChild(palette)}
      else button.textContent=control.key==='font'?'Aa':'◉';
      button.addEventListener('click',()=>showPicker(control));rail.appendChild(button);
    });
    for(const [key,label,path,action] of [
      ['border','Border','M4 4h16v16H4z',borderPicker],
      ['reset','Reset appearance','M4 10a8 8 0 1 1 1 8M4 4v6h6',resetAppearance]
    ]){
      const button=document.createElement('button');button.type='button';button.className='tile-appearance-tool';button.dataset.appearanceKey=key;button.title=label;button.setAttribute('aria-label',label);
      if(key==='border')button.setAttribute('aria-expanded','false');
      button.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
      button.addEventListener('click',action);rail.appendChild(button);
    }
    position();
  }
  flyout.addEventListener('pointerenter',()=>clearTimeout(hideTimer));flyout.addEventListener('pointerleave',deferClose);flyout.addEventListener('focusout',deferClose);
  flyout.addEventListener('pointerdown',event=>event.stopPropagation());
  flyout.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  flyout.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){const button=active?.button;close();button?.focus()}});
  document.addEventListener('keydown',event=>{if(event.key==='Tab')keyboard=true},true);
  document.addEventListener('pointerdown',()=>{keyboard=false},true);
  document.addEventListener('pointerdown',event=>{if(active&&!flyout.contains(event.target)&&!active.button.contains(event.target))close()},true);
  window.addEventListener('blur',close);
  document.addEventListener('fullscreenchange',close);
  function setup(m,{fonts,onChange}){
    if(m.querySelector('.tile-appearance-toggle'))return;
    const controls=[];
    for(const original of m.querySelectorAll('button')){
      const classes=[...original.classList];let key=null;
      if(original.classList.contains('sticky-color-cycle'))key='color';
      else if(original.classList.contains('progress-bar-color'))continue;
      else if(original.querySelector('.icon-font'))key='font';
      else if(original.querySelector('.icon-text-color'))key='text';
      else if(classes.some(c=>/(?:-|__)bg$/.test(c))&&original.querySelector('.icon-palette'))key='bg';
      if(!key||controls.some(control=>control.key===key))continue;
      const colors=key==='bg'?backgrounds:key==='text'?texts:key==='barColor'?barColors:notes;
      const values=key==='font'?[...fonts]:Object.keys(colors);
      // Keep legacy saved font values selectable as well.
      if(m.dataset[key]&&fontNames[m.dataset[key]]&&!values.includes(m.dataset[key])&&key==='font')values.push(m.dataset[key]);
      controls.push({key,original,values,colors,label:key==='font'?'Font':key==='text'?'Text color':key==='barColor'?'Bar color':'Tile color'});
      original.classList.add('tile-appearance-original');original.setAttribute('aria-hidden','true');original.tabIndex=-1;
    }
    m.querySelector('.image-customization')?.classList.add('tile-appearance-original');
    applyBorder(m);
    const template=[...document.querySelectorAll('template')].map(t=>t.content.querySelector('.module')).find(el=>el&&[...el.classList].some(c=>c!=='module'&&c.endsWith('-module')&&m.classList.contains(c)));
    const defaults=template?{...template.dataset}:{};
    controls.sort((a,b)=>['font','bg','color','text'].indexOf(a.key)-['font','bg','color','text'].indexOf(b.key));
    const button=document.createElement('button');button.type='button';button.className='tile-appearance-toggle';button.setAttribute('aria-label','Customize tile');button.title='Customize tile';button.setAttribute('aria-expanded','false');
    const brush=document.querySelector('#customize-toggle svg');if(brush)button.appendChild(brush.cloneNode(true));
    m.classList.add('has-appearance-controls');m.appendChild(button);
    window.TeacherTilesSettings.ensure(m);

    const state={module:m,button,controls,onChange,defaults};button.addEventListener('click',()=>open(state));
    m.addEventListener('pointerenter',()=>{if(active===state)clearTimeout(hideTimer)});m.addEventListener('pointerleave',deferClose);
    m.addEventListener('keydown',event=>{if(event.key==='Escape'&&active===state){event.stopPropagation();close();button.focus()}});
    const deactivate=m._deactivate;m._deactivate=()=>{if(active===state)close();deactivate?.()};
    const cleanup=m._cleanup;m._cleanup=()=>{if(active===state)close();cleanup?.()};
  }
  window.TeacherTilesAppearance=Object.freeze({setup});
})();

;
(() => {
  'use strict';
  const presets=[['58','Cut'],['59','Write'],['60','Use a glue stick'],['61','Glue'],['62','Write your name'],['63','Throw away scraps'],['64','Clean up'],['65','Use your computer'],['66','Use crayons'],['67','Color'],['68','Circle'],['69','Count']].map(([id,title])=>({title,image:`tiles/visual-directions/assets/${id}.png`}));
  const safeImage=value=>typeof value==='string'&&(presets.some(p=>p.image===value)||(/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)&&value.length<800000))?value:presets[0].image;
  const ordinals=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth','Thirteenth','Fourteenth','Fifteenth','Sixteenth','Seventeenth','Eighteenth','Nineteenth','Twentieth'];
  const stepLabel=(mode,i,count)=>mode==='ordinals'?ordinals[i]:mode==='sequence'?(i===0?'First':i===count-1?'Last':i===1?'Next':'Then'):String(i+1);
  function fitLayout(wall,count,layout='grid',width=wall.clientWidth,height=wall.clientHeight){
    count=Math.max(1,count);if(!width||!height)return;
    let columns=1,score=-Infinity;
    for(let cols=1;cols<=count;cols++){
      if(layout==='horizontal'&&cols!==count||layout==='vertical'&&cols!==1)continue;
      const rows=Math.ceil(count/cols),w=(width-8*(cols-1))/cols,h=(height-8*(rows-1))/rows;
      const value=Math.min(w,h-40);if(value>score){score=value;columns=cols;}
    }
    const rows=Math.ceil(count/columns),size=Math.min(width/columns,height/rows);
    wall.style.setProperty('--direction-columns',columns);wall.style.setProperty('--direction-rows',rows);
    wall.style.setProperty('--direction-text',Math.max(14,Math.min(36,size*.13))+'px');
    wall.style.setProperty('--direction-label',Math.max(11,Math.min(18,size*.09))+'px');
  }
  const crayonCache=new Map();
  function colorCrayon(color,source='tiles/visual-directions/assets/67.png'){
    if(crayonCache.has(color))return crayonCache.get(color);
    const promise=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=canvas.height=540;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,540,540);const pixels=ctx.getImageData(0,0,540,540),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(let i=0;i<pixels.data.length;i+=4){const shade=(pixels.data[i]+pixels.data[i+1]+pixels.data[i+2])/3;if(shade<25)continue;for(let c=0;c<3;c++)pixels.data[i+c]=Math.min(255,rgb[c]*shade/110)}ctx.putImageData(pixels,0,0);resolve(canvas.toDataURL('image/png'))}catch(e){reject(e)}};img.onerror=reject;img.src=source});crayonCache.set(color,promise);if(crayonCache.size>30)crayonCache.delete(crayonCache.keys().next().value);return promise;
  }
  function setup(m){
    const wall=m.querySelector('.directions-wall'),form=m.querySelector('.directions-form'),title=m.querySelector('.directions-title'),upload=m.querySelector('.directions-upload'),preview=m.querySelector('.directions-preview'),modeInput=m.querySelector('.directions-mode'),status=m.querySelector('.directions-status'),error=m.querySelector('.directions-error'),save=form.querySelector('[type=submit]');
    form.setAttribute('popover','manual');
    let layout='grid';
    function reshape(){
      const count=cards.length+1,cols=layout==='vertical'?1:layout==='horizontal'?count:Math.ceil(Math.sqrt(count));
      const rows=Math.ceil(count/cols),size=layout==='vertical'?100:160;
      m.style.width=(cols*(size+8)+28)+'px';m.style.height=(rows*(size+8)+100)+'px';
    }
    const layoutControl=document.createElement('div');layoutControl.className='directions-layout-switch';layoutControl.setAttribute('role','group');layoutControl.setAttribute('aria-label','Direction layout');
    for(const value of ['vertical','horizontal','grid']){const b=document.createElement('button');b.type='button';b.textContent=value[0].toUpperCase()+value.slice(1);b.dataset.layout=value;b.onclick=()=>{layout=value;reshape();render();changed()};layoutControl.append(b)}
    m.querySelector('.tile-settings-panel').append(layoutControl);
    const crayonLabel=document.createElement('div');crayonLabel.className='tile-setting directions-crayon-color';crayonLabel.textContent='Crayon color';const crayonColor=document.createElement('input');crayonColor.type='color';crayonColor.hidden=true;crayonColor.setAttribute('aria-label','Custom crayon color');crayonColor.value='#4285d4';crayonLabel.append(crayonColor);form.insertBefore(crayonLabel,form.querySelector('.directions-library'));
    const swatches=document.createElement('div');swatches.className='directions-crayon-swatches';crayonLabel.append(swatches);
    for(const color of ['#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#a855f7','#ec4899','#8b5e3c']){
      const button=document.createElement('button');button.type='button';button.style.background=color;button.setAttribute('aria-label','Use crayon color '+color);
      button.onclick=()=>{crayonColor.value=color;crayonColor.dispatchEvent(new Event('input',{bubbles:true}))};swatches.append(button);
    }
    const customColor=document.createElement('button');customColor.type='button';customColor.className='directions-crayon-custom';customColor.textContent='+';customColor.title='Choose a custom color';customColor.setAttribute('aria-label','Choose a custom crayon color');
    customColor.onclick=()=>{if(typeof crayonColor.showPicker==='function')crayonColor.showPicker();else crayonColor.click()};swatches.append(customColor);
    crayonColor.addEventListener('input',()=>{if(editing===null)return;cards[editing].color=crayonColor.value;selectImage(image);render();changed()});
    let cards=[],mode='numbers',editing=null,image=presets[0].image,revision=0,cancelDrag=null;
    const changed=()=>notifyBoardChanged('visual-directions');
    const selectImage=src=>{image=src;preview.src=src;crayonLabel.hidden=!src.endsWith('/67.png');crayonColor.value=cards[editing]?.color||'#4285d4';if(src.endsWith('/67.png'))colorCrayon(crayonColor.value).then(data=>{if(image===src)preview.src=data}).catch(()=>{});form.querySelectorAll('[data-image]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.image===src)))};
    function close(){revision++;if(form.matches(':popover-open'))form.hidePopover();form.hidden=true;upload.value='';editing=null;save.disabled=false;error.textContent=''}
    const dismissOutside=event=>{
      if(form.hidden||!form.matches(':popover-open'))return;
      const rect=form.getBoundingClientRect();
      const outside=event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom;
      if(!form.contains(event.target)||outside)close();
    };
    document.addEventListener('pointerdown',dismissOutside,true);
    function edit(index=null){revision++;editing=index;title.value=index===null?'':cards[index].title;selectImage(index===null?presets[0].image:cards[index].image);upload.value='';error.textContent='';save.disabled=false;form.hidden=false;form.showPopover();form.querySelector('[data-image]')?.focus({preventScroll:true})}
    const move=(from,to)=>{if(from===to||to<0||to>=cards.length)return;const [card]=cards.splice(from,1);cards.splice(to,0,card);render();changed()};
    function drag(handle,index){
      handle.addEventListener('pointerdown',e=>{
        if(e.button!==0||e.target.closest('button,input,select,textarea,[contenteditable=true]'))return;e.preventDefault();e.stopPropagation();cancelDrag?.();
        const originX=e.clientX,originY=e.clientY;let target=index,started=false;

        const cleanup=()=>{wall.querySelectorAll('.is-drop-target,.is-dragging').forEach(el=>el.classList.remove('is-drop-target','is-dragging'));handle.removeEventListener('pointermove',moving);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',escape);window.removeEventListener('blur',cancel);if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);cancelDrag=null};
        const cancel=()=>cleanup();const escape=event=>{if(event.key==='Escape'){event.stopPropagation();cancel()}};
        const moving=event=>{if(event.pointerId!==e.pointerId)return;if(!started&&Math.hypot(event.clientX-originX,event.clientY-originY)<5)return;if(!started)handle.setPointerCapture(e.pointerId);started=true;handle.closest('article').classList.add('is-dragging');const r=wall.getBoundingClientRect();if(event.clientY<r.top+25)wall.scrollTop-=12;if(event.clientY>r.bottom-25)wall.scrollTop+=12;const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-step-index]');wall.querySelectorAll('.is-drop-target').forEach(el=>el.classList.remove('is-drop-target'));target=hit&&wall.contains(hit)?Number(hit.dataset.stepIndex):index;if(hit&&wall.contains(hit))hit.classList.add('is-drop-target')};
        const finish=event=>{if(event.pointerId!==e.pointerId)return;cleanup();if(started)move(index,target)};
        cancelDrag=cancel;handle.addEventListener('pointermove',moving);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',cancel);window.addEventListener('keydown',escape);window.addEventListener('blur',cancel);
      });
    }
    function updateReadableMinimum(){
      const count=cards.length+1;
      const columns=layout==='vertical'?1:layout==='horizontal'?count:Math.ceil(Math.sqrt(count));
      const rows=Math.ceil(count/columns),size=layout==='vertical'?100:120;
      const style=getComputedStyle(m);
      const horizontal=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0)+4;
      // Reserve space for the heading, status and controls outside the cards.
      const chrome=Math.max(100,m.clientHeight-wall.clientHeight);
      m.style.minWidth=Math.max(200,columns*size+(columns-1)*8+horizontal)+'px';
      m.style.minHeight=(rows*size+(rows-1)*8+chrome)+'px';
    }
    function fitCards(animate=false){
      const items=[...wall.querySelectorAll('.direction-card')];
      const before=animate?items.map(el=>el.getBoundingClientRect()):[];
      const showTools=matchMedia('(hover: none)').matches||m.matches(':hover')||!!m.querySelector(':focus-visible');
      const showAdd=showTools||!cards.length;
      m.classList.toggle('directions-controls-visible',showTools);status.hidden=!showTools;
      const add=wall.querySelector('.direction-add-card');if(add)add.hidden=!showAdd;
      fitLayout(wall,cards.length+(showAdd?1:0),layout);
      if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)items.forEach((el,i)=>{
        const after=el.getBoundingClientRect(),old=before[i];
        if(!old.width||!after.width)return;
        const scale=boardCamera.scale||1;
        el.getAnimations().forEach(animation=>animation.cancel());
        el.animate([{transform:`translate(${(old.x-after.x)/scale}px,${(old.y-after.y)/scale}px) scale(${old.width/after.width},${old.height/after.height})`},{transform:'none'}],{duration:220,easing:'ease-out'});
      });

    }
    const observer=new ResizeObserver(()=>fitCards());observer.observe(wall);
    const hoverLayout=()=>fitCards(true);
    const focusLayout=()=>requestAnimationFrame(()=>fitCards(true));
    m.addEventListener('pointerenter',hoverLayout);m.addEventListener('pointerleave',hoverLayout);
    m.addEventListener('focusin',focusLayout);m.addEventListener('focusout',focusLayout);
    function render(){
      wall.replaceChildren();updateReadableMinimum();modeInput.value=mode;layoutControl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===layout)));
      cards.forEach((card,i)=>{
        const article=document.createElement('article');article.className='direction-card';article.dataset.stepIndex=String(i);
        const label=document.createElement('span');label.className='direction-step';label.textContent=stepLabel(mode,i,cards.length);
        const content=document.createElement('div');content.className='direction-content';
        const imageButton=document.createElement('button');imageButton.type='button';imageButton.className='direction-image-button';imageButton.setAttribute('aria-label',`Change image for ${card.title}`);
        const img=document.createElement('img');img.src=card.image;if(card.image.endsWith('/67.png'))colorCrayon(card.color||'#4285d4').then(src=>{if(img.isConnected)img.src=src}).catch(()=>{});img.alt='';img.draggable=false;imageButton.appendChild(img);imageButton.addEventListener('click',()=>edit(i));
        const name=document.createElement('strong');name.textContent=card.title;name.tabIndex=0;name.title='Double-click to edit title';name.setAttribute('aria-label',`Step title: ${card.title}. Press Enter to edit.`);
        const editTitle=()=>{
          if(content.querySelector('input'))return;
          const input=document.createElement('input');input.className='direction-inline-title';input.value=card.title;input.maxLength=80;input.setAttribute('aria-label','Step title');name.replaceWith(input);input.focus();input.select();let done=false;
          const finish=cancel=>{if(done)return;done=true;if(!cancel){card.title=input.value.trim().slice(0,80)||card.title;changed()}name.textContent=card.title;input.replaceWith(name)};
          input.addEventListener('blur',()=>finish(false));input.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Enter'){event.preventDefault();finish(false)}if(event.key==='Escape'){event.preventDefault();finish(true)}});
        };
        name.addEventListener('dblclick',event=>{event.stopPropagation();editTitle()});name.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();editTitle()}});
        content.append(imageButton,name);
        const tools=document.createElement('div');tools.className='direction-actions';
        for(const [text,description,action] of [['×','Delete step',()=>{cards.splice(i,1);close();reshape();render();changed()}]]){
          const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',`${description}: ${card.title}`);b.title=description;if(action)b.addEventListener('click',action);else{b.className='direction-grip';drag(b,i)}if(text==='←')b.disabled=i===0;if(text==='→')b.disabled=i===cards.length-1;tools.appendChild(b);
        }
        const grip=document.createElement('span');grip.className='direction-drag-indicator';grip.textContent='⠿';grip.title='Drag to reorder';grip.setAttribute('aria-hidden','true');article.append(label,grip,content,tools);drag(article,i);wall.appendChild(article);
      });
      const add=document.createElement('button');add.type='button';add.className='direction-add-card';add.textContent='+';add.setAttribute('aria-label','Add step');add.title='Add step';add.disabled=cards.length>=20;
      add.addEventListener('click',()=>{cards.push({title:'New step',image:presets[0].image});reshape();render();changed();fitCards()});wall.appendChild(add);
      requestAnimationFrame(()=>fitCards());
      status.textContent=`${cards.length} steps · Drag to reorder · Double-click a title to edit`;
    }
    for(const preset of presets){const b=document.createElement('button');b.type='button';b.dataset.image=preset.image;b.setAttribute('aria-label',preset.title);const img=document.createElement('img');img.src=preset.image;img.alt='';const text=document.createElement('span');text.textContent=preset.image.endsWith('/67.png')?'Crayon · Pick a color':preset.title;b.append(img,text);b.addEventListener('click',()=>{revision++;save.disabled=false;error.textContent='';selectImage(preset.image);if(editing!==null){cards[editing].image=preset.image;if(!preset.image.endsWith('/67.png'))close();render();changed()}});m.querySelector('.directions-library').appendChild(b)}
    m.querySelector('.directions-add')?.remove();m.querySelector('.directions-cancel').addEventListener('click',close);
    upload.addEventListener('change',async()=>{const file=upload.files[0];if(!file)return;const token=++revision;save.disabled=true;error.textContent='Loading image…';try{if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('Choose a PNG, JPEG, WebP, or GIF image.');const src=await fileToBoardImageData(file,{maxSide:640,maxLength:240000,minSide:160});if(token!==revision||!m.isConnected)return;selectImage(safeImage(src));if(editing!==null){cards[editing].image=image;close();render();changed()}}catch(e){if(token===revision)error.textContent=e.message||'Could not load this image.'}finally{if(token===revision)save.disabled=false}});
    form.addEventListener('submit',e=>{e.preventDefault();if(save.disabled)return;const name=title.value.trim().slice(0,80);if(!name)return;const card={title:name,image};if(editing===null){if(cards.length>=20)return;cards.push(card)}else cards[editing]=card;close();render();changed()});
    form.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
    modeInput.addEventListener('change',()=>{mode=modeInput.value;render();changed()});
    m._boardGetState=()=>({cards:cards.map(c=>({...c})),mode,layout});
    m._boardSetState=state=>{cancelDrag?.();close();cards=(Array.isArray(state?.cards)?state.cards:[]).slice(0,20).filter(c=>c&&typeof c==='object').map(c=>({title:String(c.title||'Step').slice(0,80),image:safeImage(c.image),color:/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#4285d4'}));mode=['numbers','ordinals','sequence'].includes(state?.mode)?state.mode:'numbers';layout=['vertical','horizontal','grid'].includes(state?.layout)?state.layout:'grid';render()};
    m._deactivate=()=>{cancelDrag?.();close()};m._cleanup=()=>{cancelDrag?.();close();observer.disconnect();document.removeEventListener('pointerdown',dismissOutside,true)};render();
  }
  window.TeacherTilesVisualDirections=Object.freeze({setup,stepLabel,safeImage,colorCrayon,fitLayout});
})();

;
(()=>{'use strict';
const names='aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ');
function setup(m){const wheel=m.querySelector('.color-wheel'),ctx=wheel.getContext('2d'),hex=m.querySelector('.color-hex'),brightness=m.querySelector('.color-value'),status=m.querySelector('.color-status');let color='#6f8fb7',hue=0,saturation=1,abort=null;
const named={};for(const name of names){ctx.fillStyle=name;named[ctx.fillStyle.toLowerCase()]=name}
function set(value){if(/^#[0-9a-f]{3}$/i.test(value))value='#'+value.slice(1).split('').map(c=>c+c).join('');if(!/^#[0-9a-f]{6}$/i.test(value))return false;color=value.toLowerCase();hex.value=color.toUpperCase();m.querySelector('.color-large').style.background=color;m.querySelector('.color-code').textContent=color.toUpperCase();m.querySelector('.color-name').textContent=named[color]||'Custom color';return true}
function rgb(h,s,v){const f=n=>{const k=(n+h*6)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))};return '#'+[f(5),f(3),f(1)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function draw(){const image=ctx.createImageData(220,220);for(let y=0;y<220;y++)for(let x=0;x<220;x++){const dx=x-110,dy=y-110,r=Math.hypot(dx,dy)/108;if(r>1)continue;const c=rgb((Math.atan2(dy,dx)/Math.PI/2+1)%1,r,Number(brightness.value)/100);const i=(y*220+x)*4;image.data[i]=parseInt(c.slice(1,3),16);image.data[i+1]=parseInt(c.slice(3,5),16);image.data[i+2]=parseInt(c.slice(5,7),16);image.data[i+3]=255}ctx.putImageData(image,0,0)}
function choose(e){const r=wheel.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*220-110,y=(e.clientY-r.top)/r.height*220-110;hue=(Math.atan2(y,x)/Math.PI/2+1)%1;saturation=Math.min(1,Math.hypot(x,y)/108);set(rgb(hue,saturation,Number(brightness.value)/100));(m._presentationChanged||notifyBoardChanged)('color-picker')}
wheel.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();wheel.setPointerCapture(e.pointerId);choose(e)});wheel.addEventListener('pointermove',e=>{if(wheel.hasPointerCapture(e.pointerId))choose(e)});wheel.addEventListener('pointerup',e=>{if(wheel.hasPointerCapture(e.pointerId))wheel.releasePointerCapture(e.pointerId)});wheel.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();hue=(hue+(e.key==='ArrowLeft'?-.02:e.key==='ArrowRight'?.02:0)+1)%1;saturation=Math.max(0,Math.min(1,saturation+(e.key==='ArrowUp'?.05:e.key==='ArrowDown'?-.05:0)));set(rgb(hue,saturation,Number(brightness.value)/100));(m._presentationChanged||notifyBoardChanged)('color-picker')});
hex.addEventListener('change',()=>{if(set(hex.value.trim())){status.textContent='';(m._presentationChanged||notifyBoardChanged)('color-picker')}else status.textContent='Enter a hex color such as #FF8800.'});brightness.addEventListener('input',()=>{draw();set(rgb(hue,saturation,Number(brightness.value)/100));(m._presentationChanged||notifyBoardChanged)('color-picker')});
const drop=m.querySelector('.color-eyedropper');drop.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m14 3 7 7-10 10H4v-7zM12 5l7 7M4 20l-2 2"/></svg> Pick from Screen';drop.addEventListener('click',async()=>{if(!window.EyeDropper){status.textContent='Screen picking needs a browser with eyedropper support, such as Chrome or Edge. You can still use the wheel or hex code.';return}abort?.abort();abort=new AbortController();try{const result=await new EyeDropper().open({signal:abort.signal});if(m.isConnected){set(result.sRGBHex);status.textContent='';(m._presentationChanged||notifyBoardChanged)('color-picker')}}catch(e){if(e.name!=='AbortError')status.textContent='Screen picking is unavailable. Try the wheel or hex code.'}});
m._boardGetState=()=>({color});m._boardSetState=s=>{set(s?.color||'#6f8fb7')};m._deactivate=()=>abort?.abort();m._cleanup=()=>abort?.abort();draw();set(color)}window.TeacherTilesColorpicker={setup};})();

;
(() => {
  'use strict';
  const colors=['#88bdf0','#b9a2e7','#83cbb8','#edbc7b','#e9a3b6','#9fc681'];
  const strips=new Map();
  let frame=0;
  const schedule=()=>{if(strips.size&&!frame)frame=requestAnimationFrame(position)};
  const sizes=new ResizeObserver(schedule);
  new MutationObserver(records=>{if(records.some(r=>strips.has(r.target)||r.target===document.getElementById('workspace')))schedule()}).observe(document.getElementById('workspace'),{attributes:true,attributeFilter:['style','class'],subtree:true});
  // The idle shield can leave :hover active without a pointer boundary event.
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  for(const event of ['pointerover','pointerout','focusin','focusout','fullscreenchange'])document.addEventListener(event,schedule,{passive:true});
  window.addEventListener('resize',schedule);

  const clone=value=>structuredClone(value);
  function label(snapshot,index){return snapshot.tabLabel||document.querySelector(`.context-menu__item[data-module="${CSS.escape(snapshot.type)}"] strong`)?.textContent||`Tab ${index+1}`;}
  function bare(snapshot){const copy=clone(snapshot);delete copy.tabs;copy.classes=(copy.classes||[]).filter(name=>name!=='is-tabbed-tile');return copy;}
  function capture(m,base){
    if(!m._tileTabs)return base;
    const state=clone(m._tileTabs);
    state.items[state.active]={...bare(base),tabLabel:state.items[state.active]?.tabLabel||''};
    base.tabs=state;
    return base;
  }
  function pages(snapshot){return snapshot.tabs?clone(snapshot.tabs.items):[bare(snapshot)];}
  function compose(before,items,active){
    const selected=bare(items[active]);
    selected.id=before.id;selected.transform=clone(before.transform);selected.zIndex=before.zIndex;
    for(const key of ['tilePinned','tileLocked','pinScreenX','pinScreenY']){
      if(before.dataset[key]!==undefined)selected.dataset[key]=before.dataset[key];else delete selected.dataset[key];
    }
    const current=[...workspace.querySelectorAll('.module')].find(m=>m.dataset.boardObjectId===before.id);
    const style=current?getComputedStyle(current):null;
    const minimum=before.tabs?.minimum||{width:parseFloat(style?.minWidth)||220,height:parseFloat(style?.minHeight)||180};
    selected.tabs={active,items:clone(items),minimum,minimumVersion:4};
    return selected;
  }
  function replace(m,snapshot,{history=true}={}){
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m);
    const next=restoreTileEdit(m,snapshot);
    if(next===m)return m;
    if(history)recordHistory({type:'tile-edit',entries:[{el:next,before,after:serializeBoardModule(next)}]});
    notifyBoardChanged('tile-tabs');
    return next;
  }
  function switchTo(m,index){
    if(window.ClassConnectPolicy?.student||!m.isConnected||document.fullscreenElement===m)return;
    const before=serializeBoardModule(m),items=pages(before);
    if(index<0||index>=items.length||index===before.tabs?.active)return;
    const keyboardFocus=strips.get(m)?.contains(document.activeElement);
    const next=replace(m,compose(before,items,index),{history:false});
    if(keyboardFocus)strips.get(next)?.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
  }
  function add(m){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(document.fullscreenElement===m)return;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m),items=pages(before);
    const fresh=withBoardChangesSuspended(()=>m.dataset.type==='sticker'?restoreTeacherTilesBoardObject(bare(before)):createModule(m.dataset.type,0,0,{record:false}));
    if(!fresh)return;
    const item=bare(serializeBoardModule(fresh));item.id=makeBoardObjectId();
    fresh._deactivate?.();fresh._cleanup?.();fresh.remove();
    items.push(item);
    replace(m,compose(before,items,items.length-1));
  }
  function merge(target,source){
    if(window.ClassConnectPolicy?.student)return;
    if(target?.dataset.type==='sticker'||source?.dataset.type==='sticker')return false;
    if(!target?.isConnected||!source?.isConnected||target===source||document.fullscreenElement?.classList?.contains('module'))return false;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(target),sourceSnapshot=serializeBoardModule(source);
    if(!before||!sourceSnapshot)return false;
    const items=[...pages(before),...pages(sourceSnapshot)];
    const next=replace(target,compose(before,items,pages(before).length+(sourceSnapshot.tabs?.active||0)),{history:false});
    if(next===target)return false;
    const sibling=source.nextSibling;
    detachHistoryElements([source]);
    recordHistory({type:'tab-merge',entries:[{el:next,before,after:serializeBoardModule(next)},{el:source,nextSibling:sibling,before:sourceSnapshot}]});
    notifyBoardChanged('tile-tab-merge');
    return true;
  }
  function remove(m,index){
    if(window.ClassConnectPolicy?.student)return;
    const before=serializeBoardModule(m),items=pages(before);
    if(items.length<2)return;
    items.splice(index,1);
    const active=Math.max(0,Math.min(items.length-1,before.tabs.active-(index<before.tabs.active?1:0)));
    const after=compose(before,items,active);
    if(items.length===1)delete after.tabs;
    replace(m,after);
  }
  // Keep the other pages and the group's board position when temporary access ends.
  function removeExpired(m,indexes){
    const before=serializeBoardModule(m),items=pages(before);
    const keep=items.filter((_,i)=>!indexes.has(i));
    if(!keep.length||keep.length===items.length)return m;
    const preceding=items.slice(0,before.tabs.active).filter((_,i)=>!indexes.has(i)).length;
    const after=compose(before,keep,Math.min(preceding,keep.length-1));
    if(keep.length===1)delete after.tabs;
    return replace(m,after,{history:false});
  }
  function reorder(m,from,to){
    if(window.ClassConnectPolicy?.student||!m.isConnected||from===to||!m._tileTabs)return;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m),state=clone(before.tabs);
    if(from<0||to<0||from>=state.items.length||to>=state.items.length)return;
    const active=state.items[state.active],item=state.items.splice(from,1)[0];
    state.items.splice(to,0,item);state.active=state.items.indexOf(active);
    m._tileTabs=state;render(m);
    recordHistory({type:'tile-edit',entries:[{el:m,before,after:serializeBoardModule(m)}]});
    notifyBoardChanged('tile-tab-order');
    strips.get(m)?.querySelectorAll('.tile-tab')[to]?.focus({preventScroll:true});
  }
  function bindReorder(m,strip,button,row,index){
    let drag=null,suppressClick=false;
    button.style.touchAction='none';
    button.addEventListener('pointerdown',event=>{
      if(event.button!==0||window.ClassConnectPolicy?.student)return;
      event.stopPropagation();drag={id:event.pointerId,y:event.clientY,to:index,started:false};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove',event=>{
      if(!drag||event.pointerId!==drag.id)return;
      if(!drag.started&&Math.abs(event.clientY-drag.y)<5)return;
      drag.started=true;row.classList.add('is-tab-reordering');strip.classList.add('is-tab-reordering');
      const rows=[...strip.children];
      let distance=Infinity;
      rows.forEach((r,i)=>{const rect=r.getBoundingClientRect(),next=Math.abs(event.clientY-(rect.top+rect.height/2));if(next<distance){distance=next;drag.to=i;}});
      rows.forEach((r,i)=>r.classList.toggle('is-tab-insert-target',i===drag.to));
      const bounds=strip.getBoundingClientRect();if(event.clientY<bounds.top+18)strip.scrollTop-=10;else if(event.clientY>bounds.bottom-18)strip.scrollTop+=10;
    });
    const end=event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const current=drag;drag=null;
      try{button.releasePointerCapture(event.pointerId)}catch{}
      row.classList.remove('is-tab-reordering');strip.classList.remove('is-tab-reordering');
      for(const r of strip.children)r.classList.remove('is-tab-insert-target');
      if(current.started){suppressClick=true;if(event.type==='pointerup')reorder(m,index,current.to);setTimeout(()=>suppressClick=false,0);}
    };
    button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);
    button.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();}},true);
    button.addEventListener('keydown',event=>{if(event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();reorder(m,index,Math.max(0,Math.min(m._tileTabs.items.length-1,index+(event.key==='ArrowDown'?1:-1))));}},true);
  }
  function release(m){const strip=strips.get(m);if(strip)strip.remove();strips.delete(m);sizes.unobserve(m);}
  function position(){
    frame=0;
    const board=workspace.getBoundingClientRect();
    for(const [m,strip] of strips){
      if(!m.isConnected){release(m);continue;}
      const tileFullscreen=document.fullscreenElement===m;
      const idle=document.body.classList.contains('is-board-idle')||m.classList.contains('is-idle-unhovered');
      const stripHot=strip.matches(':hover')||strip.matches(':has(:focus-visible)');
      strip.classList.toggle('is-idle-unhovered',idle);
      strip.classList.toggle('is-expanded',!idle&&(tileFullscreen?stripHot:m.matches(':hover')||stripHot));
      strip.classList.toggle('is-tile-fullscreen-strip',tileFullscreen);
      const parent=tileFullscreen?m:workspace;
      if(strip.parentElement!==parent)parent.append(strip);

      const rect=m.getBoundingClientRect();
      const scale=tileFullscreen?1:rect.width/Math.max(1,m.offsetWidth)/boardCamera.scale;
      const left=tileFullscreen?0:(rect.left-board.left)/boardCamera.scale;
      const top=tileFullscreen?0:(rect.top-board.top)/boardCamera.scale;
      const height=m.offsetHeight,count=strip.children.length;
      const fullscreenMode=tileFullscreen?'tile':document.fullscreenElement?'board':'none';
      const signature=`${left},${top},${scale},${height},${count},${m.style.zIndex},${fullscreenMode}`;
      if(strip.dataset.position===signature)continue;
      strip.dataset.position=signature;
      strip.hidden=false;
      // Compress first, then scroll rather than letting bookmarks leave the tile.
      const available=Math.max(24,height-55),gap=count*37>available?2:5;
      const rowHeight=Math.max(24,Math.min(32,(available-4-gap*(count-1))/count));
      strip.style.maxHeight=`${available}px`;
      strip.style.setProperty('--tab-gap',`${gap}px`);
      strip.style.setProperty('--tab-height',`${rowHeight}px`);
      if(tileFullscreen){
        Object.assign(strip.style,{left:'0px',top:'43px',transform:'none',transformOrigin:'left top',zIndex:'10020'});
      }else{
        Object.assign(strip.style,{left:`${left}px`,top:`${top+43*scale}px`,transform:`translateX(-100%) scale(${scale})`,transformOrigin:'right top',zIndex:m.style.zIndex});
      }
      const selected=strip.querySelector('[aria-selected="true"]')?.parentElement;
      if(selected){
        if(selected.offsetTop<strip.scrollTop)strip.scrollTop=selected.offsetTop;
        else if(selected.offsetTop+selected.offsetHeight>strip.scrollTop+strip.clientHeight)strip.scrollTop=selected.offsetTop+selected.offsetHeight-strip.clientHeight;
      }
    }

  }
  function render(m){
    release(m);
    if(!m._tileTabs||m._tileTabs.items.length<2)return;
    const strip=document.createElement('div');strip.className='tile-tab-strip';strip.setAttribute('role','tablist');strip.setAttribute('aria-label','Tile tabs');strip.setAttribute('aria-orientation','vertical');
    m._tileTabs.items.forEach((item,index)=>{
      const row=document.createElement('div');row.className='tile-tab-bookmark';row.style.setProperty('--tab-color',colors[index%colors.length]);
      const button=document.createElement('button');button.type='button';button.className='tile-tab';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(index===m._tileTabs.active));button.textContent=String(index+1);button.title=`${label(item,index)} · Drag to reorder · Right-click to rename`;button.setAttribute('aria-label',label(item,index));
      bindReorder(m,strip,button,row,index);
      button.addEventListener('click',()=>switchTo(m,index));
      button.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();const current=[...workspace.querySelectorAll('.module')].find(el=>el.dataset.boardObjectId===m.dataset.boardObjectId)||m;const name=window.prompt('Tab name',label(item,index));if(name?.trim()){current._tileTabs.items[index].tabLabel=name.trim().slice(0,40);render(current);notifyBoardChanged('tile-tab-name');}});
      button.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const n=m._tileTabs.items.length;switchTo(m,event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowDown'?1:-1)+n)%n);}});
      const close=document.createElement('button');close.type='button';close.className='tile-tab-close';close.textContent='×';close.title=`Close ${label(item,index)}`;close.setAttribute('aria-label',close.title);close.addEventListener('click',()=>remove(m,index));
      row.append(button,close);strip.append(row);
    });
    strip.addEventListener('pointerdown',event=>event.stopPropagation());
    strip.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    workspace.append(strip);strips.set(m,strip);sizes.observe(m);schedule();
  }
  function restore(m,state){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(!state||!Array.isArray(state.items)||state.items.length<2)return;
    // Inactive pages stay as snapshots: they cannot play audio or run timers.
    const style=getComputedStyle(m);
    m._tileTabs={active:Math.max(0,Math.min(state.items.length-1,Number(state.active)||0)),items:state.items.map(bare),minimum:{...m._resizeMinimum},minimumVersion:4};
    m.classList.add('is-tabbed-tile');render(m);
    const deactivate=m._deactivate,reactivate=m._reactivate,cleanup=m._cleanup;
    m._deactivate=()=>{release(m);deactivate?.();};
    m._reactivate=()=>{reactivate?.();render(m);};
    m._cleanup=()=>{release(m);cleanup?.();};
  }
  function setup(m){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(m.querySelector(':scope>.module-tab-add'))return;
    const button=document.createElement('button');button.type='button';button.className='module-tab-add';button.title='Add a tab · Drop another tile here to combine';button.setAttribute('aria-label','Add tile tab');
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5V3H3v13h2M7 7h6l2 2h6v12H7Z"/><path d="M14 12v6m-3-3h6"/></svg>';
    button.addEventListener('pointerdown',event=>event.stopPropagation());button.addEventListener('click',event=>{event.stopPropagation();add(m);});m.append(button);
  }
  function dropTarget(source,x,y){
    if(window.ClassConnectPolicy?.student||source.dataset.type==='sticker')return null;
    let target=null;
    for(const m of workspace.querySelectorAll('.module')){
      if(m===source||isTilePinned(m)||isTileLocked(m))continue;
      const rect=m.querySelector(':scope>.module-tab-add')?.getBoundingClientRect();
      if(rect&&x>=rect.left-12&&x<=rect.right+12&&y>=rect.top-12&&y<=rect.bottom+12&&(!target||Number(m.style.zIndex)>Number(target.style.zIndex)))target=m;
    }
    workspace.querySelectorAll('.is-tab-drop-target').forEach(m=>m.classList.toggle('is-tab-drop-target',m===target));
    target?.classList.add('is-tab-drop-target');return target;
  }
  window.TeacherTilesTabs=Object.freeze({setup,capture,restore,add,switchTo,merge,dropTarget,render,reorder,removeExpired});
})();

;
(() => {
  'use strict';
  const lotus="<svg class=\"meditation-lotus\" viewBox=\"0 0 240 160\" aria-hidden=\"true\"><g stroke=\"#fff\" stroke-width=\"1.6\" stroke-linejoin=\"round\"><path fill=\"var(--med-deep)\" d=\"M120 124C70 112 34 88 18 110L5 137C25 121 43 155 120 124ZM120 124C170 112 206 88 222 110L235 137C215 121 197 155 120 124Z\"/><path fill=\"color-mix(in srgb,var(--med-deep) 75%,var(--med-mid))\" d=\"M120 124C55 124 22 97 18 53Q17 36 5 35Q38 15 51 42C71 77 94 112 120 124ZM120 124C185 124 218 97 222 53Q223 36 235 35Q202 15 189 42C169 77 146 112 120 124Z\"/><path fill=\"var(--med-mid)\" d=\"M120 124C48 111 35 75 53 32Q59 19 56 8Q86 13 96 37L120 124ZM120 124C192 111 205 75 187 32Q181 19 184 8Q154 13 144 37Z\"/><path fill=\"color-mix(in srgb,var(--med-mid) 70%,var(--med-light))\" d=\"M120 124Q68 68 82 24Q94 8 84 1Q115 8 120 40Q125 8 156 1Q146 8 158 24Q172 68 120 124Z\"/><path fill=\"var(--med-deep)\" d=\"M120 124C44 107 57 59 92 32Q118 15 120 1Q122 15 148 32C183 59 196 107 120 124Z\"/><path fill=\"color-mix(in srgb,var(--med-deep) 55%,var(--med-mid))\" d=\"M120 124Q50 111 42 154Q54 143 79 149Q116 154 120 124ZM120 124Q190 111 198 154Q186 143 161 149Q124 154 120 124Z\"/></g></svg>";
  function setup(m) {
    const scene=m.querySelector('.meditation-scene');
    if(m.dataset.type==='rainbowbreath'){m.dataset.type='meditation';m.dataset.tileSkin='meditation-rainbow';}
    const rainbow=m.dataset.tileSkin==='meditation-rainbow';
    m.classList.toggle('rainbowbreath-module',rainbow);
    if(rainbow){scene.querySelectorAll('.meditation-aura,.meditation-bloom').forEach(el=>el.remove());const colors=['#ef6478','#f6a14f','#f0d356','#6bbf8c','#61b3db','#7b88cf','#b28bd0'];scene.insertAdjacentHTML('afterbegin','<svg class="rainbow-breath-art" viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true">'+colors.map((color,i)=>{const r=177-i*18;return [-1,1].map(side=>'<path d="M '+(200+side*r)+' 220 A '+r+' '+r+' 0 0 '+(side===-1?1:0)+' 200 '+(220-r)+'" fill="none" stroke="'+color+'" stroke-width="18" stroke-linecap="butt" pathLength="1"/>').join('')}).join('')+'</svg>');}
    const cue=m.querySelector('.meditation-cue');
    const count=m.querySelector('.meditation-count');
    const showCues=m.querySelector('.meditation-show-cues');
    const toggle=m.querySelector('.meditation-toggle');
    const reset=m.querySelector('.meditation-reset');
    const inhaleInput=m.querySelector('.meditation-inhale');
    const exhaleInput=m.querySelector('.meditation-exhale');
    const durationInput=m.querySelector('.meditation-duration');
    const remaining=m.querySelector('.meditation-remaining');
    const paletteButton=m.querySelector('.meditation-palette-toggle'),drawer=m.querySelector('.meditation-palette-drawer');
    const palettes={lagoon:['Lagoon','#d4fff0','#55c9ba','#087f8c'],ocean:['Ocean','#d6f2ff','#66bdec','#305db6'],dusk:['Dusk','#f1e2ff','#bd9be8','#7852b5'],sunrise:['Sunrise','#fff0ce','#efac86','#be665b']};
    let palette='lagoon',drawerFrame=0;
    const setPalette=value=>{
      palette=palettes[value]?value:'lagoon';m.dataset.medPalette=palette;
      drawer.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.palette===palette)));
    };
    const closeDrawer=()=>{cancelAnimationFrame(drawerFrame);if(drawer.matches(':popover-open'))drawer.hidePopover();paletteButton.setAttribute('aria-expanded','false');m.classList.remove('has-meditation-palette-open');};
    const positionDrawer=()=>{
      if(!m.isConnected){closeDrawer();return;}
      const r=paletteButton.getBoundingClientRect();
      drawer.style.left=Math.max(8,Math.min(r.left,innerWidth-drawer.offsetWidth-8))+'px';
      drawer.style.top=Math.max(8,Math.min(r.top-drawer.offsetHeight-8,innerHeight-drawer.offsetHeight-8))+'px';
      drawerFrame=requestAnimationFrame(positionDrawer);
    };
    const heading=document.createElement('strong');heading.textContent='Breathing colors';drawer.append(heading);
    for(const [key,[name,light,mid,deep]] of Object.entries(palettes)){
      const button=document.createElement('button');button.type='button';button.dataset.palette=key;
      const swatch=document.createElement('i');swatch.setAttribute('aria-hidden','true');swatch.style.background=`radial-gradient(circle at 30% 25%,${light},${mid} 55%,${deep})`;
      const label=document.createElement('span');label.textContent=name;button.append(swatch,label);
      button.addEventListener('click',()=>{setPalette(key);notifyBoardChanged('meditation-palette');closeDrawer();paletteButton.focus({preventScroll:true});});drawer.append(button);
    }
    paletteButton.addEventListener('click',()=>{if(drawer.matches(':popover-open')){closeDrawer();return;}drawer.showPopover();paletteButton.setAttribute('aria-expanded','true');m.classList.add('has-meditation-palette-open');positionDrawer();});
    const outsideDrawer=event=>{if(!drawer.contains(event.target)&&!paletteButton.contains(event.target))closeDrawer();};
    const escapeDrawer=event=>{if(event.key==='Escape'&&drawer.matches(':popover-open')){event.stopPropagation();closeDrawer();paletteButton.focus({preventScroll:true});}};
    document.addEventListener('pointerdown',outsideDrawer);document.addEventListener('keydown',escapeDrawer,true);
    drawer.addEventListener('pointerdown',event=>event.stopPropagation());drawer.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    setPalette('lagoon');
    const resizeObserver=new ResizeObserver(()=>m.classList.toggle('meditation-compact',m.clientHeight<490||m.clientWidth<330));
    resizeObserver.observe(m);
    let inhaleSeconds=4,exhaleSeconds=6,durationSeconds=180;
    let running=false,disposed=false,elapsed=0,lastTime=0,raf=0,lastPhase='';
    const music=[new Audio('tiles/meditation/assets/ambient-meditation.mp3'),new Audio('tiles/meditation/assets/ambient-meditation.mp3')];
    music.forEach(audio=>{audio.preload='auto';audio.loop=true;audio.volume=0;});
    let deck=0,crossfadeStart=null;
    const play=audio=>{audio.play().catch(()=>{});};
    function syncMusic(){
      const level=window.TeacherTilesTileAudio?.level(m)??1;
      const envelope=Math.min(1,elapsed/1500,Math.max(0,durationSeconds*1000-elapsed)/2000);
      const blend=crossfadeStart===null?0:Math.min(1,(elapsed-crossfadeStart)/1500);
      music[deck].volume=.48*level*envelope*(1-blend);
      music[1-deck].volume=.48*level*envelope*blend;
    }
    function updateMusic(){
      const current=music[deck];
      if(crossfadeStart===null&&Number.isFinite(current.duration)&&current.duration>3&&current.duration-current.currentTime<=1.5){
        crossfadeStart=elapsed;music[1-deck].currentTime=0;play(music[1-deck]);
      }
      if(crossfadeStart!==null&&elapsed-crossfadeStart>=1500){current.pause();current.currentTime=0;deck=1-deck;crossfadeStart=null;}
      syncMusic();
    }
    const stopMusic=()=>music.forEach(audio=>audio.pause());
    const rewind=()=>{stopMusic();music.forEach(audio=>{audio.currentTime=0;});deck=0;crossfadeStart=null;};
    const format=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
    function render() {
      const cycle=(inhaleSeconds+exhaleSeconds)*1000,inhaleMs=inhaleSeconds*1000;
      const position=elapsed%cycle;
      const inhale=position<inhaleMs;
      const progress=inhale?position/inhaleMs:(position-inhaleMs)/(exhaleSeconds*1000);
      const ease=(1-Math.cos(Math.PI*progress))/2;
      const expansion=inhale?ease:1-ease;
      if(rainbow)scene.style.setProperty('--rainbow-progress',String(!running&&elapsed===0?1:expansion));
      scene.style.setProperty('--breath-scale',String(.64+expansion*.36));
      scene.style.setProperty('--breath-glow',String(.24+expansion*.42));
      scene.style.setProperty('--breath-turn',`${elapsed/350}deg`);
      const complete=elapsed>=durationSeconds*1000;
      const phase=complete?'Well done':running?(inhale?'Breathe in':'Breathe out'):(elapsed?'Paused':'Find your calm');
      if(phase!==lastPhase){cue.textContent=phase;lastPhase=phase;}
      if(running)count.textContent=String(Math.max(1,Math.ceil((inhale?inhaleMs-position:cycle-position)/1000)));else if(rainbow)count.textContent='';else if(!count.querySelector('svg'))count.innerHTML=lotus;
      cue.hidden=!showCues.checked;
      toggle.textContent=complete?'Start again':running?'Pause':elapsed?'Resume':'Start breathing';
      remaining.textContent=format(Math.max(0,Math.ceil(durationSeconds-elapsed/1000)));
      m.querySelector('.meditation-inhale-label').textContent=`Inhale · ${inhaleSeconds} seconds`;
      m.querySelector('.meditation-exhale-label').textContent=`Exhale · ${exhaleSeconds} seconds`;
      toggle.setAttribute('aria-pressed',String(running));
      m.dataset.breathing=String(running);
    }
    function tick(now) {
      if(!running||disposed||!m.isConnected){pause();return;}
      elapsed+=Math.max(0,now-lastTime);
      lastTime=now;
      if(elapsed>=durationSeconds*1000){elapsed=durationSeconds*1000;pause();return;}
      updateMusic();
      render();
      raf=requestAnimationFrame(tick);
    }
    function pause() {running=false;cancelAnimationFrame(raf);raf=0;stopMusic();render();}
    toggle.addEventListener('click',()=>{
      if(disposed)return;
      if(running){pause();return;}
      if(elapsed>=durationSeconds*1000){elapsed=0;rewind();}
      running=true;lastTime=performance.now();render();raf=requestAnimationFrame(tick);
      syncMusic();play(music[deck]);if(crossfadeStart!==null)play(music[1-deck]);
    });
    reset.addEventListener('click',()=>{elapsed=0;pause();rewind();});
    function configure(){
      inhaleSeconds=Math.min(20,Math.max(1,Number(inhaleInput.value)||4));
      exhaleSeconds=Math.min(20,Math.max(1,Number(exhaleInput.value)||6));
      const value=durationInput.value.trim();
      if(!/^\d{1,3}:[0-5]\d$/.test(value)){durationInput.setCustomValidity('Enter a duration as minutes:seconds, such as 3:00.');durationInput.reportValidity();return;}
      durationInput.setCustomValidity('');
      const [minutes,seconds]=value.split(':').map(Number);
      durationSeconds=Math.min(3600,Math.max(10,minutes*60+seconds));
      inhaleInput.value=String(inhaleSeconds);exhaleInput.value=String(exhaleSeconds);durationInput.value=format(durationSeconds);
      elapsed=0;pause();rewind();notifyBoardChanged('meditation-settings');
    }
    [inhaleInput,exhaleInput,durationInput].forEach(input=>input.addEventListener('change',configure));
    showCues.addEventListener('change',()=>{render();notifyBoardChanged('meditation-cues');});
    durationInput.addEventListener('input',()=>durationInput.setCustomValidity(''));
    m.addEventListener('teachertiles:tileaudiochange',syncMusic);
    window.addEventListener('teachertiles:audiopreferenceschange',syncMusic);
    const onVisibility=()=>{if(document.hidden)pause();};
    document.addEventListener('visibilitychange',onVisibility);
    // Sessions intentionally reopen at rest, never silently running offscreen.
    m._boardGetState=()=>({version:4,inhaleSeconds,exhaleSeconds,durationSeconds,showCues:showCues.checked,palette});
    m._boardSetState=state=>{
      setPalette(state?.palette);
      showCues.checked=state?.showCues!==false;
      inhaleSeconds=Math.min(20,Math.max(1,Number(state?.inhaleSeconds)||4));
      exhaleSeconds=Math.min(20,Math.max(1,Number(state?.exhaleSeconds)||6));
      durationSeconds=Math.min(3600,Math.max(10,Number(state?.durationSeconds)||180));
      inhaleInput.value=inhaleSeconds;exhaleInput.value=exhaleSeconds;durationInput.value=format(durationSeconds);
      elapsed=0;pause();rewind();
    };
    const priorDeactivate=m._deactivate;
    m._deactivate=()=>{closeDrawer();pause();priorDeactivate?.();};
    const priorCleanup=m._cleanup;
    m._cleanup=()=>{closeDrawer();document.removeEventListener('pointerdown',outsideDrawer);document.removeEventListener('keydown',escapeDrawer,true);disposed=true;pause();resizeObserver.disconnect();document.removeEventListener('visibilitychange',onVisibility);m.removeEventListener('teachertiles:tileaudiochange',syncMusic);window.removeEventListener('teachertiles:audiopreferenceschange',syncMusic);music.forEach(audio=>{audio.removeAttribute('src');audio.load();});priorCleanup?.();};
    render();
  }
  window.TeacherTilesMeditation=Object.freeze({setup});
})();

;
(()=>{'use strict';const colors=[['Red','#ef5350','The outermost band of the rainbow.'],['Orange','#ff9800','Between red and yellow.'],['Yellow','#ffdf49','A bright band between orange and green.'],['Green','#65bd7d','The middle of the rainbow.'],['Blue','#4ba9eb','Between green and indigo.'],['Indigo','#6554b1','A deep blue-violet shade.'],['Violet','#b27bd3','The innermost band of the rainbow.']];function setup(m){const svg=m.querySelector('.rainbow-art'),buttons=m.querySelector('.rainbow-colors');let selected=0;function pick(i){selected=i;svg.querySelectorAll('path').forEach((p,n)=>p.classList.toggle('is-selected',i===n));buttons.querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));m.querySelector('.rainbow-detail strong').textContent=colors[i][0];m.querySelector('.rainbow-detail strong').style.color=colors[i][1];m.querySelector('.rainbow-detail p').textContent=colors[i][2];(m._presentationChanged||notifyBoardChanged)('rainbow-color')}
colors.forEach(([name,color],i)=>{const r=320-i*37,p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',`M ${350-r} 355 A ${r} ${r} 0 0 1 ${350+r} 355`);p.setAttribute('fill','none');p.setAttribute('stroke',color);p.setAttribute('stroke-width','34');p.style.animationDelay=`${i*.08}s`;p.addEventListener('click',()=>pick(i));svg.appendChild(p);const b=document.createElement('button');b.type='button';b.style.setProperty('--rainbow-color',color);b.textContent=name;b.addEventListener('click',()=>pick(i));buttons.appendChild(b)});m._boardGetState=()=>({selected});m._boardSetState=s=>pick(Math.max(0,Math.min(6,Number(s?.selected)||0)));pick(0)}window.TeacherTilesRainbow={setup};})();

;
window.TeacherTilesMidiNotes=[{"pitch": 45, "velocity": 100, "file": "a3.mid"}, {"pitch": 46, "velocity": 100, "file": "a-3.mid"}, {"pitch": 47, "velocity": 100, "file": "b3.mid"}, {"pitch": 48, "velocity": 100, "file": "c3.mid"}, {"pitch": 49, "velocity": 100, "file": "c-3.mid"}, {"pitch": 50, "velocity": 100, "file": "d3.mid"}, {"pitch": 51, "velocity": 100, "file": "d-3.mid"}, {"pitch": 52, "velocity": 100, "file": "e3.mid"}, {"pitch": 53, "velocity": 100, "file": "f3.mid"}, {"pitch": 54, "velocity": 100, "file": "f-3.mid"}, {"pitch": 55, "velocity": 100, "file": "g3.mid"}, {"pitch": 56, "velocity": 100, "file": "g-3.mid"}, {"pitch": 57, "velocity": 100, "file": "a4.mid"}, {"pitch": 58, "velocity": 100, "file": "a-4.mid"}, {"pitch": 59, "velocity": 100, "file": "b4.mid"}, {"pitch": 60, "velocity": 100, "file": "c4.mid"}, {"pitch": 61, "velocity": 100, "file": "c-4.mid"}, {"pitch": 62, "velocity": 100, "file": "d4.mid"}, {"pitch": 63, "velocity": 100, "file": "d-4.mid"}, {"pitch": 64, "velocity": 100, "file": "e4.mid"}, {"pitch": 65, "velocity": 100, "file": "f4.mid"}, {"pitch": 66, "velocity": 100, "file": "f-4.mid"}, {"pitch": 67, "velocity": 100, "file": "g4.mid"}, {"pitch": 68, "velocity": 100, "file": "g-4.mid"}, {"pitch": 69, "velocity": 100, "file": "a5.mid"}, {"pitch": 70, "velocity": 100, "file": "a-5.mid"}, {"pitch": 71, "velocity": 100, "file": "b5.mid"}, {"pitch": 72, "velocity": 100, "file": "c5.mid"}, {"pitch": 73, "velocity": 100, "file": "c-5.mid"}, {"pitch": 74, "velocity": 100, "file": "d5.mid"}, {"pitch": 75, "velocity": 100, "file": "d-5.mid"}, {"pitch": 76, "velocity": 100, "file": "e5.mid"}, {"pitch": 77, "velocity": 100, "file": "f5.mid"}, {"pitch": 78, "velocity": 100, "file": "f-5.mid"}, {"pitch": 79, "velocity": 100, "file": "g5.mid"}, {"pitch": 80, "velocity": 100, "file": "g-5.mid"}, {"pitch": 84, "velocity": 100, "file": "c6.mid"}];
;
(()=>{'use strict';window.TeacherTilesInstrument=()=>{let context=null;const voices=new Set();let generation=0;return{async note(pitch,duration=null,delay=0){const token=generation;context??=new AudioContext();await context.resume();if(token!==generation)return()=>{};const sample=(window.TeacherTilesMidiNotes||[]).find(n=>n.pitch===pitch);const osc=context.createOscillator(),gain=context.createGain(),time=context.currentTime+delay;const real=new Float32Array(12),imag=new Float32Array([0,1,.45,.26,.14,.09,.06,.04,.025,.015,.01,.006]);osc.setPeriodicWave(context.createPeriodicWave(real,imag));osc.frequency.value=440*2**((pitch-69)/12);gain.gain.setValueAtTime(0,time);const master=Math.max(0,Math.min(1,Number(window.TeacherTilesMasterAudioLevel?.()??1)));gain.gain.linearRampToValueAtTime((sample?.velocity||90)/127*.15*master,time+.01);gain.gain.exponentialRampToValueAtTime(Math.max(.0001,.055*master),time+.25);gain.gain.exponentialRampToValueAtTime(.0001,time+5);const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(6500,time);filter.frequency.exponentialRampToValueAtTime(800,time+2.5);osc.connect(filter);filter.connect(gain);gain.connect(context.destination);osc.start(time);let released=false;const release=()=>{if(released)return;released=true;gain.gain.cancelScheduledValues(context.currentTime);gain.gain.setTargetAtTime(.0001,context.currentTime,.035);try{osc.stop(context.currentTime+.2)}catch{}};voices.add(osc);osc.onended=()=>{voices.delete(osc);osc.disconnect();filter.disconnect();gain.disconnect()};if(duration!==null){gain.gain.setTargetAtTime(.0001,time+duration*.8,.04);osc.stop(time+duration)}return release},stop(){generation++;voices.forEach(o=>{try{o.stop()}catch{}});voices.clear()},close(){this.stop();context?.close();context=null}}};})();

;
(()=>{'use strict';function setup(m){const keys=m.querySelector('.piano-keys'),status=m.querySelector('.piano-status'),instrument=TeacherTilesInstrument(),active=new Map();let whites=0;const pitches=Array.from({length:25},(_,i)=>48+i),black=p=>[1,3,6,8,10].includes(p%12),names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];const count=pitches.filter(p=>!black(p)).length;
function release(id){const voice=active.get(id);if(!voice)return;voice.released=true;voice.stop?.();voice.button.classList.remove('is-playing');active.delete(id)}
async function press(p,button,id){release(id);const voice={button,released:false,stop:null};active.set(id,voice);button.classList.add('is-playing');status.textContent=names[p%12]+(Math.floor(p/12)-1);try{voice.stop=await instrument.note(p);if(voice.released)voice.stop()}catch{status.textContent='Audio unavailable. Try pressing a key again.';release(id)}}
for(const p of pitches){const b=document.createElement('button');b.type='button';b.className=black(p)?'piano-key piano-key--black':'piano-key piano-key--white';b.textContent=names[p%12];b.setAttribute('aria-label',`${names[p%12]}${Math.floor(p/12)-1}`);if(black(p)){b.style.left=`${(whites-.3)/count*100}%`;b.style.width=`${.6/count*100}%`}else{b.style.left=`${whites/count*100}%`;b.style.width=`${100/count}%`;whites++}b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(p,b,e.pointerId)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>release(e.pointerId));b.addEventListener('keydown',e=>{if(![' ','Enter'].includes(e.key)||e.repeat)return;e.preventDefault();e.stopPropagation();press(p,b,'keyboard')});b.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release('keyboard')}});b.addEventListener('blur',()=>release('keyboard'));keys.appendChild(b)}
const stop=()=>{for(const id of [...active.keys()])release(id);instrument.stop()};window.addEventListener('blur',stop);m._deactivate=stop;m._cleanup=()=>{stop();window.removeEventListener('blur',stop);instrument.close()}}window.TeacherTilesPiano={setup};})();

;
(() => {
 'use strict';
 const pitches=[60,62,64,65,67,69,71,72];
 const names=['C4','D4','E4','F4','G4','A4','B4','C5'];
 const colors=['#df5252','#e38935','#b89c1d','#42a26b','#3799d2','#7160bc','#b65ea5'];
 const rowUnits=140,measureEnd=972;
 const NS='http://www.w3.org/2000/svg';
 function setup(m) {
  const staff=m.querySelector('.score-grid'),tempo=m.querySelector('.score-tempo'),status=m.querySelector('.score-status'),play=m.querySelector('.score-play'),instrument=TeacherTilesInstrument();
  let firstBeat=166,beatStep=52,measureStart=140;
  let choice={duration:1,rest:false},rows=1,labels=true,notes=[],timers=[],playing=false,cancelDrag=null,ignoreStaffClickUntil=0;
  staff.classList.remove('score-grid');staff.classList.add('music-staff');const palette=m.querySelector('.score-palette');palette.setAttribute('role','group');palette.setAttribute('aria-label','Notes and rests');
  const toolbar=m.querySelector('.score-toolbar'),slot=document.createElement('div');slot.className='score-toolbar-slot';staff.after(slot);slot.append(toolbar);toolbar.append(palette);
  const settings=document.createElement('div');settings.className='tile-settings-wrap';
  settings.innerHTML='<button type="button" class="custom-icon tile-settings-toggle" aria-label="Music Score Settings" aria-expanded="false">⚙</button><div class="tile-settings-panel" hidden><strong>Music Score Settings</strong><label class="tile-setting">Staff Rows<select class="score-rows"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><div class="score-label-setting"><span>Show Note Letters</span><button type="button" class="score-labels" role="switch" aria-checked="true" aria-label="Show note letters"><i aria-hidden="true"></i></button></div></div>';
  m.querySelector('.customization-bar').append(settings);
  const changed=()=>notifyBoardChanged('music-score');
  const durationName=d=>d===4?'Whole':d===2?'Half':'Quarter';
  const duration=n=>[1,2,4].includes(n.duration)?n.duration:1;
  function glyphMarkup(n){
   const d=duration(n);let shape='';
   if(n.rest){shape=d===1?'<path d="M15 18C19 24 22 28 28 34L21 43Q26 50 29 55C17 49 11 52 18 68C4 59 5 45 18 47L10 38Q21 29 15 18Z"/>':`<path d="M6 46H34" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 ${d===4?46:38}H29V${d===4?54:46}H11Z"/>`;}
   else shape=`<ellipse cx="20" cy="52" rx="${d===4?13:10}" ry="7" transform="rotate(-18 20 52)" fill="${d===1?'currentColor':'var(--module-bg,#fff)'}" stroke="currentColor" stroke-width="${d===4?3.8:3.3}"/>${d===4?'':'<path d="M29 49V9" stroke="currentColor" stroke-width="2.7" fill="none"/>'}`;
   return `<svg viewBox="0 0 40 76" aria-hidden="true" fill="currentColor"><g class="score-symbol-outline" stroke-linejoin="round" stroke-linecap="round">${shape}</g><g stroke-linejoin="round" stroke-linecap="round">${shape}</g></svg>`;
  }
  function aligned(note,d){const measure=Math.floor(note.beat/4)*4;return {...note,beat:measure+Math.floor((note.beat-measure)/d)*d,duration:d};}
  function removeOverlaps(note){notes=notes.filter(other=>other===note||other.beat+duration(other)<=note.beat||other.beat>=note.beat+duration(note));}
  function place(at){if(!at)return;cancelDrag?.();stop();const note={...aligned(at,choice.duration),rest:choice.rest};removeOverlaps(note);notes.push(note);render();changed();if(!note.rest)instrument.note(note.pitch,.35).catch(()=>{});}
  let ghost=null,band=null;
  function clearPreview(){ghost?.remove();band?.remove();ghost=null;band=null;}
  function preview(at){clearPreview();if(!at)return;const note={...aligned(at,choice.duration),rest:choice.rest};band=document.createElement('span');band.className='score-drop-band';band.style.cssText=`left:${(firstBeat+(note.beat%16)*beatStep-beatStep/2)/10}%;top:${(Math.floor(note.beat/16)*rowUnits+20)/(rowUnits*rows)*100}%;width:${choice.duration*beatStep/10}%;height:${100/(rowUnits*rows)*100}%`;ghost=document.createElement('span');ghost.className='music-staff-note score-drop-note';ghost.innerHTML=glyphMarkup(note);position(ghost,note);staff.append(band,ghost);}
  function selectTool(button,d,rest){choice={duration:d,rest};palette.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}
  for(const rest of [false,true])for(const d of [1,2,4]){
   const button=document.createElement('button');button.type='button';button.className='score-duration';button.dataset.duration=d;button.dataset.rest=String(rest);button.setAttribute('aria-label',`${durationName(d)} ${rest?'rest':'note'} (${d} ${d===1?'beat':'beats'})`);button.title=button.getAttribute('aria-label');button.setAttribute('aria-pressed',String(d===1&&!rest));button.innerHTML=glyphMarkup({duration:d,rest})+`<span>${d} ${d===1?'beat':'beats'}</span>`;
   button.addEventListener('click',()=>{if(performance.now()<ignoreStaffClickUntil)return;selectTool(button,d,rest)});
   button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();selectTool(button,d,rest);cancelDrag?.();button.setPointerCapture(e.pointerId);const start={x:e.clientX,y:e.clientY};let dragged=false;
    const move=ev=>{if(Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>5)dragged=true;if(dragged)preview(coords(ev));};
    const clean=()=>{clearPreview();button.removeEventListener('pointermove',move);button.removeEventListener('pointerup',up);button.removeEventListener('pointercancel',cancel);if(button.hasPointerCapture(e.pointerId))button.releasePointerCapture(e.pointerId);cancelDrag=null;};
    const up=ev=>{const at=coords(ev);clean();if(dragged){ignoreStaffClickUntil=performance.now()+150;place(at)}};
    const cancel=()=>{clean();ignoreStaffClickUntil=performance.now()+150};cancelDrag=cancel;button.addEventListener('pointermove',move);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',cancel);
   });palette.append(button);
  }

  function updateStaffGeometry(){
   const svg=staff.querySelector('.music-staff-lines');if(!svg)return;
   const paths=[],line=d=>paths.push(`<path d="${d}"/>`);
   for(let row=0;row<rows;row++){
    for(const y of [20,40,60,80,100])line(`M0 ${y+row*rowUnits}H${measureEnd}`);
    for(let measure=0;measure<=4;measure++)line(`M${measureStart+measure*4*beatStep} ${20+row*rowUnits}V${100+row*rowUnits}`);
   }
   for(const note of notes){if(note.rest||note.beat>=rows*16)continue;const y=120-pitches.indexOf(note.pitch)*10,x=firstBeat+(note.beat%16)*beatStep,base=Math.floor(note.beat/16)*rowUnits;for(let ledger=100;y>=ledger+20;){ledger+=20;line(`M${x-16} ${base+ledger}h32`)}}
   svg.innerHTML=paths.join('');
   staff.querySelectorAll('[data-note]').forEach(button=>position(button,notes[Number(button.dataset.note)]));
  }
  const fit=()=>{
   const rowHeight=staff.clientHeight/rows,noteSize=Math.max(6,Math.min(88,rowHeight*.42,staff.clientWidth*.060));
   // Crop transparent asset padding; size the visible clef from the staff spacing.
   const clefHeight=Math.min(rowHeight*116/rowUnits,staff.clientWidth*.34*630/235),clefWidth=clefHeight*235/630;
   measureStart=Math.max(140,(clefWidth+staff.clientWidth*.03+12)/Math.max(1,staff.clientWidth)*1000);
   beatStep=(measureEnd-measureStart)/16;firstBeat=measureStart+beatStep/2;
   staff.style.setProperty('--staff-note-size',noteSize+'px');staff.style.setProperty('--staff-clef-height',clefHeight+'px');staff.style.setProperty('--staff-clef-width',clefWidth+'px');updateStaffGeometry();
  };
  const observer=new ResizeObserver(fit);observer.observe(staff);
  function stop(){instrument.stop();timers.forEach(clearTimeout);timers=[];playing=false;play.textContent='Play';staff.querySelectorAll('.is-playing').forEach(n=>n.classList.remove('is-playing'));}
  function coords(e){
   const rect=staff.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*1000,y=(e.clientY-rect.top)/rect.height*rowUnits*rows;
   if(x<measureStart||x>measureEnd||y<0||y>=rowUnits*rows)return null;
   const row=Math.min(rows-1,Math.floor(y/rowUnits)),localY=y-row*rowUnits;
   if(localY<45||localY>125)return null;
   return {beat:row*16+Math.max(0,Math.min(15,Math.round((x-firstBeat)/beatStep))),pitch:pitches[Math.max(0,Math.min(7,Math.round((120-localY)/10)))]};
  }
  function position(button,note){
   button.style.left=(firstBeat+(note.beat%16)*beatStep)/10+'%';
   button.style.top=(Math.floor(note.beat/16)*rowUnits+(note.rest?60:120-pitches.indexOf(note.pitch)*10))/(rowUnits*rows)*100+'%';
  }
  function toggleRest(note,index){stop();note.rest=!note.rest;render();staff.querySelector(`[data-note="${index}"]`)?.focus({preventScroll:true});changed();if(!note.rest)instrument.note(note.pitch,.35).catch(()=>{});}
  function render(){
   clearPreview();staff.replaceChildren();
   const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',`0 0 1000 ${rowUnits*rows}`);svg.setAttribute('preserveAspectRatio','none');svg.classList.add('music-staff-lines');
   staff.append(svg);
   for(let row=0;row<rows;row++){const clef=document.createElement('span');clef.className='music-clef';clef.setAttribute('aria-hidden','true');clef.style.top=(row*rowUnits+58)/(rowUnits*rows)*100+'%';staff.append(clef);}
   notes.forEach((note,index)=>{
    if(note.beat>=rows*16)return;
    const button=document.createElement('button');button.type='button';button.className='music-staff-note'+(note.rest?' is-rest':'');button.dataset.note=index;position(button,note);
    const glyph=document.createElement('span');glyph.className='score-note-glyph';glyph.setAttribute('aria-hidden','true');
    glyph.innerHTML=glyphMarkup(note);
    const letter=document.createElement('span');letter.className='score-letter';letter.textContent=names[pitches.indexOf(note.pitch)].replace(/[0-9]/g,'');letter.hidden=!labels||!!note.rest;button.append(glyph,letter);
    button.style.color=note.rest?'var(--module-text,#17191d)':colors[pitches.indexOf(note.pitch)%7];
    button.setAttribute('aria-label',`${durationName(duration(note))} ${note.rest?'rest':names[pitches.indexOf(note.pitch)]}, beat ${note.beat+1}. Click to ${note.rest?'restore note':'make a rest'}. Drag or use arrow keys to change pitch; Delete removes.`);
    button.title=`${durationName(duration(note))} ${note.rest?'rest':names[pitches.indexOf(note.pitch)]} · Beat ${note.beat+1}`;
    button.addEventListener('click',e=>{e.stopPropagation();if(performance.now()>=ignoreStaffClickUntil)toggleRest(note,index);});
    button.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();stop();notes.splice(index,1);render();changed();});
    button.addEventListener('keydown',e=>{
     if(!['ArrowUp','ArrowDown','Delete','Backspace','Enter'].includes(e.key))return;
     e.preventDefault();e.stopPropagation();if(e.key==='Enter'){toggleRest(note,index);return;}
     stop();if(e.key==='Delete'||e.key==='Backspace')notes.splice(index,1);
     else {note.pitch=pitches[Math.max(0,Math.min(7,pitches.indexOf(note.pitch)+(e.key==='ArrowUp'?1:-1)))];note.rest=false;}
     render();staff.querySelector(`[data-note="${index}"]`)?.focus({preventScroll:true});changed();
    });
    button.addEventListener('pointerdown',e=>{
     if(e.button!==0)return;e.preventDefault();e.stopPropagation();cancelDrag?.();stop();
     const old={...note},startY=e.clientY,startX=e.clientX;let dragged=false,previewPitch=null;
     button.setPointerCapture(e.pointerId);
     const move=event=>{
      if(!dragged&&Math.hypot(event.clientX-startX,event.clientY-startY)<4)return;dragged=true;
      const at=coords(event);if(!at)return;Object.assign(note,aligned(at,duration(note)));
      button.classList.toggle('is-rest',!!note.rest);glyph.innerHTML=glyphMarkup(note);letter.hidden=!labels||note.rest;position(button,note);
      const pi=pitches.indexOf(note.pitch);letter.textContent=names[pi].replace(/[0-9]/g,'');button.style.color=note.rest?'var(--module-text,#17191d)':colors[pi%7];
      if(!note.rest&&previewPitch!==note.pitch){previewPitch=note.pitch;instrument.stop();instrument.note(note.pitch,.18).catch(()=>{});}
     };
     const clean=()=>{button.removeEventListener('pointermove',move);button.removeEventListener('pointerup',up);button.removeEventListener('pointercancel',cancel);if(button.hasPointerCapture(e.pointerId))button.releasePointerCapture(e.pointerId);cancelDrag=null;};
     const up=event=>{clean();if(dragged){ignoreStaffClickUntil=performance.now()+150;if(!coords(event))Object.assign(note,old);else removeOverlaps(note);render();changed();if(!note.rest)instrument.note(note.pitch,.35).catch(()=>{});}};
     const cancel=()=>{Object.assign(note,old);clean();ignoreStaffClickUntil=performance.now()+100;instrument.stop();render();};
     cancelDrag=cancel;button.addEventListener('pointermove',move);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',cancel);
    });
    staff.append(button);
   });
   status.textContent='Choose a symbol, then click or drag onto the staff · Click a note to toggle its rest · Right-click to remove';fit();
  }
  settings.querySelector('.score-rows').addEventListener('change',e=>{cancelDrag?.();stop();rows=Number(e.target.value);render();changed();});
  settings.querySelector('.score-labels').addEventListener('click',e=>{labels=!labels;e.currentTarget.setAttribute('aria-checked',String(labels));render();changed();});
  staff.addEventListener('pointerdown',e=>{if(e.button===0)e.stopPropagation()});
  staff.addEventListener('click',e=>{
   if(e.target.closest('button')||performance.now()<ignoreStaffClickUntil)return;
   place(coords(e));
  });
  play.addEventListener('click',()=>{
   if(playing){stop();return;}stop();const visible=notes.filter(n=>n.beat<rows*16);
   if(!visible.length){status.textContent='Click the staff to add your first note.';return;}
   playing=true;play.textContent='Stop';const seconds=60/(Number(tempo.value)||100);
   notes.forEach((note,index)=>{
    if(note.beat>=rows*16)return;
    if(!note.rest)instrument.note(note.pitch,seconds*duration(note)*.9,note.beat*seconds).catch(()=>{status.textContent='Audio unavailable. Try Play again.';});
    timers.push(setTimeout(()=>{staff.querySelectorAll('.is-playing').forEach(b=>b.classList.remove('is-playing'));staff.querySelector(`[data-note="${index}"]`)?.classList.add('is-playing');},note.beat*seconds*1000));
   });
   timers.push(setTimeout(stop,(Math.max(...visible.map(n=>n.beat+duration(n))))*seconds*1000));
  });
  m.querySelector('.score-stop').addEventListener('click',stop);
  m.querySelector('.score-clear').addEventListener('click',()=>{cancelDrag?.();stop();notes=[];render();changed();});
  tempo.addEventListener('change',()=>{tempo.value=Math.max(40,Math.min(200,Number(tempo.value)||100));stop();changed();});
  m._boardGetState=()=>({notes:notes.map(n=>({...n})),tempo:Number(tempo.value),rows,labels});
  m._boardSetState=s=>{
   cancelDrag?.();stop();rows=Math.max(1,Math.min(4,Math.floor(Number(s?.rows)||1)));labels=s?.labels===undefined?true:Boolean(s.labels);
   settings.querySelector('.score-rows').value=rows;settings.querySelector('.score-labels').setAttribute('aria-checked',String(labels));
   notes=(Array.isArray(s?.notes)?s.notes:[]).map((n,i)=>typeof n==='number'?{beat:i,pitch:n}:n).map(n=>n&&({...n,pitch:n.pitch>72&&n.pitch<=84?n.pitch-12:n.pitch})).filter(n=>n&&pitches.includes(n.pitch)&&Number.isInteger(n.beat)&&n.beat>=0&&n.beat<64).map(n=>({...aligned({beat:n.beat,pitch:n.pitch},duration(n)),rest:n.rest===true}));
   const loaded=notes;notes=[];for(const note of loaded){removeOverlaps(note);notes.push(note)}
   tempo.value=Math.max(40,Math.min(200,Number(s?.tempo)||100));render();
  };
  const deactivate=m._deactivate,cleanup=m._cleanup;m._deactivate=()=>{cancelDrag?.();clearPreview();stop();deactivate?.();};m._cleanup=()=>{cancelDrag?.();clearPreview();stop();observer.disconnect();instrument.close();cleanup?.();};render();
 }
 window.TeacherTilesMusicscore={setup};
})();

;
/* Shared editor artwork and menu previews; commands remain in each editor. */
(()=>{'use strict';
const paths={
 color:'<path d="m6 17 6-13 6 13M8 13h8"/>',
 highlight:'<path d="m9 15 8-10 4 4-10 8-2-2ZM9 15l-3 3 2 2 3-3M4 21h8"/>',
 clearHighlight:'<path d="m9 15 8-10 4 4-10 8-2-2M9 15l-3 3 2 2 3-3M3 3l18 18"/>',
 fill:'<path d="m4 12 8-8 8 8-8 8zM9 3l5 5M20 16s3 3 0 4c-3-1 0-4 0-4Z"/>',
 justifyLeft:'<path d="M4 5h16M4 10h10M4 15h16M4 20h10"/>',
 justifyCenter:'<path d="M4 5h16M7 10h10M4 15h16M7 20h10"/>',
 justifyRight:'<path d="M4 5h16M10 10h10M4 15h16M10 20h10"/>',
 justifyFull:'<path d="M4 5h16M4 10h16M4 15h16M4 20h16"/>',
 insertUnorderedList:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>',
 insertOrderedList:'<path d="M10 6h10M10 12h10M10 18h10M3 4h1v5M3 9h3M3 13c3-2 4 1 1 3l-1 2h3"/>',
 indent:'<path d="M4 5h16M11 10h9M11 15h9M4 20h16m0-11 4 3-4 3"/>',
 outdent:'<path d="M4 5h16M11 10h9M11 15h9M4 20h16M8 9l-4 3 4 3"/>',
 undo:'<path d="M4 5v6h6M4 11l4-4a7 7 0 1 1 1 12"/>',
 redo:'<path d="M20 5v6h-6M20 11l-4-4a7 7 0 1 0-1 12"/>',
 strikeThrough:'<path d="M17 5c-1-1-3-2-5-2-3 0-5 2-5 4 0 3 4 4 7 5 2 1 3 2 3 4 0 3-3 5-6 5-2 0-4-1-5-2M3 12h18"/>',
 removeFormat:'<path d="M4 5h13M10 5l-3 14M4 19h5m5-5 6 6m0-6-6 6"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>'
};
const icon=name=>'<svg class="tt-format-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
const TEXT_COLOR_CHOICES=['#17191d','#ffffff','#5d6470','#244d78','#1d4ed8','#087e8b','#287442','#92700c','#b54708','#b42332','#8b4055','#7543a8'];
const HIGHLIGHT_COLOR_CHOICES=['#fff2a8','#ffe0a6','#ffd4bf','#ffcdd8','#eadcff','#dce8ff','#d4f2df','#cff0ee','#e2e8f0'];
const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
  function normalizeHexColor(value,fallback='#17191d'){
    const raw=String(value||'').trim();
    const short=raw.match(/^#([0-9a-f]{3})$/i);
    if(short)return '#'+short[1].split('').map(char=>char+char).join('').toLowerCase();
    return /^#[0-9a-f]{6}$/i.test(raw)?raw.toLowerCase():fallback;
  }
  function hexToHsv(value){
    const hex=normalizeHexColor(value,'#17191d').slice(1);
    const r=parseInt(hex.slice(0,2),16)/255,g=parseInt(hex.slice(2,4),16)/255,b=parseInt(hex.slice(4,6),16)/255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
    let h=0;
    if(delta){
      if(max===r)h=60*(((g-b)/delta)%6);
      else if(max===g)h=60*((b-r)/delta+2);
      else h=60*((r-g)/delta+4);
    }
    if(h<0)h+=360;
    return{h,s:max?delta/max:0,v:max};
  }
  function hsvToHex(h,s,v){
    const hue=((Number(h)%360)+360)%360,sat=limit(Number(s)||0,0,1),val=limit(Number(v)||0,0,1);
    const c=val*sat,x=c*(1-Math.abs((hue/60)%2-1)),s0=val-c;
    let r=0,g=0,b=0;
    if(hue<60){r=c;g=x}else if(hue<120){r=x;g=c}else if(hue<180){g=c;b=x}else if(hue<240){g=x;b=c}else if(hue<300){r=x;b=c}else{r=c;b=x}
    return '#'+[r+s0,g+s0,b+s0].map(channel=>Math.round(channel*255).toString(16).padStart(2,'0')).join('');
  }

function buildColorPickerContent(colorPicker,mode,{textColor,highlightColor,applyPickerColor,closeColorPicker}){
      const bindPickerChoice=(button,value)=>{button.dataset.richPickerColor=value;button.addEventListener('pointerdown',event=>{event.preventDefault();event.stopPropagation();applyPickerColor(value);});button.addEventListener('click',event=>{if(event.detail===0)applyPickerColor(value);});};
      colorPicker.replaceChildren();colorPicker.dataset.mode=mode;
      const header=document.createElement('header');
      const copy=document.createElement('div');
      const eyebrow=document.createElement('small');eyebrow.textContent='RICH TEXT';
      const title=document.createElement('strong');title.textContent=mode==='text'?'Text color':'Highlight';
      copy.append(eyebrow,title);
      const close=document.createElement('button');close.type='button';close.className='richtext-color-picker-close';close.setAttribute('aria-label','Close color picker');close.textContent='×';close.addEventListener('click',closeColorPicker);
      header.append(copy,close);colorPicker.appendChild(header);

      {
        const currentColor=mode==='text'?textColor:highlightColor;
        const picker=document.createElement('div');picker.className='richtext-spectrum-picker';
        const area=document.createElement('div');area.className='richtext-spectrum-area';area.setAttribute('role','slider');area.setAttribute('aria-label',(mode==='text'?'Text':'Highlight')+' color saturation and brightness');area.tabIndex=0;
        const areaKnob=document.createElement('i');areaKnob.className='richtext-spectrum-area-knob';area.appendChild(areaKnob);
        const hue=document.createElement('div');hue.className='richtext-spectrum-hue';hue.setAttribute('role','slider');hue.setAttribute('aria-label',(mode==='text'?'Text':'Highlight')+' color hue');hue.tabIndex=0;
        const hueKnob=document.createElement('i');hueKnob.className='richtext-spectrum-hue-knob';hue.appendChild(hueKnob);
        picker.append(area,hue);

        let state=hexToHsv(currentColor);
        const controls=document.createElement('form');controls.className='richtext-spectrum-controls';
        const preview=document.createElement('span');preview.className='richtext-spectrum-preview';preview.setAttribute('aria-hidden','true');
        const fieldWrap=document.createElement('label');fieldWrap.className='richtext-spectrum-hex';fieldWrap.textContent='#';
        const input=document.createElement('input');input.type='text';input.inputMode='text';input.maxLength=6;input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label',(mode==='text'?'Text':'Highlight')+' color hex value');fieldWrap.appendChild(input);
        const apply=document.createElement('button');apply.type='submit';apply.textContent='Apply';
        controls.append(preview,fieldWrap,apply);

        const renderSpectrum=({syncInput=true}={})=>{
          const hex=hsvToHex(state.h,state.s,state.v);
          area.style.setProperty('--richtext-picker-hue',String(state.h));
          areaKnob.style.left=`${state.s*100}%`;areaKnob.style.top=`${(1-state.v)*100}%`;
          hueKnob.style.left=`${state.h/360*100}%`;preview.style.background=hex;
          if(syncInput)input.value=hex.slice(1).toUpperCase();
          area.setAttribute('aria-valuetext',hex);hue.setAttribute('aria-valuenow',String(Math.round(state.h)));
        };
        const setAreaPoint=event=>{
          const rect=area.getBoundingClientRect();
          state.s=limit((event.clientX-rect.left)/Math.max(1,rect.width),0,1);
          state.v=1-limit((event.clientY-rect.top)/Math.max(1,rect.height),0,1);
          renderSpectrum();
        };
        const beginArea=event=>{
          if(event.button!==undefined&&event.button!==0)return;
          event.preventDefault();area.setPointerCapture?.(event.pointerId);setAreaPoint(event);
          const move=moveEvent=>{if(moveEvent.pointerId===event.pointerId)setAreaPoint(moveEvent)};
          const stop=upEvent=>{if(upEvent.pointerId!==event.pointerId)return;area.removeEventListener('pointermove',move);area.removeEventListener('pointerup',stop);area.removeEventListener('pointercancel',stop)};
          area.addEventListener('pointermove',move);area.addEventListener('pointerup',stop);area.addEventListener('pointercancel',stop);
        };
        const setHuePoint=event=>{
          const rect=hue.getBoundingClientRect();
          state.h=limit((event.clientX-rect.left)/Math.max(1,rect.width),0,1)*360;
          renderSpectrum();
        };
        const beginHue=event=>{
          if(event.button!==undefined&&event.button!==0)return;
          event.preventDefault();hue.setPointerCapture?.(event.pointerId);setHuePoint(event);
          const move=moveEvent=>{if(moveEvent.pointerId===event.pointerId)setHuePoint(moveEvent)};
          const stop=upEvent=>{if(upEvent.pointerId!==event.pointerId)return;hue.removeEventListener('pointermove',move);hue.removeEventListener('pointerup',stop);hue.removeEventListener('pointercancel',stop)};
          hue.addEventListener('pointermove',move);hue.addEventListener('pointerup',stop);hue.addEventListener('pointercancel',stop);
        };
        area.addEventListener('pointerdown',beginArea);hue.addEventListener('pointerdown',beginHue);
        area.addEventListener('keydown',event=>{
          const step=event.shiftKey?.05:.015;
          if(event.key==='ArrowLeft'){state.s=limit(state.s-step,0,1)}
          else if(event.key==='ArrowRight'){state.s=limit(state.s+step,0,1)}
          else if(event.key==='ArrowUp'){state.v=limit(state.v+step,0,1)}
          else if(event.key==='ArrowDown'){state.v=limit(state.v-step,0,1)}
          else return;
          event.preventDefault();renderSpectrum();
        });
        hue.addEventListener('keydown',event=>{
          if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
          event.preventDefault();state.h=(state.h+(event.key==='ArrowRight'?(event.shiftKey?15:3):-(event.shiftKey?15:3))+360)%360;renderSpectrum();
        });
        input.addEventListener('input',()=>{
          input.classList.remove('is-invalid');
          const raw=`#${input.value.trim().replace(/^#/,'')}`;
          if(/^#[0-9a-f]{6}$/i.test(raw)){state=hexToHsv(raw);renderSpectrum({syncInput:false});preview.style.background=raw}
        });
        controls.addEventListener('submit',event=>{
          event.preventDefault();
          const raw=`#${input.value.trim().replace(/^#/,'')}`;
          const chosen=/^#[0-9a-f]{6}$/i.test(raw)?raw:hsvToHex(state.h,state.s,state.v);
          if(!/^#[0-9a-f]{6}$/i.test(chosen)){input.classList.add('is-invalid');input.focus();return}
          applyPickerColor(chosen);
        });
        renderSpectrum();picker.hidden=true;
        const expand=document.createElement('button');expand.type='button';expand.className='richtext-spectrum-toggle';expand.innerHTML='<span>Color Picker</span>'+icon('chevron');expand.setAttribute('aria-expanded','false');expand.onclick=()=>{picker.hidden=!picker.hidden;expand.setAttribute('aria-expanded',String(!picker.hidden));};

        const quickLabel=document.createElement('div');quickLabel.className='richtext-color-section-label';quickLabel.textContent='Quick colors';colorPicker.appendChild(quickLabel);
        const grid=document.createElement('div');grid.className='richtext-color-grid richtext-color-grid--text';
        if(mode==='highlight'){const none=document.createElement('button');none.type='button';none.className='richtext-color-choice richtext-color-choice--clear';none.setAttribute('aria-label','No highlight');none.innerHTML='<span aria-hidden="true"></span>';bindPickerChoice(none,'transparent');grid.append(none);}
        (mode==='text'?TEXT_COLOR_CHOICES:HIGHLIGHT_COLOR_CHOICES).forEach(value=>{
          const button=document.createElement('button');button.type='button';button.className='richtext-color-choice';button.style.setProperty('--choice-color',value);button.setAttribute('aria-label',value);button.title=value;
          button.classList.toggle('is-active',normalizeHexColor(value,value).toLowerCase()===normalizeHexColor(currentColor,currentColor).toLowerCase());
          const dot=document.createElement('span');dot.setAttribute('aria-hidden','true');button.appendChild(dot);bindPickerChoice(button,value);grid.appendChild(button);
        });
        const shelf=document.createElement('div');shelf.className='richtext-spectrum-shelf';shelf.append(expand,picker);colorPicker.append(grid,controls,shelf);
        return;
      }


    }
function optionPreview(button,kind,value){
 button.classList.add('tt-format-option');button.dataset.previewKind=kind;
 if(kind==='font')button.style.fontFamily='"'+value.replace(/["\\]/g,'')+'", sans-serif';
 if(kind==='block'){button.dataset.textStyle=value;button.style.setProperty('--preview-size',({p:14,h1:28,h2:23,h3:18,blockquote:16}[value]||14)+'px');}
}
function enhance(toolbar){
 toolbar.classList.add('tt-format-toolbar');toolbar.dataset.preserveTextEdit='true';
 toolbar.querySelectorAll('[data-format],[data-rich-command]').forEach(b=>{const key=b.dataset.format||b.dataset.richCommand;if(paths[key]){b.innerHTML=icon(key);b.classList.add('tt-format-button');}});
 for(const [selector,name]of [['.richtext-color','color'],['.richtext-highlight','highlight']]){const b=toolbar.querySelector(selector);if(!b)continue;b.querySelector('svg')?.remove();b.insertAdjacentHTML('afterbegin',icon(name));b.insertAdjacentHTML('beforeend',icon('chevron'));b.classList.add('tt-format-color');}
}
function sync(toolbar){
 for(const input of toolbar.querySelectorAll('.pres-object-color,.pres-highlight'))input.parentElement.style.setProperty('--format-color',input.value);
 toolbar.querySelectorAll('select').forEach(s=>s._formatControl?.sync());
}
function selectMenu(select,{kind,beforeOpen=()=>{},preview=()=>{}}={}){
 select.style.display='none';const trigger=document.createElement('button');trigger.type='button';trigger.className='tt-format-select pres-text-control';trigger.dataset.selectKind=kind;trigger.setAttribute('aria-label',select.getAttribute('aria-label'));trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const label=document.createElement('span');trigger.append(label);trigger.insertAdjacentHTML('beforeend',icon('chevron'));select.after(trigger);
 const menu=document.createElement('div');menu.className='tt-format-menu';menu.setAttribute('popover','auto');menu.dataset.menuKind=kind;menu.setAttribute('aria-label',select.getAttribute('aria-label'));select.parentElement.append(menu);
 const list=document.createElement('div');list.setAttribute('role','listbox');list.setAttribute('aria-label',select.getAttribute('aria-label'));
 let search=null;if(kind==='font'){search=document.createElement('input');search.type='search';search.placeholder='Search fonts';search.setAttribute('aria-label','Search fonts');menu.append(search);}menu.append(list);
 const sync=()=>{label.textContent=select.selectedOptions[0]?.textContent||'';list.querySelectorAll('[role=option]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.value===select.value)));};
 function render(){list.replaceChildren();const query=search?.value.trim().toLowerCase()||'';for(const child of select.children){const group=child.tagName==='OPTGROUP'?child:null,options=group?[...group.children]:[child],matches=options.filter(o=>o.textContent.toLowerCase().includes(query));if(!matches.length)continue;if(group){const h=document.createElement('div');h.className='tt-format-menu-label';h.textContent=group.label;list.append(h);}for(const option of matches){const b=document.createElement('button');b.type='button';b.textContent=option.textContent;b.dataset.value=option.value;b.setAttribute('role','option');optionPreview(b,kind,option.value);b.onpointerdown=e=>e.preventDefault();b.onpointerenter=()=>preview(option.value);b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync();menu.hidePopover();};list.append(b);}}sync();}
 if(search)search.oninput=render;
 trigger.onclick=()=>{if(menu.matches(':popover-open')){menu.hidePopover();return;}beforeOpen();if(search)search.value='';render();menu.showPopover();const r=trigger.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(r.left,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(r.bottom+6,innerHeight-menu.offsetHeight-8))+'px';(search||list.querySelector('[aria-selected=true]')||list.querySelector('button'))?.focus({preventScroll:true});};
 menu.addEventListener('toggle',()=>trigger.setAttribute('aria-expanded',String(menu.matches(':popover-open'))));
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();menu.hidePopover();trigger.focus();}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)));buttons[next]?.focus();}});
 select._formatControl={sync,close:()=>{if(menu.matches(':popover-open'))menu.hidePopover();}};sync();return select._formatControl;
}
window.TeacherTilesFormattingToolbar=Object.freeze({icon,enhance,sync,optionPreview,selectMenu,buildColorPickerContent});
})();

;
(()=>{
  'use strict';

  const FONT_CHOICES=[
    ['Inter','Inter'],['Lexend','Lexend'],['Poppins','Poppins'],['Nunito','Nunito'],['Quicksand','Quicksand'],['Oswald','Oswald'],
    ['Lora','Lora'],['Merriweather','Merriweather'],['Playfair Display','Playfair Display'],['Caveat','Caveat'],['Pacifico','Pacifico'],
    ['DM Sans','DM Sans'],['Space Grotesk','Space Grotesk'],['Roboto Mono','Roboto Mono'],['Calibri','Calibri']
  ];
  const FONT_SIZES=[12,14,16,18,22,28,36,48,64];
  const ALLOWED_TAGS=new Set(['P','DIV','BR','H1','H2','H3','BLOCKQUOTE','B','STRONG','I','EM','U','S','STRIKE','SPAN','UL','OL','LI','FONT','IMG']);
  const MAX_SANITIZED_HTML=6000000;
  const MAX_IMAGE_DATA_URL=800000;
  const IMAGE_TYPES=new Set(['image/png','image/jpeg','image/webp']);
  const XHTML_NS='http://www.w3.org/1999/xhtml';
  const IMAGE_LAYOUTS=new Set(['block','wrap-left','wrap-right','free']);
  const limit=(value,min,max)=>Math.max(min,Math.min(max,value));


  function safeColor(value){
    const probe=document.createElement('span');
    probe.style.color='';
    probe.style.color=String(value||'');
    return probe.style.color||'';
  }
  function safeFont(value){
    const raw=String(value||'').replace(/["']/g,'').trim();
    const match=FONT_CHOICES.find(([font])=>raw.toLowerCase().includes(font.toLowerCase()));
    return match?.[0]||'';
  }
  function safeImageSrc(value){
    const src=String(value||'');
    return src.length<=MAX_IMAGE_DATA_URL&&/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(src)?src:'';
  }
  function normalizeHexColor(value,fallback='#17191d'){
    const raw=String(value||'').trim();
    const short=raw.match(/^#([0-9a-f]{3})$/i);
    if(short)return '#'+short[1].split('').map(char=>char+char).join('').toLowerCase();
    return /^#[0-9a-f]{6}$/i.test(raw)?raw.toLowerCase():fallback;
  }
  function imageNumeric(value,fallback=0){
    const number=Number(value);return Number.isFinite(number)?number:fallback;
  }
  function applyImagePresentation(img){
    if(!(img instanceof HTMLImageElement))return;
    const layout=IMAGE_LAYOUTS.has(img.dataset.richLayout)?img.dataset.richLayout:'block';
    const width=limit(imageNumeric(img.dataset.richWidth,parseFloat(img.style.width)||320),64,1600);
    img.dataset.richImage='true';img.dataset.richLayout=layout;img.dataset.richWidth=String(Math.round(width));
    img.draggable=false;img.style.width=`${Math.round(width)}px`;img.style.height='auto';img.style.display='block';img.style.boxSizing='border-box';
    img.style.maxWidth=layout==='free'?'none':'calc(100% - 8px)';
    if(layout==='free'){
      const left=limit(imageNumeric(img.dataset.richLeft,18),-5000,5000),top=limit(imageNumeric(img.dataset.richTop,18),-5000,5000);
      img.dataset.richLeft=String(Math.round(left));img.dataset.richTop=String(Math.round(top));
      img.style.position='absolute';img.style.left=`${Math.round(left)}px`;img.style.top=`${Math.round(top)}px`;img.style.float='none';img.style.margin='0';img.style.zIndex='2';
    }else{
      delete img.dataset.richLeft;delete img.dataset.richTop;img.style.position='relative';img.style.left='';img.style.top='';img.style.zIndex='';
      if(layout==='wrap-left'){img.style.float='left';img.style.margin='.35em 16px .7em 0'}
      else if(layout==='wrap-right'){img.style.float='right';img.style.margin='.35em 0 .7em 16px'}
      else{img.style.float='none';img.style.margin='.75em auto'}
    }
  }
  function cleanStyle(styleText=''){
    const source=document.createElement('span');
    source.setAttribute('style',styleText);
    const clean=[];
    const color=safeColor(source.style.color);if(color)clean.push(`color:${color}`);
    const background=safeColor(source.style.backgroundColor);if(background&&background!=='rgba(0, 0, 0, 0)'&&background!=='transparent')clean.push(`background-color:${background}`);
    const family=safeFont(source.style.fontFamily);if(family)clean.push(`font-family:${family}`);
    const size=source.style.fontSize;if(/^\d+(?:\.\d+)?px$/.test(size))clean.push(`font-size:${size}`);
    const align=source.style.textAlign;if(['left','center','right','justify'].includes(align))clean.push(`text-align:${align}`);
    const weight=source.style.fontWeight;if(/^(?:normal|bold|[1-9]00)$/.test(weight))clean.push(`font-weight:${weight}`);
    const fontStyle=source.style.fontStyle;if(['normal','italic'].includes(fontStyle))clean.push(`font-style:${fontStyle}`);
    const decoration=source.style.textDecorationLine||source.style.textDecoration;
    if(decoration&&/^(?:(?:none|underline|line-through)(?:\s+|$))+$/.test(decoration.trim()))clean.push(`text-decoration-line:${decoration.trim()}`);
    return clean.join(';');
  }
  function sanitizeHTML(html=''){
    const template=document.createElement('template');
    template.innerHTML=String(html).slice(0,MAX_SANITIZED_HTML);
    const visit=node=>{
      for(const child of [...node.childNodes]){
        if(child.nodeType===Node.COMMENT_NODE){child.remove();continue}
        if(child.nodeType!==Node.ELEMENT_NODE)continue;
        const tag=child.tagName;
        if(!ALLOWED_TAGS.has(tag)){
          visit(child);
          child.replaceWith(...child.childNodes);
          continue;
        }
        if(tag==='IMG'){
          const src=safeImageSrc(child.getAttribute('src'));
          if(!src){child.remove();continue}
          const alt=String(child.getAttribute('alt')||'').slice(0,180);
          const layout=IMAGE_LAYOUTS.has(child.dataset.richLayout)?child.dataset.richLayout:'block';
          const width=limit(imageNumeric(child.dataset.richWidth,parseFloat(child.style.width)||320),64,1600);
          const left=limit(imageNumeric(child.dataset.richLeft,18),-5000,5000),top=limit(imageNumeric(child.dataset.richTop,18),-5000,5000);
          for(const attr of [...child.attributes])child.removeAttribute(attr.name);
          child.setAttribute('src',src);child.setAttribute('alt',alt);child.setAttribute('draggable','false');
          child.dataset.richImage='true';child.dataset.richLayout=layout;child.dataset.richWidth=String(Math.round(width));
          if(layout==='free'){child.dataset.richLeft=String(Math.round(left));child.dataset.richTop=String(Math.round(top))}
          applyImagePresentation(child);
          continue;
        }
        const style=cleanStyle(child.getAttribute('style')||'');
        const fontFace=tag==='FONT'?safeFont(child.getAttribute('face')||''):'';
        const fontColor=tag==='FONT'?safeColor(child.getAttribute('color')||''):'';
        const fontSize=tag==='FONT'&&/^[1-7]$/.test(child.getAttribute('size')||'')?child.getAttribute('size'):'';
        for(const attr of [...child.attributes])child.removeAttribute(attr.name);
        if(style)child.setAttribute('style',style);
        if(fontFace)child.setAttribute('face',fontFace);
        if(fontColor)child.setAttribute('color',fontColor);
        if(fontSize)child.setAttribute('size',fontSize);
        visit(child);
      }
    };
    visit(template.content);
    return template.innerHTML;
  }
  function rgbToHex(value,fallback='#17191d'){
    const match=String(value||'').match(/rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i);
    if(!match)return /^#[0-9a-f]{6}$/i.test(value||'')?value:fallback;
    return '#'+[match[1],match[2],match[3]].map(n=>Math.max(0,Math.min(255,Number(n))).toString(16).padStart(2,'0')).join('');
  }
  function isTransparent(value){
    return !value||value==='transparent'||/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(value);
  }
  function readFileAsDataURL(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(String(reader.result||''));
      reader.onerror=()=>reject(reader.error||new Error('Could not read image'));
      reader.readAsDataURL(file);
    });
  }
  function loadImage(url,timeout=6000){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      const timer=setTimeout(()=>{image.src='';reject(new Error('Image loading timed out'))},timeout);
      image.onload=()=>{clearTimeout(timer);resolve(image)};
      image.onerror=()=>{clearTimeout(timer);reject(new Error('Could not load image'))};
      image.src=url;
    });
  }
  async function prepareImageFile(file){
    if(!file||!IMAGE_TYPES.has(file.type))throw new Error('Choose a PNG, JPG, or WebP image.');
    if(file.size>12*1024*1024)throw new Error('That image is too large. Choose one under 12 MB.');
    const source=await readFileAsDataURL(file);
    const image=await loadImage(source);
    const sourceWidth=Math.max(1,image.naturalWidth||image.width||1);
    const sourceHeight=Math.max(1,image.naturalHeight||image.height||1);
    const attempts=[
      [1400,.86],[1400,.72],[1200,.72],[1100,.64],[950,.62],[800,.6],[680,.58]
    ];
    let best='',bestWidth=sourceWidth,bestHeight=sourceHeight;
    for(const [maxSide,quality] of attempts){
      const scale=Math.min(1,maxSide/Math.max(sourceWidth,sourceHeight));
      const width=Math.max(1,Math.round(sourceWidth*scale));
      const height=Math.max(1,Math.round(sourceHeight*scale));
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d',{alpha:true});
      context.drawImage(image,0,0,width,height);
      const data=canvas.toDataURL('image/webp',quality);
      best=data;bestWidth=width;bestHeight=height;
      if(data.length<=MAX_IMAGE_DATA_URL)break;
    }
    if(!safeImageSrc(best))throw new Error('That image could not be compressed enough for the tile.');
    return{src:best,width:bestWidth,height:bestHeight,alt:String(file.name||'Inserted image').replace(/\.[^.]+$/,'').slice(0,180)||'Inserted image'};
  }
  function escapeHTML(value){
    return String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  }
  function downloadBlob(blob,filename){
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.rel='noopener';
    document.body.appendChild(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2500);
  }

  function setup(m){
    const editor=m.querySelector('.richtext-editor');
    const toolbar=m.querySelector('.richtext-toolbar');
    window.TeacherTilesFormattingToolbar.enhance(toolbar);
    const clearHighlight=document.createElement('button');clearHighlight.type='button';clearHighlight.className='tt-format-button';clearHighlight.dataset.richCommand='clearHighlight';clearHighlight.setAttribute('aria-label','Remove highlight');clearHighlight.title='Remove highlight';clearHighlight.innerHTML=window.TeacherTilesFormattingToolbar.icon('clearHighlight');toolbar.querySelector('.richtext-highlight').after(clearHighlight);
    const blockSelect=m.querySelector('.richtext-block');
    const fontSelect=m.querySelector('.richtext-font');
    const sizeSelect=m.querySelector('.richtext-size');
    const colorButton=m.querySelector('.richtext-color');
    const colorSwatch=m.querySelector('.richtext-color-swatch');
    const highlightButton=m.querySelector('.richtext-highlight');
    const highlightSwatch=m.querySelector('.richtext-highlight-swatch');
    const imageButton=m.querySelector('.richtext-image');
    const imageInput=m.querySelector('.richtext-image-input');
    const exportButton=m.querySelector('.richtext-export-button');
    const spellcheckButton=m.querySelector('.richtext-spellcheck');
    const toast=m.querySelector('.richtext-toast');
    const buttons=[...toolbar.querySelectorAll('[data-rich-command]')];
    let savedRange=null;
    let selectionFrame=0;
    let changeFrame=0;
    let toastTimer=0;
    let exportFrame=0;
    let colorPickerFrame=0;
    let imageOverlayFrame=0;
    let selectedImage=null;
    let textColor='#17191d';
    let pendingTextColor='';
    let highlightColor='#fff2a8';
    let spellcheckEnabled=m.dataset.richSpellcheck!=='false';

    toolbar.dataset.preserveTextEdit='true';

    const revealRichTextToolbar=()=>{
      if(toolbar.hidden)toolbar.hidden=false;
    };
    const activateRichTextHover=event=>{
      if(!event.isTrusted)return;
      const moved=Math.abs(Number(event.movementX)||0)+Math.abs(Number(event.movementY)||0);
      if(moved<=0)return;
      revealRichTextToolbar();
      m.classList.add('is-richtext-hovered');
    };
    const revealRichTextToolbarFromPointer=event=>{
      if(!event.isTrusted)return;
      revealRichTextToolbar();
    };
    const clearRichTextHover=()=>m.classList.remove('is-richtext-hovered');
    m.addEventListener('pointermove',activateRichTextHover);
    m.addEventListener('pointerdown',revealRichTextToolbarFromPointer,true);
    m.addEventListener('pointerleave',clearRichTextHover);

    FONT_CHOICES.forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;fontSelect.appendChild(option)});
    FONT_SIZES.forEach(size=>{const option=document.createElement('option');option.value=String(size);option.textContent=`${size}px`;sizeSelect.appendChild(option)});
    fontSelect.value='Inter';sizeSelect.value='16';

    const richSelectControls=[];
    let activeRichSelect=null;
    const closeRichSelect=()=>{
      if(!activeRichSelect)return;
      activeRichSelect.menu.hidden=true;
      activeRichSelect.trigger.setAttribute('aria-expanded','false');
      activeRichSelect=null;
      if(!m.classList.contains('is-richtext-color-open')&&!m.classList.contains('is-richtext-export-open'))m.classList.remove('is-richtext-popover-open');
    };
    const positionRichSelect=control=>{
      if(!control||control.menu.hidden||!control.trigger.isConnected){closeRichSelect();return}
      const rect=control.trigger.getBoundingClientRect(),width=control.menu.offsetWidth,height=control.menu.offsetHeight;
      const left=Math.max(8,Math.min(rect.left,innerWidth-width-8));
      const below=rect.bottom+6;
      const top=below+height<=innerHeight-8?below:Math.max(8,rect.top-height-6);
      control.menu.style.left=`${left}px`;control.menu.style.top=`${top}px`;
    };
    const syncRichSelect=control=>{
      const option=control.select.selectedOptions?.[0]||control.select.options?.[control.select.selectedIndex];
      control.label.textContent=option?.textContent||'';
      control.menu.querySelectorAll('[data-rich-select-value]').forEach(button=>{
        const selected=button.dataset.richSelectValue===control.select.value;
        button.classList.toggle('is-selected',selected);
        button.setAttribute('aria-selected',String(selected));
      });
    };
    const buildRichSelect=(select,kind)=>{
      select.style.display='none';
      const trigger=document.createElement('button');
      trigger.type='button';
      trigger.className=`richtext-select-trigger richtext-select-trigger--${kind}`;
      trigger.setAttribute('aria-label',select.getAttribute('aria-label'));
      trigger.setAttribute('aria-haspopup','listbox');
      trigger.setAttribute('aria-expanded','false');
      trigger.dataset.preserveTextEdit='true';
      const label=document.createElement('span');
      label.className='richtext-select-trigger-label';
      const chevron=document.createElementNS('http://www.w3.org/2000/svg','svg');
      chevron.setAttribute('viewBox','0 0 12 8');
      chevron.setAttribute('aria-hidden','true');
      chevron.innerHTML='<path d="M1.5 1.5 6 6l4.5-4.5"/>';
      trigger.append(label,chevron);
      select.after(trigger);

      const menu=document.createElement('div');
      menu.className=`richtext-select-menu richtext-select-menu--${kind}`;
      menu.hidden=true;
      menu.setAttribute('role','listbox');
      menu.setAttribute('aria-label',select.getAttribute('aria-label')||'Rich Text options');
      menu.dataset.preserveTextEdit='true';
      for(const option of select.options){
        const choice=document.createElement('button');
        choice.type='button';
        choice.dataset.richSelectValue=option.value;
        choice.setAttribute('role','option');
        choice.textContent=option.textContent;
        window.TeacherTilesFormattingToolbar.optionPreview(choice,kind,option.value);
        choice.addEventListener('pointerdown',event=>{
          rememberSelection();
          event.preventDefault();
          event.stopPropagation();
        });
        choice.addEventListener('click',()=>{
          select.value=option.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          syncRichSelect(control);
          closeRichSelect();
        });
        menu.appendChild(choice);
      }
      document.body.appendChild(menu);

      const control={select,trigger,label,menu,kind};
      richSelectControls.push(control);
      syncRichSelect(control);

      trigger.addEventListener('pointerdown',event=>{
        rememberSelection();
        event.preventDefault();
        event.stopPropagation();
      });
      trigger.addEventListener('click',()=>{
        rememberSelection();
        if(activeRichSelect===control){closeRichSelect();return}
        closeRichSelect();
        activeRichSelect=control;
        menu.hidden=false;
        trigger.setAttribute('aria-expanded','true');
        m.classList.add('is-richtext-popover-open');
        syncRichSelect(control);
        positionRichSelect(control);
      });
      return control;
    };
    const blockControl=buildRichSelect(blockSelect,'block');
    const fontControl=buildRichSelect(fontSelect,'font');
    const sizeControl=buildRichSelect(sizeSelect,'size');
    const syncRichSelects=()=>richSelectControls.forEach(syncRichSelect);
    const outsideRichSelect=event=>{
      if(!activeRichSelect)return;
      if(activeRichSelect.menu.contains(event.target)||activeRichSelect.trigger.contains(event.target))return;
      closeRichSelect();
    };
    document.addEventListener('pointerdown',outsideRichSelect,true);
    window.addEventListener('resize',closeRichSelect);

    const showToast=(message,{error=false}={})=>{
      if(!toast)return;
      clearTimeout(toastTimer);toast.textContent=message;toast.hidden=false;toast.classList.toggle('is-error',error);
      toastTimer=setTimeout(()=>{toast.hidden=true;toast.classList.remove('is-error')},2800);
    };
    const selectionInEditor=()=>{
      const selection=getSelection();
      return Boolean(selection?.rangeCount&&selection.anchorNode&&editor.contains(selection.anchorNode));
    };
    const rememberSelection=()=>{
      if(!selectionInEditor())return;
      const selection=getSelection();
      savedRange=selection.getRangeAt(0).cloneRange();
    };
    const focusEditor=()=>{
      if(typeof enterModuleTextEdit==='function')enterModuleTextEdit(editor);
      else editor.focus({preventScroll:true});
    };
    const restoreSelection=()=>{
      focusEditor();
      const selection=getSelection();
      selection.removeAllRanges();
      if(savedRange&&editor.contains(savedRange.commonAncestorContainer))selection.addRange(savedRange);
      else{
        const range=document.createRange();
        range.selectNodeContents(editor);range.collapse(false);selection.addRange(range);
      }
    };
    const markChanged=()=>{
      cancelAnimationFrame(changeFrame);
      changeFrame=requestAnimationFrame(()=>{changeFrame=0;notifyBoardChanged('rich-text')});
    };
    const syncSpellcheck=()=>{
      spellcheckEnabled=Boolean(spellcheckEnabled);
      m.dataset.richSpellcheck=String(spellcheckEnabled);
      editor.dataset.spellcheckManaged='true';
      editor.spellcheck=spellcheckEnabled;
      editor.setAttribute('spellcheck',String(spellcheckEnabled));
      if(spellcheckButton){
        spellcheckButton.setAttribute('aria-pressed',String(spellcheckEnabled));
        spellcheckButton.setAttribute('aria-label',spellcheckEnabled?'Turn spellcheck off':'Turn spellcheck on');
        spellcheckButton.title=spellcheckEnabled?'Spellcheck on':'Spellcheck off';
      }
    };
    const convertSizeFonts=size=>{
      editor.querySelectorAll('font[size="7"]').forEach(font=>{
        const span=document.createElement('span');span.style.fontSize=`${size}px`;
        while(font.firstChild)span.appendChild(font.firstChild);
        for(const attr of [...font.attributes]){
          if(attr.name==='face')span.style.fontFamily=safeFont(attr.value)||'';
          if(attr.name==='color')span.style.color=safeColor(attr.value)||'';
        }
        font.replaceWith(span);
      });
    };
    const richToggleCommands=new Set(['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList']);
    const runEditorHistory=direction=>{
      restoreSelection();
      try{document.execCommand(direction,false,null)}catch{}
      rememberSelection();markChanged();queueSync();
    };
    const runCommand=(command,value=null)=>{
      if(command==='undo'||command==='redo'){runEditorHistory(command);return}
      restoreSelection();
      const isToggle=richToggleCommands.has(command);
      const expected=isToggle?!commandIsActive(command):null;
      if(isToggle){
        try{document.execCommand('styleWithCSS',false,false)}catch{}
        document.execCommand(command,false,value);
        try{document.execCommand('styleWithCSS',false,true)}catch{}
      }else{
        try{document.execCommand('styleWithCSS',false,true)}catch{}
        if(command==='fontSizePx'){
          try{document.execCommand('styleWithCSS',false,false)}catch{}
          document.execCommand('fontSize',false,'7');
          convertSizeFonts(Number(value)||16);
          try{document.execCommand('styleWithCSS',false,true)}catch{}
        }else document.execCommand(command,false,value);
      }
      rememberSelection();
      if(expected!==null){
        const button=buttons.find(item=>item.dataset.richCommand===command);
        button?.classList.toggle('is-active',expected);
        button?.setAttribute('aria-pressed',String(expected));
      }
      markChanged();queueSync();
    };
    const runHighlight=value=>{
      restoreSelection();
      try{document.execCommand('styleWithCSS',false,true)}catch{}
      let applied=false;
      try{applied=document.execCommand('hiliteColor',false,value)}catch{}
      if(!applied)try{document.execCommand('backColor',false,value)}catch{}
      rememberSelection();syncToolbar();markChanged();
    };

    const colorPicker=document.createElement('div');colorPicker.className='richtext-color-picker';colorPicker.hidden=true;colorPicker.setAttribute('role','dialog');colorPicker.setAttribute('aria-label','Rich Text color picker');colorPicker.dataset.preserveTextEdit='true';document.body.appendChild(colorPicker);
    let colorPickerMode='',colorPickerAnchor=null;
    const syncColorPickerHost=()=>{
      const host=document.fullscreenElement===m?m:document.body;
      if(colorPicker.parentElement!==host)host.appendChild(colorPicker);
      if(!colorPicker.hidden)requestAnimationFrame(positionColorPicker);
    };
    const closeColorPicker=()=>{
      colorPicker.hidden=true;colorPickerMode='';colorPickerAnchor?.setAttribute('aria-expanded','false');colorPickerAnchor=null;m.classList.remove('is-richtext-color-open');if(!activeRichSelect&&!m.classList.contains('is-richtext-export-open'))m.classList.remove('is-richtext-popover-open');cancelAnimationFrame(colorPickerFrame);colorPickerFrame=0;
    };
    const positionColorPicker=()=>{
      if(colorPicker.hidden||!colorPickerAnchor?.isConnected){closeColorPicker();return}
      const anchorRect=colorPickerAnchor.getBoundingClientRect(),width=colorPicker.offsetWidth,height=colorPicker.offsetHeight;
      const left=Math.max(8,Math.min(anchorRect.left,innerWidth-width-8));
      const below=anchorRect.bottom+7,top=below+height<=innerHeight-8?below:Math.max(8,anchorRect.top-height-7);
      colorPicker.style.left=`${left}px`;colorPicker.style.top=`${top}px`;colorPickerFrame=requestAnimationFrame(positionColorPicker);
    };
    const applyPickerColor=value=>{
      if(colorPickerMode==='text'){
        const chosen=normalizeHexColor(value,textColor);
        pendingTextColor=chosen;
        runCommand('foreColor',chosen);
        textColor=chosen;
        colorSwatch.style.background=chosen;
        colorSwatch.classList.remove('is-clear');
      }else if(colorPickerMode==='highlight'){
        if(value==='transparent'){
          runHighlight('transparent');highlightSwatch.classList.add('is-clear');highlightSwatch.style.background='transparent';
        }else{
          highlightColor=normalizeHexColor(value,highlightColor);highlightSwatch.style.background=highlightColor;highlightSwatch.classList.remove('is-clear');runHighlight(highlightColor);
        }
      }
      closeColorPicker();
    };
    const buildColorPicker=mode=>window.TeacherTilesFormattingToolbar.buildColorPickerContent(colorPicker,mode,{textColor,highlightColor,applyPickerColor,closeColorPicker});
    const openColorPicker=(mode,anchorButton)=>{
      rememberSelection();closeRichSelect();if(!exportMenu?.hidden)closeExportMenu();syncColorPickerHost();
      if(!colorPicker.hidden&&colorPickerMode===mode){closeColorPicker();return}
      closeColorPicker();colorPickerMode=mode;colorPickerAnchor=anchorButton;buildColorPicker(mode);colorPicker.hidden=false;anchorButton.setAttribute('aria-expanded','true');m.classList.add('is-richtext-popover-open','is-richtext-color-open');positionColorPicker();
    };
    const outsideColorPicker=event=>{if(!colorPicker.hidden&&!colorPicker.contains(event.target)&&!colorPickerAnchor?.contains(event.target))closeColorPicker()};
    colorPicker.addEventListener('pointerdown',event=>{
      rememberSelection();
      const editableField=event.target.closest('input,textarea');
      if(!editableField&&event.target.closest('button'))event.preventDefault();
      event.stopPropagation();
    });
    document.addEventListener('pointerdown',outsideColorPicker,true);colorPicker.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();const anchor=colorPickerAnchor;closeColorPicker();anchor?.focus({preventScroll:true})}});
    document.addEventListener('fullscreenchange',syncColorPickerHost);
    const selectionElement=()=>{
      const selection=getSelection();
      if(!selection?.rangeCount||!selection.anchorNode||!editor.contains(selection.anchorNode))return null;
      return selection.anchorNode.nodeType===Node.ELEMENT_NODE?selection.anchorNode:selection.anchorNode.parentElement;
    };
    const blockName=element=>{
      const block=element?.closest?.('h1,h2,h3,blockquote,p,div,li');
      if(!block||!editor.contains(block))return 'p';
      return block.tagName.toLowerCase()==='div'?'p':block.tagName.toLowerCase();
    };
    const activeBackground=element=>{
      let node=element;
      while(node&&node!==editor){
        const value=getComputedStyle(node).backgroundColor;
        if(!isTransparent(value))return rgbToHex(value,highlightColor);
        node=node.parentElement;
      }
      return '';
    };
    const hasTextDecoration=(element,kind)=>{
      for(let node=element;node&&node!==editor;node=node.parentElement){
        const line=getComputedStyle(node).textDecorationLine||'';
        if(line.split(/\s+/).includes(kind))return true;
      }
      return false;
    };
    const commandIsActive=command=>{
      const element=selectionElement();
      if(!element)return false;
      const computed=getComputedStyle(element);
      if(command==='bold'){
        const weight=computed.fontWeight;
        return weight==='bold'||Number.parseInt(weight,10)>=600;
      }
      if(command==='italic')return /italic|oblique/.test(computed.fontStyle);
      if(command==='underline')return hasTextDecoration(element,'underline');
      if(command==='strikeThrough')return hasTextDecoration(element,'line-through');
      if(command==='insertUnorderedList')return Boolean(element.closest('ul'));
      if(command==='insertOrderedList')return Boolean(element.closest('ol'));
      if(command==='justifyLeft'){
        const align=(element.closest('h1,h2,h3,blockquote,p,div,li')?getComputedStyle(element.closest('h1,h2,h3,blockquote,p,div,li')).textAlign:computed.textAlign)||'left';
        return align==='left'||align==='start'||align==='-webkit-auto';
      }
      if(command==='justifyCenter')return computed.textAlign==='center';
      if(command==='justifyRight')return computed.textAlign==='right'||computed.textAlign==='end';
      try{return document.queryCommandState(command)}catch{return false}
    };
    const syncToolbar=()=>{
      if(!selectionInEditor())return;
      const element=selectionElement();
      if(!element)return;
      for(const button of buttons){
        const command=button.dataset.richCommand;
        if(!['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','justifyLeft','justifyCenter','justifyRight'].includes(command))continue;
        const active=commandIsActive(command);
        button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
      }
      const block=blockName(element);blockSelect.value=[...blockSelect.options].some(option=>option.value===block)?block:'p';
      const computed=getComputedStyle(element);
      const family=FONT_CHOICES.find(([font])=>computed.fontFamily.toLowerCase().includes(font.toLowerCase()))?.[0]||'Inter';
      fontSelect.value=family;
      const px=parseFloat(computed.fontSize)||16;
      const nearest=FONT_SIZES.reduce((best,size)=>Math.abs(size-px)<Math.abs(best-px)?size:best,FONT_SIZES[0]);
      sizeSelect.value=String(nearest);
      if(pendingTextColor){
        textColor=pendingTextColor;
        pendingTextColor='';
      }else{
        let commandColor='';
        try{commandColor=String(document.queryCommandValue('foreColor')||'')}catch{}
        textColor=rgbToHex(commandColor,rgbToHex(computed.color,textColor));
      }
      colorSwatch.style.background=textColor;colorSwatch.classList.remove('is-clear');
      const highlight=activeBackground(element);
      if(highlight){highlightColor=highlight;highlightSwatch.style.background=highlightColor;highlightSwatch.classList.remove('is-clear')}
      else{highlightSwatch.style.background='transparent';highlightSwatch.classList.add('is-clear')}
      syncRichSelects();
    };
    const queueSync=()=>{cancelAnimationFrame(selectionFrame);selectionFrame=requestAnimationFrame(()=>{selectionFrame=0;rememberSelection();syncToolbar()})};

    const imageOverlay=document.createElement('div');imageOverlay.className='richtext-image-overlay';imageOverlay.hidden=true;imageOverlay.setAttribute('aria-hidden','true');imageOverlay.dataset.preserveTextEdit='true';
    const imageControls=document.createElement('div');imageControls.className='richtext-image-controls';imageControls.setAttribute('role','toolbar');imageControls.setAttribute('aria-label','Image layout');
    const imageLayoutButtons=[];
    const imageLayouts=[
      ['block','Text above and below','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M7 9h10v7H7zM4 20h16"/></svg>'],
      ['wrap-left','Wrap text on right','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="7" height="8" rx="1"/><path d="M14 6h6M14 10h6M14 14h6M4 18h16"/></svg>'],
      ['wrap-right','Wrap text on left','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="13" y="6" width="7" height="8" rx="1"/><path d="M4 6h6M4 10h6M4 14h6M4 18h16"/></svg>'],
      ['free','Free placement','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M9.5 4 12 1.5 14.5 4M9.5 20 12 22.5l2.5-2.5M4 9.5 1.5 12 4 14.5M20 9.5l2.5 2.5-2.5 2.5"/></svg>']
    ];
    imageLayouts.forEach(([layout,label,icon])=>{const button=document.createElement('button');button.type='button';button.dataset.imageLayout=layout;button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed','false');button.innerHTML=icon;imageControls.appendChild(button);imageLayoutButtons.push(button)});
    const resetImage=document.createElement('button');resetImage.type='button';resetImage.className='richtext-image-reset';resetImage.title='Reset image size';resetImage.setAttribute('aria-label','Reset image size');resetImage.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4h4M19 16v4h-4M6 5a8 8 0 0 1 12 3M18 19a8 8 0 0 1-12-3"/></svg>';
    const deleteImage=document.createElement('button');deleteImage.type='button';deleteImage.className='richtext-image-delete';deleteImage.title='Delete image';deleteImage.setAttribute('aria-label','Delete image');deleteImage.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>';
    imageControls.append(resetImage,deleteImage);imageOverlay.appendChild(imageControls);
    ['tl','tr','bl','br'].forEach(corner=>{const handle=document.createElement('button');handle.type='button';handle.className=`richtext-image-resize richtext-image-resize--${corner}`;handle.dataset.imageResize=corner;handle.setAttribute('aria-label',`Resize image from ${corner}`);imageOverlay.appendChild(handle)});m.appendChild(imageOverlay);
    imageOverlay.addEventListener('pointerdown',event=>{rememberSelection();event.preventDefault();event.stopPropagation()});

    const moduleScale=()=>{const rect=m.getBoundingClientRect();return{x:rect.width/Math.max(1,m.offsetWidth),y:rect.height/Math.max(1,m.offsetHeight)}};
    const clearImageSelection=()=>{selectedImage=null;imageOverlay.hidden=true;imageOverlay.setAttribute('aria-hidden','true');cancelAnimationFrame(imageOverlayFrame);imageOverlayFrame=0;m.classList.remove('has-richtext-image-selected')};
    const updateImageOverlay=()=>{
      imageOverlayFrame=0;
      if(!selectedImage?.isConnected||!editor.classList.contains('module-text-edit-active')){imageOverlay.hidden=true;return}
      const moduleRect=m.getBoundingClientRect(),imageRect=selectedImage.getBoundingClientRect(),scale=moduleScale();
      imageOverlay.style.left=`${(imageRect.left-moduleRect.left)/scale.x}px`;imageOverlay.style.top=`${(imageRect.top-moduleRect.top)/scale.y}px`;imageOverlay.style.width=`${imageRect.width/scale.x}px`;imageOverlay.style.height=`${imageRect.height/scale.y}px`;
      imageOverlay.hidden=false;imageOverlay.setAttribute('aria-hidden','false');
      imageLayoutButtons.forEach(button=>{const active=button.dataset.imageLayout===selectedImage.dataset.richLayout;button.setAttribute('aria-pressed',String(active));button.classList.toggle('is-active',active)});
      imageOverlayFrame=requestAnimationFrame(updateImageOverlay);
    };
    const selectImage=img=>{
      if(!(img instanceof HTMLImageElement)||!editor.contains(img))return;
      applyImagePresentation(img);selectedImage=img;m.classList.add('has-richtext-image-selected');cancelAnimationFrame(imageOverlayFrame);updateImageOverlay();
    };
    const setSelectedImageLayout=layout=>{
      if(!selectedImage||!IMAGE_LAYOUTS.has(layout))return;
      if(layout==='free'&&selectedImage.dataset.richLayout!=='free'){
        const scale=moduleScale(),imageRect=selectedImage.getBoundingClientRect(),editorRect=editor.getBoundingClientRect();
        selectedImage.dataset.richLeft=String(Math.round((imageRect.left-editorRect.left)/scale.x+editor.scrollLeft));selectedImage.dataset.richTop=String(Math.round((imageRect.top-editorRect.top)/scale.y+editor.scrollTop));
      }
      selectedImage.dataset.richLayout=layout;applyImagePresentation(selectedImage);selectImage(selectedImage);markChanged();
    };
    imageLayoutButtons.forEach(button=>button.addEventListener('click',()=>setSelectedImageLayout(button.dataset.imageLayout)));
    resetImage.addEventListener('click',()=>{if(!selectedImage)return;const natural=Math.max(120,Math.min(selectedImage.naturalWidth||320,Math.max(160,editor.clientWidth*.56),420));selectedImage.dataset.richWidth=String(Math.round(natural));applyImagePresentation(selectedImage);markChanged()});
    deleteImage.addEventListener('click',()=>{if(!selectedImage)return;const image=selectedImage;clearImageSelection();image.remove();markChanged();showToast('Image removed')});

    const beginImageResize=(event,corner)=>{
      if(!selectedImage||event.button!==0)return;event.preventDefault();event.stopPropagation();focusEditor();
      const image=selectedImage,scale=moduleScale(),rect=image.getBoundingClientRect(),startWidth=rect.width/scale.x,startHeight=rect.height/scale.y,ratio=startWidth/Math.max(1,startHeight),startX=event.clientX,startY=event.clientY,startLeft=imageNumeric(image.dataset.richLeft,0),startTop=imageNumeric(image.dataset.richTop,0),free=image.dataset.richLayout==='free';
      const xSign=corner.includes('l')?-1:1,ySign=corner.includes('t')?-1:1;
      const move=moveEvent=>{
        const sx=moduleScale(),dx=(moveEvent.clientX-startX)/sx.x*xSign,dy=(moveEvent.clientY-startY)/sx.y*ySign*ratio,delta=(dx+dy)/2,maxWidth=free?1600:Math.max(96,editor.clientWidth-18),width=limit(startWidth+delta,64,maxWidth),height=width/ratio;
        image.dataset.richWidth=String(Math.round(width));
        if(free){if(xSign<0)image.dataset.richLeft=String(Math.round(startLeft+(startWidth-width)));if(ySign<0)image.dataset.richTop=String(Math.round(startTop+(startHeight-height)))}
        applyImagePresentation(image);
      };
      const up=()=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);markChanged()};
      document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true);
    };
    imageOverlay.querySelectorAll('[data-image-resize]').forEach(handle=>handle.addEventListener('pointerdown',event=>beginImageResize(event,handle.dataset.imageResize)));

    const beginFreeImageDrag=(event,image)=>{
      if(image.dataset.richLayout!=='free'||event.button!==0)return;event.preventDefault();event.stopPropagation();
      const startX=event.clientX,startY=event.clientY,startLeft=imageNumeric(image.dataset.richLeft,0),startTop=imageNumeric(image.dataset.richTop,0);
      const move=moveEvent=>{const scale=moduleScale();image.dataset.richLeft=String(Math.round(startLeft+(moveEvent.clientX-startX)/scale.x));image.dataset.richTop=String(Math.round(startTop+(moveEvent.clientY-startY)/scale.y));applyImagePresentation(image)};
      const up=()=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);markChanged()};
      document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true);
    };

    const insertPreparedImage=image=>{
      restoreSelection();
      const selection=getSelection();
      if(!selection?.rangeCount)return;
      const range=selection.getRangeAt(0);
      const img=document.createElement('img');img.src=image.src;img.alt=image.alt;img.draggable=false;img.dataset.richImage='true';img.dataset.richLayout='block';img.dataset.richWidth=String(Math.round(Math.min(image.width||320,Math.max(180,editor.clientWidth*.56),420)));applyImagePresentation(img);
      range.deleteContents();range.insertNode(img);
      range.setStartAfter(img);range.collapse(true);
      selection.removeAllRanges();selection.addRange(range);
      savedRange=range.cloneRange();selectImage(img);
      markChanged();showToast('Image added');
    };
    const addImageFile=async file=>{
      const selectionBefore=savedRange?.cloneRange?.()||null;
      try{
        showToast('Preparing image…');
        const image=await prepareImageFile(file);
        if(selectionBefore&&editor.contains(selectionBefore.commonAncestorContainer))savedRange=selectionBefore;
        insertPreparedImage(image);
      }catch(error){showToast(error?.message||'Could not add that image.',{error:true})}
    };

    const exportBackground=()=>{
      const value=getComputedStyle(m).backgroundColor;
      return isTransparent(value)?'transparent':value;
    };
    const exportBaseCSS=({background='transparent',print=false}={})=>`
      *{box-sizing:border-box}html,body{margin:0;padding:0}body{background:${background==='transparent'?(print?'#fff':'transparent'):background};color:#17191d;font-family:Inter,Arial,sans-serif}
      .richtext-export-document{position:relative;width:100%;padding:${print?'0':'22px'};font:400 16px/1.55 Inter,Arial,sans-serif;overflow-wrap:anywhere;background:${background}}
      .richtext-export-document p,.richtext-export-document div{margin:.35em 0}.richtext-export-document p:first-child,.richtext-export-document div:first-child{margin-top:0}
      .richtext-export-document h1{font-size:2em;line-height:1.12;margin:.25em 0 .45em;font-weight:800}.richtext-export-document h2{font-size:1.55em;line-height:1.2;margin:.35em 0 .45em;font-weight:750}.richtext-export-document h3{font-size:1.25em;line-height:1.3;margin:.45em 0 .4em;font-weight:700}
      .richtext-export-document blockquote{margin:.65em 0;padding:.1em 0 .1em 14px;border-left:3px solid #64748b66}.richtext-export-document ul,.richtext-export-document ol{margin:.45em 0;padding-left:1.7em}.richtext-export-document li{margin:.2em 0}
      .richtext-export-document img{box-sizing:border-box;height:auto;border-radius:10px}
      ${print?'@page{margin:.65in}body{padding:0}.richtext-export-document{background:#fff!important}':''}`;
    const documentName=()=>{
      const first=(editor.innerText||'').split(/\n+/).map(line=>line.trim()).find(Boolean)||'Rich Text';
      const slug=first.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42)||'rich-text';
      return slug;
    };
    const exportHTMLDocument=({print=false}={})=>{
      const title=(editor.innerText||'Rich Text').split(/\n+/).map(line=>line.trim()).find(Boolean)||'Rich Text';
      const background=exportBackground();
      return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHTML(title)}</title><link href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700&family=Pacifico&family=Caveat:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Lora:wght@400;500;600;700&family=Merriweather:wght@400;700&family=Nunito:wght@400;500;600;700;800&family=Oswald:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&family=Roboto+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${exportBaseCSS({background,print})}</style></head><body><article class="richtext-export-document">${sanitizeHTML(editor.innerHTML)}</article></body></html>`;
    };
    const exportPDF=()=>{
      const popup=window.open('','_blank','width=900,height=760');
      if(!popup){showToast('Allow pop-ups to export PDF.',{error:true});return}
      popup.opener=null;
      popup.document.open();popup.document.write(exportHTMLDocument({print:true}));popup.document.close();
      popup.addEventListener('afterprint',()=>popup.close(),{once:true});
      setTimeout(async()=>{
        try{await popup.document.fonts?.ready}catch{}
        popup.focus();popup.print();
      },300);
      showToast('PDF print dialog opened');
    };
    const exportHTML=()=>{
      downloadBlob(new Blob([exportHTMLDocument()],{type:'text/html;charset=utf-8'}),`${documentName()}.html`);
      showToast('HTML exported');
    };
    const exportWord=()=>{
      downloadBlob(new Blob(['\ufeff',exportHTMLDocument()],{type:'application/msword'}),`${documentName()}.doc`);
      showToast('Word document exported');
    };
    const exportText=()=>{
      downloadBlob(new Blob([editor.innerText||''],{type:'text/plain;charset=utf-8'}),`${documentName()}.txt`);
      showToast('Text exported');
    };
    const exportMenu=document.createElement('div');exportMenu.className='richtext-export-menu';exportMenu.hidden=true;exportMenu.setAttribute('role','menu');exportMenu.setAttribute('aria-label','Export Rich Text');
    const exportOptions=[
      ['pdf','PDF','Print or save as PDF',exportPDF],
      ['doc','Word','Editable .doc file',exportWord],
      ['html','HTML','Formatted web document',exportHTML],
      ['txt','Text','Plain .txt file',exportText]
    ];
    exportOptions.forEach(([key,label,detail,action])=>{
      const button=document.createElement('button');button.type='button';button.dataset.exportFormat=key;button.setAttribute('role','menuitem');
      const strong=document.createElement('strong');strong.textContent=label;
      const small=document.createElement('small');small.textContent=detail;
      button.append(strong,small);button.addEventListener('click',async()=>{closeExportMenu();await action()});exportMenu.appendChild(button);
    });
    exportMenu.dataset.preserveTextEdit='true';document.body.appendChild(exportMenu);
    const positionExportMenu=()=>{
      if(exportMenu.hidden||!m.isConnected){cancelAnimationFrame(exportFrame);exportFrame=0;return}
      const anchor=exportButton.getBoundingClientRect(),width=exportMenu.offsetWidth,height=exportMenu.offsetHeight;
      const left=Math.max(8,Math.min(anchor.right-width,innerWidth-width-8));
      const below=anchor.bottom+7;
      const top=below+height<=innerHeight-8?below:Math.max(8,anchor.top-height-7);
      exportMenu.style.left=`${left}px`;exportMenu.style.top=`${top}px`;
      exportFrame=requestAnimationFrame(positionExportMenu);
    };
    const closeExportMenu=()=>{
      exportMenu.hidden=true;exportButton.setAttribute('aria-expanded','false');m.classList.remove('is-richtext-export-open');if(!activeRichSelect&&!m.classList.contains('is-richtext-color-open'))m.classList.remove('is-richtext-popover-open');cancelAnimationFrame(exportFrame);exportFrame=0;
    };
    const openExportMenu=()=>{
      closeRichSelect();exportMenu.hidden=false;exportButton.setAttribute('aria-expanded','true');m.classList.add('is-richtext-popover-open','is-richtext-export-open');positionExportMenu();
    };
    const outsideExport=event=>{if(!exportMenu.hidden&&!exportMenu.contains(event.target)&&!exportButton.contains(event.target))closeExportMenu()};
    document.addEventListener('pointerdown',outsideExport,true);
    exportMenu.addEventListener('pointerdown',event=>{rememberSelection();event.preventDefault();event.stopPropagation()});
    exportMenu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeExportMenu();exportButton.focus({preventScroll:true})}});

    const richTextHistoryHotkey=event=>{
      if(!editor.classList.contains('module-text-edit-active'))return;
      if(!(event.ctrlKey||event.metaKey)||event.altKey)return;
      const key=String(event.key||'').toLowerCase();
      const redo=key==='y'||(key==='z'&&event.shiftKey);
      if(key!=='z'&&key!=='y')return;
      event.preventDefault();
      event.stopImmediatePropagation();
      runEditorHistory(redo?'redo':'undo');
    };
    document.addEventListener('keydown',richTextHistoryHotkey,true);

    toolbar.addEventListener('pointerdown',event=>{
      rememberSelection();
      event.stopPropagation();
      const field=event.target.closest('input,textarea');
      if(!field)event.preventDefault();
    });
    toolbar.addEventListener('click',event=>{
      const button=event.target.closest('[data-rich-command]');if(!button)return;
      const command=button.dataset.richCommand;
      if(command==='clearHighlight'){runHighlight('transparent');return}
      if(command==='removeFormat'){runCommand('removeFormat');return}
      if(command==='undo'||command==='redo'){runCommand(command);return}
      runCommand(command);
    });
    blockSelect.addEventListener('change',()=>runCommand('formatBlock',blockSelect.value));
    fontSelect.addEventListener('change',()=>runCommand('fontName',fontSelect.value));
    sizeSelect.addEventListener('change',()=>runCommand('fontSizePx',sizeSelect.value));
    colorButton.addEventListener('click',()=>openColorPicker('text',colorButton));
    highlightButton.addEventListener('click',()=>openColorPicker('highlight',highlightButton));
    imageButton.addEventListener('click',()=>{rememberSelection();imageInput.click()});
    imageInput.addEventListener('change',async()=>{const file=imageInput.files?.[0];imageInput.value='';if(file)await addImageFile(file)});
    exportButton.addEventListener('click',()=>{if(exportMenu.hidden)openExportMenu();else closeExportMenu()});
    spellcheckButton?.addEventListener('click',()=>{spellcheckEnabled=!spellcheckEnabled;syncSpellcheck();markChanged()});

    editor.addEventListener('input',()=>{rememberSelection();editor.querySelectorAll('img').forEach(applyImagePresentation);markChanged()});
    editor.addEventListener('keyup',queueSync);
    editor.addEventListener('pointerdown',event=>{
      if(!editor.classList.contains('module-text-edit-active'))return;
      const image=event.target instanceof Element?event.target.closest('img[data-rich-image],img'):null;
      if(image&&editor.contains(image)){
        event.preventDefault();selectImage(image);if(image.dataset.richLayout==='free')beginFreeImageDrag(event,image);return;
      }
      clearImageSelection();
    },true);
    editor.addEventListener('pointerup',queueSync);
    editor.addEventListener('focus',queueSync);
    editor.addEventListener('dragstart',event=>{if(event.target instanceof HTMLImageElement)event.preventDefault()});
    editor.addEventListener('paste',event=>{
      const data=event.clipboardData||window.clipboardData;
      const imageFile=[...(data?.files||[])].find(file=>IMAGE_TYPES.has(file.type));
      if(imageFile){
        event.preventDefault();rememberSelection();addImageFile(imageFile);return;
      }
      event.preventDefault();
      const html=data?.getData('text/html')||'';
      const text=data?.getData('text/plain')||'';
      if(html)document.execCommand('insertHTML',false,sanitizeHTML(html));
      else document.execCommand('insertText',false,text);
      requestAnimationFrame(()=>{rememberSelection();syncToolbar();markChanged()});
    });
    document.addEventListener('selectionchange',queueSync);

    const priorCleanup=m._cleanup;
    m._cleanup=()=>{
      cancelAnimationFrame(selectionFrame);cancelAnimationFrame(changeFrame);cancelAnimationFrame(exportFrame);cancelAnimationFrame(colorPickerFrame);cancelAnimationFrame(imageOverlayFrame);clearTimeout(toastTimer);
      document.removeEventListener('selectionchange',queueSync);document.removeEventListener('pointerdown',outsideExport,true);document.removeEventListener('pointerdown',outsideColorPicker,true);document.removeEventListener('pointerdown',outsideRichSelect,true);document.removeEventListener('keydown',richTextHistoryHotkey,true);document.removeEventListener('fullscreenchange',syncColorPickerHost);window.removeEventListener('resize',closeRichSelect);
      m.removeEventListener('pointermove',activateRichTextHover);m.removeEventListener('pointerdown',revealRichTextToolbarFromPointer,true);m.removeEventListener('pointerleave',clearRichTextHover);m.classList.remove('is-richtext-hovered');
      richSelectControls.forEach(control=>control.menu.remove());exportMenu.remove();colorPicker.remove();imageOverlay.remove();priorCleanup?.();
    };

    editor.querySelectorAll('img').forEach(applyImagePresentation);
    syncSpellcheck();
    colorSwatch.style.background=textColor;colorSwatch.classList.remove('is-clear');
    highlightSwatch.style.background='transparent';highlightSwatch.classList.add('is-clear');
  }

  window.TeacherTilesRichText={setup};
})();

;
(() => {
  'use strict';

  const MODES = Object.freeze({
    upper: 'Uppercase Letters',
    lower: 'Lowercase Letters',
    mixed: 'Mixed Uppercase + Lowercase',
    numbers: 'Numbers 1–25'
  });
  const COUNTS = new Set([10, 20, 30]);
  const TEAM_LABEL = Object.freeze({blue: 'Blue', red: 'Red'});

  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const shuffle = values => {
    const items = [...values];
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };

  function labelPool(mode) {
    if (mode === 'numbers') return Array.from({length: 25}, (_, i) => String(i + 1));
    const upper = Array.from({length: 26}, (_, i) => String.fromCharCode(65 + i));
    if (mode === 'lower') return upper.map(letter => letter.toLowerCase());
    if (mode === 'mixed') return [...upper, ...upper.map(letter => letter.toLowerCase())];
    return upper;
  }

  function labelsForRound(mode, count) {
    const base = labelPool(mode);
    const result = [];
    while (result.length < count) result.push(...shuffle(base));
    return result.slice(0, count);
  }

  function layoutForCount(count) {
    if (count <= 10) return {cols: 5, rows: 2, xMin: 10, xMax: 90, yMin: 18, yMax: 82};
    if (count <= 20) return {cols: 5, rows: 4, xMin: 10, xMax: 90, yMin: 12, yMax: 88};
    return {cols: 6, rows: 5, xMin: 8, xMax: 92, yMin: 10, yMax: 90};
  }

  function cellsForCount(count) {
    const layout = layoutForCount(count);
    const cells = [];
    for (let row = 0; row < layout.rows; row += 1) {
      for (let col = 0; col < layout.cols; col += 1) {
        const xBase = layout.cols === 1 ? 50 : layout.xMin + ((layout.xMax - layout.xMin) * col) / (layout.cols - 1);
        const yBase = layout.rows === 1 ? 50 : layout.yMin + ((layout.yMax - layout.yMin) * row) / (layout.rows - 1);
        cells.push({x: xBase + random(-.2, .2), y: yBase + random(-.2, .2)});
      }
    }
    return shuffle(cells).slice(0, count);
  }

  function crawlPath() {
    const points = [];
    let x = 0;
    let y = 0;
    let heading = random(-7, 7);
    const radius = random(1.35, 1.8);

    for (let i = 0; i < 4; i += 1) {
      heading = clamp(heading + random(-4.5, 4.5), -16, 16);

      let distance = random(.42, .82);
      let radians = heading * Math.PI / 180;
      let nextX = x + Math.sin(radians) * distance + random(-.08, .08);
      let nextY = y - Math.cos(radians) * distance + random(-.08, .08);

      if (Math.hypot(nextX, nextY) > radius) {
        const inwardHeading = Math.atan2(-x, y) * 180 / Math.PI;
        heading = clamp(inwardHeading * .45 + heading * .55 + random(-3, 3), -16, 16);
        distance = random(.32, .66);
        radians = heading * Math.PI / 180;
        nextX = x + Math.sin(radians) * distance + random(-.05, .05);
        nextY = y - Math.cos(radians) * distance + random(-.05, .05);
      }

      x = clamp(nextX, -1.8, 1.8);
      y = clamp(nextY, -1.8, 1.8);
      points.push({x, y, r: heading});
    }

    const settleHeading = clamp((Math.atan2(-x, y) * 180 / Math.PI) * .35 + heading * .65 + random(-2.5, 2.5), -14, 14);
    points.push({
      x: clamp(x * random(.25, .48), -.9, .9),
      y: clamp(y * random(.25, .48), -.9, .9),
      r: settleHeading
    });

    return {
      mx1: points[0].x, my1: points[0].y, mr1: points[0].r,
      mx2: points[1].x, my2: points[1].y, mr2: points[1].r,
      mx3: points[2].x, my3: points[2].y, mr3: points[2].r,
      mx4: points[3].x, my4: points[3].y, mr4: points[3].r,
      mx5: points[4].x, my5: points[4].y, mr5: points[4].r,
      mr6: points[4].r,
      duration: random(26, 36),
      delay: random(-32, 0)
    };
  }

  function normalizeCrawl(fly = {}) {
    const fallback = crawlPath();
    const num = (key, fallbackValue) => Number.isFinite(Number(fly[key])) ? Number(fly[key]) : fallbackValue;
    const move = key => clamp(num(key, fallback[key]), -1.8, 1.8);
    const turn = key => clamp(num(key, fallback[key]), -16, 16);
    return {
      mx1: move('mx1'), my1: move('my1'), mr1: turn('mr1'),
      mx2: move('mx2'), my2: move('my2'), mr2: turn('mr2'),
      mx3: move('mx3'), my3: move('my3'), mr3: turn('mr3'),
      mx4: move('mx4'), my4: move('my4'), mr4: turn('mr4'),
      mx5: move('mx5'), my5: move('my5'), mr5: turn('mr5'),
      mr6: turn('mr6'),
      duration: Math.max(24, num('duration', fallback.duration)),
      delay: num('delay', fallback.delay)
    };
  }

  function makeFlies(mode, count) {
    const labels = labelsForRound(mode, count);
    const cells = cellsForCount(count);
    return cells.map((cell, index) => ({
      id: `${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      label: labels[index],
      x: cell.x,
      y: cell.y,
      hue: Math.round(random(0, 360)),
      ...crawlPath(),
      swatted: false
    }));
  }

  function setup(moduleElement) {
    const board = moduleElement.querySelector('.flyswat-board');
    const stage = moduleElement.querySelector('.flyswat-stage');
    const status = moduleElement.querySelector('.flyswat-status');
    const blueButton = moduleElement.querySelector('[data-flyswat-team="blue"]');
    const redButton = moduleElement.querySelector('[data-flyswat-team="red"]');
    const blueScore = moduleElement.querySelector('.flyswat-blue-score');
    const redScore = moduleElement.querySelector('.flyswat-red-score');
    const teamsToggle = moduleElement.querySelector('.flyswat-teams-toggle');
    const gameOver = moduleElement.querySelector('.flyswat-gameover');
    const gameOverResult = moduleElement.querySelector('.flyswat-gameover-result');
    const resetButtons = moduleElement.querySelectorAll('.flyswat-reset');
    const modeButtons = [...moduleElement.querySelectorAll('[data-flyswat-mode]')];
    const countButtons = [...moduleElement.querySelectorAll('[data-flyswat-count]')];
    const abortController = new AbortController();
    const {signal} = abortController;
    const timers = new Set();
    const squishPrototype = new Audio('tiles/fly-swat/assets/squish.mp3');
    squishPrototype.preload = 'auto';
    const activeSquishes = new Set();

    let state = {
      mode: 'upper',
      count: 20,
      teamsEnabled: true,
      activeTeam: 'blue',
      blueScore: 0,
      redScore: 0,
      ended: false,
      flies: makeFlies('upper', 20)
    };

    function markChanged(reason) {
      if (typeof notifyBoardChanged === 'function') notifyBoardChanged(reason);
    }

    function uiSoundLevel() {
      const shared = window.TeacherTilesTileAudio?.level?.(moduleElement);
      if (Number.isFinite(Number(shared))) return clamp(Number(shared),0,1.5);
      try {
        const muted = localStorage.getItem('teachertiles-ui-sfx-muted') === 'true';
        const preferences = JSON.parse(localStorage.getItem('teachertiles-app-preferences-v1') || '{}');
        if (muted || preferences?.uiMuted) return 0;
        const volume = Number(preferences?.uiVolume);
        return clamp(Number.isFinite(volume) ? volume / 100 : 1, 0, 1);
      } catch {
        return 1;
      }
    }

    function playSquish() {
      const level = uiSoundLevel();
      if (level <= 0 || !moduleElement.isConnected) return;
      try {
        const sound = squishPrototype.cloneNode();
        sound.volume = clamp(.56 * level, 0, 1);
        sound.currentTime = 0;
        activeSquishes.add(sound);
        const release = () => activeSquishes.delete(sound);
        sound.addEventListener('ended', release, {once: true});
        sound.addEventListener('error', release, {once: true});
        sound.play().catch(release);
      } catch {}
    }

    function remainingFlies() {
      return state.flies.filter(fly => !fly.swatted).length;
    }

    function setPressed(buttons, attr, value) {
      buttons.forEach(button => {
        const active = button.getAttribute(attr) === String(value);
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    function winnerText() {
      if (state.blueScore === state.redScore) return `Tie game · ${state.blueScore}–${state.redScore}`;
      const team = state.blueScore > state.redScore ? 'Blue' : 'Red';
      return `${team} wins · ${state.blueScore}–${state.redScore}`;
    }

    function updateHud() {
      moduleElement.classList.toggle('flyswat-without-teams', !state.teamsEnabled);
      teamsToggle.setAttribute('aria-checked', String(state.teamsEnabled));
      blueButton.hidden = !state.teamsEnabled;
      redButton.hidden = !state.teamsEnabled;
      gameOverResult.hidden = !state.teamsEnabled;
      blueScore.textContent = String(state.blueScore);
      redScore.textContent = String(state.redScore);
      blueButton.classList.toggle('is-active', state.activeTeam === 'blue');
      redButton.classList.toggle('is-active', state.activeTeam === 'red');
      blueButton.setAttribute('aria-pressed', String(state.activeTeam === 'blue'));
      redButton.setAttribute('aria-pressed', String(state.activeTeam === 'red'));
      setPressed(modeButtons, 'data-flyswat-mode', state.mode);
      setPressed(countButtons, 'data-flyswat-count', state.count);
      const remaining = remainingFlies();
      const remainingText = `${remaining} ${remaining === 1 ? 'fly' : 'flies'} left`;
      status.textContent = state.ended
        ? (state.teamsEnabled ? `Board cleared · ${winnerText()}` : 'Board cleared')
        : (state.teamsEnabled ? `${TEAM_LABEL[state.activeTeam]} team active · ${remainingText}` : remainingText);
      gameOver.hidden = !state.ended;
      gameOverResult.textContent = state.ended && state.teamsEnabled ? winnerText() : '';
    }

    function fitFlies() {
      const rect = board.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const {cols, rows} = layoutForCount(state.count);
      const fullscreenElement = document.fullscreenElement;
      const isFullscreen = Boolean(fullscreenElement && (
        fullscreenElement === moduleElement ||
        fullscreenElement.contains(moduleElement) ||
        moduleElement.contains(fullscreenElement)
      ));
      const layout = layoutForCount(state.count);
      const maxSize = isFullscreen ? 156 : 110;
      const desiredScale = isFullscreen ? .98 : .88;
      const desiredVerticalScale = isFullscreen ? 1 : .94;
      const desired = Math.min(maxSize, rect.width / cols * desiredScale, rect.height / rows * desiredVerticalScale);
      const xStep = cols > 1 ? rect.width * ((layout.xMax - layout.xMin) / 100) / (cols - 1) : rect.width;
      const yStep = rows > 1 ? rect.height * ((layout.yMax - layout.yMin) / 100) / (rows - 1) : rect.height;
      const movementRoom = 4.5;
      const visualScale = 1.12;
      const neighborGap = isFullscreen ? 8 : 6;
      const spacingLimit = (Math.min(xStep, yStep) - neighborGap - movementRoom) / visualScale;
      const edgeX = rect.width * (Math.min(layout.xMin, 100 - layout.xMax) / 100);
      const edgeY = rect.height * (Math.min(layout.yMin, 100 - layout.yMax) / 100);
      const edgeLimit = Math.min((edgeX * 2 - movementRoom) / visualScale, (edgeY * 2 - movementRoom) / visualScale);
      const size = Math.max(32, Math.min(desired, spacingLimit, edgeLimit));
      moduleElement.style.setProperty('--flyswat-fly-size', `${size}px`);
    }

    function applyCrawlVars(button, fly) {
      ['1','2','3','4','5'].forEach(index => {
        const rotation = fly[`mr${index}`];
        button.style.setProperty(`--fly-mx${index}`, `${fly[`mx${index}`]}px`);
        button.style.setProperty(`--fly-my${index}`, `${fly[`my${index}`]}px`);
        button.style.setProperty(`--fly-mr${index}`, `${rotation}deg`);
        button.style.setProperty(`--fly-lr${index}`, `${-rotation}deg`);
      });
      button.style.setProperty('--fly-mr6', `${fly.mr6}deg`);
      button.style.setProperty('--fly-lr6', `${-fly.mr6}deg`);
      button.style.setProperty('--fly-duration', `${fly.duration}s`);
      button.style.setProperty('--fly-delay', `${fly.delay}s`);
    }

    function createFlyElement(fly) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'flyswat-fly';
      button.dataset.flyId = fly.id;
      button.setAttribute('aria-label', `Swat ${fly.label}`);
      button.style.left = `${fly.x}%`;
      button.style.top = `${fly.y}%`;
      button.style.setProperty('--fly-hue', `${fly.hue}deg`);
      applyCrawlVars(button, fly);
      button.innerHTML = `
        <span class="flyswat-fly-inner">
          <img src="tiles/fly-swat/assets/fly.png" alt="" draggable="false">
          <strong class="flyswat-fly-label">${fly.label}</strong>
        </span>`;
      button.addEventListener('click', () => swatFly(fly.id, button), {signal});
      return button;
    }

    function renderBoard() {
      board.replaceChildren();
      state.flies.filter(fly => !fly.swatted).forEach(fly => board.append(createFlyElement(fly)));
      updateHud();
      requestAnimationFrame(fitFlies);
    }

    function makeSplat(button, fly) {
      const stageRect = stage.getBoundingClientRect();
      const flyVisual = button.querySelector('img');
      const flyRect = flyVisual?.getBoundingClientRect() || button.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;
      const x = flyRect.left + flyRect.width / 2 - stageRect.left;
      const y = flyRect.top + flyRect.height / 2 - stageRect.top;
      const color = `hsl(${fly.hue} 72% 72%)`;

      const core = document.createElement('span');
      core.className = 'flyswat-splat-core';
      core.style.left = `${x}px`;
      core.style.top = `${y}px`;
      core.style.setProperty('--splat-color', color);
      stage.append(core);

      for (let i = 0; i < 20; i += 1) {
        const angle = random(0, Math.PI * 2);
        const distance = random(30, 78);
        const particle = document.createElement('span');
        particle.className = 'flyswat-splat-particle';
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        particle.style.setProperty('--splat-color', i % 5 === 0 ? 'rgba(36,36,42,.68)' : color);
        particle.style.setProperty('--splat-x', `${Math.cos(angle) * distance}px`);
        particle.style.setProperty('--splat-y', `${Math.sin(angle) * distance}px`);
        particle.style.setProperty('--splat-rot', `${random(-240, 240)}deg`);
        particle.style.setProperty('--splat-w', `${random(9, 20)}px`);
        particle.style.setProperty('--splat-h', `${random(7, 17)}px`);
        stage.append(particle);
      }

      const timeout = window.setTimeout(() => {
        timers.delete(timeout);
        core.remove();
        stage.querySelectorAll('.flyswat-splat-particle').forEach(particle => {
          if (particle.style.left === `${x}px` && particle.style.top === `${y}px`) particle.remove();
        });
      }, 920);
      timers.add(timeout);
    }

    function finishIfCleared() {
      if (state.ended || remainingFlies() !== 0) return;
      state.ended = true;
      updateHud();
      celebrateGameWin(moduleElement);
      markChanged('flyswat-complete');
    }

    function swatFly(id, button) {
      if (state.ended) return;
      const fly = state.flies.find(item => item.id === id);
      if (!fly || fly.swatted) return;
      fly.swatted = true;
      if (state.teamsEnabled) state[`${state.activeTeam}Score`] += 1;
      makeSplat(button, fly);
      playSquish();
      button.disabled = true;
      button.classList.add('is-swatted');
      updateHud();
      markChanged('flyswat-swat');
      const timeout = window.setTimeout(() => {
        timers.delete(timeout);
        button.remove();
        finishIfCleared();
      }, 230);
      timers.add(timeout);
    }

    function resetRound({notify = true} = {}) {
      timers.forEach(clearTimeout);
      timers.clear();
      state.blueScore = 0;
      state.redScore = 0;
      state.ended = false;
      state.flies = makeFlies(state.mode, state.count);
      renderBoard();
      if (notify) markChanged('flyswat-reset');
    }

    function setTeam(team) {
      if (!state.teamsEnabled || !TEAM_LABEL[team] || state.activeTeam === team) return;
      state.activeTeam = team;
      updateHud();
      markChanged('flyswat-team');
    }

    teamsToggle.addEventListener('click', () => {
      state.teamsEnabled = !state.teamsEnabled;
      updateHud();
      requestAnimationFrame(fitFlies);
      markChanged('flyswat-teams-enabled');
    }, {signal});

    blueButton.addEventListener('click', () => setTeam('blue'), {signal});
    redButton.addEventListener('click', () => setTeam('red'), {signal});
    resetButtons.forEach(button => button.addEventListener('click', () => resetRound(), {signal}));

    modeButtons.forEach(button => button.addEventListener('click', () => {
      const next = button.dataset.flyswatMode;
      if (!MODES[next] || next === state.mode) return;
      state.mode = next;
      resetRound();
    }, {signal}));

    countButtons.forEach(button => button.addEventListener('click', () => {
      const next = Number(button.dataset.flyswatCount);
      if (!COUNTS.has(next) || next === state.count) return;
      state.count = next;
      resetRound();
    }, {signal}));

    const resizeObserver = new ResizeObserver(fitFlies);
    resizeObserver.observe(stage);
    document.addEventListener('fullscreenchange', () => requestAnimationFrame(fitFlies), {signal});

    moduleElement._boardGetState = () => ({
      mode: state.mode,
      count: state.count,
      teamsEnabled: state.teamsEnabled,
      activeTeam: state.activeTeam,
      blueScore: state.blueScore,
      redScore: state.redScore,
      ended: state.ended,
      flies: state.flies.map(fly => ({...fly}))
    });

    moduleElement._boardSetState = saved => {
      const mode = MODES[saved?.mode] ? saved.mode : 'upper';
      const count = COUNTS.has(Number(saved?.count)) ? Number(saved.count) : 20;
      const savedFlies = Array.isArray(saved?.flies) ? saved.flies : null;
      const restoredCells = savedFlies?.length ? cellsForCount(count) : null;
      state = {
        mode,
        count,
        teamsEnabled: saved?.teamsEnabled !== false,
        activeTeam: saved?.activeTeam === 'red' ? 'red' : 'blue',
        blueScore: Math.max(0, Number(saved?.blueScore) || 0),
        redScore: Math.max(0, Number(saved?.redScore) || 0),
        ended: Boolean(saved?.ended),
        flies: savedFlies?.length
          ? savedFlies.map((fly, index) => ({
              id: String(fly.id || `restored-${index}`),
              label: String(fly.label ?? '?'),
              x: restoredCells?.[index]?.x ?? 50,
              y: restoredCells?.[index]?.y ?? 50,
              hue: Number.isFinite(Number(fly.hue)) ? Number(fly.hue) : Math.round(random(0, 360)),
              ...normalizeCrawl(fly),
              swatted: Boolean(fly.swatted)
            }))
          : makeFlies(mode, count)
      };
      if (!state.flies.some(fly => !fly.swatted)) state.ended = true;
      renderBoard();
    };

    const priorCleanup = moduleElement._cleanup;
    moduleElement._cleanup = () => {
      abortController.abort();
      resizeObserver.disconnect();
      timers.forEach(clearTimeout);
      timers.clear();
      activeSquishes.forEach(sound => {
        sound.pause();
        try { sound.currentTime = 0; } catch {}
      });
      activeSquishes.clear();
      priorCleanup?.();
    };

    renderBoard();
  }

  window.TeacherTilesFlySwat = Object.freeze({setup});
})();

;
/* Generated by scripts/generate-sticker-thumbnails.cjs. Full-size placement sources are unchanged. */
window.prepareShopPreviewImage=image=>{
 const previews={
  "assets/stickers/default/apple.png": "assets/stickers/thumbnails/default/apple.webp",
  "assets/stickers/default/thumbs-down.png": "assets/stickers/thumbnails/default/thumbs-down.webp",
  "assets/stickers/default/thumbs-up.png": "assets/stickers/thumbnails/default/thumbs-up.webp",
  "assets/stickers/default/tiles.png": "assets/stickers/thumbnails/default/tiles.webp",
  "assets/stickers/default/welcome.png": "assets/stickers/thumbnails/default/welcome.webp",
  "assets/stickers/quiet-critters/blink-amber.png": "assets/stickers/thumbnails/quiet-critters/blink-amber.webp",
  "assets/stickers/quiet-critters/dance-moss.png": "assets/stickers/thumbnails/quiet-critters/dance-moss.webp",
  "assets/stickers/quiet-critters/dance-sky.png": "assets/stickers/thumbnails/quiet-critters/dance-sky.webp",
  "assets/stickers/quiet-critters/jump-blue.png": "assets/stickers/thumbnails/quiet-critters/jump-blue.webp",
  "assets/stickers/quiet-critters/jump-lavender.png": "assets/stickers/thumbnails/quiet-critters/jump-lavender.webp",
  "assets/stickers/quiet-critters/sleep-mint.png": "assets/stickers/thumbnails/quiet-critters/sleep-mint.webp",
  "assets/stickers/quiet-critters/sway-lavender.png": "assets/stickers/thumbnails/quiet-critters/sway-lavender.webp",
  "assets/stickers/quiet-critters/sway-rose.png": "assets/stickers/thumbnails/quiet-critters/sway-rose.webp"
};
 const source=image.getAttribute('src')||'',thumb=previews[source.split('?')[0]];
 image.loading='lazy';image.decoding='async';
 if(thumb){image.addEventListener('error',()=>{image.src=source},{once:true});image.src=thumb;}
};

;
/* The shelf catalog owns artwork and purchase rights. Topics are only a browsing layer. */
window.createStickerPicker=function({panel,packs,search,clear,status,shell,bindDrag,owns,require:requestAccess,entitlement,place}){
  const storageKey='teachertiles.sticker-favorites.v1',usageKey='teachertiles.sticker-usage.v1';
  const recentKey=()=> 'teachertiles.sticker-recent.v1.'+(window.TeacherTilesAccount?.state?.userId||'guest');
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  function readList(key){
    const list=read(key,[]);
    return Array.isArray(list)?list.filter(k=>typeof k==='string'):[];
  }
  const readUsage=()=>Object.fromEntries(Object.entries(read(usageKey,{})).filter(([,v])=>Number.isSafeInteger(v)&&v>0));
  const normalize=value=>String(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
  const controls=window.TeacherTilesCollectionControls;
  const catalog=packs.map(button=>{
    const drawer=document.getElementById(button.getAttribute('aria-controls'));
    const pack={id:button.id.replace(/-sticker-pack$/,''),name:button.querySelector('strong')?.textContent||'Stickers',holiday:button.dataset.holiday};
    pack.items=[...drawer.querySelectorAll('.sticker-shelf-item')].map(source=>({
      source,pack,family:source.stickerFamily||source.dataset.stickerSrc||source.dataset.stickerEmoji,
      variants:source.stickerVariants||[{name:source.dataset.stickerName,src:source.dataset.stickerSrc,emoji:source.dataset.stickerEmoji}],key:source.dataset.stickerSrc||source.dataset.stickerEmoji,name:source.dataset.stickerName||'Sticker',
      product:entitlement(source),text:normalize([pack.name,source.dataset.stickerName,source.dataset.stickerTags,source.stickerVariants?.map(v=>v.name).join(' '),pack.holiday].join(' '))
    }));
    return pack;
  });
  const library=catalog.flatMap(p=>p.items);
  const members=new Map(),byKey=new Map(),familyRoots=new Map(),selectedColors=new Map(),visibleVariants=new Map();
  const variantKey=v=>v.src||v.emoji;
  for(const item of library){
    if(!members.has(item.family))members.set(item.family,[]);
    members.get(item.family).push(item);
    if(!familyRoots.has(item.family))familyRoots.set(item.family,item.key);
    for(const v of item.variants)if(!byKey.has(variantKey(v)))byKey.set(variantKey(v),item);
  }
  const rootKey=key=>familyRoots.get(byKey.get(key)?.family)||key;
  for(const key of readList(recentKey())){
    const item=byKey.get(key);
    if(item&&!selectedColors.has(item.family))selectedColors.set(item.family,key);
  }
  function familyUsage(){
    const counts={};
    for(const [key,n] of Object.entries(readUsage())){
      const root=rootKey(key);
      counts[root]=(counts[root]||0)+n;
    }
    return counts;
  }
  const organizer=window.TeacherTilesShelfCategories;
  const originalText=new Map(library.map(item=>[item,item.text]));
  function getTopics(){
    const defaults=organizer.defaults('sticker',catalog);
    const topics=organizer.rows('sticker',catalog).map(({id,name,packs})=>{
      const {cover,tags}=organizer.artwork('sticker',id);
      const original=defaults.find(row=>row.id===id);
      const unchanged=original&&original.packs.length===packs.length&&packs.every(p=>original.packs.includes(p));
      const art=unchanged?cover:packs.slice(0,3).join(' ');
      const items=library.filter(item=>{
        if(!packs.includes(item.pack.id))return false;
        // Only the built-in topics split the mixed introductory emoji pack.
        if(id==='food'&&item.pack.id==='default')return item.name==='Apple';
        if(item.pack.id==='emoji'&&['faces','symbols','hearts'].includes(id)){
          return (({'❤️':'hearts','👍':'symbols','🎉':'symbols','⭐':'symbols'})[item.key]||'faces')===id;
        }
        return true;
      });
      return {topicId:id,name,items,art,tags};
    });
    for(const item of library)item.text=originalText.get(item);
    const foods=[
      ['Fruit',/apple|strawberry|food-fruit/],['Veggies',/food-vegetables/],
      ['Meals',/pizza|hamburger|fries|food-meals/],['Treats',/doughnut|cookie|cupcake|food-sweet-treats|thanksgiving-pies/]
    ].map(([name,match])=>({name,items:library.filter(i=>match.test(i.pack.id+' '+normalize(i.name)))}));
    const food=topics.find(t=>t.topicId==='food');
    if(food)food.filters=foods;
    const holidays=topics.find(t=>t.topicId==='holidays');
    const holidaySections=new Map();
    for(const item of holidays?.items||[]){
      const key=item.pack.holiday||item.pack.name;
      const name=key.replace(/[-_]/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
      if(!holidaySections.has(key))holidaySections.set(key,{name,items:[]});
      holidaySections.get(key).items.push(item);
    }
    if(holidays)holidays.filters=[...holidaySections.values()];
    const flags=topics.find(t=>t.topicId==='flags');
    if(flags)flags.filters=['A-D','E-H','I-L','M-P','Q-T','U-Z'].map(range=>{
      const initial=new RegExp('^['+range+']','i');
      return {name:range,items:flags.items.filter(item=>initial.test(item.name))};
    });
    for(const topic of topics){
      const sections=topic.filters||catalog;
      const remaining=new Set(topic.items);
      topic.sections=[];
      const addSection=(name,items)=>{
        const section={name,items:new Set(items)};
        topic.sections.push(section);
        for(const item of items)remaining.delete(item);
      };
      for(const section of sections){
        const items=section.items.filter(item=>remaining.has(item));
        if(items.length)addSection(section.name,items);
      }
      if(remaining.size)addSection('Other', [...remaining]);
    }
    for(const t of [...topics,...foods])for(const item of t.items)item.text+=' '+normalize(t.name+' '+(t.tags||''));

    return topics;
  }
  let topics=getTopics();
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  const arrows={next:icon('m9 6 6 6-6 6'),back:icon('M20 12H4m7-7-7 7 7 7')};
  const create=(tag,cls,text)=>{
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  function button(cls,label,click){
    const b=create('button',cls,label);
    b.type='button';b.onclick=click;
    return b;
  }
  panel.querySelector('.asset-shelf__scroll').hidden=true;
  const root=create('div','sticker-picker');
  const results=create('div','sticker-picker-results');
  results.tabIndex=-1;results.setAttribute('aria-label','Stickers');
  const footer=create('footer','');
  const hint='Click or drag a sticker onto your board';
  footer.textContent=hint;
  const views=create('div','sticker-picker-views');
  const tabs=[
    ['browse','Browse','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    ['favorites','Favorites','m12 3 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.34l-5.63 2.96 1.08-6.27L2.9 9.6l6.3-.9Z'],
    ['recent','Recent','M4 10a8.5 8.5 0 1 1 1 7M1 7l3 4 4-3M12 7v5l3 2'],
    ['most','Most Used','M5 20v-7M12 20V4M19 20V9']
  ];
  for(const [id,label,path] of tabs){
    const b=button('','',()=>go(id));b.dataset.view=id;b.innerHTML=icon(path);b.append(label);views.append(b);
  }
  const shop=button('sticker-picker-shop','',()=>window.TeacherTilesShop.openPage('stickers'));
  shop.innerHTML=icon('M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5')+'Sticker Shop';
  const searchBox=search.closest('.sticker-shelf-search');
  searchBox.before(shop);searchBox.after(views);
  const tools=create('div','sticker-picker-tools');
  tools.innerHTML='<label class="sticker-picker-owned"><span>Owned Only</span><input type="checkbox" role="switch" aria-label="Owned Only"><i aria-hidden="true"></i></label><select aria-label="Sort stickers"><option value="">Default</option><option value="name">A–Z</option><option value="most">Most Used</option><option value="recent">Recent</option></select>';
  const owned=tools.querySelector('input'),sort=tools.querySelector('select');
  tools.prepend(status);
  const filters=create('div','sticker-picker-chips');
  root.append(tools,filters,results,footer);panel.append(root);
  let favorites=new Set(readList(storageKey).map(rootKey)),usage=familyUsage(),view='browse',group=null,sub=null,lastQuery='',frame=0;
  const access=new Map();
  function available(item){
    if(!access.has(item.product))access.set(item.product,owns(item.product));
    return access.get(item.product);
  }
  const known=keys=>{const seen=new Set();return keys.map(k=>byKey.get(k)).filter(item=>item&&!seen.has(item.family)&&seen.add(item.family))};
  const cachedCells=new Map();
  function go(next,choice=null){
    view=next;group=choice;sub=null;sort.value='';search.value='';
    render();results.scrollTop=0;results.focus({preventScroll:true});
  }
  function cell(item){
    const cached=cachedCells.get(item);
    const choices=visibleVariants.get(item)||item.variants.map(v=>({...v,key:variantKey(v),owner:item}));
    let index=choices.findIndex(v=>v.key===selectedColors.get(item.family));
    if(index<0)index=Math.max(0,choices.findIndex(v=>available(v.owner)));
    const color=choices[index],owner=color.owner;
    const allowed=available(owner);
    const favoriteKey=familyRoots.get(item.family);
    if(cached&&cached.allowed===allowed){
      controls.updateFavorite(cached.star,item.name,favorites.has(favoriteKey));
      return cached.el;
    }
    const el=create('div','sticker-picker-cell');
    const b=owner.source.cloneNode(true);
    b.dataset.stickerName=color.name;
    if(color.emoji){b.dataset.stickerEmoji=color.emoji;b.querySelector('.sticker-shelf-emoji').textContent=color.emoji}
    if(color.src){b.dataset.stickerSrc=color.src;b.querySelector('img').src=color.src}
    delete b.dataset.stickerDragReady;
    b.removeAttribute('id');b.classList.remove('is-search-hidden','is-dragging','is-cosmetic-locked');
    b.dataset.entitlement=owner.product;
    b.querySelectorAll('img').forEach(window.prepareShopPreviewImage);
    b.querySelectorAll('.subscription-crown,.subscription-access-crown').forEach(n=>n.remove());
    b.title=color.name+' · '+owner.pack.name;
    b.setAttribute('aria-label',allowed?'Add '+color.name:'Unlock '+owner.pack.name+' pack for '+color.name);
    b.tabIndex=0;
    if(!allowed){
      const lock=create('span','sticker-picker-pack-lock');
      lock.innerHTML=icon('M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3');el.append(lock);
    }
    bindDrag(b,shell);
    b.onclick=e=>{
      if(performance.now()<(b._stickerDragUntil||0))return;
      if(!owns(owner.product)){if(!e.detail)requestAccess(b);return}
      const image=b.querySelector('img'),rect=shell.getBoundingClientRect();
      place({src:b.dataset.stickerSrc||'',emoji:b.dataset.stickerEmoji||'',name:color.name,aspect:image?.naturalWidth&&image?.naturalHeight?image.naturalWidth/image.naturalHeight:1},
        Math.min(innerWidth-80,rect.right+(innerWidth-rect.right)/2),innerHeight/2,{previewSize:b.dataset.stickerEmoji?132:146});
      footer.textContent=color.name+' added';
    };
    b.onpointerenter=b.onfocus=()=>footer.textContent=b.title;
    b.onpointerleave=b.onblur=()=>footer.textContent=hint;
    const star=controls.favoriteButton(item.name,favorites.has(favoriteKey),()=>{
      if(favorites.has(favoriteKey))favorites.delete(favoriteKey);else favorites.add(favoriteKey);
      window.TeacherTilesCollectionPreferences.write(storageKey,JSON.stringify([...favorites]));
      controls.updateFavorite(star,item.name,favorites.has(favoriteKey));
      if(view==='favorites'&&!search.value){render();views.querySelector('[data-view=favorites]').focus()}
    });
    star.classList.add('sticker-picker-favorite');
    el.append(b,star);
    if(choices.length>1){
      el.append(window.TeacherTilesStickerFamilies.selector(item.name,choices,index,next=>{
        selectedColors.set(item.family,choices[next].key);
        cachedCells.delete(item);
        const updated=cell(item);
        el.replaceWith(updated);
        updated.querySelector('select').focus({preventScroll:true});
      }));
    }
    cachedCells.set(item,{el,star,allowed});return el;
  }
  function grid(items){
    const el=create('div','sticker-picker-grid');
    el.append(...items.map(cell));return el;
  }
  function artwork(spec){
    const art=create('span','sticker-picker-art');
    art.setAttribute('aria-hidden','true');
    for(const code of spec.split(' ')){
      const glyph=create('i','');
      const item=catalog.find(p=>p.id===code)?.items[0];
      if(item){
        const img=item.source.querySelector('img')?.cloneNode(true);
        if(img){img.alt='';window.prepareShopPreviewImage(img);glyph.append(img)}
        else glyph.textContent=item.key;
      }else glyph.textContent=code;
      glyph.classList.toggle('letter',/^[A-Za-z0-9]$/.test(code));
      art.append(glyph);
    }
    return art;
  }
  function cards(groups){
    const wrap=create('div','sticker-picker-categories');
    for(const t of groups){
      const pack=t.id;
      if(!t.items.length)continue;
      const b=button('sticker-picker-category','',()=>go(pack?'pack':t.view||'topic',t));
      b.append(artwork(t.art||t.id),create('span','',t.name));
      if(pack&&t.holiday)b.append(create('span','holiday-badge','Holiday'));
      if(pack&&!t.items.some(available))b.append(create('small','','Unlock Pack'));
      wrap.append(b);
    }
    return wrap;
  }
  function home(recent){
    const row=create('div','sticker-picker-recent'),heading=create('div','sticker-picker-heading');
    heading.append(create('h3','','Recently Used'));
    if(recent.length){
      const more=button('','See All',()=>go('recent'));more.insertAdjacentHTML('beforeend',arrows.next);
      heading.append(more);row.append(heading,grid(recent.slice(0,6)));
    }else row.append(heading,create('p','','Stickers you place will appear here.'));
    const title=create('div','sticker-picker-heading');
    const all=button('','All Stickers',()=>go('all'));all.insertAdjacentHTML('beforeend',arrows.next);
    title.append(create('h3','','Browse by Category'),all);
    results.replaceChildren(row,title,cards([{name:'All',view:'all',items:library,art:'😄 🍉 🌈'},...topics,{name:'All Packs',view:'packs',items:library,art:'quiet-critters ⭐ ☀️'}]));
  }
  const chunkItems=new WeakMap();
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!results.contains(target))continue;
      if(isIntersecting){
        if(!target.childElementCount)target.append(grid(chunkItems.get(target)));
      }else if(!target.contains(document.activeElement)){
        target.replaceChildren();
        for(const item of chunkItems.get(target))cachedCells.delete(item);
      }
    }
  },{root:results,rootMargin:'450px 0px'});

  function appendItems(parent,items,virtual){
    if(!virtual){parent.append(grid(items));return}
    // Twenty cells make complete rows at both responsive column counts.
    for(let start=0;start<items.length;start+=20){
      const slice=items.slice(start,start+20);
      const chunk=create('div','sticker-picker-chunk');
      for(const columns of [4,5]){
        const rows=Math.ceil(slice.length/columns);
        // Reserve the grid's square cells and seven-pixel gaps while offscreen.
        chunk.style.setProperty('--height-'+columns,'calc('+rows*100/columns+'% + '+((rows/columns-1)*7)+'px)');
      }
      chunkItems.set(chunk,slice);
      parent.append(chunk);
      observer.observe(chunk);
    }
  }

  function render(){
    observer.disconnect();
    cachedCells.clear();

    access.clear();
    footer.textContent=hint;
    const query=normalize(search.value).trim(),terms=query.split(/\s+/);
    clear.hidden=!search.value;
    const page=query?'search':view;
    if(query!==lastQuery)results.scrollTop=0;
    lastQuery=query;
    const recent=known(readList(recentKey())).map(item=>members.get(item.family).find(available)).filter(Boolean);
    const primary=['all','pack','packs','topic'].includes(page)?'browse':page;
    for(const b of views.children)b.setAttribute('aria-pressed',String(b.dataset.view===primary));
    results.classList.toggle('is-home',page==='browse');
    results.classList.toggle('sticker-picker-most-used',page==='most');
    tools.hidden=page==='browse';filters.hidden=true;filters.replaceChildren();
    if(page==='browse'){visibleVariants.clear();home(recent);return}
    const name={all:'All Stickers',search:'Results',favorites:'Favorites',recent:'Recently Used',most:'Most Used',packs:'All Packs'}[page]||group?.name;
    const back=button('sticker-picker-back','',()=>{
      if(page==='search'){search.value='';render();search.focus();return}
      go(page==='pack'?'packs':'browse');
    });
    back.innerHTML=arrows.back;back.setAttribute('aria-label','Back');
    status.replaceChildren(back,create('strong','',name));
    sort.hidden=page==='packs';
    owned.parentElement.hidden=['pack','recent','most'].includes(page);
    if(page==='packs'){
      results.replaceChildren(cards(catalog.filter(p=>!owned.checked||p.items.some(available))));
      return;
    }
    if(page==='topic'){
      const choices=group.sections;
      if(choices.length>1){
        filters.hidden=false;
        for(const t of [null,...choices]){
          const chip=button('',t?.name||'All',()=>{sub=t;render();results.scrollTop=0;filters.children[[null,...choices].indexOf(t)].focus()});
          chip.setAttribute('aria-pressed',String(sub===t));filters.append(chip);
        }
      }
    }
    const frequent=page==='most'?library.filter(i=>usage[rootKey(i.key)]&&available(i))
      .sort((a,b)=>usage[rootKey(b.key)]-usage[rootKey(a.key)]||a.name.localeCompare(b.name)):[];
    let pool=library;
    if(page==='topic')pool=sub?group.items.filter(i=>sub.items.has(i)):group.items;
    if(page==='pack')pool=group.items;
    if(page==='recent')pool=recent;
    if(page==='most')pool=frequent;
    if(page==='favorites')pool=known([...favorites]);
    if(['favorites','recent','most'].includes(page))pool=[...new Set(pool.flatMap(item=>members.get(item.family)))];
    const matched=pool.filter(i=>terms.every(term=>i.text.includes(term))&&(!owned.checked||page==='pack'||available(i)));
    visibleVariants.clear();
    const items=[],families=new Map();
    for(const item of matched){
      let first=families.get(item.family);
      if(!first){
        if(page==='most'&&items.length>=10)continue;
        first=item;families.set(item.family,item);items.push(item);visibleVariants.set(item,[]);
      }
      const choices=visibleVariants.get(first);
      for(const v of item.variants){
        const key=variantKey(v);
        const index=choices.findIndex(c=>c.key===key);
        if(index===-1)choices.push({...v,key,owner:item});
        else if(!available(choices[index].owner)&&available(item))choices[index].owner=item;
      }
    }
    if(sort.value==='name')items.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    if(sort.value==='most')items.sort((a,b)=>(usage[rootKey(b.key)]||0)-(usage[rootKey(a.key)]||0));
    if(sort.value==='recent'){
      const ranks=new Map(recent.map((v,i)=>[v,i]));
      items.sort((a,b)=>(ranks.get(a)??Infinity)-(ranks.get(b)??Infinity));
    }
    results.replaceChildren();
    if(page==='pack'&&items.length&&!items.some(available)){
      const unlock=button('sticker-picker-unlock','Unlock Pack',()=>requestAccess(unlock));
      unlock.dataset.entitlement=items[0].product;
      results.append(unlock);
    }
    const virtual=items.length>80;
    if(items.length&&(page==='all'||(page==='topic'&&!sub&&group.sections.length>1))){
      const sections=page==='all'?catalog:group.sections;
      const packsById=new Map();
      if(page==='all')for(const item of items){
        if(!packsById.has(item.pack))packsById.set(item.pack,[]);
        packsById.get(item.pack).push(item);
      }
      for(const section of sections){
        const matches=page==='all'?packsById.get(section):items.filter(item=>section.items.has(item));
        if(!matches?.length)continue;
        const block=create('section','sticker-picker-section');
        block.append(create('h3','',section.name));
        appendItems(block,matches,virtual);
        results.append(block);
      }
    }else if(items.length)appendItems(results,items,virtual);

    else {
      const empty=create('div','sticker-picker-empty');
      empty.append(create('strong','',page==='favorites'&&!favorites.size?'No Favorites Yet':'No Stickers Found'),
        create('p','',page==='favorites'?'Use the star on a sticker to save it here.':['recent','most'].includes(page)?'Place a sticker on the board to get started.':'Try another search or turn off Owned Only.'),
        button('','Browse Stickers',()=>{owned.checked=false;go('browse')}));
      results.append(empty);
    }
    footer.textContent=items.length+' sticker'+(items.length===1?'':'s')+' · '+hint;
  }
  for(const input of [sort,owned])input.onchange=()=>{render();results.scrollTop=0};
  results.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||!e.target.matches('.sticker-shelf-item'))return;
    const grid=e.target.closest('.sticker-picker-grid'),buttons=[...results.querySelectorAll('.sticker-shelf-item')];
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
    buttons[Math.max(0,Math.min(buttons.length-1,buttons.indexOf(e.target)+offset))]?.focus();e.preventDefault();
  });
  function schedule(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!panel.hidden)render()});
  }
  window.addEventListener('teachertiles:shelfcategories',event=>{
    if(event.detail!=='sticker')return;
    topics=getTopics();
    if(view==='topic'){
      group=topics.find(t=>t.topicId===group?.topicId);
      if(!group)view='browse';
      sub=null;
    }
    schedule();
  });
  window.addEventListener('storage',e=>{
    if([storageKey,usageKey,recentKey()].includes(e.key)){favorites=new Set(readList(storageKey).map(rootKey));usage=familyUsage();schedule()}
  });
  window.addEventListener('teachertiles:stickerplaced',e=>{
    const key=e.detail?.key;if(!key||!byKey.has(key))return;
    usage=familyUsage();const root=rootKey(key);usage[root]=Math.min(Number.MAX_SAFE_INTEGER,(usage[root]||0)+1);
    window.TeacherTilesCollectionPreferences.write(usageKey,JSON.stringify(usage));
    const list=readList(recentKey()).filter(k=>rootKey(k)!==rootKey(key));
    try{localStorage.setItem(recentKey(),JSON.stringify([key,...list].slice(0,36)))}catch{}
    if((!search.value&&['browse','recent','most'].includes(view))||['most','recent'].includes(sort.value))schedule();
  });
  for(const event of ['teachertiles:shopownershipchange','teachertiles:accountchange'])window.addEventListener(event,schedule);
  render();return {render};
};
;
(() => {
  'use strict';
  const DURATION=30000;
  function setup(m){
    const button=m.querySelector('.glitter-jar-button'),canvas=button.querySelector('canvas'),caption=m.querySelector('.glitter-jar-caption');
    const ctx=canvas.getContext('2d');
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=300*dpr;canvas.height=380*dpr;ctx.scale(dpr,dpr);

    const jar=new Path2D('M88 68 L212 68 L212 83 C212 101 243 104 245 135 L245 293 Q245 339 202 342 L98 342 Q55 339 55 293 L55 135 C57 104 88 101 88 83 Z');
    const liquid=ctx.createLinearGradient(60,85,228,340);liquid.addColorStop(0,'#c493ef');liquid.addColorStop(.32,'#9964d1');liquid.addColorStop(.65,'#7744b5');liquid.addColorStop(1,'#482878');
    const glow=ctx.createRadialGradient(96,140,5,142,202,164);glow.addColorStop(0,'#eed9ff88');glow.addColorStop(.5,'#b889ed16');glow.addColorStop(1,'#28124e55');
    const glass=ctx.createLinearGradient(55,0,245,0);glass.addColorStop(0,'#ffffff60');glass.addColorStop(.07,'#ffffff05');glass.addColorStop(.85,'#ffffff00');glass.addColorStop(.97,'#27124855');glass.addColorStop(1,'#ffffff70');
    const lid=ctx.createLinearGradient(0,45,0,78);lid.addColorStop(0,'#d7d9de');lid.addColorStop(.18,'#f4f4f6');lid.addColorStop(.38,'#afb1bc');lid.addColorStop(.65,'#d7d8de');lid.addColorStop(1,'#828391');
    const colors=['#ffe8b8','#e3c9ff','#b798ed','#f2d5fa','#ffffff'];
    const particles=Array.from({length:720},()=>({angle:Math.random()*Math.PI*2,radius:8+Math.random()*81,y:100+Math.random()*213,baseX:66+Math.random()*168,baseY:317+Math.random()*20,size:Math.random()<.86?.35+Math.random()*.65:1.2+Math.random()*1.3,speed:.35+Math.random()*.65,color:colors[Math.floor(Math.random()*colors.length)]}));
    let start=0,raf=0,running=false,disposed=false,visible=true;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function draw(progress=1){
      const energy=(1-progress)**2,phase=(1-(1-progress)**3)*(reduced.matches?4:15),lift=1-progress**1.8;
      ctx.clearRect(0,0,300,380);
      ctx.fillStyle='#39275416';ctx.beginPath();ctx.ellipse(150,351,88,8,0,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.clip(jar);
      ctx.fillStyle='#d9c8ed';ctx.fillRect(50,65,200,280);
      ctx.fillStyle=liquid;ctx.beginPath();ctx.moveTo(50,91);ctx.bezierCurveTo(110,91+energy*Math.sin(phase)*5,190,91-energy*Math.sin(phase)*5,250,91);ctx.lineTo(250,350);ctx.lineTo(50,350);ctx.fill();
      ctx.fillStyle=glow;ctx.fillRect(50,92,200,260);
      // Soft curved currents, without hard bands through the liquid.
      for(let i=0;i<3;i++){
        const y=145+i*62+Math.sin(phase*.4+i)*12*energy;
        const current=ctx.createRadialGradient(115+Math.sin(phase*.25+i)*35,y,0,150,y,100);
        current.addColorStop(0,i%2?'#44217b00':'#e5bdff00');current.addColorStop(.45,i%2?'#44217b16':'#e5bdff25');current.addColorStop(1,'#bb92ed00');
        ctx.globalAlpha=energy;ctx.fillStyle=current;ctx.fillRect(55,93,190,250);
      }
      for(const p of particles){
        const a=p.angle+phase*p.speed,depth=.5+.5*Math.sin(a);
        const x=p.baseX*(1-lift)+(150+Math.cos(a)*p.radius)*lift;
        const y=p.baseY*(1-lift)+(p.y+Math.sin(a)*12*energy)*lift;
        ctx.globalAlpha=(.28+.65*depth)*(.7+.3*energy);ctx.fillStyle=p.color;
        if(p.size<1.1)ctx.fillRect(x,y,p.size,p.size);
        else{const size=p.size*(.65+.35*depth);ctx.beginPath();ctx.moveTo(x,y-size);ctx.lineTo(x+size*.8,y-size*.25);ctx.lineTo(x+size*.6,y+size);ctx.lineTo(x-size,y+size*.4);ctx.closePath();ctx.fill()}
      }
      ctx.globalAlpha=1;ctx.fillStyle=glass;ctx.fillRect(50,65,200,280);
      ctx.strokeStyle='#f5e8ff55';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(150,92,63,3,0,0,Math.PI*2);ctx.stroke();
      const shine=ctx.createLinearGradient(65,0,85,0);shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffff40');shine.addColorStop(1,'#ffffff00');ctx.fillStyle=shine;ctx.beginPath();ctx.roundRect(65,133,20,170,10);ctx.fill();
      ctx.strokeStyle='#ffffff65';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(83,115);ctx.bezierCurveTo(66,130,63,147,64,171);ctx.stroke();
      ctx.strokeStyle='#eadfff50';ctx.beginPath();ctx.ellipse(150,330,78,6,0,0,Math.PI);ctx.stroke();ctx.restore();
      ctx.lineWidth=1.5;ctx.strokeStyle='#ae98ce88';ctx.stroke(jar);
      ctx.fillStyle=lid;ctx.beginPath();ctx.roundRect(79,46,142,32,8);ctx.fill();
      ctx.strokeStyle='#6b6a7955';ctx.lineWidth=1;for(const y of [61,67,73]){ctx.beginPath();ctx.moveTo(82,y);ctx.lineTo(218,y);ctx.stroke()}
      ctx.fillStyle='#e5e5e9';ctx.beginPath();ctx.ellipse(150,47,69,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffffff99';ctx.stroke();
    }
    function rest(){cancelAnimationFrame(raf);raf=0;running=false;m.classList.remove('is-swirling');button.setAttribute('aria-label','Stir the glitter jar');caption.textContent='Click the jar. Let your thoughts settle.';draw(1)}
    function frame(now){
      raf=0;if(disposed||!running||!visible||document.hidden)return;
      if(!m.isConnected){rest();return}
      const progress=Math.min(1,(now-start)/DURATION);draw(progress);
      if(progress>=1){rest();return}raf=requestAnimationFrame(frame);
    }
    function stir(){
      if(disposed)return;cancelAnimationFrame(raf);start=performance.now();running=true;
      m.classList.add('is-swirling');button.setAttribute('aria-label','Stir the glitter jar again');caption.textContent='Watch the glitter gently settle…';draw(0);raf=requestAnimationFrame(frame);
    }
    function resume(){if(running&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(frame)}
    button.addEventListener('click',stir);
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(raf);raf=0}else resume()});observer.observe(m);
    const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else resume()};document.addEventListener('visibilitychange',visibility);
    // A saved board always opens calm; animation is transient, never an autosave loop.
    m._boardGetState=()=>({version:1});m._boardSetState=()=>rest();
    const priorDeactivate=m._deactivate;m._deactivate=()=>{rest();priorDeactivate?.()};
    const priorCleanup=m._cleanup;m._cleanup=()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',visibility);button.removeEventListener('click',stir);priorCleanup?.()};
    rest();
  }
  window.TeacherTilesGlitterJar=Object.freeze({setup});
})();

;
(() => {
  'use strict';
  const name=(r,c)=>String.fromCharCode(65+c)+(r+1);
  const coords=ref=>{const m=/^([A-Z])([1-9]\d?)$/.exec(ref);return m?[Number(m[2])-1,m[1].charCodeAt(0)-65]:null};
  function calculate(cells,ref,visiting=new Set(),cache=new Map()){
    if(cache.has(ref))return cache.get(ref);
    if(visiting.size>100)throw Error('#DEPTH!');
    if(visiting.has(ref))throw Error('#CYCLE!');
    const raw=String(cells[ref]??'');if(!raw.startsWith('='))return raw.trim()!==''&&Number.isFinite(Number(raw))?Number(raw):raw;
    if(raw.includes('#REF!'))throw Error('#REF!');
    visiting.add(ref);
    try{
      const expr=raw.slice(1).toUpperCase().replace(/\s+/g,'');
      const tokens=expr.match(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Z]+\d*|[+*/^(),:\-]/g)||[];
      if(tokens.join('')!==expr||tokens.length>500)throw Error('#FORMULA!');
      let at=0;
      const numeric=v=>{if(v==='')return 0;if(typeof v!=='number'||!Number.isFinite(v))throw Error('#VALUE!');return v};
      const value=key=>calculate(cells,key,new Set(visiting),cache);
      function atom(){
        const token=tokens[at++];
        if(token==='+'||token==='-')return (token==='-'?-1:1)*atom();
        if(token==='('){const v=expression();if(tokens[at++]!==')')throw Error('#FORMULA!');return v}
        if(/^(?:\d|\.)/.test(token||''))return Number(token);
        if(coords(token||''))return numeric(value(token));
        if(['SUM','AVERAGE','MIN','MAX','COUNT'].includes(token)&&tokens[at++]==='('){
          const args=[];
          while(tokens[at]!==')'){
            if(coords(tokens[at]||'')&&tokens[at+1]===':'){
              const a=coords(tokens[at]),b=coords(tokens[at+2]||'');if(!b)throw Error('#REF!');at+=3;
              for(let r=Math.min(a[0],b[0]);r<=Math.max(a[0],b[0]);r++)for(let c=Math.min(a[1],b[1]);c<=Math.max(a[1],b[1]);c++){const v=value(name(r,c));if(typeof v==='number')args.push(v)}
            }else args.push(expression());
            if(tokens[at]===','){at++;continue}if(tokens[at]!==')')throw Error('#FORMULA!');
          }
          at++;
          if(token==='COUNT')return args.length;
          if(!args.length)return 0;
          if(token==='MIN')return Math.min(...args);if(token==='MAX')return Math.max(...args);
          const sum=args.reduce((a,b)=>a+b,0);return token==='AVERAGE'?sum/args.length:sum;
        }
        throw Error('#FORMULA!');
      }
      function power(){let v=atom();if(tokens[at]==='^'){at++;v=v**power()}return v}
      function term(){let v=power();while(['*','/'].includes(tokens[at])){const op=tokens[at++],n=power();if(op==='/'&&n===0)throw Error('#DIV/0!');v=op==='*'?v*n:v/n}return v}
      function expression(){let v=term();while(['+','-'].includes(tokens[at])){const op=tokens[at++],n=term();v=op==='+'?v+n:v-n}return v}
      const result=expression();if(at!==tokens.length||!Number.isFinite(result))throw Error('#FORMULA!');cache.set(ref,result);return result;
    }finally{visiting.delete(ref)}
  }
  function setup(m){
    let rows=12,cols=6,cells={},selected='',rangeAnchor='',extending=false,columnWidths=[],rowHeights=[],formats={},pictures={},spellcheck=false;
    const formatUndo=[],formatRedo=[];let lastEditKey='',lastEditAt=0;const fonts=['Inter','Lexend','Poppins','Nunito','Quicksand','Oswald','Lora','Merriweather','Playfair Display','Caveat','Pacifico','DM Sans','Space Grotesk','Roboto Mono','Calibri'];
    const grid=m.querySelector('.sheet-grid'),formula=m.querySelector('.sheet-formula'),label=m.querySelector('.sheet-cell-name'),status=m.querySelector('.sheet-status');

    function selection(){if(!selected)return [];const a=coords(rangeAnchor||selected),b=coords(selected),keys=[];for(let r=Math.min(a[0],b[0]);r<=Math.max(a[0],b[0]);r++)for(let c=Math.min(a[1],b[1]);c<=Math.max(a[1],b[1]);c++)keys.push(name(r,c));return keys}
    function cleanFormat(f){const v={};if(!f||typeof f!=='object')return v;for(const k of ['bold','italic','underline','strike','wrap'])if(f[k])v[k]=true;if(fonts.includes(f.font))v.font=f.font;if(Number.isFinite(Number(f.size)))v.size=Math.max(10,Math.min(64,Number(f.size)));for(const k of ['color','highlight'])if(/^#[0-9a-f]{6}$/i.test(f[k]||''))v[k]=f[k];if(['left','center','right','justify'].includes(f.align))v.align=f.align;if(['p','h1','h2','h3','blockquote'].includes(f.block))v.block=f.block;return v}
    function paintFormat(input){const f=formats[input.dataset.cell]||{},size=f.size||({h1:28,h2:22,h3:18}[f.block])||12;Object.assign(input.style,{fontFamily:f.font||'inherit',fontSize:size+'px',fontWeight:f.bold||/^h[123]$/.test(f.block)?'700':'400',fontStyle:f.italic||f.block==='blockquote'?'italic':'normal',textDecoration:[f.underline?'underline':'',f.strike?'line-through':''].filter(Boolean).join(' ')||'none',textAlign:f.align||'left',color:f.color||'inherit',backgroundColor:f.highlight||'transparent',whiteSpace:'pre-wrap',paddingTop:pictures[input.dataset.cell]?Math.max(4,(rowHeights[coords(input.dataset.cell)[0]]||29)-27)+'px':'4px'});input.wrap='soft';input.spellcheck=spellcheck;
      let image=input.parentElement.querySelector('.sheet-cell-image');if(pictures[input.dataset.cell]){if(!image){image=document.createElement('img');image.className='sheet-cell-image';image.alt='Cell image';image.tabIndex=0;image.setAttribute('aria-label','Cell image. Press Delete to remove');image.dataset.imageCell=input.dataset.cell;input.before(image)}if(image.src!==pictures[input.dataset.cell])image.src=pictures[input.dataset.cell]}else image?.remove();
    }
    const formatBar=document.createElement('div');formatBar.className='sheet-format-toolbar';formatBar.setAttribute('role','toolbar');formatBar.setAttribute('aria-label','Spreadsheet formatting');m.querySelector('.sheet-toolbar').after(formatBar);
    const fields={};
    function remember(){if(typeof boardChangeSuspended!=='undefined'&&boardChangeSuspended)return;lastEditKey='';formatUndo.push(m._boardGetState());if(formatUndo.length>30)formatUndo.shift();formatRedo.length=0}
    function changed(){refresh();notifyBoardChanged('spreadsheet-format')}
    function apply(key,value){if(!selected)return;remember();for(const ref of selection()){formats[ref]=cleanFormat({...formats[ref],[key]:value});const row=coords(ref)[0],size=formats[ref].size||({h1:28,h2:22,h3:18}[formats[ref].block])||12;rowHeights[row]=Math.max(rowHeights[row]||29,size+16)}render();changed()}
    function selectField(key,label,options){const input=document.createElement('select');input.setAttribute('aria-label',label);input.title=label;for(const [value,name] of options){const option=document.createElement('option');option.value=value;option.textContent=name;input.append(option)}input.onchange=()=>apply(key,key==='size'?Number(input.value):input.value);fields[key]=input;formatBar.append(input)}
    selectField('block','Cell text style',[['p','Body'],['h1','Heading'],['h2','Subheading'],['h3','Section'],['blockquote','Quote']]);selectField('font','Cell font',fonts.map(f=>[f,f]));selectField('size','Cell font size',[10,12,14,16,18,22,28,36,48,64].map(n=>[n,String(n)]));
    function command(label,text,fn,key){const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',label);button.title=label;button.textContent=text;if(/^(Undo|Redo) /.test(label))button.innerHTML=window.TeacherTilesFormattingToolbar.icon(label.startsWith('Undo')?'undo':'redo').replace('tt-format-icon','tt-history-icon');if(key){button.dataset.format=key;button.setAttribute('aria-pressed','false')}button.onclick=fn;formatBar.append(button);return button}
    for(const [key,label,text] of [['bold','Bold','B'],['italic','Italic','I'],['underline','Underline','U'],['strike','Strikethrough','S']])command(label,text,()=>apply(key,!(formats[selected]||{})[key]),key);
    for(const [key,label,text,fallback] of [['color','Cell text color','A','#17191d'],['highlight','Cell highlight color','▰','#fff2a8']]){const labelNode=document.createElement('label');labelNode.className='sheet-color-control';labelNode.title=label;labelNode.textContent=text;const input=document.createElement('input');input.type='color';input.value=fallback;input.setAttribute('aria-label',label);input.addEventListener('input',()=>apply(key,input.value));labelNode.append(input);formatBar.append(labelNode);fields[key]=input}
    for(const [align,label,text] of [['left','Align left','≡←'],['center','Align center','≡'],['right','Align right','→≡']]){const b=command(label,text,()=>apply('align',align));b.dataset.align=align;b.setAttribute('aria-pressed','false')}
    for(const [numbered,label,text] of [[false,'Bulleted list','•≡'],[true,'Numbered list','1≡']])command(label,text,()=>{if(!selected)return;remember();for(const ref of selection()){if((cells[ref]||'').startsWith('='))continue;cells[ref]=(cells[ref]||'').split('\n').map((line,i)=>(numbered?(i+1)+'. ':'• ')+line.replace(/^(?:• |\d+\. )/, '')).join('\n');formats[ref]={...formats[ref],wrap:true};rowHeights[coords(ref)[0]]=Math.max(rowHeights[coords(ref)[0]]||29,Math.min(240,cells[ref].split('\n').length*20+10))}render();changed()});
    command('Undo spreadsheet edit','↶',()=>{if(!formatUndo.length)return;formatRedo.push(m._boardGetState());const anchor=selected,start=rangeAnchor;m._boardSetState(formatUndo.pop(),true);selected=anchor?name(Math.min(rows-1,coords(anchor)[0]),Math.min(cols-1,coords(anchor)[1])):'';rangeAnchor=start?name(Math.min(rows-1,coords(start)[0]),Math.min(cols-1,coords(start)[1])):selected;changed()});command('Redo spreadsheet edit','↷',()=>{if(!formatRedo.length)return;formatUndo.push(m._boardGetState());const anchor=selected;m._boardSetState(formatRedo.pop(),true);selected=rangeAnchor=anchor;changed()});command('Clear cell formatting','Tx',()=>{if(!selected)return;remember();for(const ref of selection())delete formats[ref];changed()});
    const notice=document.createElement('span');notice.className='sheet-format-notice';notice.setAttribute('role','status');formatBar.append(notice);
    const upload=document.createElement('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp';upload.hidden=true;upload.setAttribute('data-skip-board-save','');formatBar.append(upload);command('Insert cell image','Image',()=>{if(selected)upload.click()});
    upload.onchange=async()=>{const file=upload.files[0],keys=selection();upload.value='';if(!file||!keys.length)return;notice.textContent='';if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000){notice.textContent='Choose a PNG, JPG or WebP under 10 MB.';return}try{const bitmap=await createImageBitmap(file);if(!m.isConnected){bitmap.close();return}const canvas=document.createElement('canvas'),scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const url=canvas.toDataURL('image/webp',.8);if(url.length>=800000){notice.textContent='Choose a smaller image.';return}remember();for(const ref of keys){pictures[ref]=url;rowHeights[coords(ref)[0]]=Math.max(rowHeights[coords(ref)[0]]||29,110)}render();changed()}catch{notice.textContent='This image could not be opened.'}};
    const spell=command('Cell spellcheck','Spell',()=>{remember();spellcheck=!spellcheck;changed()});spell.dataset.spellcheck='';spell.setAttribute('aria-pressed','false');
    // Share the Rich Text toolbar's actual classes and icon markup.
    formatBar.classList.add('richtext-toolbar');
    const richToolbar=document.getElementById('richtext-template').content.querySelector('.richtext-toolbar');
    const iconMatches={'Undo spreadsheet edit':'Undo text edit','Redo spreadsheet edit':'Redo text edit','Clear cell formatting':'Clear formatting','Insert cell image':'Insert image','Cell spellcheck':'Turn spellcheck off'};
    for(const button of formatBar.querySelectorAll('button')){const label=button.getAttribute('aria-label'),source=[...richToolbar.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===(iconMatches[label]||label));if(source){button.innerHTML=source.innerHTML;button.className=source.className}}
    for(const [key,cls] of [['block','richtext-block'],['font','richtext-font'],['size','richtext-size']])fields[key].classList.add(cls);
    for(const [key,cls] of [['color','richtext-color'],['highlight','richtext-highlight']]){const input=fields[key],label=input.parentElement,source=richToolbar.querySelector('.'+cls);label.classList.add(cls);label.replaceChildren(...[...source.childNodes].map(n=>n.cloneNode(true)),input);input.addEventListener('input',()=>label.querySelector('span').style.background=input.value)}
    const sheetTools=m.querySelector('.sheet-toolbar'),divider=document.createElement('span');divider.className='richtext-toolbar-divider';formatBar.append(divider,...sheetTools.children);sheetTools.remove();
    const exportButton=formatBar.querySelector('.sheet-export');exportButton.innerHTML=richToolbar.querySelector('.richtext-export-button').innerHTML;exportButton.classList.add('richtext-export-button');exportButton.title='Export CSV';exportButton.setAttribute('aria-label','Export CSV');exportButton.querySelector('span').textContent='CSV';
    function syncFormatToolbar(){const f=formats[selected]||{};for(const [key,input] of Object.entries(fields))input.value=f[key]||({block:'p',font:'Inter',size:12,color:'#17191d',highlight:'#fff2a8'}[key]);formatBar.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(!!f[b.dataset.format])));formatBar.querySelectorAll('[data-align]').forEach(b=>b.setAttribute('aria-pressed',String((f.align||'left')===b.dataset.align)));spell.setAttribute('aria-pressed',String(spellcheck));for(const key of ['color','highlight'])fields[key].parentElement.querySelector('span').style.background=fields[key].value}
    m.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(key)){e.preventDefault();e.stopImmediatePropagation();const anchor=selected,redo=key==='y'||e.shiftKey;formatBar.querySelector('[aria-label="'+(redo?'Redo':'Undo')+' spreadsheet edit"]').click();if(anchor){selected=rangeAnchor=anchor;const field=grid.querySelector('[data-cell="'+anchor+'"]');field?.focus();formula.value=cells[anchor]||''}return}if(['Delete','Backspace'].includes(e.key)){const ref=e.target.dataset.imageCell||(e.target.dataset.cell&&!e.target.value?e.target.dataset.cell:null);if(ref&&pictures[ref]){e.preventDefault();e.stopImmediatePropagation();remember();delete pictures[ref];changed();grid.querySelector('[data-cell="'+ref+'"]')?.focus()}}},true);
    formatBar.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    formatBar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});

    const display=(key,cache=new Map())=>{try{const v=calculate(cells,key,new Set(),cache);return typeof v==='number'?String(Number(v.toPrecision(12))):v}catch(e){return e.message}};
    function fitRows(){for(const row of grid.querySelectorAll('tbody tr')){const fields=[...row.querySelectorAll('textarea')],r=Number(row.querySelector('th').dataset.row);fields.forEach(input=>input.style.height=(rowHeights[r]||29)+'px');const height=Math.min(600,Math.max(rowHeights[r]||29,...fields.map(input=>input.scrollHeight+2)));row.style.height=height+'px';fields.forEach(input=>input.style.height=height+'px')}}
    function refresh(){const cache=new Map(),selectedCells=new Set(selection());grid.querySelectorAll('textarea').forEach(input=>{if(input!==document.activeElement)input.value=display(input.dataset.cell,cache);input.classList.toggle('has-error',String(input.value).startsWith('#'));input.classList.toggle('is-selected',selectedCells.has(input.dataset.cell));paintFormat(input)});fitRows();label.textContent=rangeAnchor&&rangeAnchor!==selected?rangeAnchor+':'+selected:selected;syncFormatToolbar();status.textContent=`${rows} rows × ${cols} columns`}
    function update(key,value){if(!key)return;if(lastEditKey!==key||Date.now()-lastEditAt>700){remember();lastEditKey=key}lastEditAt=Date.now();if(value)cells[key]=String(value).slice(0,2000);else delete cells[key];refresh();notifyBoardChanged('spreadsheet-edit')}
    function render(){
      const table=document.createElement('table');table.setAttribute('aria-label','Spreadsheet cells');const colgroup=document.createElement('colgroup');for(let c=-1;c<cols;c++){const col=document.createElement('col');col.style.width=(c<0?34:columnWidths[c]||96)+'px';colgroup.append(col)}table.append(colgroup);table.style.width=(34+Array.from({length:cols},(_,c)=>columnWidths[c]||96).reduce((a,b)=>a+b,0))+'px';const head=document.createElement('thead'),tr=document.createElement('tr');tr.append(document.createElement('th'));
      for(let c=0;c<cols;c++){const th=document.createElement('th');th.scope='col';th.textContent=String.fromCharCode(65+c);th.dataset.column=c;addResizer(th,'column',c);tr.append(th)}head.append(tr);table.append(head);
      const body=document.createElement('tbody');for(let r=0;r<rows;r++){const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=r+1;th.dataset.row=r;row.style.height=(rowHeights[r]||29)+'px';addResizer(th,'row',r);row.append(th);for(let c=0;c<cols;c++){const td=document.createElement('td'),input=document.createElement('textarea');input.rows=1;input.autocomplete='off';input.spellcheck=spellcheck;input.dataset.spellcheckManaged='true';input.dataset.cell=name(r,c);input.style.height=(rowHeights[r]||29)+'px';input.setAttribute('aria-label',name(r,c));td.append(input);row.append(td)}body.append(row)}table.append(body);grid.replaceChildren(table);refresh();
    }

    function addResizer(header,axis,index){
      const handle=document.createElement('button');handle.type='button';handle.className='sheet-resizer sheet-resizer--'+axis;handle.setAttribute('aria-label','Resize '+axis+' '+(axis==='column'?String.fromCharCode(65+index):index+1));
      handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();handle.setPointerCapture(e.pointerId);remember();const start=axis==='column'?e.clientX:e.clientY,scale=m.getBoundingClientRect().width/m.offsetWidth,values=axis==='column'?columnWidths:rowHeights,initial=values[index]||(axis==='column'?96:29);
        const move=event=>{values[index]=Math.round(Math.max(axis==='column'?48:24,Math.min(axis==='column'?600:240,initial+((axis==='column'?event.clientX:event.clientY)-start)/scale)));const table=grid.querySelector('table');if(axis==='column'){table.querySelectorAll('col')[index+1].style.width=values[index]+'px';table.style.width=(34+Array.from({length:cols},(_,c)=>columnWidths[c]||96).reduce((a,b)=>a+b,0))+'px'}else{const row=table.tBodies[0].rows[index];row.style.height=values[index]+'px';row.querySelectorAll('textarea').forEach(input=>input.style.height=values[index]+'px')}};
        const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('lostpointercapture',end);fitRows();notifyBoardChanged('spreadsheet-cell-resize')};handle.addEventListener('pointermove',move);handle.addEventListener('lostpointercapture',end);
      });header.append(handle);
    }
    function restructure(axis,index,remove){
      const count=axis==='row'?rows:cols,limit=axis==='row'?99:26;if(remove?count<=1:count>=limit)return;remember();
      const shift=pos=>{const at=axis==='row'?0:1;if(remove&&pos[at]===index)return null;if(pos[at]>=index)pos[at]+=remove?-1:1;return pos};
      const movedFormats={},movedPictures={};for(const [key,format] of Object.entries(formats)){const pos=shift(coords(key));if(pos)movedFormats[name(...pos)]=format}for(const [key,picture] of Object.entries(pictures)){const pos=shift(coords(key));if(pos)movedPictures[name(...pos)]=picture}formats=movedFormats;pictures=movedPictures;
      const next={};for(const [key,value] of Object.entries(cells)){const pos=shift(coords(key));if(!pos)continue;next[name(...pos)]=value.startsWith('=')?value.replace(/\b([A-Z][1-9]\d?)\b/gi,ref=>{const moved=shift(coords(ref.toUpperCase()));return moved&&moved[0]<99&&moved[1]<26?name(...moved):'#REF!'}):value}
      cells=next;const sizes=axis==='row'?rowHeights:columnWidths;sizes.length=count;sizes.splice(index,remove?1:0,...(remove?[]:[axis==='row'?29:96]));if(axis==='row')rows+=remove?-1:1;else cols+=remove?-1:1;
      const pos=coords(selected||'A1');selected=name(Math.min(pos[0],rows-1),Math.min(pos[1],cols-1));rangeAnchor=selected;formula.value=cells[selected]||'';render();notifyBoardChanged('spreadsheet-structure');
    }
    const menu=document.createElement('div');menu.className='sheet-context-menu';menu.setAttribute('popover','manual');menu.setAttribute('role','menu');document.body.append(menu);
    const closeMenu=()=>{menu.hidePopover();menu.replaceChildren()};
    m.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();const cell=e.target.closest('[data-cell]'),header=e.target.closest('th');if(cell)selected=cell.dataset.cell;let [r,c]=coords(selected||'A1');if(header?.dataset.row!==undefined)r=Number(header.dataset.row);if(header?.dataset.column!==undefined)c=Number(header.dataset.column);refresh();formula.value=cells[selected]||'';closeMenu();(document.fullscreenElement===m?m:document.body).append(menu);
      for(const [title,axis,index,remove] of [['Insert row above','row',r,false],['Insert row below','row',r+1,false],['Delete row','row',r,true],['Insert column left','column',c,false],['Insert column right','column',c+1,false],['Delete column','column',c,true]]){const button=document.createElement('button');button.type='button';button.textContent=title;button.setAttribute('role','menuitem');const count=axis==='row'?rows:cols;button.disabled=remove?count<=1:count>=(axis==='row'?99:26);button.onclick=()=>{restructure(axis,index,remove);closeMenu()};menu.append(button)}
      menu.showPopover();menu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('button:not(:disabled)')?.focus();
    });
    const outside=e=>{if(!menu.contains(e.target)){closeMenu();if(!(m.contains(e.target)&&e.target.closest?.('.sheet-grid textarea,.sheet-cell-image,.sheet-formula,.sheet-resizer,.sheet-format-toolbar,.sheet-toolbar'))){selected=rangeAnchor='';formula.value='';if(grid.contains(document.activeElement))document.activeElement.blur();refresh()}}};document.addEventListener('pointerdown',outside,true);menu.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){closeMenu();grid.querySelector('[data-cell="'+selected+'"]')?.focus()}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...menu.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);buttons[(i+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length]?.focus()}});
    const cleanup=m._cleanup;m._cleanup=()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('pointerdown',rangePointer,true);menu.remove();cleanup?.()};const deactivate=m._deactivate;m._deactivate=()=>{closeMenu();deactivate?.()};
    const rangePointer=e=>{if(grid.contains(e.target)&&e.target.dataset.cell){extending=e.shiftKey;rangeAnchor=extending?(rangeAnchor||selected||e.target.dataset.cell):e.target.dataset.cell}};document.addEventListener('pointerdown',rangePointer,true);
    grid.addEventListener('click',e=>{const th=e.target.closest('th');if(!th||e.target.closest('.sheet-resizer'))return;if(th.dataset.row!==undefined){const r=Number(th.dataset.row);rangeAnchor=name(r,0);selected=name(r,cols-1)}else if(th.dataset.column!==undefined){const c=Number(th.dataset.column);rangeAnchor=name(0,c);selected=name(rows-1,c)}else{rangeAnchor='A1';selected=name(rows-1,cols-1)}formula.value=cells[selected]||'';refresh()});
    grid.addEventListener('focusin',e=>{if(!e.target.dataset.cell)return;selected=e.target.dataset.cell;if(!extending)rangeAnchor=selected;extending=false;e.target.value=cells[selected]||'';formula.value=cells[selected]||'';refresh()});
    grid.addEventListener('input',e=>{if(e.target.dataset.cell){update(e.target.dataset.cell,e.target.value);formula.value=e.target.value}});
    grid.addEventListener('focusout',()=>requestAnimationFrame(refresh));
    grid.addEventListener('keydown',e=>{if(!e.target.dataset.cell)return;if((e.ctrlKey||e.metaKey)&&['b','i','u'].includes(e.key.toLowerCase())){e.preventDefault();const key={b:'bold',i:'italic',u:'underline'}[e.key.toLowerCase()];apply(key,!(formats[selected]||{})[key]);grid.querySelector('[data-cell="'+selected+'"]')?.focus();return}const [r,c]=coords(e.target.dataset.cell);if(e.key==='Enter'&&!e.altKey){e.preventDefault();grid.querySelector(`[data-cell="${name(Math.max(0,Math.min(rows-1,r+(e.shiftKey?-1:1))),c)}"]`)?.focus()}});
    grid.addEventListener('paste',e=>{
      const text=e.clipboardData?.getData('text/plain');if(!e.target.dataset.cell||!text||!/[\t\n]/.test(text))return;e.preventDefault();remember();
      const [r,c]=coords(e.target.dataset.cell),data=text.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(line=>line.split('\t'));
      rows=Math.min(99,Math.max(rows,r+data.length));cols=Math.min(26,Math.max(cols,c+Math.max(...data.map(line=>line.length))));
      data.slice(0,99-r).forEach((line,ri)=>line.slice(0,26-c).forEach((v,ci)=>{if(v)cells[name(r+ri,c+ci)]=v.slice(0,2000);else delete cells[name(r+ri,c+ci)]}));render();formula.value=cells[selected]||'';notifyBoardChanged('spreadsheet-paste');
      if(data.length+r>99||data.some(line=>line.length+c>26))status.textContent='Pasted up to the limit: 99 rows × 26 columns.';
    });
    formula.addEventListener('input',()=>update(selected,formula.value));formula.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();grid.querySelector(`[data-cell="${selected}"]`)?.focus()}});
    m.querySelector('.sheet-add-row').onclick=()=>{restructure('row',rows,false)};
    m.querySelector('.sheet-add-col').onclick=()=>{restructure('column',cols,false)};
    m.querySelector('.sheet-export').onclick=()=>{
      const csv=Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,c)=>{let v=display(name(r,c));if(/^[=+@\-]/.test(v)&&!Number.isFinite(Number(v)))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='spreadsheet.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    grid.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    m._boardGetState=()=>({version:3,rows,cols,cells:{...cells},formats:structuredClone(formats),pictures:{...pictures},spellcheck,columnWidths:Array.from({length:cols},(_,c)=>columnWidths[c]||96),rowHeights:Array.from({length:rows},(_,r)=>rowHeights[r]||29)});
    m._boardSetState=(state,keepHistory=false)=>{lastEditKey='';if(!keepHistory){formatUndo.length=formatRedo.length=0;lastEditKey=''}rows=Math.max(1,Math.min(99,Math.floor(Number(state?.rows)||12)));cols=Math.max(1,Math.min(26,Math.floor(Number(state?.cols)||6)));cells={};for(const [k,v] of Object.entries(state?.cells||{})){const pos=coords(k);if(pos&&pos[0]<rows&&pos[1]<cols)cells[k]=String(v).slice(0,2000)}columnWidths=Array.from({length:cols},(_,i)=>Math.max(48,Math.min(600,Number(state?.columnWidths?.[i])||96)));rowHeights=Array.from({length:rows},(_,i)=>Math.max(24,Math.min(240,Number(state?.rowHeights?.[i])||29)));formats={};for(const [key,value] of Object.entries(state?.formats||{}))if(coords(key)&&coords(key)[0]<rows&&coords(key)[1]<cols)formats[key]=cleanFormat(value);pictures={};for(const [key,value] of Object.entries(state?.pictures||{}))if(coords(key)&&coords(key)[0]<rows&&coords(key)[1]<cols&&typeof value==='string'&&value.length<800000&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value))pictures[key]=value;spellcheck=!!state?.spellcheck;selected=rangeAnchor='';formula.value='';render()};
    render();
  }
  window.TeacherTilesSpreadsheet=Object.freeze({setup,calculate});
})();

;
(() => {
  'use strict';
  const key=()=>`teachertiles-reminders-v1:${window.TeacherTilesAccount?.state?.userId||'guest'}`;
  const read=()=>{try{const value=JSON.parse(localStorage.getItem(key())||'{}');return {items:value.items||{},inbox:Array.isArray(value.inbox)?value.inbox:[]}}catch{return {items:{},inbox:[]}}};
  const emit=()=>window.dispatchEvent(new CustomEvent('teachertiles:reminderschange'));
  const write=data=>{localStorage.setItem(key(),JSON.stringify(data));emit()};
  function register(item,boardId){const data=read(),old=data.items[item.id];data.items[item.id]={...item,boardId:boardId||old?.boardId||'',firedAt:old?.dueAt===item.dueAt?old.firedAt||0:0,deleted:false};write(data)}
  function cancel(id){const data=read();if(data.items[id]){data.items[id].deleted=true;write(data)}}
  function cancelBoard(boardId){const data=read();for(const item of Object.values(data.items))if(item.boardId===boardId)item.deleted=true;write(data)}
  function dismiss(id){const data=read();data.inbox=data.inbox.filter(item=>item.id!==id);write(data)}
  function popup(item){
    let stack=document.querySelector('.reminder-toasts');if(!stack){stack=document.createElement('div');stack.className='reminder-toasts';stack.setAttribute('aria-label','Reminder alerts');document.body.append(stack)}
    if(stack.querySelector(`[data-reminder-id="${CSS.escape(item.id)}"]`))return;
    const card=document.createElement('section');card.className='reminder-toast';card.dataset.reminderId=item.id;card.setAttribute('role','alert');const tag=document.createElement('small');tag.textContent='REMINDER';const title=document.createElement('strong');title.textContent=item.text;const time=document.createElement('span');time.textContent=new Date(item.dueAt).toLocaleString();const close=document.createElement('button');close.type='button';close.className='reminder-dismiss';close.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 10 3 3 7-7"/></svg><span>Dismiss</span>';close.onclick=()=>card.remove();card.append(tag,title,time,close);stack.append(card);
  }
  let checking=false;
  async function tick(){
    if(checking)return;checking=true;const scope=key();
    try{
      const work=()=>{
        if(key()!==scope)return;
        const data=read(),due=Object.values(data.items).filter(item=>!item.deleted&&!item.firedAt&&Number.isFinite(item.dueAt)&&item.dueAt<=Date.now());if(!due.length)return;
        for(const item of due){item.firedAt=Date.now();if(item.inbox)data.inbox.unshift({...item})}
        data.inbox=data.inbox.slice(0,100);write(data);
        for(const item of due){
          if(item.popup)popup(item);
          if(item.desktop&&'Notification' in window&&Notification.permission==='granted'){
            try{const notice=new Notification('TeacherTiles reminder',{body:item.text,tag:'teachertiles-reminder-'+item.id});notice.onclick=()=>{window.focus();notice.close()}}catch{}
          }
        }
      };
      if(navigator.locks)await navigator.locks.request(scope,work);else work();
    }catch(error){console.warn('Could not deliver reminders',error)}finally{checking=false}
  }
  // Only the currently loaded board is reconciled; other boards keep their schedules.
  function reconcile(){
    const api=window.TeacherTilesBoard;if(!api)return;
    const boardId=api.activeBoardId||'',data=read(),found=new Map();
    const hasTile=[...document.querySelectorAll('.workspace .module')].some(m=>m.dataset.type==='reminders'||m._tileTabs?.items?.some(item=>item.type==='reminders'));
    if(!hasTile&&!Object.values(data.items).some(item=>item.boardId===boardId&&!item.deleted))return;
    const before=JSON.stringify(data);
    const visit=object=>{if(object.tabs){object.tabs.items.forEach(visit);return}if(object.type==='reminders')for(const item of object.special?.items||[])found.set(item.id,item)};
    for(const object of api.capture().objects||[])visit(object);
    for(const [id,item] of Object.entries(data.items))if(item.boardId===boardId&&!found.has(id))item.deleted=true;
    for(const item of found.values()){const old=data.items[item.id];data.items[item.id]={...item,boardId,firedAt:old?.dueAt===item.dueAt?old.firedAt||0:0,deleted:false}}
    if(JSON.stringify(data)!==before)write(data);tick();
  }
  let syncTimer;
  const scheduleSync=()=>{clearTimeout(syncTimer);syncTimer=setTimeout(reconcile,150)};
  window.addEventListener('teachertiles:boardchange',scheduleSync);window.addEventListener('teachertiles:boardloaded',scheduleSync);
  let lastScope=key();
  window.addEventListener('teachertiles:accountchange',()=>{if(lastScope!==key()){document.querySelector('.reminder-toasts')?.remove();lastScope=key()}emit();tick()});
  window.addEventListener('storage',e=>{if(e.key===key()){emit();tick()}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  setInterval(tick,1000);
  function setup(m){
    let items=[];
    const form=m.querySelector('.reminders-form'),text=form.querySelector('[name="text"]'),date=form.querySelector('[name="date"]'),desktop=form.querySelector('[name="desktop"]'),list=m.querySelector('.reminders-list'),status=m.querySelector('.reminders-status');
    const defaultDate=()=>{const d=new Date(Date.now()+3600000);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};date.value=defaultDate();
    const add=m.querySelector('.reminders-add');
    function compose(open){form.hidden=!open;m.classList.toggle('is-composing-reminder',open);add.setAttribute('aria-expanded',String(open));if(open){status.textContent='';if(new Date(date.value).getTime()<=Date.now())date.value=defaultDate();text.focus()}else add.focus({preventScroll:true})}
    add.onclick=()=>compose(form.hidden);m.querySelector('.reminders-cancel').onclick=()=>compose(false);form.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();compose(false)}});
    function render(){
      const stored=read();list.replaceChildren();

      for(const item of [...items].sort((a,b)=>a.dueAt-b.dueAt)){
        const row=document.createElement('article');row.className='reminder-row';const copy=document.createElement('div'),title=document.createElement('strong'),time=document.createElement('small');title.textContent=item.text;time.textContent=(stored.items[item.id]?.firedAt?'Delivered · ':'')+new Date(item.dueAt).toLocaleString();copy.append(title,time);
        const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Delete reminder: '+item.text);remove.onclick=()=>{items=items.filter(other=>other.id!==item.id);cancel(item.id);notifyBoardChanged('reminder-delete');render()};row.append(copy,remove);list.append(row);
      }
    }
    desktop.addEventListener('change',async()=>{
      if(!desktop.checked)return;
      if(!('Notification' in window)||!window.isSecureContext){desktop.checked=false;status.textContent='Desktop notifications require HTTPS and a supported browser.';return}
      let permission=Notification.permission;try{if(permission==='default')permission=await Notification.requestPermission()}catch{}
      if(permission!=='granted'){desktop.checked=false;status.textContent='Desktop notifications are blocked. Allow them in your browser’s site settings, or use the other options.'}else status.textContent='Desktop notifications enabled.';
    });
    form.addEventListener('submit',e=>{
      e.preventDefault();const dueAt=new Date(date.value).getTime(),channels={inbox:form.elements.inbox.checked,popup:form.elements.popup.checked,desktop:desktop.checked};
      if(!text.value.trim()||!Number.isFinite(dueAt)||dueAt<=Date.now()){status.textContent='Enter a reminder and a future date and time.';return}
      if(!Object.values(channels).some(Boolean)){status.textContent='Choose at least one notification option.';return}
      if(items.length>=100){status.textContent='This tile holds up to 100 reminders. Remove old reminders to add more.';return}
      const item={id:crypto.randomUUID?.()||('reminder-'+Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')),text:text.value.trim().slice(0,300),dueAt,...channels};
      try{register(item,window.TeacherTilesBoard?.activeBoardId);items.push(item);text.value='';status.textContent='Reminder scheduled.';notifyBoardChanged('reminder-add');render();compose(false)}catch{status.textContent='Could not save this reminder. Browser storage may be full.'}
    });
    list.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    const onChange=()=>render();window.addEventListener('teachertiles:reminderschange',onChange);
    m._boardGetState=()=>({version:1,items:items.map(item=>({...item}))});
    m._boardSetState=state=>{items=(Array.isArray(state?.items)?state.items:[]).filter(item=>typeof item.id==='string'&&Number.isFinite(item.dueAt)).slice(0,100).map(item=>({...item,text:String(item.text||'').slice(0,300)}));render();scheduleSync()};
    const cleanup=m._cleanup;m._cleanup=()=>{window.removeEventListener('teachertiles:reminderschange',onChange);cleanup?.()};render();
  }
  window.TeacherTilesReminders=Object.freeze({setup,tick,reconcile,cancelBoard,inbox:()=>read().inbox,dismiss});
})();

;
// Shared category → pack → variation navigation. Each catalog owns its art and entitlement rules.
window.createCollectionPicker=function({
  panel,groups,favoriteKey,owns,apply,crown,requestAccess,art,packCover,
  type,name,page,defaultId,active,defaultLabel,setupBoard,showPreview,stopPreview,random
}){
  const controls=window.TeacherTilesCollectionControls;
  const plural=name+'s',noun=name.toLowerCase(),choiceKey=type+'Choice';
  const packSize=group=>group.items.length+' '+(group.items.length===1?name:plural);
  const unlockLabel=type==='effect'?'Unlock Effect':'Unlock Pack';
  const colors={red:'#f16a6a',orange:'#ffad61',yellow:'#ffdc66',green:'#7ace91',blue:'#6aa9f9',purple:'#ae8dea',pink:'#f49cbd',neutral:'#dfd6c7',dark:'#384459'};
  const icons={shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5',star:'m12 2.7 3 6 6.6 1-4.8 4.6 1.1 6.6-5.9-3.1-5.9 3.1 1.1-6.6-4.8-4.6 6.6-1Z',clock:'M4 10a8.5 8.5 0 1 1 1 7M1 7l3 4 4-3M12 7v5l3 2',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7h-7zM14 14h7v7h-7z',pack:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',close:'M6 6l12 12M18 6 6 18',chev:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',back:'M20 12H4m7-7-7 7 7 7',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',sort:'M3 6h12M3 11h9M3 16h5m7 0 3 3 3-3m-3 3V7',check:'m4 12 5 5L20 6',play:'M7 4v16l13-8Z',filters:'M3 7h4m6 0h8M7 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM3 17h8m6 0h4m-10 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',image:'M3 5h18v14H3zm0 11 5-5 4 4 3-3 6 6M16 8h.01'};
  const ic=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  const all=groups.flatMap(group=>group.items);
  const galleryItems=type==='cursor'?all.filter(item=>item.id!==defaultId):all;
  const byId=new Map(all.map(item=>[item.id,item]));
  const organizer=window.TeacherTilesShelfCategories;
  const packChoices=groups.filter(g=>g.slug!=='default').map(g=>({id:g.slug,holiday:g.holiday}));
  const allSamples={
    theme:['aurora-borealis','stripes-sage','flowers-rose'],
    cursor:['blue','pixel-grape','toon-honey'],
    effect:['rainbow','lightning','purple-smoke']
  };
  function getCollections(){
    const rows=organizer.rows(type,packChoices);
    return [{id:'all',name:'All'},...rows].map(({id,name,packs})=>{
      const items=packs?all.filter(item=>packs.includes(item.group.slug)):galleryItems;
      // All keeps every pack in its results, but only year-round art on its cover.
      const pool=id==='all'?items.filter(item=>!item.group.holiday&&item.group.slug!=='default'):items;
      const ids=id==='all'?allSamples[type]:organizer.artwork(type,id).cover.split(' ');
      const samples=ids.map(k=>byId.get(k)).filter(item=>pool.includes(item));
      const firsts=[...new Set(pool.map(item=>item.group))].map(group=>group.items[0]);
      const cover=id==='all'?[...samples,...firsts.filter(item=>!samples.some(s=>s.group===item.group))].slice(0,3)
        :samples.length?samples:firsts.slice(0,3);
      return {id,name,items,cover};
    }).filter(section=>section.items.length);
  }
  let collections=getCollections();

  function element(tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(cls,label,action,icon){
    const el=element('button',cls);
    el.type='button';
    if(icon)el.innerHTML=ic(icon);
    el.append(label);
    el.onclick=action;
    return el;
  }
  function read(key){
    try{
      const ids=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(ids))return ids.filter(id=>typeof id==='string');
    }catch{}
    return [];
  }
  const recentKey=()=>'teacherTiles'+name.replaceAll(' ','')+'Recent:'+ (window.TeacherTilesAccount?.state?.userId||'guest');
  let favorites=new Set(read(favoriteKey));
  let view='browse',section=null,color='',kind='all',sort='organized',owned=false,selected=null;
  const canUse=item=>!item.product||owns(item.product);
  const current=()=>byId.get(active())||byId.get(defaultId);
  const isCurrent=item=>!random?.enabled()&&item===current();
  const recent=()=>read(recentKey()).map(id=>byId.get(id)).filter(Boolean);
  const root=element('div','cosmetic-browser '+type+'-picker');
  const placeholder=type==='effect'?'Search tile effects…':'Search '+plural.toLowerCase()+' and packs…';
  root.innerHTML='<div class="th-tools"><label class="th-search '+type+'-picker-search" >'+
    '<input type="search" autocomplete="off" aria-label="Search '+plural+'" placeholder="'+placeholder+'" ></label>'+
    '<button class="th-filter" type="button" aria-label="Filters" aria-expanded="false">'+ic('filters')+'</button></div>'+
    '<div class="th-filters" hidden><div class="th-row"><strong>Filters</strong><button type="button" class="th-link">Reset</button></div>'+
    '<div class="th-types"></div><label>Sort By<select><option value="organized">Suggested</option><option value="az">A–Z</option><option value="owned">Owned First</option></select></label>'+
    '<label>Owned Only<input type="checkbox"></label></div>'+
    '<nav class="th-tabs" aria-label="'+name+' Collections" ></nav><div class="th-results '+type+'-picker-results" ></div><footer></footer>';
  panel.append(root);
  const shop=button('th-shop th-shop-'+type,(type==='effect'?'Effect':name)+' Shop',()=>window.TeacherTilesShop.openPage(page),'shop');
  panel.closest('.asset-shelf__shell')?.querySelector('.asset-shelf__header')?.append(shop);
  const find=s=>root.querySelector(s);
  const results=find('.th-results'),search=find('input'),filter=find('.th-filter'),options=find('.th-filters');
  const tabs=find('.th-tabs'),footer=find('footer');
  const types=type==='theme'?[['all','All'],['animated','Animated'],['solid','Still'],['holiday','Holiday']]:[['all','All'],['standard','Standard'],['holiday','Holiday']];
  const randomLabel=random&&element('label','th-random','Random');
  const randomSwitch=random&&element('input','');
  if(random){
    randomSwitch.type='checkbox';
    randomSwitch.setAttribute('role','switch');
    randomSwitch.setAttribute('aria-label','Random owned tile effects');
    randomSwitch.onchange=()=>random.set(randomSwitch.checked);
    randomLabel.append(randomSwitch);
  }
  function choice(cls,label,action,pressed,icon){
    const el=button(cls,label,action,icon);
    el.setAttribute('aria-pressed',String(pressed));
    return el;
  }
  function setFilters(open){
    options.hidden=!open;
    filter.setAttribute('aria-expanded',String(open));
  }
  function resetFilters(){
    color='';kind='all';sort='organized';owned=false;
    options.querySelector('select').value=sort;
    options.querySelector('input').checked=false;
  }
  let effectFamily=null;
  let familyScroll=0;
  function openEffectFamily(group){
    if(!effectFamily)familyScroll=results.scrollTop;
    close();
    effectFamily=group;
    render(true);
    results.querySelector('.th-back')?.focus({preventScroll:true});
  }
  function leaveEffectFamily(){
    const group=effectFamily;
    effectFamily=null;
    render();
    results.scrollTop=familyScroll;
    results.querySelector('[data-pack-id="'+group.slug+'"]')?.focus({preventScroll:true});
  }
  function navigate(next,category=null){
    effectFamily=null;
    close();
    section=category;view=next;search.value='';
    resetFilters();render(true);
  }
  for(const [key,name,icon] of [['browse','Browse','grid'],['favorites','Favorites','star'],['recent','Recent','clock']]){
    const tab=button('',name,()=>navigate(key),icon);
    tab.dataset[type+'View']=key;tab.dataset.view=key;
    tabs.append(tab);
  }
  function typeButtons(){
    return types.map(([key,label])=>{
      const el=choice('',label,()=>{kind=key;render(true)},key===kind,key==='animated'?'play':'');
      el.dataset.category=key;
      return el;
    });
  }
  filter.onclick=()=>{if(selected){close();render()}setFilters(options.hidden)};
  options.querySelector('button').onclick=()=>{resetFilters();render(true)};
  options.querySelector('select').onchange=e=>{sort=e.target.value;render(true)};
  options.querySelector('input').onchange=e=>{owned=e.target.checked;render(true)};
  search.oninput=()=>{close();render(true)};
  search.onfocus=()=>setFilters(false);

  function star(item){
    const el=controls.favoriteButton(item.title,favorites.has(item.id),()=>{
      if(favorites.has(item.id))favorites.delete(item.id);
      else favorites.add(item.id);
      try{
        const value=JSON.stringify([...favorites]);
        if(window.TeacherTilesCollectionPreferences)window.TeacherTilesCollectionPreferences.write(favoriteKey,value);
        else localStorage.setItem(favoriteKey,value);
      }catch{}
      render();
    });
    el.dataset.favoriteId=item.id;
    return el;
  }
  function galleryCard(item){
    const pack=view==='browse'&&!effectFamily;
    const group=item.group;
    const cell=element('div','th-cell '+type+'-picker-cell');
    const card=button('th-card','',()=>pack&&type==='effect'?openEffectFamily(group):preview(item));
    const label=pack?'Open '+group.name+' '+noun+' pack':'Preview '+item.title;
    card.setAttribute('aria-label',label);
    if(pack)card.dataset.packId=group.slug;
    else card.dataset[choiceKey]=item.id;
    card.dataset.entitlement=item.product||'';
    card.setAttribute('aria-pressed',String(pack?!random?.enabled()&&group===current().group:isCurrent(item)));
    const picture=pack?packCover(item):art(item);
    if(group.animated){
      const play=element('span','th-play');
      play.innerHTML=ic('play');picture.append(play);
    }
    const copy=element('span','th-copy');
    const description=pack?packSize(group):item.label;
    if(!pack&&type==='effect')copy.append(element('strong','',item.title));
    else copy.append(element('strong','',group.name),element('small','',description||(group.animated?'Animated':'Still')));
    card.append(picture,copy);
    if(group.holiday&&type!=='theme'){
      const badge=element('span','holiday-badge th-holiday-badge','Holiday');
      badge.title=group.holiday[0].toUpperCase()+group.holiday.slice(1);
      card.append(badge);
    }
    if(!canUse(item)){
      const lock=element('span','theme-picker-lock');
      lock.innerHTML=ic('lock');lock.title=unlockLabel;card.append(lock);
      card.setAttribute('aria-label',label+' (Locked)');
    }else if(item.product)crown(card,item.product);
    cell.append(card);
    if(!pack)cell.append(star(item));
    return cell;
  }
  function heading(title,action,label){
    const row=element('div','th-row');
    row.append(element('h3','',title));
    if(action){
      const link=button('th-link',label,action);
      link.insertAdjacentHTML('beforeend',ic('chev'));row.append(link);
    }
    return row;
  }
  function home(){
    const history=recent().slice(0,3);
    const strip=element('section','th-history');
    strip.append(heading('Recently Used',history.length?()=>navigate('recent'):null,'See All'));
    const samples=element('div','th-samples');
    for(const item of history){
      const sample=button('',item.group.name,()=>preview(item));
      sample.title=item.title;sample.prepend(art(item));samples.append(sample);
    }
    strip.append(history.length?samples:element('p','',plural+' you apply will appear here.'));
    const grid=element('div','th-categories');
    for(const category of collections){
      const card=button('th-category','',()=>navigate('browse',category));
      card.dataset.category=category.id;
      const cover=element('span','th-cover');
      cover.append(...category.cover.map(art));
      const caption=element('span','th-caption',category.name);
      caption.append(element('small','',String(new Set(category.items.map(item=>item.group)).size)));
      card.append(cover,caption);grid.append(card);
    }
    results.append(strip,heading('Browse by Category',()=>navigate('browse',{name:'All '+plural,items:galleryItems}),'All '+plural),grid);
  }

  function gallery(terms){
    const showPacks=view==='browse'&&!effectFamily;
    const base=effectFamily?effectFamily.items:view==='recent'?recent():view==='favorites'?[...favorites].map(id=>byId.get(id)).filter(Boolean):section?.items||galleryItems;
    const matches=base.filter(item=>
      (!owned||canUse(item))&&terms.every(term=>item.text.includes(term))&&
      (kind==='all'||(kind==='animated'&&item.group.animated)||(kind==='solid'&&!item.group.animated)||(kind==='standard'&&!item.group.holiday)||(kind==='holiday'&&item.group.holiday)));
    const typeRow=element('div','th-types');
    typeRow.append(...typeButtons());
    const dots=element('div','th-colors');
    for(const [key,hex] of [['',''],...Object.entries(colors)]){
      const swatch=choice('th-color','',()=>{color=key;render(true)},key===color,key===color?'check':'');
      swatch.title=key?key[0].toUpperCase()+key.slice(1):'All Colors';
      swatch.setAttribute('aria-label',swatch.title);
      if(hex)swatch.style.background=hex;
      dots.append(swatch);
    }
    const filtered=matches.filter(item=>!color||item.color===color||item.colors?.includes(color));
    // Match variations first so a color search opens the pack on the right swatch.
    const packsByGroup=new Map();
    if(showPacks){
      const applied=current();
      // Prefer an exact color over a multicolor match, then the current or an owned option.
      const rank=item=>(color&&item.color===color?4:0)+(item===applied?2:0)+(canUse(item)?1:0);
      for(const item of filtered){
        const previous=packsByGroup.get(item.group);
        if(!previous||rank(item)>rank(previous))packsByGroup.set(item.group,item);
      }
    }
    const list=showPacks?[...packsByGroup.values()]:filtered;
    const name=effectFamily?effectFamily.name:view==='favorites'?'Favorites':view==='recent'?'Recent':section?.name||'All '+plural;
    const row=heading(name);
    if(view==='browse'){
      const back=button('th-back','',effectFamily?leaveEffectFamily:()=>navigate('browse'),'back');
      back.setAttribute('aria-label',effectFamily?'Back to Effect Groups':'Back to Categories');row.prepend(back);
    }
    if(view!=='favorites')row.append(element('small','',list.length+(showPacks?(list.length===1?' Pack':' Packs'):'')));
    row.append(button('th-link th-sort',options.querySelector('select').selectedOptions[0].textContent,
      ()=>{setFilters(true);options.querySelector('select').focus()},'sort'));
    results.append(typeRow,dots,row);
    const sortName=item=>showPacks?item.group.name:item.title;
    const az=(a,b)=>sortName(a).localeCompare(sortName(b),undefined,{numeric:true});
    if(sort==='az')list.sort(az);
    if(sort==='owned')list.sort((a,b)=>Number(canUse(b))-Number(canUse(a)));
    function grid(items){
      const grid=element('div','th-grid'+(view==='favorites'?' '+type+'-favorites-grid':''));
      grid.append(...items.map(galleryCard));results.append(grid);
    }
    if(!list.length){
      const empty=element('div','th-empty');
      if(!base.length)empty.textContent=view==='favorites'?'Star a '+noun+' to keep it here.':plural+' you apply will appear here.';
      else empty.append('No matching '+plural.toLowerCase()+'.',button('th-link','Clear Search and Filters',()=>{
        search.value='';resetFilters();render(true);
      }));
      results.append(empty);
    }else if(sort==='organized'&&(section?.id==='holidays'||kind==='holiday')&&view==='browse'){
      for(const holiday of new Set(list.map(item=>item.group.holiday))){
        results.append(element('h4','th-holiday',holiday?holiday[0].toUpperCase()+holiday.slice(1):'Other'));
        grid(list.filter(item=>item.group.holiday===holiday));
      }
    }else grid(list);
  }

  // Preview only. The live board changes on an explicit Apply.
  const fan=element('section','th-fan '+type+'-pack-details'+(type==='theme'?' theme-pack-fan':''));
  fan.hidden=true;footer.before(fan);
  const back=button('th-link','Back',()=>close(true),'back');
  const board=element('div','th-board'),swatches=element('div','th-swatches'),actions=element('div','th-actions');
  const packName=element('h3','');
  const header=element('header','th-row');header.append(back,packName);
  setupBoard?.(board);
  const related=element('div','th-related');
  fan.append(header,board,swatches,actions,related);
  let anchor=null;
  function preview(item){
    stopPreview?.();
    if(!selected)anchor=document.activeElement;
    selected=item;
    setFilters(false);
    results.hidden=true;fan.hidden=false;
    fan.after(footer);
    if(random)options.append(randomLabel);
    footer.classList.remove('th-default-banner');
    footer.querySelector('.th-pack-cover')?.remove();
    packName.textContent=type==='effect'?item.title:item.group.name;
    if(item.group.holiday&&type!=='theme'){
      const badge=element('span','holiday-badge','Holiday');
      packName.append(badge);
    }
    swatches.hidden=type==='effect';
    swatches.replaceChildren(...(swatches.hidden?[]:item.group.items).map(option=>{
      const el=choice('th-swatch','',()=>{selected=option;updatePreview()},option===item);
      el.dataset.variation=option.id;el.title=option.label||option.title;
      el.setAttribute('aria-label',el.title);el.append(art(option));
      return el;
    }));
    const category=section?.cover&&section.id!=='all'&&section.items.includes(item)?section:collections.find(c=>c.id!=='all'&&c.items.includes(item));
    const suggestions=category?.items.filter(t=>t.group!==item.group)||[];
    related.replaceChildren();
    if(type!=='effect'&&suggestions.length){
      related.append(heading('More in '+category.name));
      for(const group of new Set(suggestions.map(t=>t.group))){
        const row=button('th-pack','',()=>preview(group.items[0]));
        const text=element('span','',group.name);
        text.append(element('small','',packSize(group)+(group.animated?' · Animated':'')));
        row.append(art(group.items[0]),text);
        row.insertAdjacentHTML('beforeend',ic('chev'));related.append(row);
      }
    }
    updatePreview();fan.scrollTop=0;back.focus({preventScroll:true});
  }
  function updatePreview(){
    const item=selected;
    const focused=actions.querySelector('.cosmetic-favorite:focus');
    showPreview(board,item);
    for(const el of swatches.children){
      const option=byId.get(el.dataset.variation);
      el.setAttribute('aria-pressed',String(option===item));
      if(type!=='effect')continue;
      const locked=!canUse(option);
      const lock=el.querySelector('.th-swatch-lock');
      if(locked&&!lock){
        const badge=element('span','th-swatch-lock');badge.innerHTML=ic('lock');el.append(badge);
      }else if(!locked)lock?.remove();
      el.setAttribute('aria-label',el.title+(locked?' (Locked)':''));
    }
    const use=button('th-use',!canUse(item)?unlockLabel:isCurrent(item)?'Applied':'Apply '+(type==='effect'?'Effect':name),()=>{
      if(!canUse(item)){requestAccess(use);return}
      apply(item.id);
      if(isCurrent(item)){
        try{localStorage.setItem(recentKey(),JSON.stringify([item.id,...recent().map(t=>t.id).filter(id=>id!==item.id)].slice(0,18)))}catch{}
        if(type==='theme'){
          // Keep the pack, scroll position and selected swatch while the board updates.
          footer.querySelector('.th-art')?.replaceWith(art(item));
          footer.querySelector('strong').textContent=item.title;
          if(actions.querySelector('.th-use')===use)updatePreview();
        }
        else close(true);
      }
    });
    use.dataset.entitlement=item.product||'';
    use.disabled=isCurrent(item)&&canUse(item);
    const caption=element('strong','',item.label||item.group.name);
    if(!canUse(item)&&item.price)caption.append(element('small','th-price',item.price+' Coins'));
    actions.replaceChildren(star(item),caption,use);
    if(focused)actions.firstChild.focus({preventScroll:true});
  }
  function close(restore=false){
    setFilters(false);
    stopPreview?.();
    if(!selected)return;
    selected=null;fan.hidden=true;results.hidden=false;
    if(restore){
      const key=anchor?.dataset.packId?'packId':choiceKey;
      const id=anchor?.dataset[key];
      render();
      const target=anchor?.closest('.th-defaults')?footer.querySelector('button'):
        id&&[...results.querySelectorAll('.th-card')].find(card=>card.dataset[key]===id);
      (target||tabs.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
    }
    anchor=null;
  }
  function render(reset=false){
    if(selected){updatePreview();return}
    stopPreview?.();
    const focus=document.activeElement;
    const scroll=results.scrollTop;
    const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered=owned||kind!=='all'||color||sort!=='organized';
    filter.classList.toggle('is-active',!!filtered);
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view));
    options.querySelector('.th-types').replaceChildren(...typeButtons());
    results.replaceChildren();
    const browsing=!effectFamily&&!terms.length&&!section&&view==='browse'&&!filtered;
    if(browsing)home();
    else gallery(terms);
    const applied=current();
    const defaultItem=type==='theme'&&applied.group.slug==='default'?applied:byId.get(defaultId);
    const defaults=button('th-link th-defaults',defaultLabel,()=>{
      if(type==='theme'){preview(defaultItem);return}
      close();apply(defaultId);render();
    });
    if(browsing)results.before(footer);
    else fan.after(footer);
    footer.classList.toggle('th-default-banner',browsing);
    if(browsing)defaults.prepend(type==='theme'?packCover(defaultItem):art(defaultItem));
    defaults.insertAdjacentHTML('beforeend',ic('chev'));
    footer.replaceChildren(art(applied),element('strong','',random?.enabled()?'Random':applied.title),defaults);
    if(random){
      randomSwitch.checked=random.enabled();
      if(browsing)footer.append(randomLabel);
      else options.append(randomLabel);
    }
    results.scrollTop=reset?0:scroll;
    if(focus&&!focus.isConnected){
      const key=['packId',choiceKey,'favoriteId','category'].find(key=>focus.dataset[key]);
      const label=focus.getAttribute('aria-label');
      const target=[...root.querySelectorAll('button')].find(el=>el.offsetWidth&&
        (key?el.dataset[key]===focus.dataset[key]:label&&el.getAttribute('aria-label')===label));
      (target||tabs.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
    }
  }
  window.addEventListener('teachertiles:shelfcategories',event=>{
    if(event.detail!==type)return;
    collections=getCollections();
    if(section?.id)section=collections.find(c=>c.id===section.id)||null;
    refresh();
  });
  function refresh(){if(!panel.hidden)render()}
  document.addEventListener('pointerdown',event=>{
    if(!options.hidden&&!options.contains(event.target)&&!filter.contains(event.target))setFilters(false);
  });
  root.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    if(!options.hidden){setFilters(false);filter.focus()}
    else if(selected)close(true);
    else if(effectFamily)leaveEffectFamily();
    else if(!search.value&&(section||view!=='browse'))navigate('browse');
    else return;
    event.stopPropagation();event.preventDefault();
  });
  window.addEventListener('teachertiles:collectionpreferences',()=>{favorites=new Set(read(favoriteKey));refresh()});
  for(const event of ['teachertiles:accountchange','teachertiles:shopownershipchange','teachertiles:'+(type==='effect'?'tileeffect':type)+'change'])window.addEventListener(event,refresh);
  window.addEventListener('storage',e=>{if(e.key===favoriteKey||e.key===recentKey()){favorites=new Set(read(favoriteKey));refresh()}});
  return {refresh,render:refresh,close,open(){close();render();tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})}};
};

;
window.createThemePicker=function({panel,packs,usesDarkThemeUI,owns,entitlement,requestAccess,apply,crown}){
  panel.querySelector('.asset-shelf__scroll').hidden=true;
  const favoriteKey='teacherTilesThemeFavorites';
  // Match dominant artwork colors by variation ID, independent of pack order.
  const palette={
    neutral:'light gray pastels2-mint wood-spruce notebook-black cardboard-white metal-iron',
    dark:'dark menorah-window outdoor-christmas-tree falling-snow-midnight screensaver deep-cosmic-depths metal-dark-steel webbed-light webbed haunted-house outer-space rainy-window',
    blue:'menorah-window-day outdoor-christmas-tree-day falling-snow-blue frosted-ice drifting-dots-blue matrix-blue soap-bubbles aurora-glacier clouds stripes-blue deep-midnight-blue pastels2-aqua flowers-sky pastel-blue basic-blue polka-sky programmer-blue notebook-blue cardboard-blue metal-cobalt cosmos-milky-way beach-light beach outer-space-light frosted-window-light frosted-window underwater-ocean-light underwater-ocean rainy-window-light corkboard-blue',
    purple:'falling-snow-lavender frosted-lilac drifting-dots-lilac matrix-purple aurora-violet stripes-lilac deep-aurora-purple flowers-lilac pastel-lilac basic-indigo basic-violet polka-lavender cosmos-nebula haunted-house-light',
    green:'falling-snow-evergreen drifting-dots-mint matrix-green aurora-borealis stripes-sage flowers-sage pastel-green basic-green polka-mint programmer-green bamboo-green fireflies-light fireflies christmas-tree corkboard-green',
    pink:'frosted-rose drifting-dots-rose aurora-rose stripes-rose pastels2-blush flowers-rose polka-berry cardboard-rose',
    orange:'drifting-dots-apricot stripes-peach autumn-forest-light autumn-forest feast-light feast leaves-light leaves pastels2-peach pastels2-apricot basic-orange bamboo-brown wood-oak cardboard-kraft metal-copper cosmos-pulsar pumpkin-orange fireplace-light fireplace campfire-light campfire',
    red:'matrix-red pastel-red basic-red programmer-red wood-redwood wood-cherry notebook-red cosmos-red-dwarf christmas-tree-light corkboard-red',
    yellow:'stripes-gold flowers-buttercream pastel-yellow basic-yellow polka-sunshine programmer-yellow bamboo-yellow pumpkin-yellow corkboard-gold'
  };
  const colorMap=new Map(Object.entries(palette).flatMap(([color,ids])=>ids.split(' ').map(id=>[id,color])));
  const groups=packs.map(pack=>{
    const slug=pack.id.replace(/-theme-pack$/,'');
    const name=pack.querySelector('strong').textContent.trim().replace(/ Pack$/i,'');
    const fan=document.getElementById(pack.getAttribute('aria-controls'));
    const holiday=pack.dataset.holiday||'';
    const animated=!!fan.querySelector('.animated-theme-preview')&&slug!=='pumpkin';
    const group={slug,name,holiday,animated};
    const sources=[...fan.querySelectorAll('[data-theme-choice]')];
    group.items=sources.map(source=>{
      const id=source.dataset.themeChoice,raw=source.querySelector('strong').textContent.trim();
      const label=sources.length===1?'':id==='programmer-green'?'Green':raw.replace(/^(?:Pastels? II|Pastel|Basic|Programmer|Polka Dot|Deep|Corkboard|Pumpkin|Bamboo)\s+/i,'')
        .replace(/^.+ (Light|Dark)$/,'$1').replace(/ (Wood|Bamboo|Garden)$/i,'');
      const color=colorMap.get(id)||Object.keys(colors).find(key=>id.split('-').includes(key))||'neutral';
      const title=label?name+' — '+label:name;
      const text=[title,raw,id,holiday,color,animated?'animated':'still',holiday?'holiday':''].join(' ').toLowerCase();
      return {id,group,source,label,color,title,text,product:entitlement(source)};
    });
    return group;
  });
  function art(item){
    const el=document.createElement('span');
    el.className='th-art '+[...item.source.classList].filter(c=>c.startsWith('theme-card--')).join(' ');
    el.setAttribute('aria-hidden','true');
    const slug=item.group.slug;
    if(['default','pastel','pastels2','deep','basic'].includes(slug))el.classList.add('th-dots');
    if(slug==='basic'||slug==='bamboo')el.classList.add('board-preview-theme-'+item.id);
    else if(['wood','corkboard','cosmos','cardboard','metal'].includes(slug)){
      el.classList.add('th-material');
    }else if(!el.classList.contains('th-dots')&&slug!=='flowers'&&slug!=='programmer'){
      const preview=item.source.querySelector('.theme-card__preview');
      if(preview)el.append(preview.cloneNode(false));
    }
    if(slug==='corkboard')el.classList.add('th-pin');
    if(item.group.animated&&item.label==='Dark'&&item.group.items[0]!==item)el.classList.add('th-night');
    return el;
  }
  // Use the same variation artwork for the fanned pack cover and the swatches.
  function packCover(item){
    const cover=document.createElement('span');cover.className='th-pack-cover';
    const samples=[item,...item.group.items.filter(t=>t!==item).slice(0,2)];
    for(const sample of samples)cover.append(art(sample));
    return cover;
  }
  // A script-free document keeps the preview's body theme independent of the
  // current board. Only the display portions of the two templates are needed.
  function makeBoard(board){
    const frame=document.createElement('iframe');
    frame.tabIndex=-1;
    frame.title='Theme preview';
    frame.inert=true;
    board.append(frame);
    const doc=frame.contentDocument;
    const width=1092,height=560;
    frame.width=width;frame.height=height;
    function fit(){frame.style.transform='scale('+board.clientWidth/width+')'}
    new ResizeObserver(fit).observe(board);
    fit();
    for(const link of document.querySelectorAll('link[rel="stylesheet"][href]')){
      const path=link.getAttribute('href').split('?')[0];
      if(path==='styles.css'||path.startsWith('assets/themes/')||
        /^tiles\/shared\/(appearance|controls|skins|.*-themes)\.css$/.test(path)){
        doc.head.append(link.cloneNode(false));
      }
    }
    const canvas=doc.createElement('canvas');
    canvas.className='animated-board-backdrop';
    const workspace=doc.createElement('main');
    workspace.id='workspace';workspace.className='workspace';
    Object.assign(workspace.style,{width:'100%',height:'100%',overflow:'hidden'});
    doc.body.append(canvas,workspace);
    function sample(type,display,x,y){
      const tile=document.getElementById(type+'-template').content.firstElementChild.cloneNode(true);
      tile.replaceChildren(tile.querySelector(display));
      tile.style.left=x+'px';tile.style.top=y+'px';
      workspace.append(tile);
      return tile;
    }
    const clock=sample('clock','.clock-display',76,165);
    clock.style.setProperty('--clock-size','140px');
    clock.querySelector('.clock-main').textContent='9:15';
    clock.querySelector('.clock-period').textContent='AM';
    const timer=sample('timer','.timer-stage',646,55);
    timer.style.height='450px';
    timer.dataset.timerShape='circle';
    timer.classList.add('timer-paused');
    timer.querySelector('.timer-visual').style.setProperty('--timer-visual-size','302px');
    timer.querySelector('.timer-remaining').textContent='05:00';
    timer.querySelector('.timer-status').textContent='PAUSED';
    timer.querySelector('.shape-clip').id='sample-circle';
    timer.querySelector('.shape-foreign').setAttribute('clip-path','url(#sample-circle)');
    for(const path of timer.querySelectorAll('.timer-shape-svg path'))path.setAttribute('d',shapePaths.circle);
    timer.querySelector('.shape-fill').style.setProperty('--progress','120deg');
    return {doc,canvas,renderer:TeacherTilesThemePreview.create(canvas)};
  }

  let sampleBoard,selected,animation,revision=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stopPreview(){
    ++revision;
    cancelAnimationFrame(animation);
    selected=null;
  }
  function showPreview(board,item){
    if(selected===item)return;
    stopPreview();
    const {doc,canvas,renderer}=sampleBoard??=makeBoard(board);
    const dark=usesDarkThemeUI(item.id);
    doc.body.className=dark?'dark':'';
    if(!['light','dark'].includes(item.id))doc.body.classList.add('theme-'+item.id);
    doc.body.dataset.theme=item.id;
    doc.documentElement.style.colorScheme=dark?'dark':'light';
    const scene=renderer.sceneFor(item.id);
    canvas.hidden=true;
    selected=item;
    if(!scene)return;
    const version=revision,start=performance.now();
    let last=0;
    function draw(now){
      if(version!==revision)return;
      if(!last||now-last>=40){
        renderer.render(scene,720,369,(now-start)/1000);
        canvas.hidden=false;
        last=now;
      }
      if(!reduced.matches)animation=requestAnimationFrame(draw);
    }
    renderer.prepare(scene).then(()=>draw(performance.now())).catch(()=>{
      if(version===revision)draw(performance.now());
    });
  }
  reduced.addEventListener('change',()=>{
    if(!selected)return;
    const item=selected;
    stopPreview();
    showPreview(panel.querySelector('.th-board'),item);
  });

  return window.createCollectionPicker({
    panel,groups,favoriteKey,owns,apply,crown,requestAccess,art,packCover,
    type:'theme',name:'Theme',page:'themes',defaultId:'light',active:()=>document.body.dataset.theme,
    defaultLabel:'Default Themes',
    showPreview,stopPreview
  });
};

;
(()=>{'use strict';
function setup(m){
  const canvas=m.querySelector('.nm-canvas'),paint=canvas.getContext('2d'),button=m.querySelector('.noise-start'),status=m.querySelector('.nm-status'),value=m.querySelector('.nm-value'),range=m.querySelector('.noise-range'),sensitivity=m.querySelector('.noise-sensitivity'),view=m.querySelector('.noise-view-select');
  let stream=null,context=null,analyser=null,frame=0,active=false,pending=false,disposed=false,generation=0,level=0,peak=0,width=300,height=180,lastLabel=0;const samples=new Uint8Array(1024),history=Array(64).fill(0);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function draw(){
    paint.clearRect(0,0,width,height);const color=level>=Number(range.value)?'#dc8b75':getComputedStyle(m).getPropertyValue('--meter-color').trim()||'#72aaa4',quiet=getComputedStyle(m).getPropertyValue('--module-text').trim()||'#23343b';
    if(view.value==='single'){
      const inset=Math.min(12,width*.06),bar=Math.max(1,width-inset*2),x=inset,h=Math.max(1,height-8),y=4,radius=Math.min(24,bar/2,h/2);paint.fillStyle=quiet;paint.globalAlpha=.08;paint.beginPath();paint.roundRect(x,y,bar,h,radius);paint.fill();paint.globalAlpha=1;paint.save();paint.beginPath();paint.roundRect(x,y,bar,h,radius);paint.clip();const gradient=paint.createLinearGradient(0,y+h,0,y);gradient.addColorStop(0,color);gradient.addColorStop(1,color+'99');paint.fillStyle=gradient;paint.fillRect(x,y+h*(1-level/100),bar,h*level/100);paint.restore();const marker=y+h*(1-Number(range.value)/100);paint.strokeStyle=color;paint.setLineDash([4,3]);paint.beginPath();paint.moveTo(0,marker);paint.lineTo(width,marker);paint.stroke();paint.setLineDash([]);
    }else if(view.value==='waveform'){
      paint.beginPath();history.forEach((v,i)=>{const x=i/(history.length-1)*width,y=height*.76-v/100*height*.6;i?paint.lineTo(x,y):paint.moveTo(x,y)});paint.lineTo(width,height);paint.lineTo(0,height);paint.closePath();const fill=paint.createLinearGradient(0,0,0,height);fill.addColorStop(0,color+'77');fill.addColorStop(1,color+'00');paint.fillStyle=fill;paint.fill();paint.beginPath();history.forEach((v,i)=>{const x=i/(history.length-1)*width,y=height*.76-v/100*height*.6;i?paint.lineTo(x,y):paint.moveTo(x,y)});paint.strokeStyle=color;paint.lineWidth=3;paint.lineJoin='round';paint.stroke();
    }else{

      const vertical=view.value==='vertical',count=vertical?32:28,gap=Math.min(4,width/(count*3)),barWidth=(width-gap*(count-1))/count;
      const top=vertical?height*.1:8,h=vertical?height*.8:Math.max(1,height-38);
      for(let i=0;i<count;i++){const x=i*(barWidth+gap);paint.globalAlpha=.08;paint.fillStyle=quiet;paint.beginPath();paint.roundRect(x,top,barWidth,h,Math.min(3,barWidth/2));paint.fill();paint.globalAlpha=1;paint.fillStyle=color;
        const strength=vertical?level/100:clamp(level/100*count-i,0,1);if(strength>0){const filled=vertical?h*strength:h;paint.beginPath();paint.roundRect(x,vertical?top+h-filled:top,vertical?barWidth:barWidth*strength,filled,Math.min(3,barWidth*strength/2,filled/2));paint.fill()}}
      paint.globalAlpha=1;paint.strokeStyle=color;paint.lineWidth=1.5;paint.setLineDash([4,4]);paint.beginPath();
      if(vertical){const y=top+h*(1-Number(range.value)/100);paint.moveTo(0,y);paint.lineTo(width,y)}else{const x=clamp(Number(range.value)/100*width,1,width-1);paint.moveTo(x,top-8);paint.lineTo(x,top+h+8)}paint.stroke();paint.setLineDash([]);
      if(!vertical){paint.fillStyle=quiet;paint.globalAlpha=.45;paint.font='10px Inter, sans-serif';for(let i=0;i<=4;i++){paint.textAlign=i===0?'left':i===4?'right':'center';paint.fillText(String(i*25),i*width/4,Math.min(height-2,top+h+25))}if(active){paint.globalAlpha=.8;paint.fillStyle=color;paint.fillRect(clamp(peak/100*width,0,width-2),top,2,h)}paint.globalAlpha=1}

    }
  }
  function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);width=Math.max(1,r.width);height=Math.max(1,r.height);canvas.width=width*dpr;canvas.height=height*dpr;paint.setTransform(dpr,0,0,dpr,0,0);draw()}
  const color=m.querySelector('.nm-color');color.value=m.dataset.meter||'green';color.addEventListener('change',()=>{m.dataset.meter=color.value;draw();notifyBoardChanged('noise-color')});

  view.closest('label').hidden=true;color.closest('label').hidden=true;
  const controls=document.createElement('div');controls.className='nm-drawer-controls';m.append(controls);
  const drawer=document.createElement('div');drawer.className='timer-shape-shelf nm-drawer';drawer.setAttribute('popover','manual');drawer.setAttribute('role','group');document.body.append(drawer);let drawerFrame=0,drawerAnchor=null;
  const icons={single:'<rect x="9" y="2" width="6" height="20" rx="3"/>',horizontal:'<path d="M3 7h3v10H3zm5 0h3v10H8zm5 0h3v10h-3zm5 0h3v10h-3z"/>',vertical:'<path d="M4 15h3v6H4zm6-6h3v12h-3zm6-6h3v18h-3z"/>',waveform:'<path d="M2 13c4-14 5 14 10 0s6 9 10-3" fill="none" stroke="currentColor" stroke-width="2"/>'};
  const closeDrawer=()=>{drawer.hidePopover();cancelAnimationFrame(drawerFrame);controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded','false'));drawerAnchor=null};
  const positionDrawer=()=>{if(!m.isConnected||!drawerAnchor){closeDrawer();return}const r=drawerAnchor.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(r.left+r.width/2-drawer.offsetWidth/2,innerWidth-drawer.offsetWidth-8))+'px';drawer.style.top=Math.max(8,Math.min(r.top-drawer.offsetHeight-8,innerHeight-drawer.offsetHeight-8))+'px';drawerFrame=requestAnimationFrame(positionDrawer)};
  for(const [kind,title,select] of [['display','Choose noise display',view],['color','Choose noise color',color]]){const toggle=document.createElement('button');toggle.type='button';toggle.className='custom-icon nm-'+kind+'-toggle';toggle.title=title;toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-expanded','false');toggle.innerHTML=kind==='display'?'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons.horizontal+'</svg>':'<i class="nm-color-dot" aria-hidden="true"></i>';controls.append(toggle);
    toggle.onclick=()=>{if(drawerAnchor===toggle){closeDrawer();return}closeDrawer();drawerAnchor=toggle;drawer.replaceChildren();drawer.setAttribute('aria-label',title);for(const option of select.options){const choice=document.createElement('button');choice.type='button';choice.setAttribute('aria-pressed',String(option.value===select.value));if(kind==='display')choice.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[option.value]+'</svg>';else{const swatch=document.createElement('i');swatch.className='timer-shelf-swatch';swatch.style.background={green:'#72aaa4',blue:'#789fbf',amber:'#caa367',rose:'#cb8d9c',purple:'#a398c4'}[option.value];choice.append(swatch)}const label=document.createElement('span');label.textContent=option.textContent;choice.append(label);choice.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));notifyBoardChanged('noise-'+kind);closeDrawer();toggle.blur()};drawer.append(choice)}(document.fullscreenElement===m?m:document.body).append(drawer);drawer.showPopover();toggle.setAttribute('aria-expanded','true');positionDrawer()};
  }
  const outsideDrawer=e=>{if(!drawer.contains(e.target)&&!controls.contains(e.target))closeDrawer()};const escapeDrawer=e=>{if(e.key==='Escape'&&drawerAnchor){const anchor=drawerAnchor;closeDrawer();anchor.focus();e.stopPropagation()}};document.addEventListener('pointerdown',outsideDrawer,true);document.addEventListener('keydown',escapeDrawer,true);

  const observer=new ResizeObserver(resize);observer.observe(canvas);
  let lastView=view.value,wideSize=null;
  function settings(){if(view.value!==lastView){if(view.value==='single'){wideSize={width:m.style.width||m.offsetWidth+'px',height:m.style.height||m.offsetHeight+'px'};m.style.width='280px';m.style.height='420px'}else if(lastView==='single'&&wideSize){m.style.width=wideSize.width;m.style.height=wideSize.height}lastView=view.value}
color.value=m.dataset.meter||'green';m.dataset.noiseView=view.value;m.querySelector('.noise-threshold-value').textContent=range.value+'%';m.querySelector('.noise-sensitivity-value').textContent=sensitivity.value+'%';draw()}
  for(const input of [range,sensitivity,view])input.addEventListener('input',settings);view.addEventListener('change',settings);
  function stop(){generation++;pending=false;active=false;cancelAnimationFrame(frame);frame=0;stream?.getTracks().forEach(track=>track.stop());stream=null;if(context)context.close().catch(()=>{});context=analyser=null;level=peak=0;history.fill(0);value.textContent='—';status.textContent='Microphone off';button.textContent='Enable microphone';button.disabled=false;m.classList.remove('nm-live','is-loud');draw()}
  function loop(now){if(!active||!m.isConnected){if(active)stop();return}analyser.getByteTimeDomainData(samples);let sum=0;for(const sample of samples)sum+=((sample-128)/128)**2;const rms=Math.sqrt(sum/samples.length),raw=clamp((20*Math.log10(rms||.00001)+60)/60*Number(sensitivity.value),0,100);level+=(raw-level)*.16;peak=Math.max(level,peak-.12);history.push(level);history.shift();const loud=level>=Number(range.value);
    window.TeacherTilesQuietSample?.(m, 'microphone', context, stream, !loud);
    m.classList.toggle('is-loud',loud);if(now-lastLabel>120){value.textContent=Math.round(level)+'%';status.textContent=loud?'Time to lower our voices':level<25?'A calm room':'Listening to the room';lastLabel=now}draw();frame=requestAnimationFrame(loop)}
  button.onclick=async()=>{if(active||pending){stop();return}pending=true;const ticket=++generation;button.disabled=true;status.textContent='Waiting for microphone…';let requested=null;try{requested=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});if(disposed||ticket!==generation||!m.isConnected){requested.getTracks().forEach(t=>t.stop());return}stream=requested;context=new(window.AudioContext||window.webkitAudioContext)();await context.resume();if(disposed||ticket!==generation)return;analyser=context.createAnalyser();analyser.fftSize=2048;context.createMediaStreamSource(stream).connect(analyser);active=true;pending=false;button.disabled=false;button.textContent='Pause listening';m.classList.add('nm-live');frame=requestAnimationFrame(loop)}catch{requested?.getTracks().forEach(t=>t.stop());if(ticket!==generation)return;stop();status.textContent='Microphone unavailable. Check your browser permission.'}};
  const visibility=()=>{if(document.hidden)stop()};document.addEventListener('visibilitychange',visibility);
  m._boardGetState=()=>({version:1,threshold:Number(range.value),sensitivity:Number(sensitivity.value),view:view.value,wideSize});m._boardSetState=state=>{lastView=state?.view||view.value;wideSize=state?.wideSize||null;if(state?.threshold!==undefined)range.value=clamp(Number(state.threshold)||70,10,100);if(state?.sensitivity!==undefined)sensitivity.value=clamp(Number(state.sensitivity)||100,50,200);if(['horizontal','vertical','waveform','single'].includes(state?.view))view.value=state.view;settings()};
  const prior=m._deactivate;m._deactivate=()=>{closeDrawer();stop();prior?.()};const cleanup=m._cleanup;m._cleanup=()=>{disposed=true;closeDrawer();drawer.remove();document.removeEventListener('pointerdown',outsideDrawer,true);document.removeEventListener('keydown',escapeDrawer,true);stop();observer.disconnect();document.removeEventListener('visibilitychange',visibility);cleanup?.()};settings();resize();
}
window.TeacherTilesNoiseMeter=Object.freeze({setup});})();

;
/* A deformable 3D lattice, with perspective rendering and surface picking. */
(()=>{'use strict';
function setup(m){
 const canvas=m.querySelector('.squishy-canvas'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl){const message=document.createElement('p');message.textContent='3D Squishy needs WebGL enabled in your browser.';canvas.replaceWith(message);return;}
 const N=5,nodes=[],links=[],tris=[],idx=(x,y,z)=>x+N*y+N*N*z;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const raw=[x,y,z].map(v=>(v/(N-1)*2-1)*.9),core=raw.map(v=>Math.max(-.68,Math.min(.68,v))),delta=raw.map((v,i)=>v-core[i]),len=Math.hypot(...delta)||1,r=core.map((v,i)=>v+delta[i]/len*.22);nodes.push({r,p:[...r],old:[...r]});}
 for(let a=0;a<nodes.length;a++)for(let b=a+1;b<nodes.length;b++){const d=Math.hypot(...nodes[a].r.map((v,i)=>v-nodes[b].r[i]));if(d<.83)links.push([a,b,d]);}
 for(let axis=0;axis<3;axis++)for(const side of [0,N-1])for(let i=0;i<N-1;i++)for(let j=0;j<N-1;j++){const at=(a,b)=>{const c=[];c[axis]=side;c[(axis+1)%3]=a;c[(axis+2)%3]=b;return idx(...c)};let q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];if(side===0)q=q.reverse();tris.push([q[0],q[1],q[2]],[q[0],q[2],q[3]]);}
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 n;varying vec3 normal;varying vec3 pos;uniform float aspect;void main(){normal=n;pos=p;float z=6.0-p.z;gl_Position=vec4(p.x*2.6/aspect,p.y*2.6,(z-0.1)*1.01-0.202,z);}');
 const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 normal;varying vec3 pos;void main(){vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;vec3 light=normalize(vec3(-.5,.85,1.4));vec3 view=normalize(vec3(0.,0.,6.)-pos);float diffuse=max(dot(n,light),0.);float spec=pow(max(dot(n,normalize(light+view)),0.),65.);float rim=pow(1.-abs(dot(n,view)),3.);vec3 col=mix(vec3(.015,.48,.57),vec3(.20,.84,.83),diffuse);col+=vec3(.72,.94,.92)*spec*.8+vec3(.25,.48,.44)*rim*.35;col+=vec3(.25,.65,.64)*pow(max(dot(n,normalize(vec3(.7,.6,1.))),0.),12.)*.18;gl_FragColor=vec4(col,.76+rim*.12);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,offset] of [['p',0],['n',12]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);}gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 let yaw=.65,pitch=.35,frame=0,disposed=false,last=0,accumulator=0,grab=-1,grabDepth=0,rotating=false,previous=null,target=null,quiet=0;
 const turn=v=>{const x=v[0]*Math.cos(yaw)+v[2]*Math.sin(yaw),z=-v[0]*Math.sin(yaw)+v[2]*Math.cos(yaw);return[x,v[1]*Math.cos(pitch)-z*Math.sin(pitch),v[1]*Math.sin(pitch)+z*Math.cos(pitch)];};
 const unturn=v=>{const y=v[1]*Math.cos(pitch)+v[2]*Math.sin(pitch),z=-v[1]*Math.sin(pitch)+v[2]*Math.cos(pitch);return[v[0]*Math.cos(yaw)-z*Math.sin(yaw),y,v[0]*Math.sin(yaw)+z*Math.cos(yaw)];};
 function draw(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(gl.getUniformLocation(program,'aspect'),w/h);
 const normals=nodes.map(()=>[0,0,0]);for(const [a,b,c] of tris){const u=nodes[b].p.map((v,i)=>v-nodes[a].p[i]),v=nodes[c].p.map((v,i)=>v-nodes[a].p[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const k of [a,b,c])for(let i=0;i<3;i++)normals[k][i]+=n[i];}const data=[];for(const face of tris)for(const id of face)data.push(...turn(nodes[id].p),...turn(normals[id]));gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/6);
 }
 function step(){const before=nodes.map(n=>[...n.p]);let energy=0;const center=[0,0,0];for(const n of nodes)for(let i=0;i<3;i++)center[i]+=n.p[i]/nodes.length;
 for(const n of nodes){for(let i=0;i<3;i++){const velocity=(n.p[i]-n.old[i])*.975;n.old[i]=n.p[i];n.p[i]+=velocity+(center[i]+n.r[i]-n.p[i])*.022+(i===1?-.0015:0);energy+=velocity*velocity;}}
 for(let pass=0;pass<5;pass++){for(const [a,b,rest] of links){const u=nodes[a].p,v=nodes[b].p,d=u.map((x,i)=>v[i]-x),length=Math.hypot(...d)||1,c=(length-rest)/length*.28;for(let i=0;i<3;i++){u[i]+=d[i]*c;v[i]-=d[i]*c;}}
 if(grab>=0&&target){const n=nodes[grab];for(let i=0;i<3;i++)n.p[i]+=(target[i]-n.p[i])*.55;}
 for(const n of nodes){if(n.p[1]<-1.18){n.p[1]=-1.18;n.old[1]=n.p[1]-(n.old[1]-n.p[1])*.22;n.old[0]+=(n.p[0]-n.old[0])*.3;n.old[2]+=(n.p[2]-n.old[2])*.3;}n.p[0]=Math.max(-1.9,Math.min(1.9,n.p[0]));n.p[1]=Math.min(1.85,n.p[1]);n.p[2]=Math.max(-1.7,Math.min(1.7,n.p[2]));}}
 return nodes.reduce((total,n,k)=>total+n.p.reduce((sum,v,i)=>sum+(v-before[k][i])**2,0),0);}
 function tick(now){frame=0;if(disposed||document.hidden||!m.isConnected)return;accumulator+=Math.min(.05,(now-last)/1000||1/60);last=now;let energy=0;while(accumulator>=1/120){energy=step();accumulator-=1/120;}draw();quiet=energy<.00003&&grab<0?quiet+1:0;if(quiet<90||grab>=0)frame=requestAnimationFrame(tick);}
 function wake(){quiet=0;if(!frame&&!disposed){last=performance.now();frame=requestAnimationFrame(tick);}}
 const point=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2,r.width/r.height];};
 canvas.title='Drag to stretch and toss · Shift-drag or drag empty space to rotate';
 canvas.setAttribute('aria-label','3D gel cube. Drag the cube to stretch and throw. Drag empty space or Shift-drag to rotate. Arrow keys rotate; Enter squishes.');
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.button!==2)return;e.preventDefault();e.stopPropagation();canvas.setPointerCapture(e.pointerId);const [x,y,aspect]=point(e);let selected=-1,depth=-Infinity;const projected=nodes.map(n=>{const p=turn(n.p),z=6-p[2];return[p[0]*2.6/aspect/z,p[1]*2.6/z,p[2]]});for(const face of tris){const [a,b,c]=face.map(i=>projected[i]),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-8)continue;const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,w=1-u-v,z=u*a[2]+v*b[2]+w*c[2];if(u>=0&&v>=0&&w>=0&&z>depth){depth=z;selected=face[[u,v,w].indexOf(Math.max(u,v,w))];}}rotating=e.shiftKey||e.button===2||selected<0;previous=[e.clientX,e.clientY];grab=rotating?-1:selected;if(grab>=0){m._playSquish?.();target=[...nodes[grab].p];grabDepth=turn(target)[2];}wake();});
 canvas.addEventListener('pointermove',e=>{if(!previous)return;e.preventDefault();if(rotating){yaw+=(e.clientX-previous[0])*.012;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.clientY-previous[1])*.012));draw();}else if(grab>=0){const [x,y,aspect]=point(e),z=grabDepth;target=unturn([x*(6-z)*aspect/2.6,y*(6-z)/2.6,z]).map(v=>Math.max(-2,Math.min(2,v)));}previous=[e.clientX,e.clientY];wake();});
 const release=()=>{grab=-1;previous=null;target=null;rotating=false;wake();};for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='Enter'){if(e.repeat)return;m._playSquish?.();for(const n of nodes){n.p[1]*=.65;n.p[0]*=1.15;}}else if(e.key==='ArrowLeft')yaw-=.15;else if(e.key==='ArrowRight')yaw+=.15;else pitch+=e.key==='ArrowUp'?-.15:.15;wake();}});
 const resize=new ResizeObserver(draw);resize.observe(canvas);const stop=()=>{cancelAnimationFrame(frame);frame=0;grab=-1;previous=null;target=null;};const visibility=()=>{if(document.hidden)stop();else wake();};document.addEventListener('visibilitychange',visibility);
 m._resetSquishy=()=>{stop();yaw=.65;pitch=.35;accumulator=0;for(const n of nodes){n.p=[...n.r];n.old=[...n.r];}wake();notifyBoardChanged('squishy-reset')};
 m._boardGetState=()=>({version:2,yaw,pitch});m._boardSetState=s=>{yaw=Number.isFinite(s?.yaw)?s.yaw:.65;pitch=Number.isFinite(s?.pitch)?Math.max(-1.2,Math.min(1.2,s.pitch)):.35;wake();};const oldDeactivate=m._deactivate,oldCleanup=m._cleanup;m._deactivate=()=>{stop();oldDeactivate?.();};m._cleanup=()=>{disposed=true;stop();resize.disconnect();document.removeEventListener('visibilitychange',visibility);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);oldCleanup?.();};wake();
}
window.TeacherTilesSquishy3D={setup};})();

;
(()=>{'use strict';
function sound(m){
 const audio=new Audio('assets/ui/squishy-press.wav');audio.preload='auto';
 const api=window.TeacherTilesTileAudio;
 const stop=()=>{audio.pause();audio.currentTime=0};
 const volume=()=>{const level=api?.level(m)??1;api?.mediaVolume(audio,level*.28);if(level<=0)stop();return level};
 m._playSquish=()=>{if(!m.isConnected||document.hidden||volume()<=0)return;audio.currentTime=0;audio.play().catch(()=>{})};
 const visibility=()=>{if(document.hidden)stop()};
 m.addEventListener('teachertiles:tileaudiochange',volume);document.addEventListener('visibilitychange',visibility);
 const deactivate=m._deactivate,cleanup=m._cleanup;
 m._deactivate=()=>{stop();deactivate?.()};
 m._cleanup=()=>{stop();api?.release(audio);audio.removeAttribute('src');audio.load();m._playSquish=()=>{};m.removeEventListener('teachertiles:tileaudiochange',volume);document.removeEventListener('visibilitychange',visibility);cleanup?.()};
}
function controls(m){
 sound(m);
 const colors={default:['Default',0,'#52d1d8'],ocean:['Ocean',30,'#63a2e6'],lavender:['Lavender',85,'#ad83de'],rose:['Rose',145,'#e585b3'],amber:['Amber',205,'#eab35e'],lime:['Lime',280,'#8fca78']};
 const bar=document.createElement('div');bar.className='squishy-controls';const toggle=document.createElement('button');toggle.type='button';toggle.className='squishy-color-toggle';toggle.setAttribute('aria-label','Squishy color');toggle.setAttribute('aria-expanded','false');toggle.innerHTML='<i></i><span aria-hidden="true">+</span>';bar.append(toggle);
 if(m._resetSquishy){const reset=document.createElement('button');reset.type='button';reset.textContent='Reset';reset.className='squishy-reset';reset.onclick=()=>m._resetSquishy();bar.append(reset);}m.append(bar);
 const drawer=document.createElement('div');drawer.className='squishy-color-drawer';drawer.setAttribute('popover','manual');drawer.setAttribute('role','group');drawer.setAttribute('aria-label','Squishy colors');m.append(drawer);
 const setColor=value=>{const key=colors[value]?value:'default';m.dataset.squishyColor=key;m.style.setProperty('--squishy-hue',colors[key][1]+'deg');toggle.style.setProperty('--swatch',colors[key][2]);drawer.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===key)));};
 const close=()=>{if(drawer.matches(':popover-open'))drawer.hidePopover();toggle.setAttribute('aria-expanded','false');};
 for(const [key,[label,hue,color]] of Object.entries(colors)){const button=document.createElement('button');button.type='button';button.dataset.color=key;button.innerHTML='<i style="background:'+color+'"></i><span>'+label+'</span>';button.onclick=()=>{setColor(key);close();notifyBoardChanged('squishy-color')};drawer.append(button);}
 toggle.onclick=()=>{if(drawer.matches(':popover-open')){close();return;}drawer.showPopover();const r=toggle.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(innerWidth-drawer.offsetWidth-8,r.left))+'px';drawer.style.top=Math.max(8,r.top-drawer.offsetHeight-8)+'px';toggle.setAttribute('aria-expanded','true');};
 const leave=e=>{if(e.relatedTarget instanceof Node&&m.contains(e.relatedTarget))return;close();if(bar.contains(document.activeElement)&&!document.activeElement.matches(':focus-visible'))document.activeElement.blur()};m.addEventListener('pointerleave',leave);
 const outside=e=>{if(!drawer.contains(e.target)&&!toggle.contains(e.target))close()};const keyboard=e=>{if(e.key==='Escape')close()};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);
 const get=m._boardGetState,set=m._boardSetState,cleanup=m._cleanup,deactivate=m._deactivate;m._boardGetState=()=>({...get?.(),color:m.dataset.squishyColor});m._boardSetState=state=>{set?.(state);setColor(state?.color||m.dataset.squishyColor)};m._deactivate=()=>{close();deactivate?.()};m._cleanup=()=>{close();m.removeEventListener('pointerleave',leave);document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard);cleanup?.()};setColor(m.dataset.squishyColor);
}
function setup(m){
if(m.dataset.tileSkin==='squishy-gel-cube'){window.TeacherTilesSquishy3D.setup(m);controls(m);return;}

const canvas=m.querySelector('.squishy-canvas'),ctx=canvas.getContext('2d');let frame=0,held=false,disposed=false,last=0,pointer={x:160,y:170},origin={x:160,y:170},releaseTimer=0;const points=Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2,x=160+108*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.4,y=171+95*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.4;return {x,y,bx:x,by:y,vx:0,vy:0}});
function contour(){ctx.beginPath();const prev=points.at(-1),first=points[0];ctx.moveTo((prev.x+first.x)/2,(prev.y+first.y)/2);for(let i=0;i<points.length;i++){const p=points[i],next=points[(i+1)%points.length];ctx.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2)}ctx.closePath()}
function draw(){ctx.clearRect(0,0,320,330);const spread=held?1.12:1;const shadow=ctx.createRadialGradient(163,279,4,163,279,110);shadow.addColorStop(0,'#1c688b22');shadow.addColorStop(1,'#1c688b00');ctx.fillStyle=shadow;ctx.save();ctx.translate(163,279);ctx.scale(spread,.18);ctx.beginPath();ctx.arc(0,0,110,0,Math.PI*2);ctx.restore();ctx.fill();
contour();ctx.save();ctx.clip();const gel=ctx.createLinearGradient(50,80,260,270);gel.addColorStop(0,'#00aac4');gel.addColorStop(.25,'#51d0dd');gel.addColorStop(.55,'#9ee3e8');gel.addColorStop(.82,'#00b8d2');gel.addColorStop(1,'#008bad');ctx.fillStyle=gel;ctx.fillRect(0,0,320,330);
const center=points.reduce((a,p)=>({x:a.x+p.x/points.length,y:a.y+p.y/points.length}),{x:0,y:0});const glow=ctx.createRadialGradient(center.x-19,center.y-37,10,center.x,center.y,121);glow.addColorStop(0,'#e5ffffbb');glow.addColorStop(.65,'#d1ffff35');glow.addColorStop(1,'#00a4c833');ctx.fillStyle=glow;ctx.fillRect(0,0,320,330);
ctx.strokeStyle='#d9ffff77';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(points[28].x+12,points[28].y+18);ctx.quadraticCurveTo(140+(center.x-160),90+(center.y-171),points[39].x-12,points[39].y+18);ctx.stroke();ctx.strokeStyle='#007fa522';ctx.lineWidth=17;ctx.beginPath();ctx.moveTo(points[2].x-15,points[2].y);ctx.quadraticCurveTo(265,250,points[11].x,points[11].y-9);ctx.stroke();const glint=ctx.createRadialGradient(center.x-38,center.y-47,0,center.x-38,center.y-47,22);glint.addColorStop(0,'#ffffffaa');glint.addColorStop(1,'#ffffff00');ctx.fillStyle=glint;ctx.fillRect(0,0,320,330);ctx.restore();contour();ctx.lineWidth=1.5;ctx.strokeStyle='#9ee8ef99';ctx.stroke()}
function tick(now){frame=0;if(disposed||!m.isConnected)return;const dt=Math.min(2,Math.max(.3,(now-last)/16.67||1));last=now;let energy=0;for(const p of points){const dx=p.bx-origin.x,dy=p.by-origin.y,weight=Math.exp(-(dx*dx+dy*dy)/18000);const tx=p.bx+(held?((p.bx-160)*.1+(pointer.x-origin.x)*weight*.65):0),ty=p.by+(held?(-(p.by-171)*.18+(pointer.y-origin.y)*weight*.65):0);p.vx=(p.vx+(tx-p.x)*.065*dt)*.78**dt;p.vy=(p.vy+(ty-p.y)*.065*dt)*.78**dt;p.x+=p.vx*dt;p.y+=p.vy*dt;energy+=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(tx-p.x)+Math.abs(ty-p.y)}draw();if(held||energy>.08)frame=requestAnimationFrame(tick);else{points.forEach(p=>{p.x=p.bx;p.y=p.by;p.vx=p.vy=0});draw()}}
const wake=()=>{if(!frame&&!disposed){last=performance.now();frame=requestAnimationFrame(tick)}};
const locate=e=>{const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/320,r.height/330);return {x:Math.max(40,Math.min(280,(e.clientX-r.x-(r.width-320*scale)/2)/scale)),y:Math.max(50,Math.min(280,(e.clientY-r.y-(r.height-330*scale)/2)/scale))}};
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();canvas.setPointerCapture(e.pointerId);origin=pointer=locate(e);held=true;m._playSquish?.();wake()});canvas.addEventListener('pointermove',e=>{if(held){pointer=locate(e);wake()}});const release=()=>{held=false;wake()};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat){e.preventDefault();held=true;m._playSquish?.();origin=pointer={x:160,y:170};wake();clearTimeout(releaseTimer);releaseTimer=setTimeout(release,250)}});
function rest(){held=false;cancelAnimationFrame(frame);frame=0;clearTimeout(releaseTimer);points.forEach(p=>{p.x=p.bx;p.y=p.by;p.vx=p.vy=0});draw()}
const skinObserver=new MutationObserver(()=>wake());skinObserver.observe(m,{attributes:true,attributeFilter:['data-tile-skin']});
const visibility=()=>{if(document.hidden)rest()};document.addEventListener('visibilitychange',visibility);const dpr=Math.min(devicePixelRatio||1,2);canvas.width=320*dpr;canvas.height=330*dpr;ctx.scale(dpr,dpr);m._boardGetState=()=>({version:1});m._boardSetState=rest;const deactivate=m._deactivate;m._deactivate=()=>{rest();deactivate?.()};const cleanup=m._cleanup;m._cleanup=()=>{disposed=true;skinObserver.disconnect();rest();document.removeEventListener('visibilitychange',visibility);cleanup?.()};draw();controls(m);
}window.TeacherTilesSquishy=Object.freeze({setup});})();

;
(()=>{'use strict';
function setup(m){
  const source=[...m.querySelectorAll('.sentence-source [contenteditable]')],draft=[...m.querySelectorAll('.sentence-draft [contenteditable]')];
  const ghost=m.querySelector('.sentence-ghost'),historyPanel=m.querySelector('.sentence-history'),image=m.querySelector('.sentence-image'),drop=m.querySelector('.sentence-drop'),upload=m.querySelector('.sentence-upload'),notice=m.querySelector('.sentence-notice');
  let versions=[],imageData='',imageTicket=0,disposed=false;
  const text=value=>String(value??'').replace(/[\r\n]+/g,' ').slice(0,2000);
  const pair=fields=>fields.map(el=>text(el.textContent));
  const write=(fields,values)=>fields.forEach((el,i)=>el.textContent=text(values?.[i]));
  let fitFrame=0;
  const sourceLine=m.querySelector('.sentence-source'),draftLine=m.querySelector('.sentence-draft'),bottom=m.querySelector('.sentence-bottom');
  function fitLine(line,limit){
    if(!line.clientWidth||limit<=0)return;
    line.style.removeProperty('font-size');line.style.overflow='hidden';
    const maximum=parseFloat(getComputedStyle(line).fontSize);
    const fits=()=>line.scrollHeight<=limit+1&&line.scrollWidth<=line.clientWidth+1;
    if(!fits()){let low=Math.min(maximum,m.matches(':fullscreen')?28:18),high=maximum;for(let i=0;i<12;i++){const size=(low+high)/2;line.style.fontSize=size+'px';if(fits())low=size;else high=size}line.style.fontSize=low+'px'}
    if(!fits())line.style.overflow='auto';
    line.scrollTop=line.scrollLeft=0;
  }
  function fitText(){fitFrame=0;if(disposed||!m.isConnected)return;
    fitLine(sourceLine,parseFloat(getComputedStyle(sourceLine).maxHeight)||70);
    const hint=m.querySelector('.sentence-hint'),shown=[ghost,hint].filter(el=>getComputedStyle(el).display!=='none'),gap=parseFloat(getComputedStyle(bottom).rowGap)||0;
    const available=Math.max(1,bottom.clientHeight-shown.reduce((sum,el)=>sum+el.offsetHeight+(parseFloat(getComputedStyle(el).marginTop)||0),0)-shown.length*gap);
    draftLine.style.maxHeight=available+'px';fitLine(draftLine,available);
  }
  function queueFit(){if(!fitFrame&&!disposed)fitFrame=requestAnimationFrame(fitText)}
  const fitObserver=new ResizeObserver(queueFit);fitObserver.observe(m);fitObserver.observe(bottom);
  const appearanceObserver=new MutationObserver(queueFit);appearanceObserver.observe(m,{attributes:true,attributeFilter:['style','data-font']});
  m.addEventListener('pointerenter',queueFit);m.addEventListener('pointerleave',queueFit);document.fonts?.addEventListener('loadingdone',queueFit);
  const changed=()=>{queueFit();notifyBoardChanged('sentence-expansion')};
  function sentenceNode(values){const node=document.createElement('span');for(let i=0;i<2;i++){const part=document.createElement('span');part.className=i?'sentence-predicate':'sentence-subject';part.textContent=values[i];node.append(part,document.createTextNode(i?'.':' '))}return node}
  function closeHistory(){historyPanel.hidden=true;ghost.setAttribute('aria-expanded','false')}
  function renderHistory(){ghost.hidden=!versions.length;ghost.replaceChildren();if(versions.length){ghost.append(sentenceNode(versions.at(-1)));const count=document.createElement('small');count.textContent=versions.length+' saved '+(versions.length===1?'sentence':'sentences');ghost.append(count)}historyPanel.replaceChildren();versions.forEach((value,i)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label','Use sentence '+(i+1)+': '+value.join(' ')+'.');const number=document.createElement('small');number.textContent=String(i+1).padStart(2,'0');button.append(number,sentenceNode(value));button.onclick=()=>{write(draft,value);closeHistory();draft[0].focus();changed()};historyPanel.append(button)})}
  function commit(){const current=pair(draft);if(!current.some(Boolean))return;if(!versions.length){const starting=pair(source);if(starting.some((v,i)=>v!==current[i]))versions.push(starting)}const previous=versions.at(-1);if(!previous||previous.some((v,i)=>v!==current[i]))versions.push(current);renderHistory();closeHistory();changed();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ghost.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})}
  for(const field of [...source,...draft]){field.addEventListener('input',()=>{if(field.textContent.length>2000)field.textContent=text(field.textContent);if(source.includes(field)){write(draft,pair(source));closeHistory()}changed()});field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();if(source.includes(field))draft[0].focus()}});field.addEventListener('paste',e=>{e.preventDefault();const plain=text(e.clipboardData.getData('text/plain'));document.execCommand('insertText',false,plain)})}
  m.querySelector('.sentence-apply').onclick=commit;
  const reset=document.createElement('button');reset.type='button';reset.className='sentence-reset';reset.textContent='Reset';reset.title='Reset to the starting sentence and clear history';reset.setAttribute('aria-label','Reset sentence expansion');m.append(reset);reset.onclick=()=>{write(draft,pair(source));versions=[];closeHistory();renderHistory();notice.textContent='';changed()};
  ghost.onclick=()=>{historyPanel.hidden=!historyPanel.hidden;ghost.setAttribute('aria-expanded',String(!historyPanel.hidden))};
  const outside=e=>{if(!historyPanel.contains(e.target)&&!ghost.contains(e.target))closeHistory()};document.addEventListener('pointerdown',outside);
  historyPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){closeHistory();ghost.focus();e.stopPropagation()}});
  historyPanel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  function paintImage(){image.hidden=!imageData;if(imageData)image.src=imageData;else image.removeAttribute('src');drop.classList.toggle('has-image',!!imageData);m.querySelector('.sentence-remove-image').hidden=!imageData}
  async function loadImage(file){if(!file)return;const ticket=++imageTicket;notice.textContent='';if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>15000000){notice.textContent='Choose a PNG, JPG, WebP or GIF under 15 MB.';return}try{const bitmap=await createImageBitmap(file);if(disposed||ticket!==imageTicket){bitmap.close();return}const c=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();imageData=c.toDataURL('image/webp',.82);paintImage();changed()}catch{if(!disposed)notice.textContent='That image could not be opened.'}}
  drop.onclick=e=>{if(!e.target.closest('.sentence-remove-image'))upload.click()};drop.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===drop){e.preventDefault();upload.click()}});
  upload.onchange=()=>{loadImage(upload.files[0]);upload.value=''};
  drop.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();drop.classList.add('is-drop-target')});drop.addEventListener('dragleave',e=>{if(!drop.contains(e.relatedTarget))drop.classList.remove('is-drop-target')});drop.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();drop.classList.remove('is-drop-target');loadImage(e.dataTransfer.files[0])});
  m.querySelector('.sentence-remove-image').onclick=e=>{e.stopPropagation();imageTicket++;imageData='';paintImage();changed()};
  m._boardGetState=()=>({version:1,source:pair(source),draft:pair(draft),history:versions.map(v=>[...v]),image:imageData});
  m._boardSetState=state=>{imageTicket++;write(source,Array.isArray(state?.source)?state.source:['subject','predicate']);write(draft,Array.isArray(state?.draft)?state.draft:pair(source));versions=Array.isArray(state?.history)?state.history.filter(v=>Array.isArray(v)&&v.length===2).map(v=>v.map(text)):[];imageData=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(state?.image||'')&&state.image.length<6000000?state.image:'';closeHistory();renderHistory();paintImage()};
  const deactivate=m._deactivate;m._deactivate=()=>{closeHistory();deactivate?.()};const cleanup=m._cleanup;m._cleanup=()=>{disposed=true;imageTicket++;document.removeEventListener('pointerdown',outside);cleanup?.()};
  const restore=m._boardSetState;m._boardSetState=state=>{restore(state);queueFit()};
  const clearFit=m._cleanup;m._cleanup=()=>{cancelAnimationFrame(fitFrame);fitObserver.disconnect();appearanceObserver.disconnect();document.fonts?.removeEventListener('loadingdone',queueFit);clearFit?.()};
  m._boardSetState(null);
}
window.TeacherTilesSentenceExpansion=Object.freeze({setup});})();
