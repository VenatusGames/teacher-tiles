const workspace=document.getElementById('workspace');
const snapDisabledIndicator=document.getElementById('snap-disabled-indicator');
const menu=document.getElementById('context-menu');
const settingsToggle=document.getElementById('settings-toggle');
const fullscreenToggle=document.getElementById('fullscreen-toggle');
const trashZone=document.getElementById('trash-zone');
const STICKER_Z_BASE=100000;
let tileZ=10,stickerZ=10,spawn={x:innerWidth/2,y:innerHeight/2},uid=0;
const selectedModules=new Set();


let boardChangeSuspended=0;
let boardChangeTimer=0;


const undoStack=[];
const redoStack=[];
const HISTORY_LIMIT=80;
let applyingHistory=false;


const FONT_OPTIONS=['inter','poppins','nunito','quicksand','oswald','lora','merriweather','playfair','caveat','phantom','lexend','pacifico','calibri'];

const UI_SFX_KEY='teachertiles-ui-sfx-muted';
const APP_PREFERENCES_KEY='teachertiles-app-preferences-v1';
const DEFAULT_APP_PREFERENCES=Object.freeze({
  uiMuted:false,
  masterVolume:100,
  uiVolume:100,
  scrollSpeed:100,
  defaultViewSize:100,
  language:'en',
  disableTileSnapping:false,
  defaultSplashOnly:false,
  alwaysShowTileDeleteButtons:false
});

const CLASS_ROSTERS_KEY='teachertiles-class-rosters-v1';
const classRostersStorageKey=()=>`${CLASS_ROSTERS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const STAR_CHART_LAST_CLASS_KEY='teachertiles-star-chart-last-class-v1';
const starChartLastClassStorageKey=()=>`${STAR_CHART_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const CLASS_METER_LAST_CLASS_KEY='teachertiles-class-meter-last-class-v1';
const classMeterLastClassStorageKey=()=>`${CLASS_METER_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const COLLECTIONS_LAST_CLASS_KEY='teachertiles-collections-last-class-v1';
const collectionsLastClassStorageKey=()=>`${COLLECTIONS_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const COLLECTION_ITEM_TYPES=new Set(['pompom','candy','star','jellybean','fruit','coin']);
const CLASS_LOGO_OPTIONS=Object.freeze([
  Object.freeze({symbol:'👥',label:'Class team'}),Object.freeze({symbol:'🌟',label:'Shining star'}),
  Object.freeze({symbol:'🚀',label:'Rocket'}),Object.freeze({symbol:'🦉',label:'Owl'}),
  Object.freeze({symbol:'🐯',label:'Tiger'}),Object.freeze({symbol:'🌈',label:'Rainbow'}),
  Object.freeze({symbol:'⚡',label:'Lightning'}),Object.freeze({symbol:'🏆',label:'Trophy'}),
  Object.freeze({symbol:'🧠',label:'Brain'}),Object.freeze({symbol:'🎨',label:'Art palette'}),
  Object.freeze({symbol:'🌱',label:'Growing plant'}),Object.freeze({symbol:'🐝',label:'Bee'})
]);


const PBIS_CLOUD_SAVE_INTERVAL=10*60*1000;
let pbisCloudSaveTimer=0;
let pbisCloudSaveScope='';
let encryptedClassSaveQueue=Promise.resolve();
const lastEncryptedClassSaveSignatureByScope=new Map();
const pendingEncryptedClassSaveSignatureByScope=new Map();

const pbisDirtyStorageKey=(scope=window.TeacherTilesClassScope||'local')=>`teachertiles-pbis-dirty:${scope}`;


window.addEventListener('pagehide',flushPbisCloudSave);

window.addEventListener('teachertiles:encryptedclassesloaded',event=>{
  const classes=Array.isArray(event.detail?.classes)?event.detail.classes:[];
  const scope=window.TeacherTilesClassScope||'local';
  const cloudSignature=JSON.stringify(classes);
  lastEncryptedClassSaveSignatureByScope.set(scope,cloudSignature);
  const localDirtySignature=localStorage.getItem(pbisDirtyStorageKey(scope));
  const localSnapshot=localStorage.getItem(classRostersStorageKey());
  if(localDirtySignature===cloudSignature)clearPbisLocalDirty(localDirtySignature,scope);
  else if(localDirtySignature&&localSnapshot!==null){
    const localClasses=readClassRosters();
    window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes:localClasses,source:'local-dirty'}}));
    queueEncryptedClassSave(localClasses,'pending PBIS stats');
    return;
  }
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes,source:'encrypted-cloud'}}));
});


const NAME_UI_MODULE_SELECTOR='.groupmaker-module,.lunchcount-module,.voting-module,.spinner-module';
document.addEventListener('pointerover',event=>{
  if(!(event.target instanceof Element))return;
  event.target.closest(NAME_UI_MODULE_SELECTOR)?.classList.remove('name-ui-force-hidden');
});
document.addEventListener('pointerout',event=>{
  if(!(event.target instanceof Element))return;
  const module=event.target.closest(NAME_UI_MODULE_SELECTOR);
  if(module&&!(event.relatedTarget instanceof Node&&module.contains(event.relatedTarget))){
    module.classList.add('name-ui-force-hidden');
  }
});




const STUDENT_VIEW_STATS_KEY='teachertiles-student-view-stats-v1';
const studentViewStatsStorageKey=()=>`${STUDENT_VIEW_STATS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const PBIS_STUDENT_STAT_DEFINITIONS=Object.freeze([
  ...[['eggPoints','Egg Hatching','🥚','eggHatching'],['flowerPoints','Flower Pots','🌷','flowerPots']].map(([id,label,icon,key])=>Object.freeze({id,label,icon,studentOnly:true,description:label+' PBIS points',value:(roster,name)=>normalizePunchcardProgress(roster[key],roster.students).studentPoints[starChartStudentKey(name)]||0})),
  Object.freeze({
    id:'stars',
    label:'Stars',
    description:'Stars earned in Star Chart',
    wholeClassDescription:'Whole-class stars earned in Star Chart',
    icon:'★',
    value:(roster,name)=>normalizeStarChartCount(roster.starChart?.studentStars?.[starChartStudentKey(name)]),
    wholeClassValue:roster=>normalizeStarChartCount(roster.starChart?.wholeClassStars)
  }),
  Object.freeze({
    id:'punchcardPoints',
    label:'Punchcard Points',
    description:'Punchcards completed by this student',
    wholeClassDescription:'Whole-class Punchcards completed by this class',
    icon:'●',
    value:(roster,name)=>normalizePunchcardProgress(roster.punchcards,roster.students).studentPoints[starChartStudentKey(name)]||0,
    wholeClassValue:roster=>normalizePunchcardProgress(roster.punchcards,roster.students).wholeClassPoints
  }),
  Object.freeze({
    id:'raceWins',
    label:'Race Wins',
    description:'Racer finish-line wins earned by this student',
    icon:'🏁',
    studentOnly:true,
    value:(roster,name)=>normalizeRacerProgress(roster.racer,roster.students).studentWins[starChartStudentKey(name)]||0,
    wholeClassValue:()=>0
  }),
  Object.freeze({
    id:'meterWins',
    label:'Class Meter Wins',
    description:'Whole-class Class Meter fills',
    wholeClassDescription:'Times this class filled its Class Meter',
    icon:'🌡️',
    wholeClassOnly:true,
    value:()=>0,
    wholeClassValue:roster=>normalizeClassMeterProgress(roster.classMeter).wins
  }),
  Object.freeze({
    id:'jarsFilled',
    label:'Jars Filled',
    description:'Whole-class Collection Jars filled',
    wholeClassDescription:'Collection Jars filled by this class',
    icon:'🫙',
    wholeClassOnly:true,
    value:()=>0,
    wholeClassValue:roster=>normalizeCollectionProgress(roster.collectionJar).jarsFilled
  })
]);


if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupClassesStudents,{once:true});else setupClassesStudents();

const TRANSLATION_LANGUAGES=[
  {code:'en',name:'English',nativeName:'English',speech:'en-US'},
  {code:'es',name:'Spanish',nativeName:'Español',speech:'es-ES'},
  {code:'fr',name:'French',nativeName:'Français',speech:'fr-FR'},
  {code:'de',name:'German',nativeName:'Deutsch',speech:'de-DE'},
  {code:'it',name:'Italian',nativeName:'Italiano',speech:'it-IT'},
  {code:'pt',name:'Portuguese',nativeName:'Português',speech:'pt-BR'},
  {code:'zh-CN',name:'Chinese (Simplified)',nativeName:'中文（简体）',speech:'zh-CN'},
  {code:'ja',name:'Japanese',nativeName:'日本語',speech:'ja-JP'},
  {code:'ko',name:'Korean',nativeName:'한국어',speech:'ko-KR'},
  {code:'ar',name:'Arabic',nativeName:'العربية',speech:'ar-SA'},
  {code:'hi',name:'Hindi',nativeName:'हिन्दी',speech:'hi-IN'},
  {code:'ru',name:'Russian',nativeName:'Русский',speech:'ru-RU'},
  {code:'uk',name:'Ukrainian',nativeName:'Українська',speech:'uk-UA'},
  {code:'pl',name:'Polish',nativeName:'Polski',speech:'pl-PL'},
  {code:'nl',name:'Dutch',nativeName:'Nederlands',speech:'nl-NL'},
  {code:'tr',name:'Turkish',nativeName:'Türkçe',speech:'tr-TR'},
  {code:'vi',name:'Vietnamese',nativeName:'Tiếng Việt',speech:'vi-VN'},
  {code:'tl',name:'Filipino',nativeName:'Filipino',speech:'fil-PH'},
  {code:'ht',name:'Haitian Creole',nativeName:'Kreyòl ayisyen',speech:'ht-HT'},
  {code:'el',name:'Greek',nativeName:'Ελληνικά',speech:'el-GR'},
  {code:'he',name:'Hebrew',nativeName:'עברית',speech:'he-IL'},
  {code:'sv',name:'Swedish',nativeName:'Svenska',speech:'sv-SE'}
];
const APP_LANGUAGE_CODES=new Set(TRANSLATION_LANGUAGES.map(language=>language.code));


let appPreferences=readStoredAppPreferences();

applyTileDeleteVisibilityPreference();
let uiSfxMuted=appPreferences.uiMuted;
const uiSfxPrototype=new Audio('assets/ui/pop.mp3');
uiSfxPrototype.preload='auto';
const fireworksSfxPrototype=new Audio('assets/ui/tile-effect-fireworks.mp3');
fireworksSfxPrototype.preload='none';
const explosionSfxPrototype=new Audio('assets/ui/tile-effect-explosion.mp3');
explosionSfxPrototype.preload='none';
const slimeSfxPrototype=new Audio('assets/ui/tile-effect-slime.mp3');slimeSfxPrototype.preload='none';
const moneyConfettiSfxPrototype=new Audio('assets/ui/tile-effect-money-confetti.mp3');moneyConfettiSfxPrototype.preload='none';
const leavesSfxPrototype=new Audio('assets/ui/tile-effect-windy-leaves.wav');leavesSfxPrototype.preload='none';
const christmasLightsSfxPrototype=new Audio('assets/ui/tile-effect-christmas-lights.wav');christmasLightsSfxPrototype.preload='none';
const frostSfxPrototype=new Audio('assets/ui/tile-effect-frost.wav');frostSfxPrototype.preload='none';
const rainSfxPrototype=new Audio('assets/ui/tile-effect-rain.mp3');rainSfxPrototype.preload='none';
const smokeSfxPrototype=new Audio('assets/ui/tile-effect-smoke.mp3');smokeSfxPrototype.preload='none';
const lightningSfxPrototype=new Audio('assets/ui/tile-effect-lightning.mp3');
lightningSfxPrototype.preload='none';
const confettiSfxPrototype=new Audio('assets/ui/confetti-pop.mp3');
confettiSfxPrototype.preload='auto';
const confettiCelebrationSfxPrototype=new Audio('assets/ui/confetti-celebration.mp3');
confettiCelebrationSfxPrototype.preload='auto';
const moneySfxPrototype=new Audio('assets/ui/coin-drop.mp3');
moneySfxPrototype.preload='auto';
const starAwardSfxPrototype=new Audio('assets/ui/star-award.mp3');
starAwardSfxPrototype.preload='none';
const holePunchSfxPrototype=new Audio('assets/ui/hole-punch.mp3');
holePunchSfxPrototype.preload='auto';
const stickerPlaceSfxPrototype=new Audio('assets/ui/sticker-place.wav?v=20260904-2');
stickerPlaceSfxPrototype.preload='auto';


const DEFAULT_TILE_AUDIO_STATE=Object.freeze({enabled:true,volume:100});


window.TeacherTilesMasterAudioLevel=masterAudioLevel;
let boostAudioContext=null;const boostedMedia=new WeakMap();


window.TeacherTilesTileAudio=Object.freeze({
  mediaVolume:setBoostedMediaVolume,release:releaseBoostedMedia,
  level:tileAudioLevel,
  state:owner=>({...tileAudioState(owner)}),
  set:(owner,value,options)=>setTileAudioState(owner,value,options)
});


const classMeterFillSfxPrototype=new Audio('assets/ui/class-meter-fill.wav');
classMeterFillSfxPrototype.preload='auto';


document.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const target=e.target;
  if(!(target instanceof Element))return;
  if(target.closest('#settings-ui-sfx-toggle,.punchcard-hole,.piano-key,.module-delete,.squishy-canvas,.wid-bubbles [data-act=pop]'))return;
  const interactive=target.closest('button,[role="button"],input[type="checkbox"],input[type="radio"],select');
  if(interactive&&!interactive.disabled)playUiSfx('click',1,interactive.closest('.module'));
},true);


document.addEventListener('click',e=>{
  const t=e.target;
  if(!(t instanceof Element))return;
  if(t.closest('.collection-add,.collection-jar,.collection-canvas'))playUiSfx('collection',1,t.closest('.module'));
},true);

document.addEventListener('change',e=>{
  // Restoring saved slider values dispatches synthetic change events too.
  if(!e.isTrusted)return;
  const target=e.target;
  if(target instanceof HTMLInputElement&&target.type==='range')playUiSfx('click',1,target.closest('.module'));
},true);

// Pointer-clicked module controls should disappear again when the pointer leaves.
// Keyboard focus is preserved so the same controls remain accessible to tab users.
let lastUiInteractionWasKeyboard=false;
document.addEventListener('keydown',event=>{
  const typing=isTypingTarget(event.target)||isTypingTarget(document.activeElement);
  if(event.key==='Tab'||(event.key==='Enter'&&!typing)){
    lastUiInteractionWasKeyboard=true;
    document.body.classList.add('is-keyboard-navigation');
  }
},true);
document.addEventListener('pointerdown',event=>{
  lastUiInteractionWasKeyboard=false;
  document.body.classList.remove('is-keyboard-navigation');
},true);
document.addEventListener('pointerup',event=>{
  if(lastUiInteractionWasKeyboard||!(event.target instanceof Element))return;
  const control=event.target.closest('.customization-bar button,.lunchcount-inline-actions button');
  if(control instanceof HTMLElement)requestAnimationFrame(()=>control.blur());
},true);
document.addEventListener('change',event=>{
  if(lastUiInteractionWasKeyboard||!(event.target instanceof Element))return;
  const control=event.target.closest('.customization-bar input,.customization-bar select');
  if(control instanceof HTMLElement)requestAnimationFrame(()=>control.blur());
},true);

// Menu launchers use aria-expanded for their real open state. After a pointer
// closes a surface, release restored focus so the corner trays do not look active.
new MutationObserver(records=>{
  if(lastUiInteractionWasKeyboard)return;
  for(const record of records){
    const control=record.target;
    if(control instanceof HTMLElement&&control.matches('.workspace-control[aria-expanded="false"]')){
      requestAnimationFrame(()=>{
        if(!lastUiInteractionWasKeyboard&&control.matches(':focus'))control.blur();
      });
    }
  }
}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['aria-expanded']});

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const formatCountdown=s=>{s=Math.max(0,Math.ceil(s));const m=Math.floor(s/60),ss=s%60;return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`};

