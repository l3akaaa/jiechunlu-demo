/* The prologue can run by itself or pass a serializable choice to the chapter. */
window.Origins = (() => {
  const all = [
    {
      id:'demon', name:'沈无咎', title:'天魔转世', tag:'…', age:'二十三岁',
      quote:'…',
      bio:[
        '…',
        '…'
      ],
      skill:'敕令', rule:'…',
      ally:'…',
      scene:'…',
      choices:[
        {verb:'…', head:'水下叩首',
          story:['…','…'],
          token:'青灯', effect:'…'},
        {verb:'…', head:'头一回商量',
          story:['…','…'],
          token:'熄灯', effect:'…'}
      ]
    },
    {
      id:'boat', name:'沈渡', title:'凡骨船工', tag:'…', age:'二十岁',
      quote:'…',
      bio:[
        '…',
        '…'
      ],
      skill:'百家渡', rule:'…',
      ally:'…',
      scene:'…',
      choices:[
        {verb:'…', head:'一河应声',
          story:['…','…'],
          token:'六家证言', effect:'…'},
        {verb:'…', head:'多出来的一声',
          story:['…','…'],
          token:'第五声', effect:'…'}
      ]
    },
    {
      id:'paper', name:'沈小满', title:'替命纸人', tag:'…', age:'…',
      quote:'…',
      bio:[
        '…',
        '…'
      ],
      skill:'替身纸', rule:'…',
      ally:'…',
      scene:'…',
      choices:[
        {verb:'…', head:'少了一个字',
          story:['…','…'],
          token:'冰下眉眼', effect:'…'},
        {verb:'…', head:'…',
          story:['…','…'],
          token:'旧眉笔', effect:'…'}
      ]
    }
  ];

  function find(id) { return all.find(h => h.id === id) || all[1]; }
  function position(hero) { return (all.indexOf(hero) * 50) + '%'; }
  function open(root, finish, cancel, memory) {
    let hero, choice;
    root.classList.add('birthbook');
    const art = h => Figures.art(h.id);
    const action = (cmd, label) => '<button type="button" class="b-action" data-b="'+cmd+'">'+label+'</button>';
    const back = (cmd, label) => '<button type="button" class="b-back" data-b="'+cmd+'">‹　'+label+'</button>';
    const prose = lines => lines.map(line=>'<p class="b-prose">'+line+'</p>').join('');
    function show(html) {
      root.innerHTML = html;
      if (root.parentElement.tagName === 'DIALOG') root.parentElement.scrollTop = 0;
      if (root.id === 'birth') window.scrollTo(0,0);
      const heading = root.querySelector('h1,h2');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    function select() {
      show(`<section class="b-sheet">
        <p class="b-mark">借春录　·　三月雪</p>
        <h1>择一人入江湖</h1>
        <p class="b-intro">…<span>…</span></p>
        <div class="b-deck">${all.map(h=>`<button type="button" class="b-card" data-b="${h.id}">
          ${art(h)}<span class="b-caption"><span class="b-label">${h.title}</span>
          <span class="b-name b-script">${h.name}</span><span class="b-tag">${h.tag}</span></span>
        </button>`).join('')}</div>
        <p class="b-foot">${cancel ? back('exit','返回标题') : ''}<button type="button" class="b-back" data-b="figures">人物小像</button></p>
      </section>`);
    }
    function page(prev, mark, title, lines, extra, buttons) {
      show(`<section class="b-reader">${back(...prev)}
        <div class="b-book">
          <div class="b-paint">${art(hero)}<blockquote>${hero.quote}</blockquote></div>
          <div class="b-text"><p class="b-mark">${mark}</p><h2>${title}</h2>
          ${prose(lines)}${extra}<div class="b-actions">${buttons}</div></div>
        </div></section>`);
    }
    function bio() {
      page(['select','重选人物'],hero.title+' · '+hero.age,hero.name,hero.bio,
        '<p class="b-rule"><b>'+hero.skill+'</b>'+hero.rule+'</p><p class="b-rule"><b>江湖牵挂</b>'+hero.ally+'</p>',
        (finish?action('wander','…'):'')+action('scene','…'));
    }
    function scene() {
      page(memory?['exit','回到江湖']:['bio','回看身世'],hero.name+' · 清明前夜','渡口落水声',
        ['…',hero.scene],'',
        hero.choices.map((c,i)=>action(String(i),c.verb)).join(''));
    }
    function result() {
      const c = hero.choices[choice];
      page(['scene','另作选择'],hero.name+' · 渡口前传',c.head,c.story,
        '<p class="b-rule"><b>'+c.token+'</b>'+c.effect+'</p>',
        finish ? action('finish','…')+(memory?'':action('select','重选人物')) : action('select','…'));
    }
    root.onclick = event => {
      const cmd = event.target.closest('[data-b]')?.dataset.b;
      if (!cmd) return;
      if (cmd === 'select') select();
      else if (cmd === 'figures') Figures.open();
      else if (cmd === 'exit') cancel();
      else if (cmd === 'wander') finish({id:hero.id,wander:true});
      else if (cmd === 'scene') scene();
      else if (cmd === 'bio') bio();
      else if (cmd === '0' || cmd === '1') { choice = Number(cmd); result(); }
      else if (cmd === 'finish') finish({id:hero.id, choice});
      else { hero = find(cmd); bio(); }
    };
    if(memory){hero=find(memory);scene()}else select();
  }
  return {all,find,position,open};
})();
