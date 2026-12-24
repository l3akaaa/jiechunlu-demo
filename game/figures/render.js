'use strict';
// 正交软件光栅。直接从 file:// 打开也能用，不需要显卡。
// 明暗只分三阶，暗部偏冷。墨线背光一侧粗、受光一侧细。
// ink 为 0 时不画线，供小图集自己描边。
function renderFigure(mesh,width,height,angle=.29,pitch=.105,zoom=1,focus=1.69,ink=1,raw=false) {
  const {xyz,norm,color,index}=mesh;
  const size=width*height,rgba=new Uint8ClampedArray(size*4),depths=new Float32Array(size).fill(-100);
  const lights=new Float32Array(size);
  const screen=new Float32Array(xyz.length),shade=new Float32Array(xyz.length/3);
  const a=Math.cos(angle),b=Math.sin(angle),c=Math.cos(pitch),d=Math.sin(pitch);
  const scale=Math.min(height/3.69,width/2.58)*zoom;
  for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i],y=xyz[i+1]-focus,z=xyz[i+2],Z=a*z-b*x;
    screen[i]=width*.5+scale*(x*a+z*b);
    screen[i+1]=height*.5-scale*(c*y-d*Z);
    screen[i+2]=d*y+c*Z;
    const nx=a*norm[i]+b*norm[i+2],ny=norm[i+1],nz=a*norm[i+2]-b*norm[i];
    shade[i/3]=-.36*nx+.56*ny+.74*nz;
  }
  for(let i=0;i<index.length;i+=3){
    const A=index[i],B=index[i+1],C=index[i+2],l=3*A,m=3*B,n=3*C;
    const x=screen[l],y=screen[l+1],z=screen[l+2],x1=screen[m],y1=screen[m+1],x2=screen[n],y2=screen[n+1];
    const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
    if(Math.abs(det)<.00001)continue;
    const left=Math.max(0,Math.ceil(Math.min(x,x1,x2))),right=Math.min(width-1,Math.max(x,x1,x2));
    const top=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bottom=Math.min(height-1,Math.max(y,y1,y2));
    const dz=screen[m+2]-z,ez=screen[n+2]-z,inside=det>0;
    for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++){
      const u=((k-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(k-x)*dy)/det,w=1-u-v;
      if(u<0||v<0||w<0)continue;
      const depth=z+dz*u+ez*v,p=j*width+k;
      if(depth<=depths[p])continue;
      depths[p]=depth;
      const light=shade[A]*w+shade[B]*u+shade[C]*v;
      lights[p]=inside?Math.min(.205,-light*.5):light;
      for(let q=0;q<3;q++)rgba[p*4+q]=color[l+q]*w+color[m+q]*u+color[n+q]*v;
      rgba[p*4+3]=255;
    }
  }
  // 投影：朝光源方向走几步，看有没有更靠前的东西挡着。
  const shadow=new Uint8Array(size);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const p=y*width+x,z=depths[p];
    if(z===-100)continue;
    for(const reach of [.022,.045,.075,.11]){
      const X=Math.round(x-reach*scale*.62),Y=Math.round(y-reach*scale*.8);
      if(X<0||Y<0)break;
      const lift=depths[Y*width+X]-z;
      if(lift>reach*.62+.012&&lift<reach*4.4+.05){shadow[p]=1;break}
    }
  }
  if(raw)return {rgba,lights,depths,shadow,scale};
  const soft=(from,to,x)=>{const t=Math.max(0,Math.min(1,(x-from)/(to-from)));return t*t*(3-2*t)};
  for(let p=0;p<size;p++){
    if(depths[p]===-100)continue;
    let light=lights[p];
    if(shadow[p])light=Math.min(light,.2);
    const mid=soft(.17,.25,light),high=soft(.66,.75,light),k=p*4;
    rgba[k]*=.63+.27*mid+.1*high;
    rgba[k+1]*=.64+.265*mid+.085*high;
    rgba[k+2]*=.71+.21*mid+.05*high;
  }
  if(!ink)return rgba;
  const thin=Math.max(1,Math.round(scale*.0042*ink)),thick=Math.max(1,Math.round(scale*.0088*ink));
  for(let y=thick;y<height-thick;y++)for(let x=thick;x<width-thick;x++){
    const p=y*width+x,z=depths[p];
    if(z===-100)continue;
    const lit=z-Math.min(depths[p-thin],depths[p-width*thin]);
    const dark=z-Math.min(depths[p+thick],depths[p+width*thick]);
    const edge=Math.max(lit,dark);
    if(edge<.052)continue;
    const k=p*4,t=edge>5?.2:edge>.13?.42:.66;
    rgba[k]=rgba[k]*t+13*(1-t);rgba[k+1]=rgba[k+1]*t+10*(1-t);rgba[k+2]=rgba[k+2]*t+14*(1-t);
  }
  return rgba;
}