window.TeacherTilesPreferences={
  get(){return boardPreferenceSnapshot()},
  apply(value,options){return applyAppPreferences(value,options)},
  t:translateAppText
};
window.TeacherTilesI18n={t:translateAppText,get language(){return appPreferences.language},apply:applyAppLanguage};


setupSettingsHub();

const BOARD_WIDTH=12000;
const BOARD_HEIGHT=8000;
const boardCamera={x:0,y:0,scale:1};
const BOARD_MIN_ZOOM=.35;
const BOARD_MAX_ZOOM=1.8;
const BOARD_OVERSCROLL=120;
const zoomIndicator=document.getElementById('zoom-indicator');
const boardMinimap=document.getElementById('board-minimap');
const boardMinimapCanvas=document.getElementById('board-minimap-canvas');
const boardFrameMenu=document.getElementById('board-frame-menu');
const boardFrameCapture=document.getElementById('board-frame-capture');
const boardFrameList=document.getElementById('board-frame-list');
const boardFrameEmpty=document.getElementById('board-frame-empty');
const boardFrameCount=document.getElementById('board-frame-count');
const BOARD_FRAME_LIMIT=5;
let boardFrames=[];
let boardFrameKeyHeld=false;
let boardFrameCloseTimer=0;
let boardFrameJumpTimer=0;
let boardFrameDragId='';
let zoomIndicatorTimer=0;
let boardZoomIntentPercent=100;
let boardZoomWheelAt=0;
let boardZoomPrecision=false;
let boardMinimapShowTimer=0;
let boardMinimapHideTimer=0;
let boardMinimapFrame=0;


boardFrameList?.addEventListener('dragover',event=>{
  if(!boardFrameDragId)return;
  event.preventDefault();
  if(event.dataTransfer)event.dataTransfer.dropEffect='move';
  const dragged=boardFrameList.querySelector(`.board-frame-row[data-frame-id="${CSS.escape(boardFrameDragId)}"]`);
  const target=event.target instanceof Element?event.target.closest('.board-frame-row'):null;
  boardFrameList.querySelectorAll('.board-frame-row').forEach(item=>item.classList.remove('is-drop-before','is-drop-after'));
  if(!dragged||!target||target===dragged||!boardFrameList.contains(target))return;
  const rect=target.getBoundingClientRect();
  const after=event.clientY>rect.top+rect.height/2;
  target.classList.add(after?'is-drop-after':'is-drop-before');
  if(after)target.after(dragged);else target.before(dragged);
});

boardFrameList?.addEventListener('drop',event=>{
  if(!boardFrameDragId)return;
  event.preventDefault();
  const ids=[...boardFrameList.querySelectorAll('.board-frame-row')].map(row=>row.dataset.frameId).filter(Boolean);
  const byId=new Map(boardFrames.map(frame=>[frame.id,frame]));
  const reordered=ids.map(id=>byId.get(id)).filter(Boolean);
  if(reordered.length===boardFrames.length){
    const changed=reordered.some((frame,index)=>frame!==boardFrames[index]);
    boardFrames=reordered;
    if(changed)persistBoardFrameChange('board-frame-reorder');
  }
  boardFrameDragId='';
  renderBoardFrames();
});

