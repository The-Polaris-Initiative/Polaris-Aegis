// Original optical compositions. Analytic edge coverage and high-resolution rendering;
// no external textures or paid components. This is cinematic illustration, not simulation.
const vertex=`#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
uniform vec2 resolution,center;
uniform float time,birth,black,zoom,white,reveal;
uniform int variant;
uniform sampler2D lunarMap;
uniform float hasLunarMap;
out vec4 color;
const float PI=3.14159265359;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cover(float d){float aa=max(fwidth(d),.0006);return 1.-smoothstep(-aa,aa,d);}
float line(float d,float w){float aa=max(fwidth(d),.0004);return 1.-smoothstep(w,w+aa,abs(d));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float stars(vec2 uv){float result=0.;for(int i=0;i<2;i++){float k=float(i);vec2 p=uv*vec2(180.,108.)*(1.+k*.73),cell=floor(p);float seed=hash(cell+17.*k);vec2 at=vec2(hash(cell+4.2),hash(cell+9.7));float d=length((fract(p)-at)*vec2(1.67,1.));result+=exp(-d*d*950.)*step(.991,seed)*(.12+seed*.19);}return result;}
float stellar(vec2 p){
 float r=length(p),a=atan(p.y,p.x),ignite=smoothstep(.38,.78,birth);
 float radius=mix(.53,.115,smoothstep(0.,.83,birth));
 float formation=0.;for(int i=0;i<5;i++){float fi=float(i),rr=radius*(1.+fi*.13),dist=r-rr-.016*sin(a*3.+fi+time*.35);float visibility=.32+.68*pow(.5+.5*sin(a*2.+fi*1.9),3.);formation+=exp(-abs(dist)*(95.+fi*16.))*visibility*.14;}
 formation*=1.-smoothstep(.55,.98,birth);
 float n=noise(p*165.+vec2(time*.07,0.));
 // A compact overexposed emitter has no drawn contour. Its photosphere dissolves into light.
 float core=exp(-pow(r/.067,4.2))*(2.8+.24*n);
 float corona=exp(-r*27.)*.88+exp(-r*8.)*.065+exp(-r*3.2)*.004;
 float plume=exp(-r*11.)*pow(.5+.5*cos(a*5.+sin(a*3.)*.6+r*13.),9.)*.07;
 vec2 plane=rot(.21)*p;float orbit=length(vec2(plane.x,plane.y/.17));
 float dust=smoothstep(.10,.18,orbit)*(1.-smoothstep(.38,.67,orbit))*exp(-orbit*2.4);
 dust*=.035+.05*noise(vec2(orbit*12.,atan(plane.y/.17,plane.x)*4.-time*.1));
 vec2 pole=rot(-.23)*p;float jets=exp(-abs(pole.x)*150.)*exp(-abs(pole.y)*9.)*smoothstep(.06,.12,abs(pole.y))*.095;
 float horizontal=exp(-abs(p.y)*220.)*exp(-abs(p.x)*5.)*.065;
 float shellRadius=max(0.,birth-.52)*3.5;
 float shell=exp(-abs(r-shellRadius)*95.)*(1.-smoothstep(.68,.96,birth))*smoothstep(.52,.6,birth)*.12;
 return (formation+(core+corona+plume+dust+jets+horizontal)*ignite+shell)*smoothstep(0.,.16,birth);
}
float singularity(vec2 p){
 p=rot(-.065)*p;float r=length(p),horizon=.215;
 float x=p.x,y=p.y,edge=sqrt(max(0.,1.-x*x/(1.05*1.05)));
 float diskRadius=length(vec2(x,y/.16));
 float annulus=smoothstep(.235,.34,diskRadius)*(1.-smoothstep(.64,1.16,diskRadius));
 float azimuth=atan(y/.16,x);
 float density=.48+.31*noise(vec2(azimuth*2.3-time*.12,diskRadius*9.))+.13*noise(vec2(azimuth*6.1-time*.19,diskRadius*22.));
 float disk=annulus*exp(-diskRadius*1.15)*density*(.30+.7*(1.-smoothstep(-.85,.85,x)));
 float upper=sqrt(max(0.,.31*.31-x*x));
 float farDistance=(y-upper)/.020;
 float farArc=exp(-farDistance*farDistance)*(1.-smoothstep(.27,.31,abs(x)))*(.24+.20*edge)*(.65+.35*noise(vec2(x*17.,time*.08)));
 float nearDistance=(y+upper*.56)/.012;
 float nearArc=exp(-nearDistance*nearDistance)*(1.-smoothstep(.26,.30,abs(x)))*.085;
 float angle=atan(y,x),beaming=.35+.65*pow(.5+.5*cos(angle-2.5),3.);
 float ring=exp(-abs(r-.224)*180.)*(.075+.14*beaming);
 float bloom=exp(-abs(r-.24)*25.)*.018+exp(-abs(y)*27.)*exp(-abs(x)*1.8)*.014;
 float outside=1.-cover(r-horizon);
 return ((disk+farArc+nearArc)*outside+ring+bloom*outside);
}
float lunar(vec2 p){
 vec2 m=p-vec2(-.015,-.10+(1.-smoothstep(.05,.95,birth))*.40);float radius=.44;
 float r=length(m),mask=cover(r-radius),z=sqrt(max(0.,1.-dot(m/radius,m/radius)));
 vec3 normal=vec3(m/radius,z),sun=normalize(vec3(-.72,.68,.16));
 float diffuse=max(0.,dot(normal,sun));
 vec2 surface=vec2(atan(normal.x,max(normal.z,.01)),asin(clamp(normal.y,-1.,1.)));
 float relief=0.;for(int i=0;i<3;i++){float scale=15.+float(i)*19.;vec2 grid=surface*scale,cell=floor(grid),f=fract(grid);vec2 c=vec2(hash(cell+4.),hash(cell+9.));float d=length(f-c),cr=.08+hash(cell+3.)*.17,lipDistance=(d-cr)/.035;float crater=exp(-lipDistance*lipDistance)*.06-exp(-d*d/(cr*cr))*.05;relief+=crater*(.8-float(i)*.2);}
 float grain=(noise(surface*280.)-.5)*.018;
 vec2 textureUV=vec2(surface.x/(2.*PI)+.53,surface.y/PI+.5);
 vec3 albedo=texture(lunarMap,textureUV).rgb;
 float mineral=dot(albedo,vec3(.299,.587,.114));
 float rock=mix(clamp(.15+relief+grain,.035,.25),mineral*.44,hasLunarMap)*(.12+diffuse*2.6);
 float limb=exp(-abs(r-radius)*240.)*pow(max(0.,dot(normal.xy,normalize(sun.xy))),5.)*.28;
 float atmosphere=exp(-abs(r-radius)*40.)*.012*smoothstep(-.18,.3,m.y);
 float latitude=0.;vec2 chart=rot(-.27)*p;
 for(int i=0;i<3;i++){float k=float(i),arc=length(vec2(chart.x/(.61+k*.085),chart.y/(.31+k*.065)));latitude+=line(arc-1.,.0016)*(.021+k*.005)*smoothstep(-.2,.3,chart.y)*(1.-smoothstep(.48,.85,abs(chart.x)));}
 float meridian=line(length(vec2(chart.x/.24,chart.y/.64))-1.,.002)*.018;
 float sweep=smoothstep(-PI,PI,atan(chart.y,chart.x));
 float chartReveal=smoothstep(sweep,sweep+.12,birth);
 return (rock*mask+limb+atmosphere)*smoothstep(0.,.5,birth)+(latitude+meridian)*chartReveal;
}
float aperture(vec2 p){
 float r=length(p),a=atan(p.y,p.x),open=smoothstep(.05,.95,birth);
 float outer=.47,inner=mix(.08,.34,open)*(1.-black*.45);
 float bevel=cover(r-outer)*(1.-cover(r-inner));
 float reflection=pow(.5+.5*cos(a-2.3),16.)*.8+pow(.5+.5*cos(a+.55),25.)*.22;
 float brushed=.93+.07*sin(r*min(1600.,1.5/max(fwidth(r),.0001))+sin(a*5.)*.6);
 float body=(.035+reflection*.42)*brushed;
 float lip=line(r-outer,.0012)*(.06+reflection*.9)+line(r-inner,.001)*(.11+reflection*.5);
 float groove=line(r-.423,.001)*.06+line(r-.437,.0007)*.12+line(r-.453,.0005)*.035;
 float blade=abs(sin(a*4.+(1.-open)*1.4));
 float seam=pow(1.-blade,100.)*.018*step(inner,r)*step(r,.416);
 float edgeGlow=exp(-abs(r-inner)*60.)*(.016+.035*reflection);
 float interference=(.5+.5*sin(r*470.+a*.5-time*.08))*exp(-abs(r-.50)*80.)*.022;
 float eclipse=exp(-abs(length(p-vec2(.016,.012))-.327)*170.)*.14*(1.-black);
 float exposure=smoothstep(-.15,.55,open-(a+PI)/(2.*PI)*.18)*smoothstep(0.,.18,birth);
 return ((body+groove+seam)*bevel+lip+edgeGlow+interference+eclipse)*exposure;
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;float aspect=resolution.x/resolution.y;
 vec2 q=(uv-center)*vec2(aspect,1.)*2.,p=q/max(zoom,.001);
 float light=.0035;
 if(variant==0){light+=stellar(p)*(1.-smoothstep(0.,.25,black))+singularity(p)*smoothstep(.02,.65,black);light+=stars(uv)*(1.-smoothstep(1.,5.,zoom))*.65;}
 if(variant==1){light+=lunar(p)*1.8*(1.-black*.55);light+=stars(uv)*.30*(1.-white);float horizon=exp(-abs(q.y+black*.28)*100.);light+=horizon*black*.035;}
 if(variant==2){light+=aperture(p)*1.9;}
 float radius=length(q),angle=atan(q.y,q.x);
 if(variant==0){float rays=pow(.5+.5*sin(angle*83.+sin(angle*7.)*2.),22.)*.09;float tunnel=exp(-radius/(.03+white*1.8))*(1.+rays);light=mix(light,tunnel*2.,white);}
 if(variant==1){float dawn=exp(-abs(q.y+1.-white*2.)*8.)*.8;light+=dawn*white;}
 if(variant==2){float iris=exp(-abs(radius-(.02+white*1.4))*70.);light+=iris*.32*white;}
 light=mix(light,12.,smoothstep(.5,1.,white));
 light=1.-exp(-max(light,0.)*1.4);
 if(variant==1){vec2 lunarCenter=p-vec2(-.015,-.10+(1.-smoothstep(.05,.95,birth))*.40);float moonMask=cover(length(lunarCenter)-.44)*smoothstep(0.,.4,birth);light=mix(.965-light*.55,.035+light*.87,moonMask);light=mix(light,.965,smoothstep(.45,1.,white));}
 light+=(hash(gl_FragCoord.xy)-.5)*.0018;
 float alpha=1.;
 if(reveal>0.){
  if(variant==1){float edge=mix(-.16,1.16,reveal);alpha=smoothstep(edge-.09,edge+.09,uv.y);}
  else{float radiusMetric=radius;if(variant==2)radiusMetric*=1.+.025*cos(angle*8.+reveal*.4);float edge=reveal*(length(vec2(aspect,1.))+.45);alpha=smoothstep(edge-.15,edge+.05,radiusMetric);}
  light=mix(.965,light,alpha);
 }
 color=vec4(vec3(clamp(light,0.,1.)),alpha);
}`;

