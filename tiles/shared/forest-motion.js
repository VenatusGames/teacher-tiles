/* Photo motion for water and forest. Share one GPU surface and keep a 2D fallback. */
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
   uniform int scene;

   // Shallow waves speed up over the sand. The image supplies both the foam
   // texture and the tint so static and animated frames share one coastline.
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
    if(y<=.409||y>.70)return base;
    float wet=smoothstep(.409,.424,y)*(1.-smoothstep(.625,.694,y));
    float depth=clamp((y-.409)*5.,0.,1.);
    float swash=smoothstep(.512,.61,y)*wet;
    float incoming=time*.83+1.9*x+.84*foam(vec2(x*9.,time*.25));
    float lap=(.78*sin(incoming)+.22*sin(.632*time-2.4*x))*.011;
    float curl=foam(vec2(x*27.+time*.25,y*42.-time*.59))-.5;
    float ripple=foam(vec2(x*85.-time*.29,128.*y-time*1.27))-.5;
    float foamShift=swash*(lap+.006*curl+.002*ripple);
    vec2 sampleUV=uv+vec2(ripple*.00125,foamShift+wet*(curl*.004+ripple*.002));
    vec3 surface=texture2D(plate,sampleUV).rgb;
    float glint=smoothstep(.30,.49,ripple)*smoothstep(.0,.35,curl);
    float light=.084*curl+.096*ripple;
    return surface*(1.+wet*light)+vec3(.98,.99,1.)*glint*.38*depth*wet;
   }
   // Refract the photographed highlights in two crossing surface ripples.
   // The distortion fades into the open water well above the reef.
   vec3 reefSurface(){
    vec2 p=vec2(uv.x,1.-uv.y);
    float depth=1.-smoothstep(.025,.20,p.y);
    float swell=foam(p*vec2(13.,36.)+vec2(time*.45,-time*.28))-.5;
    float chop=foam(p*vec2(29.,67.)+vec2(-time*.73,time*.42)+swell*.6)-.5;
    vec2 offset=vec2(.009*chop+.006*swell,.014*swell+.008*chop);
    vec3 surface=texture2D(plate,uv+offset*depth).rgb;
    return surface*(1.+depth*(.15*swell+.08*chop));
   }
   void main(){
    vec3 color=texture2D(plate,uv).rgb;
    if(scene==2){
     color=reefSurface();
    }else if(scene==1){
     color=coastLight(color);
    }else{
     // Moving light through the canopy. Tree trunks and the distant moon stay still.
     float x=uv.x,y=uv.y;
     float light=foam(vec2(x*8.,y*6.)+vec2(time*.21,-time*.108))-.5;
     float g=clamp((color.g-color.r)*11.,0.,1.);
     float foliage=g*(1.-smoothstep(.64,.88,y));
     color*=1.+.38*light*foliage;
    }
    gl_FragColor=vec4(color,1.);
   }`]];
  const shaders=sources.map(([type,source])=>{const s=gl.createShader(gl[type]);gl.shaderSource(s,source);gl.compileShader(s);return s});
  if(shaders.some(s=>!gl.getShaderParameter(s,gl.COMPILE_STATUS)))return null;
  const program=gl.createProgram();shaders.forEach(s=>gl.attachShader(program,s));gl.linkProgram(program);shaders.forEach(s=>gl.deleteShader(s));if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const clock=gl.getUniformLocation(program,'time'),mode=gl.getUniformLocation(program,'scene');let image=null,lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  return {draw(next,t,theme){
    if(lost)return null;
    if(image!==next){
      image=next;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,next);
    }
    gl.uniform1f(clock,t);
    const reef=theme==='underwater-ocean';
    gl.uniform1i(mode,reef?2:theme==='beach'?1:0);
    gl.viewport(0,0,1600,900);
    if(reef){
      gl.enable(gl.SCISSOR_TEST);
      // Leave a sampling margin below the 184px crop at fractional board sizes.
      gl.scissor(0,900-192,1600,192);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(reef)gl.disable(gl.SCISSOR_TEST);
    return canvas;
  }};
 }
})();
