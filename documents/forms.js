(() => {
  'use strict';
  // Teacher-facing working templates. Each saved form owns its own field definitions.
  const templates = {
    document: ['Blank Document','Start with a blank page','blue'],
    sheet: ['Spreadsheet','Cells, tables and formulas','green'],
    custom: ['Custom Form','Build your own fields','violet'],
    observation: ['Observation','Classroom evidence and next steps','blue'],
    abc: ['ABC Log','Record events before and after a behavior','amber'],
    fba: ['FBA','Prepare a team review of behavior','rose'],
    boss: ['BOSS-Style','Track engagement in 15-second intervals','teal'],
    intervention: ['Intervention Log','Monitor a support plan over time','violet'],
    week: ['Weekly Tracker','Track classroom routines by day','teal'],
    iep: ['IEP Builder','Coming Soon','violet','soon'],
    plan504: ['504 Builder','Coming Soon','blue','soon']
  };
  // Previously saved variants keep their own title, fields and responses.
  function templateKey(key){
    return ({walkthrough:'observation',snapshot:'abc',review:'fba'})[key]||key;
  }
  const inputTypes={short:'Text',check:'Checkbox',notes:'Notes',time:'Time',date:'Date',number:'Number',choice:'Dropdown'};
  const entryTypes={...inputTypes,checks:'Checkboxes'};
  const types={table:'Entry table',matrix:'Checkbox grid',checks:'Checklist',...inputTypes,short:'Short answer',notes:'Paragraph',section:'Section heading',separator:'Separator'};
  const column=(label,type='short',options=[])=>({label,type,options});
  const el=(tag,cls='',text='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    return node;
  };
  function button(text,onClick,cls=''){
    const b=el('button',cls,text);
    b.type='button';
    b.addEventListener('click',onClick);
    return b;
  }
  function field(label,type='short',options=[]){
    return {id:crypto.randomUUID(),label,type,options};
  }
  const separatorStyles={solid:'Solid',thick:'Thick',dashed:'Dashed',dotted:'Dotted',double:'Double'};
  // Subdued shades of the preset artwork, stored on each divider so a
  // teacher's color choices travel with a form and its personal presets.
  const separatorColors={
    observation:'#96b6e5',abc:'#deb570',fba:'#df9aa8',boss:'#7ebdcc',
    intervention:'#b49adf',week:'#76c1b2',custom:'#ab9ddd'
  };
  function newSeparator(template){
    return {...field('Separator','separator'),color:separatorColors[templateKey(template)]||'#bdc9d7',style:'solid'};
  }
  function separatorStyle(f){
    const style=Object.hasOwn(separatorStyles,f.style)?f.style:'solid';
    const color=/^#[a-f\d]{6}$/i.test(f.color)?f.color:'#bdc9d7';
    return {style,color};
  }
  function showSeparator(f){
    const line=el('div','docs-separator');
    line.setAttribute('role','separator');
    const {style,color}=separatorStyle(f);
    line.dataset.style=style;
    line.style.color=color;
    return line;
  }
  function blank(template){
    const fields=[];
    const add=(...args)=>fields.push(field(...args));
    const checks=(label,...items)=>add(label,'checks',items);
    const divide=()=>fields.push(newSeparator(template));
    const notes=(...labels)=>labels.forEach(label=>add(label,'notes'));
    const table=(label,...columns)=>fields.push({...field(label,'table'),columns});
    const matrix=(label,rows,columns,single=false)=>fields.push({...field(label,'matrix'),rows,columns,single});
    const boxes=names=>names.map(name=>column(name,'check'));
    if(template==='custom'){
      add('Name');add('Date','date');
      divide();
      add('Notes','notes');
    }else{
      add('Student reference');add('Observer');
      add(template==='week'?'Week of':'Date','date');add('Setting / activity');
      if(!['week','intervention'].includes(template)){
        add('Start','time');add('End','time');
      }
    }
    if(template==='week'){
      divide();
      matrix('Daily Routines',[
        'Unpack and settle in','Check the daily schedule','Begin morning work','Follow group directions',
        'Complete independent work','Return materials','Record assignments','Pack up for dismissal'
      ],boxes(['Mon','Tue','Wed','Thu','Fri']));
      divide();
      checks('End of Week','Review with student','Share progress','Adjust supports','Continue next week');
      notes('Notes');
    }
    if(template==='observation'){
      add('Observation Purpose','choice',['Routine classroom observation','Intervention follow-up','Evaluation team observation','Other']);
      add('Grade / subject');
      checks('Instructional Context','Whole group','Small group','Independent work','Partner activity');
      divide();
      matrix('Participation & Independence',[
        'Gets materials ready','Follows directions','Starts the task','Stays with the activity',
        'Participates in discussion','Asks for help when needed','Works with classmates',
        'Finishes the task','Moves to the next activity'
      ],boxes(['Independent','With support','Not yet','N/A']),true);
      checks('Supports Used','Visual cue','Verbal prompt','Modeled example','Break','Peer support','Choice of task');
      notes('Specific skill or area of difficulty','Task, instruction and available supports');
      divide();
      table('Observation Record',column('Time','time'),column('What happened','notes'),column('Student response','notes'),
        column('On task','check'),column('Academic performance','notes'));
      notes('How behavior related to learning','Strengths and effective supports','Follow-up and team review');
    }
    if(template==='abc'){
      divide();
      checks('Observed Context','Instruction','Independent work','Transition','Unstructured time');
      table('Observed Events',column('Time','time'),
        column('Before the event','checks',['New task','Transition','Independent work','Peer interaction','Waiting','Other']),
        column('Observed behavior','checks',['Left seat','Called out','Pushed materials away','Put head down','Requested help','Other']),
        column('After the event','checks',['Adult responded','Peer responded','Task changed','Break taken','Returned to activity','Other']),
        column('Duration'));
      divide();
      notes('Observable description and examples','When and where the behavior occurs or is absent','Patterns across settings and times');
    }
    if(template==='fba'){
      add('Reason for assessment');add('Team / roles');
      add('Evaluation and consent review','choice',['Check with the team','Consent documented separately','Team confirmed consent is not required for this use']);
      add('Review date','date');
      const review=[column('Done','check'),column('Notes','notes')];
      divide();
      matrix('Preparation & Evidence',[
        'Purpose and team roles clarified','Local procedures and consent reviewed','Observable behavior defined',
        'Baseline recorded','Student perspective gathered','Family perspective gathered','Staff input and records reviewed',
        'Direct observations collected','Multiple settings considered','Existing supports reviewed'
      ],review);
      divide();
      checks('Observed Context','Instruction','Independent work','Transition','Unstructured time');
      table('Observed Events',column('Time / setting'),column('Before (antecedent)','notes'),column('Observed behavior','notes'),
        column('After (consequence)','notes'),column('Duration / count'),column('Directly observed','check'));
      notes('Patterns across settings and times','Possible function and supporting evidence','Alternative explanations and missing data');
      divide();
      matrix('Support & Next Steps',[
        'Hypothesis discussed','Preventive supports selected','Replacement skill and reinforcement planned',
        'Response plan and implementation checks agreed','Progress measure selected','Review date agreed'
      ],[column('Done','check'),column('Plan / notes','notes')]);
      add('Responsible team member');add('Next review','date');
    }
    if(template==='boss'){
      add('Instructional format');add('Comparison group');
      divide();
      add('Engagement Sampling','intervals');
      divide();
      notes('Context, limitations and follow-up');
    }
    if(template==='intervention'){
      checks('Supports Provided','Modeling','Guided practice','Visual support','Feedback');
      notes('Goal and baseline','Support strategy and frequency');
      divide();
      table('Intervention Sessions',column('Date','date'),column('Support provided'),column('Minutes','number'),
        column('Response / progress','notes'),column('As planned','check'),column('Fidelity notes','notes'));
      divide();
      notes('Team decision and next steps');
      add('Responsible staff');add('Review date','date');
    }
    return {template,fields,answers:{}};
  }

  const phases=['Active','Passive','Neither'];
  const observations=['Motor','Verbal','Passive'];
  // Engagement is a momentary sample. Multiple off-task events can occur later
  // in the same interval. Skips never enter a percentage denominator.
  function summarize(rows,peer){
    const recorded=rows.filter((r,i)=>(i%5===4)===peer&&phases.includes(r.engagement));
    const count=recorded.length;
    const percentage=f=>count?Math.round(100*recorded.filter(f).length/count)+'%':'—';
    return {count,engaged:percentage(r=>r.engagement!=='Neither'),
      active:percentage(r=>r.engagement==='Active'),passive:percentage(r=>r.engagement==='Passive'),
      off:percentage(r=>r.events.length>0),details:observations.map(name=>percentage(r=>r.events.includes(name)))};
  }
  function sampleSummary(rows){
    const panel=el('div','docs-summaries');
    for(const peer of [false,true]){
      const data=summarize(rows,peer);
      const s=el('section');
      s.append(el('b','',(peer?'Peer':'Student')+' · '+data.count+' recorded'),
        el('strong','',data.engaged+' engaged'),
        el('small','','Active '+data.active+' · Passive '+data.passive),
        el('small','','Off task '+data.off+' · Motor / verbal / passive '+data.details.join(' / ')));
      panel.append(s);
    }
    const fifth=rows.filter((r,i)=>i%5===4&&r.engagement);
    const instruction=fifth.length?Math.round(100*fifth.filter(r=>r.instruction).length/fifth.length)+'%':'—';
    panel.append(el('small','','Direct instruction on peer checks · '+instruction+'   /   Skipped · '+rows.filter(r=>!r.engagement).length));
    return panel;
  }
  function tracker(host,rows,changed){
    let timer=0,end=0,seconds=15;
    let selection={engagement:'',events:[],instruction:false};
    function stop(){clearInterval(timer);timer=0;}
    function paint(){
      const peer=rows.length%5===4;
      const info=el('div','docs-between'),clock=el('strong','docs-clock',seconds+'s');
      const n=rows.length+1;
      host.replaceChildren();
      info.append(el('strong','',n>60?'Session complete':(peer?'Peer':'Student')+' · Interval '+n+' of 60'));
      if(n<=60){
        const controls=el('div','docs-inline');
        const start=button(timer?'Pause':'Start Timer',()=>{
          if(timer){stop();paint();return;}
          if(!seconds)seconds=15;
          end=performance.now()+seconds*1000;
          timer=setInterval(()=>{
            seconds=Math.max(0,Math.ceil((end-performance.now())/1000));
            liveClock.textContent=seconds+'s';
            if(!seconds){
              if(selection.engagement)record(false);
              else{stop();paint();}
            }
          },150);
          paint();
        });
        controls.append(clock,start);
        info.append(controls);
      }
      host.append(info);
      if(n<=60){
        const recordButton=button('Record & Next',()=>record(false),'docs-primary');
        recordButton.disabled=!selection.engagement;
        const group=(label,options,pressed,select)=>{
          const choices=el('div','docs-inline');
          for(const option of options){
            const b=button(option,()=>{select(option);paint();});
            b.setAttribute('aria-pressed',String(pressed(option)));
            choices.append(b);
          }
          host.append(el('span','docs-label',label),choices);
        };
        group('Engagement at the start',phases,v=>selection.engagement===v,v=>{selection.engagement=v;});
        group('Off task during the interval · Select all observed',observations,v=>selection.events.includes(v),v=>{
          if(selection.events.includes(v))selection.events=selection.events.filter(x=>x!==v);
          else selection.events.push(v);
        });
        if(peer)group('Teacher activity',['Direct instruction'],()=>selection.instruction,()=>{selection.instruction=!selection.instruction;});
        if(!seconds)host.append(el('small','','Time elapsed. Record what you observed or skip this interval.'));
        const actions=el('div','docs-inline');
        actions.append(recordButton,button('Skip',()=>record(true)));
        host.append(actions);
      }
      if(rows.length)host.append(button('Undo Last Interval',()=>{
        stop();seconds=15;selection=rows.pop();changed();paint();
      },'docs-quiet'));
      host.append(sampleSummary(rows));
      if(rows.length){
        const history=el('details','docs-history');
        history.append(el('summary','','Interval record'));
        rows.forEach((r,i)=>history.append(el('p','',sampleLine(r,i))));
        host.append(history);
      }
      // Button selection redraws the panel. Keep the live clock reference current.
      liveClock=clock;
    }
    function record(skip){
      rows.push(skip?{engagement:'',events:[],instruction:false}:selection);
      selection={engagement:'',events:[],instruction:false};
      seconds=15;end=performance.now()+15000;
      if(rows.length>=60)stop();
      changed();paint();
    }
    let liveClock;
    paint();
    stop.pause=()=>{if(timer){stop();paint();}};
    return stop;
  }
  function sampleLine(r,i){
    const tags=[(i+1)+'. '+(i%5===4?'Peer':'Student'),r.engagement||'Skipped'];
    if(r.events.length)tags.push('Off task · '+r.events.join(', '));
    if(r.instruction)tags.push('Direct instruction');
    return tags.join(' — ');
  }

  function input(type,value,label,update){
    const tag=type==='notes'?'textarea':type==='choice'?'select':'input';
    const control=el(tag);
    if(tag==='input')control.type=type==='check'?'checkbox':type==='short'?'text':type;
    if(tag==='textarea')control.rows=2;
    if(type==='check')control.checked=Boolean(value);
    else control.value=value??'';
    control.setAttribute('aria-label',label);
    control.addEventListener('input',()=>update(type==='check'?control.checked:control.value));
    return control;
  }
  function tableFrame(columns,cls){
    const wrap=el('div','docs-grid-scroll');
    const table=el('table','docs-table '+cls);
    const header=table.createTHead().insertRow();
    for(const column of columns){
      const cell=el('th','',column);
      cell.scope='col';header.append(cell);
    }
    wrap.append(table);
    return {wrap,body:table.createTBody()};
  }
  function checkGroup(host,f,answers,changed){
    const box=el('div','docs-checks');
    const values=answers[f.id]??=[];
    f.options.forEach((name,i)=>{
      const label=el('label');
      label.append(input('check',values[i],name,on=>{values[i]=on;changed();}),el('span','',name));
      box.append(label);
    });
    host.append(box);
  }
  // Older grids stored a list of headings and arrays of marks or notes.
  // Read them alongside mixed columns without rewriting the saved form.
  function entryData(f,answers){
    const columns=f.columns??f.options.map(label=>column(label,f.type==='matrix'?'check':'notes'));
    const saved=answers[f.id]||[];
    const rows=Array.from({length:Math.max(f.rows?.length||1,saved.length)},(_,i)=>{
      const item=saved[i];
      return Array.isArray(item)?{cells:item}:item||{cells:[]};
    });
    return {columns,rows};
  }
  function entryWidths(named,columns){
    const widths=columns.map(col=>{
      if(col.type==='notes')return named&&columns.length<=3?290:125;
      if(col.type==='check')return /\S{8}/.test(col.label)?80:64;
      return {checks:147,date:135,time:113,number:79}[col.type]||99;
    });
    const first=named?Math.max(142,Math.min(286,360-widths.length*28)):35;
    return [first,...widths];
  }
  function hasValue(value){
    return Array.isArray(value)?value.some(hasValue):Boolean(value);
  }
  function hasEntry(row){
    return Boolean(row.name||hasValue(row.cells)||row.extras?.some(extra=>hasValue(extra.value)));
  }
  function selector(options,value,label,change){
    const select=input('choice',null,label,change);
    for(const [key,name] of Object.entries(options))select.add(new Option(name,key));
    select.value=value;
    return select;
  }
  function entryControl(field,value,label,update){
    if(field.type==='checks'){
      const box=el('div','docs-cell-checks');
      const marks=value||[];
      field.options.forEach((option,i)=>{
        const item=el('label');
        item.append(input('check',marks[i],label+' · '+option,on=>{marks[i]=on;update(marks);}),el('span','',option));
        box.append(item);
      });
      return box;
    }
    const control=input(field.type,value,label,update);
    if(field.type==='notes')control.rows=1;
    if(field.type==='choice'){
      control.add(new Option('Choose…',''));
      for(const option of field.options)control.add(new Option(option,option));
      control.value=value||'';
    }
    return control;
  }
  const choiceType=type=>type==='checks'||type==='choice';
  const optionList=text=>text.split(',').map(value=>value.trim()).filter(Boolean);
  // A column is part of the reusable field definition. An addition to one
  // entry is part of its response, so it never leaks into a blank preset.
  function entryComposer(forRow,apply,close){
    const panel=el('div','docs-entry-composer');
    const label=input('short','','Field name',()=>{});
    label.maxLength=80;
    const choices=input('short','','Choices, separated by commas',()=>{});
    choices.placeholder='Choices, separated by commas';
    const type=selector(entryTypes,forRow?'notes':'check','Field type',sync);
    const scope=selector({row:'This entry',all:'All entries'},forRow?'row':'all','Add field to',()=>{});
    const save=button('Add',()=>{
      const def=column(label.value.trim()||entryTypes[type.value],type.value,choiceType(type.value)?optionList(choices.value):[]);
      apply(def,scope.value==='all');
    },'docs-primary');
    function sync(){
      label.placeholder='Label (optional)';
      choices.hidden=!choiceType(type.value);
      save.disabled=!choices.hidden&&!optionList(choices.value).length;
    }
    choices.oninput=sync;
    panel.onkeydown=e=>{
      if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();}
      if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input')){e.preventDefault();save.click();}
    };
    panel.append(type,label);
    if(forRow)panel.append(scope);
    panel.append(save,button('Cancel',close,'docs-quiet'),choices);
    sync();
    return panel;
  }
  function entryGrid(host,f,answers,changed){
    const named=f.type==='matrix';
    const {columns,rows}=entryData(f,answers);
    answers[f.id]=rows;
    const tools=el('div','docs-between docs-entry-tools');
    let body,wrap,composer;
    function insertDetail(tr){
      const line=body.insertRow(tr.sectionRowIndex+1);
      line.className='docs-entry-detail';
      const cell=line.insertCell();
      cell.colSpan=columns.length+2;
      return cell;
    }
    function customize(trigger,row,tr){
      if(composer){
        const same=composer.trigger===trigger;
        composer.close();
        if(same)return;
      }
      const holder=tr?insertDetail(tr).parentElement:el('div');
      if(!tr)tools.before(holder);
      function close(){
        holder.remove();
        trigger.setAttribute('aria-expanded','false');
        trigger.focus({preventScroll:true});
        composer=null;
      }
      const panel=entryComposer(!!row,(def,all)=>{
        if(all){
          columns.push(def);f.columns=columns;
        }else (row.extras??=[]).push(def);
        changed();render();
        const index=row?rows.indexOf(row):0;
        const target=body.querySelectorAll('.docs-entry-row')[index];
        const cell=all?target.cells[columns.length]:target.nextElementSibling.querySelector('.docs-entry-extra:last-child');
        cell.querySelector('input,textarea,select')?.focus();
      },close);
      composer={trigger,close};
      trigger.setAttribute('aria-expanded','true');
      (tr?holder.cells[0]:holder).append(panel);
      panel.querySelector('input').focus();
    }
    function drawExtras(tr,row){
      if(!row.extras?.length)return;
      const container=el('div','docs-entry-extras');
      insertDetail(tr).append(container);
      row.extras.forEach((extra,i)=>{
        const entry=el('div','docs-entry-extra');
        const control=entryControl(extra,extra.value,extra.label,v=>{extra.value=v;changed();});
        const title=el(extra.type==='checks'?'div':'label','docs-extra-label');
        title.append(el('span','',extra.label),control);
        const remove=button('×',()=>{
          if(hasValue(extra.value)&&!confirm('Remove this field and its answer?'))return;
          row.extras.splice(i,1);changed();render();
        },'docs-quiet');
        remove.setAttribute('aria-label','Remove '+extra.label+' from this entry');
        entry.append(title,remove);container.append(entry);
      });
    }
    function drawRow(row,i){
      const tr=body.insertRow();
      tr.className='docs-entry-row';
      const title=el('th');
      title.scope='row';
      const fixed=i<(f.rows?.length||0);
      if(!named)title.textContent=i+1;
      else if(fixed)title.textContent=f.rows[i];
      else{
        const name=input('short',row.name,'Entry name '+(i+1),v=>{row.name=v;changed();});
        name.placeholder='Entry name';title.append(name);
      }
      tr.append(title);
      columns.forEach((col,j)=>{
        const cell=tr.insertCell();
        cell.dataset.type=col.type;
        cell.dataset.label=col.label;
        const label=fixed?f.rows[i]+' · '+col.label:col.label;
        const control=entryControl(col,row.cells[j],label,value=>{
          if(f.single&&col.type==='check'&&value){
            columns.forEach((other,k)=>{
              if(other.type==='check'&&j!==k){
                row.cells[k]=false;
                tr.cells[k+1].querySelector('input').checked=false;
              }
            });
          }
          row.cells[j]=value;changed();
        });
        if(col.type==='check'){
          const hit=el('label','docs-check-cell');
          hit.append(control);cell.append(hit);
        }else cell.append(control);
      });
      const actions=el('div','docs-entry-actions');
      const add=button('+',()=>customize(add,row,tr),'docs-quiet');
      add.title='Add a note or field';
      add.setAttribute('aria-label','Add field to entry '+(i+1));
      add.setAttribute('aria-expanded','false');
      actions.append(add);
      if(!fixed){
        const remove=button('×',()=>{
          if(hasEntry(row)&&!confirm('Remove this entry?'))return;
          rows.splice(i,1);
          if(!rows.length)rows.push({cells:[]});
          changed();render();
        },'docs-quiet');
        remove.title='Remove entry';
        remove.setAttribute('aria-label','Remove entry '+(i+1));
        actions.append(remove);
      }
      tr.insertCell().append(actions);
      drawExtras(tr,row);
    }
    function render(){
      const scroll=wrap?.scrollLeft||0;
      composer?.close();
      const frame=tableFrame([named?'Item':'#',...columns.map(col=>col.label),''],named?'docs-matrix':'docs-log');
      wrap=frame.wrap;body=frame.body;
      wrap.classList.add('docs-entries');
      const compact=named&&columns.length<=5&&columns.every(c=>c.type==='check'&&c.label.length<=4);
      wrap.classList.add(compact?'docs-compact-grid':'docs-stacked');
      const header=body.parentElement.tHead.rows[0];
      const weights=entryWidths(named,columns);
      weights.push(named&&rows.length===f.rows.length?38:62);
      const space=weights.reduce((a,b)=>a+b,0);
      body.parentElement.style.minWidth=space+'px';
      weights.forEach((width,j)=>{header.cells[j].style.width=width/space*100+'%';});
      columns.forEach((col,j)=>{header.cells[j+1].dataset.type=col.type;});
      rows.forEach(drawRow);
      host.replaceChildren(host.firstElementChild,wrap,tools);
      wrap.scrollLeft=scroll;
    }
    const addColumn=button('+ Add Column',()=>customize(addColumn),'docs-quiet');
    addColumn.setAttribute('aria-expanded','false');
    tools.append(button('+ Add Entry',()=>{
      rows.push({cells:[]});changed();render();
      body.lastElementChild.querySelector('input,textarea,select')?.focus();
    },'docs-quiet'),addColumn);
    render();
  }
  function fill(parent,data,changed){
    const cleanups=[];
    const {answers}=data;
    for(const f of data.fields){
      const {type,id,label}=f;
      if(type==='separator'){parent.append(showSeparator(f));continue;}
      if(type==='section'){parent.append(el('h3','docs-section',label));continue;}
      const group=el('div','docs-field docs-field-'+type);
      parent.append(group);
      if(['intervals','table','checks','matrix'].includes(type)){
        group.append(el('h3','docs-section',label));
        if(type==='intervals'){
          const host=el('div','docs-tracker');
          group.append(host);
          cleanups.push(tracker(host,answers[id]??=[],changed));
        }else if(type==='checks')checkGroup(group,f,answers,changed);
        else entryGrid(group,f,answers,changed);
      }else{
        const text=el('label','',label);
        const field=entryControl(f,answers[id],label,value=>{answers[id]=value;changed();});
        text.append(field);group.append(text);
      }
    }
    // Older engines do not grow a textarea to fit written notes.
    if(!CSS.supports('field-sizing','content')){
      const grow=area=>{area.style.height='auto';area.style.height=area.scrollHeight+2+'px';};
      const resize=e=>{if(e.target.matches('textarea'))grow(e.target);};
      parent.addEventListener('input',resize);
      let width=0;
      const observer=new ResizeObserver(()=>{
        if(parent.clientWidth===width)return;
        width=parent.clientWidth;
        parent.querySelectorAll('textarea').forEach(grow);
      });
      observer.observe(parent);
      cleanups.push(()=>{observer.disconnect();parent.removeEventListener('input',resize);});
    }
    const cleanup=()=>cleanups.forEach(stop=>stop());
    cleanup.pause=()=>cleanups.forEach(stop=>stop.pause?.());
    return cleanup;
  }

  function editLabels(values,title,remove,add,changed){
    const side=el('div');
    function render(){
      side.replaceChildren(el('b','',title+'s'));
      values.forEach((text,i)=>{
        const line=el('div','docs-inline');
        const label=input('short',text,title+' '+(i+1),v=>{values[i]=v;changed();});
        label.maxLength=130;
        const drop=button('×',()=>{
          if(!remove(i))return;
          values.splice(i,1);
          changed();render();
        },'docs-quiet');
        drop.setAttribute('aria-label','Remove '+title.toLowerCase()+' '+(i+1));
        drop.disabled=values.length<=1;
        line.append(label,drop);side.append(line);
      });
      side.append(button('+ Add '+title,()=>{
        add(values.length);
        values.push(title+' '+(values.length+1));changed();render();
        side.querySelectorAll('input')[values.length-1].select();
      },'docs-quiet'));
    }
    render();
    return side;
  }
  function editChecks(host,f,answers,changed){
    const marks=answers[f.id]??=[];
    const settings=el('div','docs-check-design');
    settings.append(editLabels(f.options,'Item',i=>{
      if(marks[i]&&!confirm('Remove this item and its check mark?'))return false;
      marks.splice(i,1);
      return true;
    },()=>{},changed));
    host.append(settings);
  }
  function editColumns(host,f,answers,changed){
    const {columns,rows}=entryData(f,answers);
    f.columns=columns;
    answers[f.id]=rows;
    const settings=el('div','docs-check-design docs-columns-design');
    if(f.rows){
      // Keep the answers paired with their prompts, including any rows added
      // while filling in the form after the predefined prompts.
      settings.append(editLabels(f.rows,'Row',i=>{
        if(hasEntry(rows[i])&&!confirm('Remove this row and its responses?'))return false;
        rows.splice(i,1);
        return true;
      },i=>rows.splice(i,0,{cells:[]}),changed));
    }
    const side=el('div','docs-column-list');
    function render(){
      side.replaceChildren(el('b','','Columns'));
      columns.forEach((col,i)=>{
        const line=el('div','docs-inline');
        const label=input('short',col.label,'Column '+(i+1),v=>{col.label=v;changed();});
        label.maxLength=80;
        const inUse=()=>rows.some(row=>hasValue(row.cells[i]));
        const type=selector(entryTypes,col.type,'Column '+(i+1)+' type',next=>{
          if(inUse()&&!confirm('Changing this column type will clear its responses. Continue?')){
            type.value=col.type;return;
          }
          for(const row of rows)row.cells[i]=null;
          col.type=next;
          if(choiceType(next)&&!col.options.length)col.options=['Yes','No'];
          changed();render();
        });
        const remove=button('×',()=>{
          if(inUse()&&!confirm('Remove this column and its responses?'))return;
          columns.splice(i,1);
          for(const row of rows)row.cells.splice(i,1);
          changed();render();
        },'docs-quiet');
        remove.setAttribute('aria-label','Remove column '+(i+1));
        remove.disabled=columns.length<=1;
        line.append(label,type,remove);
        side.append(line);
        if(choiceType(col.type)){
          const choices=el('label','docs-choice-list','Choices, separated by commas');
          const options=input('short',col.options.join(', '),'Column '+(i+1)+' choices',v=>{
            const list=optionList(v);
            if(list.length){col.options=list;changed();}
          });
          options.onblur=()=>{options.value=col.options.join(', ');};
          if(inUse()){
            options.disabled=true;
            choices.textContent='Clear responses in this column before changing its choices.';
          }
          choices.append(options);side.append(choices);
        }
      });
      side.append(button('+ Add Column',()=>{
        columns.push(column('Column '+(columns.length+1),'check'));
        changed();render();
        side.querySelector('.docs-inline:last-of-type input').select();
      },'docs-quiet'));
      if(columns.filter(c=>c.type==='check').length>1){
        const single=el('label','docs-single');
        const caption='One check per row';
        const toggle=input('check',f.single,caption,on=>{
          if(on&&rows.some(row=>columns.filter((col,i)=>col.type==='check'&&row.cells[i]).length>1)){
            toggle.checked=false;
            alert('Clear extra checks in each row before switching to one check per row.');return;
          }
          f.single=on;changed();
        });
        single.append(toggle,el('span','',caption));side.append(single);
      }
    }
    render();settings.append(side);
    host.append(settings);
  }
  function editSeparator(line,f,controls,all,index,moveTo,changed){
    line.classList.add('docs-separator-design');
    const settings=el('div','docs-separator-settings');
    const current=separatorStyle(f);
    let sample=showSeparator(f);
    function refresh(){
      const next=showSeparator(f);
      sample.replaceWith(next);sample=next;changed();
    }
    const style=selector(separatorStyles,current.style,'Separator style',v=>{f.style=v;refresh();});
    const color=input('color',current.color,'Separator color',v=>{f.color=v;refresh();});
    color.title='Separator color';
    const position=selector({0:'Below title'},0,'Separator position',v=>moveTo(Number(v)));
    position.title='Separator position';
    function positions(){
      position.length=1;
      for(const other of all){
        if(other===f)continue;
        const name=other.type==='separator'?'separator':other.label?.trim()||types[other.type]||'field';
        position.add(new Option('After '+name,position.length));
      }
      position.value=String(index);
    }
    positions();
    // Labels may have changed since this row was drawn.
    position.addEventListener('focus',positions);
    settings.append(position,style,color);
    line.append(el('span','','Separator'),settings,controls,sample);
  }
  function design(parent,data,changed){
    const bar=el('div','docs-inline docs-add-fields');
    const fields=el('div','docs-fields');
    parent.append(bar,fields);
    function focusSeparator(index){
      const line=fields.children[index];
      line.scrollIntoView({block:'center'});
      line.querySelector('select').focus({preventScroll:true});
    }
    for(const [type,name] of Object.entries(types)){
      bar.append(button('+ '+name,()=>{
        const defaults={choice:['Yes','No'],checks:['First item','Second item']};
        const item=type==='separator'?newSeparator(data.template):field(name,type,defaults[type]);
        if(type==='table')item.columns=[column('Entry'),column('Done','check'),column('Notes','notes')];
        if(type==='matrix')Object.assign(item,{rows:['First row','Second row'],single:true,
          columns:['Yes','Not yet','N/A'].map(label=>column(label,'check'))});
        data.fields.push(item);
        changed();render();
        if(type==='separator')focusSeparator(data.fields.length-1);
        else fields.lastChild.querySelector('input').select();
      },type==='table'?'docs-add-table':''));
    }
    function render(){
      fields.replaceChildren();
      data.fields.forEach((f,i)=>{
        const line=el('div','docs-field-design');
        const controls=el('div','docs-inline');
        const moveTo=index=>{
          data.fields.splice(i,1);
          data.fields.splice(index,0,f);
          changed();render();
          if(f.type==='separator')focusSeparator(index);
        };
        const up=button('↑',()=>moveTo(i-1)),down=button('↓',()=>moveTo(i+1));
        up.disabled=i===0;down.disabled=i===data.fields.length-1;
        up.setAttribute('aria-label','Move field up');down.setAttribute('aria-label','Move field down');
        controls.append(up,down,button('Remove',()=>{
          if(data.answers[f.id]&&!confirm('Remove this field and its responses?'))return;
          data.fields.splice(i,1);delete data.answers[f.id];changed();render();
        },'docs-quiet'));
        if(f.type==='separator'){
          editSeparator(line,f,controls,data.fields,i,moveTo,changed);
          fields.append(line);return;
        }
        const title=input('short',f.label,'Field label',v=>{f.label=v;changed();});
        title.maxLength=130;
        let kind=el('span','',f.type==='matrix'?'Named rows':types[f.type]||'Timed intervals');
        if(f.type in inputTypes){
          kind=selector(inputTypes,f.type,'Input type',next=>{
            if(hasValue(data.answers[f.id])&&!confirm('Changing this input will clear its answer. Continue?')){
              kind.value=f.type;return;
            }
            delete data.answers[f.id];f.type=next;
            if(next==='choice'&&!f.options.length)f.options=['Yes','No'];
            changed();render();
          });
        }
        line.append(kind,title,controls);
        if(f.type==='checks')editChecks(line,f,data.answers,changed);
        if(f.type==='table'||f.type==='matrix')editColumns(line,f,data.answers,changed);
        if(f.type==='choice'){
          const options=el('label','','Choices, separated by commas');
          const config=input('short',f.options.join(', '),'Field options',v=>{
            const entries=optionList(v);
            if(entries.length){f.options=entries;changed();}
          });
          config.onblur=()=>{config.value=f.options.join(', ');};
          if(data.answers[f.id]){
            config.disabled=true;
            options.textContent='To change these options, make a blank copy first.';
          }
          options.append(config);
          line.append(options);
        }
        fields.append(line);
      });
    }
    render();
  }
  window.TeacherTilesDocumentForms={templates,templateKey,blank,design,fill,entryData,entryWidths,separatorStyle,summarize,sampleLine};
})();