boardFrameCapture?.addEventListener('click',()=>{
  if(boardFrames.length>=BOARD_FRAME_LIMIT)return;
  const center=screenToBoard(innerWidth/2,innerHeight/2);
  boardFrames.push({
    id:`frame-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,
    name:nextBoardFrameName(),
    centerX:center.x,
    centerY:center.y,
    scale:boardCamera.scale
  });
  renderBoardFrames();
  persistBoardFrameChange('board-frame-capture');
});

boardFrameMenu?.addEventListener('pointerenter',()=>clearTimeout(boardFrameCloseTimer));
boardFrameMenu?.addEventListener('pointerleave',()=>scheduleBoardFrameMenuClose(120));
boardFrameMenu?.addEventListener('focusin',()=>clearTimeout(boardFrameCloseTimer));
boardFrameMenu?.addEventListener('focusout',()=>scheduleBoardFrameMenuClose(120));


window.addEventListener('keydown',event=>{
  const isFrameKey=event.code==='KeyF'||String(event.key||'').toLowerCase()==='f';
  if(!isFrameKey||event.ctrlKey||event.metaKey||event.altKey)return;
  const boardsView=document.getElementById('boards-view');
  if(boardsView&&!boardsView.hidden)return;
  const target=event.target instanceof Element?event.target:null;
  if(isVisibleTypingTarget(target)||isVisibleTypingTarget(document.activeElement))return;
  event.preventDefault();
  event.stopPropagation();
  if(event.repeat)return;
  boardFrameKeyHeld=true;
  openBoardFrameMenu();
},{capture:true});

window.addEventListener('keyup',event=>{
  const isFrameKey=event.code==='KeyF'||String(event.key||'').toLowerCase()==='f';
  if(!isFrameKey)return;
  boardFrameKeyHeld=false;
  scheduleBoardFrameMenuClose(120);
},{capture:true});

window.addEventListener('blur',()=>resetBoardFrameHotkey());
window.addEventListener('pageshow',()=>resetBoardFrameHotkey({blurTypingFocus:true}));
window.addEventListener('teachertiles:boardloaded',()=>{
  // Board setup can queue focus() calls while restoring tiles. The boardloaded
  // event is dispatched on the next animation frame after restore, so clearing
  // typing focus here removes restore-created focus without affecting normal use.
  resetBoardFrameHotkey({blurTypingFocus:true});
});

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!boardFrameMenu?.hidden)closeBoardFrameMenu({force:true});
},{capture:true});

renderBoardFrames();


boardMinimapCanvas?.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  event.preventDefault();
  clearTimeout(boardMinimapHideTimer);
  boardMinimap?.classList.add('is-dragging');
  boardMinimapCanvas.setPointerCapture(event.pointerId);
  centerBoardFromMinimapPointer(event);
  const move=next=>centerBoardFromMinimapPointer(next);
  const end=()=>{
    boardMinimap?.classList.remove('is-dragging');
    boardMinimapCanvas.removeEventListener('pointermove',move);
    boardMinimapCanvas.removeEventListener('pointerup',end);
    boardMinimapCanvas.removeEventListener('pointercancel',end);
    scheduleBoardMinimapHide(1300);
  };
  boardMinimapCanvas.addEventListener('pointermove',move);
  boardMinimapCanvas.addEventListener('pointerup',end);
  boardMinimapCanvas.addEventListener('pointercancel',end);
});


workspace.style.width=`${BOARD_WIDTH}px`;
workspace.style.height=`${BOARD_HEIGHT}px`;
workspace.style.transformOrigin='0 0';
workspace.spellcheck=false;
workspace.setAttribute('spellcheck','false');


centerBoardCamera();

workspace.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  const wheelDelta=e.deltaY||e.deltaX;
  if(!wheelDelta)return;
  const now=performance.now();
  let next;
  if(e.shiftKey){
    boardZoomPrecision=true;
    boardZoomIntentPercent=Math.round(boardCamera.scale*100);
    boardZoomWheelAt=now;
    const nextPercent=clamp(boardZoomIntentPercent+(wheelDelta<0?1:-1),BOARD_MIN_ZOOM*100,BOARD_MAX_ZOOM*100);
    boardZoomIntentPercent=nextPercent;
    next=nextPercent/100;
  }else{
    boardZoomPrecision=false;
    if(now-boardZoomWheelAt>220)boardZoomIntentPercent=Math.round(boardCamera.scale*100);
    boardZoomWheelAt=now;
    const delta=e.deltaMode===1?wheelDelta*16:e.deltaMode===2?wheelDelta*innerHeight:wheelDelta;
    boardZoomIntentPercent=clamp(boardZoomIntentPercent-delta*.12*(appPreferences.scrollSpeed/100),BOARD_MIN_ZOOM*100,BOARD_MAX_ZOOM*100);
    next=clamp(Math.round(boardZoomIntentPercent)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  }
  showZoomIndicator(next,{precise:e.shiftKey});
  if(Math.abs(next-boardCamera.scale)<.0001)return;
  const anchor=screenToBoard(e.clientX,e.clientY);
  boardCamera.scale=next;
  boardCamera.x=e.clientX-anchor.x*next;
  boardCamera.y=e.clientY-anchor.y*next;
  applyBoardCamera();
},{passive:false});

window.addEventListener('keydown',event=>{
  if(event.key!=='Shift'||event.repeat)return;
  if(document.body.classList.contains('is-module-dragging'))return;
  boardZoomPrecision=true;
  showZoomIndicator(boardCamera.scale,{precise:true});
});
window.addEventListener('keyup',event=>{
  if(event.key!=='Shift')return;
  boardZoomPrecision=false;
  if(document.body.classList.contains('is-module-dragging'))return;
  showZoomIndicator(boardCamera.scale,{precise:false});
});
window.addEventListener('blur',()=>{
  boardZoomPrecision=false;
  zoomIndicator?.classList.remove('is-precise','is-visible');
});


window.addEventListener('keyup',event=>{if(event.code==='Space'&&!isSpaceTypingTarget(event.target)&&!isSpaceTypingTarget(document.activeElement)&&!boardKeyboardPanBlocked(true)){event.preventDefault();event.stopImmediatePropagation()}},{capture:true});
window.addEventListener('keydown',event=>{
  if(event.code!=='Space'||event.ctrlKey||event.metaKey||event.altKey)return;
  const target=event.target instanceof Element?event.target:null;
  if(isSpaceTypingTarget(target)||isSpaceTypingTarget(document.activeElement))return;

  if(boardKeyboardPanBlocked(true))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  lastUiInteractionWasKeyboard=false;document.body.classList.remove('is-keyboard-navigation');
  if(document.activeElement instanceof HTMLElement&&!isSpaceTypingTarget(document.activeElement))document.activeElement.blur();
  if(event.repeat)return;
  const defaultScale=clamp((Number(appPreferences.defaultViewSize)||100)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  setCurrentBoardViewSize(appPreferences.defaultViewSize);
  boardZoomIntentPercent=Math.round(defaultScale*100);
  showZoomIndicator(defaultScale,{precise:false});
},{capture:true});


const boardPanKeys=new Set();
let boardKeyboardPanFrame=0;
let boardKeyboardPanTime=0;
const BOARD_KEYBOARD_PAN_SPEED=720;
const boardPanKeyDirection={
  arrowup:[0,1],
  arrowdown:[0,-1],
  arrowleft:[1,0],
  arrowright:[-1,0]
};


window.addEventListener('blur',stopBoardKeyboardPan);
document.addEventListener('keyup',e=>{
  const key=e.key.toLowerCase();
  if(!boardPanKeyDirection[key])return;
  boardPanKeys.delete(key);
  if(!boardPanKeys.size)stopBoardKeyboardPan();
});

const selectionMarquee=document.createElement('div');
selectionMarquee.className='board-selection-marquee';
selectionMarquee.setAttribute('aria-hidden','true');
selectionMarquee.hidden=true;
document.body.appendChild(selectionMarquee);


workspace.addEventListener('pointerdown',e=>{
  if(e.target instanceof Element&&e.target.classList.contains('board-drawing-canvas'))return;
  if(e.button===1){beginBoardPan(e);return}
  if(e.button===0&&e.target===workspace){
    if(e.shiftKey)beginBoardSelection(e);
    else beginBoardPan(e);
  }
},true);

workspace.addEventListener('auxclick',e=>{
  if(e.button===1)e.preventDefault();
});

let boardClipboard=null;
let boardClipboardPasteCount=0;


document.addEventListener('keydown',e=>{
  if(isTypingTarget(e.target)||isTypingTarget(document.activeElement))return;
  const command=e.ctrlKey||e.metaKey;
  const key=e.key.toLowerCase();
  if(command&&!e.altKey&&!e.shiftKey&&key==='c'){
    if(selectedModules.size){
      e.preventDefault();
      copyBoardSelection();
    }
    return;
  }
  if(command&&!e.altKey&&!e.shiftKey&&key==='v'){
    if(boardClipboard?.objects?.length){
      e.preventDefault();
      pasteBoardClipboard();
    }
    return;
  }
  if(command&&!e.altKey&&!e.shiftKey&&key==='d'){
    e.preventDefault();
    if(selectedModules.size)duplicateBoardSelection();
    return;
  }
  if(command&&!e.altKey&&key==='a'&&!boardKeyboardPanBlocked()){
    e.preventDefault();
    const modules=[...workspace.querySelectorAll('.module')];
    const allSelected=modules.length>0&&modules.every(module=>selectedModules.has(module));
    if(allSelected){
      clearSelection();
    }else{
      clearSelection();
      for(const module of modules)selectModule(module);
    }
    return;
  }
  if(command&&!e.altKey&&(key==='z'||key==='y')){
    e.preventDefault();
    if(key==='y'||(key==='z'&&e.shiftKey))redoBoardAction();
    else undoBoardAction();
    return;
  }
  if((e.key==='Delete'||e.key==='Backspace')&&selectedModules.size){
    e.preventDefault();
    deleteModules([...selectedModules]);
    return;
  }
  if(!command&&!e.altKey&&boardPanKeyDirection[key]&&!boardKeyboardPanBlocked()){
    e.preventDefault();
    startBoardKeyboardPan(key);
  }
});

window.addEventListener('resize',applyBoardCamera);


workspace.addEventListener('contextmenu',e=>{
  if(e.target instanceof Element&&e.target.closest('.richtext-editor.module-text-edit-active'))return;
  e.preventDefault();spawn=screenToBoard(e.clientX,e.clientY);if(menuSearch)menuSearch.value='';menuGroup=null;menuScrollPositions.clear();setMenuCategory('all');menu.classList.remove('is-open');void menu.offsetWidth;menu.style.left=`${e.clientX}px`;menu.style.top=`${e.clientY}px`;menu.classList.add('is-open');const r={width:menu.offsetWidth,height:menu.offsetHeight};menu.style.left=`${clamp(e.clientX,8,innerWidth-r.width-8)}px`;menu.style.top=`${clamp(e.clientY,8,innerHeight-r.height-8)}px`;menu.setAttribute('aria-hidden','false');keepTileMenuOnScreen();
});
document.addEventListener('pointerdown',e=>{
  if(!menu.contains(e.target)&&!e.target.closest?.('.halloween-subscription-dialog[open]'))closeMenu();
});

document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!selectedModules.size)return;
  if(e.shiftKey&&workspace.contains(e.target))return;
  const target=e.target instanceof Element?e.target:null;
  const module=target?.closest('.module');
  if(module&&selectedModules.has(module))return;
  clearSelection();
},true);


new ResizeObserver(keepTileMenuOnScreen).observe(menu);
window.addEventListener('resize',keepTileMenuOnScreen);
window.visualViewport?.addEventListener('resize',keepTileMenuOnScreen);
window.visualViewport?.addEventListener('scroll',keepTileMenuOnScreen);
keepTileMenuOnScreen();

const menuSearch=menu.querySelector('#context-menu-search');
const menuSearchClear=menu.querySelector('.context-menu__search-clear');
const menuNoResults=menu.querySelector('.context-menu__no-results');
const menuItems=[...menu.querySelectorAll('.context-menu__item[data-category]')];
menuItems.forEach(item=>{if(item.dataset.comingSoon==='true'||item.classList.contains('context-menu__item--coming-soon')||/coming soon/i.test(item.querySelector('small')?.textContent||'')){item.classList.add('context-menu__item--coming-soon');item.dataset.comingSoon='true';item.disabled=true;item.setAttribute('aria-disabled','true');item.setAttribute('aria-label',`${item.querySelector('strong')?.textContent}: Coming soon`)}});
// The board and portal both read the default free lineup from the Add Tile catalog.
const menuTilesByType=new Map(menuItems.filter(item=>item.dataset.module).map(item=>[item.dataset.module,item]));
const subscriberCrown=menu.querySelector('.holiday-subscriber-crown').cloneNode(true);
function applyMenuTileAccess(item,metadata){
  // Featured access is temporary. Preserve the underlying plan and crown.
  const featured=metadata?.featured??(item.dataset.featuredDefault==='true');
  const premium=metadata?.premium??!item.dataset.basicOrder;
  const locked=premium&&!featured;
  const changed=item.dataset.premium!==String(premium)||item.dataset.subscriberOnly!==String(locked)||item.dataset.featured!==String(featured);
  item.dataset.subscriberOnly=String(locked);
  item.dataset.featured=String(featured);
  item.dataset.premium=String(premium);
  let crown=item.querySelector('.holiday-subscriber-crown');
  if(!premium||window.ClassConnectPolicy)crown?.remove();
  else{
    if(!crown){
      crown=subscriberCrown.cloneNode(true);
      item.append(crown);
    }
    crown.title=featured?'Premium tile · Temporarily free while featured':subscriberCrown.title;
    crown.setAttribute('aria-label',crown.title);
  }
  return changed;
}
menuItems.forEach(item=>applyMenuTileAccess(item));
const menuBack=menu.querySelector('.tile-browser-back');
const menuHomeTitle=menu.querySelector('.context-menu__title');
const menuHeading=menu.querySelector('.tile-browser-heading');
const menuHolidays=['Christmas','Hanukkah','Halloween','Valentine’s Day','St. Patrick’s Day','Thanksgiving'];
const menuGroups=[
  {id:'favorites',label:'Favorites'},
  {id:'basic',label:'Basic',children:['basics','accessibility','audio','classconnect','media','noisemeters','sel','text','time','tools']},
  {id:'plan',label:'Planning',children:['basics','planning','tools','misc']},
  {id:'academics',label:'Academics',children:['art','classconnect','geography','language','literacy','math','music','pbis','science','sel']},
  {id:'holidays',label:'Holidays',children:menuHolidays.map((_,i)=>'holiday:'+i)},
  {id:'activities',label:'Misc & Activities',children:['misc','games','noisemeters','sel']},
];
const menuCategoryOrder=[...new Set(menuGroups.flatMap(group=>group.children||[]))];
menuGroups.unshift({id:'featured',label:'Featured'},{id:'all',label:'All',children:menuCategoryOrder});
let menuGroup=null, activeMenuCategory='all';
const menuScrollPositions=new Map();
const menuFavoritesStorageKey='teacherTiles.tileFavorites.v1';
const menuFavorites=new Set();
try{const saved=JSON.parse(localStorage.getItem(menuFavoritesStorageKey)||'[]');if(Array.isArray(saved))saved.filter(id=>typeof id==='string').forEach(id=>menuFavorites.add(id))}catch{}
const menuItemKey=item=>item.dataset.module||`coming-soon:${item.querySelector('strong')?.textContent.trim()}`;
menu.addEventListener('click',event=>{
  const star=event.target.closest('[data-tile-favorite]');if(!star)return;
  event.preventDefault();event.stopPropagation();
  const id=star.dataset.tileFavorite;
  if(menuFavorites.has(id))menuFavorites.delete(id);else menuFavorites.add(id);
  try{window.TeacherTilesCollectionPreferences.write(menuFavoritesStorageKey,JSON.stringify([...menuFavorites]))}catch{}
  const list=menu.querySelector('.context-menu__list'),scroll=list.scrollTop;
  applyMenuView();list.scrollTop=scroll;
  const next=[...menu.querySelectorAll('[data-tile-favorite]')].find(button=>button.dataset.tileFavorite===id);
  (next||menuBack)?.focus({preventScroll:true});
});

// Reuse the synced category IDs so existing pins carry over as favorites.
const menuFavoriteCategories=new Set();
try{const saved=JSON.parse(localStorage.getItem('teacherTiles.categoryPins.v1')||'[]');if(Array.isArray(saved))saved.filter(id=>(menuCategoryOrder.includes(id)||/^holiday:[0-5]$/.test(id))&&!['all','holidays'].includes(id)).forEach(id=>menuFavoriteCategories.add(id))}catch{}

menu.addEventListener('click',event=>{
  const button=event.target.closest('[data-category-favorite]');if(!button)return;
  event.preventDefault();event.stopPropagation();const id=button.dataset.categoryFavorite;if(['all','holidays'].includes(id))return;
  if(menuFavoriteCategories.has(id))menuFavoriteCategories.delete(id);else menuFavoriteCategories.add(id);
  try{window.TeacherTilesCollectionPreferences.write('teacherTiles.categoryPins.v1',JSON.stringify([...menuFavoriteCategories]))}catch{}
  const list=menu.querySelector('.context-menu__list'),scroll=list.scrollTop;
  applyMenuView();list.scrollTop=scroll;
  [...menu.querySelectorAll('[data-category-favorite]')].find(button=>button.dataset.categoryFavorite===id)?.focus({preventScroll:true});
});

// A keyboard-accessible corner grip resizes the catalog without changing board zoom.
const menuResizeGrip=document.createElement('button');menuResizeGrip.type='button';menuResizeGrip.className='context-menu__resize';menuResizeGrip.setAttribute('aria-label','Resize Add tile menu');menuResizeGrip.title='Drag to resize. Arrow keys adjust size.';menu.appendChild(menuResizeGrip);
const menuResetSize=document.createElement('button');menuResetSize.type='button';menuResetSize.className='context-menu__reset-size';menuResetSize.setAttribute('aria-label','Reset Scale');menuResetSize.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M3 3l6 6M16 21h5v-5m0 5-6-6M21 8V3h-5m5 0-6 6M3 16v5h5m-5 0 6-6"/></svg>';menuResetSize.title='Reset Scale';menuResetSize.hidden=true;
menu.querySelector('.context-menu__actions').insertBefore(menuResetSize,menu.querySelector('.context-menu__close'));

menuResetSize.addEventListener('click',event=>{
  event.stopPropagation();menu.style.removeProperty('--tile-menu-width');menu.style.removeProperty('--tile-menu-height');
  try{localStorage.removeItem('teacherTiles.menuSize.v1')}catch{}
  syncMenuResetSize();
  const rect=menu.getBoundingClientRect();menu.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-rect.width-8))}px`;menu.style.top=`${Math.max(8,Math.min(rect.top,innerHeight-rect.height-8))}px`;
  menu.querySelector('.context-menu__close')?.focus({preventScroll:true});
});


try{const saved=JSON.parse(localStorage.getItem('teacherTiles.menuSize.v1')||'null');if(saved&&Number.isFinite(saved.width)&&Number.isFinite(saved.height)){menu.style.setProperty('--tile-menu-width',`${Math.max(360,saved.width)}px`);menu.style.setProperty('--tile-menu-height',`${Math.max(280,saved.height)}px`)}}catch{}
syncMenuResetSize();
menuResizeGrip.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;event.preventDefault();event.stopPropagation();
  const rect=menu.getBoundingClientRect(),x=event.clientX,y=event.clientY;menuResizeGrip.setPointerCapture(event.pointerId);
  const move=e=>sizeTileMenu(Math.max(360,rect.width+e.clientX-x),Math.max(280,rect.height+e.clientY-y));
  const end=e=>{menuResizeGrip.removeEventListener('pointermove',move);menuResizeGrip.removeEventListener('pointerup',end);menuResizeGrip.removeEventListener('pointercancel',cancel);try{menuResizeGrip.releasePointerCapture(e.pointerId)}catch{}saveTileMenuSize()};
  const cancel=e=>{sizeTileMenu(rect.width,rect.height);end(e)};
  menuResizeGrip.addEventListener('pointermove',move);menuResizeGrip.addEventListener('pointerup',end);menuResizeGrip.addEventListener('pointercancel',cancel);
});
menuResizeGrip.addEventListener('keydown',event=>{
  const steps={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]},step=steps[event.key];if(!step)return;
  event.preventDefault();event.stopPropagation();const rect=menu.getBoundingClientRect();sizeTileMenu(Math.max(360,rect.width+step[0]),Math.max(280,rect.height+step[1]));saveTileMenuSize();
});
menu.querySelector('.context-menu__close')?.addEventListener('click',closeMenu);
const menuDragHeader=menu.querySelector('.context-menu__title-row');
menuDragHeader.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.target.closest('button,input'))return;
  event.preventDefault();event.stopPropagation();
  const rect=menu.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;
  menuDragHeader.setPointerCapture(event.pointerId);menu.classList.add('is-menu-dragging');
  const move=e=>{
    if(e.pointerId!==event.pointerId)return;
    menu.style.left=`${Math.max(8,Math.min(rect.left+e.clientX-startX,innerWidth-menu.offsetWidth-8))}px`;
    menu.style.top=`${Math.max(8,Math.min(rect.top+e.clientY-startY,innerHeight-menu.offsetHeight-8))}px`;
  };
  const end=e=>{
    if(e.pointerId!==event.pointerId)return;
    menu.classList.remove('is-menu-dragging');
    menuDragHeader.removeEventListener('pointermove',move);
    menuDragHeader.removeEventListener('pointerup',end);
    menuDragHeader.removeEventListener('pointercancel',end);
    menuDragHeader.removeEventListener('lostpointercapture',end);
    if(menuDragHeader.hasPointerCapture(event.pointerId))menuDragHeader.releasePointerCapture(event.pointerId);
  };
  menuDragHeader.addEventListener('pointermove',move);
  menuDragHeader.addEventListener('pointerup',end);
  menuDragHeader.addEventListener('pointercancel',end);
  menuDragHeader.addEventListener('lostpointercapture',end);
});

menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeMenu()}});


menuBack.addEventListener('click',backInMenu);
window.addEventListener('teachertiles:accountchange',()=>{
  if(menu.classList.contains('is-open')&&!window.ClassConnectPolicy?.student)applyMenuView();
});
// Cycle only while the open picker is idle. Keep the real value and accessible name stable.
(()=>{
  const examples=['noise meters','PBIS','Math'];
  let timer,index=0;
  function hint(){
    const language=document.documentElement.lang;
    const base=translateAppText('context.search');
    const prefix=language.startsWith('es')?'Prueba buscar':language.startsWith('en')?'Try searching':'';
    menuSearch.placeholder=index&&prefix?prefix+' - "'+examples[index-1]+'"':base;
  }
  function sync(){
    clearInterval(timer);
    index=0;
    hint();
    if(menu.classList.contains('is-open')&&!document.hidden&&!menuSearch.value&&!menuSearch.matches(':focus')){
      timer=setInterval(()=>{index=(index+1)%(examples.length+1);hint()},3500);
    }
  }
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class']});
  for(const event of ['focus','blur','input'])menuSearch.addEventListener(event,sync);
  document.addEventListener('visibilitychange',sync);
})();
menuSearch?.addEventListener('input',applyMenuView);
menuSearch?.addEventListener('pointerdown',e=>e.stopPropagation());
menuSearch?.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    e.stopPropagation();
    if(menuSearch.value){
      clearMenuSearch();
    }else{
      closeMenu();
    }
  }
});
menuSearchClear?.addEventListener('click',e=>{
  e.stopPropagation();
  clearMenuSearch();
  menuSearch?.focus();
});

