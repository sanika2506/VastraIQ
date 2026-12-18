import * as THREE from "three";

// Extrude strips after perspective projection to keep the silk legible at pixel scale.
export function silk(count: number, uniforms: Record<string, THREE.IUniform>) {
  const data = [],
    indices = [],
    steps = 180;
  for (let i = 0; i < count; i++) {
    const base = i * (steps + 1) * 2;
    for (let j = 0; j <= steps; j++) {
      data.push(j / steps, -1, i, j / steps, 1, i);
      const b = base + j * 2;
      if (j) indices.push(b - 2, b - 1, b, b, b - 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(data, 3));
  geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, count: { value: count } },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
   uniform float t,ratio,count;
   varying vec4 ribbon,info;
   varying float glint;
   float hash(float n){return fract(sin(n*31.07)*3381.135);}
   vec3 flow(float u,float n){
    float r=hash(n),v=hash(n+71.);
    float mult=smoothstep(.65,2.8,t);
    float phase=(mod(n,5.)-2.)*1.02;
    float seed=(r-.5)*.95+phase;
    float f=u*6.05-t*1.32+mult*seed;
    float x=(u*2.-1.)*ratio;
    float y=.31*sin(f)+.136*sin(u*10.+.63*t+mult*seed*.47)+.077*sin(u*4.3+3.2*t);
    y+=mult*((v-.5)*(.16+.18*sin(u*9.+phase))+.19*sin(2.7*u-t+phase*1.5));
    float z=.29*cos(f)+mult*(r-.5)*.68;
    float weave=smoothstep(2.65,4.8,t);
    y=mix(y,(n/count-.5)*1.85+.19*sin(u*7.-t*2.)+.18*(u-.5)+.014*sin(u*84.+n*3.14159),weave);
    z=mix(z,.19*cos(u*7.-t*2.)+.07*sin(u*60.+n*3.14159),weave);
    return vec3(x,y,z);
   }
   void main(){
    float u=position.x,n=position.z;
    float h=hash(n),lead=1.-step(.5,n);
    float delay=(1.-lead)*(.94+h*1.47);
    float k=clamp((t-delay)/1.8,0.,1.);
    float tip=1.12*(k*k*(3.-2.*k));
    vec3 p=flow(u,n);
    vec3 d=flow(u+.002,n)-p;
    float blur=smoothstep(.19,.58,abs(p.z+.07*cos(1.85*t)));
    float size=mix(.0016+.0023*h,.006,lead)+smoothstep(2.9,4.7,t)*.008;
    vec2 norm=normalize(vec2(-d.y,d.x));
    float span=size*2.8+.03*blur;
    gl_Position=vec4((vec2(p.x,p.y/(1.-.42*p.z))+norm*span*position.y)/vec2(ratio,1.),0.,1.);
    ribbon=vec4(position.y*span,span,size,tip-u);
    info=vec4(u,mod(n,5.),blur,lead);
    glint=.5+.5*cos(d.y*440.+2.7*p.z+u*7.+t*2.+h*2.);
   }`,
    fragmentShader: `
   varying vec4 ribbon,info;
   varying float glint;
   uniform float t,count;
   void main(){
    if(ribbon.w<0.)discard;
    float q=ribbon.x/ribbon.z;
    float a=ribbon.x/ribbon.y;
    float twine=sin(info.x*1760.+q*8.-t*14.);
    float fibre=sin(q*22.+2.*sin(info.x*460.+12.*t));
    float core=1.-smoothstep(.57,1.28,abs(q)+.064*twine);
    float shape=mix(core*(.8+.18*fibre+.17*twine)+.118*exp(-abs(a)*3.),.12*exp(-5.*a*a),info.z);
    vec3 hue=vec3(1.,.59,.225);
    if(info.y>.5)hue=vec3(.89,.152,.203);
    if(info.y>1.5)hue=vec3(.19,.55,.56);
    if(info.y>2.5)hue=vec3(.97,.68,.46);
    if(info.y>3.5)hue=vec3(.88,.22,.09);
    float shine=pow(glint,8.);
    float b=(.4+.5*glint+.7*shine)*(1.+info.w*.65);
    vec3 col=hue*b+vec3(.89,.77,.52)*(.35*shine+exp(-100.*ribbon.w)+.5*exp(-27.*pow(abs(q+.36),2.)));
    gl_FragColor=vec4(col,shape*mix(.98,.41,smoothstep(40.,132.,count))*mix(1.,3.,info.w)*smoothstep(0.,.008,ribbon.w));
   }`,
  });
  mat.forceSinglePass = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}