/** @param {HTMLCanvasElement} canvas @param {{variant?: 'initiative'|'atlas'|'aegis'}} options */
export function createUniverse(canvas,options={}){
 const variant=options.variant||'initiative';canvas.dataset.variant=variant;
 let gl;try{gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'high-performance'});}catch{}
 if(!gl)return fallback(canvas,variant);
 let program,buffer,vs,fs,texture,image,lastState,lost=false,disposed=false;
 const contextLost=event=>{event.preventDefault();lost=true;canvas.dataset.renderer='context-lost';canvas.parentElement?.setAttribute('data-scene-fallback',variant);};
 try{
  const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Scene compilation failed');return shader;};
  vs=compile(gl.VERTEX_SHADER,vertex);fs=compile(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Scene linking failed');gl.useProgram(program);
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const uniforms=Object.fromEntries(['resolution','center','time','birth','black','zoom','white','reveal','variant','lunarMap','hasLunarMap'].map(key=>[key,gl.getUniformLocation(program,key)]));gl.uniform1i(uniforms.variant,{initiative:0,atlas:1,aegis:2}[variant]);
  texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(uniforms.lunarMap,0);gl.uniform1f(uniforms.hasLunarMap,0);
  canvas.dataset.renderer='webgl2';canvas.addEventListener('webglcontextlost',contextLost);let lastWidth=0,lastHeight=0;
  const renderer={render(state){lastState=state;if(lost||disposed)return;const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const scale=Math.min(devicePixelRatio||1,1.7,Math.sqrt(2300000/(rect.width*rect.height)));const w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale));if(w!==lastWidth||h!==lastHeight){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);lastWidth=w;lastHeight=h;}gl.uniform2f(uniforms.resolution,w,h);gl.uniform2f(uniforms.center,state.center[0],1-state.center[1]);for(const key of ['time','birth','black','zoom','white','reveal'])gl.uniform1f(uniforms[key],state[key]||0);gl.drawArrays(gl.TRIANGLES,0,6);},dispose(){if(disposed)return;disposed=true;if(image){image.onload=null;image.onerror=null;}canvas.removeEventListener('webglcontextlost',contextLost);gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);}};
  if(variant==='atlas'){image=new Image();image.onload=()=>{if(disposed||lost)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.uniform1f(uniforms.hasLunarMap,1);canvas.dataset.texture='nasa-lroc';if(lastState)renderer.render(lastState);};image.onerror=()=>{canvas.dataset.texture='procedural-fallback';};image.src='/assets/space/lunar-albedo-2k.jpg';}
  return renderer;
 }catch{canvas.dataset.renderer='unavailable';canvas.parentElement?.setAttribute('data-scene-fallback',variant);console.warn('Entrance graphics unavailable; using the static optical fallback.');return {render(){},dispose(){if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}};}
}
function fallback(canvas,variant){
 let ctx;try{ctx=canvas.getContext('2d');}catch{}
 canvas.dataset.renderer='canvas2d';
 return {render(s){if(!ctx)return;const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5),w=rect.width,h=rect.height;canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);const x=w*s.center[0],y=h*s.center[1],radius=h*(variant==='initiative'?.09:.23)*(s.zoom||1);ctx.clearRect(0,0,w,h);ctx.fillStyle=variant==='atlas'?'#f7f7f3':'#080808';ctx.fillRect(0,0,w,h);ctx.globalAlpha=s.birth;
 if(variant==='initiative'){const g=ctx.createRadialGradient(x,y,radius*.25,x,y,radius*3);g.addColorStop(0,s.black>.5?'#090909':'#ffffff');g.addColorStop(.15,s.black>.5?'#090909':'#eeeeee');g.addColorStop(.22,'#787878');g.addColorStop(.32,'#181818');g.addColorStop(1,'#080808');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}else{ctx.lineWidth=variant==='aegis'?radius*.16:1.1;ctx.strokeStyle=variant==='aegis'?'#777777':'#747474';ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#0b0b0b';ctx.beginPath();ctx.arc(x,y,radius*.90,0,Math.PI*2);ctx.fill();if(variant==='atlas'){ctx.strokeStyle='#3c3c3c';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(x,y,radius*1.35,radius*.73,-.3,Math.PI,Math.PI*2);ctx.stroke();}}
 ctx.globalAlpha=1;if(s.white){ctx.fillStyle=`rgba(247,247,244,${s.white})`;ctx.fillRect(0,0,w,h);}if(s.reveal){ctx.globalCompositeOperation='destination-out';if(variant==='atlas')ctx.fillRect(0,h*(1-s.reveal),w,h*s.reveal);else{ctx.beginPath();ctx.arc(x,y,s.reveal*Math.hypot(w,h)*1.4,0,Math.PI*2);ctx.fill();}ctx.globalCompositeOperation='source-over';}},dispose(){}};
}
