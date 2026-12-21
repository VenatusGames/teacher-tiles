const CLASS_CONNECT_PIN_EMOJIS=['😀','😊','😎','🤓','🥳','🦉','🐸','🦊','🐱','🐶','🐼','🐙','🦋','🌻','🌈','⭐','🚀','⚽','🎨','🎵','📚','🍀','🐢','🦖','🍎'];
function normalizeClassStudentPin(pin){return Array.isArray(pin)&&pin.length===3&&pin.every(n=>Number.isInteger(n)&&n>=0&&n<25)?[...pin]:null;}
function randomClassStudentPin(){const result=[];while(result.length<3){const n=crypto.getRandomValues(new Uint32Array(1))[0];if(n<4294967275)result.push(n%25);}return result;}
function ensureClassStudentPins(c){if(!c.requireStudentPin)return;c.studentProfiles ||= {};for(const name of c.students){const key=starChartStudentKey(name),profile=c.studentProfiles[key] ||= {id:key,avatarVersion:'',emoji:'',image:''};if(!normalizeClassStudentPin(profile.pin))profile.pin=randomClassStudentPin();}}
const CLASS_GRADE_LEVELS=Object.freeze(['Pre-K','K','1','2','3','4','5','6','7','8','9','10','11','12','Higher-Ed']);
function normalizeClassGradeLevel(value){return CLASS_GRADE_LEVELS.includes(String(value))?String(value):'';}
function defaultClassPbisEnabled(gradeLevel){return gradeLevel!=='Higher-Ed'&&!(Number(gradeLevel)>=7);}

function normalizeClassLogo(value){
  const logo=String(value||'').trim();
  return logo?Array.from(logo).slice(0,8).join(''):'👥';
}

function normalizeRosterNames(values){
  const names=[];
  const seen=new Set();
  for(const raw of Array.isArray(values)?values:[]){
    const name=String(raw||'').trim().replace(/\s+/g,' ');
    const key=name.toLocaleLowerCase();
    if(!name||seen.has(key))continue;
    seen.add(key);
    names.push(name.slice(0,60));
  }
  return names.slice(0,300);
}

function starChartStudentKey(name){
  return`student:${String(name||'').trim().toLocaleLowerCase()}`;
}

function normalizeStarChartCount(value){
  return Math.max(0,Math.min(9999,Math.round(Number(value)||0)));
}

function normalizeStarChartProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourceStudents=source.studentStars&&typeof source.studentStars==='object'&&!Array.isArray(source.studentStars)?source.studentStars:{};
  const studentStars={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    studentStars[key]=normalizeStarChartCount(sourceStudents[key]??sourceStudents[name]);
  });
  return{
    mode:source.mode==='whole'?'whole':'student',
    wholeClassStars:normalizeStarChartCount(source.wholeClassStars),
    studentStars
  };
}

function normalizeClassMeterProgress(value){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  return{
    fill:Math.max(0,Math.min(100,Number(source.fill)||0)),
    wins:normalizeStarChartCount(source.wins)
  };
}

function normalizeCollectionProgress(value){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const fillLineRaw=Number(source.fillLine);
  return{
    item:COLLECTION_ITEM_TYPES.has(source.item)?source.item:'pompom',
    count:Math.max(0,Math.min(80,Math.round(Number(source.count)||0))),
    filled:Boolean(source.filled),
    jarsFilled:normalizeStarChartCount(source.jarsFilled),
    fillLine:Number.isFinite(fillLineRaw)?Math.max(.24,Math.min(.72,fillLineRaw)):.32
  };
}

function normalizePunchcardProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourceStudentPoints=source.studentPoints&&typeof source.studentPoints==='object'&&!Array.isArray(source.studentPoints)?source.studentPoints:{};
  const sourceStudentProgress=source.studentProgress&&typeof source.studentProgress==='object'&&!Array.isArray(source.studentProgress)?source.studentProgress:{};
  const studentPoints={},studentProgress={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    studentPoints[key]=normalizeStarChartCount(sourceStudentPoints[key]??sourceStudentPoints[name]);
    studentProgress[key]=Math.max(0,Math.min(9,Math.round(Number(sourceStudentProgress[key]??sourceStudentProgress[name])||0)));
  });
  return{
    wholeClassPoints:normalizeStarChartCount(source.wholeClassPoints),
    wholeClassProgress:Math.max(0,Math.min(9,Math.round(Number(source.wholeClassProgress)||0))),
    studentPoints,
    studentProgress
  };
}

function normalizeRacerProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourcePositions=source.positions&&typeof source.positions==='object'&&!Array.isArray(source.positions)?source.positions:{};
  const sourceWins=source.studentWins&&typeof source.studentWins==='object'&&!Array.isArray(source.studentWins)?source.studentWins:{};
  const sourceFinished=source.finished&&typeof source.finished==='object'&&!Array.isArray(source.finished)?source.finished:{};
  const positions={},studentWins={},finished={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    positions[key]=Math.max(0,Math.min(100,Number(sourcePositions[key]??sourcePositions[name])||0));
    studentWins[key]=normalizeStarChartCount(sourceWins[key]??sourceWins[name]);
    finished[key]=Boolean(sourceFinished[key]??sourceFinished[name])||positions[key]>=100;
    if(finished[key])positions[key]=100;
  });
  return{positions,studentWins,finished};
}

// Seating layouts share the existing account-scoped, encrypted class storage.
function normalizeSeatingChart(value,students){
  if(!value||!Array.isArray(value.desks))return null;
  const names=new Set(students),used=new Set();
  const bounded=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
  return {layout:['rows','groups','horseshoe'].includes(value.layout)?value.layout:'rows',desks:value.desks.filter(d=>d&&typeof d==='object').slice(0,80).map(d=>{
    const kind=['desk','table','teacher','large','square','crescent','trapezoid'].includes(d.kind)?d.kind:'desk';
    const name=kind==='desk'&&names.has(d.name)&&!used.has(d.name)?d.name:'';if(name)used.add(name);
    return {name,kind,x:bounded(d.x,-100,100),y:bounded(d.y,-100,100),angle:[0,90,180,270].includes(d.angle)?d.angle:0,pinned:kind==='desk'&&!!d.pinned&&(!d.name||!!name)};
  })};
}

function writeClassSeatingChart(classId,value,source){
  const classes=readClassRosters(),roster=classes.find(item=>item.id===classId);
  if(!roster)return null;
  const chart=normalizeSeatingChart(value,roster.students);
  if(JSON.stringify(chart)===JSON.stringify(roster.seatingChart))return chart;
  roster.seatingChart=chart;
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:seatingchange',{detail:{classId,chart,source}}));
  schedulePbisCloudSave();
  return chart;
}

function readClassRosters(){
  try{
    const value=JSON.parse(localStorage.getItem(classRostersStorageKey())||'[]');
    if(!Array.isArray(value))return [];
    return value.filter(Boolean).map((item,index)=>{
      const students=normalizeRosterNames(item.students);
      return{
        id:String(item.id||`class-${index+1}`),
        name:String(item.name||`Class ${index+1}`).trim().slice(0,50)||`Class ${index+1}`,
        logo:normalizeClassLogo(item.logo),
        logoImage:normalizeProfileImage(item.logoImage),
        gradeLevel:normalizeClassGradeLevel(item.gradeLevel),
        students,
        pbisEnabled:TeacherTilesClassGrades.allowsPbis(item.gradeLevel)&&(typeof item.pbisEnabled==='boolean'?item.pbisEnabled:defaultClassPbisEnabled(normalizeClassGradeLevel(item.gradeLevel))),
        showAddStudent:item.showAddStudent!==false,
        requireStudentPin:item.requireStudentPin===true,
        studentBoards:item.studentBoards===true,
        allowStudentEmojiEditing:item.allowStudentEmojiEditing===true,
        pbisStats:normalizeClassPbisPreferences(item.pbisStats),
        studentProfiles:normalizeStudentProfiles(item.studentProfiles,students,String(item.id||`class-${index+1}`)),
        seatingChart:normalizeSeatingChart(item.seatingChart,students),
        starChart:normalizeStarChartProgress(item.starChart,students),
        classMeter:normalizeClassMeterProgress(item.classMeter),
        collectionJar:normalizeCollectionProgress(item.collectionJar),
        punchcards:normalizePunchcardProgress(item.punchcards,students),
        eggHatching:normalizePunchcardProgress(item.eggHatching,students),
        flowerPots:normalizePunchcardProgress(item.flowerPots,students),
        racer:normalizeRacerProgress(item.racer,students)
      };
    });
  }catch{return []}
}

