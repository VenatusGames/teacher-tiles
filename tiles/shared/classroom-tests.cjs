const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),context={window:{},URL,Date};
for(const file of ['shared/daily','word-of-the-day/words','quote-of-the-day/quotes','vocabulary/index','word-web/index','venn-diagrams/index','times-tables/index','google/index','link/index'])vm.runInNewContext(fs.readFileSync(path.join(root,'tiles',file+'.js'),'utf8'),context);
const {TeacherTilesDaily:daily,TeacherTilesWords:words,TeacherTilesQuotes:quotes,TeacherTilesVocabulary:vocab,TeacherTilesWordWeb:wordWeb,TeacherTilesVennDiagrams:venn,TeacherTilesTimesTables:tables,TeacherTilesGoogle:google,TeacherTilesLink:link}=context.window;
for(const date of [new Date(2026,2,8),new Date(2026,10,1),new Date(2026,11,31)]){
  const next=new Date(date.getFullYear(),date.getMonth(),date.getDate()+1);
  assert.equal(daily.dayNumber(next)-daily.dayNumber(date),1);
  assert.equal(daily.index(40,0,next),(daily.index(40,0,date)+1)%40);
  assert.equal(daily.index(40,0,date),daily.index(40,0,new Date(date.getFullYear(),date.getMonth(),date.getDate(),23,59)));
}
assert.equal(Object.values(words).flat().length,365);
assert(words.everyday.length>0&&words.challenge.length>0);
for(const bank of Object.values(words))for(const item of bank)for(const field of ['word','definition','part','example'])assert(item[field]?.trim());
assert.equal(quotes.length,365);for(const q of quotes){assert(q.text&&q.author&&q.work);assert(new URL(q.source).hostname==='www.gutenberg.org');}
assert.equal(vocab.normalize(Array.from({length:100},()=>({word:'word',definition:'x'.repeat(500)}))).length,80);
assert.equal(vocab.normalize([{word:' ',definition:'ignored'},null,{word:' term ',definition:'meaning'}]).length,1);
assert.equal(vocab.normalize([{word:'w',definition:'x'.repeat(500)}])[0].definition.length,240);
assert.equal(wordWeb.normalizeNodes(Array.from({length:100},(_,i)=>({text:` word ${i} `}))).length,60);
assert.equal(wordWeb.normalizeNodes([{text:' '},{text:' connected idea '}])[0].text,'connected idea');
assert.equal(venn.normalizeItems(Array.from({length:80},(_,i)=>({text:` item ${i} `,region:7})),'3').length,48);
assert.deepEqual(Array.from(venn.normalizeItems([{text:' left ',region:1},{text:' overlap ',region:3},{text:' c ',region:4}],'2')).map(item=>item.region),[1,3,1]);
const t=tables.normalize({families:[2,2,4,-1,99,'5'],start:20,end:0,practice:true});
assert.deepEqual(Array.from(t.families),[2,4]);assert.equal(t.start,20);assert.equal(t.end,20);
const search=new URL(google.searchUrl('earth & space + planets'));assert.equal(search.searchParams.get('q'),'earth & space + planets');assert.equal(search.searchParams.get('safe'),'active');assert.equal(search.origin,'https://www.google.com');
assert.equal(link.safeUrl('example.com/class'),'https://example.com/class');
for(const bad of ['javascript:alert(1)','data:text/html,test','file:///secret','https://user:pass@example.com','https://',''])assert.equal(link.safeUrl(bad),'');
assert.equal(link.safeImage('data:image/svg+xml;base64,PHN2Zz4='),'');assert.equal(link.safeImage('https://example.com/a.png'),'');
const png='data:image/png;base64,iVBORw0KGgo=';assert.equal(link.safeImage(png),png);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),headings=fs.readFileSync(path.join(__dirname,'heading-services.js'),'utf8'),setup=fs.readFileSync(path.join(__dirname,'setup.js'),'utf8');
for(const [type,category,folder] of [['wordoftheday','literacy','word-of-the-day'],['quoteoftheday','literacy','quote-of-the-day'],['vocabulary','literacy','vocabulary'],['timestables','math','times-tables'],['google','tools','google'],['link','tools','link']]){
 assert(html.includes(`data-module="${type}" data-category="${category}"`));assert(html.includes(`id="${type}-template"`));assert(headings.includes(`${type}:'.widget-title'`));
 assert(html.includes(`src="tiles/${folder}/index.js`));assert(html.includes(`href="tiles/${folder}/styles.css`));
}
assert(html.includes('data-module="wordweb" data-category="literacy"'));assert(html.includes('id="wordweb-template"'));assert(setup.includes("wordweb: m => window.TeacherTilesWordWeb.setup(m)"));assert(html.includes('src="tiles/word-web/index.js'));assert(html.includes('href="tiles/word-web/styles.css'));
assert(html.includes('data-module="venndiagram" data-category="literacy"'));assert(html.includes('id="venndiagram-template"'));assert(setup.includes("venndiagram: m => window.TeacherTilesVennDiagrams.setup(m)"));assert(html.includes('src="tiles/venn-diagrams/index.js'));assert(html.includes('href="tiles/venn-diagrams/styles.css'));
for(const match of html.matchAll(/(?:href|src)="([^"?:]+\.(?:js|css))(?:\?[^" ]*)?"/g))assert(fs.existsSync(path.join(root,match[1])),`Missing asset ${match[1]}`);
const literacy=[...html.matchAll(/data-module="([^"]+)" data-category="literacy"/g)].map(m=>m[1]);assert.deepEqual(literacy.slice(-4),['wordoftheday','quoteoftheday','wordweb','venndiagram']);
console.log('Classroom tiles: daily rotation, Word Web and Venn Diagram state, bounded content, safe links, categories, and local assets passed.');