const menuDice=menu.querySelector('.context-menu__dice');
function menuItemAvailable(item){
  const type=item.dataset.module;
  return !!type&&!item.disabled&&item.dataset.comingSoon!=='true'&&item.dataset.tileDisabled!=='true'&&
    !!document.getElementById(type+'-template')&&canPlaceBoardTile(type);
}
function randomTileChoices(){
  return menuItems.filter(item=>menuItemAvailable(item)&&menuItemPassesFilters(item));
}
function placeMenuTile(item){
  const type=item.dataset.module;
  const tile=createModule(type,spawn.x,spawn.y);
  if(!tile)return;
  window.TeacherTilesTileFilters?.record(type);
  if(!window.ClassConnectPolicy){
    window.dispatchEvent(new CustomEvent('teachertiles:placed-from-menu',{detail:type}));
  }
  closeMenu();
}
menuDice.addEventListener('click',()=>{
  const choices=randomTileChoices();
  if(choices.length)placeMenuTile(choices[Math.floor(Math.random()*choices.length)]);
});
menu.addEventListener('click',event=>{
  const item=event.target.closest('.context-menu__item[data-module]');
  if(item&&!item.disabled&&item.dataset.comingSoon!=='true'&&item.dataset.tileDisabled!=='true')placeMenuTile(item);
});

setMenuCategory('all');
window.addEventListener('teachertiles:languagechange',()=>requestAnimationFrame(applyMenuView));

