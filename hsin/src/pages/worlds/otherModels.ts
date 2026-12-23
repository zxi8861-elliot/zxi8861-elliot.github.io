import { latticePoint, spectrum } from "./otherCrystals";
import { amber, blue, glow, mint, noise, prism, ramp, shape, star, violet, type Frame } from "./otherPaint";

export function room(f: Frame) {
  const {ctx:c, image, toggle, x} = f;
  const lift = toggle*84;
  // Keep the crystal foundation registered as the furnishings lift out.
  const point = (u:number,v:number,h:number) => [505+u-v,410+(u+v)*.44-h];
  const block = (u:number,v:number,h:number,w:number,d:number,z:number,p:string[]) => {
    const a=point(u,v,h+z), b=point(u+w,v,h+z), e=point(u+w,v+d,h+z), l=point(u,v+d,h+z);
    const bottom=point(u+w,v+d,h);
    shape(c,[...l,...e,...bottom,...point(u,v+d,h)],ramp(c,l[0],l[1],w,10,p[1],p[0],p[1]),"#fff8");
    shape(c,[...e,...b,...point(u+w,v,h),...bottom],ramp(c,e[0],e[1],d,0,p[0],p[1]),"#fff8");
    shape(c,[...a,...b,...e,...l],ramp(c,l[0],l[1],d+w,0,p[2],"#fff",p[2]),"#fffe",2);
  };
  const oak=["#77391d","#be7740","#ffdaa6"];
  const linen=["#907365","#d7b58f","#fff5dc"];
  const glass=["#365077","#99bfe5","#e7fbff"];
  block(0,0,-63-lift*.42,414,414,40,glass);
  block(0,0,-18,414,414,22,oak);
  for(let i=1;i<17;i++) shape(c,[...point(i*24,0,5),...point(i*24,414,5)],undefined,"#89442142",2);
  block(0,0,5,21,414,316,linen);
  c.save();
  c.transform(1,.44,0,1,505,90);
  c.fillStyle=ramp(c,0,0,0,320,"#7bc6ff","#ffdfbc","#53894c");
  c.fillRect(0,0,414,320);
  if(image) c.drawImage(image,414,215,713,259,0,0,414,320);
  c.fillStyle=ramp(c,0,0,414,300,"#fff9","#fff0","#ffc6734d");
  c.fillRect(0,0,414,320);
  c.restore();
  for(let i=0;i<5;i++) block(100*i,0,5,11,12,316,oak);
  block(20,35,6,347,310,2,linen);
  for(let i=0;i<15;i++) shape(c,[...point(65+i*19,43,9),...point(65+i*19,334,9)],undefined,"#ad6c413a",3);
  // Recessed shelves, with strips of warm reflected skylight.
  block(23,246,4,33,158,268,oak);
  for(let j=0;j<4;j++) {
    for(let i=0;i<10;i++) block(57,251+i*14,8+j*64,22,11,22+noise(i+j*10)*32,[oak,linen,mint][(i+j)%3]);
    block(23,246,62+j*64,58,158,6,oak);
  }
  const seat = lift*.78+x*8;
  glow(c,439,551,223,"#59312580",.43);
  block(55,32,14+seat,215,101,42,oak);
  block(55,30,56+seat,215,22,60,linen);
  for(let i=0;i<3;i++) {
    block(69+i*63,51,55+seat,62,82,22,linen);
    block(69+i*63,52,77+seat,62,16,45,linen);
  }
  for(const i of [51,257]) block(i,35,41+seat,18,100,55,linen);
  block(187,183,10+seat,71,49,45,oak);
  block(151,169,55+seat,146,85,10,linen);
  block(171,192,65+seat,49,37,8,mint);
  block(183,194,73+seat,46,35,6,oak);
  block(338,78,5,48,51,59,linen);
  for(let i=0;i<23;i++){
    const dx=Math.sin(i*3.7)*66, dy=noise(i)*108+20;
    shape(c,[782,540,782+dx*.33,500-dy,782+dx,509-dy,782+dx*.58,544-dy],i%2?"#327761":"#72ac58","#e1ffaca3");
  }
  block(-5,-4,321+lift*.8,429,24,16,glass);
  block(-5,0,321+lift*.8,24,422,16,glass);
  glow(c,654,333,160,"#fff1bdaa");
}

