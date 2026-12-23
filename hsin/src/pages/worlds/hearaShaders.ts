// Texture samples and lighting palette here are in display space.
export const surfaceVertex = `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vLocal;
void main(){
  vUv=uv;
  vLocal=normal;
  vN=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

// A shared release threshold keeps the gaps in the surface and the lifting
// crystals aligned. The pattern turns with the globe, including on reversal.
export const releaseField = `
float releaseAt(vec3 p){
  float ridge=sin(8.*p.y+3.*p.x+2.*sin(5.*p.z));
  float grain=fract(dot(floor(p*39.),vec3(.457,.719,.283)));
  return .31+.106*ridge+.064*sin(13.*p.x-6.*p.z)+.084*(grain-.5);
}`;

export const earthLight = `
uniform sampler2D day, relief, clouds;
uniform float time;
vec3 earthColor(vec2 vUv,vec3 n){
  vec3 sun=normalize(vec3(.83,.43,.45));
  float light=dot(n,sun);
  vec3 land=texture2D(day,vUv).rgb;
  float sea=smoothstep(.035,.16,land.b-land.r);
  float terrain=texture2D(relief,vUv).r-texture2D(relief,vUv+vec2(.0007,.0007)).r;
  land*=mix(vec3(.98,1.,1.03),vec3(.69,.88,1.07),sea);
  land+=vec3(.014,.055,.107)*sea*(.55+.45*n.z);
  land+=clamp(terrain,-.18,.18)*.52;
  land*=.66+.48*smoothstep(-.62,.86,light);
  // An offset sample casts the cloud deck's shadow on the day map.
  vec2 st=vUv+vec2(time*.00048,0.);
  vec2 stepUV=vec2(.0012,.0016);
  float mist=texture2D(clouds,st).r;
  float sunward=texture2D(clouds,st+stepUV).r;
  float dark=texture2D(clouds,st+stepUV*2.7).r;
  float detail=texture2D(clouds,fract(st*3.)).r;
  float density=mist*(.84+.42*detail);
  land*=1.-.37*smoothstep(.12,.7,dark);
  float volume=clamp(.83+.25*light+.48*(mist-sunward)+.15*detail,.51,1.09);
  vec3 vapor=mix(vec3(.78,.86,1.),vec3(1.,.985,.96),smoothstep(-.5,.74,light));
  land=mix(land,vapor*volume,smoothstep(.066,.65,density)*.96);
  float rim=1.-clamp(n.z,0.,1.);
  float warm=smoothstep(-.24,.66,n.x+.29*n.y);
  float upper=smoothstep(-.12,.61,n.y);
  vec3 sunlight=mix(vec3(1.,.63,.26),vec3(1.,.88,.73),upper);
  vec3 air=mix(vec3(.24,.51,1.)*(1.-.36*upper),sunlight,warm);
  land+=air*(.42*pow(rim,2.)+.72*pow(rim,4.));
  land-=.64*max(land-.76,vec3(0.));
  float flare=pow(max(dot(n,normalize(vec3(.64,-.76,.16))),0.),38.);
  land+=vec3(1.,.70,.36)*flare*.96+sunlight*warm*.63*pow(rim,4.);
  land+=vec3(.95,.95,1.)*pow(rim,8.);
  return land;
}`;

export const earthFragment = `
${earthLight}
${releaseField}
uniform float dissolve;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vLocal;
void main(){
  vec3 n=normalize(vN);
  if(dissolve>0. && dissolve>releaseAt(normalize(vLocal))) discard;
  gl_FragColor=vec4(earthColor(vUv,n),1.);
}`;

export const haloFragment = `
varying vec2 vUv;
uniform float scatter;
void main(){
  vec2 p=(vUv-.5)*2.4;
  float r=max(0.,length(p)-1.);
  float warm=smoothstep(-.36,.56,p.x+.26*p.y);
  float upper=smoothstep(-.14,.56,p.y);
  vec3 glow=mix(vec3(.45,.67,1.),mix(vec3(1.,.66,.24),vec3(1.,.91,.79),upper),warm);
  float flare=exp(-38.*dot(p-vec2(.62,-.76),p-vec2(.62,-.76)));
  glow+=vec3(.62,.68,.76)*exp(-r*68.)+flare*.82;
  float a=.88*exp(-r*(17.+12.*upper*(1.-warm)))+.57*exp(-r*74.)+.68*flare;
  float edge=smoothstep(.94,1.,length(p))*(1.-smoothstep(1.09,1.19,length(p)));
  gl_FragColor=vec4(glow,clamp(a,0.,1.)*(1.-scatter)*edge);
}`;

export const beaconFragment = `
varying vec2 vUv;
uniform float time, energy, scatter;
void main(){
  vec2 p=(vUv-.5)*2.;
  float d=length(p);
  float pulse=.5+.5*sin(time*3.2+gl_FragCoord.x*.012);
  float ring=1.-smoothstep(.012,.045,abs(d-.44-.04*pulse));
  float star=exp(-24.*min(abs(p.x),abs(p.y)))*exp(-6.*d);
  float core=exp(-125.*d*d);
  float light=exp(-5.*d)*1.12+star+.78*ring+core;
  gl_FragColor=vec4(vec3(1.,.53,.105)+vec3(.25,.4,.7)*(core+star+.25*ring),light*(.93+pulse*.25+energy)*(1.-scatter));
}`;

// Row zero traces the near crest. The far ridge passes behind the globe.
// Project the feet of the same moving instances onto the floor in a second pass.
export const glassVertex = `
attribute vec3 cell;
uniform float time, energy, scatter, playing, age, push;
uniform vec2 pointer;
varying vec2 vUv;
varying vec4 glass;
varying vec3 face;
varying vec3 viewNormal;
float bell(float t){return exp(-t*t);}
void main(){
  float row=cell.y, seed=cell.z;
  float nearSide=smoothstep(-2.,5.,row);
  float shore=smoothstep(4.,8.,row);
  float loose=max(shore,smoothstep(6.,8.,-row));
  float noise=fract(seed*97.13)-.5;
  float x=cell.x+.003*row+.013*sin(.52*row+cell.x*7.)+.004*noise;
  x+=.011*sin(cell.x*9.+row*.43-time*.44);
  x+=loose*loose*noise*.038;
  float left=bell((x-.13-.006*row)/.175);
  float fold=bell((x-.76-.004*row)/.13);
  float spine=.63+.26*x+.26*max(x-.61,0.)-.124*left-.029*fold;
  float span=.54+.46*smoothstep(-.1,.19,x)*(1.-smoothstep(.85,1.13,x));
  float phase=x*12.-time*.85+row*.32;

  // The three rows in front of the globe run down to the near crest.
  // The back columns share their lower boundary with this lip, even
  // where the sphere occludes the upper part of the returning wave.
  float lip=.052+.18*bell((x-.31)/.17)+.187*bell((x-.74)/.25);
  float backRise=max(.064*span,.083+.358*bell((x-.36)/.21)+.095*fold-lip);
  float height=.034+.017*nearSide+.016*bell((row-1.)/1.34);
  float y=spine+row*mix(.014,.024,nearSide)*span;
  if(row<0.){
    float stepY=row < -3. ? backRise/3. : lip/3.;
    float base=row < -3. ? spine-lip+(row+4.)*stepY : spine+(row+1.)*stepY;
    height=stepY+.014+.009*seed;
    y=base-.5*stepY;
  }
  float drift=bell((row+3.)/1.4);
  // Vary the outer silhouette without separating the layers at the crest.
  y-=.059*smoothstep(4.,7.,-row)*seed*seed;
  y+=.026*drift*sin(6.*x-.75+time*.31)+.022*nearSide*sin(8.*x+.31*row-time*.53);
  y+=sin(phase)*(.009+.007*playing)+.005*cos(phase*1.8+row*.33);
  y+=(seed-.5)*(.007+.017*smoothstep(5.,7.,-row)+.041*shore)+sign(row)*loose*seed*.043;
  vec2 delta=vec2(x,y)-pointer;
  float d=length(delta);
  float reach=push*bell(d/.134);
  float wave=d-age*.55;
  float ripple=energy*.048*cos(wave*34.)*bell(wave/.155);
  vec2 center=vec2(x,y)+delta/max(.029,d)*reach*(.038+.03*seed);
  center.y-=ripple+reach*(seed-.5)*.049;
  float split=smoothstep(.0,.88,scatter*(1.+.67*seed));
  center+=split*vec2(.45*noise,.42*(seed-.5)+.24*(y-.52));
  float scale=(1.-split*.79)*(1.-loose*(.34+.31*seed))*(1.-.18*reach);
  height=mix(height+.005*noise,.024,loose);
  vec3 dims=vec3(.032-.002*nearSide,height,.019+.005*nearSide)*scale;
  float ends=smoothstep(-.155,.015,x)*(1.-smoothstep(.91,1.14,x));
  float opacity=ends*(1.-.38*split)*(1.-.38*loose)*(1.-smoothstep(.46,1.,scatter));
  glass=vec4(row,seed,opacity,x);
  vUv=uv;
  vec3 p;
  #ifdef GROUND
    float lengthY=(.107+.028*seed)*scale;
    float shadowY=position.y*lengthY;
    p=vec3(center.x+position.x*.078*scale+shadowY*.82-.022*scale,
           -center.y-dims.y*.46+shadowY-.024*scale,-.48);
    glass.z*=(1.-scatter)*(1.-.55*shore);
  #else
    float yaw=.107+.19*sin(phase*.8)+noise*.21+split*noise*5.;
    float tilt=.11+.15*bell((row+1.)/2.)+.11*sin(phase)+.09*noise;
    float roll=.115*sin(x*8.+row*.25)+.055*noise+reach*noise+.28*nearSide+.13*loose+split*seed*3.;
    mat3 rot=mat3(cos(roll),sin(roll),0.,-sin(roll),cos(roll),0.,0.,0.,1.)
            *mat3(1.,0.,0.,0.,cos(tilt),sin(tilt),0.,-sin(tilt),cos(tilt))
            *mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw));
    face=normal;
    viewNormal=rot*normal;
    p=rot*(position*dims);
    p+=vec3(center.x,-center.y,row*.031+(row < -3. ? -.36 : .47));
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