// 像素小人。先在六倍尺寸上量出每格的底色和受光，再一格定一色，不做平均，边缘才干净。
function pixelFigure(mesh,w,h,angle=.29,pitch=.105,zoom=1,focus=1.3) {
  const n=6,{rgba,lights,depths,shadow,scale}=renderFigure(mesh,w*n,h*n,angle,pitch,zoom,focus,0,true);
  const base=new Float32Array(w*h*3),tone=new Int8Array(w*h).fill(-1),deep=new Float32Array(w*h).fill(-100);
  const bins=new Map();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    bins.clear();let hit=0;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const p=(y*n+j)*w*n+x*n+i;if(depths[p]===-100)continue;
      hit++;
      const r=rgba[p*4],g=rgba[p*4+1],b=rgba[p*4+2],key=(r>>5)*64+(g>>5)*8+(b>>5);
      let q=bins.get(key);if(!q)bins.set(key,q=[0,0,0,0,0,-100]);
      const l=lights[p],t=shadow[p]||l<.16?0:l<.5?1:l<.84?2:3;
      q[0]++;q[1]+=r;q[2]+=g;q[3]+=b;q[4]+=t;q[5]=Math.max(q[5],depths[p]);
    }
    if(hit<n*n*.45)continue;
    let best=null;for(const q of bins.values())if(!best||q[0]>best[0])best=q;
    const p=y*w+x;for(let c=0;c<3;c++)base[p*3+c]=best[1+c]/best[0];
    tone[p]=Math.round(best[4]/best[0]);
    if(mesh.marks&&true){const s=mesh.marks.tone||=mesh.marks.look.skin.match(/../g).map(v=>parseInt(v,16));if(Math.hypot(base[p*3]-s[0],base[p*3+1]-s[1],base[p*3+2]-s[2])<30&&tone[p]<2)tone[p]=tone[p]?2:1}deep[p]=best[5];
  }
  // 孤零零一格的明暗抹掉，色块才成片。
  const calm=tone.slice();
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const p=y*w+x;if(tone[p]<0)continue;
    const near=[tone[p-1],tone[p+1],tone[p-w],tone[p+w]];
    if(near.every(t=>t!==tone[p])){const ok=near.filter(t=>t>=0).sort();if(ok.length)calm[p]=ok[ok.length>>1]}
  }
  const out=new Uint8ClampedArray(w*h*4);
  const put=(p,c)=>{out[p*4]=c[0];out[p*4+1]=c[1];out[p*4+2]=c[2];out[p*4+3]=255};
  // 四阶色带：暗处往靛青走，亮处往暖黄走。
  const ramp=(r,g,b,t)=>{
    const l=.3*r+.59*g+.11*b,s=1;r=l+(r-l)*s;g=l+(g-l)*s;b=l+(b-l)*s;
    const k=[.5,.76,1.04,1.24][t],m=[[26,18,46,.26],[40,28,58,.1],[255,226,178,0],[255,232,186,.14]][t];
    return [r,g,b].map((v,i)=>v*k*(1-m[3])+m[i]*m[3]);
  };
  const at=p=>ramp(base[p*3],base[p*3+1],base[p*3+2],calm[p]);
  for(let p=0;p<w*h;p++)if(calm[p]>=0)put(p,at(p));
  // 里面的折线：前后有落差的地方，靠后的一格压深。
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const p=y*w+x;if(calm[p]<0)continue;
    for(const q of [p+1,p+w])if(calm[q]>=0&&Math.abs(deep[p]-deep[q])>.17){
      const far=deep[p]<deep[q]?p:q;put(far,ramp(base[far*3],base[far*3+1],base[far*3+2],0).map(v=>v*.72));
    }
  }
  // 外圈描一格深边，取邻色压暗。
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=y*w+x;if(calm[p]>=0)continue;
    let q=-1;if(x&&calm[p-1]>=0)q=p-1;else if(x<w-1&&calm[p+1]>=0)q=p+1;else if(y&&calm[p-w]>=0)q=p-w;else if(y<h-1&&calm[p+w]>=0)q=p+w;
    if(q>=0)put(p,[20,15,26].map((v,i)=>v+base[q*3+i]*.1));
  }
  // 点五官。
  const {marks}=mesh;if(!marks)return out;
  const a=Math.cos(angle),b=Math.sin(angle),c=Math.cos(pitch),d=Math.sin(pitch),big=scale/n;
  const flat=([x,y,z])=>{y-=focus;const Z=a*z-b*x;return [w*.5+big*(x*a+z*b),h*.5-big*(c*y-d*Z),d*y+c*Z]};
  const u=marks.unit*big,L=marks.look,rgb=x=>x.match(/../g).map(v=>parseInt(v,16)),skin=rgb(L.skin);
  const seen=([x,y,z])=>{x=Math.round(x-.5);y=Math.round(y-.5);if(x<1||y<1||x>=w-1||y>=h-1)return -1;const p=y*w+x;return calm[p]>=0&&deep[p]<z+.16?p:-1};
  const dot=(p,k)=>{if(p>=0&&calm[p]>=0)put(p,k)};
  const line=[34,22,30],iris=rgb(L.iris),blush=ramp(skin[0]*1.02,skin[1]*.8,skin[2]*.78,2);
  const tall=Math.max(2,Math.round(u*(L.girl?(u>30?.145:.15):.12)*(L.age>1?.7:1))),wide=Math.max(1,Math.round(u*(L.girl?.1:.085)));
  const E=marks.eyes.map(flat),M=flat(marks.mouth),mid=(E[0][0]+E[1][0])/2;
  // 脸上只留一层干净的皮色，发影留一格。
  if(u>30)for(let y=Math.floor(E[0][1]-u*.16);y<=M[1]+u*.05;y++)for(let x=Math.floor(mid-u*.3);x<=mid+u*.3;x++){
    const p=y*w+x;if(calm[p]<0||Math.hypot(base[p*3]-skin[0],base[p*3+1]-skin[1],base[p*3+2]-skin[2])>=38)continue;
    const over=p-w,edge=calm[over]>=0&&base[over*3]<skin[0]*.6;
    put(p,ramp(...skin,edge?1:2));
  }
  const gap=E[1][0]-E[0][0];
  E.forEach((e,i)=>{
    const p=seen(e);if(p<0)return;
    const s=e[0]<mid?-1:1,W=Math.abs(gap)<u*.13?1:wide,x0=(p%w)-(s<0?W-1:0),y0=Math.floor(p/w)-(tall>>1);
    const o=(x,y,k)=>dot((y0+y)*w+x0+x,k);
    if(tall>=5&&W>=3){                           // 放大时画全：上睫、眼白、瞳仁、两点光。
      const out=s<0?0:W-1,inn=s<0?W-1:0,pale=iris.map(v=>Math.min(255,v*1.7+46)),rich=iris.map(v=>Math.min(255,v*1.15+10)),deep2=iris.map(v=>v*.55);
      for(let y=0;y<tall;y++)for(let x=0;x<W;x++){
        if(y===tall-1&&(x===out||x===inn)&&W>3)continue;
        const white=x===out&&y>0&&W>3;
        o(x,y,y===0?line:white?[246,238,228]:y===1?deep2:y>=tall-2?pale:rich);
      }
      const c0=s<0?(W>3?1:0):0,cw=W>3?W-1:W;
      for(let y=2;y<tall-2;y++)o(c0+(cw>>1),y,[26,18,30]);
      o(c0,1,[255,255,255]);if(tall>5)o(c0,2,[255,255,255]);
      o(s<0?-1:W,0,line);if(L.girl){o(s<0?-1:W,-1,line);for(let x=1;x<W-1;x++)o(x,-1,line)}
      for(let x=0;x<=W;x++)o(s<0?x-1:x,-4,rgb(L.hair).map(v=>v*.8+20));
      if(L.girl){o(s<0?-1:W,tall+1,blush);o(s<0?0:W-1,tall+1,blush);o(s<0?1:W-2,tall+1,blush)}
      return;
    }
    for(let y=0;y<tall;y++)for(let x=0;x<W;x++)o(x,y,y===0?line:y>=tall-1&&tall>2?iris.map(v=>Math.min(255,v*1.35+20)):iris.map(v=>v*.8));
    if(tall>2)o(s<0?0:W-1,1,[244,238,230]);
    if(L.girl&&W>1)o(s<0?-1:W,0,line);
    if(!L.girl||u>34)for(let x=-1;x<=W;x++)o(x,-2-(x===(s<0?-1:W)?0:0),rgb(L.hair).map(v=>v*.8));
    if(L.girl)o(s<0?-1:W,tall,blush);
  });
  const m=seen(M);
  if(m>=0){const k=L.girl?[176,72,66]:ramp(skin[0],skin[1]*.72,skin[2]*.7,1);dot(m,k);if(u>24)dot(m+1,k)}
  if(marks.mark){const q=seen(flat(marks.mark));dot(q,[176,50,42]);if(u>24)dot(q-w,[176,50,42])}
  return out;
}
if(typeof module!=='undefined'){module.exports=renderFigure;renderFigure.pixel=pixelFigure}
