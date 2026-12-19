// Only included in tile-demo.html. memory.js runs before the board initializes.
(()=>{
  const mode=new URLSearchParams(location.search).get('mode');
  if(mode==='tour'){
    import('./tour.js?v=4').catch(error=>{console.error(error);parent.postMessage({type:'tour-error'},location.origin)});
    return;
  }
  if(['stars','meter','planning'].includes(mode)){
    // Only the staged examples get these fixed tiles. The free-play
    // menu below continues to use the public catalog.
    const menu=window.TeacherTilesTileMenu;
    const examples=mode==='planning'?['lessonplannertile','calendar','sticky','todo','reminders','abc','writinglines','progressbar','visualdirections']:['starchart','classmeter'];
    for(const item of menu.items){
      if(examples.includes(item.dataset.module))menu.applyAccess(item,{featured:true});
    }
    TeacherTilesBoard.load(TeacherTilesBoard.blank());
    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='home-site/demo/demo.css?v=5';
    css.onload=css.onerror=()=>import('./demo.js?v=5');
    document.head.append(css);
    return;
  }
  const api=window.TeacherTilesTileMenu;
  const board=document.getElementById('workspace');
  const picker=api.element;
  const freeCategory='free';
  const categories=new Map(Array.from(api.items,item=>[item,item.dataset.category]));
  function filter(tiles){
    for(const item of api.items){
      item.dataset.category=categories.get(item);
      const metadata=tiles[item.dataset.module];
      api.applyAccess(item,metadata);
      item.dataset.tileDisabled=String(metadata?.disabled===true);
      if(!api.available(item))item.dataset.tileDisabled='true';
      else item.dataset.category+=' '+freeCategory;
    }
  }

  function showFreeTiles(){
    setMenuCategory(freeCategory);
  }
  function openMenu(){
    if(!picker.classList.contains('is-open')){
      board.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,
        clientX:innerWidth/2,clientY:innerHeight/2}));
    }
    picker.style.left=(innerWidth-picker.offsetWidth)/2+'px';
    picker.style.top=(innerHeight-picker.offsetHeight)/2+'px';
    keepTileMenuOnScreen();
    const count=board.querySelectorAll('.module').length%5;
    const offsetX=count*Math.min(28,Math.max(0,innerWidth-760*boardCamera.scale)/10);
    const offsetY=count*Math.min(28,Math.max(0,innerHeight*.86-588*boardCamera.scale)/4);
    spawn=screenToBoard(innerWidth/2+offsetX,Math.max(22,innerHeight*.1)+offsetY);
  }

  // A sample deck lets visitors try the presentation controls without a library.
  function sampleSlides(){
    const slides=[
      ['🌲','Forest Habitats','What lives in a forest?','#e0f3e6'],
      ['🐿️','Find the Food','What might a squirrel eat?','#fff2d3'],
      ['🦉','Find the Shelter','Where could an owl build a nest?','#e2eaff']
    ].map(([emoji,title,question,background],i)=>({
      id:'forest'+i,background,elements:[
        {type:'sticker',id:'animal',emoji,x:350,y:8,w:260,h:260},
        {type:'text',id:'title',text:title,x:10,y:272,w:940,h:100,fontSize:72,align:'center',bold:true},
        {type:'text',id:'prompt',text:question,x:10,y:385,w:940,h:115,fontSize:40,align:'center'}
      ]
    }));
    const player=window.TeacherTilesPresentations;
    window.TeacherTilesPresentations={...player,async viewerLoad(){
      return {title:'Forest Habitats',document:{slides},render(host,i){
        TeacherTilesPresentationRenderer.paint(host,slides[i],'none');
      }};
    }};
    new MutationObserver(records=>{
      for(const record of records)for(const tile of record.addedNodes){
        if(tile.matches?.('.module[data-type="presentation"]')&&!tile._boardGetState?.().presentationId){
          tile._boardSetState({presentationId:'forest'});
        }
      }
    }).observe(board,{childList:true});
  }

  function start(tiles){
    document.getElementById('profile-modal').hidden=true;
    TeacherTilesBoard.load(TeacherTilesBoard.blank());
    filter(tiles);
    sampleSlides();
    board.addEventListener('contextmenu',showFreeTiles);
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&!picker.classList.contains('is-open')&&
         !document.querySelector('dialog[open],:popover-open,.is-tile-fullscreen')){
        parent.postMessage({type:'close-tile-demo'},location.origin);
      }
    });
    const scale=Math.min(1,innerWidth/840,innerHeight/680);
    // Keep the center of the blank board in view as we zoom out on phones.
    boardCamera.scale=scale;
    boardCamera.x=(innerWidth-BOARD_WIDTH*scale)/2;
    boardCamera.y=(innerHeight-BOARD_HEIGHT*scale)/2;
    boardZoomIntentPercent=Math.round(scale*100);
    applyBoardCamera();
    openMenu();
  }
  function update(tiles){
    filter(tiles);
    if(picker.classList.contains('is-open'))api.refresh();
  }
  window.TeacherTilesPlayground={start,openMenu,update};
  parent.postMessage({type:'tile-demo-ready'},location.origin);
})();
