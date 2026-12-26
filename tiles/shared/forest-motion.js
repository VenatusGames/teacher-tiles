/* Photo motion for the coast and forest. Share one GPU surface and keep a 2D fallback. */
(()=>{'use strict';
 let renderer;
 window.TeacherTilesForestMotion=()=>{
  if(renderer===undefined)renderer=createRenderer();
  return renderer;
 };
 function createRenderer(){
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)return null;
  const sources=[['VERTEX_SHADER','attribute vec2 a;varying vec2 uv;void main(){uv=(a+1.)*.5;gl_Position=vec4(a,0.,1.);}'],['FRAGMENT_SHADER',`
   #ifdef GL_FRAGMENT_PRECISION_HIGH
   precision highp float;
   #else
   precision mediump float;
   #endif
   varying vec2 uv;
   uniform sampler2D plate;
   uniform float time;
   uniform bool coast;

   // Project the undulations of the sea surface into the sun's reflection.
   // The coast itself is stationary. A thin new layer of foamy water runs up the wet sand.
   float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float foam(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
   }
   vec3 coastLight(vec3 base){
    float x=uv.x,y=1.-uv.y;
    if(y<=.277||y>.82)return base;
    float depth=clamp((y-.277)*2.,0.,1.);
    float offshore=smoothstep(.277,.294,y)*(1.-smoothstep(.71,.759,y));
    float d=log(1.+depth*4.);
    float a=sin(d*27.-time*1.9+sin(x*21.+time*.76)*.42);
    float b=sin(d*72.-time*2.8+x*5.+sin(x*52.-time*.55)*.59);
    float c=sin(y*408.-time*3.3+x*19.+sin(x*128.+time)*2.);
    float wave=a*.58+b*.27+c*.15;
    vec3 water=base*(1.+wave*.115*offshore);
    float reflection=1.-smoothstep(.0,.055+.29*depth,abs(x-.73));
    float shimmer=pow(max(0.,.48+.27*b+.25*c),9.)*reflection;
    water+=offshore*(vec3(.88,.84,.65)*shimmer*.53+vec3(.22,.38,.36)*smoothstep(.69,.97,wave)*depth*.33);
    if(y<.71)return water;
    float phase=time*.72+x*2.3+sin(x*15.+time*.29)*.27;
    float advance=.5+.5*sin(phase);
    float front=.763+.027*advance+.0032*sin(x*19.+time*.5)+.0025*sin(x*43.-time*.65);
    float edge=front-y;
    if(edge<-.008)return water;
    vec2 p=vec2(x*116.,edge*192.);
    float lace=foam(p+time*.26)*.6+foam(p*2.9-time*.38)*.4;
    edge+=(lace-.5)*.013;
    float weight=smoothstep(-.001,.001,edge)*smoothstep(.721,.77,y);
    float crest=(1.-smoothstep(.0,.034,edge))*(.24+.75*smoothstep(.24,.72,lace));
    vec3 wash=mix(base,vec3(.36,.74,.71),.19+.14*advance);
    return mix(water,mix(wash,vec3(1.,.99,.96),crest),weight);
   }
   void main(){
    vec3 color=texture2D(plate,uv).rgb;
    if(coast){
     color=coastLight(color);
    }else{
     // Moving light through the canopy. Tree trunks and the distant moon stay still.
     float x=uv.x,y=uv.y;
     float light=sin(12.*x+8.*y+time*.42+sin(23.*x-time*.17)*1.4);
     float g=clamp((color.g-color.r)*11.,0.,1.);
     float foliage=g*(1.-smoothstep(.64,.88,y));
     color*=1.+(.13*light+.045*sin(37.*y+time*.79+41.*x))*foliage;
    }
    gl_FragColor=vec4(color,1.);
   }`]];
  const shaders=sources.map(([type,source])=>{const s=gl.createShader(gl[type]);gl.shaderSource(s,source);gl.compileShader(s);return s});
  if(shaders.some(s=>!gl.getShaderParameter(s,gl.COMPILE_STATUS)))return null;
  const program=gl.createProgram();shaders.forEach(s=>gl.attachShader(program,s));gl.linkProgram(program);shaders.forEach(s=>gl.deleteShader(s));if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const clock=gl.getUniformLocation(program,'time'),mode=gl.getUniformLocation(program,'coast');let image=null,lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  return {draw(next,t,theme){
    if(lost)return null;
    if(image!==next){
      image=next;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,next);
    }
    gl.uniform1f(clock,t);
    gl.uniform1i(mode,theme==='beach'?1:0);
    gl.viewport(0,0,1600,900);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    return canvas;
  }};
 }
})();