const TILE_SKIN_CATALOG=Object.freeze([
  Object.freeze({id:'bouncingballs-popcorn',productId:'tile-skin-bouncingballs-popcorn',tileType:'bouncingballs',tileLabel:'Bouncing Balls',name:'Popcorn',description:'Pop fluffy popcorn as the room gets louder.',tags:'popcorn noise sound bouncing balls snack',released:92,preview:'tiles/sound-scenes/popcorn.svg'}),
  Object.freeze({id:'counters-bears',productId:'tile-skin-counters-bears',tileType:'counters',tileLabel:'Counters',name:'Math Bears',description:'Count, sort, and make patterns with four colors of little bears.',tags:'math bear counters counting sorting manipulatives teddy',released:91,preview:'tiles/counters/math-bears.svg'}),
  Object.freeze({id:'santaslist-frosted',productId:'tile-skin-santaslist-frosted',tileType:'santaslist',tileLabel:"Santa's List",name:'Frosted List',description:'An icy blue scroll with snowflakes and elegant winter lettering.',tags:'christmas holiday santa list frosted snowflakes',released:90,preview:'tiles/santas-list/assets/frosted-preview.png?v=20261127-wide-list'}),
  Object.freeze({"id": "christmastimer-snowman", "productId": "tile-skin-christmastimer-snowman", "tileType": "christmastimer", "tileLabel": "Christmas Timer", "name": "Snowman", "description": "Six cheerful snowman faces with cozy hats and frosty details.", "tags": "christmas holiday timer snowman", "released": 88, "preview": "tiles/christmas-timer/assets/snowman-preview.svg?v=4"}),
  Object.freeze({"id": "christmastimer-cookies", "productId": "tile-skin-christmastimer-cookies", "tileType": "christmastimer", "tileLabel": "Christmas Timer", "name": "Christmas Cookies", "description": "Six iced Christmas cookies, including a gingerbread friend.", "tags": "christmas holiday timer christmas cookies", "released": 89, "preview": "tiles/christmas-timer/assets/cookies-preview.svg?v=4"}),
  Object.freeze({"id":"ruler-clear","productId":"tile-skin-ruler-clear","tileType":"ruler","tileLabel":"Ruler","name":"No Background","description":"The classic ruler floats directly on your board without a tile background.","tags":"ruler measurement No Background","released":85,"preview":"tiles/ruler/assets/clear-preview.svg"}),
  Object.freeze({"id":"ruler-metal","productId":"tile-skin-ruler-metal","tileType":"ruler","tileLabel":"Ruler","name":"Brushed Metal","description":"A silver ruler with brushed metal texture and crisp dark measurement marks.","tags":"ruler measurement Brushed Metal","released":86,"preview":"tiles/ruler/assets/metal-preview.svg"}),
  Object.freeze({"id":"ruler-rainbow","productId":"tile-skin-ruler-rainbow","tileType":"ruler","tileLabel":"Ruler","name":"Rainbow Acrylic","description":"A pastel rainbow ruler with a glossy acrylic finish and clear measurement marks.","tags":"ruler measurement Rainbow Acrylic","released":87,"preview":"tiles/ruler/assets/rainbow-preview.svg"}),
  Object.freeze({"id":"date-desk","productId":"tile-skin-date-desk","tileType":"date","tileLabel":"Date","name":"Desk Calendar","description":"A coral desk calendar with cream pages and silver binding rings.","tags":"date calendar Desk Calendar","released":82,"preview":"tiles/date/assets/desk-preview.svg"}),
  Object.freeze({"id":"date-botanical","productId":"tile-skin-date-botanical","tileType":"date","tileLabel":"Date","name":"Botanical Calendar","description":"A soft sage calendar framed by delicate leafy corners.","tags":"date calendar Botanical Calendar","released":83,"preview":"tiles/date/assets/botanical-preview.svg?v=3"}),
  Object.freeze({"id":"date-midnight","productId":"tile-skin-date-midnight","tileType":"date","tileLabel":"Date","name":"Midnight Calendar","description":"A midnight-blue calendar with a golden moon and subtle star details.","tags":"date calendar Midnight Calendar","released":84,"preview":"tiles/date/assets/midnight-preview.svg"}),
  Object.freeze({"id":"writinglines-blocks","productId":"tile-skin-writinglines-blocks","tileType":"writinglines","tileLabel":"Writing Lines","name":"Alphabet Blocks","description":"Warm wood edging with colorful block corners for your handwriting practice.","tags":"writing lines handwriting Alphabet Blocks","released":77,"preview":"tiles/writing-lines/assets/blocks-preview.svg"}),
  Object.freeze({"id":"writinglines-storybook","productId":"tile-skin-writinglines-storybook","tileType":"writinglines","tileLabel":"Writing Lines","name":"Storybook","description":"Sage book covers and a warm illustrated page for every writing line.","tags":"writing lines handwriting Storybook","released":78,"preview":"tiles/writing-lines/assets/storybook-preview.svg"}),
  Object.freeze({"id":"writinglines-notebook","productId":"tile-skin-writinglines-notebook","tileType":"writinglines","tileLabel":"Writing Lines","name":"Spiral Notebook","description":"Cream notebook paper with a red margin and tidy spiral binding.","tags":"writing lines handwriting Spiral Notebook","released":79,"preview":"tiles/writing-lines/assets/notebook-preview.svg"}),
  Object.freeze({"id":"writinglines-arcade","productId":"tile-skin-writinglines-arcade","tileType":"writinglines","tileLabel":"Writing Lines","name":"Arcade","description":"A midnight writing board with cyan and violet arcade trim.","tags":"writing lines handwriting Arcade","released":80,"preview":"tiles/writing-lines/assets/arcade-preview.svg"}),
  Object.freeze({"id":"writinglines-index","productId":"tile-skin-writinglines-index","tileType":"writinglines","tileLabel":"Writing Lines","name":"Index Cards","description":"Crisp ivory cardstock with colorful stacked edges and clear writing guides.","tags":"writing lines handwriting Index Cards","released":81,"preview":"tiles/writing-lines/assets/index-preview.svg"}),
  Object.freeze({"id":"flashcard-blocks","productId":"tile-skin-flashcard-blocks","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Alphabet Blocks","description":"Colorful wooden edges frame a clean flashcard.","tags":"ABC Alphabet Blocks flashcards","released":67,"preview":"tiles/shared/flashcard-art/flashcard-blocks-preview.svg"}),
  Object.freeze({"id":"flashcard-storybook","productId":"tile-skin-flashcard-storybook","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Storybook","description":"An illustrated sage book frame with warm paper pages.","tags":"ABC Storybook flashcards","released":68,"preview":"tiles/shared/flashcard-art/flashcard-storybook-preview.svg"}),
  Object.freeze({"id":"flashcard-grid","productId":"tile-skin-flashcard-grid","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Counting Grid","description":"Blue graph paper with a counting-bead border.","tags":"Number Flashcards Counting Grid flashcards","released":69,"preview":"tiles/shared/flashcard-art/flashcard-grid-preview.svg"}),
  Object.freeze({"id":"flashcard-arcade","productId":"tile-skin-flashcard-arcade","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Arcade","description":"A midnight arcade display with cyan and violet trim.","tags":"Number Flashcards Arcade flashcards","released":70,"preview":"tiles/shared/flashcard-art/flashcard-arcade-preview.svg"}),
  Object.freeze({"id":"flashcard-notebook","productId":"tile-skin-flashcard-notebook","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Phonics Notebook","description":"Cream notebook paper, blue rules, and a red margin.","tags":"CVC Word Phonics Notebook flashcards","released":71,"preview":"tiles/shared/flashcard-art/flashcard-notebook-preview.svg"}),
  Object.freeze({"id":"flashcard-letter-tiles","productId":"tile-skin-flashcard-letter-tiles","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Letter Tiles","description":"A mint learning board with a warm letter-tile frame.","tags":"CVC Word Letter Tiles flashcards","released":72,"preview":"tiles/shared/flashcard-art/flashcard-letter-tiles-preview.svg"}),
  Object.freeze({"id":"flashcard-library","productId":"tile-skin-flashcard-library","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Library Card","description":"A classic library pocket with ruled ivory cardstock.","tags":"High Frequency Words Library Card flashcards","released":73,"preview":"tiles/shared/flashcard-art/flashcard-library-preview.svg"}),
  Object.freeze({"id":"flashcard-spotlight","productId":"tile-skin-flashcard-spotlight","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Spotlight","description":"Deep blue stage lighting and a soft golden frame.","tags":"High Frequency Words Spotlight flashcards","released":74,"preview":"tiles/shared/flashcard-art/flashcard-spotlight-preview.svg"}),
  Object.freeze({"id":"flashcard-photo","productId":"tile-skin-flashcard-photo","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Photo Frame","description":"A taped photo frame with a clean space for pictures and words.","tags":"Custom Flashcards Photo Frame flashcards","released":75,"preview":"tiles/shared/flashcard-art/flashcard-photo-preview.svg"}),
  Object.freeze({"id":"flashcard-index","productId":"tile-skin-flashcard-index","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Index Cards","description":"Crisp ruled cards with colorful stacked edges.","tags":"Custom Flashcards Index Cards flashcards","released":76,"preview":"tiles/shared/flashcard-art/flashcard-index-preview.svg"}),
  Object.freeze({"id": "sticky-taped", "productId": "tile-skin-sticky-taped", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Taped Up", "description": "A softly textured strip of tape holds your note on the board.", "tags": "Sticky Note Taped Up", "released": 21}),
  Object.freeze({"id": "sticky-ripped", "productId": "tile-skin-sticky-ripped", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Ripped-Edge", "description": "A paper note with a naturally torn bottom edge.", "tags": "Sticky Note Ripped-Edge", "released": 22}),
  Object.freeze({"id": "sticky-pinned", "productId": "tile-skin-sticky-pinned", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Pinned", "description": "A glossy red thumbtack pins your note in place.", "tags": "Sticky Note Pinned", "released": 23}),
  Object.freeze({id:'textbubble-speech',productId:'tile-skin-textbubble-speech',tileType:'textbubble',tileLabel:'Text Bubble',name:'Speech Bubble',description:'A rounded speech bubble with a playful pointed tail.',tags:'text bubble speech bubble',released:47}),
  Object.freeze({id:'textbubble-scrap',productId:'tile-skin-textbubble-scrap',tileType:'textbubble',tileLabel:'Text Bubble',name:'Scrap Paper',description:'A torn scrap of paper with soft fibers and uneven edges.',tags:'text bubble scrap paper',released:48}),
  Object.freeze({"id": "textbubble-clear", "productId": "tile-skin-textbubble-clear", "tileType": "textbubble", "tileLabel": "Text Bubble", "name": "No Background", "description": "Your text floats directly on the board.", "tags": "Text Bubble No Background", "released": 24}),
  Object.freeze({"id": "richtext-clear", "productId": "tile-skin-richtext-clear", "tileType": "richtext", "tileLabel": "Rich Text", "name": "No Background", "description": "Your formatted document floats directly on the board with no tile shell.", "tags": "Rich Text No Background transparent clear floating text document", "released": 27}),
  Object.freeze({id:'spinner-carnival',productId:'tile-skin-spinner-carnival',tileType:'spinner',tileLabel:'Spinner',name:'Carnival Spinner',description:'A colorful carnival wheel with golden trim and chasing lights on every segment.',tags:'spinner carnival fairground wheel lights marquee names',released:42}),
  Object.freeze({id:'popsicle-gumball',productId:'tile-skin-popsicle-gumball',tileType:'popsiclesticks',tileLabel:'Popsicle Sticks',name:'Gumball Machine',description:'Turn the handle and dispense a colorful gumball with a student’s name.',tags:'popsicle sticks gumball machine candy student name picker',released:44}),
  Object.freeze({id:'halloweentimer-ghost',tileType:'halloweentimer',tileLabel:'Halloween Timer',name:'Ghost',description:'A round little ghost with six expressive faces and a soft radial countdown.',productId:'tile-skin-halloweentimer-ghost',tags:'halloween ghost timer faces',released:66,preview:'tiles/halloween/assets/ghost-timer.svg?v=4'}),
  Object.freeze({id:'pumpkinpatch-graveyard',tileType:'pumpkinpatch',tileLabel:'Pumpkin Patch',name:'Graveyard',description:'A moonlit pumpkin garden with an old manor, weathered graves, and drifting fog.',productId:'tile-skin-pumpkinpatch-graveyard',tags:'halloween pumpkin patch graveyard haunted manor fog',released:65,preview:'tiles/halloween/assets/graveyard-scene.png'}),
  Object.freeze({id:'lavalamp-neon',productId:'tile-skin-lavalamp-neon',tileType:'lavalamp',tileLabel:'Lava Lamp',name:'Neon',description:'Electric colors and a soft neon glow.',tags:'lava lamp neon electric bright glowing',released:45}),
  Object.freeze({id:'lavalamp-clear',productId:'tile-skin-lavalamp-clear',tileType:'lavalamp',tileLabel:'Lava Lamp',name:'No Background',description:'A glowing lava lamp floating directly on your board.',tags:'lava lamp clear transparent no background',released:43}),
  Object.freeze({id:'spinner-clear',productId:'tile-skin-spinner-clear',tileType:'spinner',tileLabel:'Spinner',name:'No Background',description:'A colorful spinning wheel floating directly on your board.',tags:'spinner wheel clear transparent no background names',released:41}),
  Object.freeze({"id": "chime-clear", "productId": "tile-skin-chime-clear", "tileType": "chime", "tileLabel": "Chime", "name": "No Background", "description": "Let the classroom chime float directly on the board with no tile shell.", "tags": "Chime No Background clear transparent sel calm mindfulness mallet", "released": 28}),
  Object.freeze({"id": "clock-digital", "productId": "tile-skin-clock-digital", "tileType": "clock", "tileLabel": "Clock", "name": "Digital Clock", "description": "A bedside clock with a dark casing and glowing digital display.", "tags": "Clock Digital Clock", "released": 25}),
  Object.freeze({"id": "clock-analog-clear", "productId": "tile-skin-clock-analog-clear", "tileType": "clock", "tileLabel": "Clock", "name": "No Background Analog", "description": "A classic round analog clock floating directly on the board.", "tags": "Clock No Background Analog", "released": 26}),
  Object.freeze({id:'dice-clear',productId:'tile-skin-dice-clear',tileType:'dice',tileLabel:'Dice',name:'No Background',description:'Loose dice on the board, with no tile background.',tags:'dice clear transparent floating math tools',released:20}),
  Object.freeze({
    id:'magnifier-classic',
    productId:'tile-skin-magnifier-classic',
    tileType:'magnifier',
    tileLabel:'Magnifier',
    name:'Classic Magnifying Glass',
    description:'The original round lens with a steel rim and angled handle.',
    tags:'accessibility lens glass round classic original',
    released:1
  }),
  Object.freeze({
    id:'youtube-retro-tv',productId:'tile-skin-youtube-retro-tv',tileType:'youtube',tileLabel:'YouTube',
    name:'Vintage Television',description:'A woodgrain television with rounded glass, speaker vents, and tuning knobs.',
    tags:'youtube video tv television retro vintage old fashioned wood',released:2
  }),
  Object.freeze({
    id:'todo-clipboard',productId:'tile-skin-todo-clipboard',tileType:'todo',tileLabel:'To-Do',
    name:'Classroom Clipboard',description:'A paper checklist clipped onto a warm wooden board.',
    tags:'todo to-do checklist clipboard paper classroom office',released:3
  }),
  Object.freeze({
    id:'calendar-paper-stack',productId:'tile-skin-calendar-paper-stack',tileType:'calendar',tileLabel:'Calendar',
    name:'Page-Stack Calendar',description:'A bound paper calendar with dimensional pages layered underneath.',
    tags:'calendar paper pages stack realistic bound depth',released:4
  }),
  Object.freeze({
    id:'attendance-beehive',productId:'tile-skin-attendance-beehive',tileType:'attendance',tileLabel:'Attendance',
    name:'Beehive',description:'Students become busy bees that check in by flying into a warm classroom hive.',
    tags:'attendance bee bees beehive hive honey garden yellow classroom',magnetSrc:'assets/attendance/bee.png',released:5
  }),
  Object.freeze({
    id:'attendance-monkeys',productId:'tile-skin-attendance-monkeys',tileType:'attendance',tileLabel:'Attendance',
    name:'Monkeys',description:'Students become playful monkeys that check in on a leafy jungle tree.',
    tags:'attendance monkey monkeys jungle tree forest animal green',magnetSrc:'assets/attendance/monkey.png',released:6
  }),
  Object.freeze({
    id:'attendance-froggies',productId:'tile-skin-attendance-froggies',tileType:'attendance',tileLabel:'Attendance',
    name:'Froggies',description:'Students become little frogs that hop onto a giant lily pad in the pond.',
    tags:'attendance frog frogs froggies pond lily pad lilypad water animal',magnetSrc:'assets/attendance/froggie.png',released:7
  }),
  Object.freeze({
    id:'attendance-bubble-tea',productId:'tile-skin-attendance-bubble-tea',tileType:'attendance',tileLabel:'Attendance',
    name:'Bubble Tea',description:'Students become boba pearls that drop into a colorful bubble tea cup.',
    tags:'attendance bubble tea boba pearls drink cup cafe',magnetSrc:'assets/attendance/boba.png',released:8
  }),
  Object.freeze({
    id:'stoplight-freestanding',productId:'tile-skin-stoplight-freestanding',tileType:'stoplight',tileLabel:'Stoplight',
    name:'No Background',description:'The stoplight itself becomes the tile, floating cleanly on the board.',
    tags:'stoplight traffic light freestanding floating object sel',released:9
  }),
  Object.freeze({
    id:'stoplight-simplistic',productId:'tile-skin-stoplight-simplistic',tileType:'stoplight',tileLabel:'Stoplight',
    name:'Simplistic Stoplight',description:'A simplified version of the stoplight with minimalistic design.',
    tags:'stoplight traffic light simple simplistic classroom gray',released:10
  }),
  Object.freeze({
    id:'progressbar-capsule',productId:'tile-skin-progressbar-capsule',tileType:'progressbar',tileLabel:'Progress Bar',
    name:'No Background',description:'A large pill-shaped progress bar without a rectangular tile shell.',
    tags:'progress bar capsule pill floating freestanding timer',released:11
  }),
  Object.freeze({
    id:'timer-freestanding',productId:'tile-skin-timer-freestanding',tileType:'timer',tileLabel:'Visual Timer',
    name:'No Background',description:'The animated timer shape becomes the tile and floats directly on the board.',
    tags:'visual timer floating freestanding object clock countdown',released:12
  }),
  Object.freeze({id:'calculator-retro',productId:'tile-skin-calculator-retro',tileType:'calculator',tileLabel:'Calculator',name:'Retro Desk',description:'Cream keys, a sage display, and vintage desktop details.',tags:'calculator retro desk',released:49}),
  Object.freeze({id:'calculator-glass',productId:'tile-skin-calculator-glass',tileType:'calculator',tileLabel:'Calculator',name:'Midnight Glass',description:'Smoky glass keys with cool blue and violet accents.',tags:'calculator midnight glass',released:50}),
  Object.freeze({id:'timer-neon',productId:'tile-skin-timer-neon',tileType:'timer',tileLabel:'Visual Timer',name:'Neon',description:'Eight electric colors with luminous edges and a soft neon glow.',tags:'visual timer neon',released:46}),
  Object.freeze({id:'timer-solid',productId:'tile-skin-timer-solid',tileType:'timer',tileLabel:'Visual Timer',name:'Solid',description:'A bold timer that starts empty and fills with solid color as time passes.',tags:'visual timer solid vivid bold',released:13}),
  Object.freeze({id:'timer-liquid',productId:'tile-skin-timer-liquid',tileType:'timer',tileLabel:'Visual Timer',name:'Liquid Fill',description:'Your timer shape fills with gently moving liquid as time passes.',tags:'visual timer liquid fill water wave',released:14}),
  Object.freeze({id:'visualschedule-planner',productId:'tile-skin-visualschedule-planner',tileType:'visualschedule',tileLabel:'Visual Schedule',name:'Planner Book',description:'A spiral-bound blue planner with paper pages for your daily schedule.',tags:'visual schedule planner book spiral notebook',released:34}),
  Object.freeze({id:'interactive-wonders',productId:'tile-skin-interactive-wonders',tileType:'interactive',tileLabel:'Interactive Timers',name:'Interactive Pack I',description:'Four playful timers: Firework, Ice, Ice Cream, and Ants.',tags:'interactive timer firework ice cream ants pizza',released:40}),
  Object.freeze({id:'meditation-rainbow',productId:'tile-skin-meditation-rainbow',tileType:'meditation',tileLabel:'Meditation',name:'Rainbow Breath',description:'Translucent rainbow bands rise together on the inhale and recede on the exhale.',tags:'meditation rainbow breath breathing sel',released:33,preferredSize:Object.freeze({width:640,height:440})}),
  Object.freeze({id:'squishy-gel-cube',productId:'tile-skin-squishy-gel-cube',tileType:'squishy',tileLabel:'Squishy',name:'3D Squishy',description:'Grab, stretch, rotate, and toss a soft 3D gel cube with spring physics.',tags:'squishy gel cube 3d sensory',released:32}),
  Object.freeze({id:'soundscapes-vinyl',productId:'tile-skin-soundscapes-vinyl',tileType:'boombox',tileLabel:'Soundscapes',name:'Vinyl',description:'Turn Soundscapes into a spinning record player.',tags:'soundscapes audio vinyl record music ambient sound',released:29}),
  Object.freeze({id:'soundscapes-music-player',productId:'tile-skin-soundscapes-music-player',tileType:'boombox',tileLabel:'Soundscapes',name:'Music Player',description:'A polished modern music-player layout for classroom soundscapes.',tags:'soundscapes audio music player modern ambient sound',released:30}),
  Object.freeze({id:'soundscapes-ipod',productId:'tile-skin-soundscapes-ipod',tileType:'boombox',tileLabel:'Soundscapes',name:'iPod',description:'A classic click-wheel player look for your classroom soundscapes.',tags:'soundscapes audio ipod click wheel retro music ambient sound',released:31,preferredSize:Object.freeze({width:270,height:430})})
]);
const CURSOR_COLOR_PACK_PRODUCT_ID='cursor-color-pack';
const CURSOR_CATALOG=Object.freeze([
  Object.freeze({id:'default',productId:'',name:'Default',description:'Use your normal device cursor.',color:'#252a31'}),
  Object.freeze({id:'blue',productId:CURSOR_COLOR_PACK_PRODUCT_ID,assetVersion:'illustrated-2',name:'Electric Blue',description:'Bright and crisp.',color:'#3182f6'}),
  Object.freeze({id:'red',productId:CURSOR_COLOR_PACK_PRODUCT_ID,assetVersion:'illustrated-2',name:'Cherry Red',description:'Bold classroom red.',color:'#ef4444'}),
  Object.freeze({id:'green',productId:CURSOR_COLOR_PACK_PRODUCT_ID,assetVersion:'illustrated-2',name:'Marker Green',description:'Lively marker green.',color:'#22a860'}),
  Object.freeze({id:'purple',productId:CURSOR_COLOR_PACK_PRODUCT_ID,assetVersion:'illustrated-2',name:'Violet',description:'Rich violet purple.',color:'#8b5cf6'}),
  Object.freeze({id:'gold',productId:CURSOR_COLOR_PACK_PRODUCT_ID,assetVersion:'illustrated-2',name:'Golden Chalk',description:'Warm golden yellow.',color:'#e2a51f'}),
  ...window.TeacherTilesCursorPacks.flatMap(pack=>pack.cursors)
]);
const ACTIVE_CURSOR_KEY='teacherTilesActiveCursor';
const SHOP_OWNED_PRODUCTS_KEY='teacherTilesOwnedShopPacks';
const ADDITIONAL_STICKER_PACKS=window.TeacherTilesStickerPacks;
const COLLECTION_PACK_PRODUCTS=Object.freeze({
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.flatMap(p=>[[p.id+'-theme-pack',p.productId],[p.id+'-theme-fan',p.productId]])),
'autumn-forest-theme-pack':'theme-autumn-forest','autumn-forest-theme-fan':'theme-autumn-forest','feast-theme-pack':'theme-feast','feast-theme-fan':'theme-feast','leaves-theme-pack':'theme-leaves','leaves-theme-fan':'theme-leaves',

'deep-theme-pack':'theme-deep','deep-theme-fan':'theme-deep','pastels2-theme-pack':'theme-pastels2','pastels2-theme-fan':'theme-pastels2','flowers-theme-pack':'theme-flowers','flowers-theme-fan':'theme-flowers',
  'webbed-theme-pack':'theme-webbed','webbed-theme-fan':'theme-webbed','haunted-house-theme-pack':'theme-haunted-house','haunted-house-theme-fan':'theme-haunted-house','pumpkin-theme-pack':'theme-pumpkin','pumpkin-theme-fan':'theme-pumpkin',
  'fireplace-theme-pack':'theme-fireplace','campfire-theme-pack':'theme-campfire','fireflies-theme-pack':'theme-fireflies','beach-theme-pack':'theme-beach','christmas-tree-theme-pack':'theme-christmas-tree',
  'outer-space-theme-pack':'theme-outer-space','frosted-window-theme-pack':'theme-frosted-window',
  'basic-theme-pack':'theme-basic',
  'bamboo-theme-pack':'theme-bamboo',
  'underwater-theme-pack':'theme-underwater','rainy-window-theme-pack':'theme-rainy-window',
  'pastel-theme-pack':'theme-pastel',
  'polka-dot-theme-pack':'theme-polka-dot',
  'programmer-theme-pack':'theme-programmer',
  'wood-theme-pack':'theme-wood',
  'notebook-theme-pack':'theme-notebook',
  'cardboard-theme-pack':'theme-cardboard',
  'metal-theme-pack':'theme-metal',
  'cosmos-theme-pack':'theme-cosmos',
  'corkboard-theme-pack':'theme-corkboard',
  'emoji-sticker-pack':'sticker-emoji',
  'nature-emojis-sticker-pack':'sticker-nature-emojis',
  'weather-emojis-sticker-pack':'sticker-weather-emojis',
  'animal-emojis-sticker-pack':'sticker-animal-emojis',
  'more-faces-sticker-pack':'sticker-more-faces',
  'symbols-sticker-pack':'sticker-symbols',
  'food-sticker-pack':'sticker-food',
  'colored-hearts-sticker-pack':'sticker-colored-hearts',
  'decorative-hearts-sticker-pack':'sticker-decorative-hearts',
  'country-flags-sticker-pack':'sticker-country-flags',
  ...Object.fromEntries(ADDITIONAL_STICKER_PACKS.map(pack=>[`${pack.id}-sticker-pack`,pack.productId]))
});
const THEME_CHOICE_PRODUCTS=Object.freeze({
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.map(p=>[p.id,p.productId])),
'autumn-forest':'theme-autumn-forest','feast':'theme-feast','leaves':'theme-leaves',
'deep':'theme-deep','pastels2':'theme-pastels2','flowers':'theme-flowers',
  'webbed':'theme-webbed','haunted-house':'theme-haunted-house','pumpkin':'theme-pumpkin',
  'fireplace':'theme-fireplace','campfire':'theme-campfire','fireflies':'theme-fireflies','beach':'theme-beach','christmas':'theme-christmas-tree',
  outer:'theme-outer-space',frosted:'theme-frosted-window',
  basic:'theme-basic',
  bamboo:'theme-bamboo',
  underwater:'theme-underwater',rainy:'theme-rainy-window',
  pastel:'theme-pastel',polka:'theme-polka-dot',programmer:'theme-programmer',wood:'theme-wood',notebook:'theme-notebook',cardboard:'theme-cardboard',metal:'theme-metal',cosmos:'theme-cosmos',corkboard:'theme-corkboard'
});


// Render crown hints outside cards and drawers so overflow cannot clip them.
(()=>{
  let hint=null,anchor=null;
  function hide(){hint?.remove();hint=null;anchor=null}
  function show(target){
    if(anchor===target)return;
    hide();anchor=target;
    hint=document.createElement('div');hint.className='subscription-access-tooltip';
    hint.setAttribute('role','tooltip');hint.textContent=target.getAttribute('aria-label');
    (document.fullscreenElement||document.body).append(hint);
    const rect=target.getBoundingClientRect(),box=hint.getBoundingClientRect();
    hint.style.left=Math.max(8,Math.min(rect.left,innerWidth-box.width-8))+'px';
    hint.style.top=Math.max(8,rect.bottom+8+box.height<=innerHeight-8?rect.bottom+8:rect.top-box.height-8)+'px';
  }
  document.addEventListener('pointerover',event=>{const target=event.target.closest?.('.subscription-access-crown');if(target)show(target)});
  document.addEventListener('pointerout',event=>{if(anchor?.contains(event.target)&&!anchor.contains(event.relatedTarget))hide()});
  document.addEventListener('focusin',event=>{if(event.target.matches('.subscription-access-crown'))show(event.target)});
  document.addEventListener('focusout',event=>{if(event.target===anchor)hide()});
  document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  document.addEventListener('pointerdown',hide,true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hide()});
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)hide()}).observe(document.documentElement,{childList:true,subtree:true});
})();


