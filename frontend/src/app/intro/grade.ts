// Composite the lens, silk wipes and embroidered wordmark in a single screen pass.
export const composite = `
uniform sampler2D shot,mark;
uniform float ratio,t,quality;
uniform vec2 pixel;
varying vec2 v;
float sat(float x){return clamp(x,0.,1.);}
float rnd(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711056,.00583715))));}
float pulse(float x,float width){return 1.-smoothstep(0.,width,abs(x));}
vec3 gold=vec3(1.,.676,.271);
float motes(vec2 p,float k){
 p.y-=t*.09*k;p.x+=.18*sin(t*1.6+k+p.y*.36);
 vec2 id=floor(p),q=fract(p)-.5;
 float h=rnd(id);
 q+=.34*vec2(sin(h*36.+t*.41),cos(h*46.-t*.36));
 float s=.035+.084*h;
 return exp(-dot(q,q)/(s*s))*pow(h,4.)*(.2+.6*abs(sin(h*41.+t)));
}
// Macro view of bias-cut silk. Sample the displaced surface for a moving normal.
float drape(vec2 p,float phase){
 float u=6.1*p.x+3.4*p.y+phase+.95*sin(2.1*p.y-phase)+.57*cos(2.4*p.x+phase);
 return .15*sin(u)+.043*cos(2.4*u+.9*p.y)+.017*sin(u*4.7-2.*p.y+phase);
}
vec3 silk(vec2 p,float time,float depth){
 float phase=time*.57;
 vec2 e=vec2(.002,0.);
 float z=drape(p,phase);
 vec3 n=normalize(vec3(z-drape(p+e,phase),z-drape(p+e.yx,phase),e.x));
 vec3 lamp=normalize(vec3(-.55+.28*sin(phase),.48,1.));
 float sheen=pow(sat(dot(n,normalize(lamp+vec3(0,0,1)))),14.);
 float rim=pow(1.-n.z,2.);
 vec3 hue=mix(vec3(.13,.009,.045),vec3(.68,.075,.22),sat(.5+z*1.6)*sat(dot(n,lamp)+.12));
 hue+=vec3(1.,.54,.38)*(.31*sheen+.38*rim);
 vec2 thread=(p+z*vec2(.12,.18))*vec2(593.,470.);
 hue*=1.+.053*sin(thread.x+sin(thread.y))*cos(thread.y);
 return hue*(1.-.25*depth)+.023*(rnd(gl_FragCoord.xy)-.5);
}
void main(){
 vec2 p=(v-.5)*vec2(ratio,1.)*2.;
 vec4 raw=texture2D(shot,v);
 vec3 c=raw.rgb;
 float studio=step(4.48,t);
 if(studio>.5&&raw.a>.025&&quality>.5&&t<13.2){
  vec2 d=raw.a*pixel*mix(2.6,6.,smoothstep(10.,13.,t));
  for(int j=0;j<8;j++){
   float a=float(j)*2.4;
   c+=texture2D(shot,v+d*vec2(sin(a),cos(a))*(.44+.08*float(j))).rgb;
  }
  c/=9.;
 }
 float intro=1.-studio;
 c+=intro*vec3(.091,.044,.027)*exp(-dot(p,p)*.74)*smoothstep(0.,1.,t);
 if(t<13.5)c+=mix(1.,.47,studio)*gold*(.28*motes(p*7.1,1.)+.17*motes(p*2.1,1.9)+.27*motes(p*14.,2.6))*smoothstep(.2,1.3,t);
 // The camera passes under the first bolt of cloth. Scene swap is hidden at full coverage.
 if(t>3.25&&t<5.75){
  float y=p.y-.19*sin(v.x*5.9-t*2.1)-.34*(v.x-.5);
  float d=1.85*smoothstep(3.25,4.45,t)-1.59+1.54*smoothstep(3.52,4.42,t);
  float bottom=-1.7+3.6*smoothstep(4.56,5.75,t);
  float edge=min(d-y,y-bottom);
  // Warp threads lock into the weft before its leading edge reaches them.
  float phase=(p.x+.036*sin(10.*y-t*3.))*86.;
  float crossThread=pulse(sin(phase),.31)*smoothstep(-.64,-.09,edge)*(1.-smoothstep(-.04,.0,edge))*(1.-studio);
  c=mix(c,vec3(.78,.304,.102),crossThread*(.44+.24*cos(109.*y+phase)));
  vec3 f=silk(p,t*2.,0.);
  f=mix(f,gold*(.68+.22*sin(p.x*330.)),.78*pulse(edge-.042,.007)+.86*pulse(edge-.068,.004));
  c=mix(c*.45+c*.55*smoothstep(.0,.17,abs(edge)),f,smoothstep(-.018,.01,edge));
 }
 float reveal=smoothstep(15.34,16.65,t);
 float alpha=1.;
 if(t>12.35){
  float blend=smoothstep(12.76,13.36,t);
  float zoom=1.+.81*(1.-blend)+.32*reveal;
  vec2 q=p/zoom;
  float edge=v.y+v.x*.16+.082*sin(v.x*5.+t*1.8)+.16-1.62*reveal;
  q.y-=.75*reveal;
  vec3 fabric=silk(q,t,1.-reveal);
  float stamp=min(1.,ratio*.74);
  vec2 uv=q*vec2(.37,1.48)/stamp+.5;
  float lead=smoothstep(13.02,14.99,t);
  float x=mix(-1.85,1.12,lead);
  float seam=q.x/stamp;
  float y=q.y/stamp+.04+.13*sin(3.7*seam+1.3)*smoothstep(.86,1.58,-seam);
  float trailX=seam-x;
  float thread=pulse(y,.009)*smoothstep(.82,.89,-seam)*smoothstep(0.,.08,-trailX);
  // Downstroke into the cloth draws out a gilded tail at the needle.
  float stitchEnd=1.-smoothstep(13.36,13.88,t);
  float stitchY=q.y+.017+.33*seam+.024*sin(seam*8.-t*4.);
  thread+=stitchEnd*pulse(stitchY+.15*(1.-blend),.007)*(1.-smoothstep(-.03,.0,seam));
  float inside=step(.0,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float stitch=texture2D(mark,uv).a*inside;
  float trail=smoothstep(-.022,.01,x-seam+.018*sin(uv.y*37.));
  float ridge=.86+.14*sin((q.x+q.y)*430.)+.066*cos(q.y*910.);
  float glint=exp(-8.*abs(seam-x));
  // Stagger the satin stitches and catch light on their raised edges.
  vec2 texel=vec2(.001,.004);
  float bevel=(texture2D(mark,uv+texel).a-texture2D(mark,uv-texel).a)*inside;
  float puncture=sin(uv.x*385.+uv.y*149.);
  vec3 ink=(gold+vec3(.095,.17,.26)+.36*glint)*(ridge+.29*bevel-.12*pow(abs(puncture),10.));
  float mask=max(stitch*trail,thread*(1.-smoothstep(14.2,15.,t)));
  fabric=mix(fabric,ink,mask);
  fabric+=gold*glint*stitch*.24*sin(lead*3.14);
  // Polished taper and thread eye follow the growing seam.
  vec2 pin=vec2(seam-x,q.y/stamp+.04);
  pin.y-=pin.x*.38+.018*sin(lead*69.);
  float radius=.015*(1.-smoothstep(.13,.39,pin.x));
  float metal=(1.-smoothstep(radius,radius+.004,abs(pin.y)))*smoothstep(-.03,-.014,pin.x)*(1.-smoothstep(.36,.4,pin.x));
  metal*=1.-pulse(length(pin*vec2(.34,1.)),.008);
  metal*=smoothstep(.04,.15,lead)*(1.-smoothstep(.91,1.,lead));
  fabric=mix(fabric,vec3(.48,.34,.21)+vec3(.8,.84,.81)*pulse(pin.y-.003,.009),metal);
  float hem=pulse(edge-.022,.004)+pulse(edge-.051,.003)+pulse(edge-.036-.009*cos(p.x*68.),.004);
  fabric+=gold*hem*reveal;
  c=mix(c,fabric,blend);
  alpha=smoothstep(-.017,.02,edge);
 }
 float vignette=1.-.48*smoothstep(.1,1.86,dot(v-.5,v-.5)*4.);
 c*=vignette;
 c+=(rnd(gl_FragCoord.xy+floor(t*31.))-.5)*.032;
 gl_FragColor=vec4(c*smoothstep(.0,.42,t),alpha);
}`;
