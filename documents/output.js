(() => {
  'use strict';
  // A single page layout feeds the on-screen preview, browser print and PDF.
  // Units are points on US Letter paper. Only the PDF button loads jsPDF.
  const width=612,height=792,left=39,right=width-left,span=right-left,bottom=740;
  const ink='#1c3048',muted='#51657b',line='#cad5e2',pale='#f5f8fc';
  const accents={blue:'#285fb2',amber:'#945912',teal:'#116c72',rose:'#a63f56',violet:'#6347ac'};
  const measure=document.createElement('canvas').getContext('2d');
  const forms=window.TeacherTilesDocumentForms;
  const font=(size,bold)=>(bold?'bold ':'')+size+'px Arial, sans-serif';
  function wrap(value,max,size,bold=false){
    measure.font=font(size,bold);
    // Leave room for small differences between Arial and PDF Helvetica.
    const fits=s=>measure.measureText(s).width<=max-2;
    const chunks=[];
    for(const paragraph of String(value??'').split(/\r?\n/)){
      let row='';
      for(const word of paragraph.trim().split(/\s+/)){
        const next=row?row+' '+word:word;
        if(fits(next)){row=next;continue;}
        if(row)chunks.push(row);
        row='';
        if(fits(word)){row=word;continue;}
        for(const char of word){
          if(!fits(row+char)){chunks.push(row);row='';}
          row+=char;
        }
      }
      chunks.push(row);
    }
    return chunks;
  }
  function layout({title,body}){
    const {fields,answers}=body;
    const template=forms.templateKey(body.template);
    const [, ,theme]=forms.templates[template]||forms.templates.custom;
    const accent=accents[theme]||accents.blue;
    const dense=['observation','fba','boss'].includes(template);
    const pages=[];
    let ops,y;
    const rect=(x,y,w,h,fill,stroke)=>ops.push({op:'rect',x,y,w,h,fill,stroke});
    const rule=(x,y,x2,y2,color=line,weight=.65,dash,round=false)=>ops.push({op:'rule',x,y,x2,y2,color,weight,dash,round});
    const text=(value,x,y,size=10,bold=false,color=ink,center=false)=>{
      if(value!==''&&value!=null)ops.push({op:'text',value:String(value),x,y,size,bold,color,center});
    };
    function box(x,y,on){
      rect(x,y,10,10,on?accent:'#ffffff',on?accent:'#8ea0b5');
      if(on){
        rule(x+2,y+5,x+4.3,y+7.3,'#ffffff',1.3);
        rule(x+4.3,y+7.3,x+8.3,y+2.4,'#ffffff',1.3);
      }
    }
    function lines(list,x,base,size=10,bold=false,color=ink,step=13,center=false){
      list.forEach((s,i)=>text(s,x,base+i*step,size,bold,color,center));
    }
    function begin(){
      ops=[];pages.push(ops);
      const first=pages.length===1;
      const label=wrap(title.trim()||'Untitled Form',span,first?21:13,true);
      y=first?53:46;
      lines(label,left,y,first?21:13,true,ink,first?24:16);
      y+=(label.length-1)*(first?24:16)+19;
    }
    // Defer the line until we know whether the next block fits on this page.
    let pendingSeparator;
    function ensure(h){
      if(y+h+(pendingSeparator?18:0)>bottom)begin();
      if(pendingSeparator){
        separator(pendingSeparator);
        pendingSeparator=null;
      }
    }
    function separator(f){
      const {style,color}=forms.separatorStyle(f);
      const mid=y+7;
      if(style==='double'){
        rule(left,mid-1.5,right,mid-1.5,color,1);
        rule(left,mid+1.5,right,mid+1.5,color,1);
      }else if(style==='dotted')rule(left+1,mid,right-1,mid,color,2,[.1,4.5],true);
      else if(style==='dashed')rule(left,mid,right,mid,color,1.4,[5,4]);
      else rule(left,mid,right,mid,color,style==='thick'?3:1);
      y+=18;
    }
    function section(label,after=33){
      const titleLines=wrap(label,span,12,true);
      const h=titleLines.length*15+(dense?8:12);
      ensure(h+after);
      lines(titleLines,left,y+13,12,true,ink,15);
      y+=h;
    }
    function pair(items){
      const w=(span-18)/2;
      const data=items.map(f=>({
        label:wrap(f.label,w,9,true),
        value:wrap(answers[f.id],w,11)
      }));
      const heads=Math.max(...data.map(d=>d.label.length));
      const count=Math.max(...data.map(d=>d.value.length));
      let start=0;
      do{
        ensure(heads*11+30);
        const length=Math.min(count-start,Math.floor((bottom-y-heads*11-15)/14));
        data.forEach(({label,value},index)=>{
          const x=left+index*(w+18);
          lines(label,x,y+9,9,true,muted,11);
          lines(value.slice(start,start+length),x,y+heads*11+14,11,false,ink,14);
          rule(x,y+heads*11+length*14+5,x+w,y+heads*11+length*14+5);
        });
        y+=heads*11+length*14+(dense?10:15);
        start+=length;
      }while(start<count);
    }
    function notes(f){
      const label=wrap(f.label,span,10,true);
      const value=wrap(answers[f.id],span,10.5);
      while(value.length<2)value.push('');
      let offset=0;
      const step=dense?17:20;
      while(offset<value.length){
        ensure(label.length*13+Math.min(3,value.length-offset)*step);
        lines(label,left,y+10,10,true,ink);y+=label.length*13;
        const count=Math.min(value.length-offset,Math.floor((bottom-y)/step));
        for(let i=0;i<count;i++){
          text(value[offset++],left,y+step-5,10.5);
          rule(left,y+step-2,right,y+step-2);
          y+=step;
        }
        y+=dense?4:9;
      }
    }
    function checks(labels,marks,heading){
      if(!labels.length)return;
      const w=(span-16)/2;
      const rows=[];
      for(let i=0;i<labels.length;i+=2){
        const group=labels.slice(i,i+2).map(s=>wrap(s,w-19,10));
        const h=Math.max(...group.map(row=>row.length))*13+(dense?6:9);
        rows.push({group,h,i});
      }
      // Keep short groups together. For long lists reserve the first four rows.
      const reserved=rows.slice(0,4).reduce((sum,row)=>sum+row.h,0);
      if(heading!==undefined)section(heading,reserved);
      else ensure(reserved);
      for(const {group,h,i} of rows){
        ensure(h);
        group.forEach((row,j)=>{
          const x=left+j*(w+16);
          box(x,y+2,!!marks[i+j]);
          lines(row,x+17,y+11);
        });
        y+=h;
      }
      y+=dense?3:6;
    }
    function cellValue(field,value){
      if(field.type==='check')return Boolean(value);
      if(field.type==='checks')return field.options.map((label,i)=>({label,on:Boolean(value?.[i])}));
      return value??'';
    }
    function cellLines(value,w,size,bold){
      if(typeof value==='boolean')return value;
      if(!Array.isArray(value))return wrap(value,w-12,size,bold);
      return value.flatMap(({label,on})=>wrap(label,w-26,size).map((part,i)=>({part,on:i===0?on:null})));
    }
    function listLine(item,x,base,size){
      if(item.on!==null)box(x,base-8,item.on);
      text(item.part,x+14,base,size);
    }
    function entryDetails(extras,index,name){
      for(const field of extras||[]){
        const value=cellLines(cellValue(field,field.value),span-8,10);
        const isCheck=typeof value==='boolean';
        const label=wrap((name||'Entry '+(index+1))+'  /  '+field.label,span-(isCheck?32:16),9,true);
        ensure(label.length*12+(isCheck?12:25));
        if(isCheck)box(left+8,y+3,value);
        lines(label,left+(isCheck?24:8),y+12,9,true,muted,12);
        y+=label.length*12+4;
        if(!isCheck)for(const part of value){
          ensure(15);
          if(typeof part==='string')text(part,left+8,y+10);
          else listLine(part,left+8,y+10,10);
          y+=15;
        }
        rule(left,y+1,right,y+1);y+=6;
      }
    }
    // Rows taller than the remaining space continue on another page with a
    // repeated header. No canvas clipping or hidden editor scrollbars in print.
    function grid(headers,rows,widths,{matrix=false,compact=false,flags=[],extras=[],heading}={}){
      const size=compact?8.5:9.5;
      const heads=headers.map((v,i)=>wrap(v,widths[i]-12,9,true));
      const hh=Math.max(...heads.map(h=>h.length))*11+13;
      if(hh>160){
        // A legacy log can contain arbitrarily long column names. Stack it
        // instead of repeatedly breaking pages to fit a header taller than a page.
        if(heading!==undefined)section(heading,55);
        rows.forEach((row,index)=>{
          headers.forEach((name,i)=>{
            ensure(55);
            for(const label of wrap(name,span,9,true)){ensure(14);text(label,left,y+9,9,true,muted);y+=13;}
            const cell=cellLines(row[i],span,10);
            if(typeof cell==='boolean'){ensure(17);box(left,y+2,cell);y+=17;}
            else for(const part of cell){
              ensure(18);
              if(typeof part==='string')text(part,left,y+11);
              else listLine(part,left,y+11,10);
              y+=17;
            }
            y+=4;
          });
          entryDetails(extras[index],index,matrix&&row[0]);
        });
        return;
      }
      function draw(cells,h,header=false,stripe=false,showMarks=true){
        let x=left;
        cells.forEach((cell,i)=>{
          const w=widths[i];
          rect(x,y,w,h,header?'#e9eff6':stripe?pale:'#ffffff',line);
          if(typeof cell==='boolean'){
            if(showMarks)box(x+(w-10)/2,y+(h-10)/2,cell);
          }else{
            const step=header?11:12;
            const center=header&&flags[i];
            const base=y+(h-cell.length*step)/2+9;
            if(typeof cell[0]==='object')cell.forEach((item,k)=>listLine(item,x+6,base+k*step,size));
            else lines(cell,x+(center?w/2:6),base,header?9:size,header||(matrix&&i===0),header?muted:ink,step,center);
          }
          x+=w;
        });
        y+=h;
      }
      const minHeight=matrix?27:compact?17:dense?36:42;
      const padding=compact?5:10;
      let needHeader=true;
      rows.forEach((row,i)=>{
        const cells=widths.map((w,j)=>cellLines(row[j],w,size,matrix&&j===0));
        const count=Math.max(1,...cells.map(c=>c.length||0));
        let offset=0;
        while(offset<count){
          const rowHeight=Math.max(minHeight,12*(count-offset)+padding);
          const desired=rowHeight+hh>bottom-150?minHeight:rowHeight;
          if(i===0&&offset===0&&heading!==undefined)section(heading,hh+desired);
          if(y+desired+(needHeader?hh:0)>bottom){begin();needHeader=true;}
          if(needHeader){draw(heads,hh,true);needHeader=false;}
          const length=Math.min(count-offset,Math.floor((bottom-y-padding)/12));
          draw(cells.map(c=>typeof c==='boolean'?c:c.slice(offset,offset+length)),Math.max(minHeight,12*length+padding),false,i%2,offset===0);
          offset+=length;
        }
        if(extras[i]?.length){
          const page=pages.length;
          entryDetails(extras[i],i,matrix&&row[0]);
          if(pages.length!==page)needHeader=true;
        }
      });
      y+=dense?8:13;
    }
    function entries(f){
      const {columns,rows}=forms.entryData(f,answers);
      if(!rows.length)return;
      const named=f.type==='matrix';
      // Keep wide custom tables legible on paper. Repeat row names or numbers
      // in each group of columns so responses can still be matched.
      for(let start=0;start<columns.length;start+=7){
        const part=columns.slice(start,start+7);
        const weights=forms.entryWidths(named,part);
        const total=weights.reduce((sum,w)=>sum+w,0);
        const widths=weights.map((weight,i)=>!i&&!named?25:weight*(named?span:span-25)/(named?total:total-weights[0]));
        const values=rows.map((row,i)=>[f.rows?.[i]??row.name??String(i+1),
          ...part.map((col,j)=>cellValue(col,row.cells[start+j]))]);
        grid([named?'Item':'#',...part.map(col=>col.label)],values,widths,{
          heading:f.label+(start?' (continued)':''),
          matrix:named,flags:[false,...part.map(col=>col.type==='check')],
          extras:start+part.length===columns.length?rows.map(row=>row.extras):[]
        });
      }
    }
    function intervals(field,rows){
      const summary=[false,true].map(peer=>{
        const d=forms.summarize(rows,peer);
        return [peer?'Peer':'Student',d.count,d.engaged,d.active,d.passive,d.off,...d.details];
      });
      if(rows.length){
        grid(['Group','Count','Engaged','Active','Passive','Off task','Motor','Verbal','Passive off task'],summary,[75,49,63,54,56,57,57,57,66],{compact:true});
        const peers=rows.filter((r,i)=>forms.isPeer(i)&&r.engagement);
        const direct=peers.filter(r=>r.instruction).length;
        ensure(21);
        text('Direct instruction on peer checks: '+direct+' of '+peers.length+'     /     Skipped: '+rows.filter(r=>!r.engagement).length,left,y+7,9,true,muted);y+=22;
      }
      const samples=rows.length?rows:Array(forms.totalSamples).fill(null);
      const entries=samples.map((r,i)=>[
        i+1,forms.sampleTarget(i),forms.sampleSeconds(r||field)+'s',r?(r.engagement||'Skipped'):'',
        r?.events.join(', ')||'',forms.isPeer(i)&&r?.engagement?(r.instruction?'Yes':'No'):''
      ]);
      grid(['#','Observe','Length','Engagement','Off-task behavior','Direct instruction'],entries,[32,65,55,102,176,104],{compact:true});
    }
    begin();
    const short=f=>['short','time','date','number'].includes(f?.type);
    for(let i=0;i<fields.length;i++){
      const f=fields[i],value=answers[f.id];
      if(short(f)){pair(short(fields[i+1])?[f,fields[++i]]:[f]);continue;}
      if(f.type==='separator'){
        if(pendingSeparator)ensure(0);
        pendingSeparator=f;
      }
      else if(f.type==='section')section(f.label,60);
      else if(f.type==='notes')notes(f);
      else if(f.type==='check'){
        const items=[f];
        while(fields[i+1]?.type==='check')items.push(fields[++i]);
        checks(items.map(item=>item.label),items.map(item=>answers[item.id]));
      }else if(f.type==='checks'||f.type==='choice'){
        checks(f.options,f.type==='choice'?f.options.map(s=>s===value):value||[],f.label);
      }else if(f.type==='matrix'||f.type==='table'){
        entries(f);
      }else if(f.type==='intervals'){
        section(f.label,90);
        intervals(f,value||[]);
      }
    }
    if(pendingSeparator)ensure(0);
    pages.forEach((page,i)=>{
      ops=page;rule(left,752,right,752);
      text(templatesLabel(template),left,767,8.5,true,muted);
      text((i+1)+' / '+pages.length,right-13,767,9,true,muted,true);
    });
    return pages;
  }
  function templatesLabel(key){
    return key==='boss'?'BOSS-style observation':(forms.templates[key]?.[0]||'Form');
  }
  const SVG='http://www.w3.org/2000/svg';
  function svgNode(name,attrs){
    const node=document.createElementNS(SVG,name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  }
  function render(pages,host){
    host.replaceChildren();
    pages.forEach((ops,index)=>{
      const page=svgNode('svg',{viewBox:'0 0 '+width+' '+height,class:'docs-page','aria-label':'Page '+(index+1)+' of '+pages.length});
      for(const item of ops){
        const {x,y,w,h,fill,stroke,op,color,weight,x2,y2,size,bold,center,value}=item;
        if(op==='rect')page.append(svgNode('rect',{x,y,width:w,height:h,fill,stroke:stroke||'none','stroke-width':.65}));
        if(op==='rule'){
          const line=svgNode('line',{x1:x,y1:y,x2,y2,stroke:color,'stroke-width':weight});
          if(item.dash)line.setAttribute('stroke-dasharray',item.dash.join(' '));
          if(item.round)line.setAttribute('stroke-linecap','round');
          page.append(line);
        }
        if(op==='text'){
          const label=svgNode('text',{x,y,fill:color,'font-size':size,'font-weight':bold?'bold':'normal','text-anchor':center?'middle':'start','font-family':'Arial, sans-serif'});
          label.textContent=value;
          page.append(label);
        }
      }
      host.append(page);
    });
  }
  let loading;
  function loadPDF(){
    if(window.jspdf?.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='presentations/vendor/jspdf-4.2.1.umd.min.js';
      script.onload=()=>window.jspdf?.jsPDF?resolve(window.jspdf.jsPDF):reject();
      script.onerror=reject;
      document.head.append(script);
    }).catch(()=>{loading=null;throw Error('The PDF library could not load. Try again or use Print.');});
    return loading;
  }
  // The built-in PDF font covers Western text. Paint other scripts with the
  // browser font fallback so student references are never silently mangled.
  function drawLabel(pdf,item){
    const {value,x,y,size,bold,color,center}=item;
    if(/^[\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/.test(value)){
      pdf.setFont('helvetica',bold?'bold':'normal');
      pdf.setFontSize(size);pdf.setTextColor(color);
      pdf.text(value,x,y,{align:center?'center':'left'});
    }else{
      measure.font=font(size,bold);
      const w=Math.ceil(measure.measureText(value).width)+4,h=size*2;
      const canvas=document.createElement('canvas');
      canvas.width=w*4;canvas.height=h*4;
      const ctx=canvas.getContext('2d');
      ctx.scale(4,4);ctx.fillStyle=color;ctx.font=measure.font;
      ctx.fillText(value,2,size*1.3);
      pdf.addImage(canvas,'PNG',x-(center?w/2:2),y-size*1.3,w,h);
    }
  }
  async function download(file,stillOpen){
    const PDF=await loadPDF();
    if(!stillOpen())return;
    const pdf=new PDF({unit:'pt',format:'letter',compress:true,putOnlyUsedFonts:true});
    layout(file).forEach((ops,index)=>{
      if(index)pdf.addPage();
      for(const item of ops){
        const {x,y,w,h,fill,stroke,op,color,weight,x2,y2}=item;
        if(op==='rect'){
          pdf.setFillColor(fill);
          if(stroke){pdf.setLineWidth(.65);pdf.setDrawColor(stroke);}
          pdf.rect(x,y,w,h,stroke?'FD':'F');
        }
        if(op==='rule'){
          pdf.setLineWidth(weight);pdf.setDrawColor(color);
          if(item.dash)pdf.setLineDashPattern(item.dash,0);
          if(item.round)pdf.setLineCap('round');
          pdf.line(x,y,x2,y2);
          if(item.round)pdf.setLineCap('butt');
          if(item.dash)pdf.setLineDashPattern([],0);
        }
        if(op==='text')drawLabel(pdf,item);
      }
    });
    const title=file.title.replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').trim()||'Form';
    pdf.save(title+'.pdf');
  }
  window.TeacherTilesFormOutput={layout,render,download};
})();
