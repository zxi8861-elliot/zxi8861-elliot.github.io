import { clamp, glow, noise, ramp, shape, star, tau, type Frame } from "./otherPaint";
import { trackPoint } from "./otherCrystals";

// Feather only the environment. Keep the vehicle, lamps and reticle sharp.
function landscape(f: Frame, cy: number, ry: number, sx: number, sy: number, scale: number) {
  const {ctx:c, image} = f;
  c.save();
  if (image) c.drawImage(image,500-sx*scale,cy-sy*scale,1600*scale,900*scale);
  else {
    c.fillStyle = ramp(c,0,cy-ry,0,ry*2,"#ffdfb3","#8aafd2","#1c365d");
    c.fillRect(0,0,1000,1000);
  }
  c.translate(500,cy);
  c.scale(480,ry);
  const mask = c.createRadialGradient(0,0,.49,0,0,1);
  mask.addColorStop(0,"#fff");
  mask.addColorStop(.46,"#ffffffc4");
  mask.addColorStop(1,"#fff0");
  c.globalCompositeOperation="destination-in";
  c.fillStyle=mask;
  c.fillRect(-2,-5,4,10);
  c.restore();
}

export function rush(f: Frame) {
  const {ctx:c,x,y,t,pulse} = f;
  landscape(f,405,318,734,453,1.36);
  glow(c,763,220,198,"#c3f9ff7a");
  for (const side of [-1,1]) {
    const bx=500+side*292;
    shape(c,[500+side*92,544,bx-64,824,bx+64,824],
      ramp(c,500,529,0,295,"#4377b300","#0547979c","#bdffff","#3465a1"));
    shape(c,[500+side*98,550,bx,830],undefined,"#e4fbff",4);
  }
  const ax = 500+x*390, ay = 405+y*290;
  for (const sign of [-1,1]) {
    c.save();
    c.translate(515,450);
    c.scale(sign,1);
    for(let i=0;i<18;i++) {
      const h = (noise(i)+t*(.18+noise(i+78)*.22))%1;
      const bx = 465+noise(i+29)*194;
      const by = noise(i+24)*848-380;
      const p = h*h;
      const q = p*(.82+noise(i+5)*.15);
      const color = i%3 ? "#9cfbff" : "#ffb552";
      shape(c,[bx*q,by*q,bx*p,by*p],undefined,color,1+p*4);
      if(i%6===0) glow(c,bx*p,by*p,12,color);
    }
    c.restore();
    const bx = 500+sign*292, by = 830+pulse*38;
    const ray = ramp(c,bx,by,ax-bx,ay-by,"#ffffff","#6efaff","#1484ff00");
    shape(c,[bx-sign*38,by,bx+sign*38,by,ax,ay],ray);
    for(let i=0;i<6;i++) {
      const a=(t*1.35+i/6)%1;
      const b=clamp(a+.095+pulse*.12);
      const vx=ax-bx+(i%2 ? 24 : -24);
      const vy=ay-by;
      shape(c,[bx+vx*a,by+vy*a,bx+vx*b,by+vy*b],undefined,"#fff",3+pulse*5);
    }
    glow(c,bx,by,108,"#28bfff");
    star(c,bx,by,60);
  }
  glow(c,ax,ay,60+pulse*164,pulse>.1 ? "#ffb331db" : "#52ffff94");
  for(let i=0;i<4;i++){
    c.save();
    c.translate(ax,ay);
    c.rotate(tau*i/4);
    const offset = 64-pulse*28+Math.sin(t*3)*4;
    c.translate(offset,0);
    shape(c,[0,-27,0,27,-12,27,0,27,0,-27,-12,-27],undefined,"#fff",3);
    shape(c,[-9,0,14,0],undefined,"#ff582d",5);
    c.restore();
  }
  if(pulse) {
    for(let i=0;i<18;i++){
      const a=i*2.4, r=(1-pulse)*200*noise(i)+16;
      star(c,ax+Math.sin(a)*r,ay+Math.cos(a)*r,noise(i+5)*24*pulse,"#fff297");
    }
  }
  star(c,ax,ay,11+pulse*68);
}

export function race(f: Frame) {
  const {ctx:c,image,t,pulse,x} = f;
  landscape(f,325,232,795,349,1.21);
  glow(c,644,262,213,"#ffd79470");
  // Draw the road as a continuous ribbon under the segmented glass.
  const lanePath = (lane:number, from=0) => {
    const points:number[] = [];
    for (let i=from; i<=100; i++) {
      const p=trackPoint(i/100,lane);
      points.push(p.x,p.y);
    }
    return points;
  };
  const left=lanePath(-1), right=lanePath(1);
  const road=left.slice();
  for (let i=right.length-2;i>=0;i-=2) road.push(right[i],right[i+1]);
  shape(c,road,ramp(c,0,321,0,590,"#46304700","#61476489","#242844d9","#ab633995","#ffd99c00"));
  for (const s of [-1,1]) {
    shape(c,s===1?right:left,undefined,ramp(c,0,321,0,595,"#fff0","#fff5d9","#fc9029","#fff0"),6);
  }
  c.save();
  c.setLineDash([26,22]);
  c.lineDashOffset=-(t*85+pulse*65);
  shape(c,lanePath(0),undefined,"#ffdc90",5);
  c.restore();

  const scale=1.42-pulse*.12;
  const cx=500+x*19, cy=620-pulse*29;
  glow(c,cx,cy+84,236,"#191532cc",.32);
  for (const s of [-1,1]) {
    const bx=cx+s*91*scale;
    const path=[bx,cy,...lanePath(s*.62,59)];
    for (const [w,color] of [[44,"#ff581d4d"],[15,"#ff6434cf"],[5,"#ffe099"],[2,"#fff"]] as const) {
      shape(c,path,undefined,color,w*(1+pulse*.85));
    }
  }
  // Follow the silhouette of the fox, scarf and convertible in the original
  // 1600 x 900 frame, so acceleration moves them independently of the valley.
  c.save();
  c.translate(cx,cy);
  c.scale(scale,scale);
  c.translate(-800,-700);
  const car = new Path2D("M687 703 Q681 661 704 649 L720 613 L702 611 L684 618 Q684 581 734 590 L728 566 L727 517 L748 531 Q764 526 782 531 L804 516 L802 572 L794 584 L851 584 Q867 585 878 604 L899 640 Q920 663 914 707 Q935 726 914 730 L909 746 L875 750 L753 747 L752 760 L743 761 L737 748 L693 746 L690 732 Q672 723 687 703Z");
  c.clip(car);
  if (image) c.drawImage(image,0,0,1600,900);
  else {
    c.fillStyle=ramp(c,0,520,0,230,"#c57839","#513437","#c5a385","#282638");
    c.fillRect(680,514,250,250);
  }
  c.restore();
  for (const s of [-1,1]) {
    const bx=cx+s*91*scale;
    glow(c,bx,cy,60+pulse*105,"#ff5a17ed");
    star(c,bx,cy,22+pulse*42,"#fff5da");
  }
}