function markPbisLocalDirty(classes){
  const signature=JSON.stringify(Array.isArray(classes)?classes:[]);
  localStorage.setItem(pbisDirtyStorageKey(),signature);
  return signature;
}

function clearPbisLocalDirty(signature,scope=window.TeacherTilesClassScope||'local'){
  const key=pbisDirtyStorageKey(scope);
  if(localStorage.getItem(key)===signature)localStorage.removeItem(key);
}

function queueEncryptedClassSave(classes,description='classes'){
  const snapshot=structuredClone(Array.isArray(classes)?classes:[]);
  const scope=window.TeacherTilesClassScope||'local';
  const signature=JSON.stringify(snapshot);
  if(lastEncryptedClassSaveSignatureByScope.get(scope)===signature||pendingEncryptedClassSaveSignatureByScope.get(scope)===signature)return encryptedClassSaveQueue;
  pendingEncryptedClassSaveSignatureByScope.set(scope,signature);
  encryptedClassSaveQueue=encryptedClassSaveQueue.catch(()=>{}).then(()=>{
    if((window.TeacherTilesClassScope||'local')!==scope)return;
    const save=window.TeacherTilesEncryptedClasses?.save;
    if(typeof save!=='function')return;
    window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'saving'}}));
    return save(snapshot).then(()=>{
      window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'saved'}}));
      lastEncryptedClassSaveSignatureByScope.set(scope,signature);
      clearPbisLocalDirty(signature,scope);
    });
  }).catch(error=>{console.error(`TeacherTiles could not save encrypted ${description}`,error);window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'error'}}));}).finally(()=>{
    if(pendingEncryptedClassSaveSignatureByScope.get(scope)===signature)pendingEncryptedClassSaveSignatureByScope.delete(scope);
  });
  return encryptedClassSaveQueue;
}

function cancelPendingPbisCloudSave(){
  clearTimeout(pbisCloudSaveTimer);
  pbisCloudSaveTimer=0;
  pbisCloudSaveScope='';
}

function flushPbisCloudSave(){
  if(!pbisCloudSaveTimer&&!pbisCloudSaveScope)return;
  clearTimeout(pbisCloudSaveTimer);
  pbisCloudSaveTimer=0;
  const scope=pbisCloudSaveScope;
  pbisCloudSaveScope='';
  if(!scope||(window.TeacherTilesClassScope||'local')!==scope)return;
  const latest=readClassRosters();
  queueEncryptedClassSave(latest,'PBIS stats');
}

function schedulePbisCloudSave(){
  const scope=window.TeacherTilesClassScope||'local';
  if(pbisCloudSaveScope&&pbisCloudSaveScope!==scope)cancelPendingPbisCloudSave();
  pbisCloudSaveScope=scope;
  if(!pbisCloudSaveTimer)pbisCloudSaveTimer=setTimeout(flushPbisCloudSave,PBIS_CLOUD_SAVE_INTERVAL);
}

function writeClassRosters(classes){
  for(const roster of classes){
    if(!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))roster.pbisEnabled=false;
    ensureClassStudentPins(roster);
  }
  cancelPendingPbisCloudSave();
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes}}));
  queueEncryptedClassSave(classes);
}