export function lingua(f: Frame) {
  const {ctx:c,t,toggle,x,y,playing} = f;
  glow(c,507,512,462,"#18549958",.26);
  for (let i=0; i<=32; i++) {
    const {x:cx,y:cy,radius,u} = spectrum(i);
    const wave = Math.sin(t*3-u*17);
    const height = (radius*2+1)*26 + (playing?48:19)*(1+wave)*Math.sin(Math.PI*u);
    c.globalAlpha=.58;
    prism(c,cx-13,cy-height*.5+y*13,25,height, wave>.2 ? mint : blue);
    c.globalAlpha=1;
    if (playing) glow(c,cx,cy,38,"#dfffff99");
  }
  for(let i=0;i<2;i++){
    c.save();
    c.translate(410+i*220+x*35,213+i*508);
    c.transform(1,-.17,.06,1,0,0);
    c.font="900 133px 'Inter Tight Variable', sans-serif";
    c.textAlign="center";
    c.textBaseline="middle";
    const word=(toggle>.5) !== !!i ? "你好" : "Hello";
    for(let j=16;j>=0;j--){
      c.fillStyle=j ? (j%4 ? "#0d498d45" : "#59bddc65") : ramp(c,-44,-67,45,136,"#fff","#c8fbff","#56c8ef","#efffff");
      c.strokeStyle=j?"#2360a497":"#fff";
      c.lineWidth=2;
      c.strokeText(word,-j*.6,j);
      c.fillText(word,-j*.6,j);
    }
    c.restore();
  }
}

export function cube(f: Frame) {
  const {ctx:c,t,x,y,toggle} = f;
  const angle=.56+x*.055+.017*Math.sin(t*.5)+toggle*.14;
  const tilt=.47+y*.045;
  const nodes=Array.from({length:27},(_,i)=>latticePoint(i,199+toggle*52,angle,tilt));
  for(const n of [...nodes].sort((a,b)=>a.z-b.z)) {
    const {i,px,py,z}=n;
    const root = latticePoint(i);
    if (toggle > .01) {
      shape(c,[root.px,root.py,px,py],undefined,"#6d54c6aa",6);
      shape(c,[root.px,root.py,px,py],undefined,"#fff",2);
      glow(c,root.px,root.py,23,"#b29aff");
    }
    for(const span of [1,3,9]) {
      if(Math.floor(i/span)%3===2) continue;
      const next=nodes[i+span];
      const line=[px,py,next.px,next.py];
      const hot=i===13||i+span===13;
      shape(c,line,undefined,hot?"#ec8228":"#5a50b899",hot?12:8);
      shape(c,line,undefined,"#fff",3);
      const u=(t*.47+noise(i+span))%1;
      star(c,px+(next.px-px)*u,py+(next.py-py)*u,hot?20:9);
    }
    const r=i===13?67:32+z*5;
    const palette=i===13?amber:i%2?blue:violet;
    glow(c,px,py,r*2.2,palette[1]+"65");
    const l=px-r, right=px+r, top=py-r, bottom=py+r;
    shape(c,[l,py-r*.42,px,top,right,py-r*.42,px,py],ramp(c,l,top,r*2,r,palette[2]+"cc","#ffffffd9",palette[1]+"83"),"#fff",2);
    for(const side of [-1,1]) {
      const edge=px+r*side;
      shape(c,[px,py,edge,py-r*.42,edge,py+r*.55,px,bottom],ramp(c,px,py,side*r,.75*r,palette[2]+"bd",palette[1]+"6a",palette[0]+"88",palette[1]+"7c",palette[2]+"ab"),"#fff",2);
    }
    star(c,px,py,r*.52);
  }
}
