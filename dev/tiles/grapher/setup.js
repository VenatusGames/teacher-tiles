function setupGrapher(m){
  const svg=m.querySelector('.grapher-svg');
  const equationInput=m.querySelector('.grapher-equation');
  const graphButton=m.querySelector('.grapher-graph-equation');
  const pointX=m.querySelector('.grapher-point-x');
  const pointY=m.querySelector('.grapher-point-y');
  const addPointButton=m.querySelector('.grapher-add-point');
  const clearPoints=m.querySelector('.grapher-clear-points');
  const coordinateReadout=m.querySelector('.grapher-coordinate-readout');
  const xminInput=m.querySelector('.grapher-xmin');
  const xmaxInput=m.querySelector('.grapher-xmax');
  const yminInput=m.querySelector('.grapher-ymin');
  const ymaxInput=m.querySelector('.grapher-ymax');
  const applyRange=m.querySelector('.grapher-apply-range');
  const error=m.querySelector('.grapher-error');

  let range={xmin:-10,xmax:10,ymin:-10,ymax:10};
  let points=[];
  let equation='x';

  const W=700,H=480,pad=34;
  const mapX=x=>pad+(x-range.xmin)/(range.xmax-range.xmin)*(W-pad*2);
  const mapY=y=>H-pad-(y-range.ymin)/(range.ymax-range.ymin)*(H-pad*2);
  const unmapX=px=>range.xmin+(px-pad)/(W-pad*2)*(range.xmax-range.xmin);
  const unmapY=py=>range.ymin+(H-pad-py)/(H-pad*2)*(range.ymax-range.ymin);

  const niceStep=span=>{
    const raw=span/10;
    const power=Math.pow(10,Math.floor(Math.log10(raw)));
    const normalized=raw/power;
    const nice=normalized<=1?1:normalized<=2?2:normalized<=5?5:10;
    return nice*power;
  };

  const compileEquation=raw=>{
    const source=String(raw||'').trim().toLowerCase().replace(/^y\s*=\s*/,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
    const invalid=()=>{throw Error('Use x, numbers, arithmetic, and functions such as sin(x).')};
    if(!source || source.length>320)invalid();
    const tokens=source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|\*\*|[^\s]/g)||[];
    const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,log:Math.log,ln:Math.log,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round};
    let index=0;
    function atom(){
      const token=tokens[index++];
      if(token==='x')return x=>x;
      if(token==='pi')return ()=>Math.PI;
      if(token==='e')return ()=>Math.E;
      if(token && /^[.\d]/.test(token))return ()=>Number(token);
      const fn=Object.hasOwn(functions,token)?functions[token]:null;
      if(token!=='(' && (!fn || tokens[index++]!=='('))invalid();
      const argument=sum();
      if(tokens[index++]!==')')invalid();
      return fn?x=>fn(argument(x)):argument;
    }
    function unary(){
      if(tokens[index]==='-'){index++;const value=unary();return x=>-value(x);}
      if(tokens[index]==='+'){index++;return unary();}
      const base=atom();
      if(['^','**'].includes(tokens[index])){index++;const exponent=unary();return x=>base(x)**exponent(x);}
      return base;
    }
    function product(){
      let lhs=unary();
      while(['*','/'].includes(tokens[index])){const op=tokens[index++],a=lhs,b=unary();lhs=op==='*'?x=>a(x)*b(x):x=>a(x)/b(x);}
      return lhs;
    }
    function sum(){
      let lhs=product();
      while(['+','-'].includes(tokens[index])){const op=tokens[index++],a=lhs,b=product();lhs=op==='+'?x=>a(x)+b(x):x=>a(x)-b(x);}
      return lhs;
    }
    const evaluate=sum();
    if(index!==tokens.length)invalid();
    return evaluate;
  };

  const makeSvg=(tag,attrs={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));
    return el;
  };

  // Point edits leave the plotted function and the other points in place.
  function drawPoint(point,added=false){
    const x=mapX(point.x),y=mapY(point.y);
    const group=makeSvg('g',{class:'grapher-point',tabindex:'0',role:'button'});
    const circle=makeSvg('circle',{cx:x,cy:y,r:7});
    const flip=x>W-120;
    const label=makeSvg('text',{x:x+(flip?-11:11),y:y<pad+10?y+18:y-11,'text-anchor':flip?'end':'start'});
    label.textContent=`(${Number(point.x.toFixed(2))}, ${Number(point.y.toFixed(2))})`;
    group.setAttribute('aria-label','Remove point '+label.textContent);
    group.append(circle,label);
    if(added)group.classList.add('math-plot-new');
    const remove=event=>{
      event.stopPropagation();
      const index=points.indexOf(point);
      if(index<0)return;
      points.splice(index,1);
      group.remove();
      const last=points.at(-1);
      coordinateReadout.textContent=last?`Last point: (${Number(last.x.toFixed(2))}, ${Number(last.y.toFixed(2))})`:'Click the plane to place points';
    };
    group.addEventListener('click',remove);
    group.addEventListener('keydown',event=>{
      if(['Enter',' ','Delete','Backspace'].includes(event.key)){event.preventDefault();remove(event)}
    });
    svg.appendChild(group);
  }

  const render=()=>{
    svg.replaceChildren();

    const plot=makeSvg('rect',{x:pad,y:pad,width:W-pad*2,height:H-pad*2,class:'grapher-plot-bg'});
    svg.appendChild(plot);

    const xStep=niceStep(range.xmax-range.xmin);
    const yStep=niceStep(range.ymax-range.ymin);

    const firstX=Math.ceil(range.xmin/xStep)*xStep;
    for(let x=firstX;x<=range.xmax+1e-9;x+=xStep){
      const px=mapX(x);
      const line=makeSvg('line',{x1:px,x2:px,y1:pad,y2:H-pad,class:Math.abs(x)<1e-9?'grapher-axis':'grapher-grid-line'});
      svg.appendChild(line);
      const label=makeSvg('text',{x:px,y:Math.min(H-pad+20,Math.max(pad+14,mapY(0)+18)),class:'grapher-axis-label','text-anchor':'middle'});
      label.textContent=Number(x.toFixed(6)).toString();
      svg.appendChild(label);
    }

    const firstY=Math.ceil(range.ymin/yStep)*yStep;
    for(let y=firstY;y<=range.ymax+1e-9;y+=yStep){
      const py=mapY(y);
      const line=makeSvg('line',{x1:pad,x2:W-pad,y1:py,y2:py,class:Math.abs(y)<1e-9?'grapher-axis':'grapher-grid-line'});
      svg.appendChild(line);
      if(Math.abs(y)>1e-9){
        const label=makeSvg('text',{x:Math.min(W-pad-4,Math.max(pad+4,mapX(0)+7)),y:py-5,class:'grapher-axis-label'});
        label.textContent=Number(y.toFixed(6)).toString();
        svg.appendChild(label);
      }
    }

    try{
      const fn=compileEquation(equation);
      let d='';
      let drawing=false;

      for(let px=pad;px<=W-pad;px+=2){
        const x=unmapX(px);
        let y;
        try{y=fn(x)}catch{y=NaN}

        if(Number.isFinite(y)&&y>=range.ymin-(range.ymax-range.ymin)*.2&&y<=range.ymax+(range.ymax-range.ymin)*.2){
          const py=mapY(y);
          d+=`${drawing?'L':'M'}${px.toFixed(2)},${py.toFixed(2)}`;
          drawing=true;
        }else{
          drawing=false;
        }
      }

      if(d){
        const path=makeSvg('path',{d,class:'grapher-function'});
        svg.appendChild(path);
      }
      error.textContent='';
    }catch(err){
      error.textContent=err.message||'Could not graph that equation.';
    }

    points.forEach(point=>drawPoint(point));

    svg.setAttribute('aria-label',`Coordinate plane from x ${range.xmin} to ${range.xmax} and y ${range.ymin} to ${range.ymax}.`);
  };

  const addPoint=(x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    if(x<range.xmin||x>range.xmax||y<range.ymin||y>range.ymax){
      error.textContent='That point is outside the current graph range.';
      return;
    }
    points.push({x,y});
    coordinateReadout.textContent=`Last point: (${Number(x.toFixed(2))}, ${Number(y.toFixed(2))})`;
    error.textContent='';
    drawPoint(points.at(-1),true);
  };

  svg.addEventListener('click',event=>{
    if(event.target.closest?.('.grapher-point'))return;
    // Account for the SVG letterboxing as the controls expand or collapse.
    const matrix=svg.getScreenCTM();if(!matrix)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const px=point.x,py=point.y;
    if(px<pad||px>W-pad||py<pad||py>H-pad)return;
    addPoint(unmapX(px),unmapY(py));
  });

  addPointButton.addEventListener('click',()=>addPoint(Number(pointX.value),Number(pointY.value)));
  clearPoints.addEventListener('click',()=>{
    points=[];
    coordinateReadout.textContent='Click the plane to place points';
    svg.querySelectorAll('.grapher-point').forEach(node=>node.remove());
  });

  const graphEquation=()=>{
    equation=equationInput.value.trim()||'x';
    render();
  };
  graphButton.addEventListener('click',graphEquation);
  equationInput.addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();graphEquation();}
  });

  applyRange.addEventListener('click',()=>{
    const next={
      xmin:Number(xminInput.value),xmax:Number(xmaxInput.value),
      ymin:Number(yminInput.value),ymax:Number(ymaxInput.value)
    };
    if(!Object.values(next).every(Number.isFinite)||next.xmin>=next.xmax||next.ymin>=next.ymax){
      error.textContent='Use valid minimum and maximum values.';
      return;
    }
    range=next;
    points=points.filter(p=>p.x>=range.xmin&&p.x<=range.xmax&&p.y>=range.ymin&&p.y<=range.ymax);
    error.textContent='';
    render();
  });

  m.querySelector('.grapher-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.grapher-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.grapher-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({range:{...range},points:points.map(point=>({...point})),equation});
  m._boardSetState=state=>{
    if(!state)return;
    if(state.range&&['xmin','xmax','ymin','ymax'].every(key=>Number.isFinite(Number(state.range[key])))){
      range={xmin:Number(state.range.xmin),xmax:Number(state.range.xmax),ymin:Number(state.range.ymin),ymax:Number(state.range.ymax)};
      xminInput.value=String(range.xmin);xmaxInput.value=String(range.xmax);yminInput.value=String(range.ymin);ymaxInput.value=String(range.ymax);
    }
    points=Array.isArray(state.points)?state.points.filter(point=>Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y))).map(point=>({x:Number(point.x),y:Number(point.y)})):[];
    equation=typeof state.equation==='string'?state.equation:'x';
    equationInput.value=equation;
    render();
  };

  render();
}