export const shadowFragment = `
varying vec2 vUv;
varying vec4 glass;
void main(){
  vec2 q=vUv-vec2(.5,.68);
  float contact=exp(-dot(q,q)*28.);
  q.y+=.23;
  float shade=exp(-dot(q,q)*11.);
  gl_FragColor=vec4(.105,.265,.53,(.086*contact+.069*shade)*glass.z);
}`;

// The canvas is transparent. Only bend the image captured by this renderer.
// Over the unpainted area, transmit the page itself through the glass.
export const glassFragment = `
uniform sampler2D backdrop;
uniform float time, energy;
varying vec2 vUv;
varying vec4 glass;
varying vec3 face, viewNormal;
float bell(float t){return exp(-t*t);}
void main(){
  float row=glass.x, seed=glass.y, x=glass.w;
  vec2 q=vUv;
  vec2 margin=min(q,1.-q);
  float edge=min(margin.x,margin.y);
  vec2 bevel=smoothstep(.948,1.,q)-1.+smoothstep(.0,.052,q);
  vec3 n=normalize(viewNormal+vec3(bevel*.58+(q-.5)*.085,0.));
  vec3 ray=refract(vec3(0.,0.,-1.),n,1./1.48);
  float side=abs(face.x), top=abs(face.y);
  float grazing=pow(1.-clamp(n.z,0.,1.),4.);
  float phase=12.*x+.32*row-.85*time;
  float arc=.85*sin(phase)+.42*cos(24.*x-time*.48);
  float trough=bell((row-1.25-arc)/1.82);
  float farBlue=bell((row+4.35+.5*arc)/1.35);
  float depth=max(trough,.65*farBlue)*(.79+.21*seed);
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(backdrop,0));
  vec2 shift=ray.xy*vec2(.032,.038)*(.62+seed*.54);
  vec4 scene=texture2D(backdrop,uv+shift);
  vec3 transmitted=scene.rgb/max(scene.a,.001);
  // A facet looking through its side has a longer path in the tinted glass.
  vec2 exitUV=q+ray.xy*vec2(.82,.49);
  vec2 nearest=min(exitUV,1.-exitUV);
  float wall=1.-smoothstep(-.012,.032,min(nearest.x,nearest.y));
  float path=.083+.72*depth+.155*wall+.22*side+.06*top;
  path*=.82+.27*q.y+.12*seed;
  vec3 tint=mix(vec3(.22,.54,.95),vec3(.008,.19,.49),depth);
  vec3 c=mix(transmitted*vec3(.97,.99,1.),tint,path*.48);
  float image=scene.a*smoothstep(-3.8,-3.,row)*smoothstep(.12,.73,scene.a);
  float alpha=mix(min(path,.87),.76,image);
  c=mix(tint,c,image);
  // Narrow, directional glints. No continuous white stroke around each tile.
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float cut=bell((r.y-.23*r.x-.49)/.085);
  float sky=bell((r.x+.4*r.y+.58)/.15);
  float glint=.5+.5*sin(phase*2.4+q.y*2.+q.x*.9+seed*3.);
  float rim=1.-smoothstep(.0,.046,edge);
  float corner=bell(margin.x/.076)*bell(margin.y/.096);
  float sun=bell((x-.765)/.085)*bell((row+1.)/2.5);
  float focus=bell((exitUV.x-.06-.065*q.y)/.043)+bell((exitUV.y-.93)/.04);
  float shine=.035+.13*top+.16*grazing+.09*sky+.16*cut+
              rim*(.1+.43*glint+.29*cut)+.5*corner+.21*focus*(.45+glint);
  shine+=.15*bell((row+1.42-arc)/1.23)*glint+.23*sun+.08*energy*glint;
  vec3 light=mix(vec3(.92,.985,1.),vec3(1.,.85,.63),sun);
  float caustic=bell((row+.78-arc+.55*(q.y-.5))/1.12);
  shine+=caustic*(.09+.15*glint)+.19*sun*focus;
  float spark=bell((q.y-.975+.08*q.x)/.033)*bell((q.x-seed)/.24);
  shine+=.18*focus*glint+.57*spark+.22*corner;
  light+=vec3(.12,.12,.1)*(spark+corner+focus*.42);
  float spec=clamp(shine,0.,.98);
  vec3 premul=mix(c*alpha,light,spec);
  alpha=mix(alpha,1.,spec);
  gl_FragColor=vec4(premul/alpha,alpha*glass.z);
}`;