// Only compare redeemable balances at the local award boundary. Loading,
// roster edits, in-progress fills, and cloud reconciliation never award points.
function trackPbisAwards(before, after) {
  let earned = 0;
  for (const field of ['wholeClassStars', 'wholeClassPoints', 'wins', 'jarsFilled']) {
    earned += Math.max(0, (after[field] || 0) - (before[field] || 0));
  }
  for (const field of ['studentStars', 'studentPoints', 'studentWins']) {
    for (const [key, value] of Object.entries(after[field] || {})) {
      earned += Math.max(0, value - (before[field]?.[key] || 0));
    }
  }
  if (earned) window.TeacherTilesPbisAward?.(earned);
}

function writeClassStarChart(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.starChart;
  roster.starChart=normalizeStarChartProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.starChart);
  window.dispatchEvent(new CustomEvent('teachertiles:starchartchange',{detail:{classId,progress:roster.starChart}}));
  schedulePbisCloudSave();
  return roster.starChart;
}

function writeClassMeter(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.classMeter;
  roster.classMeter=normalizeClassMeterProgress(value);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.classMeter);
  window.dispatchEvent(new CustomEvent('teachertiles:classmeterchange',{detail:{classId,progress:roster.classMeter}}));
  schedulePbisCloudSave();
  return roster.classMeter;
}

function writeClassCollection(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.collectionJar;
  roster.collectionJar=normalizeCollectionProgress(value);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.collectionJar);
  window.dispatchEvent(new CustomEvent('teachertiles:collectionchange',{detail:{classId,progress:roster.collectionJar}}));
  schedulePbisCloudSave();
  return roster.collectionJar;
}

function writeClassPunchcards(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.punchcards;
  roster.punchcards=normalizePunchcardProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.punchcards);
  window.dispatchEvent(new CustomEvent('teachertiles:punchcardchange',{detail:{classId,progress:roster.punchcards}}));
  schedulePbisCloudSave();
  return roster.punchcards;
}

function writeClassGrowth(classId,kind,value){
  if(!['eggHatching','flowerPots'].includes(kind))return null;
  const classes=readClassRosters(),roster=classes.find(item=>item.id===classId);if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster[kind];
  roster[kind]=normalizePunchcardProgress(value,roster.students);
  markPbisLocalDirty(classes);localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster[kind]);
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes}}));schedulePbisCloudSave();return roster[kind];
}

function writeClassRacer(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.racer;
  roster.racer=normalizeRacerProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.racer);
  window.dispatchEvent(new CustomEvent('teachertiles:racerchange',{detail:{classId,progress:roster.racer}}));
  schedulePbisCloudSave();
  return roster.racer;
}

// Only filter the picker. Save and sync paths must retain every encrypted roster.
function availableClassRosters(){
  const rows=readClassRosters(),access=TeacherTilesPlanAccess.get('classes',rows);
  return rows.filter(row=>access.allowed(row.id));
}
function readPbisClassRosters(){
  return availableClassRosters().filter(roster=>TeacherTilesClassGrades.allowsPbis(roster.gradeLevel));
}

