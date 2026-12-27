(() => {
  'use strict';
  // Teacher-facing working templates. Each saved form owns its own field definitions.
  const templates = {
    document: ['Blank Document','Start with a blank page','blue'],
    sheet: ['Spreadsheet','Cells, tables and formulas','green'],
    custom: ['Custom Form','Build your own fields','violet'],
    observation: ['Observation','Classroom evidence and next steps','blue'],
    abc: ['ABC Log','Record events before and after a behavior','amber'],
    fba: ['FBA Worksheet','Prepare a team review of behavior','rose'],
    boss: ['BOSS-Style','Track engagement in 15-second intervals','teal'],
    intervention: ['Intervention Log','Monitor a support plan over time','violet']
  };
  const types = {short:'Short answer',notes:'Paragraph',date:'Date',time:'Time',number:'Number',
    choice:'Dropdown',check:'Checkbox',table:'Repeating log',section:'Section heading'};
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
  function blank(template){
    const fields=[];
    const add=(...args)=>fields.push(field(...args));
    const section=title=>add(title,'section');
    const notes=(...labels)=>labels.forEach(label=>add(label,'notes'));
    const log=()=>add('Observed Events','table',['Time / setting','Before (antecedent)','Observed behavior','After (consequence)','Duration / count']);
    if(template==='custom'){
      add('Name');add('Date','date');add('Notes','notes');
    }else{
      add('Student reference');add('Observer');
      add('Date','date');add('Setting / activity');
      if(template!=='intervention'){
        add('Start','time');add('End','time');
      }
    }
    if(template==='observation'){
      section('Observation Focus');
      add('Purpose','choice',['Routine classroom observation','Intervention follow-up','Evaluation team observation','Other']);
      add('Grade / subject');
      notes('Specific skill or area of difficulty','Task, instruction and available supports');
      add('Observation Record','table',['Time','What happened','Student response','Academic performance']);
      notes('How behavior related to learning','Strengths and effective supports','Follow-up and team review');
    }
    if(template==='abc'||template==='fba'){
      section('Behavior & Context');
      notes('Observable description and examples','When and where the behavior occurs or is absent');
      if(template==='fba'){
        add('Reason for assessment');add('Team / roles');
        add('Evaluation and consent review','choice',['Check with the team','Consent documented separately','Team confirmed consent is not required for this use']);
        add('Review date','date');
        notes('Student and family perspectives','Staff interviews, records and other evidence','Baseline frequency, duration or intensity');
      }
      log();
      notes('Patterns across settings and times');
      if(template==='fba'){
        section('Hypothesis & Support');
        notes('Possible function and supporting evidence','Alternative explanations and missing data',
          'Adjustments to prevent difficulties','Replacement skill, teaching and reinforcement',
          'Response plan and implementation checks','How progress will be measured');
        add('Responsible team member');add('Next review','date');
      }
    }
    if(template==='boss'){
      add('Instructional format');add('Comparison group');
      add('Engagement Sampling','intervals');
      notes('Context, limitations and follow-up');
    }
    if(template==='intervention'){
      notes('Goal and baseline','Support strategy and frequency');
      add('Intervention Sessions','table',['Date','Support provided','Minutes','Response / progress','Fidelity notes']);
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
  function fill(parent,data,changed){
    const cleanups=[];
    for(const f of data.fields){
      const {type,id,label}=f;
      if(type==='section'){parent.append(el('h3','docs-section',label));continue;}
      const group=el('div','docs-field docs-field-'+type);
      parent.append(group);
      if(type==='intervals'||type==='table'){
        group.append(el('h3','docs-section',label));
        const rows=data.answers[id]??=[];
        if(type==='intervals'){
          const host=el('div','docs-tracker');
          group.append(host);
          cleanups.push(tracker(host,rows,changed));
        }else{
          const table=el('div','docs-log');
          group.append(table);
          function render(){
            table.replaceChildren();
            rows.forEach((row,i)=>{
              const entry=el('div','docs-entry');
              entry.append(el('b','','#'+(i+1)));
              f.options.forEach((label,j)=>{
                const cell=el('label','',label);
                cell.append(input('notes',row[j],label,v=>{row[j]=v;changed();}));
                entry.append(cell);
              });
              const remove=button('×',()=>{
                if(row.some(Boolean)&&!confirm('Remove this entry?'))return;
                rows.splice(i,1);changed();render();
              },'docs-quiet');
              remove.setAttribute('aria-label','Remove entry '+(i+1));
              entry.append(remove);
              table.append(entry);
            });
          }
          if(!rows.length)rows.push([]);
          render();
          group.append(button('+ Add Entry',()=>{rows.push([]);changed();render();table.lastChild.querySelector('textarea')?.focus();}));
        }
      }else{
        const text=el('label','',label);
        const field=input(type,data.answers[id],label,value=>{data.answers[id]=value;changed();});
        if(type==='choice'){
          field.add(new Option('Choose…',''));
          for(const option of f.options)field.add(new Option(option,option));
          field.value=data.answers[id]||'';
        }
        text.append(field);group.append(text);
      }
    }
    return ()=>cleanups.forEach(stop=>stop());
  }
  function design(parent,data,changed){
    const bar=el('div','docs-inline docs-add-fields');
    const fields=el('div','docs-fields');
    parent.append(bar,fields);
    for(const [type,name] of Object.entries(types)){
      bar.append(button('+ '+name,()=>{
        const options=type==='choice'?['Yes','No']:type==='table'?['Date','Activity','Notes']:[];
        data.fields.push(field(name,type,options));
        changed();render();
        fields.lastChild.querySelector('input').select();
      }));
    }
    function render(){
      fields.replaceChildren();
      data.fields.forEach((f,i)=>{
        const line=el('div','docs-field-design');
        const controls=el('div','docs-inline');
        const move=step=>{
          data.fields.splice(i,1);
          data.fields.splice(i+step,0,f);
          changed();render();
        };
        const up=button('↑',()=>move(-1)),down=button('↓',()=>move(1));
        up.disabled=i===0;down.disabled=i===data.fields.length-1;
        up.setAttribute('aria-label','Move field up');down.setAttribute('aria-label','Move field down');
        controls.append(up,down,button('Remove',()=>{
          if(data.answers[f.id]&&!confirm('Remove this field and its responses?'))return;
          data.fields.splice(i,1);delete data.answers[f.id];changed();render();
        },'docs-quiet'));
        const title=input('short',f.label,'Field label',v=>{f.label=v;changed();});
        title.maxLength=130;
        line.append(el('span','',types[f.type]||'Timed intervals'),title,controls);
        if(f.type==='table'||f.type==='choice'){
          const options=el('label','',f.type==='choice'?'Choices, separated by commas':'Column names, separated by commas');
          const config=input('short',f.options.join(', '),'Field options',v=>{
            const entries=v.split(',').map(x=>x.trim()).filter(Boolean).slice(0,10);
            f.options=entries.length?entries:(f.type==='table'?['Notes']:['Yes','No']);
            changed();
          });
          config.onblur=()=>{config.value=f.options.join(', ');};
          if(f.type==='table'?data.answers[f.id]?.some(row=>row.some(Boolean)):data.answers[f.id]){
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
  function printFields(data,host){
    for(const f of data.fields){
      host.append(el('h3','',f.label));
      const answer=data.answers[f.id];
      if(f.type==='intervals'){
        host.append(sampleSummary(answer||[]));
        (answer||[]).forEach((row,i)=>host.append(el('p','',sampleLine(row,i))));
      }else if(f.type==='table'){
        for(const row of answer||[[]]){
          const block=el('div','docs-print-row');
          f.options.forEach((col,i)=>block.append(el('p','',col+' — '+(row[i]||'________________'))));
          host.append(block);
        }
      }else if(f.type!=='section'){
        host.append(el('p','',f.type==='check'?(answer?'☑':'☐'):(answer||'___________________________________________')));
      }
    }
  }
  window.TeacherTilesDocumentForms={templates,blank,design,fill,printFields};
})();
