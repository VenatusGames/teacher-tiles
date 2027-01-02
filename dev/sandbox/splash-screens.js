import {splashScreens,normalizeSplash} from '../app/splash/catalog.js?v=20261020-season-motion';
import {splashScene} from '../app/splash/scene.js?v=tile-snap-1';
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
export function createSplashScreensPanel(call){
 const element=make('section','splash-management');element.hidden=true;element.innerHTML='<header class="tm-heading"><div><p class="eyebrow">LIVE APP</p><h1>Splash Screens</h1></div><button type="button" class="quiet" data-refresh>Refresh</button></header><p class="splash-status" role="status"></p><div class="splash-grid"></div><dialog class="pm-editor splash-dialog"><header><h2>Preview</h2><button class="quiet" type="button" aria-label="Close Preview">×</button></header><iframe title="Splash Screen Preview"></iframe></dialog>';
 const grid=element.querySelector('.splash-grid'),status=element.querySelector('.splash-status'),dialog=element.querySelector('dialog');let config,busy=false,epoch=0;
 const request=async data=>{const r=await call('developerProductManagement',data);return r?.data??r};
 function preview(id) {
  dialog.showModal();
  const base=new URL('../',import.meta.url).href;
  dialog.querySelector('iframe').srcdoc=`<!doctype html><html><head><base href="${base}">
   <link rel="stylesheet" href="styles.css?v=tile-snap-1">
   <link rel="stylesheet" href="app/splash/styles.css?v=tile-snap-1">
   </head><body><div class="teachertiles-intro" data-splash="${id}" aria-hidden="true">${splashScene()}</div></body></html>`;
 }
 function render(){grid.replaceChildren();for(const {id,name} of splashScreens){const card=make('article','splash-card'),art=make('div',`splash-card-art splash-card-art--${id}`);art.dataset.splash=id;art.innerHTML='<strong><span>Teacher</span>Tiles</strong><div class="splash-mini-tiles"><img src="assets/title-tile-light.png" alt=""><img src="assets/title-tile-dark.png" alt=""></div>';card.append(art,make('h2','',name));const controls=make('div','splash-actions'),watch=make('button','quiet','Preview'),apply=make('button','primary',normalizeSplash(config.splash)===id?'Active':'Set Active');watch.type=apply.type='button';watch.onclick=()=>preview(id);apply.disabled=apply.textContent==='Active';apply.onclick=()=>activate(id);controls.append(watch,apply);card.append(controls);grid.append(card)}}
 async function load(){if(busy)return;const token=++epoch;busy=true;status.textContent='Loading Splash Screens…';try{const r=await request({action:'list'});if(token!==epoch)return;config=r.config;render();status.textContent='The active splash appears for everyone when they next open the app.'}catch(e){if(token===epoch)status.textContent=e.message}finally{if(token===epoch)busy=false}}
 async function activate(splash){if(busy)return;const token=epoch;busy=true;grid.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Saving…';try{const next=await request({action:'setSplash',splash,expectedRevision:config.revision});if(token!==epoch)return;config=next;status.textContent='Splash Screen Updated.'}catch(e){if(token===epoch)status.textContent=e.message}finally{if(token===epoch){busy=false;render()}}}
 element.querySelector('[data-refresh]').onclick=load;dialog.querySelector('button').onclick=()=>dialog.close();
 return {element,load,reset(){epoch++;busy=false;config=null;grid.replaceChildren();dialog.close();element.hidden=true}};
}
