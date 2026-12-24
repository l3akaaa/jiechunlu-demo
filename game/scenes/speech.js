'use strict';
const Speech=(()=>{
 const quiet=Motion;
 let active=null,frame=0;
 function finish(){
   if(!active)return false;
   const shown=active.isConnected&&active.getClientRects().length>0;
   cancelAnimationFrame(frame);
   CSS.highlights.delete('unsaid');
   active=null;
   return shown
 }
 function speak(panel,line,name,changed=true){
   finish();
   if(!panel||!line)return;
   globalThis.Lang?.apply(panel);
   const actor=name&&Figures.bust(panel.dataset.skin||name);
   if(panel.classList.contains('roam-talk')&&actor){
     const portrait=document.createElement('img');
     portrait.className='talk-face';portrait.alt='';portrait.src=actor;
     panel.prepend(portrait)
   }
   if(quiet.matches)return;
   if(changed){
     panel.animate([{opacity:.25,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:210,easing:'ease-out'});
     const portrait=panel.querySelector('.portrait,.talk-face');
     portrait?.animate([{opacity:0,translate:'-18px 0'},{opacity:1,translate:'0 0'}],{duration:340,easing:'cubic-bezier(.15,.7,.25,1)'});
   }
   const title=panel.querySelector('h2,b');
   if(name&&changed)title?.animate([{opacity:0,translate:'-8px 0'},{opacity:1,translate:'0 0'}],{duration:275,easing:'ease-out'});
   if(!globalThis.Highlight||!CSS.highlights||line.childNodes.length!==1||line.firstChild.nodeType!==3)return;
   const text=line.firstChild,words=text.data;
   if(words.length<4)return;
   active=line;
   const range=new Range();
   range.selectNodeContents(text);
   CSS.highlights.set('unsaid',new Highlight(range));
   let index=0,at=performance.now();
   function draw(now){
     if(!line.isConnected||!line.getClientRects().length)return finish();
     while(now>=at&&index<words.length){
       const glyph=String.fromCodePoint(words.codePointAt(index));
       index+=glyph.length;
       at+=globalThis.Lang?.now==='en'?/[.!?…]/.test(glyph)?90:9:/[。！？…\n]/.test(glyph)?123:/[，、：]/.test(glyph)?73:23
     }
     if(index>=words.length)return finish();
     range.setStart(text,index);
     frame=requestAnimationFrame(draw)
   }
   draw(at+30)
 }
 function toggleRun(){
   s.running=!s.running;persist();
   const msg=s.running?'快跑':'步行';
   const room=document.querySelector('.district[open] .house');
   if(!room)return toast(msg);
   room.querySelector('.pace-tip')?.remove();
   const tip=document.createElement('span');tip.className='pace-tip';tip.textContent=msg;room.append(tip);
   setTimeout(()=>tip.remove(),1100)
 }
 // 字还没出完：按键不催它，等说完再往下走
 const talking=()=>!!active&&active.isConnected&&active.getClientRects().length>0;
 return {speak,finish,talking,toggleRun}
})();