function classRosterId(){
  return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`class-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
}

function attachClassRosterLoader(anchor,onLoad){
  if(!anchor||typeof onLoad!=='function')return()=>{};
  const row=document.createElement('div');
  row.className='tile-class-loader class-roster-picker';
  const module=anchor.closest('.module');
  const pbisTypes=['starchart','classmeter','collections','prizeboard','pbisconsole','punchcards','racer','egghatching','flowerpots'];
  const isPbisTile=pbisTypes.includes(module?.dataset.type);
  const rosters=isPbisTile?readPbisClassRosters:availableClassRosters;
  if(isPbisTile){
    module.classList.add('pbis-tile');
    if(!module.classList.contains('growth-module'))movePbisClassActionsToFooter(module);
  }
  const intro=anchor.parentElement;
  if([...intro.classList].some(name=>name.endsWith('-import'))){
    intro.classList.add('class-roster-intro');
    let mark=intro.querySelector('[class$="import__mark"]');
    if(!mark){mark=document.createElement('div');intro.prepend(mark)}
    mark.classList.add('class-roster-intro__icon');mark.setAttribute('aria-hidden','true');
    const icon=document.querySelector(`#context-menu [data-module="${CSS.escape(module?.dataset.type||'')}"] .context-menu__icon svg`);
    if(icon)mark.replaceChildren(icon.cloneNode(true));
    const title=intro.querySelector(':scope>strong');if(title)title.textContent='Load a Class';
  }
  const select=document.createElement('select');
  select.setAttribute('aria-label','Choose a saved class roster');
  const load=document.createElement('button');
  load.type='button';
  load.textContent='Load Class';
  const refresh=()=>{
    const current=select.value;
    const classes=rosters();
    select.replaceChildren(new Option(classes.length?'Choose a class…':isPbisTile?'No eligible classes':'No saved classes',''));
    classes.forEach(item=>select.add(new Option(`${item.name} (${item.students.length})`,item.id)));
    if(classes.some(item=>item.id===current))select.value=current;
    load.disabled=!select.value;
  };
  load.addEventListener('click',()=>{
    const roster=rosters().find(item=>item.id===select.value);
    if(roster)onLoad([...roster.students],roster);
  });
  select.addEventListener('change',()=>load.disabled=!select.value);
  row.append(select,load);
  anchor.before(row);
  refresh();
  const events=['teachertiles:classeschange','teachertiles:planchoices','teachertiles:accountchange'];
  for(const event of events)window.addEventListener(event,refresh);
  return()=>{for(const event of events)window.removeEventListener(event,refresh);};
}

function fitNameModuleToRoster(module,count,{namesPerRow=5,rowHeight=31,threshold=10}={}){
  if(!module)return;
  if(!module.dataset.rosterBaseHeight)module.dataset.rosterBaseHeight=String(Math.max(module.offsetHeight,Number.parseFloat(getComputedStyle(module).height)||0));
  const base=Number(module.dataset.rosterBaseHeight)||module.offsetHeight;
  const extraRows=Math.max(0,Math.ceil((Math.max(0,count)-threshold)/namesPerRow));
  const desired=Math.min(Math.max(base,base+extraRows*rowHeight),Math.max(base,BOARD_HEIGHT-module.offsetTop));
  module.style.height=`${desired}px`;
}

function bindStudentPointerDrag(chip,name,module,onDrop,{ghostClass='',skinId=''}={}){
  let pointerId=null;
  let startX=0,startY=0;
  let active=false;
  let ghost=null;

  const cleanup=()=>{
    ghost?.remove();ghost=null;active=false;pointerId=null;
    chip.classList.remove('is-dragging');
    module.classList.remove('is-dragging-student');
    module.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
  };

  chip.draggable=false;
  chip.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    pointerId=event.pointerId;startX=event.clientX;startY=event.clientY;
    chip.setPointerCapture(pointerId);
  });
  chip.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointerId)return;
    if(!active&&Math.hypot(event.clientX-startX,event.clientY-startY)<5)return;
    if(!active){
      active=true;chip.classList.add('is-dragging');module.classList.add('is-dragging-student');
      ghost=document.createElement('div');ghost.className=`student-drag-ghost${ghostClass?` ${ghostClass}`:''}`;
      if(skinId)ghost.dataset.tileSkin=skinId;
      const art=chip.querySelector('.attendance-student-art')?.cloneNode(true);
      const label=document.createElement('span');label.textContent=name;
      if(art)ghost.append(art,label);else ghost.textContent=name;
      document.body.appendChild(ghost);
    }
    ghost.style.left=`${event.clientX}px`;ghost.style.top=`${event.clientY}px`;
    ghost.hidden=true;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-student-drop-target]');
    ghost.hidden=false;
    module.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
    if(target&&module.contains(target))target.classList.add('is-drop-target');
  });
  const finish=event=>{
    if(event.pointerId!==pointerId)return;
    try{chip.releasePointerCapture(pointerId)}catch{}
    if(active){
      ghost.hidden=true;
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-student-drop-target]');
      if(target&&module.contains(target))onDrop(target.dataset.studentDropTarget||'',{
        clientX:event.clientX,
        clientY:event.clientY,
        target
      });
    }
    cleanup();
  };
  chip.addEventListener('pointerup',finish);
  chip.addEventListener('pointercancel',cleanup);
}

