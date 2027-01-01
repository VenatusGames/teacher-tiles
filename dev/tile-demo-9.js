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
    const hiddenByDefault=m.classList.contains('sound-scene')||['choiceboard','communicationboard','popits','texttospeech','stationrotation','firstthen','materialsneeded','mustdomaydo','documentcamera','timeline','globe','communitybuilder','solarsystem','moonphases','circuitbuilder','microscope','humanbody','magnetlab','magneticletters','sentencebuilder','phonicsboard','syllablesplitter','wordfamilies','handwritingmodel','fractionbars','geoboard','numberbonds','rekenrek','placevalue','arrays','protractor','measuringcups','solids','longdivision','probabilitybag','manipulativeclock','pieslicer','scale','scoreboard','qrcode','pdf','embed','soundboxes','dreidel','menorah','countdown','lavalamp','pumpkincarving','thankfulturkey','wordcloud','respond','livepolls','moodcheckin'].includes(m.dataset.type);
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
  // Watch only the board transform and active tab hosts. A subtree observer
  // would also receive every style/class change inside unrelated animated tiles.
  const geometryAttributes={attributes:true,attributeFilter:['style','class']};
  new MutationObserver(schedule).observe(document.getElementById('workspace'),geometryAttributes);
  const hostObservers=new WeakMap();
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
    if(target?._planLocked||source?._planLocked||target?.dataset.type==='sticker'||source?.dataset.type==='sticker')return false;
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
  function release(m){
    hostObservers.get(m)?.disconnect();
    hostObservers.delete(m);
    strips.get(m)?.remove();
    strips.delete(m);
    sizes.unobserve(m);
  }
  function position(){
    frame=0;
    const updates=[];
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
      updates.push({m,strip,signature,height,count,tileFullscreen,left,top,scale});
    }
    // Apply all positions before checking scroll offsets in the resized strips.
    for(const {m,strip,signature,height,count,tileFullscreen,left,top,scale} of updates){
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
    }
    for(const {strip} of updates){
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
      if(m._planLocked)button.title=label(item,index);
      else bindReorder(m,strip,button,row,index);
      button.addEventListener('click',()=>switchTo(m,index));
      button.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();if(m._planLocked)return;const current=[...workspace.querySelectorAll('.module')].find(el=>el.dataset.boardObjectId===m.dataset.boardObjectId)||m;const name=window.prompt('Tab name',label(item,index));if(name?.trim()){current._tileTabs.items[index].tabLabel=name.trim().slice(0,40);render(current);notifyBoardChanged('tile-tab-name');}});
      button.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const n=m._tileTabs.items.length;switchTo(m,event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowDown'?1:-1)+n)%n);}});
      const close=document.createElement('button');close.type='button';close.className='tile-tab-close';close.textContent='×';close.title=`Close ${label(item,index)}`;close.setAttribute('aria-label',close.title);close.addEventListener('click',()=>remove(m,index));
      row.append(button,close);strip.append(row);
    });
    strip.addEventListener('pointerdown',event=>event.stopPropagation());
    strip.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    const observer=new MutationObserver(schedule);
    observer.observe(m,geometryAttributes);
    hostObservers.set(m,observer);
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
    if(window.ClassConnectPolicy?.student||source._planLocked||source.dataset.type==='sticker')return null;
    let target=null;
    for(const m of workspace.querySelectorAll('.module')){
      if(m===source||m._planLocked||isTilePinned(m)||isTileLocked(m))continue;
      const rect=m.querySelector(':scope>.module-tab-add')?.getBoundingClientRect();
      if(rect&&x>=rect.left-12&&x<=rect.right+12&&y>=rect.top-12&&y<=rect.bottom+12&&(!target||Number(m.style.zIndex)>Number(target.style.zIndex)))target=m;
    }
    workspace.querySelectorAll('.is-tab-drop-target').forEach(m=>m.classList.toggle('is-tab-drop-target',m===target));
    target?.classList.add('is-tab-drop-target');return target;
  }
  window.TeacherTilesTabs=Object.freeze({setup,capture,restore,add,switchTo,merge,dropTarget,render,reorder});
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
(() => {
  'use strict';
  // Teacher-facing working templates. Each saved form owns its own field definitions.
  const templates = {
    document: ['Blank Document','Start with a blank page','blue'],
    sheet: ['Spreadsheet','Cells, tables and formulas','green'],
    custom: ['Custom Form','Build your own fields','violet'],
    observation: ['Observation','Classroom evidence and next steps','blue'],
    abc: ['ABC Log','Record events before and after a behavior','amber'],
    fba: ['FBA','Prepare a team review of behavior','rose'],
    boss: ['BOSS-Style','Record student and peer engagement with a timer','teal'],
    intervention: ['Intervention Log','Monitor a support plan over time','violet'],
    week: ['Weekly Tracker','Track classroom routines by day','teal'],
    iep: ['IEP Builder','Coming Soon','violet','soon'],
    plan504: ['504 Builder','Coming Soon','blue','soon']
  };
  // Previously saved variants keep their own title, fields and responses.
  function templateKey(key){
    return ({walkthrough:'observation',snapshot:'abc',review:'fba'})[key]||key;
  }
  const inputTypes={short:'Text',check:'Checkbox',notes:'Notes',time:'Time',date:'Date',number:'Number',choice:'Dropdown'};
  const entryTypes={...inputTypes,checks:'Checkboxes'};
  const types={table:'Entry table',matrix:'Checkbox grid',checks:'Checklist',...inputTypes,short:'Short answer',notes:'Paragraph',section:'Section heading',separator:'Separator'};
  const column=(label,type='short',options=[])=>({label,type,options});
  const el=(tag,cls='',text='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    return node;
  };
  function button(text,onClick,cls=''){
    const b=el('button',cls,text);
    b.type='button';
    b.addEventListener('click',onClick);
    return b;
  }
  function field(label,type='short',options=[]){
    return {id:crypto.randomUUID(),label,type,options};
  }
  const separatorStyles={solid:'Solid',thick:'Thick',dashed:'Dashed',dotted:'Dotted',double:'Double'};
  // Subdued shades of the preset artwork, stored on each divider so a
  // teacher's color choices travel with a form and its personal presets.
  const separatorColors={
    observation:'#96b6e5',abc:'#deb570',fba:'#df9aa8',boss:'#7ebdcc',
    intervention:'#b49adf',week:'#76c1b2',custom:'#ab9ddd'
  };
  function newSeparator(template){
    return {...field('Separator','separator'),color:separatorColors[templateKey(template)]||'#bdc9d7',style:'solid'};
  }
  function separatorStyle(f){
    const style=Object.hasOwn(separatorStyles,f.style)?f.style:'solid';
    const color=/^#[a-f\d]{6}$/i.test(f.color)?f.color:'#bdc9d7';
    return {style,color};
  }
  function showSeparator(f){
    const line=el('div','docs-separator');
    line.setAttribute('role','separator');
    const {style,color}=separatorStyle(f);
    line.dataset.style=style;
    line.style.color=color;
    return line;
  }
  function blank(template){
    const fields=[];
    const add=(...args)=>fields.push(field(...args));
    const checks=(label,...items)=>add(label,'checks',items);
    const divide=()=>fields.push(newSeparator(template));
    const notes=(...labels)=>labels.forEach(label=>add(label,'notes'));
    const table=(label,...columns)=>fields.push({...field(label,'table'),columns});
    const matrix=(label,rows,columns,single=false)=>fields.push({...field(label,'matrix'),rows,columns,single});
    const boxes=names=>names.map(name=>column(name,'check'));
    if(template==='custom'){
      add('Name');add('Date','date');
      divide();
      add('Notes','notes');
    }else{
      add('Student reference');add('Observer');
      add(template==='week'?'Week of':'Date','date');add('Setting / activity');
      if(!['week','intervention'].includes(template)){
        add('Start','time');add('End','time');
      }
    }
    if(template==='week'){
      divide();
      matrix('Daily Routines',[
        'Unpack and settle in','Check the daily schedule','Begin morning work','Follow group directions',
        'Complete independent work','Return materials','Record assignments','Pack up for dismissal'
      ],boxes(['Mon','Tue','Wed','Thu','Fri']));
      divide();
      checks('End of Week','Review with student','Share progress','Adjust supports','Continue next week');
      notes('Notes');
    }
    if(template==='observation'){
      add('Observation Purpose','choice',['Routine classroom observation','Intervention follow-up','Evaluation team observation','Other']);
      add('Grade / subject');
      checks('Instructional Context','Whole group','Small group','Independent work','Partner activity');
      divide();
      matrix('Participation & Independence',[
        'Gets materials ready','Follows directions','Starts the task','Stays with the activity',
        'Participates in discussion','Asks for help when needed','Works with classmates',
        'Finishes the task','Moves to the next activity'
      ],boxes(['Independent','With support','Not yet','N/A']),true);
      checks('Supports Used','Visual cue','Verbal prompt','Modeled example','Break','Peer support','Choice of task');
      notes('Specific skill or area of difficulty','Task, instruction and available supports');
      divide();
      table('Observation Record',column('Time','time'),column('What happened','notes'),column('Student response','notes'),
        column('On task','check'),column('Academic performance','notes'));
      notes('How behavior related to learning','Strengths and effective supports','Follow-up and team review');
    }
    if(template==='abc'){
      divide();
      checks('Observed Context','Instruction','Independent work','Transition','Unstructured time');
      table('Observed Events',column('Time','time'),
        column('Before the event','checks',['New task','Transition','Independent work','Peer interaction','Waiting','Other']),
        column('Observed behavior','checks',['Left seat','Called out','Pushed materials away','Put head down','Requested help','Other']),
        column('After the event','checks',['Adult responded','Peer responded','Task changed','Break taken','Returned to activity','Other']),
        column('Duration'));
      divide();
      notes('Observable description and examples','When and where the behavior occurs or is absent','Patterns across settings and times');
    }
    if(template==='fba'){
      add('Reason for assessment');add('Team / roles');
      add('Evaluation and consent review','choice',['Check with the team','Consent documented separately','Team confirmed consent is not required for this use']);
      add('Review date','date');
      const review=[column('Done','check'),column('Notes','notes')];
      divide();
      matrix('Preparation & Evidence',[
        'Purpose and team roles clarified','Local procedures and consent reviewed','Observable behavior defined',
        'Baseline recorded','Student perspective gathered','Family perspective gathered','Staff input and records reviewed',
        'Direct observations collected','Multiple settings considered','Existing supports reviewed'
      ],review);
      divide();
      checks('Observed Context','Instruction','Independent work','Transition','Unstructured time');
      table('Observed Events',column('Time / setting'),column('Before (antecedent)','notes'),column('Observed behavior','notes'),
        column('After (consequence)','notes'),column('Duration / count'),column('Directly observed','check'));
      notes('Patterns across settings and times','Possible function and supporting evidence','Alternative explanations and missing data');
      divide();
      matrix('Support & Next Steps',[
        'Hypothesis discussed','Preventive supports selected','Replacement skill and reinforcement planned',
        'Response plan and implementation checks agreed','Progress measure selected','Review date agreed'
      ],[column('Done','check'),column('Plan / notes','notes')]);
      add('Responsible team member');add('Next review','date');
    }
    if(template==='boss'){
      add('Instructional format');add('Comparison group');
      divide();
      add('Engagement Sampling','intervals');
      divide();
      notes('Context, limitations and follow-up');
    }
    if(template==='intervention'){
      checks('Supports Provided','Modeling','Guided practice','Visual support','Feedback');
      notes('Goal and baseline','Support strategy and frequency');
      divide();
      table('Intervention Sessions',column('Date','date'),column('Support provided'),column('Minutes','number'),
        column('Response / progress','notes'),column('As planned','check'),column('Fidelity notes','notes'));
      divide();
      notes('Team decision and next steps');
      add('Responsible staff');add('Review date','date');
    }
    return {template,fields,answers:{}};
  }

  const phases=['Active','Passive','Neither'];
  const observations=['Motor','Verbal','Passive'];
  // Engagement is a momentary sample. Multiple off-task events can occur later
  // in the same interval. Skips never enter a percentage denominator.
  function summarize(rows,peer){
    const recorded=rows.filter((r,i)=>isPeer(i)===peer&&phases.includes(r.engagement));
    const count=recorded.length;
    const percentage=f=>count?Math.round(100*recorded.filter(f).length/count)+'%':'—';
    return {count,engaged:percentage(r=>r.engagement!=='Neither'),
      active:percentage(r=>r.engagement==='Active'),passive:percentage(r=>r.engagement==='Passive'),
      off:percentage(r=>r.events.length>0),details:observations.map(name=>percentage(r=>r.events.includes(name)))};
  }
  const totalSamples=60;
  const isPeer=index=>index%5===4;
  const sampleTarget=index=>isPeer(index)?'Peer':'Student';
  const sampleSeconds=item=>Number.isInteger(item?.seconds)&&item.seconds>0?item.seconds:15;
  function intervalLength(field,changed){
    const label=el('label','docs-sample-length','Length');
    const input=el('input');
    input.type='number';input.min=1;input.step=1;input.inputMode='numeric';
    input.setAttribute('aria-label','Interval length in seconds');
    input.value=sampleSeconds(field);
    input.onfocus=()=>input.select();
    input.oninput=()=>{
      const value=input.valueAsNumber;
      if(Number.isSafeInteger(value)&&value>0&&value!==sampleSeconds(field)){
        field.seconds=value;changed();
      }
    };
    input.onblur=()=>{input.value=sampleSeconds(field);};
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}};
    label.append(input,el('span','','sec'));
    return label;
  }
  function sampleSummary(rows,summary){
    const student=summarize(rows,false),peer=summarize(rows,true);
    const skipped=rows.length-student.count-peer.count;
    const direct=rows.filter((r,i)=>isPeer(i)&&r.engagement&&r.instruction).length;
    const headline=el('summary');
    for(const [target,data] of [['Student',student],['Peer',peer]]){
      const group=el('span','',target+' ');
      group.append(el('b','',data.engaged+' engaged'));
      headline.append(group);
    }
    headline.append(el('span','','Skipped · '+skipped),el('b','docs-sample-more','Details'));
    const table=el('table','docs-sample-stats');
    for(const [name,a,b] of [
      ['Recorded',student.count,peer.count],['Active',student.active,peer.active],
      ['Passive',student.passive,peer.passive],['Off task',student.off,peer.off],
      ...observations.map((kind,i)=>['Off task · '+kind,student.details[i],peer.details[i]]),
      ['Direct instruction','—',peer.count?Math.round(100*direct/peer.count)+'%':'—']
    ]){
      const row=table.insertRow();
      row.append(el('th','',name),el('td','',a),el('td','',b));
    }
    table.createTHead().insertRow().append(el('th','','Measure'),el('th','','Student'),el('th','','Peer'));
    summary.replaceChildren(headline,table);
  }
  function sampleLine(r,i){
    const tags=[(i+1)+'. '+sampleTarget(i),r.engagement||'Skipped'];
    if(r.events.length)tags.push('Off task · '+r.events.join(', '));
    if(r.instruction)tags.push('Direct instruction');
    return tags.join(' — ');
  }
  function tracker(host,field,rows,changed){
    const blank=()=>({engagement:'',events:[],instruction:false});
    let selection=blank(),draft,editing=-1;
    let timer=0,end=0,remaining=sampleSeconds(field)*1000;
    const header=el('div','docs-sample-head');
    const target=el('strong','docs-sample-target');
    const index=el('b','docs-sample-index');
    index.setAttribute('aria-live','polite');
    const progress=el('progress');
    progress.max=totalSamples;progress.setAttribute('aria-label','Intervals completed');
    const counter=el('div','docs-sample-counter');
    counter.append(index,progress);
    const timerBar=el('div','docs-sample-timer');
    const clock=el('strong','docs-clock');
    clock.setAttribute('role','timer');
    const length=intervalLength(field,()=>{
      remaining=sampleSeconds(field)*1000;changed();sync();
    });
    const start=button('Start Timer',toggleTimer,'docs-timer-toggle');
    timerBar.append(length,clock,start);
    header.append(target,counter,timerBar);
    const controls=el('div','docs-sample-controls');
    const status=el('div','docs-sample-status');
    status.setAttribute('role','status');
    const engagement=choices('Engagement','At the start · choose one',phases,value=>{selection.engagement=value;});
    const offTask=choices('Off task','During the interval · select any',observations,value=>{
      const events=selection.events;
      if(events.includes(value))events.splice(events.indexOf(value),1);
      else events.push(value);
    });
    const direct=button('Direct instruction',()=>{selection.instruction=!selection.instruction;sync();},'docs-direct');
    const next=button('Record & Next',()=>record(false),'docs-primary');
    const skip=button('Skip',()=>record(true),'docs-quiet');
    const cancel=button('Cancel',()=>{endEdit();sync();},'docs-quiet');
    const actions=el('div','docs-sample-actions');
    actions.append(status,direct,cancel,skip,next);
    controls.append(actions);
    const complete=el('div','docs-sample-done');
    const totals=el('span');
    complete.append(el('strong','','Session complete'),totals);
    const log=el('div','docs-sample-log');
    const logHead=el('div','docs-between');
    const undo=button('Undo',undoLast,'docs-quiet');
    undo.setAttribute('aria-label','Undo Last Interval');undo.title='Undo last interval';
    const count=el('span');
    const title=el('strong','','Samples');
    title.append(count);logHead.append(title,undo);
    const list=el('div','docs-sample-list');
    list.setAttribute('role','group');list.setAttribute('aria-label','Recorded samples, newest first');
    log.append(logHead,list);
    const summary=el('details','docs-sample-summary');
    host.append(header,controls,complete,log,summary);

    function choices(label,hint,values,select){
      const caption=el('div','docs-sample-caption');
      caption.append(el('b','',label),el('span','',hint));
      const buttons=el('div','docs-sample-options');
      if(values===phases)buttons.classList.add('is-engagement');
      buttons.setAttribute('role','group');buttons.setAttribute('aria-label',label);
      const group=el('div','docs-sample-group');
      group.append(caption,buttons);
      controls.append(group);
      return values.map(value=>{
        const b=button(value,()=>{select(value);sync();});
        buttons.append(b);return b;
      });
    }
    function paintClock(){
      const value=Math.ceil(remaining/1000)+'s';
      if(clock.textContent!==value)clock.textContent=value;
    }
    function stop(){
      if(!timer)return;
      remaining=Math.max(0,end-performance.now());
      clearInterval(timer);timer=0;
    }
    function toggleTimer(){
      if(timer)stop();
      else{
        if(!remaining)remaining=sampleSeconds(field)*1000;
        end=performance.now()+remaining;
        timer=setInterval(()=>{
          remaining=Math.max(0,end-performance.now());
          paintClock();
          if(remaining)return;
          if(selection.engagement)record(false,true);
          else{stop();sync();}
        },125);
        showWorkArea();
      }
      sync();
    }
    function showWorkArea(){
      const frame=host.closest('.docs-scroll');
      if(!frame)return;
      const area=frame.getBoundingClientRect(),top=host.getBoundingClientRect().top;
      // Reserve just enough room to see the first sample as soon as it arrives.
      const bottom=(log.hidden?controls.getBoundingClientRect().bottom:log.getBoundingClientRect().top)+104;
      if(top<area.top||bottom>area.bottom)frame.scrollTop+=top-area.top-8;
    }
    function sync(){
      const edit=editing>=0,i=edit?editing:rows.length;
      const done=i>=totalSamples;
      target.textContent=done?'Done':sampleTarget(i);
      target.dataset.peer=String(isPeer(i));
      const caption=edit?'Editing interval '+(i+1):'Interval '+Math.min(i+1,totalSamples)+' of '+totalSamples;
      if(index.textContent!==caption)index.textContent=caption;
      progress.value=rows.length;
      timerBar.hidden=edit||done;
      length.querySelector('input').disabled=!!timer;
      start.textContent=timer?'Pause':'Start Timer';
      start.classList.toggle('is-running',!!timer);
      paintClock();
      complete.hidden=!done;controls.hidden=done;
      if(done){
        const skipped=rows.filter(r=>!r.engagement).length;
        totals.textContent=(rows.length-skipped)+' recorded · '+skipped+' skipped';
      }
      engagement.forEach((b,j)=>b.setAttribute('aria-pressed',selection.engagement===phases[j]));
      offTask.forEach((b,j)=>b.setAttribute('aria-pressed',selection.events.includes(observations[j])));
      direct.hidden=!isPeer(i);
      direct.setAttribute('aria-pressed',selection.instruction);
      next.textContent=edit?'Save Changes':'Record & Next';
      next.disabled=!selection.engagement;
      cancel.hidden=!edit;
      undo.disabled=edit||!rows.length;
      for(const b of list.children)b.disabled=edit;
      status.textContent=edit?'Editing a saved sample. The timer is paused.':
        !remaining?'Time is up. Record your observation or skip.':
        timer?(selection.engagement?'Records automatically at zero.':'Choose engagement to auto-record at zero.'):
        isPeer(i)?'Peer check · mark direct instruction if observed.':'';
      count.textContent=rows.length;
      log.hidden=summary.hidden=!rows.length;
    }
    function sampleRow(r,i){
      const b=button('',()=>{
        stop();draft=selection;selection=structuredClone(r);
        editing=i;b.classList.add('is-editing');sync();showWorkArea();
        engagement[0].focus({preventScroll:true});
      },'docs-sample-row');
      b.setAttribute('aria-label','Edit interval '+(i+1));
      b.setAttribute('aria-description',sampleLine(r,i));
      const label=el('span','docs-sample-person',sampleTarget(i));
      label.dataset.peer=String(isPeer(i));
      const value=el('span','docs-sample-value');
      value.append(el('b','',r.engagement||'Skipped'));
      const tags=r.events.length?['Off task · '+r.events.join(', ')]:[];
      if(r.instruction)tags.push('Direct instruction');
      if(tags.length)value.append(el('small','',tags.join(' · ')));
      b.append(el('span','docs-sample-number',String(i+1).padStart(2,'0')),label,value,el('span','docs-sample-duration',sampleSeconds(r)+'s'));
      b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l4 4M4 16l13-13a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1Z"/></svg>');
      return b;
    }
    function endEdit(){
      list.querySelector('.is-editing')?.classList.remove('is-editing');
      selection=draft;draft=null;editing=-1;
    }
    function record(skipped,automatic=false){
      const r=skipped?blank():selection;
      if(editing>=0){
        r.seconds=sampleSeconds(rows[editing]);
        rows[editing]=r;
        list.querySelector('.is-editing').replaceWith(sampleRow(r,editing));
        endEdit();
      }else{
        r.seconds=sampleSeconds(field);
        list.prepend(sampleRow(r,rows.length));rows.push(r);
        selection=blank();
        if(rows.length===totalSamples)stop();
        remaining=r.seconds*1000;end=performance.now()+remaining;
        list.scrollTop=0;
      }
      changed();sampleSummary(rows,summary);sync();
      // Timer ticks must not pull the teacher away while writing other notes.
      if(!automatic)showWorkArea();
    }
    function undoLast(){
      stop();selection=rows.pop();list.firstChild.remove();
      remaining=sampleSeconds(field)*1000;
      changed();sampleSummary(rows,summary);sync();
    }
    rows.forEach((r,i)=>list.prepend(sampleRow(r,i)));
    sampleSummary(rows,summary);sync();
    stop.pause=()=>{if(timer){stop();sync();}};
    return stop;
  }
  function input(type,value,label,update){
    const tag=type==='notes'?'textarea':type==='choice'?'select':'input';
    const control=el(tag);
    if(tag==='input')control.type=type==='check'?'checkbox':type==='short'?'text':type;
    if(tag==='textarea')control.rows=2;
    if(type==='check')control.checked=Boolean(value);
    else control.value=value??'';
    control.setAttribute('aria-label',label);
    control.addEventListener('input',()=>update(type==='check'?control.checked:control.value));
    return control;
  }
  function tableFrame(columns,cls){
    const wrap=el('div','docs-grid-scroll');
    const table=el('table','docs-table '+cls);
    const header=table.createTHead().insertRow();
    for(const column of columns){
      const cell=el('th','',column);
      cell.scope='col';header.append(cell);
    }
    wrap.append(table);
    return {wrap,body:table.createTBody()};
  }
  function removeMark(marks,i){
    if(marks[i]&&!confirm('Remove this item and its check mark?'))return false;
    marks.splice(i,1);
    return true;
  }
  function checkGroup(host,f,answers,changed){
    const box=el('div','docs-checks');
    const values=answers[f.id]??=[];
    function render(){
      host.hidden=!f.options.length;
      box.replaceChildren();
      f.options.forEach((name,i)=>{
        const item=el('div','docs-check-item');
        const label=el('label');
        label.append(input('check',values[i],name,on=>{values[i]=on;changed();}),el('span','',name));
        const remove=button('×',()=>{
          if(!removeMark(values,i))return;
          f.options.splice(i,1);
          changed();render();
          box.children[Math.min(i,box.childElementCount-1)]?.querySelector('input').focus({preventScroll:true});
        },'docs-quiet');
        remove.title='Remove item';
        remove.setAttribute('aria-label','Remove item '+(i+1));
        remove.setAttribute('aria-description',name);
        item.append(label,remove);box.append(item);
      });
    }
    host.append(box);render();
  }
  // Older grids stored a list of headings and arrays of marks or notes.
  // Read them alongside mixed columns without rewriting the saved form.
  function entryData(f,answers){
    const columns=f.columns??f.options.map(label=>column(label,f.type==='matrix'?'check':'notes'));
    const saved=answers[f.id]||[];
    // A new log starts with one row. An explicitly emptied grid stays empty.
    const minimum=f.rows?.length??(answers[f.id]?0:1);
    const rows=Array.from({length:Math.max(minimum,saved.length)},(_,i)=>{
      const item=saved[i];
      return Array.isArray(item)?{cells:item}:item||{cells:[]};
    });
    return {columns,rows};
  }
  function entryWidths(named,columns){
    const widths=columns.map(col=>{
      if(col.type==='notes')return named&&columns.length<=3?290:125;
      if(col.type==='check')return /\S{8}/.test(col.label)?80:64;
      return {checks:147,date:135,time:113,number:79}[col.type]||99;
    });
    const first=named?Math.max(142,Math.min(286,360-widths.length*28)):35;
    return [first,...widths];
  }
  function hasValue(value){
    return Array.isArray(value)?value.some(hasValue):Boolean(value);
  }
  function hasEntry(row){
    return Boolean(row.name||hasValue(row.cells)||row.extras?.some(extra=>hasValue(extra.value)));
  }
  function removeEntry(rows,i){
    if(hasEntry(rows[i])&&!confirm('Remove this entry and its responses?'))return false;
    rows.splice(i,1);
    return true;
  }
  function selector(options,value,label,change){
    const select=input('choice',null,label,change);
    for(const [key,name] of Object.entries(options))select.add(new Option(name,key));
    select.value=value;
    return select;
  }
  function entryControl(field,value,label,update){
    if(field.type==='checks'){
      const box=el('div','docs-cell-checks');
      const marks=value||[];
      field.options.forEach((option,i)=>{
        const item=el('label');
        item.append(input('check',marks[i],label+' · '+option,on=>{marks[i]=on;update(marks);}),el('span','',option));
        box.append(item);
      });
      return box;
    }
    const control=input(field.type,value,label,update);
    if(field.type==='notes')control.rows=1;
    if(field.type==='choice'){
      control.add(new Option('Choose…',''));
      for(const option of field.options)control.add(new Option(option,option));
      control.value=value||'';
    }
    return control;
  }
  const choiceType=type=>type==='checks'||type==='choice';
  const optionList=text=>text.split(',').map(value=>value.trim()).filter(Boolean);
  // A column is part of the reusable field definition. An addition to one
  // entry is part of its response, so it never leaks into a blank preset.
  function entryComposer(forRow,apply,close){
    const panel=el('div','docs-entry-composer');
    const label=input('short','','Field name',()=>{});
    label.maxLength=80;
    const choices=input('short','','Choices, separated by commas',()=>{});
    choices.placeholder='Choices, separated by commas';
    const type=selector(entryTypes,forRow?'notes':'check','Field type',sync);
    const scope=selector({row:'This entry',all:'All entries'},forRow?'row':'all','Add field to',()=>{});
    const save=button('Add',()=>{
      const def=column(label.value.trim()||entryTypes[type.value],type.value,choiceType(type.value)?optionList(choices.value):[]);
      apply(def,scope.value==='all');
    },'docs-primary');
    function sync(){
      label.placeholder='Label (optional)';
      choices.hidden=!choiceType(type.value);
      save.disabled=!choices.hidden&&!optionList(choices.value).length;
    }
    choices.oninput=sync;
    panel.onkeydown=e=>{
      if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();}
      if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input')){e.preventDefault();save.click();}
    };
    panel.append(type,label);
    if(forRow)panel.append(scope);
    panel.append(save,button('Cancel',close,'docs-quiet'),choices);
    sync();
    return panel;
  }
  function entryGrid(host,f,answers,changed){
    const named=f.type==='matrix';
    const {columns,rows}=entryData(f,answers);
    answers[f.id]=rows;
    const tools=el('div','docs-between docs-entry-tools');
    const count=el('span','docs-entry-count');
    count.setAttribute('role','status');
    if(!named)host.firstElementChild.append(count);
    function showCount(){
      count.textContent=rows.length+(rows.length===1?' row':' rows');
    }
    let body,wrap,composer;
    function insertDetail(tr){
      const line=body.insertRow(tr.sectionRowIndex+1);
      line.className='docs-entry-detail';
      const cell=line.insertCell();
      cell.colSpan=columns.length+2;
      return cell;
    }
    function customize(trigger,row,tr){
      if(composer){
        const same=composer.trigger===trigger;
        composer.close();
        if(same)return;
      }
      const holder=tr?insertDetail(tr).parentElement:el('div');
      if(!tr)tools.before(holder);
      function close(){
        holder.remove();
        trigger.setAttribute('aria-expanded','false');
        trigger.focus({preventScroll:true});
        composer=null;
      }
      const panel=entryComposer(!!row,(def,all)=>{
        if(all){
          columns.push(def);f.columns=columns;
        }else (row.extras??=[]).push(def);
        changed();render();
        const index=row?rows.indexOf(row):0;
        const target=body.querySelectorAll('.docs-entry-row')[index];
        if(!target){addColumn.focus({preventScroll:true});return;}
        const cell=all?target.cells[columns.length]:target.nextElementSibling.querySelector('.docs-entry-extra:last-child');
        cell.querySelector('input,textarea,select')?.focus();
      },close);
      composer={trigger,close};
      trigger.setAttribute('aria-expanded','true');
      (tr?holder.cells[0]:holder).append(panel);
      panel.querySelector('input').focus();
    }
    function drawExtras(tr,row){
      if(!row.extras?.length)return;
      const container=el('div','docs-entry-extras');
      insertDetail(tr).append(container);
      row.extras.forEach((extra,i)=>{
        const entry=el('div','docs-entry-extra');
        const control=entryControl(extra,extra.value,extra.label,v=>{extra.value=v;changed();});
        const title=el(extra.type==='checks'?'div':'label','docs-extra-label');
        title.append(el('span','',extra.label),control);
        const remove=button('×',()=>{
          if(hasValue(extra.value)&&!confirm('Remove this field and its answer?'))return;
          row.extras.splice(i,1);changed();render();
        },'docs-quiet');
        remove.setAttribute('aria-label','Remove '+extra.label+' from this entry');
        entry.append(title,remove);container.append(entry);
      });
    }
    function drawRow(row,i){
      const tr=body.insertRow();
      tr.className='docs-entry-row';
      const title=el('th');
      title.scope='row';
      const fixed=i<(f.rows?.length||0);
      if(!named)title.textContent=i+1;
      else if(fixed)title.textContent=f.rows[i];
      else{
        const name=input('short',row.name,'Entry name '+(i+1),v=>{row.name=v;changed();});
        name.placeholder='Entry name';title.append(name);
      }
      tr.append(title);
      columns.forEach((col,j)=>{
        const cell=tr.insertCell();
        cell.dataset.type=col.type;
        cell.dataset.label=col.label;
        const label=fixed?f.rows[i]+' · '+col.label:col.label;
        const control=entryControl(col,row.cells[j],label,value=>{
          if(f.single&&col.type==='check'&&value){
            columns.forEach((other,k)=>{
              if(other.type==='check'&&j!==k){
                row.cells[k]=false;
                tr.cells[k+1].querySelector('input').checked=false;
              }
            });
          }
          row.cells[j]=value;changed();
        });
        if(col.type==='check'){
          const hit=el('label','docs-check-cell');
          hit.append(control);cell.append(hit);
        }else cell.append(control);
      });
      const actions=el('div','docs-entry-actions');
      const add=button('+',()=>customize(add,row,tr),'docs-quiet');
      add.title='Add a note or field';
      add.setAttribute('aria-label','Add field to entry '+(i+1));
      add.setAttribute('aria-expanded','false');
      const remove=button('×',()=>{
        if(!removeEntry(rows,i))return;
        // Preset labels and their responses share the same row index.
        if(fixed)f.rows.splice(i,1);
        changed();render();
        const next=body.querySelectorAll('.docs-entry-row');
        const focus=next[Math.min(i,next.length-1)]?.querySelector('.docs-entry-actions button')||tools.firstElementChild;
        focus.focus({preventScroll:true});
      },'docs-quiet');
      remove.title='Remove entry';
      remove.setAttribute('aria-label','Remove entry '+(i+1));
      if(fixed)remove.setAttribute('aria-description',f.rows[i]);
      actions.append(add,remove);
      tr.insertCell().append(actions);
      drawExtras(tr,row);
    }
    function render(){
      const scroll=wrap?.scrollLeft||0;
      composer?.close();
      const frame=tableFrame([named?'Item':'#',...columns.map(col=>col.label),''],named?'docs-matrix':'docs-log');
      wrap=frame.wrap;body=frame.body;
      wrap.classList.add('docs-entries');
      const compact=named&&columns.length<=5&&columns.every(c=>c.type==='check'&&c.label.length<=4);
      wrap.classList.add(compact?'docs-compact-grid':'docs-stacked');
      const header=body.parentElement.tHead.rows[0];
      const weights=entryWidths(named,columns);
      weights.push(62);
      const space=weights.reduce((a,b)=>a+b,0);
      // Keep standard grids in the page scroll so their headings follow long logs.
      // Wider custom grids retain their horizontal scrollbar.
      if(space<=780)wrap.classList.add('docs-page-grid');
      body.parentElement.style.minWidth=space+'px';
      weights.forEach((width,j)=>{header.cells[j].style.width=width/space*100+'%';});
      columns.forEach((col,j)=>{header.cells[j+1].dataset.type=col.type;});
      rows.forEach(drawRow);
      showCount();
      host.replaceChildren(host.firstElementChild,wrap,tools);
      wrap.scrollLeft=scroll;
    }
    const addColumn=button('+ Add Column',()=>customize(addColumn),'docs-quiet');
    addColumn.setAttribute('aria-expanded','false');
    tools.append(button('+ Add Entry',()=>{
      composer?.close();
      const row={cells:[]};
      rows.push(row);
      drawRow(row,rows.length-1);showCount();
      changed();
      const added=body.lastElementChild;
      added.querySelector('input,textarea,select')?.focus({preventScroll:true});
      const tall=added.clientHeight>host.closest('.docs-scroll')?.clientHeight;
      added.scrollIntoView({block:tall?'start':'nearest',inline:'start'});
    },'docs-quiet'),addColumn);
    render();
  }
  function fill(parent,data,changed){
    const cleanups=[];
    const {answers}=data;
    for(const f of data.fields){
      const {type,id,label}=f;
      if(type==='separator'){parent.append(showSeparator(f));continue;}
      if(type==='section'){parent.append(el('h3','docs-section',label));continue;}
      const group=el('div','docs-field docs-field-'+type);
      parent.append(group);
      if(['intervals','table','checks','matrix'].includes(type)){
        group.append(el('h3','docs-section',label));
        if(type==='intervals'){
          const host=el('div','docs-tracker');
          group.append(host);
          cleanups.push(tracker(host,f,answers[id]??=[],changed));
        }else if(type==='checks')checkGroup(group,f,answers,changed);
        else entryGrid(group,f,answers,changed);
      }else{
        const text=el('label','',label);
        const field=entryControl(f,answers[id],label,value=>{answers[id]=value;changed();});
        text.append(field);group.append(text);
      }
    }
    // Older engines do not grow a textarea to fit written notes.
    if(!CSS.supports('field-sizing','content')){
      const grow=area=>{area.style.height='auto';area.style.height=area.scrollHeight+2+'px';};
      const resize=e=>{if(e.target.matches('textarea'))grow(e.target);};
      parent.addEventListener('input',resize);
      let width=0;
      const observer=new ResizeObserver(()=>{
        if(parent.clientWidth===width)return;
        width=parent.clientWidth;
        parent.querySelectorAll('textarea').forEach(grow);
      });
      observer.observe(parent);
      cleanups.push(()=>{observer.disconnect();parent.removeEventListener('input',resize);});
    }
    const cleanup=()=>cleanups.forEach(stop=>stop());
    cleanup.pause=()=>cleanups.forEach(stop=>stop.pause?.());
    return cleanup;
  }

  function editLabels(values,title,remove,add,changed){
    const side=el('div');
    function render(){
      side.replaceChildren(el('b','',title+'s'));
      values.forEach((text,i)=>{
        const line=el('div','docs-inline');
        const label=input('short',text,title+' '+(i+1),v=>{values[i]=v;changed();});
        label.maxLength=130;
        const drop=button('×',()=>{
          if(!remove(i))return;
          values.splice(i,1);
          changed();render();
        },'docs-quiet');
        drop.setAttribute('aria-label','Remove '+title.toLowerCase()+' '+(i+1));
        line.append(label,drop);side.append(line);
      });
      side.append(button('+ Add '+title,()=>{
        add(values.length);
        values.push(title+' '+(values.length+1));changed();render();
        side.querySelectorAll('input')[values.length-1].select();
      },'docs-quiet'));
    }
    render();
    return side;
  }
  function editChecks(host,f,answers,changed){
    const marks=answers[f.id]??=[];
    const settings=el('div','docs-check-design');
    settings.append(editLabels(f.options,'Item',i=>removeMark(marks,i),()=>{},changed));
    host.append(settings);
  }
  function editColumns(host,f,answers,changed){
    const {columns,rows}=entryData(f,answers);
    f.columns=columns;
    answers[f.id]=rows;
    const settings=el('div','docs-check-design docs-columns-design');
    if(f.rows){
      // Keep the answers paired with their prompts, including any rows added
      // while filling in the form after the predefined prompts.
      settings.append(editLabels(f.rows,'Row',i=>removeEntry(rows,i),i=>rows.splice(i,0,{cells:[]}),changed));
    }
    const side=el('div','docs-column-list');
    function render(){
      side.replaceChildren(el('b','','Columns'));
      columns.forEach((col,i)=>{
        const line=el('div','docs-inline');
        const label=input('short',col.label,'Column '+(i+1),v=>{col.label=v;changed();});
        label.maxLength=80;
        const inUse=()=>rows.some(row=>hasValue(row.cells[i]));
        const type=selector(entryTypes,col.type,'Column '+(i+1)+' type',next=>{
          if(inUse()&&!confirm('Changing this column type will clear its responses. Continue?')){
            type.value=col.type;return;
          }
          for(const row of rows)row.cells[i]=null;
          col.type=next;
          if(choiceType(next)&&!col.options.length)col.options=['Yes','No'];
          changed();render();
        });
        const remove=button('×',()=>{
          if(inUse()&&!confirm('Remove this column and its responses?'))return;
          columns.splice(i,1);
          for(const row of rows)row.cells.splice(i,1);
          changed();render();
        },'docs-quiet');
        remove.setAttribute('aria-label','Remove column '+(i+1));
        remove.disabled=columns.length<=1;
        line.append(label,type,remove);
        side.append(line);
        if(choiceType(col.type)){
          const choices=el('label','docs-choice-list','Choices, separated by commas');
          const options=input('short',col.options.join(', '),'Column '+(i+1)+' choices',v=>{
            const list=optionList(v);
            if(list.length){col.options=list;changed();}
          });
          options.onblur=()=>{options.value=col.options.join(', ');};
          if(inUse()){
            options.disabled=true;
            choices.textContent='Clear responses in this column before changing its choices.';
          }
          choices.append(options);side.append(choices);
        }
      });
      side.append(button('+ Add Column',()=>{
        columns.push(column('Column '+(columns.length+1),'check'));
        changed();render();
        side.querySelector('.docs-inline:last-of-type input').select();
      },'docs-quiet'));
      if(columns.filter(c=>c.type==='check').length>1){
        const single=el('label','docs-single');
        const caption='One check per row';
        const toggle=input('check',f.single,caption,on=>{
          if(on&&rows.some(row=>columns.filter((col,i)=>col.type==='check'&&row.cells[i]).length>1)){
            toggle.checked=false;
            alert('Clear extra checks in each row before switching to one check per row.');return;
          }
          f.single=on;changed();
        });
        single.append(toggle,el('span','',caption));side.append(single);
      }
    }
    render();settings.append(side);
    host.append(settings);
  }
  function editSeparator(line,f,controls,all,index,moveTo,changed){
    line.classList.add('docs-separator-design');
    const settings=el('div','docs-separator-settings');
    const current=separatorStyle(f);
    let sample=showSeparator(f);
    function refresh(){
      const next=showSeparator(f);
      sample.replaceWith(next);sample=next;changed();
    }
    const style=selector(separatorStyles,current.style,'Separator style',v=>{f.style=v;refresh();});
    const color=input('color',current.color,'Separator color',v=>{f.color=v;refresh();});
    color.title='Separator color';
    const position=selector({0:'Below title'},0,'Separator position',v=>moveTo(Number(v)));
    position.title='Separator position';
    function positions(){
      position.length=1;
      for(const other of all){
        if(other===f)continue;
        const name=other.type==='separator'?'separator':other.label?.trim()||types[other.type]||'field';
        position.add(new Option('After '+name,position.length));
      }
      position.value=String(index);
    }
    positions();
    // Labels may have changed since this row was drawn.
    position.addEventListener('focus',positions);
    settings.append(position,style,color);
    line.append(el('span','','Separator'),settings,controls,sample);
  }
  function design(parent,data,changed){
    const bar=el('div','docs-inline docs-add-fields');
    const fields=el('div','docs-fields');
    parent.append(bar,fields);
    function focusSeparator(index){
      const line=fields.children[index];
      line.scrollIntoView({block:'center'});
      line.querySelector('select').focus({preventScroll:true});
    }
    for(const [type,name] of Object.entries(types)){
      bar.append(button('+ '+name,()=>{
        const defaults={choice:['Yes','No'],checks:['First item','Second item']};
        const item=type==='separator'?newSeparator(data.template):field(name,type,defaults[type]);
        if(type==='table')item.columns=[column('Entry'),column('Done','check'),column('Notes','notes')];
        if(type==='matrix')Object.assign(item,{rows:['First row','Second row'],single:true,
          columns:['Yes','Not yet','N/A'].map(label=>column(label,'check'))});
        data.fields.push(item);
        changed();render();
        if(type==='separator')focusSeparator(data.fields.length-1);
        else fields.lastChild.querySelector('input').select();
      },type==='table'?'docs-add-table':''));
    }
    function render(){
      fields.replaceChildren();
      data.fields.forEach((f,i)=>{
        const line=el('div','docs-field-design');
        const controls=el('div','docs-inline');
        const moveTo=index=>{
          data.fields.splice(i,1);
          data.fields.splice(index,0,f);
          changed();render();
          if(f.type==='separator')focusSeparator(index);
        };
        const up=button('↑',()=>moveTo(i-1)),down=button('↓',()=>moveTo(i+1));
        up.disabled=i===0;down.disabled=i===data.fields.length-1;
        up.setAttribute('aria-label','Move field up');down.setAttribute('aria-label','Move field down');
        controls.append(up,down,button('Remove',()=>{
          if(data.answers[f.id]&&!confirm('Remove this field and its responses?'))return;
          data.fields.splice(i,1);delete data.answers[f.id];changed();render();
        },'docs-quiet'));
        if(f.type==='separator'){
          editSeparator(line,f,controls,data.fields,i,moveTo,changed);
          fields.append(line);return;
        }
        const title=input('short',f.label,'Field label',v=>{f.label=v;changed();});
        title.maxLength=130;
        let kind=el('span','',f.type==='matrix'?'Named rows':types[f.type]||'Timed intervals');
        if(f.type in inputTypes){
          kind=selector(inputTypes,f.type,'Input type',next=>{
            if(hasValue(data.answers[f.id])&&!confirm('Changing this input will clear its answer. Continue?')){
              kind.value=f.type;return;
            }
            delete data.answers[f.id];f.type=next;
            if(next==='choice'&&!f.options.length)f.options=['Yes','No'];
            changed();render();
          });
        }
        line.append(kind,title,controls);
        if(f.type==='intervals')line.append(intervalLength(f,changed));
        if(f.type==='checks')editChecks(line,f,data.answers,changed);
        if(f.type==='table'||f.type==='matrix')editColumns(line,f,data.answers,changed);
        if(f.type==='choice'){
          const options=el('label','','Choices, separated by commas');
          const config=input('short',f.options.join(', '),'Field options',v=>{
            const entries=optionList(v);
            if(entries.length){f.options=entries;changed();}
          });
          config.onblur=()=>{config.value=f.options.join(', ');};
          if(data.answers[f.id]){
            config.disabled=true;
            options.textContent='To change these options, make a blank copy first.';
          }
          options.append(config);
          line.append(options);
        }
        fields.append(line);
      });
    }
    render();
  }
  window.TeacherTilesDocumentForms={templates,templateKey,blank,design,fill,entryData,entryWidths,separatorStyle,summarize,sampleLine,sampleSeconds,sampleTarget,isPeer,totalSamples};
})();

