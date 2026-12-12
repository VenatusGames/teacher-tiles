(()=>{'use strict';
function create({panel,catalog,packs,owned,active,apply,unlock}){
  panel.replaceChildren();
  const categories=[
    ['Colors & Styles','color soft fluid','blue soft-rose fluid-lime'],
    ['Playful','pixel toon pickaxe gauntlet','pixel-grape toon-honey pickaxe-diamond'],
    ['Nature','leaf veggie','leaf-amber veggie-carrot leaf-green'],
    ['Holidays','','cookie-ghost candy-corn-classic christmas-santa-glove']
  ];
  const palettes={
    default:'dark',color:'blue red green purple yellow',pixel:'red green blue purple yellow',
    soft:'purple pink green blue neutral',fluid:'orange pink blue green purple',toon:'pink blue green purple yellow',
    pickaxe:'neutral yellow red green blue',gauntlet:'neutral yellow orange purple dark',
    halloween:'neutral green neutral orange dark purple',leaf:'orange red yellow green neutral',
    'candy-corn':'orange neutral purple green',veggie:'yellow orange neutral',christmas:'red red green'
  };
  const groups=packs.map(pack=>{
    const product=pack.productId;
    const slug=product?product.replace(/^cursor-|-pack$/g,''):'default';
    const source=product?document.querySelector('[data-shop-product="'+CSS.escape(product)+'"] .shop-product__preview'):null;
    const images=source?[...source.querySelectorAll('img')]:[];
    const group={slug,name:pack.name,holiday:pack.holiday,source,images};
    const colors=palettes[slug]?.split(' ');
    group.items=catalog.filter(cursor=>cursor.productId===product).map((cursor,index)=>{
      const {id,name:label}=cursor;
      const display=images.find(img=>[id+'-normal-preview.png',id+'-preview.png',id+'-normal.png'].includes(img.src.split('/').pop().split('?')[0]));
      const src=slug==='color'?'assets/cursors/display/'+id+'-normal.svg?v=20261029':
        display?.getAttribute('src')||'assets/cursors/'+id+'-normal.png?v='+(cursor.assetVersion||'20260927-packs');
      const color=colors?.[index]||'neutral';
      const text=[pack.name,label,id,color,pack.holiday,cursor.description].join(' ').toLowerCase();
      return {group,id,label,product,src,color,text,title:label,cursor};
    });
    return group;
  }).filter(group=>group.items.length);

  function art(item){
    const box=document.createElement('span'),img=new Image();
    box.className='th-art cursor-art';box.style.setProperty('--ink',item.cursor.color);
    img.alt='';img.src=item.src;img.draggable=false;
    if(item.id.startsWith('pixel-'))img.className='is-pixel-art';
    box.append(img);
    return box;
  }
  function packCover(item){
    const {source,images}=item.group;
    if(!source||!images.length)return art(item);
    // Preserve the shop composition, scaled to the width of the card.
    const holder=document.createElement('span'),copy=source.cloneNode(false);
    holder.className='cursor-pack-preview';holder.setAttribute('aria-hidden','true');
    copy.removeAttribute('id');copy.classList.add('cursor-shop-preview');
    for(const image of images){
      const img=image.cloneNode(false);img.removeAttribute('id');img.alt='';img.draggable=false;
      copy.append(img);
    }
    holder.append(copy);return holder;
  }
  function showPreview(board,item){
    const primary=art(item);
    if(item.id==='default'){board.replaceChildren(primary);return}
    const states=document.createElement('div');
    states.className='cursor-states';
    for(const [state,label] of [['point','Point'],['open','Open'],['grab','Grab']]){
      const cell=document.createElement('span'),img=new Image();
      img.src='assets/cursors/'+(item.cursor.runtimeDirectory||'')+item.id+'-'+state+'.png?v='+(item.cursor.assetVersion||'20260928-unified');
      img.draggable=false;img.alt='';cell.append(img,label);states.append(cell);
    }
    board.replaceChildren(primary,states);
  }
  return window.createCollectionPicker({
    panel,groups,categories,active,apply,art,packCover,showPreview,
    type:'cursor',name:'Cursor',page:'cursors',defaultId:'default',defaultLabel:'Default Cursor',
    favoriteKey:'teacherTilesCursorFavorites',owns:owned,crown:markSubscriptionAccess,
    requestAccess:button=>unlock(button.dataset.entitlement)
  });
}
window.TeacherTilesCursorPicker=Object.freeze({create});
})();
