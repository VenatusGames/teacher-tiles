import {createNewsletterPanel} from './newsletters.js?v=20261221-newsletter-fields';
import './portal-sidebar.js?v=20261219-navigation';
import {createNewsPanel} from './news.js?v=20261103-news-captions';
import {createOrganizationsPanel} from './organizations.js?v=20261025-district-seats';
import {createAnnouncementsPanel} from './announcements.js?v=20261212-scroll';
import {createCommunityPanel} from './community.js?v=20261031-delete';
import {createSplashScreensPanel} from './splash-screens.js?v=20261020-season-motion';
import {createProductManagementPanel} from './product-management.js?v=20261212-categories';
import {createTileManagementPanel} from './tile-management.js?v=20261211-featured-free';
import {adminBoardPreview} from './board-preview.js?v=20261026-ruler-skins';
import {createBugReports} from './bug-reports.js?v=20260930-title-case';
import {createTemplateLibrary} from '../templates/ui.js?v=20261103-news-captions';
import {createInsights} from './insights.js?v=20261221-blueprints';
import {firebaseConfig} from '../firebase-config.js';
import {verifyAccess,accessError} from './access-client.js';
import {createUsersPanel} from './users.js?v=20261122-patch-names';
import {startSiteActivity} from '../account/site-activity.js?v=20261211-periods';
import {createCodesPanel} from './codes.js?v=20261106-patch-names';
const login=document.getElementById('portal-login'),home=document.getElementById('portal-home'),status=document.getElementById('portal-status');
const signIn=document.getElementById('portal-signin'),retry=document.getElementById('portal-retry'),signOut=document.getElementById('portal-signout');
const shell=document.querySelector('.portal-shell'),accessScreen=document.getElementById('portal-access-screen');
function showPortal(visible){shell.hidden=!visible;shell.inert=!visible;accessScreen.hidden=visible;if(visible)document.querySelector('.portal-topbar-actions').append(signOut);else document.querySelector('.access-actions').append(signOut);}
const usersPanel=createUsersPanel((name,data)=>call(name,data),()=>auth?.currentUser?.uid);
const templatesElement=document.createElement('section');templatesElement.id='portal-templates';templatesElement.hidden=true;home.parentElement.append(templatesElement);
const templates=createTemplateLibrary({element:templatesElement,call:(name,data)=>call(name,data),getUid:()=>authorized?auth?.currentUser?.uid:null,admin:true,renderPreview:adminBoardPreview});
const bugs=createBugReports((name,data)=>call(name,data));home.parentElement.append(bugs.element);
const insights=createInsights((name,data)=>call(name,data));
const codes=createCodesPanel((name,data)=>call(name,data));home.parentElement.append(codes.element);
const tileManagement=createTileManagementPanel((name,data)=>call(name,data));home.parentElement.append(tileManagement.element);
const productManagement=createProductManagementPanel((name,data)=>call(name,data));home.parentElement.append(productManagement.element);
const splashScreens=createSplashScreensPanel((name,data)=>call(name,data));home.parentElement.append(splashScreens.element);
const communityEvents=createCommunityPanel((name,data)=>call(name,data),'events'),communityPolls=createCommunityPanel((name,data)=>call(name,data),'polls');home.parentElement.append(communityEvents.element,communityPolls.element);
const newsletters=createNewsletterPanel(data=>call('developerNewsletters',data).then(result=>result.data),()=>auth?.currentUser?.uid);
home.parentElement.append(newsletters.element);
const announcements=createAnnouncementsPanel((name,data)=>call(name,data));home.parentElement.append(announcements.element);
const news=createNewsPanel((name,data)=>call(name,data));home.parentElement.append(news.element);
const organizations=createOrganizationsPanel((name,data)=>call(name,data)),districts=createOrganizationsPanel((name,data)=>call(name,data),{districtOnly:true});home.parentElement.append(organizations.element,districts.element);
// Reuse the workspace switcher's artwork and labels for each page header.
const workspaces = {
  overview: home, users: usersPanel.element, templates: templatesElement,
  bugs: bugs.element, codes: codes.element, tiles: tileManagement.element,
  products: productManagement.element, splashes: splashScreens.element,
  events: communityEvents.element, polls: communityPolls.element, announcements: announcements.element, newsletters: newsletters.element,
  news: news.element, organizations: organizations.element, districts: districts.element
};
for (const link of document.querySelectorAll('#portal-destinations [data-portal-view]')) {
  const page = workspaces[link.dataset.portalView];
  const heading = page?.querySelector('h1, h2');
  const icon = link.querySelector('svg');
  if (!heading || !icon) continue;

  page.dataset.workspace = link.dataset.portalView;
  const title = document.createElement('div');
  title.className = 'workspace-title';
  const label = document.createElement('div');
  label.className = 'workspace-label';
  const eyebrow = heading.parentElement.querySelector(':scope > .eyebrow');
  heading.before(title);
  title.append(icon.cloneNode(true), label);
  const artwork = icon.cloneNode(true);
  artwork.setAttribute('stroke', '#5280c5');
  const svg = new XMLSerializer().serializeToString(artwork);
  page.style.setProperty('--workspace-icon', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
  if (page !== home) {
    const group = eyebrow || document.createElement('p');
    group.className = 'eyebrow';
    group.textContent = link.closest('section').querySelector('h2').textContent;
    label.append(group);
  }
  label.append(heading);
  if (page === home) label.append(page.querySelector('.overview-byline'));
  else if (title.nextElementSibling?.matches('p') && title.parentElement !== page) {
    label.append(title.nextElementSibling);
  }
  const header = title.parentElement === page ? title : page.firstElementChild;
  header.classList.add('workspace-heading');
  for (const button of page.querySelectorAll('.workspace-heading button, .users-search button, #codes-refresh')) {
    if (button.textContent.trim() === 'Refresh') {
      button.prepend(document.querySelector('#insights-refresh svg').cloneNode(true));
      button.classList.add('workspace-refresh');
    }
  }
}

let view="overview";
function navigate(next){view=next;
  newsletters.element.hidden=next!=='newsletters';
  if(next==='newsletters') newsletters.load();
  news.element.hidden=next!=='news';if(next==='news')news.load();organizations.element.hidden=next!=='organizations';districts.element.hidden=next!=='districts';if(next==='organizations')organizations.load();if(next==='districts')districts.load();announcements.element.hidden=next!=='announcements';if(next==='announcements')announcements.load();communityEvents.element.hidden=next!=='events';communityPolls.element.hidden=next!=='polls';if(next==='events')communityEvents.load();if(next==='polls')communityPolls.load();splashScreens.element.hidden=next!=='splashes';if(next==='splashes')splashScreens.load();document.getElementById('portal-current-view').textContent=({organizations:'Organizations',districts:'Districts',overview:'Overview',users:'Users',templates:'Board Templates',codes:'TT Codes',bugs:'Tickets',tiles:'Tile Management',products:'Product Management',splashes:'Splash Screens',events:'Events',polls:'Polls',announcements:'Announcements',newsletters:'Newsletters',news:'News'})[next]||'Overview';productManagement.element.hidden=next!=='products';if(next==='products')productManagement.load(true);tileManagement.element.hidden=next!=='tiles';if(next==='tiles')tileManagement.load();bugs.element.hidden=next!=='bugs';if(next==='bugs')bugs.load();templatesElement.hidden=next!=="templates";if(next==="templates")templates.load();codes.element.hidden=next!=="codes";if(next==="codes")codes.load();home.hidden=next!=="overview";usersPanel.element.hidden=next!=="users";document.querySelectorAll("[data-portal-view]").forEach(link=>{link.classList.toggle("selected",link.dataset.portalView===next);if(link.dataset.portalView===next)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current")});if(next==="users")usersPanel.load();}
document.querySelectorAll("[data-portal-view]").forEach(link=>link.onclick=event=>{event.preventDefault();if(authorized)navigate(link.dataset.portalView)});
let auth,sdk,call,pending=false,generation=0,lastCheck=0,authorized=false;
function lock(message){showPortal(false);authorized=false;home.hidden=true;login.hidden=false;status.textContent=message;signOut.hidden=!auth?.currentUser;}
function busy(value){pending=value;signIn.disabled=retry.disabled=value||!auth;signOut.disabled=value;}
async function check(user){
  const attempt=++generation;lastCheck=Date.now();
  if(!user){usersPanel.reset();templates.reset();bugs.reset();insights.reset();codes.reset();tileManagement.reset();productManagement.reset();splashScreens.reset();communityEvents.reset();communityPolls.reset();announcements.reset();newsletters.reset();news.reset();organizations.reset();districts.reset();view='overview';lock('Sign in with an administrator or beta-enabled account.');busy(false);return;}
  busy(true);lock('Signed in. Verifying sandbox access…');
  try{
    const access=await verifyAccess(user,call,{sandbox:true});
    if(attempt!==generation||auth.currentUser?.uid!==user.uid)return;
    if(access.role==='beta'){location.replace('board.html');return;}
    document.getElementById('portal-name').textContent=user.displayName||'Administrator';
    document.getElementById('portal-email').textContent=user.email||'';
    document.getElementById('portal-role').textContent=access.role==='owner'?'Owner':'Administrator';
    authorized=true;showPortal(true);login.hidden=true;navigate(view);void insights.load();signOut.hidden=false;
  }catch(error){if(attempt===generation){usersPanel.reset();templates.reset();bugs.reset();insights.reset();codes.reset();tileManagement.reset();productManagement.reset();splashScreens.reset();communityEvents.reset();communityPolls.reset();announcements.reset();newsletters.reset();news.reset();organizations.reset();districts.reset();lock(accessError(error));}}
  finally{if(attempt===generation)busy(false);}
}
signIn.onclick=async()=>{
  if(pending||!auth)return;busy(true);status.textContent='Opening Google sign-in…';
  const timer=setTimeout(()=>{if(!authorized&&status.textContent==='Opening Google sign-in…')status.textContent='Finish signing in in the Google window. If none opened, allow popups for teachertiles.com and refresh.'},12000);
  try{const provider=new sdk.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await sdk.signInWithPopup(auth,provider);}
  catch(error){lock(accessError(error));busy(false);}
  finally{clearTimeout(timer);}
};
retry.onclick=()=>{if(!pending)void check(auth?.currentUser)};
signOut.onclick=async()=>{busy(true);try{await sdk.signOut(auth)}catch(error){lock(accessError(error));busy(false)}};
try{
  const [app,authSdk,functions]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/12.18.0/firebase-functions.js')
  ]);
  sdk=authSdk;const firebase=app.initializeApp(firebaseConfig);auth=sdk.getAuth(firebase);
  call=(name,data)=>functions.httpsCallable(functions.getFunctions(firebase,'us-central1'),name,{timeout:name==='developerNewsletters'?310000:name==='deleteDeveloperUser'?540000:name==='developerCodes'?60000:['bulkGiveUserPatch','getDeveloperInsights','getDeveloperRevenue'].includes(name)?120000:15000})(data);
  await sdk.setPersistence(auth,sdk.browserLocalPersistence);
  startSiteActivity(()=>auth.currentUser,call);
  sdk.onIdTokenChanged(auth,user=>void check(user),()=>{lock('Unable to read your sign-in session. Please refresh.');busy(false)});
}catch{lock('Google sign-in could not load. Check your connection and refresh this page.');}
const recheck=()=>{if(auth?.currentUser&&!pending&&!document.hidden&&Date.now()-lastCheck>=300000)void check(auth.currentUser)};
setInterval(recheck,60000);window.addEventListener('focus',recheck);
