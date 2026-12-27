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
    intervention: ['Intervention Log','Monitor a support plan over time','violet'],
    iep: ['IEP Builder','Coming Soon','violet','soon'],
    plan504: ['504 Builder','Coming Soon','blue','soon'],
    walkthrough: ['Observation Checklist','Record participation and levels of support','blue','quick'],
    snapshot: ['ABC Snapshot','Mark the context, behavior and response for one event','amber','quick'],
    week: ['Weekly Tracker','Check off classroom routines by day','teal','quick'],
    review: ['FBA Checklist','Organize information for a team review','rose','quick']
  };
  const types = {short:'Short answer',notes:'Paragraph',date:'Date',time:'Time',number:'Number',
    choice:'Dropdown',check:'Checkbox',checks:'Checklist',matrix:'Checkbox grid',table:'Repeating log',section:'Section heading'};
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
    const checks=(label,...items)=>add(label,'checks',items);
    const matrix=(label,rows,columns,single=false)=>fields.push({...field(label,'matrix',columns),rows,single});
    const notes=(...labels)=>labels.forEach(label=>add(label,'notes'));
    const log=()=>add('Observed Events','table',['Time / setting','Before (antecedent)','Observed behavior','After (consequence)','Duration / count']);
    if(template==='custom'){
      add('Name');add('Date','date');add('Notes','notes');
    }else{
      add('Student reference');add('Observer');
      add(template==='week'?'Week of':'Date','date');add('Setting / activity');
      if(template!=='intervention'&&templates[template]?.[3]!=='quick'){
        add('Start','time');add('End','time');
      }
    }
    if(template==='walkthrough'){
      matrix('Participation & Independence',[
        'Gets materials ready','Follows directions','Starts the task','Stays with the activity',
        'Participates in discussion','Asks for help when needed','Works with classmates',
        'Finishes the task','Moves to the next activity'
      ],['Independent','With support','Not yet','N/A'],true);
      checks('Supports Used','Visual cue','Verbal prompt','Modeled example','Break','Peer support','Choice of task');
    }
    if(template==='week'){
      matrix('Daily Routines',[
        'Unpack and settle in','Check the daily schedule','Begin morning work','Follow group directions',
        'Complete independent work','Return materials','Record assignments','Pack up for dismissal'
      ],['Mon','Tue','Wed','Thu','Fri']);
      checks('End of Week','Review with student','Share progress','Adjust supports','Continue next week');
    }
    if(template==='snapshot'){
      add('Event time','time');add('Duration');
      checks('Before the Event','New task presented','Change of activity','Independent work','Peer interaction','Waiting','Other or unclear');
      checks('Observed Behavior','Left seat','Called out','Pushed materials away','Put head down','Requested help','Other');
      checks('After the Event','Adult responded','Peer responded','Task changed','Break taken','Returned to activity','Other or unclear');
    }
    if(template==='review'){
      checks('Prepare for Review','Purpose clarified','Team roles identified','Local procedures reviewed','Consent status verified');
      checks('Collect Evidence','Observable behavior defined','Baseline recorded','Student perspective gathered','Family perspective gathered',
        'Staff input gathered','Direct observations collected','Multiple settings considered','Existing supports reviewed');
      checks('Plan Next Steps','Patterns reviewed','Hypothesis discussed','Replacement skill identified','Supports selected',
        'Progress measure selected','Review date agreed');
    }
    if(templates[template]?.[3]==='quick')notes('Notes');
    if(template==='observation'){
      add('Observation Purpose','choice',['Routine classroom observation','Intervention follow-up','Evaluation team observation','Other']);
      add('Grade / subject');
      checks('Instructional Context','Whole group','Small group','Independent work','Partner activity');
      notes('Specific skill or area of difficulty','Task, instruction and available supports');
      add('Observation Record','table',['Time','What happened','Student response','Academic performance']);
      notes('How behavior related to learning','Strengths and effective supports','Follow-up and team review');
    }
    if(template==='abc'||template==='fba'){
      checks('Observed Context','Instruction','Independent work','Transition','Unstructured time');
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
      checks('Supports Provided','Modeling','Guided practice','Visual support','Feedback');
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
  function checkGrid(host,f,answers,changed){
    const {wrap,body}=tableFrame(['',...f.options],'docs-matrix');
    const marks=answers[f.id]??=[];
    f.rows.forEach((name,i)=>{
      const row=body.insertRow(),title=el('th','',name);
      title.scope='row';row.append(title);
      f.options.forEach((column,j)=>{
        const cell=row.insertCell();
        const label=el('label');
        const box=input('check',marks[i]?.[j],name+' · '+column,on=>{
          if(f.single&&on){
            marks[i]=[];
            for(const other of row.querySelectorAll('input'))other.checked=other===box;
          }
          (marks[i]??=[])[j]=on;
          changed();
        });
        label.append(box);cell.append(label);
      });
    });
    host.append(wrap);
  }
  function logGrid(host,f,answers,changed){
    const rows=answers[f.id]??=[];
    const {wrap,body}=tableFrame(['#',...f.options,''],'docs-log');
    function render(){
      body.replaceChildren();
      rows.forEach((row,i)=>{
        const tr=body.insertRow();
        tr.insertCell().textContent=i+1;
        f.options.forEach((label,j)=>{
          const cell=input('notes',row[j],label,v=>{row[j]=v;changed();});
          cell.rows=1;tr.insertCell().append(cell);
        });
        const remove=button('×',()=>{
          if(row.some(Boolean)&&!confirm('Remove this entry?'))return;
          rows.splice(i,1);changed();render();
        },'docs-quiet');
        remove.setAttribute('aria-label','Remove entry '+(i+1));
        tr.insertCell().append(remove);
      });
    }
    if(!rows.length)rows.push([]);
    render();
    host.append(wrap,button('+ Add Entry',()=>{
      rows.push([]);changed();render();body.lastChild.querySelector('textarea')?.focus();
    },'docs-quiet'));
  }
  function fill(parent,data,changed){
    const cleanups=[];
    const {answers}=data;
    for(const f of data.fields){
      const {type,id,label}=f;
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
        else if(type==='matrix')checkGrid(group,f,answers,changed);
        else logGrid(group,f,answers,changed);
      }else{
        const text=el('label','',label);
        const field=input(type,answers[id],label,value=>{answers[id]=value;changed();});
        if(type==='choice'){
          field.add(new Option('Choose…',''));
          for(const option of f.options)field.add(new Option(option,option));
          field.value=answers[id]||'';
        }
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

  // Edit row and column labels in place. Removing a label also moves any
  // existing marks with their rows so they cannot shift onto a different item.
  function editChecks(host,f,answers,changed){
    const matrix=f.type==='matrix';
    const marks=answers[f.id]??=[];
    const settings=el('div','docs-check-design');
    function list(key,name){
      const values=f[key],columns=matrix&&key==='options';
      const side=el('div');
      function render(){
        side.replaceChildren(el('b','',name));
        values.forEach((text,i)=>{
          const line=el('div','docs-inline');
          const label=input('short',text,name+' '+(i+1),v=>{values[i]=v;changed();});
          label.maxLength=columns?45:130;
          const remove=button('×',()=>{
            const used=columns?marks.some(row=>row?.[i]):matrix?marks[i]?.some(Boolean):marks[i];
            if(used&&!confirm('Remove this label and its check marks?'))return;
            values.splice(i,1);
            if(columns)marks.forEach(row=>row?.splice(i,1));
            else marks.splice(i,1);
            changed();render();
          },'docs-quiet');
          remove.setAttribute('aria-label','Remove '+name.toLowerCase()+' '+(i+1));
          remove.disabled=values.length<=1;
          line.append(label,remove);side.append(line);
        });
        if(!columns||values.length<7)side.append(button('+ Add '+name,()=>{
          values.push(name+' '+(values.length+1));changed();render();
          side.querySelectorAll('input')[values.length-1].select();
        },'docs-quiet'));
      }
      render();settings.append(side);
    }
    list(matrix?'rows':'options',matrix?'Row':'Item');
    if(matrix){
      list('options','Column');
      const single=el('label','docs-single');
      const caption='One check per row';
      const toggle=input('check',f.single,caption,on=>{
        if(on&&marks.some(row=>row?.filter(Boolean).length>1)){
          toggle.checked=false;
          alert('Clear extra checks in each row before switching to one check per row.');return;
        }
        f.single=on;changed();
      });
      single.append(toggle,el('span','',caption));settings.append(single);
    }
    host.append(settings);
  }
  function design(parent,data,changed){
    const bar=el('div','docs-inline docs-add-fields');
    const fields=el('div','docs-fields');
    parent.append(bar,fields);
    for(const [type,name] of Object.entries(types)){
      bar.append(button('+ '+name,()=>{
        const defaults={choice:['Yes','No'],table:['Date','Activity','Notes'],checks:['First item','Second item'],matrix:['Yes','Not yet','N/A']};
        const item=field(name,type,defaults[type]);
        if(type==='matrix')Object.assign(item,{rows:['First row','Second row'],single:true});
        data.fields.push(item);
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
        if(f.type==='checks'||f.type==='matrix')editChecks(line,f,data.answers,changed);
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
  window.TeacherTilesDocumentForms={templates,blank,design,fill,summarize,sampleLine};
})();
