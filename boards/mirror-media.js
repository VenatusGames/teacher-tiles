// A live frame cannot be copied into another document without navigation.
// Keep media in its original browsing context. Only the board's own, validated
// media tiles may use the live layer underneath the inert projection.
(() => {
  'use strict';
  const web=new Set(['youtube','ambiencevideo','embed']);
  const supported=new Set([...web,'boombox','christmascarols','windowshare','photobooth','mirror','documentcamera']);
  const frameTile=tile=>web.has(tile.dataset.type)&&tile.parentElement?.id==='workspace';
  const mediaTiles=board=>[...board.children].filter(el=>el.classList.contains('module')&&supported.has(el.dataset.type));
  const streamOf=m=>m.querySelector('video')?.srcObject;
  const playing=stream=>stream?.getVideoTracks().some(track=>track.readyState==='live');

  // Use the IFrame Player API on the existing player. The muted teacher
  // preview follows the display initially and supplies play/pause/seek input
  // after that. No re-navigation or second audible soundtrack.
  function youtubePlayer(frame){
    const host=frame.ownerDocument.defaultView;
    if(frame._ttPlayer)return frame._ttPlayer;
    if(!host.YT?.Player&&!host.__ttYoutubeReady){
      host.__ttYoutubeReady=new Promise((resolve,reject)=>{
        const previous=host.onYouTubeIframeAPIReady;
        host.onYouTubeIframeAPIReady=()=>{resolve();previous?.()};
        const script=host.document.createElement('script');
        script.src='https://www.youtube.com/iframe_api';
        script.onerror=()=>{delete host.__ttYoutubeReady;reject(Error('YouTube API unavailable'))};
        host.document.head.append(script);
      });
    }
    frame._ttPlayer=Promise.resolve(host.YT?.Player||host.__ttYoutubeReady).then(()=>new Promise((resolve,reject)=>{
      if(!frame.isConnected){reject(Error('Disconnected player'));return}
      new host.YT.Player(frame,{events:{onReady:e=>resolve(e.target),onError:()=>reject(Error('Player unavailable'))}});
    })).catch(error=>{delete frame._ttPlayer;throw error});
    return frame._ttPlayer;
  }
  function syncYoutube(screen,preview,held){
    let stopped=false,timer,teacher,player;
    Promise.all([youtubePlayer(screen),youtubePlayer(preview)]).then(([live,control])=>{
      if(stopped)return;
      teacher=control;player=live;
      control.mute();
      const time=live.getCurrentTime()||0,state=live.getPlayerState();
      if(time>0)control.seekTo(time,true);
      if(state===1||state===3)control.playVideo();
      else if(state===2)control.pauseVideo();
      let last=state,previous=time,rate=live.getPlaybackRate(),volume=control.getVolume(),changed=false;
      let aligning=time>0;
      if(rate!==1)control.setPlaybackRate(rate);
      timer=setInterval(()=>{
        if(stopped||!preview.isConnected||!screen.isConnected)return;
        const requested=control.getPlayerState();
        if(held()){changed=true;return}
        if(requested!==1&&requested!==2)return;
        const position=control.getCurrentTime();
        // seekTo is asynchronous. A buffering preview can still report zero
        // for several polls. Never use that as an instruction to rewind.
        if(aligning){
          if(Math.abs(position-time)>1.5&&Math.abs(position-live.getCurrentTime())>1.5)return;
          aligning=false;previous=position;
        }
        const jump=Math.abs(position-previous)>1.5||requested===2&&Math.abs(position-previous)>.3;
        if((jump||changed)&&Math.abs(position-live.getCurrentTime())>.35)live.seekTo(position,true);
        if(requested!==last||changed){
          if(requested===1&&live.getPlayerState()!==1)live.playVideo();
          if(requested===2&&live.getPlayerState()!==2)live.pauseVideo();
        }
        if(control.getPlaybackRate()!==rate){rate=control.getPlaybackRate();live.setPlaybackRate(rate)}
        if(!control.isMuted()){control.mute();live.unMute()}
        if(control.getVolume()!==volume){volume=control.getVolume();live.setVolume(volume)}
        previous=position;last=requested;changed=false;
      },250);
    }).catch(()=>{}); // The original frame still renders when the API is blocked.
    return leaving=>{
      stopped=true;clearInterval(timer);
      if(leaving&&teacher&&player){
        teacher.setVolume(player.getVolume());
        if(!player.isMuted())teacher.unMute();
      }
    };
  }

  // Voice memo rows are editable and rebuilt with their list. Pass only
  // playback information between the two copies, never save it to the board.
  function takeMemos(board){
    const positions=new Map();
    for(const tile of board.querySelectorAll(':scope > .voicememo-module')){
      const tracks=[];
      tile.querySelectorAll('audio').forEach((audio,index)=>{
        if(audio.ended||(!audio.currentTime&&audio.paused))return;
        tracks.push({index,time:audio.currentTime,playing:!audio.paused,
          muted:audio.muted,volume:audio.volume,rate:audio.playbackRate});
        audio.pause();
      });
      if(tracks.length)positions.set(tile.dataset.boardObjectId,tracks);
    }
    return target=>{
      if(!positions.size)return;
      for(const tile of target.querySelectorAll(':scope > .voicememo-module')){
        const tracks=positions.get(tile.dataset.boardObjectId);
        if(!tracks)continue;
        const players=tile.querySelectorAll('audio');
        for(const state of tracks){
          const audio=players[state.index];
          if(!audio)continue;
          audio.muted=state.muted;audio.volume=state.volume;audio.playbackRate=state.rate;
          audio.currentTime=state.time;
          if(state.playing)audio.play().catch(()=>{});
        }
      }
    };
  }

  function connect(editor){
    const remote=editor.document.getElementById('workspace');
    const retained=new Map(),pairs=new Map();
    let paused=false,closed=false,scale=1,offsetX=0,offsetY=0;
    for(const m of mediaTiles(workspace))retained.set(ensureBoardObjectId(m),m);

    function pairTile(tile){
      const id=editor.ensureBoardObjectId(tile);
      let live=retained.get(id);
      if(live&&live.dataset.type!==tile.dataset.type){
        release(id);
        live=null;
      }
      if(!live){
        const object=structuredClone(editor.serializeBoardModule(tile));
        live=withBoardChangesSuspended(()=>restoreTeacherTilesBoardObject(object));
        if(!live)return;
        retained.set(id,live);
      }
      const pair={id,tile,live};
      pairs.set(id,pair);
      if(tile._bindMirrorAudio)tile._bindMirrorAudio(live.querySelector('.boombox-audio'));
      const original=streamOf(live);
      if(tile._mirrorStream&&playing(original)){
        pair.preview=original.clone();
        tile._mirrorStream(pair.preview);
      }
      if(frameTile(tile)){
        live.classList.add('tt-live-frame');
        refreshFrame(pair);
      }
    }

    function release(id,leaving=false){
      const p=pairs.get(id);
      if(p){
        p.stopPlayer?.(leaving);
        p.tile._unbindMirrorAudio?.(leaving);
        if(leaving&&p.tile.dataset.type==='windowshare')p.tile.querySelector('video').muted=false;
        pairs.delete(id);
      }
      if(!closed){
        const m=retained.get(id);
        m?._cleanup?.();m?.remove();
        retained.delete(id);
      }
    }

    function refreshFrame(p){
      const {tile,live}=p;
      // Only replay a committed URL change through the real tile's parser.
      // Never copy srcdoc, sandbox permissions, or arbitrary frame attributes.
      if(tile.dataset.type==='ambiencevideo')live._setAmbienceChannel(tile.dataset.ambienceChannel);
      else{
        const state=tile._boardGetState();
        const current=live._boardGetState();
        if(tile.dataset.type==='embed'?state.url!==current.url:state.videoId!==current.videoId){
          live._boardSetState(state);
        }
      }
      const player=tile.querySelector('.youtube-frame,.ambience-video-frame');
      if(player?.getAttribute('src')&&player.src!==p.src){
        p.stopPlayer?.();p.src=player.src;
        p.stopPlayer=syncYoutube(live.querySelector('iframe'),player,()=>paused);
      }
      live.style.cssText=tile.style.cssText;
      for(const attr of ['data-bg','data-font','data-text','data-tile-skin']){
        if(tile.hasAttribute(attr))live.setAttribute(attr,tile.getAttribute(attr));
        else live.removeAttribute(attr);
      }
    }

    function syncStreams({tile,live,preview}){
      const stream=streamOf(tile);
      if(playing(preview)&&preview===stream){
        // Muting shared audio from the controller acts on the one audible tab.
        const tracks=streamOf(live)?.getAudioTracks();
        stream.getAudioTracks().forEach((t,i)=>{if(tracks?.[i])tracks[i].enabled=t.enabled});
      }else if(stream!==preview&&playing(streamOf(live)))live._mirrorStream(null);
    }
    function reconcile(){
      if(closed)return;
      const current=new Map(mediaTiles(remote).map(m=>[editor.ensureBoardObjectId(m),m]));
      for(const [id,p] of pairs){
        if(p.tile!==current.get(id)&&!(paused&&web.has(p.live.dataset.type)))release(id);
      }
      for(const [id,tile] of current){
        if(paused&&frameTile(tile))continue;
        if(!pairs.has(id))pairTile(tile);
      }
      if(!paused)layout();
    }
    function layout(){
      if(paused||closed)return;
      const hasFrames=[...pairs.values()].some(p=>frameTile(p.tile));
      document.body.classList.toggle('tt-mirror-media',hasFrames);
      const theme=editor.document.body.dataset.theme||'light';
      if(document.body.dataset.theme!==theme)applyTeacherTheme(theme,{persist:false,restoring:true});
      workspace.style.cssText=remote.style.cssText;
      workspace.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+scale+') '+remote.style.transform;
      for(const p of pairs.values())if(frameTile(p.tile))refreshFrame(p);
    }
    const changes=new MutationObserver(records=>{
      if(closed)return;
      let rows=false,position=false;
      for(const r of records){
        if(r.target===remote){
          if(r.type==='childList')rows=true;else position=true;
        }else if(!paused){
          const tile=r.target.closest?.('.module');
          const p=pairs.get(tile?.dataset.boardObjectId);
          if(p&&frameTile(tile))refreshFrame(p);
        }
      }
      if(rows)reconcile();
      else if(position)layout();
    });
    changes.observe(remote,{childList:true,subtree:true,attributes:true,
      attributeFilter:['src','style','data-tile-skin','data-font','data-bg','data-text','data-ambience-channel']});
    reconcile();
    const startMemos=takeMemos(workspace);
    startMemos(remote);
    return {
      retained,
      size(w,h){
        scale=Math.min(innerWidth/w,innerHeight/h);
        offsetX=(innerWidth-scale*w)/2;offsetY=(innerHeight-scale*h)/2;
        if(!paused)layout();
      },
      theme(){layout()},
      pause(hold){paused=hold;if(!hold)reconcile()},
      check(){for(const p of pairs.values())if(p.preview)syncStreams(p)},
      close(leaving){
        changes.disconnect();
        let returnMemos;
        if(!leaving&&!editor.closed){
          paused=false;
          reconcile();
          returnMemos=takeMemos(remote);
        }
        closed=true;
        for(const [id,p] of pairs){
          const {tile,live}=p;
          live.classList.remove('tt-live-frame');
          try{
            if(!leaving&&tile._mirrorStream){
              syncStreams(p);
              const stream=streamOf(tile);
              if(playing(stream)&&p.preview!==stream)live._mirrorStream(stream.clone());
            }
            release(id,leaving);
          }catch(error){console.warn('Could not hand off live media',error)}
        }
        document.body.classList.remove('tt-mirror-media');
        return returnMemos;
      }
    };
  }
  window.TeacherTilesMirrorMedia={connect,frameTile};
})();
