export const pointVertex = /* glsl */ `
uniform float time, city, hole, turn, beat, sizeScale, zoom, mousePower, drift, incline, focus, cityFit, arrival;
uniform vec2 span, mouse, centre, portal;
attribute vec2 style;
attribute vec3 tint;
attribute float seed;
#ifdef MORPH
  attribute vec3 street;
  attribute vec3 lamps;
  attribute vec2 lightStyle;
#endif
varying vec3 color;
varying vec2 cell;
varying float opacity;
mat2 rot(float a) {
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main(){
  vec3 p=position;
  float id=style.x;
  float size=style.y;
  float twinkle=sin(seed*241.0+time*(.9+seed*1.6));
  float flicker=sin(seed*77.0+time*3.5);
  float depth=1.;
  color=tint;
  opacity=.82+.19*twinkle;
  #ifdef SCENE
    p.xz=rot(turn)*p.xz;
    p.yz=rot(incline)*p.yz;
    p.x*=cityFit;
    depth=smoothstep(-.12,.58,p.z/(length(p.xz)+5.));
    opacity*=mix(.12,1.,depth);
    p.xy+=centre;
  #endif
  #ifdef MORPH
    float f=smoothstep(.12*seed,.88+.12*seed,city);
    float surge=4.*f*(1.-f);
    vec3 pine=p;
    pine.xz=rot(turn*.32+drift)*pine.xz;
    float facing=smoothstep(-.16,.65,pine.z/(length(pine.xz)+1.));
    vec3 town=street;
    town.xz=rot(turn)*town.xz;
    town.yz=rot(incline)*town.yz;
    town.x*=cityFit;
    p=mix(pine,town,f);
    p.xz=rot(surge*(.35+seed*.55))*p.xz;
    p.y+=surge*90.*sin(seed*85.);
    float morph=smoothstep(.16,.85,f);
    color=mix(tint,lamps,morph);
    if(f>.5) id=lightStyle.x;
    size=mix(size,lightStyle.y,morph);
    opacity=mix(opacity*mix(.075,1.,facing),opacity*1.15,morph);
    if(style.x==1.)opacity*=1.1;
    if(style.x==4. || style.x==2.)opacity*=1.14+beat*.7;
    float gravity=smoothstep(seed*.09,.91+seed*.09,hole);
    float pull=smoothstep(.0,.54,gravity);
    float release=smoothstep(.46,1.,gravity);
    p*=1.-pull*.99;
    p.xy=rot(pull*(2.+3.*seed))*p.xy;
    float r=114.+pow(seed,1.66)*475.;
    float angle=seed*27598.+time*190./r+turn;
    float h=sin(1350.*seed)*cos(717.*seed);
    vec3 disk=vec3(r*cos(angle),h*(14.+r*.062),r*sin(angle));
    disk.y+=disk.z*(.18+sin(turn)*.09);
    if(seed>.04 && fract(seed*91.)<.18) {
      float a=seed*43758.+time*.16;
      disk.xy=(111.+210.*pow(seed,3.))*vec2(cos(a),sin(a));
      disk.z=-1.;
    }
    float speed=4.*release*(1.-release);
    p+=disk*release;
    p.xy=rot(speed*2.)*p.xy;
    p.xy*=1.+speed*.38;
    float tilt=.24+sin(turn*.5)*.22;
    p.xy=rot(tilt)*p.xy;
    p.xy=rot(-tilt*(1.-gravity))*p.xy;
    float r0=length(p.xy);
    vec3 c=mix(vec3(1.,.36,.062),vec3(.38,.84,1.),step(.79,fract(seed*51.)));
    c=mix(c,vec3(1.,.9,.57),1.-smoothstep(114.,240.,r));
    color=mix(color,c,smoothstep(.0,.62,gravity));
    opacity=mix(opacity,(.22+.82*twinkle*twinkle)*(1.2-.84*seed),gravity);
    opacity*=1.-smoothstep(.8,1.,gravity)*(1.-smoothstep(95.,113.,r0))*step(disk.z,50.);
    if(gravity>.18) {
      id=fract(seed*77.)<.10?8.+floor(fract(83.*seed)*21.):0.;
      size=id==0.?1.1+3.*pow(fract(seed*591.),4.):6.+5.*seed;
    }
    p.xy*=1.+beat*.036+focus*.2;
    p.xy+=centre;
    vec2 towards=mouse/zoom-p.xy;
    float strength=exp(-dot(towards,towards)/12500.)*mousePower;
    p.xy+=strength*mix(-.095,.62,gravity)*towards;
    opacity+=strength*.15;
    p.xy+=vec2(0.,-12.)*gravity;
    p.xy-=portal*focus;
    if(arrival>0.){
      float a=smoothstep(.0,.76+.24*seed,arrival);
      p.xy=rot(a*(1.3+seed*2.2))*p.xy*(1.-a);
      p.x+=sin(seed*1449.)*a*(1.-a)*625.;
      p.y+=cos(seed*1449.)*a*(1.-a)*625.;
      opacity*=1.-a*.92;
    }
  #endif
  #ifdef CROWN
    p.xy+=centre;
    p.xy-=portal*focus;
    p.y-=city*5.;
    opacity=(.96+.04*twinkle+beat*.26)*(1.-smoothstep(.0,.42,hole))*(1.-arrival);
  #endif
  #ifdef SKY
    p.xy+=mouse*vec2(.012,.016)*(1.+seed);
    opacity=.67+.32*twinkle+.095*flicker;
    vec2 d=p.xy-centre;
    float r=length(d);
    p.xy+=hole*10800.*d/(r*r+5000.);
  #endif
  #ifdef SNOW
    p.y=mod(p.y-time*(12.+seed*33.)+span.y*.5,span.y)-span.y*.5;
    p.x+=sin(seed*45.+time*.44)*24.+(position.y-p.y)*.025+mouse.x*.025*seed;
    opacity*=smoothstep(0.,span.y*.14,span.y*.5-abs(p.y))*(1.-hole*.88);
  #endif
  #ifdef BANK
    opacity*=1.-hole*.94;
  #endif
  #if defined(MORPH) || defined(CROWN) || defined(SCENE)
    size*=pow(zoom,.76);
    p.xy*=zoom;
  #endif
  if(id==2.) opacity*=.86+.27*flicker;
  cell=vec2(mod(id,8.),floor(id/8.));
  float pixels=size*sizeScale;
  gl_PointSize=max(1.,pixels);
  opacity*=min(pixels,1.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`

