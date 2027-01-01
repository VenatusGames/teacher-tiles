const SHAPES_TILE_DATA=[
  {id:'circle',name:'Circle',path:'M44 100 A76 76 0 0 1 196 100 A76 76 0 0 1 44 100 Z',sides:'0',vertices:'0',family:'Curved shape',fact:'A circle is perfectly round. Every point on its edge is the same distance from its center.'},
  {id:'square',name:'Square',path:'M48 28 H192 V172 H48 Z',sides:'4',vertices:'4',family:'Quadrilateral',fact:'A square has four equal sides and four right angles. Opposite sides are parallel.'},
  {id:'star',name:'Star',path:'M120 14 L145 70 L206 75 L159 115 L176 177 L120 143 L64 177 L81 115 L34 75 L95 70 Z',sides:'10',vertices:'10',family:'Concave polygon',fact:'This five-point star has ten straight sides and ten vertices: five outer points and five inner corners.'},
  {id:'triangle',name:'Triangle',path:'M120 22 L218 174 H22 Z',sides:'3',vertices:'3',family:'Triangle',fact:'Every triangle has three straight sides, three vertices, and interior angles that add to 180°.'},
  {id:'oval',name:'Oval',path:'M20 100 A100 58 0 0 1 220 100 A100 58 0 0 1 20 100 Z',sides:'0',vertices:'0',family:'Curved shape',fact:'An oval is a closed curved shape that is longer in one direction. It has no straight sides or vertices.'},
  {id:'diamond',name:'Diamond',path:'M120 16 L222 100 L120 184 L18 100 Z',sides:'4',vertices:'4',family:'Rhombus',fact:'A diamond, or rhombus, has four equal sides. Its opposite sides are parallel and opposite angles are equal.'},
  {id:'hexagon',name:'Hexagon',path:'M72 18 H168 L216 100 L168 182 H72 L24 100 Z',sides:'6',vertices:'6',family:'Polygon',fact:'A hexagon has six straight sides and six vertices. A regular hexagon has six equal sides and angles.'},
  {id:'rectangle',name:'Rectangle',path:'M24 52 H216 V148 H24 Z',sides:'4',vertices:'4',family:'Quadrilateral',fact:'A rectangle has four right angles. Its opposite sides are equal in length and parallel.'},
  {id:'pentagon',name:'Pentagon',path:'M120 14 L210 80 L176 186 H64 L30 80 Z',sides:'5',vertices:'5',family:'Polygon',fact:'A pentagon has five straight sides and five vertices. A regular pentagon has five equal sides.'},
  {id:'octagon',name:'Octagon',path:'M70 14 H170 L226 70 V130 L170 186 H70 L14 130 V70 Z',sides:'8',vertices:'8',family:'Polygon',fact:'An octagon has eight straight sides and eight vertices. Stop signs are shaped like regular octagons.'}
];

function setupShapes(m){
  const picker=m.querySelector('.shapes-picker');
  const path=m.querySelector('.shapes-path');
  const visual=m.querySelector('.shapes-visual');
  const title=m.querySelector('.shapes-title');
  const index=m.querySelector('.shapes-index');
  const name=m.querySelector('.shapes-name');
  const sides=m.querySelector('.shapes-sides');
  const vertices=m.querySelector('.shapes-vertices');
  const family=m.querySelector('.shapes-family');
  const fact=m.querySelector('.shapes-fact');
  const svgNs='http://www.w3.org/2000/svg';

  const setShape=(shapeId,{animate=true}={})=>{
    const shape=SHAPES_TILE_DATA.find(item=>item.id===shapeId)||SHAPES_TILE_DATA[0];
    m.dataset.shape=shape.id;
    path.setAttribute('d',shape.path);
    visual.setAttribute('aria-label',shape.name);
    title.textContent=shape.name;
    name.textContent=shape.name;
    index.textContent=`${SHAPES_TILE_DATA.indexOf(shape)+1} / ${SHAPES_TILE_DATA.length}`;
    sides.textContent=shape.sides;
    vertices.textContent=shape.vertices;
    family.textContent=shape.family;
    fact.textContent=shape.fact;
    picker.querySelectorAll('[data-shape-choice]').forEach(button=>{
      const active=button.dataset.shapeChoice===shape.id;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    if(animate&&visual.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)visual.animate([
      {opacity:.55,transform:'scale(.94) translateY(4px)'},
      {opacity:1,transform:'scale(1.015) translateY(0)',offset:.72},
      {opacity:1,transform:'scale(1) translateY(0)'}
    ],{duration:330,easing:'cubic-bezier(.2,.85,.25,1)'});
  };

  SHAPES_TILE_DATA.forEach(shape=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='shapes-choice';
    button.dataset.shapeChoice=shape.id;
    button.setAttribute('aria-label',`Show ${shape.name}`);
    const icon=document.createElementNS(svgNs,'svg');
    icon.setAttribute('viewBox','0 0 240 200');
    icon.setAttribute('aria-hidden','true');
    const iconPath=document.createElementNS(svgNs,'path');
    iconPath.setAttribute('d',shape.path);
    icon.appendChild(iconPath);
    const label=document.createElement('span');
    label.textContent=shape.name;
    button.append(icon,label);
    button.addEventListener('click',()=>setShape(shape.id));
    picker.appendChild(button);
  });

  m.querySelector('.shapes-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.shapes-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.shapes-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m.querySelector('.shapes-color').addEventListener('click',()=>cycleData(m,'shapeColor',['blue','green','amber','rose','purple','teal']));

  setShape(m.dataset.shape,{animate:false});
  m._boardGetState=()=>({shape:m.dataset.shape||'circle'});
  m._boardSetState=state=>setShape(state?.shape||m.dataset.shape,{animate:false});
}
