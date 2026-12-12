import '../shop/shelf-categories.js?v=20261212-categories';

export function createShelfEditor({el,grid,status,fields,begin,input,render,canEdit,submit,save}){
  const organizer=window.TeacherTilesShelfCategories;
  let type='theme';
  const tabs=el('div','pm-tabs pm-shelves');
  tabs.hidden=true;
  status.before(tabs);
  function button(label,action,style='quiet'){
    const b=el('button',style,label);
    b.type='button';
    b.onclick=()=>{if(canEdit())action()};
    return b;
  }
  for(const [id,name] of Object.entries(organizer.labels)){
    const tab=button(name,()=>{type=id;render()});
    tab.dataset.shelf=id;
    tabs.append(tab);
  }

  function show(shelves,config){
    const packs=shelves[type];
    const names=new Map(packs.map(p=>[p.id,p.name]));
    const rows=organizer.resolve(type,packs,config.shelfCategories?.[type]);
    const change=categories=>({action:'saveShelfCategories',id:type,expectedRevision:config.revision,categories});
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.shelf===type));
    tabs.querySelector('.primary')?.remove();
    tabs.append(button('Add Category',()=>edit(),'primary'));
    status.textContent='All always appears first and includes every pack. A pack can belong to more than one category.';
    function edit(row){
      begin(row?'Edit Category':'Add Category');
      const name=input('Category Name','categoryName',row?.name||'');
      name.maxLength=40;
      name.required=true;
      const search=input('Find Packs','findPack','','search');
      search.placeholder='Search '+organizer.labels[type].toLowerCase()+'…';
      const selected=new Set(row?.packs);
      const count=el('strong','pm-pack-count');
      const list=el('div','pm-pack-list');
      fields.append(count,list);
      function update(){count.textContent=selected.size+' of '+packs.length+' Selected'}
      for(const pack of [...packs].sort((a,b)=>a.name.localeCompare(b.name))){
        const label=el('label');
        const toggle=el('input');
        toggle.type='checkbox';
        toggle.value=pack.id;
        toggle.checked=selected.has(pack.id);
        toggle.onchange=()=>{
          if(toggle.checked)selected.add(pack.id);
          else selected.delete(pack.id);
          update();
        };
        let title=pack.name;
        if(type==='sticker'&&row?.id==='food'&&pack.id==='default')title+=' (Apple)';
        if(type==='sticker'&&['faces','symbols','hearts'].includes(row?.id)&&pack.id==='emoji')title+=' (Matching Emoji)';
        label.append(toggle,el('span','',title));
        list.append(label);
      }
      search.oninput=()=>{
        const term=search.value.trim().toLowerCase();
        for(const option of list.children)option.hidden=!option.textContent.toLowerCase().includes(term);
      };
      update();
      name.focus();
      submit(()=>{
        const title=name.value.trim().replace(/\s+/g,' ');
        if(!title||['all','all packs'].includes(title.toLowerCase())||rows.some(r=>r!==row&&r.name.toLowerCase()===title.toLowerCase()))throw Error('Choose a unique category name.');
        if(!selected.size)throw Error('Choose at least one pack.');
        const next={id:row?.id||'custom-'+crypto.randomUUID(),name:title,packs:[...selected]};
        return change(row?rows.map(r=>r===row?next:r):[...rows,next]);
      });
    }
    for(const [index,row] of rows.entries()){
      const card=el('article','pm-card pm-shelf-card');
      const actions=el('div','pm-shelf-actions');
      card.append(el('strong','',row.name),el('small','',row.packs.length+(row.packs.length===1?' Pack':' Packs')),
        el('p','',row.packs.map(id=>names.get(id)).join(' · ')),actions);
      actions.append(button('Edit',()=>edit(row)));
      for(const direction of [-1,1]){
        const to=index+direction;
        const move=button(direction<0?'←':'→',()=>{
          const next=[...rows];
          [next[to],next[index]]=[next[index],next[to]];
          save(change(next));
        });
        move.disabled=!rows[to];
        move.title='Move '+row.name+(direction<0?' Earlier':' Later');
        move.setAttribute('aria-label',move.title);
        actions.append(move);
      }
      actions.append(button('Remove',()=>{
        if(confirm('Remove “'+row.name+'” from this shelf? Its packs will still be available in All.'))save(change(rows.filter(r=>r!==row)));
      },'quiet pm-remove-category'));
      grid.append(card);
    }
    if(!rows.length)grid.append(el('p','','Only All is shown. Add a category to organize this shelf.'));
  }
  return {tabs,show};
}
