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
  function setup(m,notifyChange=reason=>notifyBoardChanged(reason)){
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
    function changed(){refresh();notifyChange('spreadsheet-format')}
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
    function update(key,value){if(!key)return;if(lastEditKey!==key||Date.now()-lastEditAt>700){remember();lastEditKey=key}lastEditAt=Date.now();if(value)cells[key]=String(value).slice(0,2000);else delete cells[key];refresh();notifyChange('spreadsheet-edit')}
    function render(){
      const table=document.createElement('table');table.setAttribute('aria-label','Spreadsheet cells');const colgroup=document.createElement('colgroup');for(let c=-1;c<cols;c++){const col=document.createElement('col');col.style.width=(c<0?34:columnWidths[c]||96)+'px';colgroup.append(col)}table.append(colgroup);table.style.width=(34+Array.from({length:cols},(_,c)=>columnWidths[c]||96).reduce((a,b)=>a+b,0))+'px';const head=document.createElement('thead'),tr=document.createElement('tr');tr.append(document.createElement('th'));
      for(let c=0;c<cols;c++){const th=document.createElement('th');th.scope='col';th.textContent=String.fromCharCode(65+c);th.dataset.column=c;addResizer(th,'column',c);tr.append(th)}head.append(tr);table.append(head);
      const body=document.createElement('tbody');for(let r=0;r<rows;r++){const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=r+1;th.dataset.row=r;row.style.height=(rowHeights[r]||29)+'px';addResizer(th,'row',r);row.append(th);for(let c=0;c<cols;c++){const td=document.createElement('td'),input=document.createElement('textarea');input.rows=1;input.autocomplete='off';input.spellcheck=spellcheck;input.dataset.spellcheckManaged='true';input.dataset.cell=name(r,c);input.style.height=(rowHeights[r]||29)+'px';input.setAttribute('aria-label',name(r,c));td.append(input);row.append(td)}body.append(row)}table.append(body);grid.replaceChildren(table);refresh();
    }

    function addResizer(header,axis,index){
      const handle=document.createElement('button');handle.type='button';handle.className='sheet-resizer sheet-resizer--'+axis;handle.setAttribute('aria-label','Resize '+axis+' '+(axis==='column'?String.fromCharCode(65+index):index+1));
      handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();handle.setPointerCapture(e.pointerId);remember();const start=axis==='column'?e.clientX:e.clientY,scale=m.getBoundingClientRect().width/m.offsetWidth,values=axis==='column'?columnWidths:rowHeights,initial=values[index]||(axis==='column'?96:29);
        const move=event=>{values[index]=Math.round(Math.max(axis==='column'?48:24,Math.min(axis==='column'?600:240,initial+((axis==='column'?event.clientX:event.clientY)-start)/scale)));const table=grid.querySelector('table');if(axis==='column'){table.querySelectorAll('col')[index+1].style.width=values[index]+'px';table.style.width=(34+Array.from({length:cols},(_,c)=>columnWidths[c]||96).reduce((a,b)=>a+b,0))+'px'}else{const row=table.tBodies[0].rows[index];row.style.height=values[index]+'px';row.querySelectorAll('textarea').forEach(input=>input.style.height=values[index]+'px')}};
        const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('lostpointercapture',end);fitRows();notifyChange('spreadsheet-cell-resize')};handle.addEventListener('pointermove',move);handle.addEventListener('lostpointercapture',end);
      });header.append(handle);
    }
    function restructure(axis,index,remove){
      const count=axis==='row'?rows:cols,limit=axis==='row'?99:26;if(remove?count<=1:count>=limit)return;remember();
      const shift=pos=>{const at=axis==='row'?0:1;if(remove&&pos[at]===index)return null;if(pos[at]>=index)pos[at]+=remove?-1:1;return pos};
      const movedFormats={},movedPictures={};for(const [key,format] of Object.entries(formats)){const pos=shift(coords(key));if(pos)movedFormats[name(...pos)]=format}for(const [key,picture] of Object.entries(pictures)){const pos=shift(coords(key));if(pos)movedPictures[name(...pos)]=picture}formats=movedFormats;pictures=movedPictures;
      const next={};for(const [key,value] of Object.entries(cells)){const pos=shift(coords(key));if(!pos)continue;next[name(...pos)]=value.startsWith('=')?value.replace(/\b([A-Z][1-9]\d?)\b/gi,ref=>{const moved=shift(coords(ref.toUpperCase()));return moved&&moved[0]<99&&moved[1]<26?name(...moved):'#REF!'}):value}
      cells=next;const sizes=axis==='row'?rowHeights:columnWidths;sizes.length=count;sizes.splice(index,remove?1:0,...(remove?[]:[axis==='row'?29:96]));if(axis==='row')rows+=remove?-1:1;else cols+=remove?-1:1;
      const pos=coords(selected||'A1');selected=name(Math.min(pos[0],rows-1),Math.min(pos[1],cols-1));rangeAnchor=selected;formula.value=cells[selected]||'';render();notifyChange('spreadsheet-structure');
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
      data.slice(0,99-r).forEach((line,ri)=>line.slice(0,26-c).forEach((v,ci)=>{if(v)cells[name(r+ri,c+ci)]=v.slice(0,2000);else delete cells[name(r+ri,c+ci)]}));render();formula.value=cells[selected]||'';notifyChange('spreadsheet-paste');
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
    if(!m.classList.contains('docs-workspace'))window.TeacherTilesDocuments?.attach(m,'sheet',formatBar);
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
    dirty=true;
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
  // Refresh events may arrive while another shelf is visible.
  let dirty=true,renderedState;
  const displayState=()=>JSON.stringify([active(),random?.enabled(),search.value,recentKey(),read(recentKey()),cosmeticAccessKey()]);
  function render(reset=false){
    if(selected){updatePreview();return}
    dirty=false;renderedState=displayState();
    stopPreview?.();
    const focus=document.activeElement;
    const scroll=reset||!results.childElementCount?0:results.scrollTop;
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
    if(scroll||reset)results.scrollTop=scroll;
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
  function refresh(){
    dirty=true;
    if(!panel.hidden&&!panel.closest('[inert]'))render();
  }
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
  function open(){
    close();
    if(dirty||displayState()!==renderedState)render();
    tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  return {refresh,render:refresh,close,open};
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
  let mode='microphone',ambientTime=0;
  let stream=null,context=null,analyser=null,frame=0,active=false,pending=false,disposed=false,generation=0,level=0,peak=0,width=300,height=180,lastLabel=0;const samples=new Uint8Array(1024),history=Array(64).fill(0);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function draw(){
    paint.clearRect(0,0,width,height);const color=mode==='microphone'&&level>=Number(range.value)?'#dc8b75':getComputedStyle(m).getPropertyValue('--meter-color').trim()||'#72aaa4',quiet=getComputedStyle(m).getPropertyValue('--module-text').trim()||'#23343b';
    if(view.value==='single'){
      const inset=Math.min(12,width*.06),bar=Math.max(1,width-inset*2),x=inset,h=Math.max(1,height-8),y=4,radius=Math.min(24,bar/2,h/2);paint.fillStyle=quiet;paint.globalAlpha=.08;paint.beginPath();paint.roundRect(x,y,bar,h,radius);paint.fill();paint.globalAlpha=1;paint.save();paint.beginPath();paint.roundRect(x,y,bar,h,radius);paint.clip();const gradient=paint.createLinearGradient(0,y+h,0,y);gradient.addColorStop(0,color);gradient.addColorStop(1,color+'99');paint.fillStyle=gradient;paint.fillRect(x,y+h*(1-level/100),bar,h*level/100);paint.restore();if(mode!=='microphone')return;const marker=y+h*(1-Number(range.value)/100);paint.strokeStyle=color;paint.setLineDash([4,3]);paint.beginPath();paint.moveTo(0,marker);paint.lineTo(width,marker);paint.stroke();paint.setLineDash([]);
    }else if(view.value==='waveform'){
      paint.beginPath();history.forEach((v,i)=>{const x=i/(history.length-1)*width,y=height*.76-v/100*height*.6;i?paint.lineTo(x,y):paint.moveTo(x,y)});paint.lineTo(width,height);paint.lineTo(0,height);paint.closePath();const fill=paint.createLinearGradient(0,0,0,height);fill.addColorStop(0,color+'77');fill.addColorStop(1,color+'00');paint.fillStyle=fill;paint.fill();paint.beginPath();history.forEach((v,i)=>{const x=i/(history.length-1)*width,y=height*.76-v/100*height*.6;i?paint.lineTo(x,y):paint.moveTo(x,y)});paint.strokeStyle=color;paint.lineWidth=3;paint.lineJoin='round';paint.stroke();
    }else{

      const vertical=view.value==='vertical',count=vertical?32:28,gap=Math.min(4,width/(count*3)),barWidth=(width-gap*(count-1))/count;
      const top=vertical?height*.1:8,h=vertical?height*.8:Math.max(1,height-38);
      for(let i=0;i<count;i++){const x=i*(barWidth+gap);paint.globalAlpha=.08;paint.fillStyle=quiet;paint.beginPath();paint.roundRect(x,top,barWidth,h,Math.min(3,barWidth/2));paint.fill();paint.globalAlpha=1;paint.fillStyle=color;
        const strength=vertical?level/100:clamp(level/100*count-i,0,1);if(strength>0){const filled=vertical?h*strength:h;paint.beginPath();paint.roundRect(x,vertical?top+h-filled:top,vertical?barWidth:barWidth*strength,filled,Math.min(3,barWidth*strength/2,filled/2));paint.fill()}}
      paint.globalAlpha=1;paint.strokeStyle=color;paint.lineWidth=1.5;paint.setLineDash([4,4]);paint.beginPath();
      if(mode!=='microphone')return;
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
  const timer=TeacherTilesMeterModes.classic(m,next=>{setMode(next);notifyBoardChanged('noise-mode')},wake);
  function setMode(next){
    stop();mode=next;timer.sync(mode);
    button.hidden=mode!=='microphone';
    for(const item of [range.closest('label'),sensitivity.closest('label'),m.querySelector('.tile-settings-panel small')])if(item)item.hidden=button.hidden;
    m.querySelector('.nm-reading').hidden=mode==='ambient';
    if(mode==='ambient')status.textContent='Ambient';
    if(mode==='timer')value.textContent=Math.round(timer.progress*100)+'%';
    wake();
  }
  function animate(now){
    frame=0;
    if(disposed||document.hidden||!m.isConnected)return;
    if(!timer.tick(now)){
      level=timer.progress*100;value.textContent=Math.round(level)+'%';history.fill(level);draw();return;
    }
    if(now-lastLabel>=40){
      ambientTime+=Math.min(80,now-lastLabel)/1000;
      level=mode==='timer'?timer.progress*100:48-34*Math.cos(ambientTime*.82);
      if(mode==='timer')value.textContent=Math.round(level)+'%';
      history.shift();history.push(level);draw();lastLabel=now;
    }
    window.TeacherTilesQuietSample?.(m,mode,null,null,false);
    frame=requestAnimationFrame(animate);
  }
  function wake(){if(mode!=='microphone'&&!frame&&!document.hidden&&!disposed)frame=requestAnimationFrame(animate)}
  setMode('microphone');
  const visibility=()=>{if(document.hidden)stop();else wake()};document.addEventListener('visibilitychange',visibility);
  m._boardGetState=()=>({...timer.save(),mode,version:1,threshold:Number(range.value),sensitivity:Number(sensitivity.value),view:view.value,wideSize});m._boardSetState=state=>{setMode(timer.restore(state));lastView=state?.view||view.value;wideSize=state?.wideSize||null;if(state?.threshold!==undefined)range.value=clamp(Number(state.threshold)||70,10,100);if(state?.sensitivity!==undefined)sensitivity.value=clamp(Number(state.sensitivity)||100,50,200);if(['horizontal','vertical','waveform','single'].includes(state?.view))view.value=state.view;settings()};
  const reactivate=m._reactivate;m._reactivate=()=>{reactivate?.();wake()};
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