;
(() => {
  'use strict';
  // A single page layout feeds the on-screen preview, browser print and PDF.
  // Units are points on US Letter paper. Only the PDF button loads jsPDF.
  const width=612,height=792,left=39,right=width-left,span=right-left,bottom=740;
  const ink='#1c3048',muted='#51657b',line='#cad5e2',pale='#f5f8fc';
  const accents={blue:'#285fb2',amber:'#945912',teal:'#116c72',rose:'#a63f56',violet:'#6347ac'};
  const measure=document.createElement('canvas').getContext('2d');
  const forms=window.TeacherTilesDocumentForms;
  const font=(size,bold)=>(bold?'bold ':'')+size+'px Arial, sans-serif';
  function wrap(value,max,size,bold=false){
    measure.font=font(size,bold);
    // Leave room for small differences between Arial and PDF Helvetica.
    const fits=s=>measure.measureText(s).width<=max-2;
    const chunks=[];
    for(const paragraph of String(value??'').split(/\r?\n/)){
      let row='';
      for(const word of paragraph.trim().split(/\s+/)){
        const next=row?row+' '+word:word;
        if(fits(next)){row=next;continue;}
        if(row)chunks.push(row);
        row='';
        if(fits(word)){row=word;continue;}
        for(const char of word){
          if(!fits(row+char)){chunks.push(row);row='';}
          row+=char;
        }
      }
      chunks.push(row);
    }
    return chunks;
  }
  function layout({title,body}){
    const {fields,answers}=body;
    const template=forms.templateKey(body.template);
    const [, ,theme]=forms.templates[template]||forms.templates.custom;
    const accent=accents[theme]||accents.blue;
    const dense=['observation','fba','boss'].includes(template);
    const pages=[];
    let ops,y;
    const rect=(x,y,w,h,fill,stroke)=>ops.push({op:'rect',x,y,w,h,fill,stroke});
    const rule=(x,y,x2,y2,color=line,weight=.65,dash,round=false)=>ops.push({op:'rule',x,y,x2,y2,color,weight,dash,round});
    const text=(value,x,y,size=10,bold=false,color=ink,center=false)=>{
      if(value!==''&&value!=null)ops.push({op:'text',value:String(value),x,y,size,bold,color,center});
    };
    function box(x,y,on){
      rect(x,y,10,10,on?accent:'#ffffff',on?accent:'#8ea0b5');
      if(on){
        rule(x+2,y+5,x+4.3,y+7.3,'#ffffff',1.3);
        rule(x+4.3,y+7.3,x+8.3,y+2.4,'#ffffff',1.3);
      }
    }
    function lines(list,x,base,size=10,bold=false,color=ink,step=13,center=false){
      list.forEach((s,i)=>text(s,x,base+i*step,size,bold,color,center));
    }
    function begin(){
      ops=[];pages.push(ops);
      const first=pages.length===1;
      const label=wrap(title.trim()||'Untitled Form',span,first?21:13,true);
      y=first?53:46;
      lines(label,left,y,first?21:13,true,ink,first?24:16);
      y+=(label.length-1)*(first?24:16)+19;
    }
    // Defer the line until we know whether the next block fits on this page.
    let pendingSeparator;
    function ensure(h){
      if(y+h+(pendingSeparator?18:0)>bottom)begin();
      if(pendingSeparator){
        separator(pendingSeparator);
        pendingSeparator=null;
      }
    }
    function separator(f){
      const {style,color}=forms.separatorStyle(f);
      const mid=y+7;
      if(style==='double'){
        rule(left,mid-1.5,right,mid-1.5,color,1);
        rule(left,mid+1.5,right,mid+1.5,color,1);
      }else if(style==='dotted')rule(left+1,mid,right-1,mid,color,2,[.1,4.5],true);
      else if(style==='dashed')rule(left,mid,right,mid,color,1.4,[5,4]);
      else rule(left,mid,right,mid,color,style==='thick'?3:1);
      y+=18;
    }
    function section(label,after=33){
      const titleLines=wrap(label,span,12,true);
      const h=titleLines.length*15+(dense?8:12);
      ensure(h+after);
      lines(titleLines,left,y+13,12,true,ink,15);
      y+=h;
    }
    function pair(items){
      const w=(span-18)/2;
      const data=items.map(f=>({
        label:wrap(f.label,w,9,true),
        value:wrap(answers[f.id],w,11)
      }));
      const heads=Math.max(...data.map(d=>d.label.length));
      const count=Math.max(...data.map(d=>d.value.length));
      let start=0;
      do{
        ensure(heads*11+30);
        const length=Math.min(count-start,Math.floor((bottom-y-heads*11-15)/14));
        data.forEach(({label,value},index)=>{
          const x=left+index*(w+18);
          lines(label,x,y+9,9,true,muted,11);
          lines(value.slice(start,start+length),x,y+heads*11+14,11,false,ink,14);
          rule(x,y+heads*11+length*14+5,x+w,y+heads*11+length*14+5);
        });
        y+=heads*11+length*14+(dense?10:15);
        start+=length;
      }while(start<count);
    }
    function notes(f){
      const label=wrap(f.label,span,10,true);
      const value=wrap(answers[f.id],span,10.5);
      while(value.length<2)value.push('');
      let offset=0;
      const step=dense?17:20;
      while(offset<value.length){
        ensure(label.length*13+Math.min(3,value.length-offset)*step);
        lines(label,left,y+10,10,true,ink);y+=label.length*13;
        const count=Math.min(value.length-offset,Math.floor((bottom-y)/step));
        for(let i=0;i<count;i++){
          text(value[offset++],left,y+step-5,10.5);
          rule(left,y+step-2,right,y+step-2);
          y+=step;
        }
        y+=dense?4:9;
      }
    }
    function checks(labels,marks,heading){
      if(!labels.length)return;
      const w=(span-16)/2;
      const rows=[];
      for(let i=0;i<labels.length;i+=2){
        const group=labels.slice(i,i+2).map(s=>wrap(s,w-19,10));
        const h=Math.max(...group.map(row=>row.length))*13+(dense?6:9);
        rows.push({group,h,i});
      }
      // Keep short groups together. For long lists reserve the first four rows.
      const reserved=rows.slice(0,4).reduce((sum,row)=>sum+row.h,0);
      if(heading!==undefined)section(heading,reserved);
      else ensure(reserved);
      for(const {group,h,i} of rows){
        ensure(h);
        group.forEach((row,j)=>{
          const x=left+j*(w+16);
          box(x,y+2,!!marks[i+j]);
          lines(row,x+17,y+11);
        });
        y+=h;
      }
      y+=dense?3:6;
    }
    function cellValue(field,value){
      if(field.type==='check')return Boolean(value);
      if(field.type==='checks')return field.options.map((label,i)=>({label,on:Boolean(value?.[i])}));
      return value??'';
    }
    function cellLines(value,w,size,bold){
      if(typeof value==='boolean')return value;
      if(!Array.isArray(value))return wrap(value,w-12,size,bold);
      return value.flatMap(({label,on})=>wrap(label,w-26,size).map((part,i)=>({part,on:i===0?on:null})));
    }
    function listLine(item,x,base,size){
      if(item.on!==null)box(x,base-8,item.on);
      text(item.part,x+14,base,size);
    }
    function entryDetails(extras,index,name){
      for(const field of extras||[]){
        const value=cellLines(cellValue(field,field.value),span-8,10);
        const isCheck=typeof value==='boolean';
        const label=wrap((name||'Entry '+(index+1))+'  /  '+field.label,span-(isCheck?32:16),9,true);
        ensure(label.length*12+(isCheck?12:25));
        if(isCheck)box(left+8,y+3,value);
        lines(label,left+(isCheck?24:8),y+12,9,true,muted,12);
        y+=label.length*12+4;
        if(!isCheck)for(const part of value){
          ensure(15);
          if(typeof part==='string')text(part,left+8,y+10);
          else listLine(part,left+8,y+10,10);
          y+=15;
        }
        rule(left,y+1,right,y+1);y+=6;
      }
    }
    // Rows taller than the remaining space continue on another page with a
    // repeated header. No canvas clipping or hidden editor scrollbars in print.
    function grid(headers,rows,widths,{matrix=false,compact=false,flags=[],extras=[],heading}={}){
      const size=compact?8.5:9.5;
      const heads=headers.map((v,i)=>wrap(v,widths[i]-12,9,true));
      const hh=Math.max(...heads.map(h=>h.length))*11+13;
      if(hh>160){
        // A legacy log can contain arbitrarily long column names. Stack it
        // instead of repeatedly breaking pages to fit a header taller than a page.
        if(heading!==undefined)section(heading,55);
        rows.forEach((row,index)=>{
          headers.forEach((name,i)=>{
            ensure(55);
            for(const label of wrap(name,span,9,true)){ensure(14);text(label,left,y+9,9,true,muted);y+=13;}
            const cell=cellLines(row[i],span,10);
            if(typeof cell==='boolean'){ensure(17);box(left,y+2,cell);y+=17;}
            else for(const part of cell){
              ensure(18);
              if(typeof part==='string')text(part,left,y+11);
              else listLine(part,left,y+11,10);
              y+=17;
            }
            y+=4;
          });
          entryDetails(extras[index],index,matrix&&row[0]);
        });
        return;
      }
      function draw(cells,h,header=false,stripe=false,showMarks=true){
        let x=left;
        cells.forEach((cell,i)=>{
          const w=widths[i];
          rect(x,y,w,h,header?'#e9eff6':stripe?pale:'#ffffff',line);
          if(typeof cell==='boolean'){
            if(showMarks)box(x+(w-10)/2,y+(h-10)/2,cell);
          }else{
            const step=header?11:12;
            const center=header&&flags[i];
            const base=y+(h-cell.length*step)/2+9;
            if(typeof cell[0]==='object')cell.forEach((item,k)=>listLine(item,x+6,base+k*step,size));
            else lines(cell,x+(center?w/2:6),base,header?9:size,header||(matrix&&i===0),header?muted:ink,step,center);
          }
          x+=w;
        });
        y+=h;
      }
      const minHeight=matrix?27:compact?17:dense?36:42;
      const padding=compact?5:10;
      let needHeader=true;
      rows.forEach((row,i)=>{
        const cells=widths.map((w,j)=>cellLines(row[j],w,size,matrix&&j===0));
        const count=Math.max(1,...cells.map(c=>c.length||0));
        let offset=0;
        while(offset<count){
          const rowHeight=Math.max(minHeight,12*(count-offset)+padding);
          const desired=rowHeight+hh>bottom-150?minHeight:rowHeight;
          if(i===0&&offset===0&&heading!==undefined)section(heading,hh+desired);
          if(y+desired+(needHeader?hh:0)>bottom){begin();needHeader=true;}
          if(needHeader){draw(heads,hh,true);needHeader=false;}
          const length=Math.min(count-offset,Math.floor((bottom-y-padding)/12));
          draw(cells.map(c=>typeof c==='boolean'?c:c.slice(offset,offset+length)),Math.max(minHeight,12*length+padding),false,i%2,offset===0);
          offset+=length;
        }
        if(extras[i]?.length){
          const page=pages.length;
          entryDetails(extras[i],i,matrix&&row[0]);
          if(pages.length!==page)needHeader=true;
        }
      });
      y+=dense?8:13;
    }
    function entries(f){
      const {columns,rows}=forms.entryData(f,answers);
      if(!rows.length)return;
      const named=f.type==='matrix';
      // Keep wide custom tables legible on paper. Repeat row names or numbers
      // in each group of columns so responses can still be matched.
      for(let start=0;start<columns.length;start+=7){
        const part=columns.slice(start,start+7);
        const weights=forms.entryWidths(named,part);
        const total=weights.reduce((sum,w)=>sum+w,0);
        const widths=weights.map((weight,i)=>!i&&!named?25:weight*(named?span:span-25)/(named?total:total-weights[0]));
        const values=rows.map((row,i)=>[f.rows?.[i]??row.name??String(i+1),
          ...part.map((col,j)=>cellValue(col,row.cells[start+j]))]);
        grid([named?'Item':'#',...part.map(col=>col.label)],values,widths,{
          heading:f.label+(start?' (continued)':''),
          matrix:named,flags:[false,...part.map(col=>col.type==='check')],
          extras:start+part.length===columns.length?rows.map(row=>row.extras):[]
        });
      }
    }
    function intervals(field,rows){
      const summary=[false,true].map(peer=>{
        const d=forms.summarize(rows,peer);
        return [peer?'Peer':'Student',d.count,d.engaged,d.active,d.passive,d.off,...d.details];
      });
      if(rows.length){
        grid(['Group','Count','Engaged','Active','Passive','Off task','Motor','Verbal','Passive off task'],summary,[75,49,63,54,56,57,57,57,66],{compact:true});
        const peers=rows.filter((r,i)=>forms.isPeer(i)&&r.engagement);
        const direct=peers.filter(r=>r.instruction).length;
        ensure(21);
        text('Direct instruction on peer checks: '+direct+' of '+peers.length+'     /     Skipped: '+rows.filter(r=>!r.engagement).length,left,y+7,9,true,muted);y+=22;
      }
      const samples=rows.length?rows:Array(forms.totalSamples).fill(null);
      const entries=samples.map((r,i)=>[
        i+1,forms.sampleTarget(i),forms.sampleSeconds(r||field)+'s',r?(r.engagement||'Skipped'):'',
        r?.events.join(', ')||'',forms.isPeer(i)&&r?.engagement?(r.instruction?'Yes':'No'):''
      ]);
      grid(['#','Observe','Length','Engagement','Off-task behavior','Direct instruction'],entries,[32,65,55,102,176,104],{compact:true});
    }
    begin();
    const short=f=>['short','time','date','number'].includes(f?.type);
    for(let i=0;i<fields.length;i++){
      const f=fields[i],value=answers[f.id];
      if(short(f)){pair(short(fields[i+1])?[f,fields[++i]]:[f]);continue;}
      if(f.type==='separator'){
        if(pendingSeparator)ensure(0);
        pendingSeparator=f;
      }
      else if(f.type==='section')section(f.label,60);
      else if(f.type==='notes')notes(f);
      else if(f.type==='check'){
        const items=[f];
        while(fields[i+1]?.type==='check')items.push(fields[++i]);
        checks(items.map(item=>item.label),items.map(item=>answers[item.id]));
      }else if(f.type==='checks'||f.type==='choice'){
        checks(f.options,f.type==='choice'?f.options.map(s=>s===value):value||[],f.label);
      }else if(f.type==='matrix'||f.type==='table'){
        entries(f);
      }else if(f.type==='intervals'){
        section(f.label,90);
        intervals(f,value||[]);
      }
    }
    if(pendingSeparator)ensure(0);
    pages.forEach((page,i)=>{
      ops=page;rule(left,752,right,752);
      text(templatesLabel(template),left,767,8.5,true,muted);
      text((i+1)+' / '+pages.length,right-13,767,9,true,muted,true);
    });
    return pages;
  }
  function templatesLabel(key){
    return key==='boss'?'BOSS-style observation':(forms.templates[key]?.[0]||'Form');
  }
  const SVG='http://www.w3.org/2000/svg';
  function svgNode(name,attrs){
    const node=document.createElementNS(SVG,name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  }
  function render(pages,host){
    host.replaceChildren();
    pages.forEach((ops,index)=>{
      const page=svgNode('svg',{viewBox:'0 0 '+width+' '+height,class:'docs-page','aria-label':'Page '+(index+1)+' of '+pages.length});
      for(const item of ops){
        const {x,y,w,h,fill,stroke,op,color,weight,x2,y2,size,bold,center,value}=item;
        if(op==='rect')page.append(svgNode('rect',{x,y,width:w,height:h,fill,stroke:stroke||'none','stroke-width':.65}));
        if(op==='rule'){
          const line=svgNode('line',{x1:x,y1:y,x2,y2,stroke:color,'stroke-width':weight});
          if(item.dash)line.setAttribute('stroke-dasharray',item.dash.join(' '));
          if(item.round)line.setAttribute('stroke-linecap','round');
          page.append(line);
        }
        if(op==='text'){
          const label=svgNode('text',{x,y,fill:color,'font-size':size,'font-weight':bold?'bold':'normal','text-anchor':center?'middle':'start','font-family':'Arial, sans-serif'});
          label.textContent=value;
          page.append(label);
        }
      }
      host.append(page);
    });
  }
  let loading;
  function loadPDF(){
    if(window.jspdf?.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='presentations/vendor/jspdf-4.2.1.umd.min.js';
      script.onload=()=>window.jspdf?.jsPDF?resolve(window.jspdf.jsPDF):reject();
      script.onerror=reject;
      document.head.append(script);
    }).catch(()=>{loading=null;throw Error('The PDF library could not load. Try again or use Print.');});
    return loading;
  }
  // The built-in PDF font covers Western text. Paint other scripts with the
  // browser font fallback so student references are never silently mangled.
  function drawLabel(pdf,item){
    const {value,x,y,size,bold,color,center}=item;
    if(/^[\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/.test(value)){
      pdf.setFont('helvetica',bold?'bold':'normal');
      pdf.setFontSize(size);pdf.setTextColor(color);
      pdf.text(value,x,y,{align:center?'center':'left'});
    }else{
      measure.font=font(size,bold);
      const w=Math.ceil(measure.measureText(value).width)+4,h=size*2;
      const canvas=document.createElement('canvas');
      canvas.width=w*4;canvas.height=h*4;
      const ctx=canvas.getContext('2d');
      ctx.scale(4,4);ctx.fillStyle=color;ctx.font=measure.font;
      ctx.fillText(value,2,size*1.3);
      pdf.addImage(canvas,'PNG',x-(center?w/2:2),y-size*1.3,w,h);
    }
  }
  async function download(file,stillOpen){
    const PDF=await loadPDF();
    if(!stillOpen())return;
    const pdf=new PDF({unit:'pt',format:'letter',compress:true,putOnlyUsedFonts:true});
    layout(file).forEach((ops,index)=>{
      if(index)pdf.addPage();
      for(const item of ops){
        const {x,y,w,h,fill,stroke,op,color,weight,x2,y2}=item;
        if(op==='rect'){
          pdf.setFillColor(fill);
          if(stroke){pdf.setLineWidth(.65);pdf.setDrawColor(stroke);}
          pdf.rect(x,y,w,h,stroke?'FD':'F');
        }
        if(op==='rule'){
          pdf.setLineWidth(weight);pdf.setDrawColor(color);
          if(item.dash)pdf.setLineDashPattern(item.dash,0);
          if(item.round)pdf.setLineCap('round');
          pdf.line(x,y,x2,y2);
          if(item.round)pdf.setLineCap('butt');
          if(item.dash)pdf.setLineDashPattern([],0);
        }
        if(op==='text')drawLabel(pdf,item);
      }
    });
    const title=file.title.replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').trim()||'Form';
    pdf.save(title+'.pdf');
  }
  window.TeacherTilesFormOutput={layout,render,download};
})();

;
(() => {
  'use strict';
  const forms=window.TeacherTilesDocumentForms;
  const templates=forms.templates;
  const formOutput=window.TeacherTilesFormOutput;
  const $=(selector,host=document)=>host.querySelector(selector);
  const user=()=>window.TeacherTilesAuth?.user?.uid||'';
  const membership=()=>window.TeacherTilesPlanAccess.premium();
  const labels={document:'Document',form:'Form',sheet:'Spreadsheet',preset:'Form Preset'};
  const paths={
    back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    week:'M3 5h18v16H3z M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4',
    iep:'M4 4h16v16H4z M9 9h7M9 14h5M9 17h3',
    plan504:'M3 3h18v18H3z M7 9h10M7 13h10M7 17h6',
    folder:'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    document:'M5 3h9l5 5v13H5z M14 3v5h5M8 12h8M8 16h6',
    sheet:'M3 4h18v16H3z M3 9h18M3 14h18M9 9v11M15 9v11',
    preset:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5zM9 8h6M9 11h4',
    edit:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
    custom:'M5 4h14v16H5z M9 9h6M9 13h6M9 17h3',
    observation:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    abc:'M5 6h14M15 2l4 4-4 4M19 18H5M9 14l-4 4 4 4',
    fba:'M4 4h12v5M4 4v16h7M8 8h4M8 12h2M19 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 18l4 4',
    boss:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 14V9M9 2h6M12 2v4M18 8l2-2',
    intervention:'M4 3v17h17M7 15l4-5 3 2 6-8M15 4h5v5',
    copy:'M8 8h12v13H8z M4 16V3h11',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
    privacy:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',save:'M4 3h13l3 3v15H4z M8 3v6h8V3M8 21v-7h8v7'
  };
  const symbol=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>';
  function el(tag,cls,text){
    const node=document.createElement(tag);
    node.className=cls||'';
    if(text!=null)node.textContent=text;
    return node;
  }
  function button(label,icon,handler,cls='',compact=false){
    const b=el('button',cls);
    b.type='button';b.title=label;b.setAttribute('aria-label',label);
    if(icon)b.innerHTML=symbol(icon);
    if(!compact)b.append(document.createTextNode(label));
    b.addEventListener('click',handler);
    return b;
  }
  const root=el('section');
  root.id='documents-tool';
  root.hidden=true;
  root.setAttribute('role','dialog');root.setAttribute('aria-label','Forms & Documents');
  root.setAttribute('aria-modal','true');
  document.body.append(root);

  // Titles are decrypted only for this account's library. Never cache student
  // work in browser storage, board metadata, telemetry or developer reports.
  let owner='',epoch=0,items=[],cursor=null,ready=false,working=false,editor=null,picker=null;
  let filter='all',query='',notice,library,grid,limit,dialog;
  const access=()=>TeacherTilesPlanAccess.get('documents',items,Boolean(cursor));
  function active(token){return token===epoch&&owner&&user()===owner;}
  function check(token){
    if(!active(token))throw Error('Your account changed. Reopen Forms & Documents.');
  }
  async function request(data,token){
    check(token);
    const {data:result}=await TeacherTilesAuth.call('documents',data);
    check(token);
    return result;
  }
  async function cipher(token){
    check(token);
    const box=await TeacherTilesAuth.documentCipher(owner);
    check(token);
    return box;
  }
  async function decode(item,box,body=false){
    const {id,kind}=item;
    const file={...item,title:await box.open(id,kind,'title',item.title)};
    if(body)file.body=await box.open(id,kind,'body',item.body);
    return file;
  }
  function say(text='',error=false){
    notice.textContent=text;
    notice.hidden=!text;
    notice.classList.toggle('docs-error',error);
  }
  function displayError(e){
    if(e.details?.documentLimit)upgrade();
    say(e.message||'Could not save changes. Try again.',true);
  }
  function upgrade(){
    TeacherTilesPlanAccess.upgrade('documents');
  }
  function canCreate(){
    if(!ready)return false;
    if(!membership()&&items.length>=TeacherTilesPlanAccess.limits.documents){upgrade();return false;}
    return true;
  }
  async function busy(fn){
    if(working)return;
    const token=epoch;
    working=true;root.setAttribute('aria-busy','true');
    try{await fn(token);}
    catch(e){if(active(token))displayError(e);}
    finally{if(token===epoch){working=false;root.removeAttribute('aria-busy');}}
  }
  function updateItem(info){
    items=[info,...items.filter(item=>item.id!==info.id)];
  }
  async function write(file,body,token){
    const {kind,id,revision}=file;
    const title=file.title.trim()||'Untitled '+labels[kind];
    const box=await cipher(token);
    const data={action:revision?'save':'create',id,kind,expectedRevision:revision,
      title:await box.seal(id,kind,'title',title),body:await box.seal(id,kind,'body',body)};
    let saved;
    try{
      saved=await request(data,token);
    }catch(error){
      // A timeout may arrive after the write committed. Confirm this exact
      // encrypted revision before asking the teacher to save a second copy.
      if(!active(token)||!['functions/unavailable','functions/deadline-exceeded'].includes(error.code))throw error;
      const record=await request({action:'load',id},token).catch(()=>null);
      if(record?.title!==data.title||record.body!==data.body)throw error;
      saved={id,kind,revision:record.revision,updatedAt:record.updatedAt};
    }
    updateItem({...saved,title});
    return saved;
  }
  async function load(item,token){
    if(!access().allowed(item.id))throw Error('Choose your unlocked files before opening this item.');
    const record=await request({action:'load',id:item.id},token);
    const file=await decode(record,await cipher(token),true);
    check(token);
    if(!access().allowed(item.id))throw Error('This file is locked.');
    return file;
  }
  function modal(title,build){
    const d=el('dialog','docs-dialog');
    d.setAttribute('aria-label',title);
    const close=()=>d.close();
    const head=el('div','docs-between');
    head.append(el('h2','',title),button('Close','close',close,'docs-quiet',true));
    d.append(head);
    build(d,close);
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};
    d.onkeydown=e=>e.stopPropagation();
    (document.fullscreenElement||document.body).append(d);
    dialog=d;d.showModal();
  }
  function info(){
    modal('Privacy & Guidance',d=>{
      for(const p of document.querySelectorAll('#terms-forms-documents p')){
        d.append(el('p','',p.textContent));
      }
    });
  }
  const betaBadge=()=>el('span','profile-tool-beta','BETA');
  function heading(back,action){
    const bar=el('header','docs-header');
    bar.append(button(back,'back',action,'profile-tool-back'));
    notice=el('div','docs-notice');
    notice.setAttribute('role','status');notice.hidden=true;
    sizeWatcher?.disconnect();renderShelf=null;
    root.replaceChildren(bar,notice);
    return bar;
  }
  function thumbnail(key){
    const color=key==='preset'?'violet':templates[key][2];
    const scene=el('div','docs-art docs-art-'+color);
    scene.dataset.art=key;
    const paper=el('span','docs-paper');
    paper.innerHTML=symbol(key)+'<i></i><i></i><i></i><i></i>';
    scene.append(paper);
    return scene;
  }
  let sizeWatcher,renderShelf,presetStart=0,presetFilter='All';
  const presetGroups={
    All:Object.keys(templates).sort((a,b)=>Number(templates[a][3]==='soon')-Number(templates[b][3]==='soon')),
    'My Presets':[],
    'Blank Templates':['document','sheet','custom'],
    Observations:['observation','abc','boss'],
    Services:['fba','intervention','week','iep','plan504']
  };
  function personalCard(item,policy){
    const card=el('div','docs-personal-preset');
    const use=button('Use preset '+item.title,'',()=>openItem(item,'blank'),'docs-template',true);
    const caption=el('b');
    caption.append(el('span','',item.title));
    use.append(thumbnail('preset'),caption);
    card.append(use,button('Edit preset '+item.title,'edit',()=>openItem(item),'docs-edit-preset',true));
    policy.decorate(card,item);
    return card;
  }
  function presetShelf(){
    const nav=el('div','docs-preset-nav docs-between');
    const filters=el('div','docs-tabs');
    filters.setAttribute('role','group');filters.setAttribute('aria-label','Preset category');
    const shelf=el('div','docs-preset-shelf');
    const cards=el('div','docs-templates');
    const pager=el('div','docs-vertical-pager');
    const index=el('span');
    index.setAttribute('aria-live','polite');
    let columns=0,rows=0;
    function top(row){
      const target=cards.children[row*columns];
      return target?Math.min(target.offsetTop-cards.firstElementChild.offsetTop,cards.scrollHeight-cards.clientHeight):0;
    }
    function reflect(){
      if(!rows)return;
      let row=0;
      while(row<rows-1&&cards.scrollTop>=(top(row)+top(row+1))/2)row++;
      presetStart=row*columns;
      const text=(row+1)+' / '+rows;
      if(index.textContent!==text)index.textContent=text;
      prev.disabled=row===0;next.disabled=row===rows-1;
      cards.classList.toggle('docs-more-above',!prev.disabled);
      cards.classList.toggle('docs-more-below',!next.disabled);
    }
    function move(delta){
      const row=Math.max(0,Math.min(rows-1,Math.floor(presetStart/columns)+delta));
      cards.scrollTo({top:top(row),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    const prev=button('Previous presets','back',()=>move(-1),'docs-arrow',true);
    const next=button('Next presets','next',()=>move(1),'docs-arrow',true);
    function resize(){
      columns=Number(getComputedStyle(cards).getPropertyValue('--preset-count'))||8;
      rows=Math.ceil(cards.childElementCount/columns);
      pager.hidden=rows<=1;
      cards.scrollTop=top(Math.min(rows-1,Math.floor(presetStart/columns)));
      reflect();
    }
    function show(policy=access()){
      for(const tab of filters.children)tab.setAttribute('aria-pressed',String(tab.textContent===presetFilter));
      cards.replaceChildren();
      if(presetFilter==='My Presets'){
        const add=button('New Preset','',createPreset,'docs-template docs-new-preset',true);
        add.disabled=!ready;
        const art=el('span','docs-art docs-art-violet');
        art.innerHTML=symbol('plus');
        add.append(art,el('b','','New Preset'));
        cards.append(add);
      }
      for(const key of presetGroups[presetFilter]){
        const [label,description,,group]=templates[key];
        const card=button(label,'',()=>create(key),'docs-template',true);
        const soon=group==='soon';
        card.title=description;card.disabled=soon||!ready;
        const art=thumbnail(key);
        if(soon){
          card.classList.add('docs-soon');
          card.setAttribute('aria-label',label+' · Coming Soon');
          art.append(el('span','docs-soon-label','Coming Soon'));
        }
        card.append(art,el('b','',label));
        cards.append(card);
      }
      if(presetFilter==='My Presets'||presetFilter==='All'){
        const personal=items.filter(i=>i.kind==='preset').sort((a,b)=>b.updatedAt-a.updatedAt);
        for(const item of personal)cards.append(personalCard(item,policy));
        if(presetFilter==='My Presets'&&cursor)cards.append(button('Load More Files','folder',()=>fetchPage(true),'docs-template'));
      }
      resize();
    }
    for(const label of Object.keys(presetGroups)){
      filters.append(button(label,'',()=>{
        if(presetFilter===label)return;
        presetFilter=label;presetStart=0;show();
      }));
    }
    pager.append(prev,index,next);
    nav.append(el('h2','','Start New'),filters);
    shelf.append(cards,pager);library.append(nav,shelf);
    cards.addEventListener('scroll',reflect,{passive:true});
    cards.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const current=e.target.closest('.docs-personal-preset')||e.target;
        const sibling=cards.children[[...cards.children].indexOf(current)+(e.key==='ArrowDown'?columns:-columns)];
        const target=sibling?.matches('button')?sibling:sibling?.querySelector('button:not([inert])');
        if(target&&!target.disabled){e.preventDefault();target.focus();}
      }
    });
    renderShelf=show;
    sizeWatcher=new ResizeObserver(resize);
    sizeWatcher.observe(cards);
  }
  function buildLibrary(){
    const bar=heading(picker?'Board':'Profile',leave);
    const brand=el('strong','docs-brand');
    brand.innerHTML=symbol('folder')+'Forms &amp; Documents';
    brand.append(betaBadge());
    bar.append(brand,button('Privacy & Guidance','privacy',info,'docs-guidance'));
    bar.firstElementChild.focus({preventScroll:true});
    library=el('main','docs-library');
    root.append(library);
    const intro=el('div','docs-between docs-intro');
    limit=el('div','docs-limit');
    intro.append(el('h1','',picker?'Open in '+(picker.kind==='sheet'?'Spreadsheet':'Rich Text'):'Your Documents'),limit);
    library.append(intro);
    if(picker){
      library.append(el('p','docs-warning','Opening a file replaces this tile’s content with a copy. Anyone who sees the board can see that copy.'));
    }else presetShelf();
    const shelf=el('div','docs-between docs-shelf');
    const tabs=el('div','docs-tabs');
    if(!picker){
      for(const [key,label] of Object.entries({all:'All Files',document:'Documents',form:'Forms',sheet:'Spreadsheets'})){
        const tab=button(label,'',()=>{filter=key;paintLibrary(false);});
        tab.dataset.filter=key;
        tabs.append(tab);
      }
    }
    const search=el('label','docs-search');
    search.innerHTML=symbol('search')+'<input type="search" aria-label="Search files" placeholder="Search files…">';
    $('input',search).value=query;
    $('input',search).oninput=e=>{query=e.target.value;paintLibrary(false);};
    shelf.append(tabs,search);
    grid=el('div','docs-grid');
    library.append(shelf,grid);
    paintLibrary();
  }
  function paintLibrary(refreshShelf=true){
    if(editor||root.hidden||!library)return;
    const policy=access();
    TeacherTilesPlanAccess.renderLimit(limit,'documents',items.length,{more:Boolean(cursor)});
    for(const button of library.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter));
    if(refreshShelf)renderShelf?.(policy);
    grid.replaceChildren();
    if(!owner){grid.textContent='Sign in to create and save files.';return;}
    const kind=picker?.kind||filter;
    const visible=items.filter(i=>(kind==='all'||i.kind===kind)&&i.title.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));
    for(const item of visible.sort((a,b)=>b.updatedAt-a.updatedAt)){
      const card=el('article','docs-card');
      const open=button(item.title,'',()=>openItem(item),'docs-card-open',true);
      const preview=thumbnail(item.kind==='form'?'custom':item.kind);
      open.append(preview,el('strong','',item.title),el('small','',labels[item.kind]+' · '+new Date(item.updatedAt).toLocaleDateString()));
      card.append(open);
      if(!picker){
        const tools=el('div','docs-card-tools');
        if(item.kind==='preset'||item.kind==='form'){
          const label=item.kind==='preset'?'Use Preset':'Use as Template';
          tools.append(button(label,'plus',()=>openItem(item,'blank'),'docs-quiet'));
        }
        tools.append(button('Duplicate','copy',()=>openItem(item,'copy'),'docs-quiet',true),
          button('Delete','trash',()=>remove(item),'docs-quiet',true));
        card.append(tools);
      }
      policy.decorate(card,item);
      grid.append(card);
    }
    if(!visible.length)grid.append(el('p','docs-empty',!ready?'Loading your library…':items.length?'No matching files.':'Your saved files will appear here.'));
    if(cursor)grid.append(button('Load More','',()=>fetchPage(true)));
    if(ready)policy.offer(grid);
  }
  async function fetchPage(more=false){
    const opened=epoch;
    await busy(async token=>{
      say();
      const page=await request({action:'list',cursor:more?cursor:null},token);
      const box=page.items.length?await cipher(token):null;
      const pageItems=await Promise.all(page.items.map(i=>decode(i,box)));
      check(token);
      if(!more)items=[];
      for(const item of pageItems)updateItem(item);
      ready=true;cursor=page.cursor;
      paintLibrary();
    });
    if(active(opened)&&!ready&&!working){
      grid.replaceChildren(button('Retry Loading Files','folder',()=>fetchPage()));
    }
  }
  function remove(item){
    modal('Delete File?',(d,close)=>{
      d.append(el('p','','“'+item.title+'” will be permanently deleted.'),
        button('Delete File','trash',()=>{
          close();
          busy(async token=>{
            await request({action:'delete',id:item.id,expectedRevision:item.revision},token);
            items=items.filter(row=>row.id!==item.id);
            paintLibrary();say('File deleted.');
          });
        },'docs-danger'));
    });
  }
  function create(key){
    if(working||templates[key]?.[3]==='soon'||!canCreate())return;
    const kind=['document','sheet'].includes(key)?key:'form';
    const body=kind==='form'?forms.blank(key):kind==='sheet'?{rows:32,cols:14}:{html:''};
    edit({id:crypto.randomUUID(),revision:0,title:kind==='form'?templates[key][0]:'Untitled '+labels[kind],kind,body},key==='custom');
  }
  // Definitions belong to the preset. Responses, check marks and timed observations
  // belong only to the completed form, even if we create a preset after filling it in.
  function blankCopy({template,fields}){
    return {template,fields:structuredClone(fields),answers:{}};
  }
  function createPreset(){
    if(working||!canCreate())return;
    edit({id:crypto.randomUUID(),revision:0,kind:'preset',title:'Untitled Preset',body:forms.blank('custom')});
  }
  function openItem(item,mode){
    if(mode&&!canCreate())return;
    busy(async token=>{
      const file=await load(item,token);
      if(picker){
        const {tile,kind}=picker;
        if(tile.isConnected&&kind===file.kind){
          if(kind==='sheet')tile._boardSetState(file.body);
          else tile._loadDocumentText(file.body);
          notifyBoardChanged('document-open');
        }
        leave();
        return;
      }
      if(mode){
        file.id=crypto.randomUUID();file.revision=0;
        if(mode==='blank'){
          file.kind='form';
          file.body=blankCopy(file.body);
        }
        else file.title=('Copy of '+file.title).slice(0,100);
      }
      edit(file);
      if(mode==='copy')await saveFromEditor();
    });
  }

  async function saveAsPreset(state){
    if(working||dialog?.open||state!==editor)return;
    state.cleanup?.pause?.();
    try{await flush();}
    catch(e){saveFailed(state,e);return;}
    if(state!==editor||dialog?.open||!canCreate())return;
    modal('Save as Preset',(d,close)=>{
      const label=el('label','','Preset name');
      const name=el('input');
      name.placeholder='e.g. Reading check-in';name.maxLength=100;name.autofocus=true;
      label.append(name);
      const note=el('p','docs-preset-note','Save the layout and fields without answers. Your original form stays unchanged. The preset counts as one file.');
      const status=el('p');
      status.setAttribute('role','status');
      const save=button('Save Preset','preset',async()=>{
        if(save.disabled||state!==editor)return;
        const cancel=$('button',d);
        save.disabled=name.disabled=cancel.disabled=true;
        d.oncancel=e=>e.preventDefault();
        status.classList.remove('docs-error');
        status.textContent='Saving…';
        const file={id:crypto.randomUUID(),kind:'preset',title:name.value.trim(),revision:0};
        try{
          await write(file,blankCopy(state.file.body),state.token);
          if(state!==editor)return;
          presetFilter='My Presets';presetStart=0;
          close();
          say('Preset saved to My Presets.');
        }catch(e){
          if(state!==editor)return;
          if(e.details?.documentLimit){close();upgrade();return;}
          d.oncancel=null;
          name.disabled=save.disabled=cancel.disabled=false;
          status.classList.add('docs-error');
          status.textContent=e.message||'Could not save this preset. Try again.';
        }
      },'docs-primary');
      save.disabled=true;
      name.oninput=()=>{save.disabled=!name.value.trim();};
      name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click();}};
      d.append(label,note,status,save);
    });
  }

  function edit(file,designNew=false){
    const state={file,token:epoch,dirty:false,version:0,cleanup:null,save:null};
    editor=state;
    const bar=heading('Documents',backToLibrary);
    const title=el('input','docs-title');
    title.value=file.title;title.maxLength=100;title.placeholder='Untitled '+labels[file.kind];
    title.setAttribute('aria-label','File name');
    const status=el('span','',file.revision?'Saved':'New file');
    const fileStatus=el('div','docs-status');
    fileStatus.append(betaBadge(),status);
    status.setAttribute('role','status');
    state.status=status;
    function changed(){
      if(state!==editor)return;
      state.dirty=true;
      state.version++;
      clearTimeout(state.timer);
      status.textContent='Unsaved';
      state.timer=setTimeout(saveFromEditor,1800);
    }
    title.oninput=()=>{file.title=title.value;changed();};
    title.onblur=()=>{title.value=file.title.trim()||'Untitled '+labels[file.kind];};
    const save=button('Save','save',saveFromEditor,'docs-primary');
    bar.append(title,fileStatus,button('Print','print',printFile,'docs-icon',true),save);
    const isPreset=file.kind==='preset';
    if(isPreset||file.kind==='form'){
      const tools=el('div','docs-form-tools docs-between');
      const tabs=el('div','docs-tabs');
      const stage=el('div','docs-scroll');
      const page=el('section','docs-form');
      const preview=el('div','docs-preview');
      const fields=el('div','docs-fields');
      const heading=el('h2','',title.value);
      const key=forms.templateKey(file.body.template);
      const preset=templates[key]||templates.custom;
      const mast=el('div','docs-mast docs-art-'+preset[2]);
      const mark=el('span','docs-mark');
      mark.innerHTML=symbol(templates[key]?key:'custom');
      const labels=el('div');
      const kind=isPreset?'Form Preset':key==='boss'?'Engagement Record':key==='custom'?'Custom Form':'Classroom Record';
      labels.append(el('small','',kind),heading);
      mast.append(mark,labels);
      page.append(mast,fields);
      const views={};
      let mode,visibleEditor,lastScroll=0;
      function show(view){
        if(view===mode)return;
        if(view==='preview')lastScroll=stage.scrollTop;
        mode=view;
        for(const [id,b] of Object.entries(views))b.setAttribute('aria-pressed',String(id===view));
        page.hidden=view==='preview';
        preview.hidden=!page.hidden;
        stage.scrollTop=0;
        if(view==='preview'){
          state.cleanup?.pause?.();
          formOutput.render(formOutput.layout(file),preview);
          return;
        }
        preview.replaceChildren();
        if(view===visibleEditor){stage.scrollTop=lastScroll;return;}
        visibleEditor=view;
        state.cleanup?.();state.cleanup=null;
        fields.replaceChildren();
        page.classList.toggle('is-designing',view==='design');
        if(view==='design')forms.design(fields,file.body,changed);
        else state.cleanup=forms.fill(fields,file.body,changed);
      }
      title.addEventListener('input',()=>{heading.textContent=title.value.trim()||'Untitled Form';});
      title.addEventListener('change',()=>{if(mode==='preview')formOutput.render(formOutput.layout(file),preview);});
      for(const [id,text] of Object.entries({fill:'Fill In',design:'Edit Fields',preview:'Preview'})){
        if(isPreset&&id==='fill')continue;
        views[id]=button(text,'',()=>show(id));
        tabs.append(views[id]);
      }
      const pdf=button('Save PDF','download',async()=>{
        if(pdf.disabled)return;
        pdf.disabled=true;
        state.cleanup?.pause?.();
        try{await formOutput.download(file,()=>editor===state&&active(state.token));}
        catch(error){if(editor===state)say(error.message||'Could not create PDF. Try Print instead.',true);}
        finally{pdf.disabled=false;}
      },'docs-pdf');
      const actions=el('div','docs-inline');
      actions.append(button('Privacy & Guidance','privacy',info,'docs-quiet docs-guidance'));
      if(!isPreset)actions.append(button('Save as Preset','preset',()=>saveAsPreset(state),'docs-save-preset'));
      actions.append(pdf);
      tools.append(tabs,actions);
      stage.append(page,preview);
      root.append(tools,stage);
      state.read=()=>isPreset?blankCopy(file.body):file.body;
      show(isPreset||designNew?'design':'fill');
    }else{
      // Reuse the exact board formatting, image handling and spreadsheet formula
      // engine without registering the editor as a board tile or writing board state.
      const sheet=file.kind==='sheet';
      const workspace=$('#'+(sheet?'spreadsheet':'richtext')+'-template').content.firstElementChild.cloneNode(true);
      workspace.classList.remove('module','classroom-widget');
      workspace.classList.add('docs-workspace');
      workspace.removeAttribute('data-type');
      workspace.querySelectorAll('.resize-handle,.module-delete,.module-drag-handle,.customization-bar,.sheet-heading').forEach(n=>n.remove());
      root.append(workspace);
      state.cleanup=()=>workspace._cleanup?.();
      if(sheet){
        TeacherTilesSpreadsheet.setup(workspace,changed);
        workspace._boardSetState(file.body);
        state.read=()=>workspace._boardGetState();
      }else{
        const area=$('.richtext-editor',workspace);
        area.removeAttribute('data-text-edit-mode');
        area.classList.add('module-text-edit-active');
        area.dataset.placeholder='Start writing…';
        $('.richtext-toolbar',workspace).hidden=false;
        TeacherTilesRichText.setup(workspace,changed);
        workspace._loadDocumentText(file.body);
        state.read=()=>workspace._documentText();
        area.focus();
      }
    }
    if(!file.revision){title.select();title.focus();}
    else if(file.kind==='form'||isPreset)bar.firstElementChild.focus({preventScroll:true});
  }
  async function flush(){
    const state=editor;
    if(!state)return;
    clearTimeout(state.timer);
    while(state.save)await state.save;
    if(state!==editor||!state.dirty)return;
    check(state.token);
    const file=state.file;
    const version=state.version;
    const body=structuredClone(state.read());
    const info={id:file.id,kind:file.kind,revision:file.revision,title:file.title};
    state.status.textContent='Saving…';
    state.save=write(info,body,state.token).then(saved=>{
      if(editor!==state)return;
      file.revision=saved.revision;
      state.dirty=version!==state.version;
      state.status.textContent=state.dirty?'Unsaved':'Saved';
      say();
    }).catch(e=>{
      if(editor===state)state.status.textContent='Unsaved';
      throw e;
    }).finally(()=>{state.save=null;});
    await state.save;
  }
  async function saveFromEditor(){
    if(!editor)return;
    const state=editor;
    if(!state.file.revision)state.dirty=true;
    try{await flush();}
    catch(e){saveFailed(state,e);}
  }
  function saveFailed(state,e){
    if(editor!==state)return;
    displayError(e);
    notice.append(button('Save a Copy','copy',()=>{
      if(state.save||!canCreate())return;
      state.file.id=crypto.randomUUID();state.file.revision=0;
      saveFromEditor();
    }),button('Discard Changes','',()=>{
      if(!state.save&&confirm('Discard your unsaved changes?')){disposeEditor();buildLibrary();fetchPage();}
    }));
  }
  async function backToLibrary(){
    if(!editor||working)return;
    const state=editor;
    try{
      await flush();
      if(state!==editor||state.dirty)return;
      disposeEditor();buildLibrary();
    }catch(e){saveFailed(state,e);}
  }
  function disposeEditor(){
    clearTimeout(editor?.timer);
    editor?.cleanup?.();
    editor=null;
  }
  function printFile(){
    if(!editor)return;
    const {file}=editor;
    const workspace=$('.docs-workspace',root);
    const output=el('article','docs-print');
    if(file.kind==='form'||file.kind==='preset'){
      editor.cleanup?.pause?.();
      output.classList.add('docs-print-form');
      formOutput.render(formOutput.layout(file),output);
    }else output.append(el('h1','',file.title));
    if(file.kind==='sheet'){
      const grid=$('.sheet-grid table',workspace).cloneNode(true);
      grid.querySelectorAll('button').forEach(n=>n.remove());
      const inputs=[...workspace.querySelectorAll('.sheet-grid textarea')];
      grid.querySelectorAll('textarea').forEach((cell,i)=>{
        const value=el('div','',inputs[i].value);
        value.style.cssText=inputs[i].style.cssText;
        value.style.height='auto';
        cell.replaceWith(value);
      });
      output.append(grid);
    }else if(file.kind==='document'){
      const page=el('div','richtext-editor');page.innerHTML=editor.read().html;
      output.append(page);
    }
    document.body.append(output);document.body.classList.add('docs-printing');
    try{window.print();}
    finally{output.remove();document.body.classList.remove('docs-printing');}
  }
  function leave(){
    const toProfile=!picker;
    clear();
    if(toProfile)TeacherTilesAuth.openProfile();
  }
  function clear(){
    ++epoch;
    dialog?.close();sizeWatcher?.disconnect();renderShelf=null;disposeEditor();
    root.hidden=true;root.replaceChildren();root.removeAttribute('aria-busy');
    document.body.classList.remove('documents-open');
    working=ready=false;items=[];owner='';cursor=library=picker=grid=limit=notice=null;
  }
  function open(target=null){
    if(!root.hidden)return;
    owner=user();++epoch;
    picker=target;filter='all';query='';ready=false;presetStart=0;presetFilter='All';
    const profile=$('#profile-modal');
    if(profile){profile.hidden=true;profile.setAttribute('aria-hidden','true');}
    root.hidden=false;document.body.classList.add('documents-open');
    buildLibrary();
    if(!owner)return;
    fetchPage();
  }
  function tileMenu(tile,kind){
    if(!root.hidden||dialog?.open)return;
    const account=user();
    modal('Forms & Documents',(d,close)=>{
      if(!account){d.append(el('p','','Sign in to save and open files.'));return;}
      const label=el('label','','Save a private copy');
      const name=el('input');name.maxLength=100;name.placeholder='File name';
      name.value=kind==='sheet'?'Untitled Spreadsheet':($('.richtext-editor',tile).innerText.trim().split('\n')[0].slice(0,70)||'Untitled Document');
      label.append(name);
      const status=el('p');status.setAttribute('role','status');
      const save=button('Save to Documents','save',async()=>{
        if(user()!==account||!tile.isConnected)return;
        save.disabled=load.disabled=true;
        status.textContent='Saving…';
        const token=++epoch;
        owner=account;
        try{
          const body=kind==='sheet'?tile._boardGetState():tile._documentText();
          await write({kind,id:crypto.randomUUID(),title:name.value,revision:0},body,token);
          status.textContent='Saved to your private library.';
          save.textContent='Saved';
        }catch(e){
          if(active(token)){
            status.textContent=e.message||'Could not save the file.';
            save.disabled=false;
            if(e.details?.documentLimit){close();upgrade();}
          }
        }finally{
          if(token===epoch){items=[];owner='';load.disabled=false;}
        }
      },'docs-primary');
      const load=button('Open from Documents','folder',async()=>{
        close();
        if(document.fullscreenElement===tile)await document.exitFullscreen();
        if(user()===account&&tile.isConnected)open({kind,tile});
      });
      d.append(label,save,status,load);
    });
  }
  function attach(tile,kind,toolbar){
    const b=button('Forms & Documents','folder',()=>tileMenu(tile,kind),'tt-format-button docs-tile-button',true);
    b.dataset.skipBoardSave='true';
    toolbar.prepend(b);
  }
  $('#profile-forms-documents-button').addEventListener('click',()=>open());
  root.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!dialog?.open){
      e.preventDefault();
      if(editor)backToLibrary();else leave();
    }
    if(editor&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'){e.preventDefault();printFile();}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveFromEditor();}
  });
  root.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  window.addEventListener('teachertiles:authchange',()=>{
    if(owner&&user()!==owner)clear();
    else if(!owner&&!root.hidden&&user()){
      owner=user();
      fetchPage();
    }else if(!owner&&dialog?.open)dialog.close();
  });
  for(const event of ['teachertiles:accountchange','teachertiles:planchoices']){
    window.addEventListener(event,paintLibrary);
  }
  window.addEventListener('beforeunload',e=>{
    if(!editor?.dirty)return;
    e.preventDefault();e.returnValue='';
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&editor?.dirty)saveFromEditor();
  });
  window.TeacherTilesDocuments={open,attach,flush};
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

  function setup(m,notifyChange=reason=>notifyBoardChanged(reason)){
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
      if(!m.classList.contains('docs-workspace')&&typeof enterModuleTextEdit==='function')enterModuleTextEdit(editor);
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
      // The private editor tracks dirty state immediately, even if the tab is hidden.
      if(m.classList.contains('docs-workspace'))return notifyChange('rich-text');
      cancelAnimationFrame(changeFrame);
      changeFrame=requestAnimationFrame(()=>{changeFrame=0;notifyChange('rich-text')});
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
      if(m.classList.contains('docs-workspace')&&!m.contains(event.target))return;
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

    m._documentText=()=>{
      const html=editor.innerHTML;
      if(html.length>MAX_SANITIZED_HTML)throw Error('This document is too large. Use smaller images to save it.');
      return {html:sanitizeHTML(html),spellcheck:spellcheckEnabled};
    };
    m._loadDocumentText=state=>{
      clearImageSelection();
      savedRange=null;
      editor.innerHTML=sanitizeHTML(state.html);
      spellcheckEnabled=state.spellcheck!==false;
      syncSpellcheck();
      syncToolbar();
    };
    if(!m.classList.contains('docs-workspace'))window.TeacherTilesDocuments?.attach(m,'document',toolbar);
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