const cursorSpriteLoads=new Map();
let cursorEquipGeneration=0;


migrateLegacyCursorOwnership();
applyAppCursor(localStorage.getItem(ACTIVE_CURSOR_KEY)||'default',{persist:false});


window.TeacherTilesPdf.enableBoardDrop(workspace);
const workspaceEmptyHint=document.getElementById('workspace-empty-hint');


const workspaceModuleObserver=new MutationObserver(updateWorkspaceEmptyState);
workspaceModuleObserver.observe(workspace,{childList:true,subtree:false});
updateWorkspaceEmptyState();

const workspaceSpellcheckObserver=new MutationObserver(records=>{
  for(const record of records){
    for(const node of record.addedNodes){
      if(node instanceof Element&&(node.classList.contains('module')||node.closest('.module')))disableModuleSpellcheck(node);
    }
  }
});
workspaceSpellcheckObserver.observe(workspace,{childList:true,subtree:true});

let snapGroupSequence=0;


const TEXT_ENTRY_SELECTOR='textarea,[contenteditable]:not([contenteditable="false"]),[role="textbox"],input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="url"],input[type="tel"],input[type="password"]';
let activeModuleTextEditor=null;
const moduleTextClickState=new WeakMap();


const FLOATING_TILE_SKIN_IDS=new Set(['stoplight-freestanding','progressbar-capsule','timer-freestanding','magnifier-classic']);

const TILE_FULLSCREEN_ENTER_ICON='<svg class="module-fullscreen-icon module-fullscreen-icon--enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5"/></svg>';
const TILE_FULLSCREEN_EXIT_ICON='<svg class="module-fullscreen-icon module-fullscreen-icon--exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h5V4M20 9h-5V4M15 20v-5h5M9 20v-5H4"/></svg>';
const TILE_PIN_OFF_ICON='<svg class="module-pin-icon module-pin-icon--off" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3-1-5Z"/><path d="M12 14v6"/></svg>';
const TILE_PIN_ON_ICON='<svg class="module-pin-icon module-pin-icon--on" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3-1-5Z" fill="currentColor"/><path d="M12 14v6"/></svg>';


document.addEventListener('pointerdown',event=>{
  if(!activeModuleTextEditor||!(event.target instanceof Node))return;
  if(event.target instanceof Element&&event.target.closest('[data-preserve-text-edit="true"]'))return;
  if(event.target===activeModuleTextEditor||activeModuleTextEditor.contains(event.target))return;
  exitModuleTextEdit(activeModuleTextEditor);
},true);

document.addEventListener('pointerdown',event=>{
  const field=document.activeElement;
  if(!(field instanceof HTMLElement)||!field.matches(TEXT_ENTRY_SELECTOR)||!(event.target instanceof Node))return;
  if(event.target instanceof Element&&event.target.closest('[data-preserve-text-edit="true"]'))return;
  if(event.target===field||field.contains(event.target))return;
  collapseTextEntrySelection(field);
},true);

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&activeModuleTextEditor){
    event.preventDefault();
    exitModuleTextEdit(activeModuleTextEditor);
  }
},true);


window.addEventListener('pagehide',releaseAllCameraStreams);


workspace.addEventListener('dragover',e=>{const types=[...e.dataTransfer.types];if(types.includes('Files')||types.includes('text/uri-list')||types.includes('text/html')||types.includes('text/plain'))e.preventDefault()});
workspace.addEventListener('drop',e=>{if(e.target.closest('.image-module'))return;const src=getDraggedImageSource(e.dataTransfer);if(!src)return;e.preventDefault();const p=screenToBoard(e.clientX,e.clientY);const m=createModule('image',p.x,p.y);if(src.file)m?._setImage?.(src.file);else if(src.url)m?._setImageUrl?.(src.url,{attribution:src.attribution})});

const THEME_STORAGE_KEY='modular-space-theme';
const TEACHERTILES_THEMES=new Set([
  ...window.TeacherTilesMotionScenes.choices.map(v=>v.id),
'autumn-forest','autumn-forest-light','feast','feast-light','leaves','leaves-light',
  'webbed-light','webbed','haunted-house-light','haunted-house','pumpkin-orange','pumpkin-yellow',
  'fireplace-light','fireplace','campfire-light','campfire','fireflies-light','fireflies','beach-light','beach','christmas-tree-light','christmas-tree',
  "outer-space-light","outer-space","frosted-window-light","frosted-window",
  "basic-red","basic-orange","basic-yellow","basic-green","basic-blue","basic-indigo","basic-violet","bamboo-yellow","bamboo-brown","bamboo-green",
  'underwater-ocean','rainy-window','underwater-ocean-light','rainy-window-light',
  'light','dark','gray',
'deep-midnight-blue','deep-aurora-purple','deep-cosmic-depths','pastels2-peach','pastels2-apricot','pastels2-mint','pastels2-aqua','pastels2-blush','flowers-rose','flowers-sage','flowers-sky','flowers-lilac','flowers-buttercream',
  'pastel-red','pastel-yellow','pastel-green','pastel-blue','pastel-lilac',
  'polka-berry','polka-sunshine','polka-mint','polka-sky','polka-lavender',
  'programmer-green','programmer-red','programmer-yellow','programmer-blue',
  'wood-oak','wood-spruce','wood-redwood','wood-cherry',
  'notebook-red','notebook-blue','notebook-black',
  'cardboard-kraft','cardboard-white','cardboard-blue','cardboard-rose',
  'metal-copper','metal-iron','metal-dark-steel','metal-cobalt',
  'cosmos-nebula','cosmos-pulsar','cosmos-milky-way','cosmos-red-dwarf',
  'corkboard-red','corkboard-blue','corkboard-green','corkboard-gold'
]);
const THEME_BODY_CLASSES=[
  ...window.TeacherTilesMotionScenes.choices.map(v=>'theme-'+v.id),
'theme-autumn-forest','theme-autumn-forest-light','theme-feast','theme-feast-light','theme-leaves','theme-leaves-light',
'theme-deep-midnight-blue','theme-deep-aurora-purple','theme-deep-cosmic-depths','theme-pastels2-peach','theme-pastels2-apricot','theme-pastels2-mint','theme-pastels2-aqua','theme-pastels2-blush','theme-flowers-rose','theme-flowers-sage','theme-flowers-sky','theme-flowers-lilac','theme-flowers-buttercream',
  'theme-webbed-light','theme-webbed','theme-haunted-house-light','theme-haunted-house','theme-pumpkin-orange','theme-pumpkin-yellow',
  'theme-fireplace-light','theme-fireplace','theme-campfire-light','theme-campfire','theme-fireflies-light','theme-fireflies','theme-beach-light','theme-beach','theme-christmas-tree-light','theme-christmas-tree',
  "theme-outer-space-light","theme-outer-space","theme-frosted-window-light","theme-frosted-window",
  "theme-basic-red","theme-basic-orange","theme-basic-yellow","theme-basic-green","theme-basic-blue","theme-basic-indigo","theme-basic-violet","theme-bamboo-yellow","theme-bamboo-brown","theme-bamboo-green",
  'theme-underwater-ocean','theme-rainy-window','theme-underwater-ocean-light','theme-rainy-window-light',
  'dark','theme-gray',
  'theme-pastel-red','theme-pastel-yellow','theme-pastel-green','theme-pastel-blue','theme-pastel-lilac',
  'theme-polka-berry','theme-polka-sunshine','theme-polka-mint','theme-polka-sky','theme-polka-lavender',
  'theme-programmer-green','theme-programmer-red','theme-programmer-yellow','theme-programmer-blue',
  'theme-wood-oak','theme-wood-spruce','theme-wood-redwood','theme-wood-cherry',
  'theme-notebook-red','theme-notebook-blue','theme-notebook-black',
  'theme-cardboard-kraft','theme-cardboard-white','theme-cardboard-blue','theme-cardboard-rose',
  'theme-metal-copper','theme-metal-iron','theme-metal-dark-steel','theme-metal-cobalt',
  'theme-cosmos-nebula','theme-cosmos-pulsar','theme-cosmos-milky-way','theme-cosmos-red-dwarf',
  'theme-corkboard-red','theme-corkboard-blue','theme-corkboard-green','theme-corkboard-gold'
];


const THEME_ENTITLEMENT_PREFIXES=[
  ...window.TeacherTilesMotionScenes.packs.map(p=>[p.id,p.productId]),
['autumn-forest','theme-autumn-forest'],['feast','theme-feast'],['leaves','theme-leaves'],
['deep-','theme-deep'],['pastels2-','theme-pastels2'],['flowers-','theme-flowers'],
  ['webbed','theme-webbed'],['haunted-house','theme-haunted-house'],['pumpkin','theme-pumpkin'],
  ['fireplace','theme-fireplace'],['campfire','theme-campfire'],['fireflies','theme-fireflies'],['beach','theme-beach'],['christmas-tree','theme-christmas-tree'],
  ['outer-space','theme-outer-space'],['frosted-window','theme-frosted-window'],
  ['basic-','theme-basic'],
  ['bamboo-','theme-bamboo'],
  ['underwater-','theme-underwater'],['rainy-','theme-rainy-window'],
  ['pastel-','theme-pastel'],['polka-','theme-polka-dot'],['programmer-','theme-programmer'],
  ['wood-','theme-wood'],['notebook-','theme-notebook'],['cardboard-','theme-cardboard'],
  ['metal-','theme-metal'],['cosmos-','theme-cosmos'],['corkboard-','theme-corkboard']
];
const SHELF_ENTITLEMENTS={
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.flatMap(p=>[[p.id+'-theme-pack',p.productId],[p.id+'-theme-fan',p.productId]])),
'autumn-forest-theme-pack':'theme-autumn-forest','autumn-forest-theme-fan':'theme-autumn-forest','feast-theme-pack':'theme-feast','feast-theme-fan':'theme-feast','leaves-theme-pack':'theme-leaves','leaves-theme-fan':'theme-leaves',

'deep-theme-pack':'theme-deep','deep-theme-fan':'theme-deep','pastels2-theme-pack':'theme-pastels2','pastels2-theme-fan':'theme-pastels2','flowers-theme-pack':'theme-flowers','flowers-theme-fan':'theme-flowers',
  'webbed-theme-pack':'theme-webbed','webbed-theme-fan':'theme-webbed','haunted-house-theme-pack':'theme-haunted-house','haunted-house-theme-fan':'theme-haunted-house','pumpkin-theme-pack':'theme-pumpkin','pumpkin-theme-fan':'theme-pumpkin',
  'fireplace-theme-pack':'theme-fireplace','fireplace-theme-fan':'theme-fireplace','campfire-theme-pack':'theme-campfire','campfire-theme-fan':'theme-campfire','fireflies-theme-pack':'theme-fireflies','fireflies-theme-fan':'theme-fireflies','beach-theme-pack':'theme-beach','beach-theme-fan':'theme-beach','christmas-tree-theme-pack':'theme-christmas-tree','christmas-tree-theme-fan':'theme-christmas-tree',
  'outer-space-theme-pack':'theme-outer-space','outer-space-theme-fan':'theme-outer-space','frosted-window-theme-pack':'theme-frosted-window','frosted-window-theme-fan':'theme-frosted-window',
  'basic-theme-pack':'theme-basic','basic-theme-fan':'theme-basic',
  'bamboo-theme-pack':'theme-bamboo','bamboo-theme-fan':'theme-bamboo',
  'underwater-theme-pack':'theme-underwater','underwater-theme-fan':'theme-underwater',
  'rainy-window-theme-pack':'theme-rainy-window','rainy-window-theme-fan':'theme-rainy-window',
  'pastel-theme-pack':'theme-pastel','pastel-theme-fan':'theme-pastel',
  'polka-dot-theme-pack':'theme-polka-dot','polka-dot-theme-fan':'theme-polka-dot',
  'programmer-theme-pack':'theme-programmer','programmer-theme-fan':'theme-programmer',
  'wood-theme-pack':'theme-wood','wood-theme-fan':'theme-wood',
  'notebook-theme-pack':'theme-notebook','notebook-theme-fan':'theme-notebook',
  'cardboard-theme-pack':'theme-cardboard','cardboard-theme-fan':'theme-cardboard',
  'metal-theme-pack':'theme-metal','metal-theme-fan':'theme-metal',
  'cosmos-theme-pack':'theme-cosmos','cosmos-theme-fan':'theme-cosmos',
  'corkboard-theme-pack':'theme-corkboard','corkboard-theme-fan':'theme-corkboard',
  'emoji-sticker-pack':'sticker-emoji','emoji-sticker-drawer':'sticker-emoji',
  'nature-emojis-sticker-pack':'sticker-nature-emojis','nature-emojis-sticker-drawer':'sticker-nature-emojis',
  'animal-emojis-sticker-pack':'sticker-animal-emojis','animal-emojis-sticker-drawer':'sticker-animal-emojis',
  'more-faces-sticker-pack':'sticker-more-faces','more-faces-sticker-drawer':'sticker-more-faces',
  'symbols-sticker-pack':'sticker-symbols','symbols-sticker-drawer':'sticker-symbols',
  'food-sticker-pack':'sticker-food','food-sticker-drawer':'sticker-food',
  'colored-hearts-sticker-pack':'sticker-colored-hearts','colored-hearts-sticker-drawer':'sticker-colored-hearts',
  'decorative-hearts-sticker-pack':'sticker-decorative-hearts','decorative-hearts-sticker-drawer':'sticker-decorative-hearts',
  'country-flags-sticker-pack':'sticker-country-flags','country-flags-sticker-drawer':'sticker-country-flags'
};