export const pointFragment = /* glsl */ `
uniform sampler2D atlas;
varying vec3 color;
varying vec2 cell;
varying float opacity;
void main(){
  vec2 uv=(cell+gl_PointCoord*.974+.013)/8.;
  vec4 tex=texture2D(atlas,vec2(uv.x,1.-uv.y));
  gl_FragColor=vec4(tex.rgb*color,tex.a*opacity);
}
`

export const wallVertex = /* glsl */ `
attribute vec3 shade;
uniform float turn,incline,zoom,cityFit;
uniform vec2 centre;
varying vec3 tone;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  tone=shade;
  vec3 p=position;
  p.xz=rot(turn)*p.xz;
  p.yz=rot(incline)*p.yz;
  p.x*=cityFit;
  p.xy=(p.xy+centre)*zoom;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

export const wallFragment = /* glsl */ `
uniform float city, hole;
varying vec3 tone;
void main(){
  float f=smoothstep(.72,.997,city)*(1.-smoothstep(.0,.13,hole));
  if(f<.01)discard;
  gl_FragColor=vec4(tone,f);
}`

export const compositeVertex = /* glsl */ `
varying vec2 uv0;
void main(){ uv0=uv;gl_Position=vec4(position.xy,0.,1.); }
`
export const composite = /* glsl */ `
uniform sampler2D sceneMap, sky;
uniform vec2 span,centre;
uniform float time,hole,zoom,waterline,city,turn,beat,focus;
varying vec2 uv0;
float rand(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sq(float x){return x*x;}
void main(){
  vec2 p=(uv0-.5)*span;
  vec2 d=p/zoom-centre;
  float r=length(d);
  vec3 skyLight=texture2D(sky,uv0).rgb;
  vec3 starlight=texture2D(sceneMap,uv0).rgb;
  vec3 color=skyLight+starlight;
  float lake=waterline-p.y;
  if(lake>0.){
    float n=rand(vec2(floor(p.y*1.2),38.));
    float ripple=sin(p.x*.055+p.y+time*.64)+sin(p.y*1.36-time*.96)+sin(p.y*3.7+p.x*.03);
    vec2 refl=vec2(p.x+(n-.5)*(.4*lake+24.)+ripple*7., waterline+lake*2.6+14.*ripple);
    vec3 light=texture2D(sceneMap,refl/span+.5).rgb;
    color+=light*(.14+n*.46)*exp(-lake/82.)*(1.-hole);
  }
  vec2 toStar=d-vec2(0.,350.);
  float flare=exp(-abs(toStar.x)*.012-abs(toStar.y)*1.5);
  float corona=exp(-length(toStar)*.025);
  float visible=(1.-smoothstep(0.,.42,hole))*(1.-focus);
  color+=vec3(1.,.58,.14)*(.78*flare+.52*corona)*visible;
  color+=vec3(.89,.4,.07)*exp(-sq(d.x/175.)-sq((d.y+285.)/15.))*.33*visible;
  if(hole>0.){
    float amount=smoothstep(.48,.96,hole);
    vec2 q=d+vec2(0.,12.);
    float tilt=.24+sin(turn*.5)*.22;
    q=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q;
    float radius=(104.+beat*4.)*amount;
    float dist=length(q)-radius;
    float edge=abs(dist);
    vec3 fire=vec3(1.,.53,.16);
    float ring=.96*exp(-edge/4.)+.4*exp(-edge/21.)+.23*exp(-edge/76.);
    float band=exp(-abs(q.y)/11.-abs(q.x)/275.);
    float arc=exp(-abs(q.y+21.-33.*sin(q.x*.004))/3.-abs(q.x)/230.);
    vec3 event=starlight+.55*skyLight;
    event*=smoothstep(-5.,1.,dist);
    event+=fire*(ring+band*.47+arc*.42);
    event+=vec3(1.,.87,.56)*(exp(-edge/1.6)+arc*.45);
    color=mix(color,event,amount);
    color+=fire*exp(-sq((hole-.49)/.095))*(1.3*exp(-r*.016)+.72*exp(-abs(d.y)*.24-abs(d.x)*.004));
  }
  color+=vec3(1.,.92,.74)*smoothstep(.68,1.,focus);
  color*=.67+.33*smoothstep(0.,.19,uv0.y);
  gl_FragColor=vec4(color,1.);
}`
