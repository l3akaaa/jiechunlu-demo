'use strict';

// Old saves have no origin. Leave their lines, portraits and duel rules intact.
const lifepath = (() => {
  const paths = {
    demon:{
      nick:'无咎', call:'沈无咎', move:'…',
      clue:'…', action:'提灯去见丁伯',
      opening:'…',
      voice:{
        intro:['…\n…','…','…'],
        town:['…'],
        herb:['…','…'],
        cure:['…'],
        bridge:['…','…','…'],
        letter:['…']
      },
      vote:'…',
      memories:[
        [['','…'],
         ['丁伯','…'],
         ['沈渡','…'],
         ['丁伯','…'],
         ['沈渡','…']],
        [['','…'],
         ['丁伯','…'],
         ['沈渡','你怎么答的？'],
         ['丁伯','…'],
         ['','…']]
      ],
      goodbye:['…','…']
    },
    boat:{
      nick:'小渡', call:'沈小渡', move:'…',
      clue:'…', action:'…',
      opening:'…',
      memories:[
        [['','…'],
         ['沈渡','…'],
         ['老船户','…'],
         ['沈渡','…']],
        [['','…'],
         ['老艄公','…'],
         ['沈渡','那他后来呢？'],
         ['老艄公','…'],
         ['','…']]
      ],
      goodbye:['…','…']
    },
    paper:{
      nick:'小满', call:'小满', move:'…',
      clue:'…', action:'…',
      opening:'…',
      voice:{
        intro:['…','…','…'],
        town:['…'],
        herb:['…','…'],
        cure:['…'],
        bridge:['…','…','…'],
        letter:['…']
      },
      vote:'…',
      memories:[
        [['','…'],
         ['沈长舟手记','…'],
         ['沈渡','…'],
         ['','…']],
        [['','…'],
         ['沈长舟手记','…'],
         ['沈渡','…'],
         ['','…']]
      ],
      goodbye:['…','…']
    }
  };
  function choose(startGame,memory) {
    const dialog = document.createElement('dialog');
    dialog.id = 'choose-life';
    const host = document.createElement('div');
    dialog.setAttribute('aria-label','择一人入江湖');
    host.id = 'life-scroll';
    dialog.append(host);
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.addEventListener('click',event=>event.stopPropagation());
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    document.body.append(dialog);
    dialog.showModal();
    Origins.open(host, selection => {
      dialog.close();
      startGame(selection);
    }, ()=>dialog.close(),memory);
  }
  function info(s) {
    if (!s?.origin) return null;
    const hero = Origins.find(s.origin.id);
    const choice = s.origin.choice === 1 ? 1 : 0;
    return {hero, choice, memory:hero.choices[choice], path:paths[hero.id]};
  }
  function record(s) {
    const {hero, path, memory} = info(s);
    return [hero.name+' · '+hero.title, memory.token+'。'+memory.effect+' '+path.move+
      (s.letter?'':' '+path.clue+'…')];
  }
  function faceStyle(s) {
    const {hero} = info(s);
    return ' style="background-image:url(origins/heroes.png);background-size:300% auto;background-position:'+Origins.position(hero)+' 22%"';
  }
  function page(s) {
    const rows = chapter(s)[s.node];
    if (!s.origin) return rows;
    const {path, choice} = info(s);
    if(s.node==='originMemory') return [...path.memories[choice],[['…','map','recalled']]];
    if(!rows) return rows;
    if(s.node==='intro') rows.splice(-2,0,['',path.opening]);
    if(s.node==='letter') rows.at(-1).unshift([path.action,'originMemory','letter']);
    if(s.recalled && ['land','sect','share'].includes(s.node)) rows.splice(-1,0,['',path.goodbye[choice]]);
    if(s.personal&&['land','sect','share'].includes(s.node)){
      const echo=OriginEvents.snapshot(s)?.echo;
      if(echo)rows.splice(-1,0,['',echo]);
    }
    // Only rewrite spoken text. The internal speaker key still points to portrait zero.
    let speech = 0;
    return rows.map(row => {
      if (typeof row[1] !== 'string') return row;
      let line = row[1];
      if (row[0] === '沈渡') {
        line = path.voice?.[s.node]?.[speech++] ?? line;
        if (path.vote && s.node==='vote' && line.startsWith('不敲门')) line = path.vote;
      }
      return [row[0],line.replaceAll('沈小渡',path.call).replaceAll('小渡',path.nick)];
    });
  }
  return {choose,info,record,faceStyle,page};
})();