window.addEventListener('teachertiles:accountchange',syncCosmeticEntitlements);


let activeBoardTheme='light';


applyTeacherTheme('light',{persist:false});
window.TeacherTilesTheme={get selected(){return activeBoardTheme},showBoard:()=>applyTeacherTheme(activeBoardTheme,{persist:false,presentation:true}),hideBoard:()=>applyTeacherTheme('light',{persist:false,presentation:true})};

fullscreenToggle.addEventListener('click',async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{}});
document.addEventListener('fullscreenchange',()=>{
  const fullscreenElement=document.fullscreenElement;
  const active=Boolean(fullscreenElement);
  fullscreenToggle.classList.toggle('is-fullscreen-active',active);
  fullscreenToggle.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
  syncTileFullscreenControls();syncPinnedTilesToCamera();
  {
    document.querySelectorAll('.module').forEach(module=>{
      if(module._tileFullscreenGeometry)restoreTileFullscreenGeometry(module);
    });
  }
});
// Viewport resizing does not change coordinates on the fixed-size board. Fullscreen
// layout can briefly report offsetLeft/Top as zero; never persist those offsets.
window.addEventListener('resize',()=>syncPinnedTilesToCamera());


// ClassConnect frames never expose the shop or collection shelves.
if(!window.ClassConnectPolicy){
  populateGeneratedStickerPacks();
  setupCollectionShelf();
  setupCustomizeLauncher();
}


const PERIODIC_ELEMENTS=[{"n":1,"symbol":"H","name":"Hydrogen","mass":"1.008","period":1,"group":1,"row":1,"col":1,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"s"},{"n":2,"symbol":"He","name":"Helium","mass":"4.003","period":1,"group":18,"row":1,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":3,"symbol":"Li","name":"Lithium","mass":"6.941","period":2,"group":1,"row":2,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":4,"symbol":"Be","name":"Beryllium","mass":"9.012","period":2,"group":2,"row":2,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":5,"symbol":"B","name":"Boron","mass":"10.812","period":2,"group":13,"row":2,"col":13,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":6,"symbol":"C","name":"Carbon","mass":"12.011","period":2,"group":14,"row":2,"col":14,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":7,"symbol":"N","name":"Nitrogen","mass":"14.007","period":2,"group":15,"row":2,"col":15,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":8,"symbol":"O","name":"Oxygen","mass":"15.999","period":2,"group":16,"row":2,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":9,"symbol":"F","name":"Fluorine","mass":"18.998","period":2,"group":17,"row":2,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":10,"symbol":"Ne","name":"Neon","mass":"20.18","period":2,"group":18,"row":2,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":11,"symbol":"Na","name":"Sodium","mass":"22.99","period":3,"group":1,"row":3,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":12,"symbol":"Mg","name":"Magnesium","mass":"24.305","period":3,"group":2,"row":3,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":13,"symbol":"Al","name":"Aluminium","mass":"26.982","period":3,"group":13,"row":3,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":14,"symbol":"Si","name":"Silicon","mass":"28.086","period":3,"group":14,"row":3,"col":14,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":15,"symbol":"P","name":"Phosphorus","mass":"30.974","period":3,"group":15,"row":3,"col":15,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":16,"symbol":"S","name":"Sulfur","mass":"32.067","period":3,"group":16,"row":3,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":17,"symbol":"Cl","name":"Chlorine","mass":"35.453","period":3,"group":17,"row":3,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":18,"symbol":"Ar","name":"Argon","mass":"39.948","period":3,"group":18,"row":3,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":19,"symbol":"K","name":"Potassium","mass":"39.098","period":4,"group":1,"row":4,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":20,"symbol":"Ca","name":"Calcium","mass":"40.078","period":4,"group":2,"row":4,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":21,"symbol":"Sc","name":"Scandium","mass":"44.956","period":4,"group":3,"row":4,"col":3,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":22,"symbol":"Ti","name":"Titanium","mass":"47.867","period":4,"group":4,"row":4,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":23,"symbol":"V","name":"Vanadium","mass":"50.944","period":4,"group":5,"row":4,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":24,"symbol":"Cr","name":"Chromium","mass":"51.996","period":4,"group":6,"row":4,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":25,"symbol":"Mn","name":"Manganese","mass":"54.938","period":4,"group":7,"row":4,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":26,"symbol":"Fe","name":"Iron","mass":"55.845","period":4,"group":8,"row":4,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":27,"symbol":"Co","name":"Cobalt","mass":"58.933","period":4,"group":9,"row":4,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":28,"symbol":"Ni","name":"Nickel","mass":"58.693","period":4,"group":10,"row":4,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":29,"symbol":"Cu","name":"Copper","mass":"63.546","period":4,"group":11,"row":4,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":30,"symbol":"Zn","name":"Zinc","mass":"65.39","period":4,"group":12,"row":4,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":31,"symbol":"Ga","name":"Gallium","mass":"69.723","period":4,"group":13,"row":4,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":32,"symbol":"Ge","name":"Germanium","mass":"72.61","period":4,"group":14,"row":4,"col":14,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":33,"symbol":"As","name":"Arsenic","mass":"74.922","period":4,"group":15,"row":4,"col":15,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":34,"symbol":"Se","name":"Selenium","mass":"78.96","period":4,"group":16,"row":4,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":35,"symbol":"Br","name":"Bromine","mass":"79.904","period":4,"group":17,"row":4,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":36,"symbol":"Kr","name":"Krypton","mass":"83.8","period":4,"group":18,"row":4,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":37,"symbol":"Rb","name":"Rubidium","mass":"85.468","period":5,"group":1,"row":5,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":38,"symbol":"Sr","name":"Strontium","mass":"87.62","period":5,"group":2,"row":5,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":39,"symbol":"Y","name":"Yttrium","mass":"88.906","period":5,"group":3,"row":5,"col":3,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":40,"symbol":"Zr","name":"Zirconium","mass":"91.224","period":5,"group":4,"row":5,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":41,"symbol":"Nb","name":"Niobium","mass":"92.906","period":5,"group":5,"row":5,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":42,"symbol":"Mo","name":"Molybdenum","mass":"95.94","period":5,"group":6,"row":5,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":43,"symbol":"Tc","name":"Technetium","mass":"98","period":5,"group":7,"row":5,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":44,"symbol":"Ru","name":"Ruthenium","mass":"101.07","period":5,"group":8,"row":5,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":45,"symbol":"Rh","name":"Rhodium","mass":"102.906","period":5,"group":9,"row":5,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":46,"symbol":"Pd","name":"Palladium","mass":"106.42","period":5,"group":10,"row":5,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":47,"symbol":"Ag","name":"Silver","mass":"107.868","period":5,"group":11,"row":5,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":48,"symbol":"Cd","name":"Cadmium","mass":"112.412","period":5,"group":12,"row":5,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":49,"symbol":"In","name":"Indium","mass":"114.818","period":5,"group":13,"row":5,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":50,"symbol":"Sn","name":"Tin","mass":"118.711","period":5,"group":14,"row":5,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":51,"symbol":"Sb","name":"Antimony","mass":"121.76","period":5,"group":15,"row":5,"col":15,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":52,"symbol":"Te","name":"Tellurium","mass":"127.6","period":5,"group":16,"row":5,"col":16,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":53,"symbol":"I","name":"Iodine","mass":"126.904","period":5,"group":17,"row":5,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":54,"symbol":"Xe","name":"Xenon","mass":"131.29","period":5,"group":18,"row":5,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":55,"symbol":"Cs","name":"Caesium","mass":"132.905","period":6,"group":1,"row":6,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":56,"symbol":"Ba","name":"Barium","mass":"137.328","period":6,"group":2,"row":6,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":57,"symbol":"La","name":"Lanthanum","mass":"138.906","period":6,"group":3,"row":6,"col":3,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":58,"symbol":"Ce","name":"Cerium","mass":"140.116","period":6,"group":null,"row":8,"col":4,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":59,"symbol":"Pr","name":"Praseodymium","mass":"140.908","period":6,"group":null,"row":8,"col":5,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":60,"symbol":"Nd","name":"Neodymium","mass":"144.24","period":6,"group":null,"row":8,"col":6,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":61,"symbol":"Pm","name":"Promethium","mass":"145","period":6,"group":null,"row":8,"col":7,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":62,"symbol":"Sm","name":"Samarium","mass":"150.36","period":6,"group":null,"row":8,"col":8,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":63,"symbol":"Eu","name":"Europium","mass":"151.964","period":6,"group":null,"row":8,"col":9,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":64,"symbol":"Gd","name":"Gadolinium","mass":"157.25","period":6,"group":null,"row":8,"col":10,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":65,"symbol":"Tb","name":"Terbium","mass":"158.925","period":6,"group":null,"row":8,"col":11,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":66,"symbol":"Dy","name":"Dysprosium","mass":"162.5","period":6,"group":null,"row":8,"col":12,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":67,"symbol":"Ho","name":"Holmium","mass":"164.93","period":6,"group":null,"row":8,"col":13,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":68,"symbol":"Er","name":"Erbium","mass":"167.26","period":6,"group":null,"row":8,"col":14,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":69,"symbol":"Tm","name":"Thulium","mass":"168.934","period":6,"group":null,"row":8,"col":15,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":70,"symbol":"Yb","name":"Ytterbium","mass":"173.04","period":6,"group":null,"row":8,"col":16,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":71,"symbol":"Lu","name":"Lutetium","mass":"174.967","period":6,"group":null,"row":8,"col":17,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":72,"symbol":"Hf","name":"Hafnium","mass":"178.49","period":6,"group":4,"row":6,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":73,"symbol":"Ta","name":"Tantalum","mass":"180.948","period":6,"group":5,"row":6,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":74,"symbol":"W","name":"Tungsten","mass":"183.84","period":6,"group":6,"row":6,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":75,"symbol":"Re","name":"Rhenium","mass":"186.207","period":6,"group":7,"row":6,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":76,"symbol":"Os","name":"Osmium","mass":"190.23","period":6,"group":8,"row":6,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":77,"symbol":"Ir","name":"Iridium","mass":"192.217","period":6,"group":9,"row":6,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":78,"symbol":"Pt","name":"Platinum","mass":"195.078","period":6,"group":10,"row":6,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":79,"symbol":"Au","name":"Gold","mass":"196.967","period":6,"group":11,"row":6,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":80,"symbol":"Hg","name":"Mercury","mass":"200.59","period":6,"group":12,"row":6,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":81,"symbol":"Tl","name":"Thallium","mass":"204.383","period":6,"group":13,"row":6,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":82,"symbol":"Pb","name":"Lead","mass":"207.2","period":6,"group":14,"row":6,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":83,"symbol":"Bi","name":"Bismuth","mass":"208.98","period":6,"group":15,"row":6,"col":15,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":84,"symbol":"Po","name":"Polonium","mass":"209","period":6,"group":16,"row":6,"col":16,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":85,"symbol":"At","name":"Astatine","mass":"210","period":6,"group":17,"row":6,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":86,"symbol":"Rn","name":"Radon","mass":"222","period":6,"group":18,"row":6,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":87,"symbol":"Fr","name":"Francium","mass":"223","period":7,"group":1,"row":7,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":88,"symbol":"Ra","name":"Radium","mass":"226","period":7,"group":2,"row":7,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":89,"symbol":"Ac","name":"Actinium","mass":"227","period":7,"group":3,"row":7,"col":3,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":90,"symbol":"Th","name":"Thorium","mass":"232.038","period":7,"group":null,"row":9,"col":4,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":91,"symbol":"Pa","name":"Protactinium","mass":"231.036","period":7,"group":null,"row":9,"col":5,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":92,"symbol":"U","name":"Uranium","mass":"238.029","period":7,"group":null,"row":9,"col":6,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":93,"symbol":"Np","name":"Neptunium","mass":"237","period":7,"group":null,"row":9,"col":7,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":94,"symbol":"Pu","name":"Plutonium","mass":"244","period":7,"group":null,"row":9,"col":8,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":95,"symbol":"Am","name":"Americium","mass":"243","period":7,"group":null,"row":9,"col":9,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":96,"symbol":"Cm","name":"Curium","mass":"247","period":7,"group":null,"row":9,"col":10,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":97,"symbol":"Bk","name":"Berkelium","mass":"247","period":7,"group":null,"row":9,"col":11,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":98,"symbol":"Cf","name":"Californium","mass":"251","period":7,"group":null,"row":9,"col":12,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":99,"symbol":"Es","name":"Einsteinium","mass":"252","period":7,"group":null,"row":9,"col":13,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":100,"symbol":"Fm","name":"Fermium","mass":"257","period":7,"group":null,"row":9,"col":14,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":101,"symbol":"Md","name":"Mendelevium","mass":"258","period":7,"group":null,"row":9,"col":15,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":102,"symbol":"No","name":"Nobelium","mass":"259","period":7,"group":null,"row":9,"col":16,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":103,"symbol":"Lr","name":"Lawrencium","mass":"262","period":7,"group":null,"row":9,"col":17,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":104,"symbol":"Rf","name":"Rutherfordium","mass":"267","period":7,"group":4,"row":7,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":105,"symbol":"Db","name":"Dubnium","mass":"268","period":7,"group":5,"row":7,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":106,"symbol":"Sg","name":"Seaborgium","mass":"269","period":7,"group":6,"row":7,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":107,"symbol":"Bh","name":"Bohrium","mass":"270","period":7,"group":7,"row":7,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":108,"symbol":"Hs","name":"Hassium","mass":"269","period":7,"group":8,"row":7,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":109,"symbol":"Mt","name":"Meitnerium","mass":"278","period":7,"group":9,"row":7,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":110,"symbol":"Ds","name":"Darmstadtium","mass":"281","period":7,"group":10,"row":7,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":111,"symbol":"Rg","name":"Roentgenium","mass":"281","period":7,"group":11,"row":7,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":112,"symbol":"Cn","name":"Copernicium","mass":"285","period":7,"group":12,"row":7,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":113,"symbol":"Nh","name":"Nihonium","mass":"284","period":7,"group":13,"row":7,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":114,"symbol":"Fl","name":"Flerovium","mass":"289","period":7,"group":14,"row":7,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":115,"symbol":"Mc","name":"Moscovium","mass":"288","period":7,"group":15,"row":7,"col":15,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":116,"symbol":"Lv","name":"Livermorium","mass":"293","period":7,"group":16,"row":7,"col":16,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":117,"symbol":"Ts","name":"Tennessine","mass":"292","period":7,"group":17,"row":7,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":118,"symbol":"Og","name":"Oganesson","mass":"294","period":7,"group":18,"row":7,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"}];

const CVC_WORD_SETS={"a":["cab","dab","jab","lab","tab","nab","tad","bad","dad","had","lad","pad","mad","rad","sad","wag","bag","gag","lag","nag","sag","rag","tag","hag","Sam","dam","ham"],"e":["bed","wed","fed","led","red","Ted","zed","Jed","Ned","beg","leg","peg","keg","Meg","neg","Ben","den","men","pen","ten","hen","Zen","Ken","Yen","bet","get","jet"],"i":["bib","fib","rib","jib","sib","bid","did","hid","kid","lid","rid","big","dig","fig","pig","rig","wig","jig","zig","dim","him","Kim","rim","Tim","Jim","Vim","bin"],"o":["cob","gob","job","lob","mob","rob","sob","dog","fog","jog","log","cop","hop","mop","pop","top","cot","dot","hot","not","pot","God","rod","pod","mod","cod","bop"],"u":["cub","hub","rub","pug","sub","tub","nub","rug","pub","dub","bud","tug","dud","mud","cud","gum","bug","dug","hug","hum","jug","lug","mug","mum"]};


const HIGH_FREQUENCY_WORD_SETS={"k":["can","I","the","we","see","a","like","to","and","go","you","do","my","are","with","he","is","little","she","was","for","have","of","they","said","want","here","me","this","what","help","too","has","play","where","look","good","who","come","does"],"1":["a","can","do","go","has","the","I","like","to","you","this","is","my","look","little","where","here","play","we","one","me","she","with","for","and","have","said","see","was","does","not","school","what","down","out","up","very","be","come","good","pull","fun","make","they","too","jump","move","run","two","again","help","new","there","use","could","live","then","three","eat","no","of","under","who","all","call","day","her","want","around","by","many","place","walk","away","now","some","today","way","why","green","grow","pretty","should","together","water","any","from","happy","once","so","upon","ago","boy","girl","how","old","people","after","buy","done","every","soon","work","about","animal","carry","eight","give","our","because","blue","into","or","other","small","find","food","more","over","start","warm","caught","flew","know","laugh","listen","were","found","hard","near","woman","would","write","four","large","none","only","put","round","another","climb","full","great","poor","through","began","better","guess","learn","right","sure","color","early","instead","nothing","oh","thought","above","build","fall","knew","money","toward","answer","brought","busy","door","enough","eyes","brother","father","friend","love","mother","picture","been","children","month","question","their","year","before","front","heard","push","tomorrow","your","favorite","few","gone","surprise","wonder","young"],"2":["ball","blue","both","even","for","help","put","there","why","yellow","could","find","funny","green","how","little","one","or","see","sounds","boy","by","girl","he","here","she","small","want","were","what","another","done","into","move","now","show","too","water","year","your","all","any","goes","new","number","other","right","says","understands","work"],"3plus":["a","about","after","again","all","also","always","am","an","and","another","any","are","around","as","ask","at","ate","away","back","be","because","been","before","best","better","big","black","blue","both","think","this","those","three","through","time","today","together","under","upon","very","want","water","went","where","which","would","write","years","yellow","yes","you","your"]};


const BOARD_SAVE_SCHEMA_VERSION=2;
const BOARD_TRANSIENT_CLASSES=new Set([
  'is-resize-threshold',
  'is-selected','is-over-trash','is-dragging','trash-delete','sticker-placed',
  'is-sticker-resizing','is-sticker-rotating','is-snap-grouped','is-tug-armed','stoplight-pop','is-flipping',
  'is-appearance-open','is-fitting','is-shuffling','is-dragover','is-drop-target','is-meter-filling','is-meter-filled','is-collection-filled','has-tile-settings-open','is-pointer-over','has-keyboard-focus',
  'is-delete-hotzone','is-tile-options-hotzone','is-tab-options-hotzone','is-tile-fullscreen','is-tile-pinned','is-composing-reminder'
]);
let activeTeacherTilesBoardId='';


let unrestoredBoardObjects=[];


workspace.addEventListener('input',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))notifyBoardChanged('input');
},true);
workspace.addEventListener('change',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))notifyBoardChanged('change');
},true);
workspace.addEventListener('click',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))setTimeout(()=>notifyBoardChanged('module-action'),0);
},true);
document.addEventListener('pointerup',event=>{
  const target=event.target;
  if(target instanceof Element&&!target.closest('[data-skip-board-save]')&&(target.closest('.module')||target.classList.contains('board-drawing-canvas')))notifyBoardChanged('pointer-action');
},true);

