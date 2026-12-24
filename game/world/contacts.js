'use strict';
//…
function riverContacts(T,b,who){
 const B=T.bonds;
 function title(w,p){
   return [w.teacher===p.id?'师父':'',w.love===p.id?'恋人':'',B.standing(p)].filter(Boolean).join(' · ');
 }
 function seal(p){
   const portrait=cast[p.name]?.[1];
   return portrait?face(portrait,'rc-seal'):'<span class="rc-seal">'+p.name[0]+'</span>';
 }
 function card(w,p,label){
   return b('person:'+p.id,seal(p)+'<span><strong>'+p.name+'</strong>　'+label+
     '<small>'+T.where(w,p)+' · '+(B.rank(p)||p.role)+'</small></span>','rw-entry rc-card');
 }
 function overview(w,years){
   const people=w.people.filter(T.alive);
   const known=people.filter(p=>p.tie?.days||p.favor||p.tie?.hurt).sort((a,c)=>
     Number(!!c.tie?.invite)-Number(!!a.tie?.invite)||(c.tie?.trust||0)-(a.tie?.trust||0));
   const soon=people.filter(p=>T.age(w,p)>0).sort((a,c)=>B.birthday(w,a).left-B.birthday(w,c).left);
   const here=people.filter(p=>T.routine(w,p).site===w.place);
   const news=w.events.filter(e=>['交游','回信','情缘','师承','仕途','远行'].includes(e.kind)).slice(-5).reverse();
   const ties=[w.teacher!=null?'师父 '+who(w,w.teacher):'',w.love!=null?'恋人 '+who(w,w.love):'',
     w.groups[w.affiliation]?.name].filter(Boolean).join('　');
   return '<h3>故人新知</h3>'+(ties?'<div class="rw-facts">'+ties+'</div>':'')+
     '<p>…</p>'+
     (years?'':'<div class="rw-actions">'+b(s.years?'resume':'begin',s.years?'续游江湖':'从今夜起游历','rw-primary')+'…</div>')+
     '<div class="rw-actions">'+b('people:here','此地可访 '+here.length+' 人')+b('people','全部人物')+b('tasks','来信与托付')+'</div>'+
     (known.length?'<div class="rw-grid">'+known.map(p=>card(w,p,p.tie?.invite?'红线待复':title(w,p))).join('')+'</div>':'')+
     '<h3>生辰将近</h3><div class="rw-grid">'+soon.slice(0,6).map(p=>{
       const date=B.birthday(w,p);
       return card(w,p,date.left?date.label+' · '+date.left+'日后':'今日生辰');
     }).join('')+'</div>'+
     (years?'<h3>远方来信</h3><div class="rw-actions">'+Object.entries(B.far).map(([id,name])=>
       b('go:'+id,name+' · '+people.filter(p=>T.routine(w,p).site===id).length+'人')).join('')+'</div><p>…</p>':'')+
     (news.length?'<h3>人间近事</h3>'+news.map(e=>b('person:'+e.ids[0],'<time>'+T.stamp(e.t)+'</time><span>'+e.text+'</span>','rw-event rw-jump')).join(''):'');
 }
 function profile(w,p,years,training=''){
   const live=T.alive(p),age=T.age(w,p),r=T.routine(w,p),bd=B.birthday(w,p);
   const tie=p.tie,mem=tie?.mem||[],[trait,likes]=B.profile(p);
   const doIt=(key,label,cls='')=>b('bond:'+p.id+':'+key,label,cls);
   const visit=live&&age>=6&&r.site===w.place&&r.action!=='歇宿';
   const links=B.connections(w,p).filter(x=>['师父','弟子','朋友','挚友','故交','恋人'].includes(x.label));
   const network=links.map(x=>x.label+' '+who(w,x.id)+(T.alive(w.people[x.id])?'':'（故）'));
   let actions='';
   if(live&&age>=6){
     const todo=w.tasks.filter(q=>q.owner===p.id);
     const [title,site,detail]=B.request(p);
     const pending=(tie?.last['求助']??-10)+10-T.day(w);
     const open=todo.length?todo.map(q=>b('tasks',(q.status==='open'?'来信':'已接')+' · '+q.title+' ›','rw-link')).join(''):
       pending>0?'暂无托付 · '+pending+' 日后再问':
       '<details class="rc-ask"><summary>问问近况 · '+title+'</summary><p>'+detail+'</p>'+
         doIt('ask','…'+T.sites[site])+'</details>';
     if(visit){
       actions='<div class="rw-actions">'+(!bd.left&&tie?.last['生辰']!==T.day(w)?doIt('birthday','…','rw-primary'):'')+
         doIt('chat','闲谈 · 二刻')+doIt('talk','谈心 · 四刻')+doIt('walk','同行 · 十二刻')+'</div>'+
         '<details class="rc-gifts"><summary>…</summary><p>…</p><div class="rw-actions">'+
         B.gifts.map((g,i)=>doIt('gift'+i,g)).join('')+'</div></details>';
       if(['朋友','挚友'].includes(B.standing(p))&&tie.help){
         actions+='<div class="rw-actions">'+
           (w.teacher==null&&age>=18&&p.arts.length&&!tie.dates&&w.love!==p.id?doIt('master','敬茶拜师'):'')+
           (!w.affiliation&&age>=16&&w.groups[p.sect]?.head!=null?doIt('join','请引荐入'+w.groups[p.sect].name):'')+
           (age>=18&&tie.answered&&!B.barrier(w,p)&&(B.standing(p)==='挚友'||w.love===p.id)&&!tie.invite?doIt('date','…','rw-primary'):'')+'</div>';
       }
       const question=B.confidence(p);
       if(question){
         const answers=[doIt('listen',question[1]),doIt('ignore',question[2])];
         if(p.id%2)answers.reverse();
         actions='<div class="rc-letter">「'+question[0]+'」<div class="rw-actions">'+answers.join('')+'</div></div>'+actions;
       }
     }else if(years&&r.site===w.place)actions='<p>…</p>';
     else if(r.site==='road')actions='<div class="rw-actions">'+b('go:'+r.destination,'去'+T.sites[r.destination]+'等候','rw-primary')+b('skip:'+(r.arrival-w.time),'等到'+T.date(r.arrival).hour)+'</div>';
     else if(years||r.site!=='field'||s.herb)actions='<div class="rw-actions">'+b('go:'+r.site,'去'+T.sites[r.site]+'拜访','rw-primary')+'</div>';
     else actions='<p>…</p>';
     const nextMorning=(T.day(w)+1)*T.DAY+32-w.time;
     actions+='<div class="rw-actions">'+open+(years?b('skip:'+nextMorning,'歇到明晨','rw-link'):'')+
       (years&&bd.left>1&&bd.left<=30?b('skip:'+(nextMorning+(bd.left-1)*T.DAY),'等到生辰 · '+bd.left+'日后','rw-link'):'')+'</div>';
     if(tie?.invite&&w.love==null)actions='<div class="rc-letter">「'+tie.deed+'…<div class="rw-actions">'+
       doIt('accept','接下红线','rw-primary')+doIt('decline','愿作知己')+'还余 '+(30-T.day(w)+tie.last['相约'])+' 日</div></div>'+actions;
   }
   return '<section class="rc-panel"><div class="rc-head">'+seal(p)+'<div><strong>'+title(w,p)+'</strong>　好感 '+p.favor+'　信任 '+(tie?.trust||0)+
     '<small>'+trait+' · 看重'+likes+'　生辰 '+bd.label+(live&&!bd.left?'（今日）':'')+'</small></div></div>'+
     training+actions+
     (live&&age>=6?'<details><summary>…</summary><p>'+B.hint(w,p)+'</p></details>':'')+
     (mem.length?'<details class="rc-mem"><summary>…'+mem.length+' 桩</summary>'+
       mem.slice().reverse().map(m=>'<p><small>'+T.stamp(m.t)+' · '+m.kind+'</small>'+m.text+'</p>').join('')+'</details>':'')+
     (network.length?'<p>'+network.join('　')+'</p>':'')+'</section>';
 }
 return {overview,profile,title};
}
