// 借春录 · 人物造型。Y 向上，Z 向前，脚下为原点。人物册、图集与 GLB 共用同一套曲面。
// 像素小人，三头高。骨架按常人比例走动出招，最后把身子压短、头放大。五官不建模，由 render.js 按格点上去。
'use strict';
const Sculpt = (() => {
  const {sin,cos,PI,sqrt,abs,max,min,exp,hypot,atan2,asin,floor,sign} = Math, tau=PI*2;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=a=>mul(a,1/(hypot(a[0],a[1],a[2])||1));
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const lerp=(a,b,t)=>a+(b-a)*t;
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const bell=(x,w)=>exp(-((x/w)**2));
  const toward=(p,x,z)=>(p[0]*x+p[2]*z)/(hypot(p[0],p[2])||1);
  const near=a=>atan2(sin(a),cos(a));
  const colors=new Map();
  function rgb(hex) {
    if(Array.isArray(hex))return hex;
    if(!colors.has(hex))colors.set(hex,hex.match(/../g).map(v=>parseInt(v,16)));
    return colors.get(hex);
  }
  const blend=(a,b,t)=>mix(rgb(a),rgb(b),t);
  const INK=[38,31,33];
  // Catmull-Rom, radius or other channels travel with the position.
  function curve(points,t) {
    const last=points.length-1, q=clamp(t)*last,i=min(last-1,floor(q)),k=q-i;
    const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,last)];
    return b.map((x,j)=>x+.5*k*(c[j]-a[j]+k*(2*a[j]-5*x+4*c[j]-d[j]+k*(3*(x-c[j])+d[j]-a[j]))));
  }
  // Monotone interpolation of a body profile: [height, value] pairs from low to high.
  function profile(rows) {
    const n=rows.length,d=[],m=[];
    for(let i=0;i<n-1;i++)d.push((rows[i+1][1]-rows[i][1])/(rows[i+1][0]-rows[i][0]));
    for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return y=>{
      if(y<=rows[0][0])return rows[0][1];
      if(y>=rows[n-1][0])return rows[n-1][1];
      let i=0;while(y>rows[i+1][0])i++;
      const h=rows[i+1][0]-rows[i][0],t=(y-rows[i][0])/h,q=t*t,c=q*t;
      return rows[i][1]*(2*c-3*q+1)+h*m[i]*(c-2*q+t)+rows[i+1][1]*(3*q-2*c)+h*m[i+1]*(c-q);
    };
  }
  function seeded(text) {
    let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);
    return ()=>{h=Math.imul(h^h>>>15,2246822507)+0x9e3779b9|0;return ((h^h>>>13)>>>0)/4294967296};
  }

  // ---- 人物表 ----
  // 一人一主色，另配裤裙、镶边和里衣。脸上的数值都是头高 .66 时的真实尺寸。
  const base={
    h:1,sh:.335,wa:.215,hip:.245,chest:.205,bust:0,lean:0,nod:0,turn:0,fore:0,neck:.092,head:.95,feet:.125,toe:.2,
    skin:'cfa47e',hair:'2d2726',robe:'6b6a5c',under:'44423d',trim:'3b3835',inner:'cdc2ab',belt:'3d3733',shoe:'34302f',
    hem:.36,flare:.16,slv:.115,sleeve:1,slit:0,arms:'hang',hairdo:'knot',legs:'loose',collar:'cross',
    face:{}
  };
  const plain={w:1,jaw:.5,chin:0,cheek:.4,hollow:0,ey:-.012,ex:.088,ew:.074,eo:.024,et:.1,bw:.0085,b:[.046,.058,.046],bl:[.034,.135],
    nl:1,nw:1,mw:.046,mc:0,lip:.25,age:0,beard:''};
  const looks={
    guan:{bangs:'side',locks:0.2,iris:'6b2a22',gem:[[-.19,.2,.1,.045,'d9a441'],[-.215,.13,.12,.035,'c23a30']],sh:.3,wa:.182,hip:.225,chest:.185,bust:.6,neck:.078,skin:'f0c39c',hair:'2b2026',robe:'b23a34',under:'33303e',trim:'e2bd7c',inner:'f4ead2',belt:'c89a45',
      hem:0.66,flare:0.24,slv:0.09,slit:1.5,arms:'hip',hairdo:'tail',legs:'wrap',bracer:'4a3830',
      face:{w:.965,jaw:.45,cheek:.75,eo:.0225,et:.2,ew:.078,bw:.0095,b:[.04,.06,.056],mw:.044,mc:-.05,lip:.5,nl:1.02,nw:.9}},
    boat:{bangs:'swept',iris:'33302e',h:.99,sh:.385,wa:.235,hip:.25,chest:.225,neck:.104,skin:'cd9566',hair:'2b2725',robe:'41607f',under:'4d5254',trim:'29405a',inner:'d9cdb2',belt:'5b4a3c',shoe:'8d7750',
      hem:1.13,flare:.2,slv:.115,sleeve:.55,arms:'hang',hairdo:'tail',tail:.62,ribbon:'4478ac',legs:'rolled',hat:'cone',hatback:1,bracer:'5d4634',patch:1,
      face:{w:1.04,jaw:.98,chin:.5,cheek:.45,hollow:.12,eo:.0185,ew:.08,et:.12,bw:.0125,b:[.04,.055,.052],mw:.052,mc:.22,lip:.12,nl:1.05,nw:1.05}},
    demon:{bangs:'part',locks:0.16,iris:'6e4a2c',h:1.045,sh:.34,wa:.2,hip:.225,chest:.185,neck:.084,skin:'efd0b4',hair:'25232e',robe:'3a3a50',under:'24242f',trim:'a8483a',inner:'cfc3b0',belt:'a8483a',shoe:'26262a',
      hem:.2,flare:.14,slv:.16,arms:'lantern',hairdo:'loose',coat:'2c2c40',
      face:{w:.93,jaw:.3,cheek:.65,hollow:.5,eo:.019,et:.14,ew:.08,b:[.036,.052,.05],bw:.008,mw:.042,mc:-.12,lip:.2,nl:1.12,nw:.85,mark:1}},
    paper:{bangs:'full',locks:0.04,iris:'3d5a63',h:.925,sh:.272,wa:.175,hip:.215,chest:.17,bust:.3,neck:.07,head:1.045,skin:'f6d2b0',hair:'3b2a2c',robe:'9fc4c6',under:'efe6cf',trim:'4f7f86',inner:'fbf3dd',belt:'d0705a',shoe:'5c5a55',
      hem:1.27,flare:0.24,slv:.15,skirt:.17,skirtFlare:0.3,arms:'swallow',hairdo:'braids',
      face:{w:1,jaw:.25,cheek:.15,eo:.029,ew:.072,et:.02,b:[.054,.063,.05],bw:.0065,mw:.036,mc:.25,lip:.4,nl:.86,nw:.85}},
    du:{bangs:'part',locks:0.32,iris:'3f5236',gem:[[.2,.12,.08,.04,'8fb27a']],h:.97,sh:.295,wa:.2,hip:.24,chest:.185,bust:.5,neck:.077,skin:'edc19a',hair:'3a2e33',robe:'86a98a',under:'536a58',trim:'3f5a48',inner:'efe6c8',belt:'b08a4a',shoe:'4b4a40',
      hem:.82,flare:.2,slv:.12,sleeve:.86,skirt:.24,skirtFlare:.16,arms:'herb',hairdo:'low',basket:1,streak:1,
      face:{w:1.01,jaw:.4,cheek:.5,eo:.018,et:-.12,b:[.05,.06,.038],bw:.0065,mw:.044,mc:.22,lip:.28,age:1}},
    qi:{bangs:'part',locks:0.14,iris:'3d5268',h:1.075,sh:.325,wa:.19,hip:.215,chest:.18,neck:.084,skin:'f0cfb0',hair:'2a2a36',robe:'e6e2d6',under:'8fa6b4',trim:'5f86a0',inner:'fbf7ea',belt:'5f86a0',shoe:'4a4d50',
      hem:.18,flare:.13,slv:.2,slit:.6,arms:'sleeves',hairdo:'crown',pendant:'6f8b7d',
      face:{w:.92,jaw:.42,cheek:.5,hollow:.3,eo:.02,et:.06,b:[.04,.047,.043],bw:.009,mw:.04,mc:-.1,lip:.18,nl:1.14,nw:.82}},
    tea:{bangs:'side',locks:0.02,iris:'4a3026',h:.935,sh:.305,wa:.245,hip:.28,chest:.215,bust:.8,neck:.086,skin:'ecbd94',hair:'3a2b2a',robe:'a86a44',under:'5a5650',trim:'54423a',inner:'cfc5ae',belt:'d8c79a',shoe:'443d38',
      hem:.95,flare:.2,slv:.115,sleeve:.78,skirt:.26,skirtFlare:.14,arms:'cup',hairdo:'bun',apron:'e2d8bd',band:'c25a40',
      face:{w:1.08,jaw:.5,cheek:.2,eo:.021,et:-.03,b:[.052,.061,.045],bw:.007,mw:.05,mc:.4,lip:.35,nl:.92,nw:1.08,age:.5}},
    old:{h:.95,sh:.325,wa:.235,hip:.245,chest:.215,lean:.36,fore:.06,nod:-.2,neck:.083,skin:'d7a67e',hair:'b3ada2',robe:'6b6547',under:'423f3c',trim:'4a4632',inner:'b3aa95',belt:'7d6a4c',shoe:'7c6a4c',
      hem:.95,flare:.17,slv:.125,sleeve:.85,arms:'behind',hairdo:'thin',legs:'wrap',patch:2,rope:1,
      face:{w:.98,jaw:.35,cheek:.8,hollow:1,eo:.015,et:-.16,b:[.044,.052,.03],bw:.0115,mw:.044,mc:-.05,lip:.05,nl:1.1,nw:1.2,age:2,beard:'long'}},
    jade:{bangs:'full',locks:0.03,iris:'35504a',h:.89,sh:.262,wa:.178,hip:.212,chest:.168,bust:.2,neck:.069,head:1.06,skin:'f2c7a0',hair:'33282c',robe:'5fa08a',under:'e2dcc0',trim:'3b6f62',inner:'d3cab5',belt:'d88a4a',shoe:'4c4a43',
      hem:1.24,flare:.2,slv:.105,sleeve:.85,skirt:.3,skirtFlare:.17,arms:'front',hairdo:'loops',
      face:{w:1.03,jaw:.3,cheek:.1,eo:.027,ew:.07,et:.04,b:[.05,.055,.044],bw:.0075,mw:.038,mc:.15,lip:.35,nl:.84,nw:.95}},
    monk:{h:.985,sh:.335,wa:.225,hip:.24,chest:.205,neck:.096,skin:'dfae82',hair:'5a514b',robe:'c08f45',under:'5b5242',trim:'63543c',inner:'a2957b',belt:'5d4e39',shoe:'6e6046',
      hem:.34,flare:.14,slv:.15,arms:'palms',hairdo:'bald',legs:'wrap',kasaya:'a04f32',beads:1,
      face:{w:1.02,jaw:.65,cheek:.45,eo:.018,et:-.04,b:[.046,.055,.041],bw:.01,mw:.047,mc:0,lip:.12,nw:1.12,age:.6}},
    straw:{h:.96,sh:.35,wa:.225,hip:.24,chest:.205,lean:.05,neck:.094,skin:'cd9566',hair:'332c28',robe:'99955f',under:'54524b',trim:'6f6c45',inner:'b8ad94',belt:'5e5040',shoe:'8a7650',
      hem:1.02,flare:.17,slv:.11,sleeve:.6,hairdo:'short',legs:'rolled',hat:'brim',basket:1,arms:'straps',
      face:{w:1.02,jaw:.55,cheek:.6,hollow:.45,eo:.018,b:[.044,.052,.04],bw:.009,mw:.048,mc:.1,lip:.08,nw:1.18,age:1,beard:'stub'}},
    wrap:{h:.98,sh:.405,wa:.275,hip:.28,chest:.25,neck:.115,skin:'d59d72',hair:'2c2624',robe:'5d7593',under:'47474a',trim:'46566c',inner:'b7ac95',belt:'4e4036',
      hem:1.06,flare:.17,slv:.125,sleeve:.5,arms:'fists',hairdo:'cloth',band:'66788f',legs:'wrap',apron:'6a5138',
      face:{w:1.1,jaw:.95,chin:.5,cheek:.35,eo:.0195,b:[.037,.047,.043],bw:.013,mw:.056,mc:-.08,lip:.1,nw:1.3,age:.7,beard:'stub'}},
    pine:{bangs:'rough',sh:.345,wa:.21,neck:.092,skin:'e0ae82',robe:'4f7a56',under:'41443d',trim:'465347',inner:'bfb79f',belt:'8a6238',
      hem:.62,flare:.18,slv:.085,slit:.8,hairdo:'knot',legs:'wrap',strap:'5d4936',bracer:'473c33',
      face:{w:.97,jaw:.6,cheek:.55,hollow:.2,et:.12,b:[.039,.055,.05],bw:.01,mw:.046,mc:-.05,nl:1.05,beard:'goat'}},
    clay:{h:.965,sh:.375,wa:.3,hip:.29,chest:.26,neck:.112,skin:'d9a47a',robe:'ab8f4a',under:'4a4441',trim:'5c4534',inner:'bcae95',belt:'6b4a34',
      hem:.7,flare:.12,slv:.13,hairdo:'knot',legs:'wrap',arms:'belt',
      face:{w:1.14,jaw:.9,cheek:.15,eo:.019,b:[.043,.06,.052],bw:.0125,mw:.052,mc:.1,nw:1.25,age:.6,beard:'lip'}},
    flax:{h:.99,sh:.33,wa:.205,neck:.088,skin:'e2b48c',robe:'b8ab84',under:'5f5b51',trim:'7a735f',inner:'c9c0aa',belt:'5b5850',
      hem:.98,flare:.17,slv:.115,sleeve:.9,hairdo:'knot',towel:'b2ab98',
      face:{w:.96,jaw:.35,cheek:.45,hollow:.35,eo:.023,b:[.05,.059,.042],bw:.0075,mw:.042,nl:1.06,age:.4,beard:'lip'}},
    reed:{h:.955,sh:.34,wa:.21,lean:.07,neck:.09,skin:'c08d62',hair:'2b2826',robe:'80484c',under:'4c4840',trim:'5a3034',inner:'a99d86',belt:'8f6a42',shoe:'8a7650',
      hem:1.06,flare:.17,slv:.105,sleeve:.55,hairdo:'knot',band:'6b6253',legs:'rolled',arms:'fists',patch:1,strap:'5b4b39',
      face:{w:.98,jaw:.5,cheek:.85,hollow:.75,eo:.018,et:-.04,b:[.045,.055,.038],bw:.0085,mw:.049,nw:1.18,age:.5}},
    slate:{h:1.02,sh:.32,wa:.2,neck:.085,skin:'e8bf9a',hair:'3a3634',robe:'6f8ea0',under:'4b5358',trim:'3f4a51',inner:'d0c9b8',belt:'3f4a51',
      hem:.17,flare:.12,slv:.19,hairdo:'scholar',arms:'back',
      face:{w:.93,jaw:.3,cheek:.6,hollow:.45,eo:.02,et:-.02,b:[.049,.056,.041],bw:.0075,mw:.041,nl:1.12,nw:.9,age:1,beard:'three'}},
    indigo:{bangs:'side',h:1.01,sh:.34,wa:.2,neck:.088,skin:'e6b58c',robe:'345f96',under:'383c45',trim:'2c3747',inner:'c8c0ac',belt:'c08a4a',
      hem:.55,flare:.18,slv:.082,slit:.9,hairdo:'ribbon',legs:'wrap',bracer:'3c3a3c',arms:'fists',
      face:{w:.96,jaw:.6,cheek:.35,eo:.023,et:.1,b:[.043,.058,.05],bw:.0095,mw:.045,nl:1.02}},
    ochre:{bangs:'rough',h:.97,sh:.365,wa:.23,chest:.22,neck:.1,skin:'dba274',robe:'c48a3c',under:'574a3c',trim:'755a39',inner:'c3b79c',belt:'57423a',
      hem:1.02,flare:.2,slv:.115,sleeve:.62,hairdo:'cloth',band:'a8482f',legs:'wrap',arms:'fists',
      face:{w:1.06,jaw:.75,chin:.3,cheek:.3,eo:.025,b:[.047,.059,.05],bw:.011,mw:.052,mc:.2,nw:1.15,nl:.95}},
    plum:{bangs:'part',locks:0.12,iris:'4a2f4a',gem:[[-.2,.21,.07,.045,'e6c15a'],[-.22,.12,.09,.03,'c8506a']],h:.965,sh:.288,wa:.185,hip:.235,chest:.18,bust:.6,neck:.075,skin:'f0c8a6',hair:'2e2430',robe:'8a4f78',under:'4e4a66',trim:'5c3358',inner:'f2e8d6',belt:'d6b565',
      hem:.7,flare:.16,slv:.135,skirt:.15,skirtFlare:.17,coat:'8a4f78',hairdo:'high',arms:'front',
      face:{w:.97,jaw:.35,cheek:.45,eo:.022,ew:.078,et:.1,b:[.046,.06,.047],bw:.006,mw:.04,mc:.02,lip:.5,nw:.9,age:.3}},
    // 北岭与京城来的人，外加一老一小。
    general:{h:1.05,sh:.4,wa:.27,hip:.275,chest:.25,neck:.112,skin:'cd9a72',hair:'39322f',robe:'7a3f36',under:'3f3c3a',trim:'3a3431',inner:'a4998a',belt:'453529',
      hem:.5,flare:.17,slv:.085,slit:1,hairdo:'helm',legs:'wrap',bracer:'46423f',armor:'7f858c',fur:'a8977c',arms:'belt',
      face:{w:1.06,jaw:.95,chin:.4,cheek:.7,hollow:.4,eo:.0185,b:[.034,.05,.05],bw:.013,mw:.05,mc:-.18,nl:1.08,nw:1.15,age:1,beard:'full',scar:1}},
    official:{h:1.02,sh:.33,wa:.245,hip:.255,chest:.21,neck:.09,skin:'ecc6a2',robe:'1f6a70',under:'40484a',trim:'263c42',inner:'cfc8b8',belt:'3b302a',
      hem:.17,flare:.13,slv:.2,hairdo:'gauze',collar:'round',arms:'sleeves',plaque:'d9b04c',
      face:{w:1,jaw:.45,cheek:.3,eo:.0185,et:.04,b:[.05,.056,.043],bw:.007,mw:.039,mc:-.06,nl:1.08,nw:.95,age:.6,beard:'three'}},
    keeper:{h:1.03,sh:.33,wa:.2,neck:.084,skin:'cda482',hair:'8d877d',robe:'6f8074',under:'55564f',trim:'4d5049',inner:'a8a292',belt:'7b6a4b',shoe:'8a7650',
      hem:.42,flare:.13,slv:.12,hairdo:'wild',legs:'wrap',cape:'a8905a',staff:1,arms:'staff',
      face:{w:.94,jaw:.4,cheek:.8,hollow:.8,eo:.0175,et:-.05,b:[.041,.053,.041],bw:.011,mw:.043,mc:-.05,nl:1.12,age:1.6,beard:'long'}},
    guard:{h:.985,sh:.365,wa:.24,chest:.22,neck:.102,skin:'d29f76',robe:'8a8468',under:'3f3e3d',trim:'3a3532',inner:'aba18c',belt:'b0402f',vest:'3d4a5c',
      hem:1,flare:.17,slv:.085,hairdo:'cloth',band:'363739',legs:'wrap',bracer:'4b4039',arms:'fists',
      face:{w:1.05,jaw:.8,chin:.2,cheek:.45,eo:.019,et:.06,b:[.038,.051,.049],bw:.012,mw:.05,mc:-.15,nw:1.18,beard:'lip'}},
    granny:{h:.875,sh:.29,wa:.235,hip:.265,chest:.2,bust:.4,lean:.24,fore:.04,nod:-.14,neck:.073,head:1.03,skin:'dcb08a',hair:'aaa49a',robe:'5c5a63',under:'4f4e50',trim:'3f3d45',inner:'b9b09d',belt:'55504c',
      hem:.84,flare:.18,slv:.125,skirt:.28,skirtFlare:.12,hairdo:'low',arms:'front',patch:1,
      face:{w:1.03,jaw:.4,cheek:.7,hollow:.85,eo:.0145,et:-.2,b:[.05,.056,.036],bw:.0055,mw:.041,mc:.12,lip:.1,nl:1,nw:1.1,age:2}},
    girl:{bangs:'full',iris:'3a2e28',h:.76,sh:.262,wa:.185,hip:.205,chest:.17,neck:.069,head:1.2,skin:'f6cfaa',hair:'3a2c2c',robe:'d2a04e',under:'56786e',trim:'8f6630',inner:'d0c7b0',belt:'c2452f',shoe:'4d463d',
      hem:.98,flare:.22,slv:.12,hairdo:'loops',arms:'front',
      face:{w:1.06,jaw:.2,cheek:.05,eo:.03,ew:.074,et:0,b:[.055,.061,.05],bw:.0065,mw:.034,mc:.05,lip:.35,nl:.76,nw:.9}},
    // 开头用到的人：小时候的沈渡、练武的沈渡、他爹、老帮主，还有扮成小子的陆青萍。
    boy:{bangs:'swept',iris:'33302e',h:.74,sh:.275,wa:.19,hip:.2,chest:.175,neck:.07,head:1.17,skin:'d8a075',hair:'2b2725',robe:'8b8373',under:'5a5750',trim:'5a6572',inner:'cfc2a4',belt:'b2935f',shoe:'8d7750',
      hem:1.13,flare:.2,slv:.115,sleeve:.6,arms:'hang',hairdo:'tail',tail:.26,stray:1,ribbon:'4478ac',legs:'rolled',patch:2,
      face:{w:1.03,jaw:.4,cheek:.12,eo:.0235,ew:.074,et:.08,b:[.045,.056,.051],bw:.0115,mw:.042,mc:-.02,lip:.15,nl:.78,nw:.95}},
    lad:{bangs:'swept',iris:'33302e',h:.88,sh:.325,wa:.205,hip:.22,chest:.195,neck:.086,head:1.07,skin:'d9a273',hair:'2b2725',robe:'5a7488',under:'4d5254',trim:'34495c',inner:'d9cdb2',belt:'5b4a3c',shoe:'6e6046',
      hem:1.1,flare:.18,slv:.1,sleeve:.55,arms:'fists',hairdo:'tail',tail:.46,ribbon:'4478ac',legs:'wrap',patch:1,
      face:{w:1.0,jaw:.55,cheek:.3,eo:.021,ew:.077,et:.1,bw:.0118,b:[.042,.055,.052],mw:.046,mc:-.02,lip:.15,nl:.9,nw:1.05}},
    shen:{bangs:'part',h:1.0,sh:.375,wa:.23,hip:.25,chest:.22,neck:.1,skin:'d29a6c',hair:'2f2a28',robe:'3a5a7c',under:'4a4d4e',trim:'26384c',inner:'d8ccb0',belt:'5b4a3c',shoe:'8a7650',
      hem:1.05,flare:.18,slv:.12,sleeve:.6,arms:'hang',hairdo:'knot',tie:'a08a5c',legs:'rolled',patch:1,
      face:{w:1.03,jaw:.75,chin:.35,cheek:.4,hollow:.25,eo:.02,b:[.044,.054,.045],bw:.011,mw:.053,mc:.3,lip:.12,nw:1.15,age:.7,beard:'short'}},
    chuan:{h:1.06,sh:.42,wa:.3,hip:.29,chest:.265,neck:.115,skin:'cb9468',hair:'8f8a84',robe:'4b4846',under:'3f3b3a',trim:'3a2a28',inner:'c9bda2',belt:'2f2a2a',shoe:'3c3634',
      hem:.5,flare:.18,slv:.13,slit:.8,coat:'6e3b3e',hairdo:'knot',legs:'wrap',bracer:'5e3a2a',arms:'belt',
      face:{w:1.12,jaw:.95,chin:.4,cheek:.4,hollow:.3,eo:.0195,b:[.04,.056,.052],bw:.0145,mw:.055,mc:.12,nl:1.08,nw:1.25,age:1.2,beard:'full',scar:1}},
    lu:{bangs:'rough',iris:'3a3430',h:.955,sh:.305,wa:.2,hip:.22,chest:.18,neck:.078,head:1.02,girl:1,skin:'e6b48a',hair:'2c2829',robe:'6f8a98',under:'4b4f52',trim:'46545c',inner:'d3c8ae',belt:'7a5f42',shoe:'6e6046',
      hem:1.05,flare:.17,slv:.115,sleeve:.65,arms:'fists',hairdo:'cloth',band:'5a6468',legs:'wrap',patch:2,
      face:{w:.98,jaw:.42,cheek:.3,eo:.0265,ew:.074,et:.08,b:[.046,.058,.05],bw:.0095,mw:.042,mc:.12,lip:.25,nl:.92,nw:.92}},
    // 镇上三个半大孩子：领头的壮，一个高瘦，一个矮胖。都是寻常人家，衣裳旧而整齐。
    tough:{bangs:'part',iris:'33302e',h:.87,sh:.375,wa:.265,hip:.255,chest:.235,neck:.098,head:1.08,skin:'c98f61',hair:'33291f',robe:'c0a878',under:'5b4c3a',trim:'5e472c',inner:'ddcfae',belt:'54402c',shoe:'6b5a40',
      hem:1.16,flare:.2,slv:.125,sleeve:.6,coat:'84603c',arms:'fists',hairdo:'knot',tie:'6f3f2c',legs:'wrap',
      face:{w:1.12,jaw:.88,chin:.4,cheek:.2,eo:.0225,ew:.074,b:[.042,.056,.05],bw:.0135,mw:.05,mc:.12,lip:.12,nl:.85,nw:1.15}},
    lanky:{bangs:'swept',iris:'33302e',h:.93,sh:.292,wa:.18,hip:.2,chest:.168,neck:.076,head:1.02,skin:'dcae82',hair:'3a2d24',robe:'6b7763',under:'69614f',trim:'4d5a45',inner:'d2c7a8',belt:'6b5a40',shoe:'7d6c4c',
      hem:1.14,flare:.15,slv:.092,sleeve:.42,arms:'hang',hairdo:'tail',tail:.2,stray:1,ribbon:'8a6f49',legs:'rolled',patch:1,
      face:{w:.96,jaw:.72,chin:.3,cheek:.4,eo:.023,ew:.074,b:[.048,.061,.056],bw:.0115,mw:.046,mc:.2,lip:.12,nl:1.05,nw:.9}},
    stub:{iris:'33302e',h:.775,sh:.335,wa:.3,hip:.28,chest:.245,neck:.094,head:1.17,skin:'e0ac7e',hair:'2c2623',robe:'7c3c35',under:'5a5348',trim:'5b2b28',inner:'dccfae',belt:'4e3c2e',shoe:'6a583e',
      hem:1.08,flare:.25,slv:.135,sleeve:.62,arms:'belt',hairdo:'cloth',band:'857456',legs:'loose',
      face:{w:1.2,jaw:.6,cheek:0,eo:.024,ew:.07,b:[.05,.058,.05],bw:.0095,mw:.046,mc:.4,lip:.18,nl:.75,nw:1.05}},
    han:{bangs:'side',locks:0.02,iris:'4a3026',h:.935,sh:.305,wa:.245,hip:.28,chest:.215,bust:.8,neck:.086,skin:'ecbd94',hair:'3a2b2a',robe:'8a6d42',under:'5a5650',trim:'6a5230',inner:'cfc5ae',belt:'e0d8c6',shoe:'443d38',
      hem:.95,flare:.2,slv:.115,sleeve:.78,skirt:.26,skirtFlare:.14,arms:'front',hairdo:'cloth',apron:'ece6d8',band:'4f7f78',
      face:{w:1.08,jaw:.5,cheek:.2,eo:.021,et:-.03,b:[.052,.061,.045],bw:.007,mw:.05,mc:.4,lip:.35,nl:.92,nw:1.08,age:.5}},
    chief:{bangs:'rough',sh:.345,wa:.21,neck:.092,skin:'e3b58c',band:'2a2b2f',robe:'2f6066',under:'41443d',trim:'2b2d31',inner:'bfb79f',belt:'2b2d31',
      hem:.62,flare:.18,slv:.085,slit:.8,hairdo:'cloth',legs:'wrap',strap:'5d4936',bracer:'473c33',
      face:{w:.97,jaw:.6,cheek:.55,hollow:.2,et:.12,b:[.039,.055,.05],bw:.01,mw:.046,mc:-.05,nl:1.05,beard:'lip'}},
    veteran:{h:.95,sh:.325,wa:.235,hip:.245,chest:.215,lean:.14,fore:.03,nod:-.06,neck:.083,skin:'d7a67e',hair:'77746f',robe:'868a80',under:'423f3c',trim:'5f6a58',inner:'b3aa95',belt:'7d6a4c',shoe:'7c6a4c',
      hem:.95,flare:.17,slv:.125,sleeve:.85,arms:'behind',hairdo:'knot',legs:'wrap',patch:2,
      face:{w:.98,jaw:.35,cheek:.8,hollow:1,eo:.015,et:-.16,b:[.044,.052,.03],bw:.0115,mw:.044,mc:-.05,lip:.05,nl:1.1,nw:1.2,age:2,beard:'goat'}},
    teller:{h:1.03,sh:.33,wa:.2,neck:.084,skin:'cda482',hair:'6c6a68',robe:'a09d94',under:'55564f',trim:'45464a',inner:'a8a292',belt:'7b6a4b',shoe:'8a7650',
      hem:1.0,band:'2d2d31',flare:.13,slv:.12,hairdo:'cloth',legs:'wrap',arms:'front',
      face:{w:.94,jaw:.4,cheek:.8,hollow:.8,eo:.0175,et:-.05,b:[.041,.053,.041],bw:.011,mw:.043,mc:-.05,nl:1.12,age:1.6,beard:'goat'}}
  };
  const SQUASH=.86,HEAD=1.5,HIP=1.34,LEG=1.22;     // 身子压到几成，头放大几倍，胯多高，腿抻几成。
  const ready=new Map();
  function look(id) {
    if(!ready.has(id)){
      const own=looks[id]||looks.indigo;
      const c={...base,...own,face:{...plain,...own.face}};
      c.sh*=.95;ready.set(id,c);
    }
    return ready.get(id);
  }

  // ---- 头骨 ----
  function skull(c) {
    const f=c.face,w=f.w,j=f.jaw;
    const W=profile([[-.35,.05*w],[-.33,(.066+.028*j)*w],[-.27,(.116+.034*j)*w],[-.2,(.156+.03*j)*w],[-.1,(.192+.012*j)*w],[-.03,.208*w],[.08,.214*w],[.18,.2*w],[.26,.152*w],[.31,.088*w],[.335,.01]]);
    const F=profile([[-.35,.12],[-.33,.17+.02*f.chin],[-.27,.198+.012*f.chin],[-.2,.198],[-.1,.205],[.02,.212],[.1,.216],[.18,.2],[.25,.158],[.31,.09],[.335,.01]]);
    const B=profile([[-.35,.05],[-.24,.13],[-.14,.17],[0,.225],[.1,.238],[.18,.225],[.26,.168],[.31,.1],[.335,.01]]);
    const tip=-.052-.052*f.nl;
    function bump(x,y) {
      const a=abs(x);
      let d=0;
      if(y<.035){
        const t=clamp((.035-y)/(.035-tip));
        const ridge=y>=tip?lerp(.004,.05,t**1.25):.05*exp(-(((y-tip)/.017)**2));
        d+=.15*ridge*bell(x,lerp(.02,.027,t)*(.6+.4*f.nw));
        d+=.017*bell(a-.027*f.nw,.013)*bell(y-tip-.004,.015);
      }
      d-=.016*bell(a-f.ex,.05)*bell(y-f.ey-.004,.03);
      d+=.009*bell(a-.07,.065)*bell(y-.05,.02);
      d+=.016*f.cheek*bell(a-.135,.042)*bell(y+.062,.036);
      d-=.02*f.hollow*bell(a-.128,.036)*bell(y+.15,.05);
      d+=.011*bell(x,.05)*bell(y+.183,.022);
      d-=.006*bell(x,.05)*bell(y+.222,.012);
      d+=.012*(f.chin+.35)*bell(x,.05)*bell(y+.278,.03);
      return d;
    }
    function front(x,y) {
      const q=clamp(abs(x)/W(y),0,.999);
      return F(y)*(1-q*q)**.42+bump(x,y);
    }
    return {W,F,B,bump,front,tip};
  }

  const memory=new Map();
  function build(id,step=0,pose=null,gait=null) {
    let c=look(id);
    // 动手前先把袍角掖起，腿上才看得出劲。
    if(pose)c={...c,hem:max(c.hem,c.skirt?.8:.66),skirt:c.skirt?max(c.skirt,.5):0,slit:max(c.slit,c.skirt?0:.9),arms:c.arms};
    const f=c.face,tiny=true,walk=gait&&!gait.still?gait:null,S=skull(c);
    const phase=walk?.phase||0,run=walk?.run||false,swing=walk?cos(phase):0;
    const sit=pose?.sit||0,kick=pose?.kick||0;
    let xyz=[],norm=[],color=[],index=[];
    const parts=[];
    let X=p=>p;                                  // Current bone. Every surface passes through it.
    const same=p=>p;
    const at=(T,fn)=>{const old=X;X=T;fn();X=old};
    function part(name){parts.push({name,start:index.length,base:xyz.length/3})}

    function grid(n,m,point,paint,wrap=true) {
      const start=xyz.length/3,w=wrap?n:n+1;
      for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
        const u=i/n,v=j/m,p=point(u,v),q=X(p);
        xyz.push(q[0],q[1],q[2]);
        let k=rgb(typeof paint==='function'?paint(u,v,p):paint);
        const t=p[3]||0;                         // Fold shadow, painted rather than lit.
        if(t)k=[k[0]*(1-.44*t),k[1]*(1-.43*t),k[2]*(1-.37*t)];
        color.push(k[0],k[1],k[2]);
      }
      const v3=(i,j)=>{const a=(start+j*w+i)*3;return [xyz[a],xyz[a+1],xyz[a+2]]};
      for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
        const lo=wrap?(i+w-1)%w:max(0,i-1),hi=wrap?(i+1)%w:min(w-1,i+1);
        let dx=sub(v3(hi,j),v3(lo,j)),dy=sub(v3(i,min(m,j+1)),v3(i,max(0,j-1)));
        if(hypot(...dx)<1e-7)dx=sub(v3(hi,j?j-1:1),v3(lo,j?j-1:1));
        const nn=unit(cross(dx,dy));
        norm.push(...(nn.some(Boolean)?nn:[0,1,0]));
        if(j===m||i===n)continue;
        const a=start+j*w+i,b=start+j*w+hi;
        if(hypot(...sub(v3(i,j),v3(hi,j)))>1e-7)index.push(a,b,a+w);
        if(hypot(...sub(v3(i,j+1),v3(hi,j+1)))>1e-7)index.push(b,b+w,a+w);
      }
    }
    // Rigid pieces are sculpted once, then carried by their bone.
    function rigid(key,T,fn) {
      let m=memory.get(key);
      if(!m){
        const keep=[xyz,norm,color,index],old=X;
        [xyz,norm,color,index]=[[],[],[],[]];X=same;fn();
        m={xyz,norm,color,index};
        [xyz,norm,color,index]=keep;X=old;memory.set(key,m);
      }
      const start=xyz.length/3,o=T([0,0,0]);
      for(let i=0;i<m.xyz.length;i+=3){
        const p=T([m.xyz[i],m.xyz[i+1],m.xyz[i+2]]),d=sub(T([m.norm[i],m.norm[i+1],m.norm[i+2]]),o),q=unit([d[0],d[1]*SQUASH,d[2]]);
        xyz.push(p[0],p[1],p[2]);norm.push(q[0],q[1],q[2]);
        color.push(m.color[i],m.color[i+1],m.color[i+2]);
      }
      for(const i of m.index)index.push(i+start);
    }
    function ball(paint,x,y,z,rx,ry=rx,rz=rx,angle=0,n=14) {
      grid(n,Math.ceil(n*.65),(u,v)=>{
        const a=u*tau,b=(v-.5)*PI,A=rx*cos(b)*sin(a),C=ry*sin(b);
        return [x+A*cos(angle)-C*sin(angle),y+A*sin(angle)+C*cos(angle),z+rz*cos(a)*cos(b)];
      },paint);
    }
    // [height, half width, half depth, offset X, offset Z]
    function lathe(paint,rows,n=28,ripple) {
      grid(n,rows.length-1,(u,v)=>{
        const j=Math.round(v*(rows.length-1)),[y,w,d=w,x=0,z=0]=rows[j],a=u*tau;
        const k=ripple?ripple(a,j):0;
        return [x+(w+k)*sin(a),y,z+(d+k)*cos(a)];
      },paint);
    }
    // A tube along a curve. Points are [x,y,z,r]. mod(a,t) returns [radius factor, fold shade].
    function tube(paint,points,o={}) {
      const {r=.01,flat=1,n=8,steps=3,side:first,mod,shift}=o;
      const m=(points.length-1)*steps;
      let side=first;
      const frames=Array.from({length:m+1},(_,i)=>{
        const t=i/m,p=curve(points,t),axis=unit(sub(curve(points,t+.002),curve(points,t-.002)));
        if(!side)side=abs(axis[2])>.95?[1,0,0]:cross([0,0,1],axis);
        const up=unit(cross(axis,side));side=unit(cross(up,axis));
        return [p,side,up,max(.0001,p[3]??r),axis];
      });
      grid(n,m,(u,v)=>{
        const [p,x,y,R,axis]=frames[Math.round(v*m)],a=u*tau,k=mod?mod(a,v):[1,0];
        const q=[p[0]+(x[0]*cos(a)+y[0]*flat*sin(a))*R*k[0],p[1]+(x[1]*cos(a)+y[1]*flat*sin(a))*R*k[0],p[2]+(x[2]*cos(a)+y[2]*flat*sin(a))*R*k[0]];
        if(shift)shift(q,p,axis,v);
        q.push(k[1]);
        return q;
      },paint);
    }
    function ring(paint,x,y,z,w,h,r,upright=false) {
      tube(paint,Array.from({length:25},(_,i)=>[x+w*sin(i*PI/12),y+(upright?h*cos(i*PI/12):0),z+(upright?0:h*cos(i*PI/12))]),{r,n:6,steps:1});
    }
    const mod=(k,d,s=0)=>(a,t)=>{const q=cos(a*k+s);return [1+d*q,clamp(-q)*.5]};

    // ---- 骨架 ----
    // Lowest when both feet carry the weight, highest over the standing leg.
    const stride=(run?.5:.41)*(c.lean>.2?.72:1);
    const hipHeight=1.42;
    let pelvis=[0,hipHeight,0],yawP=0,yawC=0,lean=c.lean,roll=0;
    if(walk){
      pelvis=[.034*sin(phase),(run?1.285:1.352)+(run?.085:.052)*sin(phase)**2,0];
      yawP=-.13*swing;yawC=(run?.24:.15)*swing;roll=-.028*sin(phase);
      lean+=run?.19:.045;
    }
    if(pose){lean+=pose.lean;yawP=pose.twist?pose.twist*.35:0;yawC=pose.twist||0}
    if(!walk&&!pose&&c.arms==='hip')roll=.02;
    const L1=.655,L2=.64;
    const ankles=[];
    for(const s of [-1,1]){
      let ankle=[s*c.feet,.13,s*.03],pitch=0,yaw=s*c.toe;
      if(walk){
        const a=(phase+(s<0?PI:0))%tau,u=a/PI;
        if(u<1){
          const off=smooth(.68,1,u);              // The heel peels away before the toe.
          ankle=[s*c.feet*.8,.13+off*(run?.13:.085),stride*(1-2*u)];
          pitch=off*(run?.8:.62)-.3*(1-smooth(0,.16,u));
        }else{
          const q=u-1;
          ankle=[s*c.feet*.8,.13+(run?.13:.085)*(1-smooth(0,.7,q))+(run?.36:.13)*sin(q*PI)**1.2,-stride*cos(q*PI)];
          pitch=lerp(run?.9:.66,-.3,smooth(.1,.95,q));
        }
        yaw=s*c.toe*.5;
      }else if(pose){
        const front=s<0,wide=pose.width*(1-sit);
        ankle=[s*lerp(.12+.05*pose.width,-.23,sit),.13+sit*(front?-.02:.05),(front?.4:-.42)*wide+sit*.37];
        yaw=s*(front?.05:.55)*(1-sit)-s*.9*sit;
        pitch=front?0:(pose.heel||0)*.55;ankle[1]+=front?0:(pose.heel||0)*.1;
        if(front&&kick){
          const q=smooth(0,1,kick);
          ankle=[lerp(ankle[0],-.03,q),ankle[1]+q*1.2,ankle[2]+q*.78];pitch=-1.05*q;yaw*=1-q;
        }
      }
      ankles.push({s,ankle,pitch,yaw});
    }
    if(pose){
      pelvis=[0,hipHeight-pose.drop,pose.shift||0];
      if(sit<.5)for(const {s,ankle} of ankles){  // Sink until a bent stance can reach the ground.
        if(kick&&s<0)continue;
        const flat=(ankle[0]-s*.105)**2+(ankle[2]-pelvis[2])**2;
        pelvis[1]=min(pelvis[1],ankle[1]+sqrt(max(.1,(L1+L2-.012)**2-flat)));
      }
    }
    function bone(origin,pivot,pitch,yaw,tilt=0) {
      const a=cos(pitch),b=sin(pitch),d=cos(yaw),e=sin(yaw),g=cos(tilt),h=sin(tilt);
      return p=>{
        const x0=p[0]-pivot[0],y0=p[1]-pivot[1],z0=p[2]-pivot[2];
        const x=x0*g-y0*h,y1=x0*h+y0*g,y=y1*a-z0*b,z=z0*a+y1*b;
        return [origin[0]+x*d+z*e,origin[1]+y,origin[2]+z*d-x*e];
      };
    }
    const waist=[pelvis[0],pelvis[1]+.18,pelvis[2]];
    const chest=bone(waist,[0,1.6,0],lean,yawC,roll);
    const nape=chest([0,2.255,-.012+c.fore]);
    const headTilt=lean*.3+c.nod+(pose?.nod||0),headYaw=(pose?pose.look||0:walk?0:c.turn);
    const H0=(c.head*.5+.5)*HEAD;
    const head0=bone(nape,[0,-.39,-.035],headTilt,headYaw,-roll*.6);
    const head=p=>{const q=head0([p[0]*H0*1.12,(p[1]+.36)*H0*.84-.4,p[2]*H0*1.04]);return [q[0],nape[1]+(q[1]-nape[1])/SQUASH,q[2]]};
    const rand=seeded(id);
    // Two bones, with the elbow or knee pulled toward a hint.
    function reach(a,b,l1,l2,hint) {
      let d=sub(b,a),n=hypot(...d);
      const far=(l1+l2)*.997;
      if(n>far){b=add(a,mul(d,far/n));d=sub(b,a);n=far}
      const k=(l1*l1-l2*l2+n*n)/(2*n),h=sqrt(max(0,l1*l1-k*k)),e=mul(d,1/n);
      const to=sub(hint,a),side=unit(sub(to,mul(e,dot(to,e))));
      return [add(a,add(mul(e,k),mul(side,h))),b];
    }

    // ---- 布料颜色 ----
    // Dye is uneven. It fades on worn planes and darkens at a damp hem.
    const dye=(col,o={})=>{
      const k=rgb(col),pale=k.map((v,i)=>min(255,v*1.07+[9,8,6][i]));
      return (u,v,p)=>{
        const n=.5*sin(p[0]*7.3+p[1]*4.1+1.3)+.5*sin(p[2]*6.1-p[1]*5.7);
        let q=mix(k,pale,clamp(.3+.2*n));
        if(o.hem&&v<.1)q=mix(q,rgb(o.hem),.94);
        else if(o.soil&&v<.32)q=mix(q,[74,66,56],(.32-v)*.55);
        return q;
      };
    };
    const vest=c.vest||c.robe;

    // ---- 鞋与腿 ----
    part('布履与绑腿');
    const legs=[];
    for(const {s,ankle,pitch,yaw} of ankles){
      const hip=add(pelvis,[s*.095*cos(yawP),0,-s*.095*sin(yawP)]);
      const hint=pose?add(hip,[s*lerp(.35,2.2,sit),lerp(-.5,.12,sit),lerp(1.4,1,sit)]):add(hip,[s*.12,-.5,1]);
      const [knee,foot]=reach(hip,ankle,L1,L2,hint);
      legs.push([hip,knee,foot]);
      const T=bone(foot,[0,.13,0],pitch,yaw);
      const sandal=c.shoe[0]>'6';
      at(T,()=>{
        // Heel to toe: height of the upper, half width.
        const up=profile([[-.105,.07],[-.08,.11],[-.02,.145],[.05,.118],[.12,.078],[.175,.058],[.2,.044],[.212,.03]]);
        const wd=profile([[-.112,.001],[-.105,.028],[-.08,.052],[0,.057],[.1,.069],[.16,.058],[.2,.034],[.212,.001]]);
        grid(16,tiny?8:14,(u,v)=>{
          const z=lerp(-.112,.212,v),a=u*tau,k=wd(z),h=up(z),lift=.022*smooth(.1,.205,z);
          return [k*sin(a)*(cos(a)<0?1.08:1),lift+(cos(a)>-.35?.028+(h-.028)*clamp(cos(a)*.75+.26):0),z];
        },(u,v,p)=>p[1]<.03?(sandal?'6d5a3c':'9d9179'):sandal&&p[2]>-.04&&p[2]<.15?blend(c.skin,'8a6a4c',.25):c.shoe);
      });
      const bare=c.legs==='rolled';
      const calf=c.legs==='wrap'?.066:bare?.058:.08;
      const cloth=c.skirt?c.trim:c.under;
      // Loose at the thigh, gathered below the knee.
      const folds=(a,t)=>{
        const w=bell(t-.5,.1)+.7*bell(t-.92,.06),q=sin(t*62+cos(a)*1.6);
        return [1+.05*w*q+.02*cos(3*a),clamp(-q)*w*.55];
      };
      if(bare){
        const shin=mix(knee,foot,.3);
        tube(blend(c.skin,'7a5238',.12),[[...knee,.05],[...mix(knee,foot,.3),.062],[...mix(knee,foot,.75),.045],[...foot,.04]],{n:12});
        tube(dye(cloth),[[...hip,.12],[...mix(hip,knee,.55),.112],[...knee,.101],[...shin,.098]],{n:16,steps:6,mod:folds});
        tube(blend(cloth,'d8d0bd',.18),[[...mix(knee,foot,.24),.1],[...mix(knee,foot,.34),.103],[...mix(knee,foot,.36),.07]],{n:14,steps:2});
      }else{
        if(c.legs==='wrap')tube(blend(cloth,'a59a84',.3),[[...mix(knee,foot,.26),.074],[...mix(knee,foot,.45),.0745],[...mix(knee,foot,.8),.059],[...foot,.054]],
          {n:14,steps:tiny?3:11,mod:(a,t)=>{const q=(t*7.5+a/tau)%1;return [1+.05*q,q<.2?.5:0]}});
        tube(dye(cloth),
          [[...hip,.12],[...mix(hip,knee,.55),.112],[...knee,.095],[...mix(knee,foot,.22),c.legs==='wrap'?.086:.09],[...mix(knee,foot,.5),calf],[...foot,calf*.82]],{n:16,steps:6,mod:folds});
      }
    }

    // ---- 裙与下摆 ----
    // Cloth hangs from whatever sticks out furthest above it: hip, knee or trailing heel.
    const hang=[];
    for(const [a,b,d] of legs)for(let i=0;i<=18;i++){
      const t=i/18,p=t<.5?mix(a,b,t*2):mix(b,d,t*2-1),r=t<.5?lerp(.13,.112,t*2):lerp(.115,.085,t*2-1);
      if(pose&&!sit&&t>.62)break;
      hang.push([p[0]-pelvis[0],p[1],p[2]-pelvis[2],r+(sit?.045:.02),t<=.56||sit>0]);
    }
    for(const [a] of legs)for(let j=1;j<5;j++)hang.push([(a[0]-pelvis[0])*(1-j*.1),a[1]+j*.045,(a[2]-pelvis[2])*(1-j*.1),.15-j*.026,true]);
    const pleats=[];
    for(let a=-PI+.1;a<PI;a+=.32+.3*rand())pleats.push([a,.1+.07*rand(),.55+.7*rand()]);
    const topY=waist[1];
    const wrapAt=-.72;                           // 右衽：外襟压到右腰。
    function skirtAt(o) {
      const long=1.6-o.hem,bottom=max(.035,topY-long),span=topY-bottom,ease=o.ease||0;
      const n=o.n||(tiny?54:92);
      const cache=new Map();
      return (a,t)=>{                            // t runs from belt to hem.
        const y=topY-span*t,down=long*t;
        const dx=sin(a),dz=cos(a);
        const hipw=smooth(0,.24,down);
        const w=lerp(c.wa+.008,c.hip,hipw)+o.flare*max(0,down-.16)+ease;
        const d=lerp(c.wa*.84+.006,c.hip*.82,hipw)+o.flare*.82*max(0,down-.16)+ease;
        const rb=1/sqrt((dx/w)**2+(dz/d)**2);
        let hull=0;
        for(const p of hang)if(p[1]>=y-.17){
          const e=(pose?lerp(hypot(p[0],p[2])*max(0,toward(p,dx,dz))**1.6+p[3]*.92,0,.38*smooth(-.04,.42,p[1]-y)):(p[0]*dx+p[2]*dz+p[3])*(1-.12*smooth(.02,.6,p[1]-y)))*smooth(-.17,-.05,p[1]-y);
          if(e>hull)hull=e;
        }
        hull+=ease;
        let r=hull>rb?hull:rb,tint=0;
        const slack=t**1.25*(o.fold??1);
        for(const [k,width,amp] of pleats){
          const q=near(a-k);
          if(abs(q)>.6)continue;
          r+=.03*amp*slack*bell(q,width)*(1-clamp(sit)*.4);
          tint+=.62*amp*bell(q-width*1.15,width*.5)*clamp(t*1.5-.1)*(o.fold??1);
        }
        // Cloth has a fixed length. What it spends going outward it loses in drop.
        const rw=1/sqrt((dx/(c.wa+.008+ease))**2+(dz/(c.wa*.84+.006+ease))**2),loose=long*t;
        const out=min(max(0,r-rw),loose*.93);
        r=min(r,rw+out);
        let Y=topY-max(sqrt(max(0,loose*loose-out*out)),0);
        // A lifted thigh carries the panel lying on it.
        for(const p of hang)if(p[4]&&p[1]+p[3]>Y){
          const along=p[0]*dx+p[2]*dz,across=p[0]*dz-p[2]*dx,q=p[3]*p[3]-across*across-(along-r)**2;
          if(q>0)Y=max(Y,min(p[1]+sqrt(q)+.012+ease*.5,topY-down*.06));
        }
        Y=max(Y,.035);
        let x=pelvis[0]+r*dx,z=pelvis[2]+r*dz;
        if(o.slit){
          const q=min(abs(near(a-1.42)),abs(near(a+1.42)));
          Y+=.2*o.slit*bell(q,.13)*t**3*(1-sit);
        }
        Y+=t*t*(.014*sin(3*a+1.1)+.01*sin(5*a+.4));
        if(walk){                                // The hem arrives late and overshoots.
          const late=t*t,s2=sin(phase-.95),drag=(run?.13:.052);
          x+=late*(.028*s2-.01*sin(phase));
          z-=late*(drag*(.65+.35*cos(2*phase-1.1))*(dz<0?1.35:.55));
          Y+=late*(run?.05:.012)*(dz<0?1.2+.5*cos(2*phase):.1);
        }
        if(pose?.sway){x+=t*t*pose.sway[0];z+=t*t*pose.sway[1]}
        if(sit)Y=max(.03+.02*(1-t),Y);
        return [x,Y,z,min(.8,tint)];
      };
    }
    function layer(o) {
      const F=skirtAt(o),open=o.open||0,m=tiny?14:24;
      const n=o.n||(tiny?60:100);
      const paint=dye(o.color,{hem:o.edge,soil:o.soil});
      const lap=!open&&o.lap;
      const place=(u,t)=>{
        const a=open?lerp(open,tau-open,u):u*tau;
        if(!lap)return F(a,t);
        const q=near(a-wrapAt-.1*t),out=.02*smooth(0,.05,q)*(1-smooth(1.6,2.2,q));
        const p=F(a,t);
        p[0]+=sin(a)*out;p[2]+=cos(a)*out;
        if(q>-.07&&q<0)p[3]=max(p[3],.75);
        return p;
      };
      const wrap=!open;
      const tone=(u,v,p)=>{
        if(lap){
          const q=near(u*tau-wrapAt-.1*(1-v));
          if(q>=0&&q<.075&&o.edge)return blend(o.edge,o.color,.12);
        }
        return paint(u,v,p);
      };
      grid(n,m,(u,v)=>place(u,1-v),tone,wrap);
      // Turn the hem inward so it has weight instead of ending in a knife edge.
      grid(n,3,(u,v)=>{
        const p=place(u,1-.16*v),k=.93-.05*v;
        return [lerp(pelvis[0],p[0],k),p[1]+.004,lerp(pelvis[2],p[2],k),.6];
      },blend(o.color,INK,.45),wrap);
      return place;
    }
    part('下裳');
    let lower=null;
    if(c.skirt)lower=layer({hem:c.skirt,color:c.under,flare:c.skirtFlare,fold:1.35,soil:1});
    part('衣身下摆');
    const outer=layer({hem:c.hem,color:vest,edge:c.trim,flare:c.flare,slit:c.slit,lap:c.collar==='cross'&&!c.coat,ease:c.skirt?.018:0,soil:c.hem<.5,fold:c.hem>1?.75:1});
    if(c.coat)layer({hem:c.hem-.03,color:c.coat,edge:c.trim,flare:c.flare+.05,open:.42,ease:.032,soil:1});
    const surface=lower||outer;

    // ---- 衣身 ----
    const throat=blend(c.skin,'7f5640',.16);
    const sh=c.sh;
    const TW=profile([[1.5,c.wa+.012],[1.6,c.wa],[1.665,c.wa+.026],[1.76,lerp(c.wa,sh,.6)],[1.92,sh*.92],[2.03,sh*.96],[2.1,sh*.9],[2.165,sh*.72],[2.225,sh*.46],[2.262,c.neck+.032],[2.3,c.neck+.022]]);
    const TD=profile([[1.5,c.wa*.86],[1.6,c.wa*.84],[1.665,c.wa*.84+.026],[1.76,lerp(c.wa*.84,c.chest,.72)],[1.92,c.chest],[2.05,c.chest*.95],[2.125,c.chest*.83],[2.185,c.chest*.7],[2.235,c.chest*.56],[2.262,c.neck+.032],[2.3,c.neck+.024]]);
    const TZ=profile([[1.5,0],[1.8,-.004],[2.05,-.018],[2.2,-.028+c.fore*.4],[2.325,-.02+c.fore*.8]]);
    function torso(a,y,off=0) {
      const w=TW(y)+off,d=TD(y)+off,s=sin(a),k=cos(a);
      let z=TZ(y)+d*sign(k)*abs(k)**.86;
      if(c.bust&&k>0)z+=c.bust*(.034*bell(y-1.93,.1)*bell(abs(s)-.42,.42));
      if(c.lean>.2&&k<0)z-=.05*bell(y-2.02,.16)*-k;
      return [w*sign(s)*abs(s)**.93,y,z];
    }
    const neckline=c.collar==='round'?null:[[PI,2.315],[2.2,2.308],[1.4,2.275],[.8,2.19],[.38,2.07],[-.04,1.93],[-.4,1.78],[wrapAt,1.6]];
    // Which height does the flap edge pass at this angle?
    const flap=a=>{
      if(!neckline)return 9;
      for(let i=1;i<neckline.length;i++)if(a>=neckline[i][0])return lerp(neckline[i][1],neckline[i-1][1],(a-neckline[i][0])/(neckline[i-1][0]-neckline[i][0]));
      return 1.6;
    };
    part('交领与衣身');
    at(chest,()=>{
      const cloth=dye(vest),innerCloth=dye(c.inner);
      grid(tiny?40:72,tiny?18:34,(u,v)=>{
        const a=u*tau,y=lerp(1.52,2.3,v),p=torso(a,y);
        // Cloth is pulled across the chest and gathers just above the belt.
        const q=sin(a*7+y*9)*bell(y-1.68,.09)*.6+sin((y*22+a*3.2))*bell(y-1.98,.12)*bell(abs(near(a))-1.15,.45);
        p[3]=clamp(q)*.55;
        const g=.006*q;p[0]+=sin(a)*g;p[2]+=cos(a)*g;
        return p;
      },(u,v,p)=>{
        const a=near(u*tau),y=p[1];
        if(neckline&&abs(a)<1.7){
          const over=y-max(flap(a),flap(-a));
          if(over>.066)return throat;
          if(over>.01)return innerCloth(u,v,p);
        }
        return cloth(u,v,p);
      });
      // A ribbon laid on the body: [angle, height] path, width and lift.
      function band(paint,path,width,off,thick=.012,n=6,m=40) {
        const key=t=>{const [a,y]=curve(path,t);return torso(a,y,off)};
        const lines=Array.from({length:m+1},(_,j)=>{
          const t=j/m,[a,y]=curve(path,t),p=torso(a,y,off);
          const go=unit(sub(key(min(1,t+.01)),key(max(0,t-.01))));
          const n0=unit(cross(sub(torso(a+.02,y,off),torso(a-.02,y,off)),sub(torso(a,y+.01,off),torso(a,y-.01,off))));
          return [p,cross(n0,go),n0];
        });
        grid(n,m,(u,v)=>{
          const [p,x,nn]=lines[Math.round(v*m)],q=2*u-1;
          return add(p,add(mul(x,q*width*.5),mul(nn,thick*(1-q**6)-.004)));
        },paint,false);
      }
      if(neckline){
        const mirrored=neckline.map(([a,y])=>[-a,y]);
        const slip=(path,d)=>path.map(([a,y],i)=>[a,y+(i<2?.012:d)]);
        band(c.inner,slip(mirrored,.052).slice(0,6),.05,.002,.01);
        band(c.inner,slip(neckline,.052).slice(0,6),.052,.004,.011);
        const edge=(u,v,p)=>u<.13||u>.87?blend(c.trim,INK,.35):c.trim;
        band(edge,mirrored.slice(0,6),.07,.009);
        band(edge,neckline,.074,.016,.013,8);
      }else{
        // 圆领袍，领缘贴颈，衣襟在右肩相合。
        band(blend(c.robe,INK,.3),[[PI,2.29],[1.6,2.285],[0,2.235],[-1.6,2.285],[-PI,2.29]],.042,.012,.014);
        band(blend(c.robe,INK,.35),[[-.55,2.255],[-.95,2.13],[-1.2,1.9],[-1.25,1.62]],.014,.006,.006,4,20);
      }
      if(c.coat){
        const g=y=>lerp(.42,.95,smooth(1.6,2.2,y));
        grid(tiny?36:60,tiny?14:24,(u,v)=>{
          const y=lerp(1.5,2.27,v),o=g(y),a=lerp(o,tau-o,u),p=torso(a,y,.02);
          p[3]=.5*clamp(sin((y*20+a*4)))*bell(y-1.75,.14);
          return p;
        },dye(c.coat),false);
        for(const s of [-1,1])band(c.trim,[[s*PI,2.31],[s*1.9,2.3],[s*1.1,2.23],[s*.82,2.08],[s*.58,1.85],[s*.42,1.6]],.05,.03,.012);
      }
      if(c.kasaya){
        // 袈裟斜披左肩，露出右臂。
        const lid=a=>1.98+.3*sin(a)+.05*cos(a);
        grid(tiny?40:72,14,(u,v)=>{
          const a=u*tau,y=lerp(1.5,min(2.27,lid(a)),v),p=torso(a,y,.022+.012*(1-v));
          p[3]=.7*clamp(sin(a*2.4+y*17))*.7;
          return p;
        },(u,v,p)=>v>.93?blend(c.kasaya,INK,.35):abs(p[1]*7%1)<.1||abs((u*14)%1)<.07?blend(c.kasaya,INK,.22):dye(c.kasaya)(u,v,p));
      }
      if(c.armor){
        // 旧甲叶，横向串缀，边上留一圈皮。
        const plate=(u,v)=>{
          const row=v*7,k=row%1,shift=floor(row)%2*.5,q=(u*30+shift)%1;
          return k<.16||q<.12?blend(c.armor,INK,.5):blend(c.armor,'8f897b',.22*k);
        };
        grid(60,42,(u,v)=>{
          const a=u*tau,y=lerp(1.62,2.13,v),p=torso(a,y,.03+.006*((v*7)%1));
          return p;
        },plate);
        band('4a3a2e',[[PI,2.14],[1.57,2.14],[0,2.14],[-1.57,2.14],[-PI,2.14]],.05,.03,.012,5,48);
        for(const s of [-1,1])band('4a3a2e',[[s*.62,2.12],[s*.95,2.24],[s*2.2,2.24],[s*2.6,2.1]],.07,.034,.012,5,16);
      }
      if(c.fur){
        grid(48,10,(u,v)=>{
          const a=u*tau,b=v*tau,r=.066+.012*sin(a*17+b*5)+.01*sin(a*29);
          return [(c.neck+.085+r*cos(b))*sin(a),2.265+r*sin(b)*.85-.05*cos(a),-.015+(c.neck+.075+r*cos(b))*cos(a),.35*clamp(sin(a*23+b*3))];
        },c.fur);
      }
    });
    part('腰带');
    at(chest,()=>{
      const wide=c.armor?.075:c.skirt?.045:.055;
      lathe((u,v)=>v<.17||v>.83?blend(c.belt,INK,.4):c.belt,[[1.6-wide,c.wa+.012,c.wa*.86+.012],[1.6-wide,c.wa+.03,c.wa*.86+.03],[1.6-wide*.5,c.wa+.034,c.wa*.86+.034],[1.6,c.wa+.034,c.wa*.86+.034],[1.6+wide*.5,c.wa+.033,c.wa*.86+.033],[1.6+wide,c.wa+.03,c.wa*.86+.03],[1.6+wide,c.wa+.01,c.wa*.86+.01]],40);
    });
    // 系带垂在左胯，随步子慢半拍。
    const knot=chest([.075,1.6,c.wa*.86+.045]);
    const late=walk?sin(phase-1.2):0;
    if(!c.armor&&!c.plaque){
      ball(c.belt,...knot,.036,.03,.026);
      for(const [i,l] of [[0,.42],[1,.33]]){
        const x=.02+i*.045;
        const hangAt=t=>{const p=surface(.34+i*.13,clamp(t*l/(topY-max(.035,topY-1.6+(c.skirt||c.hem)))));return [p[0]+x*.3+late*.05*t,min(knot[1]-.02-t*l*.92,p[1]+.02),p[2]+.04+(walk?.03*t*late:0)]};
        tube(blend(c.belt,INK,i*.18),[[...knot,.012],[...hangAt(.3),.026],[...hangAt(.65),.031],[...hangAt(1),.029]],{flat:.3,n:7,steps:4,side:[1,0,0]});
      }
    }
    if(c.plaque)at(chest,()=>{
      for(let i=-2;i<=2;i++){const a=i*.42,p=torso(a,1.6,.036);ball(c.plaque,...p,.03,.032,.012,0,10)}
    });
    if(c.pendant){
      const p=t=>{const q=surface(-.5,t);return [q[0],q[1],q[2]+.03]};
      tube(c.trim,[[...p(.02),.006],[...p(.16),.006]],{n:5});
      const q=p(.19);ball(c.pendant,...q,.032,.036,.012);
      tube(c.trim,[[...p(.215),.007],[...p(.28),.014],[...p(.33),.012]],{n:6});
    }
    if(c.apron&&!c.armor){
      const long=id==='wrap'?.6:.9,reachDown=long/(topY-max(.035,topY-1.6+(c.skirt||c.hem)));
      const T=c.skirt?outer:surface;
      part('围裳');
      grid(22,16,(u,v)=>{
        const a=lerp(-.95,.95,u),t=(1-v)*reachDown,split=c.skirt?(1.6-c.hem)/(1.6-c.skirt):9;
        const p=t<split*.98||!c.skirt?T(a,min(1,c.skirt?t/split:t)):surface(a,min(1,t));
        const out=.03+.02*smooth(0,.3,1-v);
        return [p[0]+sin(a)*out,p[1],p[2]+cos(a)*out,p[3]*.7];
      },dye(c.apron,{hem:blend(c.apron,INK,.18)}),false);
    }
    if(c.patch){
      // 只补一块，针脚略歪。
      part('补丁');
      const a0=c.patch>1?.52:-.3,t0=c.patch>1?.62:.58;
      grid(6,6,(u,v)=>{
        const p=outer(a0+(u-.5)*.34+.03*v,t0+(.5-v)*.26);
        return [p[0]+sin(a0)*.024,p[1],p[2]+cos(a0)*.024,p[3]*.6];
      },(u,v)=>(u<.1||u>.9||v<.1||v>.9)?blend(c.robe,INK,.42):blend(c.robe,'b1a58c',.38),false);
    }

    // ---- 手臂 ----
    const A1=.455,A2=.44;
    const hands=[];
    const styles={
      hang:s=>[[s*(sh+.12),1.7,-.3],[s*(sh+(s>0?.0:.02)),1.205,s>0?.09:.02]],
      fists:s=>[[s*(sh+.16),1.68,-.26],[s*(sh+.035),1.215,.08]],
      hip:s=>s>0?[[sh+.4,1.75,-.12],[c.hip+.065,1.545,.04]]:[[-sh-.12,1.68,-.3],[-sh-.005,1.21,.06]],
      behind:s=>s>0?[[sh+.12,1.7,-.3],[sh-.01,1.25,.12]]:[[-sh-.2,1.72,-.3],[-.09,1.56,-.31]],
      back:s=>s>0?[[sh+.22,1.72,-.25],[.1,1.5,-.27]]:[[-sh-.09,1.72,.05],[-.12,1.7,.32]],
      front:s=>[[s*(sh+.13),1.7,-.02],[s*.075,1.55,.31]],
      sleeves:s=>[[s*(sh+.13),1.6,.06],[s*.12,1.69,.3]],
      palms:s=>[[s*(sh+.12),1.74,.05],[s*.028,1.86,.33]],
      belt:s=>s>0?[[sh+.12,1.7,-.06],[sh+.01,1.22,.08]]:[[-sh-.28,1.74,.02],[-.16,1.62,.27]],
      straps:s=>[[s*(sh+.12),1.7,.02],[s*.2,1.88,.26]],
      cup:s=>s<0?[[-sh-.12,1.68,.02],[-.17,1.68,.36]]:[[sh+.12,1.7,-.06],[.19,1.6,.31]],
      herb:s=>s<0?[[-sh-.11,1.68,.02],[-.23,1.78,.32]]:[[sh+.12,1.7,-.08],[sh+.0,1.22,.07]],
      swallow:s=>s>0?[[sh+.1,1.6,.04],[sh-.04,1.8,.36]]:[[-sh-.11,1.7,-.06],[-sh-.0,1.22,.09]],
      lantern:s=>s<0?[[-sh-.13,1.7,.02],[-sh-.02,1.52,.33]]:[[sh+.12,1.7,-.3],[sh+.0,1.22,.06]],
      staff:s=>s<0?[[-sh-.2,1.68,.04],[-sh-.04,1.86,.3]]:[[sh+.12,1.7,-.3],[sh+.0,1.22,.06]]
    };
    part('衣袖与手');
    for(const s of [-1,1]){
      const shoulder=chest([s*(sh-.055),2.065,-.018]);
      let elbow,wrist,kind='rest';
      const held=!pose&&((c.arms==='lantern'||c.arms==='staff')&&s<0);
      if(pose){
        const j=s<0?pose.near:pose.far;
        [elbow,wrist]=reach(shoulder,chest(j.slice(3,6)),A1,A2,chest(j.slice(0,3)));
        kind=pose.grip==='pole'||s<0&&(pose.grip||pose.blade!=null)||pose.fist?'fist':'palm';
        if(sit>.5)kind='rest';
      }else if(walk&&!held){
        const z=-s*swing,amp=run?.72:.42,q=z*amp-.04,bend=run?1.45:.3+.24*max(0,z);
        const out=s*(.1+.04*(run?1:0));
        const upper=unit([out*1.4,-cos(q),sin(q)]);
        const fore=unit([-s*(run?.28:.02),-cos(q+bend),sin(q+bend)]);
        elbow=add(shoulder,mul(upper,A1));wrist=add(elbow,mul(fore,A2));
        if(run)kind='fist';
      }else{
        const [e,w]=(styles[c.arms]||styles.hang)(s).map(chest);
        [elbow,wrist]=reach(shoulder,w,A1,A2,e);
        kind={palms:'palm',fists:'fist',hip:s>0?'fist':'rest',straps:'fist',lantern:s<0?'fist':'rest',staff:s<0?'fist':'rest',cup:'fist',herb:s<0?'fist':'rest',belt:s<0?'fist':'rest'}[c.arms]||'rest';
      }
      const dir=unit(sub(wrist,elbow));
      hands.push({s,elbow,wrist,dir,kind});
      const long=c.sleeve,wide=c.slv,big=c.vest?c.robe:c.coat||c.robe;
      const end=long<1?mix(elbow,wrist,long):add(wrist,mul(dir,wide>.15?.05:.005));
      const root=chest([s*(sh-.17),2.06,-.02]);
      const thick=.09+(sh-.3)*.22;
      const cap=mix(shoulder,elbow,.1);cap[1]-=.004;
      const arm=[[...root,thick*1.1],[...cap,thick*1.1],[...mix(shoulder,elbow,.52),thick*(c.bracer?.96:1)+max(0,wide-.12)*.18],[...elbow,c.bracer?thick:lerp(thick*.96,wide,.4)],...(c.bracer?[[...mix(elbow,end,.3),thick*1.02],[...mix(elbow,end,.5),.066],[...end,.05]]:[[...mix(elbow,end,.55),lerp(thick*.9,wide,.75)],[...end,wide]])];
      // Wide cuffs fall under their own weight, whatever the arm is doing.
      const sag=max(0,wide-.09)*1.35;
      const inside=pose?1:.8;
      // A broad sleeve hangs flat: tall at the mouth, thin from side to side.
      const slim=(q,p,axis,t)=>{
        const e=hypot(axis[0],axis[2]);
        if(e<.05)return;
        const x=-axis[2]/e,z=axis[0]/e,k=((q[0]-p[0])*x+(q[2]-p[2])*z)*smooth(.35,.95,t)*e*(1-min(1,.078/wide));
        q[0]-=x*k;q[2]-=z*k;
      };
      const droop=(q,p,axis,t)=>{
        if(!sag)return;
        const k=sag*smooth(.45,1,t)*sqrt(max(0,1-axis[1]*axis[1]));
        const low=clamp((p[1]-q[1])/wide*.7+.35);
        slim(q,p,axis,t);
        q[1]-=k*low;
        q[2]-=walk?.35*sag*smooth(.5,1,t)*(.5+.5*sin(phase*1-.8+(s>0?PI:0))):0;
      };
      const wrinkle=(a,t)=>{
        const w=bell(t-.6,.11)+.55*bell(t-.22,.08)+(wide<.1?.75*bell(t-.93,.09):.35*bell(t-.85,.12));
        const q=sin(t*(wide>.13?40:58)+1.7*cos(a+s)),soft=wide>.13?.45:1;
        return [1+.045*w*q*soft,clamp(-q-.1)*w*.62*inside*soft];
      };
      const cuffPaint=dye(big);
      const mended=c.patch===1&&s>0;
      tube((u,v,p)=>v>.945&&long>=.85&&!c.bracer?c.trim:mended&&v>.6&&v<.7?blend(big,'b1a58c',.3):cuffPaint(u,v,p),arm,{n:tiny?14:22,steps:tiny?4:8,mod:wrinkle,shift:droop});
      // Sleeve mouth, seen from inside.
      const inner=blend(big,INK,.12);
      if(!c.bracer)tube(inner,[[...end,wide*.97],[...mix(end,elbow,.12),wide*.8],[...mix(end,elbow,.2),.03]],{n:tiny?12:20,steps:3,shift:(q,p,axis,t)=>{slim(q,p,axis,1);if(sag)q[1]-=sag*(1-t*.6)*sqrt(max(0,1-axis[1]*axis[1]))*clamp((p[1]-q[1])/wide*.7+.35)}});
      if(long<1){
        tube(blend(c.skin,'7a5238',.1),[[...mix(elbow,end,.6),.058],[...mix(elbow,wrist,.75),.05],[...wrist,.037]],{n:12});
        tube(blend(big,'d8d0bd',.16),[[...mix(elbow,end,.86),wide*1.01],[...end,wide*1.05],[...mix(elbow,end,1.02),wide*.8]],{n:14,steps:2});
      }else if(wide>.13)tube(blend(c.inner,INK,.12),[[...mix(elbow,wrist,.7),.055],[...add(wrist,mul(dir,.03)),.05]],{n:12});
      if(c.bracer&&!(c.coat)){
        const r=.071;
        tube((u,v)=>v<.09||v>.91?blend(c.bracer,INK,.45):sin(v*38)>.86?blend(c.bracer,INK,.4):c.bracer,
          [[...mix(elbow,wrist,.44),r],[...mix(elbow,wrist,.55),r*1.03],[...mix(elbow,wrist,.8),r*.86],[...mix(elbow,wrist,1.01),r*.74]],{n:14,steps:tiny?3:7});
      }
      if(c.arms!=='sleeves'||pose||walk)hand(s,wrist,dir,kind);
    }
    if(c.arms==='sleeves'&&!pose&&!walk){
      // 拱手袖中，两袖相接垂下。
      const [l,q]=hands,w=c.slv,o=mix(l.wrist,q.wrist,.5);
      tube((u,v)=>abs(v-.5)<.05?blend(c.coat||c.robe,INK,.35):dye(c.coat||c.robe)(u,v,o),[[...mix(l.wrist,l.elbow,.12),w*.6],[...mix(l.wrist,o,.5),w*.74],[...o,w*.68],[...mix(q.wrist,o,.5),w*.74],[...mix(q.wrist,q.elbow,.12),w*.6]],
        {n:tiny?14:26,steps:5,shift:(p,m)=>{p[1]-=(w-.09)*1.9*clamp((m[1]-p[1])/w*.7+.35)},mod:(a,t)=>[1,.35*clamp(sin(a*5+t*3))*clamp(-sin(a)+.6)]});
    }
    function hand(s,w,d,kind) {
      const skin=blend(c.skin,'8a5a40',.1);
      if(tiny){ball(skin,...add(w,mul(d,.06)),.075,.085,.075,0,8);return}
      // Palm normal faces the body at rest, and the opponent in a strike.
      let nn=kind==='palm'&&pose?[0,0,1]:[-s,0,.25];
      if(c.arms==='palms'&&!pose)nn=[-s,0,0];
      let fingers=d;
      if(kind==='palm'){
        const T=pose?chest:same,o=T([0,0,0]);
        const up=unit(pose?sub(T([.1*s,.94,.32]),o):[0,1,.12]);
        fingers=unit(add(up,mul(d,.22)));
      }
      nn=unit(sub(nn,mul(fingers,dot(nn,fingers))));
      const b=cross(fingers,nn);
      if(kind==='fist'){
        const o=add(w,mul(d,.052));
        tube(skin,[[...sub(w,mul(d,.02)),.036],[...add(w,mul(d,.02)),.044],[...o,.056],[...add(w,mul(d,.092)),.05],[...add(w,mul(d,.108)),.018]],{n:12,side:b,flat:.88});
        for(let j=0;j<4;j++){
          const q=add(o,add(mul(b,(j-1.5)*.024),mul(d,.026)));
          tube(blend(skin,INK,.06*j),[[...add(q,mul(nn,-.03)),.012],[...add(q,mul(d,.03)),.015],[...add(q,mul(nn,.045)),.013]],{n:6,steps:2});
        }
        tube(skin,[[...add(o,mul(b,s*-.05)),.014],[...add(o,add(mul(nn,.045),mul(b,s*-.03))),.015],[...add(o,add(mul(nn,.056),mul(b,s*.005))),.01]],{n:6});
        return;
      }
      const palm=kind==='palm',o=palm?add(w,mul(d,.025)):w;
      tube(skin,[[...sub(o,mul(fingers,.022)),.034],[...add(o,mul(fingers,.03)),.043],[...add(o,mul(fingers,.082)),.046],[...add(o,mul(fingers,.1)),.036]],{n:10,side:b,flat:.5});
      for(let j=0;j<4;j++){
        const l=[.068,.082,.079,.062][s*b[0]>0?3-j:j]*(palm?1.05:.92),q=add(o,add(mul(b,(j-1.5)*.0215),mul(fingers,.092)));
        const bend=palm?.008:.03;
        tube(skin,[[...q,.0125],[...add(q,add(mul(fingers,l*.55),mul(nn,bend*.3))),.0128],[...add(q,add(mul(fingers,l*.93),mul(nn,bend*.8))),.0112],[...add(q,add(mul(fingers,l),mul(nn,bend))),.005]],{n:6,steps:2});
      }
      const side=dot(b,[0,0,1])>=0?1:-1;
      tube(skin,[[...add(o,add(mul(fingers,.02),mul(b,side*.034))),.016],[...add(o,add(mul(fingers,.066),mul(b,side*.058))),.0145],[...add(o,add(mul(fingers,.1),mul(b,side*.056))),.009]],{n:6});
    }

    // ---- 颈与脸 ----
    part('面容');
    tube(throat,[[...chest([0,2.17,-.03+c.fore*.5]),c.neck*1.25],[...chest([0,2.28,-.015+c.fore*.85]),c.neck],[...head([0,-.22,-.04]),c.neck*.98],[...head([0,-.12,-.05]),c.neck]],{n:18});
    rigid(id+tiny+(pose?1:0),head,()=>{
      const jaw=a=>{const q=abs(near(a));return -.335+.03*smooth(.2,.7,q)+.055*smooth(.6,1.5,q)+.06*smooth(1.5,2.6,q)};
      const {W,F,B,bump}=S,skin=rgb(c.skin);
      grid(tiny?44:84,tiny?30:60,(u,v)=>{
        const a=tau*u-.62*sin(tau*u),s=sin(a),k=cos(a),low=jaw(a);
        let y,q=1;
        if(v<.1){const t=v/.1;y=lerp(-.235,low,t);q=lerp(.42,1,sqrt(t))}
        else y=lerp(low,.334,((v-.1)/.9));
        const yy=v<.1?low:y;
        const x=W(yy)*s*q;
        let z=(k>0?F(yy)*k**.84:B(yy)*k)*q-(1-q)*.02;
        if(k>0&&v>=.1)z+=bump(x,y)*smooth(0,.35,k);
        return [x,y,z];
      },(u,v,[x,y,z])=>{
        // Weather on cheek and nose, a cooler jaw. No blush.
        const a=abs(x);
        let k=skin;
        if(z>0){
          k=mix(k,[158,96,72],.13*bell(a-.115,.05)*bell(y+.07,.05)+.12*bell(x,.03)*bell(y-S.tip,.03));
          k=mix(k,[122,84,70],.2*bell(a-f.ex,.055)*bell(y-f.ey-.012,.022));
          if(f.beard||c.hairdo==='bald')k=mix(k,[106,96,88],.17*smooth(-.13,-.2,y)*smooth(.24,.05,a));
          k=mix(k,[110,74,62],.12*f.age*bell(a-f.ex,.05)*bell(y-f.ey+.036,.014));
        }
        if(c.hairdo==='bald')k=mix(k,[108,100,94],.3*smooth(.1,.17,y+.1*(z<0)+.04*smooth(.1,-.1,z)));
        return k;
      });
      // Quiet the planes of the face so the tones break where a brush would break them.
      for(let i=0;i<norm.length;i+=3){
        const p=[xyz[i]*1.1,(xyz[i+1]+.01)*.62,xyz[i+2]+.06],q=unit(mix([norm[i],norm[i+1],norm[i+2]],unit(p),xyz[i+2]>0?.62:.4));
        norm[i]=q[0];norm[i+1]=q[1];norm[i+2]=q[2];
      }
      const on=(x,y,d=.003)=>[x,y,S.front(x,y)+d];
      const brush=(paint,pts,depth=.003,flat=.5)=>tube(paint,pts.map(([x,y,r])=>[...on(x,y,depth),r]),{flat,n:6,steps:5});
      const brow=blend(c.hair,c.skin,f.age>1?.12:.16),line=[58,38,36];
      const E=tiny?1.32:1;
      for(const s of [-1,1]){
        // 耳
        ball(blend(c.skin,'8a5a40',.12),s*(W(-.03)+.012),-.035,-.012,.019,.052,.032,s*-.14,10);
        ball(blend(c.skin,'7a4a38',.42),s*(W(-.03)+.024),-.032,-.002,.009,.032,.017,s*-.14,8);
        if(tiny)continue;
        const w=f.ew*(tiny?1.12:1),o=f.eo*E*(pose?.95:1);
        const X0=t=>s*(f.ex+(t-.5)*w);
        const mid=t=>f.ey+f.et*(t-.45)*w;
        const hi=t=>mid(t)+o*.62*sin(PI*t**.86)**.8,lo=t=>mid(t)-o*.42*sin(PI*t)**.9;
        if(!tiny)grid(12,4,(u,v)=>on(X0(s>0?u:1-u),lerp(lo(s>0?u:1-u),hi(s>0?u:1-u),v),.0015),blend('d9cdb9',c.skin,.18),false);
        const ir=o*(tiny?.8:.56),ix=s*f.ex-.004*s;
        grid(14,3,(u,v)=>{
          const a=u*tau,x=ix+ir*1.02*v*sin(a),t=clamp((s*x-f.ex)/w+.5),y=clamp(mid(.47)+ir*.12+ir*v*cos(a),lo(t),hi(t));
          return on(x,y,.0035);
        },(u,v)=>v<.4?[27,21,21]:[56,40,34]);
        const lid=[];
        for(let i=0;i<=6;i++){const t=i/6;lid.push([X0(t),hi(t),lerp(.0028,.0064,sin(PI*min(1,t*.75+.1)))*(tiny?2.2:1)])}
        lid.push([s*(f.ex+w*.56),hi(1)+w*(.04+f.et*.14),.0008]);
        brush(line,lid,.005,.6);
        brush(blend(c.skin,'6b4034',.5),[.25,.5,.75,.95].map((t,i)=>[X0(t),lo(t)-.002,[.0008,.0015,.002,.0012][i]]),.002);
        if(!tiny)brush(blend(c.skin,'6b4034',f.age>1?.55:.36),[.1,.35,.65,.95].map((t,i)=>[X0(t),hi(t)+.0095+(f.age>1?.004:0),[.0007,.0015,.0017,.0008][i]]),.002);
        // 眉：起笔、眉峰、收笔各人不同。
        const [b0,b1,b2]=f.b,[from,to]=f.bl,bw=f.bw*(tiny?1.25:1);
        brush(brow,[[s*from,b0,bw*.62],[s*lerp(from,to,.3),lerp(b0,b1,.62),bw],[s*lerp(from,to,.66),b1,bw*.86],[s*to,b2,.0012]],.002,.45);
        if(!tiny){
          brush(blend(c.skin,'5b372e',.62),[[s*.011,S.tip-.018,.001],[s*.021*f.nw,S.tip-.0155,.0035],[s*.032*f.nw,S.tip-.006,.001]],.001);
          if(f.age>=.5){
            const g=min(.72,.3+.2*f.age);
            brush(blend(c.skin,'6e4636',g),[[s*.043*f.nw,S.tip-.004,.001],[s*.062,S.tip-.046,.0032],[s*(f.mw+.026),-.192,.0009]],.0015);
          }
          if(f.age>=1){
            brush(blend(c.skin,'6e4636',.4),[[s*(f.ex-.03),f.ey-.034,.0008],[s*f.ex,f.ey-.041,.0028],[s*(f.ex+.032),f.ey-.031,.0008]],.0015);
            brush(blend(c.skin,'6e4636',.42),[[s*(f.ex+w*.62),f.ey+.002,.0016],[s*(f.ex+w*.8),f.ey+.011,.0008]],.0015);
            brush(blend(c.skin,'6e4636',.42),[[s*(f.ex+w*.62),f.ey-.009,.0016],[s*(f.ex+w*.8),f.ey-.015,.0008]],.0015);
          }
        }
      }
      if(f.age>=1&&!tiny)for(let i=0;i<(f.age>1.4?2:1);i++)brush(blend(c.skin,'6e4636',.32),[[-.075,.105+i*.03,.0006],[-.03,.112+i*.03,.0028],[.04,.11+i*.03,.0028],[.08,.103+i*.03,.0006]],.0015);
      // 口：一道唇线，下唇只压一层薄色。
      const my=-.186,mw=f.mw,mc=f.mc*.014;
      const lipTone=blend(c.skin,'8c4438',.2+f.lip*.72);
      if(!tiny){
        grid(10,3,(u,v)=>{const q=2*u-1;return on(q*mw*.82,my+mc*q*q-.0155*v*sqrt(max(0,1-q*q)),.0018)},blend(lipTone,c.skin,.1),false);
        grid(10,2,(u,v)=>{const q=2*u-1;return on(q*mw*.86,my+mc*q*q+.0095*v*sqrt(max(0,1-q*q))*(1-.22*bell(q,.15)),.0016)},blend(lipTone,'6a3a32',.22),false);
      }
      if(!tiny)brush(blend(c.skin,'4f2a26',.8),[[-mw,my+mc,.0011],[-mw*.45,my+mc*.25-.001,.0027],[0,my+.0015,.0024],[mw*.45,my+mc*.25-.001,.0027],[mw,my+mc,.0011]],.0035);
      if(f.mark)brush('7c3830',[[0,.098,.0012],[.002,.122,.0065],[-.001,.146,.0048],[.001,.168,.0008]],.002);
      if(f.scar)brush('8d5f4b',[[-.128,.03,.001],[-.12,-.03,.0035],[-.137,-.1,.001]],.002);
      beard(on,brush);
      hair();
      hats();
      caps();
    });
    function beard(on,brush) {
      const kind=f.beard,h=c.hair;
      if(!kind)return;
      if(kind==='stub'){
        for(let i=-5;i<=5;i++)brush(blend(h,c.skin,.45),[[i*.017,-.256+abs(i)*.004,.004],[i*.019,-.285+abs(i)*.007,.001]],.001);
        return;
      }
      const lock=(pts,q=0)=>tube(blend(h,q>0?'d8d2c6':INK,abs(q)),pts,{n:7,steps:4,flat:.6,mod:mod(4,.1)});
      for(const s of [-1,1]){                    // 髭
        const l=kind==='lip'||kind==='three'?1.25:1;
        tube(h,[[...on(s*.006,-.146,.003),.0045],[...on(s*.03,-.151,.004),.0075],[...on(s*.052*l,-.171-(l-1)*.05,.004),.0045],[...on(s*.06*l,-.19-(l-1)*.12,.004),.0006]],{n:6,steps:4,flat:.6});
      }
      if(kind==='lip')return;
      if(kind==='goat')lock([[0,-.232,on(0,-.232)[2]-.006,.016],[0,-.285,.212,.03],[.003,-.345,.21,.022],[.008,-.4,.2,.001]]);
      if(kind==='three'){
        lock([[0,-.24,on(0,-.24)[2]-.006,.012],[0,-.31,.212,.025],[.004,-.42,.21,.019],[.012,-.54,.19,.001]]);
      }
      if(kind==='full'||kind==='short'){
        const l=kind==='full'?1:.5;
        for(let i=-6;i<=6;i++){
          const q=i/6,x=.165*f.w*sin(q*1.45),y=lerp(-.262,-.13,q*q),z=S.front(x*.9,y)*.93;
          lock([[x*1.02,y+.05,z-.012,.002],[x*1.05,y-.0*l,z+.004,.021],[x*1.05,y-.06*l,z+.014,.032],[x*.92,y-.13*l,z+.012,.026],[x*.74+.006*i%2,y-.2*l-.05*l*(1-q*q),z-.012,.001]],i%2?-.14:.05);
        }
      }
      if(kind==='long')for(let i=-3;i<=3;i++){
        const x=i*.034,q=abs(i)/3;
        lock([[x,-.225+q*.05,S.front(x,-.23)-.012,.014],[x*1.05,-.32+q*.03,.205-.03*q,.03],[x*.8,-.45+q*.05,.2-.02*q,.023],[x*.35+.01,-.62+q*.13,.17,.001]],i%2?-.12:.12);
      }
    }

    // ---- 发 ----
    function hair() {
      const kind=c.hairdo;
      if(kind==='bald')return;
      const hw=profile([[-.26,.1],[-.16,.14],[-.06,.193],[.04,.219],[.12,.22],[.2,.196],[.27,.147],[.32,.08],[.345,.01]]);
      const hf=profile([[-.26,.16],[0,.2],[.1,.221],[.18,.207],[.25,.168],[.31,.095],[.345,.01]]);
      const hb=profile([[-.26,.145],[-.16,.19],[-.05,.232],[.06,.252],[.14,.246],[.22,.206],[.29,.13],[.325,.075],[.345,.01]]);
      const old=f.age>1.4,back=old?.022:0;
      // Hairline height around the head, from forehead past temple and ear to nape.
      const line=profile([[0,.192+back],[.3,.202+back],[.62,.198+back*1.2],[.84,.15+back],[1.02,.075],[1.17,.0],[1.3,-.05],[1.42,-.01],[1.62,.004],[1.82,-.09],[2.2,-.2],[PI,-.225]]);
      const place=(a,y,off)=>{const k=cos(a);return [(hw(y)*f.w+off)*sin(a),y+off*clamp(y*4,-.3,1),(k>0?hf(y)*k**.9+off*k:(hb(y)+off)*k)]};
      const roots={tail:[PI,.235],knot:[PI,.292],ribbon:[PI,.292],crown:[PI,.292],helm:[PI,.292],gauze:[PI,.292],scholar:[PI,.292],thin:[PI,.29],high:[PI,.27],bun:[PI,.13],low:[PI,.0],
        loops:[PI,.2],braids:[PI,.1],loose:[PI,.22],cloth:[PI,.1],short:[PI,.2],wild:[PI,.24]};
      const root=place(...(c.ribbon?roots.knot:roots[kind]||roots.knot),0),middle=[0,.06,-.02];
      const parted=['low','loops','braids','loose','high','bun'].includes(kind);
      const r2=seeded(id+'hair');
      const rows=tiny?9:18,cols=tiny?52:132;
      const paths=Array.from({length:cols},(_,i)=>{
        const phi=i/cols*tau,q=abs(near(phi)),edge=place(phi,line(q),0);
        const from=unit(sub(root,middle)),to=unit(sub(edge,middle)),turn=Math.acos(clamp(dot(from,to),-1,1));
        const lift=.55+.45*r2(),strand=sin(i*2.1)*.5+sin(i*.83+1)*.5;
        return Array.from({length:rows+1},(_,j)=>{
          const v=j/rows,d=turn<.02?to:add(mul(from,sin(turn*(1-v))/sin(turn)),mul(to,sin(turn*v)/sin(turn)));
          // Walk out along the ray until the scalp profile is met.
          let lo=0,hi=.5;
          for(let n=0;n<13;n++){
            const m=(lo+hi)/2,p=add(middle,mul(d,m)),y=p[1],R=hypot(p[0],p[2]),a=atan2(p[0],p[2]),e=y>.344||y<-.26?0:hypot(...[0,2].map(x=>place(a,y,0)[x]));
            if(R<e)lo=m;else hi=m;
          }
          const p=add(middle,mul(d,lo));
          const puff=(parted?.03:.017)*sin(PI*min(1,v*1.12))**.6*(1-.35*smooth(2,3,q));
          const thick=(.006+puff+.0045*strand*sin(PI*v)**.4+.03*sin(PI*min(1,v*1.05))**.5)*smooth(1.02,.9,v)+.004;
          const seam=parted?bell(near(phi),.055)*smooth(.35,.6,v):0;
          return [...add(p,mul(d,thick*(1-.55*seam))),clamp(.42*max(0,-strand)*lift+.7*seam+.12)];
        });
      });
      const thin=old?.28:0,streak=c.streak?1.2:9;
      grid(cols,rows,(u,v)=>paths[Math.round(u*cols)%cols][rows-Math.round(v*rows)],(u,v)=>{
        const phi=near(u*tau);
        let k=c.hair;
        if(abs(phi-streak+.55)<.13)k=blend(c.hair,'a9a39a',.75);
        // 发际只留薄薄一层，皮色透出来。
        return v<.12?blend(k,c.skin,(.12-v)*3.6+thin):blend(k,c.skin,thin*.4);
      });
      const strands=(k,d)=>mod(k,d);
      const lock=(pts,o={})=>tube(o.c||c.hair,pts,{n:o.n||(tiny?7:12),steps:tiny?3:6,flat:o.flat||.75,mod:strands(o.k||5,o.d||.09)});
      // 鬓角几丝碎发。
      const wisps=!['cloth','helm','gauze','short'].includes(kind);
      if(wisps)for(const s of [-1,1]){
        const l=['guan','demon','paper'].includes(id)?.17:.07;
        tube(blend(c.hair,c.skin,.12),[[s*.196*f.w,.06,.075,.011],[s*.204*f.w,-.02,.082,.0085],[s*.198*f.w,-.05-l*.55,.09,.005],[s*.188*f.w,-.06-l,.098,.0004]],{n:6,steps:4,flat:.5});
      }
      // 刘海与鬓发，一格宽的发束看不见，每束至少两格。[发根 x, 发梢 x, 发梢 y, 粗细]
      const fringe={
        full:[[-.17,-.185,.0,.05],[-.1,-.105,.025,.052],[-.03,-.025,.035,.052],[.045,.055,.03,.052],[.115,.125,.02,.052],[.175,.19,.0,.05]],
        part:[[-.04,-.175,-.01,.052],[-.05,-.115,.05,.05],[.03,.115,.05,.05],[.02,.175,-.01,.052]],
        side:[[.08,-.02,.07,.055],[.09,-.1,.045,.056],[.07,-.18,-.01,.054],[.1,.15,.05,.05],[.11,.19,.0,.048]],
        swept:[[.0,-.135,.035,.04],[-.05,-.19,-.05,.036],[.05,.15,.03,.04],[.08,.2,-.06,.034]],
        rough:[[-.15,-.19,.03,.05],[-.08,-.12,.055,.05],[.0,.02,.06,.052],[.08,.12,.05,.05],[.15,.195,.02,.05]]
      }[kind==='cloth'?'':c.bangs]||[];
      for(const [x0,x1,y1,r] of fringe){
        const z=(x,y)=>S.front(clamp(x,-.19,.19),y);
        tube(c.hair,[[x0,.255,hf(.255)*.86+.02,r*.8],[lerp(x0,x1,.5),.175,z(lerp(x0,x1,.5),.175)+.028,r],[lerp(x0,x1,.85),lerp(.175,y1,.55),z(x1,y1)+.03,r*.92],[x1,y1,z(x1,y1)+.02,r*.35]],{n:7,steps:3,flat:.5,shift:(q,p,ax,t)=>{q[3]=0},mod:(a,t)=>[1,t>.8?.25:0]});
      }
      if(c.locks)for(const s of [-1,1]){
        const l=c.locks;
        tube(c.hair,[[s*.18,.13,.07,.034],[s*.226,.02,.045,.046],[s*.232,-.12,.03,.044],[s*.205,-.2-l,.03,.014]],{n:7,steps:4,flat:.7});
      }
      if(c.gem)for(const [x,y,z,r,k] of c.gem)ball(k,x,y,z,r,r,r*.8,0,8);
      const pin=(paint,x,y,z,l=.17)=>tube(paint,[[x-l,y+.012,z,.005],[x+l*.85,y-.012,z,.0075]],{n:6,steps:2});
      // A coil of hair: flattened ball with a spiral running through it.
      const coil=(x,y,z,r,h,tilt=0,turns=2.4)=>grid(tiny?14:30,tiny?8:18,(u,v)=>{
        const a=u*tau,b=(v-.5)*PI,q=sin(a*2+v*turns*tau),k=1+.055*q*cos(b);
        const X0=r*k*cos(b)*sin(a),Y0=h*k*sin(b),Z0=r*k*cos(b)*cos(a);
        return [x+X0,y+Y0*cos(tilt)-Z0*sin(tilt),z+Z0*cos(tilt)+Y0*sin(tilt),clamp(-q)*.5];
      },c.hair);
      if(['knot','ribbon','thin','scholar'].includes(kind)){
        const r=old?.085:.115;
        coil(0,.375,-.105,r,r*.98,-.35);
        tube(blend(c.tie||(kind==='ribbon'?c.belt:c.trim),INK,.1),Array.from({length:13},(_,i)=>[r*.8*sin(i*PI/6),.325-.02*cos(i*PI/6),-.095+r*.8*cos(i*PI/6)]),{r:.013,n:6,steps:1});
        if(kind!=='ribbon')pin(old?'7a6650':'5d4a3a',0,.37,-.105,.125);
      }
      if(kind==='crown'){
        coil(0,.385,-.1,.062,.075,-.25);
        lathe((u,v)=>v>.8||v<.2?'74756f':'9a9b94',[[.325,.07,.072,0,-.095],[.33,.077,.079,0,-.095],[.4,.068,.07,0,-.1],[.425,.075,.077,0,-.1],[.425,.05,.05,0,-.1]],20);
        pin('6f716c',0,.385,-.1,.15);
      }
      if(kind==='high'){
        coil(-.012,.37,-.085,.14,.1,-.4);coil(.03,.48,-.1,.1,.085,-.55);
        tube('8d8a7d',[[-.13,.4,-.05,.005],[.17,.345,-.085,.007]],{n:6});
        ball('8b6f62',-.145,.405,-.045,.02,.022,.016,0,8);
      }
      if(kind==='bun'){coil(0,.2,-.31,.14,.13,1.3);pin('6b5744',0,.17,-.3,.16)}
      if(kind==='low'){coil(0,-.045,-.3,.135,.11,1.35);pin(id==='du'?'6c7a5f':'7a6a55',.01,-.02,-.31,.155)}
      if(kind==='loops')for(const s of [-1,1]){
        const x=s*.21,y=.25,z=-.08;
        tube(c.hair,Array.from({length:15},(_,i)=>{const a=i/14*tau;return [x+s*(.045+.058*(1-cos(a))*.62),y+.02+.082*sin(a),z-.02*(1-cos(a)),.062-.008*cos(a)]}),{n:tiny?7:12,steps:2,mod:strands(5,.08)});
        ball(c.belt,x-s*.0,y-.02,z+.03,.05,.055,.05,0,10);
      }
      if(kind==='wild'){
        coil(.02,.35,-.13,.075,.062,-.4);
        for(let i=0;i<9;i++){
          const a=PI+(i-4)*.36,p=place(a,-.08,.006),l=.2+.09*r2();
          lock([[...place(a,.05,.012),.03],[...p,.038],[p[0]*1.12,p[1]-l*.6,p[2]*1.1,.026],[p[0]*1.05+.02*(r2()-.5),p[1]-l,p[2]*1.04,.001]]);
        }
      }
      if(kind==='short'||c.stray)for(let i=0;i<9;i++){
        const a=PI+(i-4)*.33,p=place(a,-.12,.004);
        lock([[...place(a,.04,.01),.03],[...p,.036],[p[0]*1.04,p[1]-.09,p[2]*.98,.001]]);
      }
      if(kind==='braids'||kind==='short'){       // 薄刘海，从发际自然垂下。
        for(let i=-3;i<=3;i++){
          const x=i*.036+.01,l=(.062+.012*sin(i*2.3))*(kind==='short'?.75:1);
          tube(blend(c.hair,c.skin,.05),[[x*.72,.225,hf(.225)*sqrt(max(0,1-(x*3.2)**2))+.0,.012],[x*.95,.17,S.front(x*.95,.17)+.008,.0265],[x*1.06,.17-l*.55,S.front(x*1.06,.17-l*.55)+.007,.02],[x*1.12+.006,.17-l,S.front(x*1.1,.17-l)+.006,.0006]],{n:7,steps:4,flat:.3,mod:mod(3,.06)});
        }
      }
    }
    function hats() {
      const kind=c.hairdo;
      if(kind==='cloth'){
        // 头巾先裹额，再收到脑后打结。
        const [W,B]=[S.W,S.B];
        grid(tiny?32:60,tiny?8:16,(u,v)=>{
          const a=u*tau,k=cos(a),low=lerp(.128,-.02,smooth(1,2.7,abs(near(a)))),y=lerp(low,.375,v),q=sqrt(max(0,1-(max(0,y-.1)/.277)**2));
          const g=.006*sin(9*a+v*11)*(1-v)+.007*sin(4*a+6*v);
          return [(.275*f.w*q+g)*sin(a),y,((k>0?.275:.31)*q+g)*k-.004,clamp(sin(9*a+v*11))*.42*(1-v*.6)];
        },(u,v,p)=>v<.1?blend(c.band,INK,.32):dye(c.band)(u,v,p));
        ball(c.band,.02,.0,-.275,.044,.038,.034);
        for(const s of [-1,1])tube(c.band,[[.02,0,-.29,.02],[.02+s*.06,-.07,-.315,.034],[.02+s*.085,-.19,-.3,.026]],{flat:.3,n:8,steps:4});
      }
      if(kind==='bun'&&c.band){
        tube(c.band,Array.from({length:21},(_,i)=>{const a=i/20*tau;return [.228*f.w*sin(a),.205-.035*(1-cos(a)),(cos(a)>0?.205:.25)*cos(a),.026]}),{n:8,steps:1,flat:.6});
      }
      if(c.hat&&!c.hatback)straw();
    }
    // 斗笠。put 把头上的位置换到别处，挂背后时用。
    function straw(put=p=>p) {
        const cone=c.hat==='cone',R=cone?.45:.4,y0=cone?.17:.2,top=cone?.47:.43;
        const shape=(a,v)=>{
          const r=cone?R*(1-v)+.008:(v<.6?lerp(R,.2,v/.6):lerp(.2,.02,((v-.6)/.4)**1.6));
          const y=cone?lerp(y0,top,v**.94):v<.6?y0+.05*(v/.6)+.012*sin(a*3)*(1-v/.6):lerp(y0+.05,top,sqrt((v-.6)/.4));
          return [r*sin(a),y-.1*r*cos(a)*(cone?.5:.3)+.02*r*sin(a),-.018+r*cos(a)];
        };
        const cane=cone?'a18a5f':'b09a6c';
        grid(tiny?40:96,tiny?8:18,(u,v)=>{const p=put(shape(u*tau,v));p.push(cone?.3*((u*48)%1>.55)+.35*(v*7%1<.13):.32*clamp(sin(v*60+u*4))+.2*clamp(sin(u*tau*20)));return p},(u,v)=>v<.05?blend(cane,INK,.35):cane);
        grid(tiny?30:60,4,(u,v)=>{const q=shape(-u*tau,v*.8);q[1]-=.014;const p=put(q);p.push(.75);return p},blend(cane,INK,.3));
    }
    function caps() {
      const kind=c.hairdo;
      if(kind==='scholar'){
        // 方巾，前低后高，两带垂肩。
        grid(28,10,(u,v)=>{
          const a=u*tau,s=sin(a),k=cos(a),y=lerp(.145-.03*k,.4+.045*-k,min(1,v*1.12)),sq=.8,r=lerp(1,1.06,v)*(v>.95?.02:1);
          return [.212*f.w*sign(s)*abs(s)**sq*r,y,(k>0?.212:.25)*sign(k)*abs(k)**sq*r-.012];
        },(u,v)=>v<.12?blend('34383d',INK,.4):'3a4046');
        for(const s of [-1,1])tube('3a4046',[[s*.06,.2,-.262,.018],[s*.075,.02,-.31,.022],[s*.09,-.2,-.31,.024]],{flat:.25,n:7,steps:4,side:[1,0,0]});
      }
      if(kind==='gauze'){
        // 乌纱：前屋低，后山高，两翅平伸。
        const black='2c2b2f';
        lathe((u,v)=>v<.2?blend(black,INK,.4):black,[[.13,.214*f.w,.222,0,-.012],[.2,.217*f.w,.226,0,-.014],[.29,.185*f.w,.19,0,-.02],[.33,.12,.13,0,-.03],[.335,.001,.001,0,-.03]],32);
        lathe(black,[[.24,.13,.085,0,-.1],[.38,.135,.09,0,-.115],[.44,.105,.072,0,-.12],[.45,.001,.001,0,-.12]],24);
        for(const s of [-1,1])grid(10,3,(u,v)=>{const x=.1+.3*u,q=.034*sin(PI*min(1,u*1.05+.12))**.6;return [s*x,.2+.02*u+lerp(-q,q,v),-.16-.02*u]},black,false);
      }
      if(kind==='helm'){
        const iron='6a6a67',ribs=(u,v)=>(u*8)%1<.08?blend(iron,INK,.45):v<.14?'4a3a2e':iron;
        grid(tiny?32:64,14,(u,v)=>{
          const a=u*tau,y=lerp(.118,.4,v),q=sqrt(max(0,1-((y-.118)/.285)**2.3));
          return [.242*f.w*q*sin(a)+0,y,(cos(a)>0?.236:.262)*q*cos(a)-.008];
        },ribs);
        tube('4f4f4d',[[0,.39,-.01,.03],[0,.45,-.01,.014],[0,.5,-.012,.003]],{n:10});
        tube('713a30',[[0,.47,-.015,.014],[.02,.5,-.08,.028],[.03,.42,-.17,.024],[.035,.3,-.23,.002]],{n:9,steps:5,mod:mod(5,.12)});
        // 护颈三层甲叶。
        grid(tiny?24:44,14,(u,v)=>{
          const a=lerp(1.22,tau-1.22,u),y=lerp(-.24,.13,v),out=.03+.06*(1-v)+.012*((v*4)%1);
          return [(.235*f.w+out)*sin(a),y,(.25+out)*cos(a)-.012];
        },(u,v)=>(v*4)%1<.16||(u*18+floor(v*4)%2*.5)%1<.12?blend(c.armor,INK,.5):c.armor,false);
      }
    }

    // ---- 长发与发尾，跟着身子慢一步 ----
    part('垂发与头饰');
    const lag=walk?[-.05*sin(phase-1),-(run?.2:.07)-.02*cos(2*phase-1)]:pose?.sway?[pose.sway[0]*.8,pose.sway[1]*.8]:[0,0];
    const drift=(p,k)=>[p[0]+lag[0]*k,p[1]+(run?.12*k:0),p[2]+lag[1]*k];
    const tress=(pts,o={})=>tube(o.c||c.hair,pts.map(p=>[p[0],p[1],p[2],p[3]*1.7]),{n:tiny?8:o.n||14,steps:tiny?3:7,flat:o.flat||.7,mod:mod(o.k||6,o.d||.08,o.s||0)});
    if(c.hairdo==='tail'&&c.ribbon){
      // 男子高束发：一把扎起，发带打结垂两条。tail 是垂下的长短。
      const l=c.tail,h=(x,y,z,r,k)=>[...drift(head([x,y,z]),k),r],big=.72+.28*min(1,l*1.6);
      tress([h(0,.3,-.1,.05,0),h(0,.4,-.12,.05*big,0),h(0,.49,-.17,.066*big,.05),h(-.01,.45,-.29,.07*big,.15),h(-.016,.36-.3*l,-.37,.066*big,.35),h(-.02,.32-.8*l,-.38,.048*big,.7),h(-.012,.3-1.16*l,-.36,.001,1)]);
      tress([h(.02,.44,-.14,.03,0),h(.06,.46,-.22,.036*big,.1),h(.075,.36-.2*l,-.33,.034,.3),h(.07,.32-.62*l,-.35,.022,.65),h(.075,.3-.92*l,-.34,.001,.9)],{k:4});
      at(head,()=>{for(const q of [0,1,2])tube(q===1?blend(c.ribbon,'e6dcc2',.22):c.ribbon,Array.from({length:13},(_,i)=>[.078*sin(i*PI/6),.345+q*.026-.012*cos(i*PI/6),-.108-q*.006+.078*cos(i*PI/6)]),{r:.019,n:6,steps:1})});
      for(const s of [-1,1])tress([h(s*.05,.37,-.14,.016,0),h(s*.15,.33,-.24,.022,.3),h(s*.215,.24-.3*max(l,.4),-.27,.022,.65),h(s*.235,.2-.56*max(l,.4),-.25,.015,1)],{c:c.ribbon,flat:.35,k:2,d:0});
    }
    else if(c.hairdo==='tail'){
      const h=(x,y,z,r,k)=>[...drift(head([x,y,z]),k),r];
      const b=(x,y,z,r,k)=>[...drift(chest([x,y,z]),k),r];
      tress([h(0,.235,-.215,.045,0),h(-.005,.31,-.29,.062,.05),h(-.012,.27,-.375,.072,.15),h(-.02,.06,-.385,.07,.35),b(-.03,2.42,-.375,.062,.6),b(-.04,2.16,-.335,.045,.85),b(-.05,1.95,-.32,.001,1.1)]);
      tress([h(.012,.27,-.33,.03,.05),h(.035,.16,-.39,.042,.2),h(.045,-.05,-.385,.038,.4),b(.05,2.28,-.345,.024,.7),b(.06,2.1,-.32,.001,.9)],{k:4});
      const T=head;
      at(T,()=>{for(const q of [0,1,2])tube(q===1?'9c4032':'7d3328',Array.from({length:11},(_,i)=>[.05*sin(i*PI/5),.262+q*.013+.04*cos(i*PI/5),-.243-q*.017-.012*cos(i*PI/5)]),{r:.0105,n:6,steps:1})});
      tress([h(.03,.25,-.27,.01,0),h(.075,.1,-.36,.014,.3),h(.09,-.12,-.37,.013,.6),b(.1,2.3,-.35,.002,.9)],{c:'8d3a2d',flat:.3,k:2,d:0});
    }
    if(c.hairdo==='ribbon')for(const s of [-1,1])tress([[...head([s*.02,.33,-.17]),.01],[...drift(head([s*.05,.22,-.31]),.3),.017],[...drift(head([s*.07,0,-.34]),.7),.018],[...drift(head([s*.085,-.2,-.33]),1),.012]],{c:c.belt,flat:.25,k:2,d:0});
    if(c.hairdo==='loose'||c.hairdo==='crown'){
      const len=c.hairdo==='loose'?1.72:1.86;
      for(let i=-3;i<=3;i++){
        const x=i*.056,q=abs(i)/3,z=-.255+.055*q*q;
        tress([[...head([x*.75,.1,-.205+.04*q]),.03],[...head([x*1.05,-.06,z+.02]),.05],[...drift(chest([x*1.15,2.3,-.17+.03*q]),.15),.052],[...drift(chest([x*1.2,2.06,-c.chest-.05+.02*q]),.45),.05],[...drift(chest([x*1.1+.012*(i%2),len+.09*(i%2?1:.3)+.05*q,-c.chest-.04]),.9),.001]],{n:10,k:4,d:.1,s:i,flat:.62});
      }
      if(c.hairdo==='loose')at(head,()=>{
        grid(20,10,(u,v)=>{const a=u*tau,b=(v-.5)*PI,q=sin(a*2+v*12);return [.06*(1+.06*q)*cos(b)*sin(a),.27+.05*sin(b),-.245+.055*cos(b)*cos(a),clamp(-q)*.5]},c.hair);
        tube('5e4b40',[[-.1,.285,-.255,.005],[.1,.262,-.262,.007]],{n:6});
        for(const s of [-1,1])tube(c.hair,[[s*.186,.13,.03,.007],[s*.205,.125,-.07,.02],[s*.13,.2,-.2,.022],[s*.02,.27,-.245,.012]],{n:8,steps:5,flat:.5,mod:mod(3,.1)});
      });
    }
    if(c.hairdo==='braids')for(const s of [-1,1]){
      // 三股辫，节节收细。
      const pts=[[...head([s*.17,-.06,-.12]),0],[...head([s*.2,-.2,-.05]),0],[...drift(chest([s*.26,2.17,.16]),.1),0],[...drift(chest([s*.25,1.98,.25]),.35),0],[...drift(chest([s*.235,1.74,.26]),.6),0]];
      const n=tiny?12:27;
      for(let j=0;j<=n;j++){
        const p=curve(pts,j/n),r=lerp(.085,.06,j/n);
        ball(j%2?c.hair:blend(c.hair,INK,.18),p[0]+(j%2?.013:-.013),p[1],p[2]+(j%2?.004:0),r*.82,r*1.45,r*.8,(j%2?.62:-.62),tiny?6:10);
      }
      const e=curve(pts,1);
      ball(c.trim,e[0],e[1]-.03,e[2],.07,.045,.06,0,8);
      tress([[e[0],e[1]-.03,e[2],.017],[e[0],e[1]-.08,e[2]+.004,.02],[e[0],e[1]-.13,e[2],.001]],{n:7,k:3});
    }
    if(id==='paper')at(head,()=>{              // 一朵素纸花。
      for(let i=0;i<5;i++){const a=i*tau/5+.3;ball(i%2?'d3ccba':'ddd7c8',.215+.0*cos(a),.17+.06*cos(a),.09+.06*sin(a),.03,.045,.045,0,7)}
      ball('e0a63c',.25,.17,.09,.025,.028,.028,0,6);
    });

    // ---- 随身物件，一人至多两样 ----
    part('随身物件');
    const hold=hands[0],grip=add(hold.wrist,mul(hold.dir,.055));
    if(c.hatback)at(chest,()=>{
      // 斗笠背在身后，一根细绳从颈前绕过。笠口贴背，尖朝后。
      const k=1.06,z0=-c.chest-.07;
      straw(([x,y,z])=>[x*k,2.0+z*k,z0-(y-.17)*k*.72]);
      for(const s of [-1,1])tube('6a563f',[[s*.3,2.02,z0+.01,.011],[s*.2,2.27,-.07,.011],[s*.13,2.2,.14,.011],[s*.02,2.08,.23,.011]],{n:6,steps:5});
    });
    if(c.scarf)at(chest,()=>{
      grid(36,8,(u,v)=>{
        const a=u*tau,b=v*tau,r=.06+.008*sin(a*5+b);
        return [(c.neck+.045+r*cos(b)*.9)*sin(a),2.285+r*1.15*sin(b)-.035*cos(a)-.01,-.012+(c.neck+.045+r*cos(b)*.9)*cos(a),.4*clamp(sin(a*5+b*2))];
      },dye(c.scarf));
      ball(c.scarf,.045,2.215,.165,.036,.032,.028);
      for(const s of [0,1])tube(c.scarf,[[.045,2.21,.17,.016],[.075+s*.05,2.13,.205,.034],[.07+s*.085,2.03,.222,.022]],{flat:.35,n:8,steps:4,side:[1,0,0]});
    });
    if(c.beads)at(chest,()=>{
      for(let i=0;i<=17;i++){const a=lerp(-2.1,2.1,i/17),y=2.17-.27*max(0,cos(a*.75))**1.5,p=torso(a*.62,y,.05);ball('4d392c',...p,.022,.022,.022,0,7)}
    });
    if(c.strap)at(chest,()=>{
      const rows=[[1.9,2.2],[1.25,2.26],[.7,2.12],[.2,1.95],[-.35,1.78],[-.95,1.64],[-1.6,1.62],[-2.4,1.78],[-3.2,1.98],[-4.383,2.2]];
      tube(c.strap,rows.map(([a,y])=>[...torso(a,y,.035),.026]),{flat:.35,n:7,steps:5,side:[.7,.7,0]});
      const p=torso(-1.75,1.5,.1);
      ball(blend(c.strap,'8a7a60',.35),p[0],1.45,p[2],.07,.1,.12,0,14);
      ball(blend(c.strap,INK,.15),p[0]-.012,1.5,p[2],.07,.066,.124,0,14);
    });
    if(c.towel)at(chest,()=>{
      const rows=[[1.62,-.2],[1.9,-.215],[2.14,-.12],[2.215,-.01],[2.13,.12],[1.94,.235],[1.72,.235]];
      grid(8,24,(u,v)=>{
        const [y,z]=curve(rows,v),x=.17+(u-.5)*.13;
        return [x+.008*sin(v*9),y+.018*(1-(2*u-1)**2)-(u*.03),z+(z>0?.03:-.03)*(1-abs(2*u-1)*.4),.45*clamp(sin(u*16))];
      },(u,v)=>v<.05||v>.95||abs(v-.9)<.015?blend(c.towel,'5c6a72',.6):c.towel,false);
    });
    if(c.rope)at(chest,()=>{
      for(let j=0;j<3;j++)tube(j%2?'8f7d5a':'9c8a66',Array.from({length:29},(_,i)=>{
        const a=i/28*tau,k=.012*j;
        return [-.02+(.31+k)*cos(a)*.93+.03*sin(a),1.93+(.36+k)*sin(a)*.98,(sin(a*1)>.2?.02:0)+.235*(j%2?1:.96)*cos(a-.4)*.55+(.09+.02*j)*sin(a-PI/2)*0+.1];
      }),{r:.018,n:7,steps:1,mod:(a,t)=>[1,clamp(sin(t*180+a))*.5]});
    });
    if(c.basket&&!pose)at(chest,()=>{
      const herb=id==='du',weave=herb?'8e7650':'97805a',z=-c.chest-.17;
      const rows=[[1.5,.02,.02,0,z],[1.505,.15,.105,0,z]];
      for(let i=1;i<=12;i++){const t=i/12;rows.push([1.505+.56*t,lerp(.155,.215,t**.8),lerp(.11,.15,t**.8),0,z-.012*t])}
      rows.push([2.09,.226,.16,0,z-.012],[2.09,.19,.128,0,z-.012],[1.95,.18,.12,0,z-.012]);
      lathe((u,v)=>v>.8?blend(weave,INK,.25):((floor(u*26)+floor(v*15))%2?weave:blend(weave,INK,.3)),rows,52);
      for(const s of [-1,1])tube(blend(weave,INK,.35),[[s*.16,1.98,-c.chest-.03,.018],[s*.19,2.19,-.1,.018],[s*.19,2.17,.08,.018],[s*.2,1.98,c.chest+.012,.018],[s*.235,1.76,.13,.018],[s*.17,1.62,-c.chest-.05,.018]],{flat:.5,n:7,steps:6});
      for(let i=0;i<(herb?11:8);i++){
        const a=i*2.4,r=.05+.1*rand(),x=r*sin(a),q=z+r*.6*cos(a),l=.1+.12*rand();
        if(herb)tube(i%3?'6f7d58':'8c9468',[[x,2.02,q,.012],[x*1.2,2.12+l*.4,q-.01,.024],[x*1.6,2.1+l,q-.03,.001]],{flat:.35,n:6,steps:4});
        else tube('a7965f',[[x,2.02,q,.01],[x*1.3,2.15+l*.5,q-.01,.008],[x*2,2.12+l,q-.04,.013]],{n:5,steps:4});
      }
    });
    if(c.cape)at(chest,()=>{
      // 旧蓑衣，两层草，边缘参差。
      for(const [y0,y1,w0,w1] of [[1.5,2.16,.5,.24],[1.78,2.24,.47,.14]]){
        const n=tiny?44:110;
        grid(n,12,(u,v)=>{
          const g=.3,a=lerp(g,tau-g,u),i=Math.round(u*n),rag=.05*sin(i*2.7)+.035*sin(i*5.1);
          const y=lerp(y0+rag,y1,v),r=lerp(w0,w1,v**2.4)+.012*sin(i*2.7)*(1-v);
          return [r*sin(a)*1.02,y,(r*.66)*cos(a)-.02,.55*clamp(sin(i*2.7))*(1-v*.5)+.12];
        },(u,v)=>blend(c.cape,v<.2?'6a5a3c':c.cape,.6),false);
      }
      tube('6b5a40',[[.1,2.24,.12,.01],[.0,2.19,.17,.012],[-.1,2.24,.12,.01]],{n:6});
    });
    if(c.staff&&!pose){
      const x=grip[0],z=grip[2];
      tube((u,v)=>blend('6d5941',INK,.2*(sin(v*40)>.7)),[[x+.02,.02,z+.03,.02],[x+.012,.9,z+.01,.021],[x,1.9,z,.02],[x-.02,2.7,z-.01,.022],[x-.035,2.86,z-.02,.03],[x-.02,2.92,z-.02,.006]],{n:9,steps:6});
    }
    if(id==='tea'&&!pose&&!walk){
      const q=add(grip,[.07,.075,.075]);
      lathe('8fa093',[[q[1]-.045,.03,.03,q[0],q[2]],[q[1]-.02,.05,.05,q[0],q[2]],[q[1]+.045,.066,.066,q[0],q[2]],[q[1]+.045,.055,.055,q[0],q[2]],[q[1]+.026,.001,.001,q[0],q[2]]],18);
    }
    if(id==='du'&&!pose&&!walk)for(const [i,k] of [[-1,.5],[0,1],[1,.7]]){
      const e=add(grip,[i*.075,.26+k*.08,.02]);
      tube('66744f',[[...add(grip,[0,-.08,.01]),.005],[...add(grip,[i*.02,.1,.01]),.006],[...e,.004]],{n:5,steps:4});
      for(const s of [-1,1])for(const t of [.55,.8,1]){const p=mix(grip,e,t);tube(k>.8?'7d8a5c':'6a7852',[[...p,.004],[...add(p,[s*.035,.03,.01]),.016],[...add(p,[s*.065,.075,0]),.001]],{flat:.35,n:6})}
    }
    if(id==='paper'&&!pose&&!walk){
      const g=hands[1],o=add(g.wrist,add(mul(g.dir,.1),[.0,.1,.02]));
      const fold=(a,b,d,t)=>grid(1,1,(u,v)=>add(mul(a,1-v),mul(add(mul(b,1-u),mul(d,u)),v)),t,false);
      const p=(x,y,z)=>add(o,[x,y,z]);
      fold(p(-.09,.035,.02),p(.06,0,-.01),p(.04,.115,.06),'cfc8b6');fold(p(-.09,.035,.02),p(.06,0,-.01),p(.05,.105,-.09),'ddd7c7');
      fold(p(.02,.01,0),p(.13,.03,.03),p(.12,.02,-.04),'bdb5a2');fold(p(-.09,.035,.02),p(-.02,-.03,0),p(.06,0,-.01),'b3aa96');
    }
    if(id==='demon'&&!pose){
      // 灯没有点。细竹挑着，走动时略晃。
      const e=add(grip,[-.02+.02*late,.02,.2]),y=e[1];
      tube('5b4a3c',[[...add(grip,[.01,-.03,-.1]),.009],[...e,.007]],{n:6});
      tube('4a4038',[[e[0],y,e[2],.003],[e[0]+.02*late,y-.09,e[2],.003]],{n:5});
      const x=e[0]+.03*late,z=e[2];
      lathe((u,v)=>(u*8)%1<.14?'4c4137':v<.16||v>.84?'4c4137':'7d877b',[[y-.36,.045,.045,x,z],[y-.35,.075,.075,x,z],[y-.31,.095,.095,x,z],[y-.22,.103,.103,x,z],[y-.14,.09,.09,x,z],[y-.105,.066,.066,x,z],[y-.09,.02,.02,x,z]],56);
    }
    // 兵器另画时，只报握处与走向。长兵由两手连成一线。
    let held=null;
    if(pose?.grip){
      const o=chest([0,0,0]),n=hands[0].wrist,g=pose.edge||0,b=pose.tilt||0;
      const way=pose.grip==='pole'?unit(sub(n,hands[1].wrist)):sub(chest([g,sin(b),cos(b)].map(v=>v/hypot(g,1))),o);
      held=[add(n,mul(hands[0].dir,.05)),way];
    }
    if(pose?.blade!=null){
      // 剑随右腕走。剑身两面开坡，靠中脊分明暗。
      const a=pose.blade,o=chest([0,0,0]),turn=p=>sub(chest(p),o),g=grip;
      const along=turn([pose.edge||0,sin(a),cos(a)].map(v=>v/hypot(pose.edge||0,1))),across=unit(cross(along,turn([1,0,0]))),flat=cross(across,along);
      const pt=(l,h=0,w=0)=>add(g,add(mul(along,l),add(mul(across,h),mul(flat,w))));
      tube((u,v)=>sin(v*44)>.3?'4a3a30':'5d4a3c',[[...pt(-.13),.018],[...pt(.075),.02]],{n:9,steps:10});
      ball('7c6a48',...pt(-.15),.026,.026,.026,0,9);
      tube('77664a',[[...pt(.08,-.068),.013],[...pt(.092),.022],[...pt(.08,.068),.013]],{n:8,steps:4});
      for(const s of [-1,1])for(const q of [-1,1])grid(1,8,(u,v)=>{
        const l=[.09,.3,.55,.8,.95,1.04,1.09,1.13,1.17][Math.round(v*8)],w=.032*(1-.2*v)*(v>.7?(1-v)/.3:1);
        return pt(l,q*u*w,s*(1-u)*.009*(1-v*.8));
      },q>0?'b9bbb2':'8d9290',false);
    }

    // ---- 收尾 ----
    // 腿比身子多抻两成，头大身短也还立得住。胯以上整个抬起来，不变形。
    const tall=y=>y<HIP?y*LEG:y+HIP*(LEG-1);
    const fit=p=>[p[0]*c.h,tall(p[1])*SQUASH*c.h,p[2]*c.h];
    for(let i=0;i<xyz.length;i+=3){xyz[i]*=c.h;xyz[i+1]=tall(xyz[i+1])*SQUASH*c.h;xyz[i+2]*=c.h}
    const spot=(x,y)=>fit(head([x,y,S.front(x,y)+.012]));
    const marks={eyes:[-1,1].map(s=>spot(s*.088*f.w,-.085)),mouth:spot(0,-.215),nose:spot(0,-.13),brow:[-1,1].map(s=>spot(s*.098*f.w,.045)),
      mark:f.mark?spot(0,.12):null,unit:H0*c.h,look:{...f,skin:c.skin,hair:c.hair,iris:c.iris||'3a2a2a',girl:!!(c.bust||c.girl)}};
    const solid=parts.filter((p,i)=>(parts[i+1]?.base??xyz.length/3)>p.base);
    return {xyz:new Float32Array(xyz),norm:new Float32Array(norm),color:new Uint8ClampedArray(color),index:new Uint32Array(index),parts:solid,marks,hold:held&&[fit(held[0]),fit(add(held[0],held[1]))]};
  }
  // 不带剑的人：用掌，或用拳。
  const unarmed=new Map([...'guan monk tea old keeper granny jade plum du chuan han teller'.split(' ').map(id=>[id,'palm']),...'wrap straw clay reed ochre boy lad shen lu tough lanky stub chief veteran'.split(' ').map(id=>[id,'fist'])]);
  return {build,unarmed,look,height:id=>look(id).h,ids:['demon','boat','paper','guan','du','qi'],
    folk:['tea','old','monk','wrap','straw','jade','ochre','plum','pine','clay','flax','reed','slate','indigo'],
    guests:['general','official','keeper','guard','granny','girl','boy','lad','shen','chuan','lu','tough','lanky','stub','han','chief','veteran','teller']};
})();
if(typeof module!=='undefined')module.exports=Sculpt;