function readStudentViewStatPreferences(){
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(studentViewStatsStorageKey())||'{}')||{}}catch{}
  return Object.fromEntries(PBIS_STUDENT_STAT_DEFINITIONS.map(stat=>[stat.id,saved[stat.id]!==false]));
}

function writeStudentViewStatPreferences(preferences){
  localStorage.setItem(studentViewStatsStorageKey(),JSON.stringify(preferences));
  window.dispatchEvent(new CustomEvent('teachertiles:studentstatschange',{detail:{preferences}}));
}

function studentProfileVisual(name,classId=''){
  const clean=String(name||'Student').trim()||'Student';
  const parts=clean.split(/\s+/).filter(Boolean);
  const initials=((parts[0]?.[0]||'S')+(parts.length>1?(parts.at(-1)?.[0]||''):'')).toLocaleUpperCase();
  let hash=0;
  for(const character of`${classId}:${clean}`)hash=(hash*31+character.codePointAt(0))>>>0;
  return{initials:initials.slice(0,2),hue:hash%360};
}


function normalizeClassPbisPreferences(value){
  const saved=value&&typeof value==='object'?value:readStudentViewStatPreferences();
  return Object.fromEntries(PBIS_STUDENT_STAT_DEFINITIONS.map(stat=>[stat.id,saved[stat.id]!==false]));
}
const STUDENT_PROFILE_IMAGE_MAX_LENGTH=48000;
function normalizeProfileImage(image){
  return typeof image==='string'&&image.length<=STUDENT_PROFILE_IMAGE_MAX_LENGTH&&/^data:image\/(?:webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(image)?image:'';
}
function normalizeStudentProfiles(value,students,classId=''){
  const source=value&&typeof value==='object'?value:{};
  return Object.fromEntries(students.map(name=>{
    const key=starChartStudentKey(name),profile=source[key]||{};
    const image=normalizeProfileImage(profile.image);
    const normalized={pin:normalizeClassStudentPin(profile.pin),id:typeof profile.id==='string'&&profile.id.length<=100?profile.id:key,avatarVersion:typeof profile.avatarVersion==='string'&&profile.avatarVersion.length<=64?profile.avatarVersion:'',emoji:profile.emoji?normalizeClassLogo(profile.emoji):'',image};
    return [key,window.TeacherTilesClassConnect?.resolveProfile?.(classId,normalized) || normalized];
  }));
}
// Student names remain compatible with board tiles; carry every reward map along when renamed.
function renameClassStudent(roster,oldName,newName){
  const oldKey=starChartStudentKey(oldName),newKey=starChartStudentKey(newName);
  for(const [kind,fields] of [['starChart',['studentStars']],['punchcards',['studentPoints','studentProgress']],['eggHatching',['studentPoints','studentProgress']],['flowerPots',['studentPoints','studentProgress']],['racer',['positions','studentWins','finished']]]){
    for(const field of fields){const values=roster[kind]?.[field];if(values&&oldKey!==newKey){if(Object.hasOwn(values,oldKey))values[newKey]=values[oldKey];delete values[oldKey];}}
  }
  if(oldKey!==newKey){roster.studentProfiles[newKey]=roster.studentProfiles[oldKey]||{};delete roster.studentProfiles[oldKey];}
  roster.students=roster.students.map(name=>name===oldName?newName:name);
}
