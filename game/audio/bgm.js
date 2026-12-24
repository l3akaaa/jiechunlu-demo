'use strict';
// 配乐。剧情页点名：Bgm.play('morning')；'none' 是要安静，约两秒淡出；没点名时自己看画面选曲。来源和许可见 来源.md。
// 环境声：Bgm.air(地方,天色) 照 rule 自己配；也能直接点名，Bgm.air('river')、Bgm.air('snow+bell')、Bgm.air('none')。跟着「音效」的音量走。
globalThis.Bgm=(()=>{     // 要挂在 globalThis 上，剧情页是这样找它的
 const root=new URL('.',document.currentScript?.src||new URL('audio/bgm.js',document.baseURI)).href;
 // files 轮着放；rest 一曲终了歇几秒再起；loop 首尾相接不停（文件尾巴多录了 2 秒开头，用来叠着接）
 const songs={
   title:{files:['taohua'],rest:4},
   morning:{files:['morning'],rest:9},
   town:{files:['town','fair','amble'],rest:4},
   street:{files:['street'],rest:7},                        // 第一章的镇上：平静，有点人气
   lone:{files:['lone'],rest:9},                            // 清早那支调子压低放慢：挨了打、爹没回来
   dusk:{files:['dusk'],rest:7},
   night:{files:['night'],rest:7},
   farewell:{files:['farewell'],rest:6},
   dawn:{files:['dawn'],rest:8},
   mountain:{files:['night','dawn'],rest:9},
   fight:{files:['fight'],loop:true},
   spar:{files:['spar'],loop:true},
   boss:{files:['boss'],loop:true}
 };
 // 环境声都压得很低，垫在说话和配乐底下。bell 是山上远远的钟，要剧情点名才响
 const airs={
   river:{files:['air-river'],loop:true,air:.23},
   snow:{files:['air-snow'],loop:true,air:.2},
   wind:{files:['air-wind'],loop:true,air:.2},
   bell:{files:['air-bell'],loop:true,air:.26}
 };
 const master=.55,duck=.72,tail=2,battle=new Set(['fight','spar','boss']);
 const decks={},winds={},dead=new Set();
 let blow=['',''],asked='',staged=false,now='',maybe='',since=0,sure=false,level=1,open=false,last=0,brawl=false;
 const get=fn=>{try{return fn()}catch{}};
 const volume=k=>globalThis.Settings?Settings.volume(k):1,on=()=>volume('music')>0;
 const silent=()=>document.hidden||!on(),still=()=>document.hidden||!(volume('sfx')>0),mute=d=>d.song.air?still():silent();

 // —— 选曲 ——
 function auto(){
   const scr=get(()=>screen);
   if(typeof scr!=='string'||scr==='title')return 'title';
   const w=get(()=>WorldBook.current()),c=w?.saga?.core?.scene,page=c&&get(()=>Saga.lines(w,c.id,c.at));
   if(page){
     const t=page.title||'';
     if(/天亮/.test(t))return 'dawn';
     if(/夜/.test(t)||page.mood==='storm')return 'night';
     if(/傍晚/.test(t)||page.mood==='dusk')return 'dusk';
   }
   const place=page?.site||(scr==='map'&&!w?.onFoot?get(()=>s.loc):null)||w?.place;
   if(['hall','north','bridge','gorge'].includes(place))return 'mountain';
   const h=w?Math.floor(w.time%96/8):5;                     // 十二时辰，子时为 0
   if(!page&&(h>=10||h<3))return 'night';
   if(!page&&h===9)return 'dusk';
   return ['town','canal'].includes(place)?'town':'morning';
 }
 function want(){
   if(document.querySelector('.cb')){
     const A=get(()=>SagaCombatView.view()?.A),b=A?.b;
     if(A?.plain&&b?.spar)return asked||'morning';            // 跟爹学、打木桩，不用打架的曲子
     return b?.spar||b?.drill||A?.plain?'spar':b?.foe?.phase2?'boss':'fight';
   }
   if(asked){
     // 剧情演完、回了标题，点的曲子也就作罢
     const live=!!get(()=>WorldBook.current().saga.core.scene)&&get(()=>screen)!=='title';
     if(live)staged=true;else if(staged){asked='';staged=false}
   }
   return asked||auto();
 }

 // —— 环境声：看地方和天色 ——
 function rule(site,mood){
   if(mood==='storm')return ['snow'];                        // 下大雪那夜河也冻住了，没有水声
   if(['dock','canal','isle','mill','port'].includes(site))return ['river'];
   return ['north','bridge','gorge','hall','ruins'].includes(site)?['wind']:[];
 }
 function around(){
   const scr=get(()=>screen),[site,mood]=blow;
   if(typeof scr!=='string'||scr==='title')return [];
   if(site==='none')return [];
   const named=site.split('+').filter(n=>airs[n]);
   if(named.length)return named;
   const w=get(()=>WorldBook.current());
   if(site||w?.saga?.core?.scene)return rule(site,mood);      // 剧情里没说地方，就是黑底字卡，静着
   return rule((scr==='map'&&!w?.onFoot?get(()=>s.loc):null)||w?.place,'');
 }

 // —— 唱机：每个曲名一台，停下时记着放到哪儿 ——
 function deck(name,all=decks){
   return all[name]||={name,song:songs[name]||airs[name],n:0,el:null,old:null,mix:1,gain:0,to:0,speed:.5,rest:0,left:0,wait:false};
 }
 function load(d){
   const {files}=d.song;let file='';
   for(let i=0;i<files.length;i++,d.n++)if(!dead.has(files[d.n%files.length])){file=files[d.n%files.length];break}
   d.el=null;d.wait=false;
   if(!file)return;                                          // 一首都没有，就安静
   const el=new Audio;el.preload='auto';el.dataset.song=file;
   el.addEventListener('error',()=>{dead.add(file);if(d.el===el){d.el=null;d.n++}},{once:true});
   el.src=root+file+'.mp3';d.el=el;
 }
 function start(d,el){
   if(!open||d.wait||!el?.paused||el.ended)return;
   d.wait=true;
   const p=el.play();
   p?.then(()=>{d.wait=false;if(mute(d)||!d.to&&!d.gain)el.pause()},e=>{d.wait=false;if(e?.name==='NotAllowedError')open=false});
 }
 function step(d,dt){
   const vol=v=>Math.min(1,Math.max(0,v));
   d.gain=d.to>d.gain?Math.min(d.to,d.gain+dt*d.speed):Math.max(d.to,d.gain-dt*d.speed);
   if(!d.to&&!d.gain){
     if(d.el&&!d.el.paused)d.el.pause();
     if(d.old){d.old.pause();d.old=null}
     return;
   }
   if(d.rest>0){d.rest-=dt;if(d.rest>0)return;d.rest=0;load(d)}
   if(!d.el&&d.to)load(d);
   const el=d.el;if(!el)return;
   const long=el.duration;
   const over=d.song.loop&&long>tail*3?el.currentTime-(long-tail):-9;
   if(over>-6&&!d.next){d.next=new Audio(el.src);d.next.preload='auto';d.next.dataset.song=el.dataset.song}
   if(over>=.12&&d.next){                                    // 接回开头：老的收、新的起，两边正放着同一段
     const fresh=d.next;d.next=null;d.old=el;d.el=fresh;d.mix=0;d.wait=false;
     fresh.volume=0;fresh.currentTime=over+.03;
   }else if(el.ended){d.n++;d.el=null;d.rest=d.song.rest||.1;return}
   if(d.mix<1){d.mix=Math.min(1,d.mix+dt/.4);if(d.mix===1&&d.old){d.old.pause();d.old=null}}
   const loud=Math.sin(d.gain*Math.PI/2)*(d.song.air?d.song.air*volume('sfx')*(brawl?.6:1):master*level*volume('music'));
   if(d.el){d.el.volume=vol(loud*Math.sin(d.mix*Math.PI/2));start(d,d.el)}
   if(d.old)d.old.volume=vol(loud*Math.cos(d.mix*Math.PI/2));
 }
 function hush(all=decks){for(const d of Object.values(all)){d.el?.pause();d.old?.pause();d.old=null;d.mix=1}}
 function tick(){
   const t=performance.now(),dt=Math.min(.25,(t-last)/1000);last=t;brawl=!!document.querySelector('.cb');
   if(still())hush(winds);
   else{
     const on=around();
     for(const n of on)winds[n]||=deck(n,winds);
     for(const [n,d] of Object.entries(winds)){d.to=on.includes(n)?1:0;step(d,dt)}
   }
   if(silent())return hush();
   let next=want();
   // 自己选的曲子，等画面稳住三分之一秒再换，免得换幕那一下闪进来一首不相干的
   if(next!==maybe){maybe=next;since=t}
   if(now&&next!==now&&!asked&&!sure&&!battle.has(next)&&next!=='title'&&t-since<350)next=now;
   sure=false;
   if(next!==now){
     const from=now,quick=battle.has(next);now=next;
     for(const d of Object.values(decks))if(d.to){d.to=0;d.speed=next==='none'?.5:quick?3:1.1;d.left=t}
     if(next==='none')return void Object.values(decks).forEach(d=>step(d,dt));
     const d=deck(next);
     // 离开太久的从头放；刚打完一架回来的，接着刚才那一句
     if(d.el&&!d.gain&&(battle.has(next)||d.left&&t-d.left>6e5)){d.el.currentTime=0;d.next=null}
     d.to=1;d.speed=quick?1.25:battle.has(from)?.6:.7;
   }
   const talk=!battle.has(now)&&document.querySelector('.sg-dialog,.dialog,.talk-face');
   level+=((talk?duck:1)-level)*Math.min(1,dt*2.5);
   // 上一首差不多收完，下一首才起，两首不同时响
   const all=Object.values(decks),busy=all.some(d=>!d.to&&d.gain>.12);
   for(const d of all)if(!(busy&&d.to&&!d.gain))step(d,dt);
 }
 function sync(){last||=performance.now();tick()}
 function wake(){open=true;sync()}

 // 点击声：真古筝拨一下
 const taps=[50,62,74];
 function tap(midi=69,vol=.05){
   if(document.hidden||!volume('sfx')||dead.has('pluck'))return;
   const base=taps.reduce((a,b)=>Math.abs(b-midi)<Math.abs(a-midi)?b:a),el=new Audio(root+'pluck-'+base+'.mp3');
   el.preservesPitch=false;el.playbackRate=2**((midi-base)/12);el.volume=Math.min(.5,vol*4.5)*volume('sfx');
   el.addEventListener('error',()=>dead.add('pluck'),{once:true});
   el.play()?.catch(()=>{});
 }

 // 同名不重来；不认得的名字、空名字，都交回自己选
 function play(name){asked=songs[name]||name==='none'?name:'';staged=false;sure=true;if(last)tick()}
 // 剧情换幕时叫一声，在哪儿、什么天色。演完传空的，就看人走到哪儿
 function air(site='',mood=''){blow=[String(site||''),String(mood||'')];if(last)tick()}
 for(const type of ['pointerdown','keydown'])document.addEventListener(type,wake,{capture:true});
 document.addEventListener('visibilitychange',()=>{last=performance.now();tick()});
 last=performance.now();open=true;                           // 先试着放；浏览器不许，就等第一次点击
 setInterval(tick,50);
 const show=all=>Object.values(all).map(d=>({name:d.name,file:d.el?.dataset.song||'',gain:d.gain,time:d.el?.currentTime||0,paused:d.el?d.el.paused:true,volume:d.el?.volume||0,rest:d.rest}));
 return {play,air,sync,tap,songs,airs,
   state:()=>({want:now,asked,open,level,decks:show(decks),air:show(winds),dead:[...dead]})};
})();
