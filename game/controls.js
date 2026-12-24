'use strict';
const lore=[];
const records=()=>[];
const help=[
 ['走路','WASD 或方向键走路，按一下 Shift 切换走和跑。也可以直接点地面。名字是金色的人有话跟你说，走近了按 E，或者直接点他。'],
 ['看剧情','按空格或点一下，看下一句。话没说完、动作没演完时，按了不会加快。想快些就按住 C 不放，跳过眼前这一小段，到要你选、要你动手的地方就停。手机上按住「长按 C」那块牌子。'],
 ['接下来做什么','右上角有四个图标：任务（J）、地图（M）、人物（P）、存档（K）。不知道该干什么，就点任务看看。'],
 ['打架','轮到你时，点亮着的格子走过去，点人就出手。绕到背后打更疼。打完按空格结束，对手打过来时会替你挡一部分。地上变红的格子是他马上要打的地方，赶紧走开。怒气满了按 F 放大招。'],
 ['还手','脚下发红、他又是直着打过来，就站住按空格，让开半步，当场还他一下。还完要歇两个回合才能再还。横着扫一片的还不了，赶紧走开。'],
 ['存档','按 K 打开存档，自己能存六份。打架前、选岔路前、换一段戏，游戏也会自动存。标题页点「读档」就能回去。'],
 ['变强','修为靠打出来，不靠干等。找人切磋、打擂台、清山贼、过师父那一关，都会涨。按 G 打开侠客行，翻到「修为」，能看见现在最该打哪一场。'],
 ['受伤','打输了会带伤，出手会变弱。歇几天就好，去百草庐好得更快。'],
 ['认识人','跟人聊天、帮忙、送东西，交情会慢慢变深。熟了以后他们会说心事，也愿意跟你切磋、教你功夫。'],
 ['时间','在外面走动，时间会慢慢过。看对话、翻书、切到别的窗口，时间都停着。'],
 ['设置','随时按 Esc，或者点右上角的小图标。声音大小、明暗、全屏、语言、存档都在里面。嫌文字太古，把语言换成「白话」。'],
 ['存档',saveOK?'游戏会自动存在这个浏览器里。别清浏览器数据，也别挪动游戏文件夹。想换电脑接着玩，在设置的「存档」里导出一份。':'浏览器不让存档。关掉页面，进度就没了。']
];
// 配乐用的是别人署名授权的曲子，这一页必须留着。详细出处在 audio/来源.md、sfx/来源.md
const by=n=>'CC BY '+n+' · creativecommons.org/licenses/by/'+n;
const credits=[
 ['配乐','Taohua · Shenxian · Wuxia2 · Folk Chinese<br>PeriTune · peritune.com<br>'+by('4.0')],
 ['镇上的曲子','Shenyang<br>Kevin MacLeod · incompetech.com<br>'+by('4.0')],
 ['竹笛','Dizi Chinese Flute Loops and Samples Vol 1<br>Carlos Carty · jamendo.com/album/176992<br>'+by('3.0')],
 ['洞箫、琵琶','xiao-1 (161912) · Pipa-1 (162087)<br>xserra · freesound.org/people/xserra<br>'+by('4.0')],
 ['古琴','《秋风词》<br>Joan M Vigo, Friends of Guqin · Public Domain'],
 ['古筝、二胡、鼓','Pufermufin · Chen, Hybridkin · Refrain<br>freesound.org · CC0'],
 ['河水、风雪、钟声','ceich93 · TSP-Talk · bruno.auzet · ManDaKi · Nox_Sound<br>freesound.org · CC0'],
 ['打斗声响','StarNinjas · Independent.nu · rubberduck · artisticdude · Kenney<br>opengameart.org · CC0'],
 ['字体','霞鹜文楷 LXGW WenKai<br>github.com/lxgw/LxgwWenKai · SIL OFL 1.1'],
 ['改动','以上录音都剪过、混过，有几首配上了别的乐器。']
];
function popup(id){
 if(Demo.on&&['lore','book'].includes(id))id='help';   // 往事里写着第一章的结局，试玩版不给看
 modal=id;overlay.hidden=false;
 const reset=id==='reset',items=id==='book'?records():id==='help'?help:id==='credits'?credits:lore;
 overlay.innerHTML='<article class="panel scroll">'+tool('close','合上')+'<h2>'+({book:'江湖手记',help:'操作指引',lore:'山河旧事',reset:'重入江湖',credits:'制作名单'})[id]+'</h2>'+
 (reset?'<p>眼前这一局会被覆盖。历世攒下的分数和武功不受影响。</p>'+btn('confirm','重新开始','ink')+btn('close','保留旧档','text'):
 '<div class="pages">'+items.map(([a,b])=>'<h3>'+a+'</h3><p>'+b+'</p>').join('')+'</div>'+
 (Demo.on?btn(...(id==='credits'?['help','操作指引']:['credits','制作名单']),'text'):screen!=='title'?btn(id==='book'?'lore':'book',id==='book'?'翻至山河旧事':'翻至江湖手记','text'):btn(id==='lore'?'help':'lore',id==='lore'?'操作指引':'山河旧事','text')+(id==='credits'?'':btn('credits','制作名单','text'))) )+'</article>';
}
function closeBook(){modal='';overlay.hidden=true;overlay.innerHTML=''}
function act(a){
 if(busy||!a)return;
 if(a==='settings')return Settings.open();
 if(a==='saves')return Saves.open();
 if(a==='quit')return Settings.quit();
 if(a.startsWith('demo:'))return Demo.act(a.slice(5));
 if(a==='skip'&&view.querySelector('.dialog')){Speech.finish();s.line=Math.max(0,lifepath.page(s).length-2);persist();return dialogue()}
 if(a==='atlas')return Roam.atlas();
 if(a==='exploreYears'){s.years.onFoot=true;persist();return WorldBook.yearsMap()}
 if(a==='jianghu'){
   clearTimeout(timer);$('toast').className='';
   modal='jianghu';overlay.hidden=false;
   const game=screen==='title'?saved:s;
   return Jianghu.open(overlay,{
     game,readOnly:screen==='title',
     close:closeBook,site:screen==='map'?s.loc:null,initial:game?game.jianghu||{}:undefined,
     store:game?data=>{
       game.jianghu=data;
       if(screen==='title')localStorage.setItem(key,JSON.stringify(game));
       else {persist();tools();if(!saveOK)toast('江湖谱本次仅在此页面保留')}
     }:undefined
   });
 }
 if(a==='saga'||a.startsWith('saga:'))return SagaBook.act(a);
 if(a==='world'||a.startsWith('world:'))return WorldBook.act(a);
 if(screen==='years'&&a==='book')return WorldBook.act('world');
 if(screen==='years'&&a==='next')return;
 if(a==='practice'&&screen==='map')return chapterPractice.open(s);
 if(a==='close')return closeBook();
 sound();if(!a.startsWith('ring'))globalThis.CombatFx?.sound.press();
 if(['help','book','lore','credits'].includes(a))return popup(a);
 if(a==='new')return saved?popup('reset'):NewGame.open(NewGame.begin);
 if(a==='confirm'){closeBook();NewGame.open(NewGame.begin);return}
 if(a==='resume'&&Demo.stopped(saved)){s=JSON.parse(JSON.stringify(saved));return Demo.end()}   // 试玩版演完了，别往旧稿里走
 if(a==='resume'){s=JSON.parse(JSON.stringify(saved));render();SagaBook.resume();return}
 if(a==='home'){title();if(!saveOK)toast('当前进度仅在此页面保留');return}
 if(a==='next')return advance();
 if(a==='prev'){s.line--;persist();dialogue();return}
 if(a==='rewind'){for(let k in endings)delete s[k];return jump('verdict')}
 if(a.startsWith('pick'))return pick(+a.slice(4));
 if(a.startsWith('go-'))return walk(a.slice(3));
 if(a.startsWith('move'))return move(+a.slice(4));
 if(a.startsWith('ring'))return ring(a.slice(4));
 if(a==='retry')return jump(screen);
 if(a==='map'||a==='pledge')jump(a);
}
document.addEventListener('click',e=>{
 if(e.target===overlay)return closeBook();
 const t=e.target.closest('button');
 if(t&&!t.disabled&&(!modal||t.id==='gear'||overlay.contains(t)))return act(t.dataset.act);
 // 剧情里点哪儿都能往下走，有选项时照样要自己选
 if(!t&&modal==='saga-scene'&&e.target.closest('.sg-card,.sg-scene'))act('saga:scene:next');
});
// 点画面不选字，也不落下打字用的光标，省得招出输入法
document.addEventListener('mousedown',e=>{if(!e.target.closest?.('input,textarea,select,button,canvas,label,a,summary,[tabindex]'))e.preventDefault()});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||busy||e.repeat)return;
 if(e.key==='Escape'&&['saga-scene','saga-walk','saga-fight'].includes(modal)){e.preventDefault();return Settings.open()}   // 不拦下，浏览器会用同一下 Esc 又把它关了
 if(modal.startsWith('saga'))return SagaBook.key(e);
 if(modal){if(e.key==='Escape'||(modal!=='jianghu'&&['j','J'].includes(e.key)))closeBook();return}
 if(screen==='years'&&e.key.toLowerCase()==='m'&&!s.years.onFoot&&Valley.plots[s.years.place])return act('exploreYears');
 if(screen==='map'&&['m','M','Escape'].includes(e.key))return act('atlas');
 if(e.key.toLowerCase()==='g'&&['years','map','end'].includes(screen))return act('saga');
 if(e.key.toLowerCase()==='t'&&['years','map','end'].includes(screen))return act('world');
 if(e.key.toLowerCase()==='r'&&screen==='map')return act('practice');
 if(e.key.toLowerCase()==='r'&&screen==='years')return act('world:study');
 if(e.key.toLowerCase()==='j'&&screen!=='title')return act('book');
 if(e.key==='Escape'){e.preventDefault();return Settings.open()}
 if(['Enter',' '].includes(e.key)){
   if(e.target.tagName==='BUTTON')return;
   e.preventDefault();
   if(Demo.ended)return;
   if(screen==='title')return act(saved?'resume':'new');
   if(screen!=='map'&&!screen.startsWith('fight'))act('next')
 }
 if(/^[1-9]$/.test(e.key))view.querySelectorAll('.choices button,.moves button,.pin,.bells button')[Number(e.key)-1]?.click();
});
const cv=$('weather'),ctx=cv.getContext('2d');
cv.width=1600;cv.height=900;
const petals=Array.from({length:68},()=>[Math.random()*1600,Math.random()*900,Math.random(),Math.random()*6.28]);
function draw(t){
 ctx.clearRect(0,0,1600,900);
 const snow=screen!=='title'&&screen!=='map'&&s?.loc==='hall';
 for(const [x,y,z,r] of petals.slice(0,snow?40:screen==='title'?0:5)){
   const k=t*.001*(.4+z);
   ctx.save();ctx.translate(((x-k*39+Math.sin(k+r)*25)%1650+1650)%1650-25,(y+k*42)%950-25);
   ctx.rotate(k+r);ctx.globalAlpha=.25+z*.3;ctx.fillStyle=snow?'white':screen==='title'?'#c33122':'#c09a92';
   ctx.beginPath();ctx.ellipse(0,0,2+z*(snow?2:7),1+Math.abs(Math.sin(r+k))*3,0,0,7);ctx.fill();ctx.restore()
 }
 if(!Motion.matches)requestAnimationFrame(draw);
}
if(preview==='life'||preview==='snow'){
 document.title=preview==='snow'?'借春录 · 清明前夜':'借春录 · 自在江湖';
 if(saved){s=saved;render()}else start({id:'boat',wander:true});
}
else if(dockPreview)start({id:'boat',choice:0});
else if(roamPreview){
 document.title='借春录 · 自由探索试玩';
 if(saved){s=saved;render()}
 else{
   s={loc:'dock',node:'map',started:true,line:0,origin:{id:'boat',choice:0},jianghu:{}};
   jump('map');
   toast('WASD 行走 · E 互动 · 也可点击地面或人物');
 }
}
else title();
requestAnimationFrame(draw);
for(const name of ['valley','people']){const img=new Image();img.src='assets/'+name+'.png'}
