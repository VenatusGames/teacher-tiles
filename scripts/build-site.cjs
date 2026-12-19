'use strict';
const fs=require('node:fs'),path=require('node:path');

// Run on the temporary deployment copy, before cache-busting assets.
// index.html remains the board source on every branch; the homepage has its own source.
// Build a separate, memory-only entry point from the board templates. The
// normal board, login flow and sandbox gate remain independent of this page.
function buildTileDemo(app,root,emit){
  const head=`<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,nofollow">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; font-src 'self' data:; media-src 'self' blob: data:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; form-action 'none'">
  <script src="home-site/demo/memory.js"></script>`;
  const html=app
    .replace(/<meta (?:charset|name="google-adsense-account")[^>]*>|<link [^>]*href="https?:[^>]*>/gi,'')
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi,(tag,attrs)=>{
      const src=attrs.match(/src="([^"?]+)/)?.[1];
      if(!src||src.includes(':')||src==='app/splash/index.js')return '';
      if(attrs.includes('type="module"')&&src!=='tiles/shared/tile-menu-filters.js')return '';
      return tag;
    })
    .replace(/<link [^>]*href="(?:assets\/themes\/|tiles\/shared\/(?:motion|animated|autumn)-themes\.css|shop\/theme-previews\.css)[^>]*>/gi,'')
    .replace(/<img (?![^>]*loading=)/gi,'<img loading="lazy" ')
    .replace('<head>',head)
    .replace('</head>','<link rel="stylesheet" href="home-site/demo/playground.css"></head>')
    .replace('</body>','<script src="home-site/demo/playground.js"></script></body>');
  return emit?bundleDemo(html,root,emit):html;
}

// Keep the normal board untouched. Combine adjacent demo assets in source
// order, leaving scripts that depend on their own URL in their original files.
function bundleDemo(html,root,emit){
  let number=0;
  // The Pages upload can relink shared media in the original scripts.
  const sharedMedia=/^tiles\/(quiet-critters|christmas-tree|soundscapes|christmas-carols|halloween)\//;
  const asset=/<script src="([^"?]+\.js)(?:\?[^"]*)?"><\/script>|<link rel="stylesheet" href="([^"?]+\.css)(?:\?[^"]*)?"\s*\/?>/gi;
  let result='',end=0,group=[];
  function flush(){
    if(group.length<2){group=[];return}
    const first=group[0],last=group.at(-1);
    const name='tile-demo-'+(++number)+'.'+first.kind;
    emit(name,group.map(item=>item.source).join(first.kind==='js'?'\n;\n':'\n'));
    result+=html.slice(end,first.index)+(first.kind==='js'
      ?'<script src="'+name+'"></script>'
      :'<link rel="stylesheet" href="'+name+'">');
    end=last.end;
    group=[];
  }
  for(const match of html.matchAll(asset)){
    const file=match[1]||match[2],kind=match[1]?'js':'css';
    if(group.length&&(group[0].kind!==kind||html.slice(group.at(-1).end,match.index).trim()))flush();
    let source=fs.readFileSync(path.join(root,file),'utf8');
    if(kind==='js' && (sharedMedia.test(file)||/currentScript|\bimport\s*\(|^\s*['"]use strict['"]/.test(source))){
      flush();
      continue;
    }
    if(kind==='css' && file.includes('/')){
      source=source.replace(/url\(\s*(['"]?)(?![a-z]+:|\/|#)([^'")]+)\1\s*\)/gi,
        (_,quote,url)=>'url('+quote+path.posix.join(path.posix.dirname(file),url)+quote+')');
    }
    group.push({index:match.index,end:match.index+match[0].length,kind,source});
  }
  flush();
  return result+html.slice(end);
}

function buildSite(target,branch){
  if(!['main','sandbox','dev'].includes(branch))throw Error('Choose main, sandbox or dev for the site build.');
  const root=path.resolve(target);
  require('./build-news.cjs').buildNews(root);
  require('./build-banners.cjs').buildBanners(root);
  require('./build-banners.cjs').buildBanners(root,'news/banners');
  const app=fs.readFileSync(path.join(root,'index.html'),'utf8');
  if(!app.includes('id="workspace"'))throw Error('Expected the board source in index.html. Build from a fresh deployment copy.');
  if(branch!=='sandbox')fs.writeFileSync(path.join(root,'tile-demo.html'),buildTileDemo(app,root,(name,data)=>fs.writeFileSync(path.join(root,name),data)));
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
