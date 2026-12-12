const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];
    page.setDefaultTimeout(4500);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=path.join(process.cwd(),url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
      if(url.hostname!=='tiles.test'||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
      if(url.pathname!=='/')return route.fulfill({path:file});
      const body=fs.readFileSync(file,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'');
      return route.fulfill({body,contentType:'text/html'});
    });
    await page.goto('http://tiles.test/');
    await page.evaluate(()=>{
      document.getElementById('teachertiles-intro')?.remove();
      document.getElementById('profile-modal').hidden=true;
      window.TeacherTilesAccount={state:{subscriptionActive:true}};
      TeacherTilesTileEffects.setRandom(false);
      window.played=[];
      // Observe the browser's actual playback events, including detached Audio elements.
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        const file=this.src.split('/').pop();
        this.addEventListener('playing',()=>played.push(file),{once:true});
        return play.call(this);
      };
    });
    async function game(type){
      await page.evaluate(type=>{
        for(const old of workspace.querySelectorAll('.module')){old._cleanup?.();old.remove();}
        const pt=screenToBoard(700,130);
        createModule(type,pt.x,pt.y,{record:false});
        played.length=0;
      },type);
      return page.locator('#workspace .module[data-type="'+type+'"]');
    }
    const effects=()=>page.evaluate(()=>played.filter(name=>name==='confetti-pop.mp3'||name.startsWith('tile-effect-')));
    async function win(tile,sound='confetti-pop.mp3'){
      await tile.locator('.confetti-layer canvas').waitFor({state:'attached'});
      await page.waitForFunction(sound=>played.includes(sound),sound);
      assert.deepEqual(await effects(),[sound]);
    }

    const hangman=await game('hangman');
    async function guess(word,letters){
      await hangman.locator('.hangman-word-input').fill(word);
      await hangman.locator('.hangman-save-word').click();
      for(const letter of letters)await hangman.locator('[data-letter="'+letter+'"]').click();
    }
    await guess('A','A');
    await win(hangman);
    await hangman.locator('.hangman-result-hint').click();
    await hangman.locator('.hangman-word-input').waitFor();
    await guess('A','BCDEFG');
    await hangman.locator('.hangman-result').click({position:{x:50,y:65}});
    await hangman.locator('.hangman-word-input').waitFor();
    assert.deepEqual(await effects(),['confetti-pop.mp3']);
    await hangman.evaluate(m=>setTileAudioState(m,{enabled:false}));
    await guess('A','A');
    await hangman.locator('.hangman-result').press('Enter');
    await hangman.locator('.hangman-word-input').waitFor();
    assert.deepEqual(await effects(),['confetti-pop.mp3']);

    const wordy=await game('wordypuzzle');
    assert(await page.evaluate(()=>TeacherTilesTileEffects.equip('rainbow-fireworks')));
    await wordy.locator('.wordy-secret-input').fill('CAT');
    await wordy.locator('.wordy-start').click();
    for(const letter of 'CAT')await wordy.locator('[data-letter="'+letter+'"]').click();
    await wordy.locator('[data-action=enter]').click();
    await wordy.locator('.is-bouncing').waitFor({state:'attached'});
    await wordy.press('Enter');
    await win(wordy,'tile-effect-fireworks.mp3');
    assert.equal(await wordy.evaluate(m=>m._boardGetState().guesses.length),1);
    await wordy.locator('.wordy-play-again').click();
    await wordy.locator('.wordy-secret-input').waitFor();
    await page.evaluate(()=>TeacherTilesTileEffects.equip(TeacherTilesTileEffects.all[0].id));

    const mines=await game('minesweeper');
    await mines.evaluate(m=>m._boardSetState({level:'easy',generated:true,mines:Array.from({length:10},(_,i)=>i),
      revealed:Array.from({length:70},(_,i)=>i+10)}));
    await mines.locator('.minesweeper-cell').last().click();
    await win(mines);
    await mines.locator('.minesweeper-reset').click();
    assert.equal(await mines.evaluate(m=>m._boardGetState().finished),false);

    const flies=await game('flyswat');
    await flies.evaluate(m=>m.querySelectorAll('.flyswat-fly').forEach(fly=>fly.click()));
    await win(flies);
    await flies.locator('.flyswat-gameover .flyswat-reset').click();
    assert.equal(await flies.evaluate(m=>m._boardGetState().ended),false);

    const robot=await game('robothfw');
    await robot.evaluate(m=>m._boardSetState({phase:'active',queue:[],currentWord:'the',started:true,health:3}));
    await robot.locator('.robothfw-robot').click();
    await win(robot);
    await robot.locator('.robothfw-endcard .robothfw-start').click();
    assert.equal(await robot.evaluate(m=>m._boardGetState().started),true);
    assert.deepEqual(errors,[]);
    console.log('PASS: game replay, losses, mute, rapid guesses, and actual confetti/fireworks playback across five games');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
