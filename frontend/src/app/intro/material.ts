// All numbers in world space are metres. _surface is a packed sRGB triple and finish ID.
export const vertexShader = `
attribute vec4 _surface;
uniform float t;
varying vec3 w,n;
varying vec4 surface;
varying float range;
void main(){
 surface=_surface;
 w=(modelMatrix*vec4(position,1.)).xyz;
 n=normalize(mat3(modelMatrix)*normal);
 float k=surface.w*255.;
 if(w.z>1.5&&((k>1.5&&k<3.5)||abs(k-9.)<.5)){
   float f=.016*pow(max(0.,1.7-w.y),1.55);
   w.x+=f*sin(w.y*5.+w.z*2.+t*2.);
   w.z+=f*cos(w.y*3.+t*1.6+w.x*4.);
 }
 vec4 v=viewMatrix*vec4(w,1.);
 range=-v.z;
 gl_Position=projectionMatrix*v;
}`;

export const fragmentShader = `
varying vec3 w,n;
varying vec4 surface;
varying float range;
uniform float focus,t;
float sat(float a){return clamp(a,0.,1.);}
float pulse(float x,float width){return 1.-smoothstep(0.,width,abs(x));}
float noise(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711056,.00583715))));}
float diffuse(vec3 dir,vec3 N){return sat(.14+.86*dot(dir,N));}
float spec(vec3 L,vec3 V,vec3 N,float power){
 return pow(sat(dot(N,normalize(L+V))),power);
}
void main(){
 int kind=int(surface.a*255.+.5);
 vec3 c=surface.rgb;
 vec3 V=normalize(cameraPosition-w);
 vec3 N=normalize(n);
 if(dot(N,V)<0.)N=-N;
 float rim=pow(1.-sat(dot(N,V)),3.);
 float x=abs(w.x);
 float z=mod(w.z-1.15,2.3)-1.15;
 float side=sign(w.x);
 vec3 lamp=vec3(1.31*side-w.x,2.45-w.y,-z+.24);
 vec3 task=vec3(-.286,1.32,.255)-w;
 float close=1.-smoothstep(1.4,2.55,w.z);
 float cone=smoothstep(.26,.87,normalize(lamp).y);
 float pool=cone/(.41+.31*dot(lamp,lamp));
 float key=1./(.62+2.3*dot(task,task));
 vec3 L=normalize(mix(lamp,task,close));
 vec3 gold=vec3(1.,.788,.537);
 vec3 cold=vec3(.54,.665,.84);
 vec3 back=normalize(vec3(.6,1.,-.49));
 float power=mix(pool*.88,key*.93,close);
 vec3 E=vec3(.14,.125,.148)+gold*power*diffuse(L,N)*1.27;
 E+=cold*diffuse(normalize(vec3(-side*.8,.38,.61)),N)*.46;
 E+=gold*diffuse(back,N)*(.32+close*.15);
 E+=vec3(.48,.2,.09)*rim;
 float s=spec(L,V,N,44.)*power;
 float silk=0.;
 if(kind==2||kind==3||kind==9||kind==12){
  vec2 uv=vec2(w.x+side*w.z*.55,w.y)*vec2(67.,71.);
  float weave=sin(uv.y*8.)*sin(uv.x*9.);
  if(abs(w.y-.894)<.0003&&w.z<.7){
   float hand=exp(-pow(abs(x-.108)/.064,2.)-pow(abs(w.z-.302)/.101,2.));
   float foot=exp(-dot(w.xz-vec2(0.,.317),w.xz-vec2(0.,.317))*2220.);
   c*=.76-.49*hand-.56*foot;
   // Gold bobbin thread advances through the eye and leaves individual stitches.
   float seam=pulse(w.x+.00042*sin(630.*w.z),.0017);
   float stitched=seam*smoothstep(.319,.324,w.z)*(.72+.28*sin(565.*(w.z-.013*t)));
   c=mix(c,vec3(1.,.72,.29),stitched);
   uv=vec2(w.x,w.z-.015*sin(t*3.3))*165.;
   weave=sin(uv.y*9.)*sin(uv.x*9.);
  }
  float fade=1.-smoothstep(.23,.98,length(fwidth(uv)));
  if(kind!=12){
   silk=.26*pow(sat(1.-abs(dot(normalize(V+L),N)-.89)),9.)*power+rim*.21;
   vec2 d=vec2(uv.x,uv.y)*.76;
   float distanceToDiamond=abs(fract((d.x+d.y)*.5)-.5)+abs(fract((d.x-d.y)*.5)-.5);
   float gem=pulse(distanceToDiamond-.5,.058)+pulse(distanceToDiamond,.235);
   float band=.36+.64*abs(cos(uv.y*2.35));
   float leaf=pulse(length((fract(d*.26)-.5)*vec2(1.46,.87))-.17,.048);
   float embroidery=kind==9?max(gem,band*.84):kind==3?gem*.48+leaf*.69:0.;
   c=mix(c,vec3(.99,.705,.315),sat(embroidery)*(.21+.79*fade));
   silk+=.25*gem*fade*step(.1,embroidery);
  }
  c*=1.+weave*.095*fade;
 }
 if(kind==6){
  c*=.66+.14*cos(w.y*5.)+.08*sin(120.*w.x+42.*w.z);
  if(w.z< -1.65)c*=.77+.25*sin(w.x*29.);
 }
 if(kind==8){
  c*=.75+.09*sin(w.z*164.+3.*sin(10.*w.x))+noise(floor(w.xz*vec2(43.,498.)))*.16;
  c*=.42+.58*smoothstep(.04,.34,length(w.xz-vec2(.2,.216)));
 }
 if(kind==5){
   float fingers=1.-smoothstep(.901,.927,w.y);
   E*=1.-.36*fingers;
   c=mix(c,vec3(.43,.19,.105),.27);
   E+=vec3(.16,.047,.026)*(1.-diffuse(L,N));
   E*=.72+.28*smoothstep(.88,.995,w.y);
   if(w.y>1.3)E*=.72+.18*sin(w.x*20.);
   if(w.y<1.)E*=.75+.22*smoothstep(.895,.942,w.y);
 }
 if(kind==11)c*=.7+.3*noise(floor(vec2(w.x*650.+w.y*60.,w.z*216.)));
 vec3 col=c*(E+silk*gold)+s*.13*gold;
 if(kind==1||kind==7){
  vec3 R=reflect(-V,N);
  float stripe=pow(abs(sin(R.y*5.+R.x*1.6)),16.);
  float sheen=.09+.34*stripe+.12*R.y+.29*rim;
  float glints=spec(L,V,N,75.)*1.16+spec(back,V,N,62.)*.72;
  col=kind==1?c*(E*.64+.19+sheen)+gold*glints:c*E+vec3(.91,.83,.75)*(.5*sheen+glints);
 }
 if(kind==10){
  float shine=exp(-4.*abs(x-1.11))*exp(-2.*z*z);
  float shadow=length(vec2(w.x-.1,w.z)*vec2(.89,1.82));
  col=vec3(.092,.058,.052)+gold*(.09*pool+shine*.38+.092*key);
  col*=.28+.72*smoothstep(.15,1.7,shadow);
  col+=.057*sin(w.z*145.+3.*sin(w.x*5.))*(1.-smoothstep(0.,.9,range*.21));
 }
 if(kind==4)col=vec3(1.,.94,.716);
 if(kind==12&&w.z<.2)col*=.65;
 if(kind==6&&w.z< -1.65)col+=.21*gold*exp(-1.4*length(w.xy-vec2(.15,1.64)));
 // The wall catches the pools of light above the dress forms.
 if(x>1.89)col+=gold*.19*exp(-1.67*abs(z)-2.3*abs(1.79-w.y));
 if(w.y<.18)col*=.66+.34*smoothstep(.21,.47,length(vec2(x-1.33,z)));
 if(w.z>1.7&&kind!=4)col*=.76+.24*smoothstep(0.,.75,w.y);
 vec3 haze=vec3(.37,.196,.104);
 col=mix(col,haze,1.-exp(-max(0.,range-2.)*.043));
 float coc=sat(abs(range-focus)/max(.05,focus)*mix(.77,2.65,smoothstep(11.8,13.,t))-.16);
 gl_FragColor=vec4(col,coc);
}`;
