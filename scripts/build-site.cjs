'use strict';
const fs=require('node:fs'),path=require('node:path');

// Run on the temporary deployment copy, before cache-busting assets.
// index.html remains the board source on every branch; the homepage has its own source.
// Build a separate, memory-only entry point from the board templates. The
// normal board, login flow and sandbox gate remain independent of this page.
function buildTileDemo(app){
  const head=`<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,nofollow">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; font-src 'self' data:; media-src 'self' blob: data:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; form-action 'none'">
  <script src="home-site/demo/memory.js"></script>`;
  return app
    .replace(/<meta (?:charset|name="google-adsense-account")[^>]*>|<link [^>]*href="https?:[^>]*>/gi,'')
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi,(tag,attrs)=>{
      const src=attrs.match(/src="([^"?]+)/)?.[1];
      if(!src||src.includes(':')||src==='app/splash/index.js')return '';
      if(attrs.includes('type="module"')&&src!=='tiles/shared/tile-menu-filters.js')return '';
      return tag;
    })
    .replace('<head>',head)
    .replace('</head>','<link rel="stylesheet" href="home-site/demo/playground.css"></head>')
    .replace('</body>','<script src="home-site/demo/playground.js"></script></body>');
}

function buildSite(target,branch){
  if(!['main','sandbox','dev'].includes(branch))throw Error('Choose main, sandbox or dev for the site build.');
  const root=path.resolve(target);
  require('./build-news.cjs').buildNews(root);
  require('./build-banners.cjs').buildBanners(root);
  require('./build-banners.cjs').buildBanners(root,'news/banners');
  const app=fs.readFileSync(path.join(root,'index.html'),'utf8');
  if(!app.includes('id="workspace"'))throw Error('Expected the board source in index.html. Build from a fresh deployment copy.');
  if(branch!=='sandbox')fs.writeFileSync(path.join(root,'tile-demo.html'),buildTileDemo(app));
  if(branch==='main'){
    const home=fs.readFileSync(path.join(root,'home-site','index.html'),'utf8');
    if(home.includes('id="workspace"')||!home.includes('home-site/script.js')||!home.includes('href="/board.html"'))throw Error('Missing or invalid TeacherTiles homepage.');
    if(app.includes('sandbox/board-gate.js'))throw Error('Main must use the public board source, not an already-built sandbox board.');
    fs.writeFileSync(path.join(root,'board.html'),app);
    fs.writeFileSync(path.join(root,'index.html'),home);
  }else{
    // Branch identity determines access rules, never the presence of a copied folder.
    require(path.join(root,'sandbox','build.cjs')).buildSandbox(root);
    // Keep the protected dev portal; expose the reviewed homepage alongside it.
    if(branch==='dev'){
      const home=fs.readFileSync(path.join(root,'home-site','index.html'),'utf8');
      if(!home.includes('home-site/script.js'))throw Error('Missing dev homepage assets.');
      fs.writeFileSync(path.join(root,'home.html'),home.replace('<head>','<head>\n  <meta name="robots" content="noindex,nofollow">'));
    }
    const board=fs.readFileSync(path.join(root,'board.html'),'utf8');
    const portal=fs.readFileSync(path.join(root,'index.html'),'utf8');
    if(!board.includes('sandbox/board-gate.js')||!portal.includes('id="portal-access-screen"'))throw Error('Expected the protected developer portal and board.');
  }
}
module.exports={buildSite,buildTileDemo};
if(require.main===module){
  const [target,branch]=process.argv.slice(2);
  if(!target||!branch)throw Error('Usage: node scripts/build-site.cjs <deployment directory> <main|sandbox|dev>');
  buildSite(target,branch);
}