window.TeacherTilesBoard={
  schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
  capture:captureTeacherTilesBoard,
  load:loadTeacherTilesBoard,
  blank:blankTeacherTilesBoard,
  clear:()=>withBoardChangesSuspended(clearTeacherTilesBoard),
  isTypeAvailable:boardTypeAvailable,
  isStickerAvailable:boardStickerAvailable,
  setActiveBoardId(id){activeTeacherTilesBoardId=String(id||'')},
  get activeBoardId(){return activeTeacherTilesBoardId},
  markChanged:notifyBoardChanged
};


if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',setupChangelog,{once:true});
}else{
  setupChangelog();
}

(async function setupTeacherTilesIntro() {
  const intro = document.getElementById('teachertiles-intro');
  if (!intro) return;
  // The homepage mounts several hidden boards. None should play the startup pop.
  if (window.TeacherTilesDemo) { intro.remove(); return; }

  try {
    await window.TeacherTilesSplashReady;
  } catch {
    intro.remove();
    return;
  }
  if (!intro.isConnected) return;
  intro.classList.remove('is-pending');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const holdTime = reduced ? 220 : 1260;

  if (!reduced) window.setTimeout(() => {
    if (intro.isConnected) playUiSfx('intro');
  }, 420);

  window.setTimeout(() => {
    intro.classList.add('is-leaving');
    window.setTimeout(() => intro.remove(), reduced ? 150 : 430);
  }, holdTime);
})();


// A captured pointer can keep sending events after leaving the browser.
function isBoardPointerInViewport(event) {
  return event.clientX >= 0 && event.clientX < window.innerWidth &&
    event.clientY >= 0 && event.clientY < window.innerHeight;
}

(() => {
  const topRightTray = document.querySelector('.workspace-controls');
  const bottomLeftTray = document.querySelector('.workspace-upcoming-controls');
  const topLeftButtons = [...document.querySelectorAll('#profile-toggle, #boards-toggle')];
  if (!topRightTray || !bottomLeftTray || !topLeftButtons.length) return;

  const FULL_X = 250;
  const FULL_Y = 175;
  const NEAR_X = 330;
  const NEAR_Y = 235;
  let pointerX = -1;
  let pointerY = -1;

  const setState = (target, full, near) => {
    target.classList.toggle('is-revealed', full);
    target.classList.toggle('is-near', !full && near);
  };

  const hasKeyboardFocus = target => lastUiInteractionWasKeyboard && target.matches(':focus-within');
  const update = () => {
    const pointerKnown = pointerX >= 0 && pointerY >= 0;
    const topRightFull = pointerKnown && pointerX >= window.innerWidth - FULL_X && pointerY <= FULL_Y;
    const topRightNear = pointerKnown && pointerX >= window.innerWidth - NEAR_X && pointerY <= NEAR_Y;
    const bottomLeftFull = pointerKnown && pointerX <= FULL_X && pointerY >= window.innerHeight - FULL_Y;
    const bottomLeftNear = pointerKnown && pointerX <= NEAR_X && pointerY >= window.innerHeight - NEAR_Y;
    const topLeftFull = pointerKnown && pointerX <= FULL_X && pointerY <= FULL_Y;
    const topLeftNear = pointerKnown && pointerX <= NEAR_X && pointerY <= NEAR_Y;

    setState(topRightTray, topRightFull || topRightTray.matches(':hover') || hasKeyboardFocus(topRightTray), topRightNear);
    setState(bottomLeftTray, bottomLeftFull || bottomLeftTray.matches(':hover') || hasKeyboardFocus(bottomLeftTray), bottomLeftNear);
    const revealLeft = topLeftFull || topLeftButtons.some(button => button.matches(':hover') || hasKeyboardFocus(button));
    topLeftButtons.forEach(button => setState(button, revealLeft, topLeftNear));
  };

  document.addEventListener('pointermove', event => {
    if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (!isBoardPointerInViewport(event)) return clearCornerProximity();
    pointerX = event.clientX;
    pointerY = event.clientY;
    update();
  }, { passive:true });

  document.addEventListener('pointerdown', event => {
    if (!event.pointerType || event.pointerType === 'mouse' || event.pointerType === 'pen') {
      pointerX = event.clientX;
      pointerY = event.clientY;
    }
    requestAnimationFrame(update);
  }, { passive:true });

  document.addEventListener('focusin', () => requestAnimationFrame(update));
  document.addEventListener('focusout', () => requestAnimationFrame(update));
  window.addEventListener('resize', update);
  function clearCornerProximity() {
    pointerX = -1;
    pointerY = -1;
    setState(topRightTray, false, false);
    setState(bottomLeftTray, false, false);
    topLeftButtons.forEach(button => setState(button, false, false));
  }
  window.addEventListener('blur', clearCornerProximity);
  document.addEventListener('pointerleave', clearCornerProximity);

  topRightTray.addEventListener('pointerenter', () => setState(topRightTray, true, true));
  bottomLeftTray.addEventListener('pointerenter', () => setState(bottomLeftTray, true, true));
  topLeftButtons.forEach(button => button.addEventListener('pointerenter', update));
  topRightTray.addEventListener('pointerleave', () => requestAnimationFrame(update));
  bottomLeftTray.addEventListener('pointerleave', () => requestAnimationFrame(update));
  topLeftButtons.forEach(button => button.addEventListener('pointerleave', () => requestAnimationFrame(update)));
})();

(() => {
  const IDLE_DELAY=10000;
  let idleTimer=0,lastInputAt=performance.now(),lastPointer=null;
  // Native fullscreen sits above the body's idle shield. Keep a shield inside
  // that top-layer element too, including over embedded content and controls.
  const fullscreenIdleShield=document.createElement('div');
  fullscreenIdleShield.id='fullscreen-idle-cursor-shield';
  fullscreenIdleShield.setAttribute('aria-hidden','true');
  const syncFullscreenIdleShield=()=>{
    const target=document.fullscreenElement;
    if(document.body.classList.contains('is-board-idle')&&target&&target!==document.documentElement&&target!==document.body){
      if(fullscreenIdleShield.parentElement!==target)target.append(fullscreenIdleShield);
    }else fullscreenIdleShield.remove();
  };
  document.addEventListener('fullscreenchange',syncFullscreenIdleShield);

  const clearIdleTimer=()=>{
    if(idleTimer)clearTimeout(idleTimer);
    idleTimer=0;
  };
  const boardHasTiles=()=>Boolean(workspace.querySelector('.module'));
  const clearIdleModuleState=()=>{
    workspace.querySelectorAll('.module.is-idle-unhovered').forEach(module=>module.classList.remove('is-idle-unhovered'));
  };
  const wake=()=>{
    clearIdleTimer();
    document.body.classList.remove('is-board-idle');
    fullscreenIdleShield.remove();
    clearIdleModuleState();
  };
  const enterIdle=()=>{
    idleTimer=0;
    if(!boardHasTiles()){
      wake();
      return;
    }
    if(activeModuleTextEditor)exitModuleTextEdit(activeModuleTextEditor);
    const active=document.activeElement;
    if(active instanceof HTMLElement&&workspace.contains(active))active.blur();
    clearSelection();
    for(const module of workspace.querySelectorAll('.module')){
      module.classList.remove('is-pointer-over','has-keyboard-focus','is-settings-open');
      module.dispatchEvent(new Event('teachertiles:idle'));
      module.classList.add('is-idle-unhovered');
    }
    document.body.classList.add('is-board-idle');
    syncFullscreenIdleShield();
  };
  const arm=()=>{
    clearIdleTimer();
    if(!boardHasTiles()){
      wake();
      return;
    }
    idleTimer=setTimeout(enterIdle,Math.max(0,IDLE_DELAY-(performance.now()-lastInputAt)));
  };
  const activity=event=>{
    if(event instanceof MouseEvent && !isBoardPointerInViewport(event)){
      lastPointer=null;
      return;
    }
    if(event?.type==='pointermove'){
      const point=event.clientX+','+event.clientY;
      if(point===lastPointer&&!event.movementX&&!event.movementY)return;
      lastPointer=point;
    }
    lastInputAt=performance.now();
    if(document.body.classList.contains('is-board-idle'))wake();
    // An armed timer already has a nonempty board. Avoid scanning the DOM
    // on every move. The workspace observer cancels it on last-tile removal.
    if(idleTimer){
      clearIdleTimer();
      idleTimer=setTimeout(enterIdle,IDLE_DELAY);
    }else arm();
  };

  document.addEventListener('pointerleave',()=>{lastPointer=null;});
  document.addEventListener('pointermove',activity,{capture:true,passive:true});
  document.addEventListener('pointerdown',activity,{capture:true,passive:true});
  document.addEventListener('wheel',activity,{capture:true,passive:true});
  document.addEventListener('keydown',activity,true);
  document.addEventListener('touchstart',activity,{capture:true,passive:true});
  document.addEventListener('focusin',activity,true);
  document.addEventListener('input',activity,true);
  window.addEventListener('focus',activity);
  window.addEventListener('blur',()=>{clearIdleTimer();enterIdle()});
  document.addEventListener('fullscreenchange',()=>{syncFullscreenIdleShield();arm();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)arm();});

  new MutationObserver(()=>{
    if(!boardHasTiles())wake();
    else if(!document.body.classList.contains('is-board-idle')&&!idleTimer)arm();
  }).observe(workspace,{childList:true});
  arm();
})();


if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupTeacherTilesShop,{once:true});else setupTeacherTilesShop();

window.addEventListener('teachertiles:collectionpreferences',()=>{
  for(const [set,key] of [[menuFavorites,menuFavoritesStorageKey],[menuFavoriteCategories,'teacherTiles.categoryPins.v1']]){
    set.clear();try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))set.add(id)}catch{}
  }
  applyMenuView();
});

// Keep the original catalog elements, including those currently hidden or cloned.
window.TeacherTilesTileMenu = {element:menu, items:menuItems, applyAccess:applyMenuTileAccess, hasSubscription:menuHasSubscription, available:menuItemAvailable, refresh(){applyMenuView();}};
