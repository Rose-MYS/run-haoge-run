/* Browser shell. Navigation never changes simulation state while a dialog is open. */
(function(C,Sound) {
  'use strict';
  if (!window.SUMMER_PACKED && (params.get('campaign')==='0'||params.get('classic')==='1')) return;
  const $=id=>document.getElementById(id);
  const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
  const storageKey='haoge_summer_v1';
  function readBook() {
    let b;
    try { b=JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const records=C.stages.map((_,i)=>{
      const r=b?.records?.[i];
      return {stars:C.clamp(Math.floor(+r?.stars||0),0,3),score:Math.max(0,+r?.score||0),
        time:Math.max(0,+r?.time||0),roads:(r?.roads||0)&3};
    });
    return {records,muted:!!b?.muted,challengeBest:Math.max(0,+b?.challengeBest||0)};
  }
  const book=readBook();
  function save() {try {localStorage.setItem(storageKey,JSON.stringify(book));} catch {}}
  function firstOpen() {return book.records.findIndex(r=>!r.stars);}
  function bestNext() {return Math.max(0,firstOpen());}
  function fmt(t) {return Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+Math.floor(t*10)%10;}
  function text(id,txt) {if($(id).textContent!==String(txt)) $(id).textContent=txt;}
  const modal=$('modal'), track=$('track');
  let state=null, view=null, mode='home', loaded=false, pending=null, failed=false;
  let last=0, bank=0, messageEnd=0, panelBack, point, raf=0, pageKind='';
  const hints={turn:'看到转弯牌就按对应方向，手机可以直接点路牌。',van:'红叉货车不能跳，提前往空车道走。',jump:'看见上箭头，快靠近箱子时再起跳。',box:'木箱可以跳过，也能换道绕开。',duck:'蓝棚下要滑铲，在空中按下能快速落地。',cart:'小推车会横穿马路，跳起来更稳。'};
  function syncSound() {
    for(const btn of document.querySelectorAll('.sound')) {
      btn.querySelector('use').setAttribute('href',book.muted?'#i-mute':'#i-sound');
      btn.setAttribute('aria-label',book.muted?'开启声音':'关闭声音');
      btn.setAttribute('aria-pressed',String(!book.muted));
    }
    Sound.mute(book.muted);
  }
  function toggleSound() {
    book.muted=!book.muted; syncSound(); save();
    if(!book.muted && mode==='run') Sound.start(state.index,true);
  }
  function close() {
    if(modal.open) modal.close();
    panelBack=null;pageKind='';
  }
  function actionRow(label,callback,primary=false) {
    const btn=document.createElement('button');
    btn.textContent=label;
    if(primary) btn.className='primary';
    tap(btn,callback);
    $('actions').append(btn);
    return btn;
  }
  function panel(kind,title,content,buttons,back=null,frame=-1) {
    panelBack=back; pageKind=kind;
    text('panelTitle',title);
    $('story').hidden=frame<0;
    $('story').dataset.frame=String(frame);
    modal.classList.toggle('ending',frame>=0);
    $('content').innerHTML=content;
    $('actions').replaceChildren();
    $('close').hidden=!back;
    const actions=buttons.map((args,i)=>actionRow(...args,i===0));
    if(!modal.open) modal.showModal();
    modal.scrollTop=0;
    if(actions[0]) actions[0].focus({preventScroll:true});
  }
  function back() {if(panelBack) panelBack();}
  modal.addEventListener('cancel',ev=>{ev.preventDefault();back();});
  $('close').onclick=back;
  modal.onclick=e=>{if(e.target===modal)back();};
  function help() {
    const done=mode==='pause'?pauseMenu:close;
    panel('help','怎么甩开华强？',
      '<div class="keys"><b>← →</b><span>换道，遇到路牌就转弯或选路</span>'+
      '<b>↑</b><span>跳过木箱和推车，可二段跳</span>'+
      '<b>↓</b><span>钻蓝棚、劈绿瓜，空中快速落地</span>'+
      '<b>保熟 E</b><span>攒满 '+C.TANK+' 格冲刺，撞开路障、吸走瓜</span></div>'+
      '<p class="helptext">瓜片攒 1 格，金瓜攒 3 格，滑铲劈瓜攒 6 格。红叉货车要绕开。岔路走绿牌补一颗心，走黄牌冲高分。</p>'+
      '<p>每关三颗星，分别奖励到站、全程无伤、收齐三颗金瓜。</p>'+
      '<p>手机上下左右滑，点路牌选路。电脑也支持 WASD，空格暂停，M 静音。</p>',
      [['知道了',done]],done);
  }
  function versions() {
    const items=[
      {title:'夏日追逐篇 · 精修版',badge:'当前',desc:'三关分路、滑铲劈瓜、保熟冲刺、一命连跑与人物街景展台。',current:true},
      {title:'原版 · 分段逃脱',href:'classic.html?campaign=1',desc:'三段写实街巷逃脱，含转弯大象路障、彩蛋图鉴与语音包。'},
      {title:'原版 · 无尽模式',href:'classic.html?campaign=0',desc:'经典无尽跑酷，挑战华强追赶与最高分纪录。'}
    ];
    const html='<div class="ver-list">'+items.map(v=>v.current
      ?'<div class="level ver-current" aria-current="true"><b>'+v.title+'</b><span class="ver-badge">'+v.badge+'</span><small>'+v.desc+'</small></div>'
      :'<button type="button" class="level" data-href="'+v.href+'"><b>'+v.title+'</b><span class="ver-go">进入 ↗</span><small>'+v.desc+'</small></button>'
    ).join('')+'</div>';
    panel('versions','切换版本',html,[['关闭',close]],close);
    for(const btn of document.querySelectorAll('[data-href]')) tap(btn,()=>{location.href=btn.dataset.href;});
  }
  function levels() {
    const max=firstOpen(),stars=book.records.reduce((v,r)=>v+r.stars,0);
    const levels=C.stages.map((st,i)=>{
      const r=book.records[i], locked=max>=0&&i>max;
      const label=locked?'上一关到站后解锁':!r.stars?st.goal:
        '最高 '+r.score+' 分　最快 '+fmt(r.time)+'　<span>路线 '+Number(!!(r.roads&1)+!!(r.roads&2))+'/2</span>';
      return '<button class="level" data-stage="'+i+'" '+(locked?'disabled':'')+'><b>0'+(i+1)+'　'+st.title+'</b>'+
        '<span class="stars">'+('★'.repeat(r.stars)+'☆'.repeat(3-r.stars))+'</span>'+
        '<small>'+st.length+' m　'+label+'</small></button>';
    }).join('');
    const challenge=max<0 ?
      '<button id="challenge" class="level"><b>一命连跑</b><span>▶</span><small>一颗心跑三关，中途不补心。'+
      (book.challengeBest?'纪录 '+book.challengeBest+' 分':'')+'</small></button>' : '';
    panel('map','选关　'+stars+' / 9 ★',levels+challenge,[],close);
    for(const btn of document.querySelectorAll('[data-stage]')) tap(btn,()=>start(Number(btn.dataset.stage)));
    if(challenge) tap($('challenge'),()=>start(0,true));
    document.querySelector('.level:not(:disabled)')?.focus({preventScroll:true});
  }
  function homeLabel() {
    const i=firstOpen();
    $('startBtn').querySelector('span').textContent=failed?'重载':i===0?'开跑！':i<0?'再跑！':'继续跑';
    $('startBtn').title=i>0?'继续 · '+C.stages[i].title:'开始追逐 · Enter';
  }
  function home() {
    mode='home'; point=null;pending=null; state=null;
    close(); Sound.stop();
    cancelAnimationFrame(raf);
    track.hidden=$('hud').hidden=true;
    $('home').hidden=false;
    $('cast').hidden=true;
    $('burst').className=$('flash').className='';
    homeLabel();
  }
  let person=0,angle=0,zoom=false,place=-1,tilt=0,exhibit=null,detail=false;
  let castTime=0,castFrame=0;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  function idlePortrait(ms) {
    if(mode!=='cast')return;
    if(!still.matches && !point && !document.hidden && place<0 && !detail && ms-castFrame>=1000/30){
      castFrame=ms;
      view.portrait(person,angle,zoom,false,0,(ms-castTime)/1000);
    }
    raf=requestAnimationFrame(idlePortrait);
  }
  const places=SummerShowcase.places;
  places.forEach((def,i)=>{
    const btn=document.createElement('button');
    btn.setAttribute('aria-label',def.name);
    btn.title=def.name;
    btn.textContent=String(i+1).padStart(2,'0');
    tap(btn,()=>showPlace(i));
    $('placeSteps').append(btn);
  });
  function showPlace(i) {
    const street=i>=0;
    place=i;zoom=false;detail=false;tilt=0;
    $('castDetail').hidden=street;
    $('peopleTab').setAttribute('aria-pressed',String(!street));
    $('placesTab').setAttribute('aria-pressed',String(street));
    $('placeSteps').hidden=!street;
    Array.from($('placeSteps').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    angle=street?places[i].angle:person?.46:-.18;
    portrait();
  }
  function portrait() {
    if(place>=0) {
      if(!exhibit)exhibit=SummerShowcase.create(view.renderer);
      exhibit.draw(place,angle,tilt,zoom);
      text('castName',places[place].name);
      text('castOther','下一处');
      text('castZoom',zoom?'全景':'近看');
      text('castText',places[place].line);
      return;
    }
    view.portrait(person,angle,zoom,detail,tilt);
    text('castName',person?'刘华强':'郝哥');
    text('castOther',person?'切到郝哥':'切到华强');
    text('castZoom',zoom?'全身':'近看');
    text('castDetail',detail?'全身':person?'车头':'金表');
    text('castText',person?'黑衣短寸，骑着冀A·E7168。他只问了句“这瓜保熟吗？”':'东街瓜摊老板，戴一块大金表。今天收摊比谁都快。');
  }
  function openCast(target='') {
    if(!loaded)return;
    mode='cast';person=target==='huaqiang'?1:0;
    $('home').hidden=true;track.hidden=$('cast').hidden=false;
    showPlace(target==='market'?0:target==='ferry'?5:-1);
    if(target==='haoge'||target==='huaqiang'){
      zoom=true;angle=person?.329:-.15;portrait();
    }
    castTime=castFrame=performance.now();
    raf=requestAnimationFrame(idlePortrait);
  }
  function turnActor(delta,dy=0) {
    angle+=place>=0?-delta:delta;
    if(place>=0)tilt=C.clamp(tilt+dy,-.43,1.1);
    else if(detail){
      tilt=C.clamp(tilt+dy,-.48,.842);
      angle=person?C.clamp(angle,-1.05,1.05):C.clamp(angle,-2.35,-.34);
    }
    portrait();
  }
  function returnFromCast() {view.resize();home();}
  tap($('castBtn'),openCast);
  tap($('peopleTab'),()=>showPlace(-1));
  tap($('placesTab'),()=>showPlace(0));
  tap($('castOther'),()=>{
    if(place>=0){showPlace((place+1)%places.length);return;}
    person=1-person;detail=false;tilt=0;angle=person?.46:-.18;portrait();
  });
  tap($('castZoom'),()=>{
    if(detail){angle=person?.46:-.18;detail=false;}
    zoom=!zoom;tilt=0;portrait();
  });
  tap($('castDetail'),()=>{
    detail=!detail;zoom=false;tilt=0;
    angle=detail?(person?.16:-1.23):(person?.46:-.18);
    portrait();
  });
  tap($('spinLeft'),()=>turnActor(-.52));
  tap($('spinRight'),()=>turnActor(.52));
  tap($('castBack'),returnFromCast);
  function pauseMenu() {
    if(!state) return;
    const s=state, st=s.stage;
    panel('pause',s.challenge?'一命连跑 · 暂停':'歇会儿再跑',
      '<p>'+st.title+'　离'+st.exit+'还有 '+Math.ceil(st.length-s.d)+' 米</p>'+
      '<div class="totals"><b>'+s.score+' 分</b><b>金瓜 '+s.gold+'/3</b><b>用时 '+fmt(s.time)+'</b></div>',
      [['继续',resume],['重跑',()=>start(s.challenge?0:s.index,s.challenge)],['玩法',help],['主页',home]],resume);
  }
  function pause() {
    if(mode!=='run') return;
    mode='pause'; point=null; cancelAnimationFrame(raf); Sound.stop();pauseMenu();
  }
  function resume() {
    if(mode!=='pause')return;
    close();mode='run';last=0;Sound.start(state.index,true);raf=requestAnimationFrame(frame);
  }
  function finish() {
    const s=state,i=s.index, st=s.stage, won=s.status==='complete';
    if(s.challenge&&won&&i<C.stages.length-1) {
      start(i+1,true,s);
      return;
    }
    mode='result';point=null;
    $('hud').hidden=true;
    $('burst').className='';
    Sound.end(won);
    const title=won?(s.challenge?'一命到底！':i===2?'钥匙还你！':st.title+' · 到站！'):'被华强追上了！';
    const record=book.records[i];
    const better=won && s.score>(s.challenge?book.challengeBest:record.score);
    if(s.challenge && better) {
      book.challengeBest=s.score;
      save();
    } else if(won && !s.challenge) {
      record.score=Math.max(record.score,s.score);
      record.stars=Math.max(record.stars,C.rating(s));
      record.time=record.time?Math.min(record.time,s.time):s.time;
      record.roads|=s.arm===-1?1:2;
      save();
    }
    const stats='<div class="totals"><b>'+(better?'新纪录 ':'')+s.score+' 分</b><b>'+fmt(s.time)+'</b><b>最高 '+s.maxCombo+' 连击</b></div>';
    const badges=['到站','无伤','金瓜 '+s.gold+'/3'].map((n,k)=>{
      const ok=[true,!s.hits,s.gold===3][k];
      return '<span class="'+(ok?'won':'')+'"><b>'+(ok?'★':'☆')+'</b>'+n+'</span>';
    }).join('');
    const plot=s.challenge?'<p class="quote">从东街到码头，一颗心，三条街。</p><p>金瓜 '+s.gold+'/9　完美转弯 '+s.perfect+' 次　劈瓜 '+s.cuts+' 次</p>':
      '<p class="quote"><span>'+st.story[0]+'</span>'+st.story[1]+'</p><p>'+st.quote+'</p>';
    const reason='<p>'+(s.challenge?'一命连跑 · '+st.title+'　':'')+'跑了 '+Math.floor(s.d)+' 米，离'+st.exit+'还有 '+Math.ceil(st.length-s.d)+' 米。</p>'+
      '<p class="quote">'+hints[s.lastHit]+'</p>';
    const actions=won&&i<2?
      [['下一关',()=>start(i+1)],['再跑一次',()=>start(i)],['主页',home]]:
      [[won?(s.challenge?'再挑战':'一命连跑'):'马上重试',()=>start(won||s.challenge?0:i,won||s.challenge)],['选关',()=>{home();levels();}],['主页',home]];
    panel('result',title,(won?plot:reason)+stats+(won&&!s.challenge?'<div class="medals">'+badges+'</div>':''),actions,null,won?i:-1);
  }

  function announce(str,sec=1.1) {
    const n=$('notice');
    text('notice',str); n.hidden=false;
    messageEnd=state.time+sec;
  }
  function handle(e) {
    const s=state;
    view.effect(s,e);
    Sound.effect(s,e);
    if(e.type==='hit') {
      $('flash').className=''; void $('flash').offsetWidth; $('flash').className='hit';
      announce(e.data==='turn'?'错过转弯！':'华强追近了！');
    } else if(e.type==='cut') announce('一刀两半！');
    else if(e.type==='ready') announce('保熟已满！');
    else if(e.type==='gold') announce('金瓜 '+s.gold+(s.challenge?' / 9':' / 3'));
    else if(e.type==='turn') announce('漂亮！');
    else if(e.type==='fork') announce(s.stage.roads[e.data===-1?0:1]);
    else if(e.type==='dash') announce('这瓜保熟！');
  }

  function teach(s) {
    if (s.challenge) return s.d<20?(s.index===0?'一颗心，连跑三关。':s.stage.title+' · 继续跑！'):'';
    if(s.index===0) {
      const d=s.d;
      if (d<14) return '吃瓜攒能量，别被华强追上';
      if (d<43 && s.lane!==-1) return (touch?'向左滑':'← 左移')+'　绕开红叉货车';
      if (d>47 && d<58 && s.lane!==0) return touch?'滑回中间，准备接金瓜':'回到中间，准备接金瓜';
      if (d>47 && d<62 && !s.y) return '准备跳过木箱';
      if (d>=62 && d<70 && !s.y) return touch?'现在上滑！':'↑ 现在跳！';
      if (d>75 && d<89 && !s.slide) return '蓝棚要滑铲';
      if (d>=89 && d<97 && !s.slide) return touch?'现在下滑！':'↓ 现在滑铲！';
      if (d>154 && d<178) return '滑铲劈整瓜，攒半槽能量';
      if (d>=178 && d<186 && !s.slide) return touch?'下滑劈瓜！':'↓ 劈瓜！';
    }
    if(s.index>0 && s.d<21) return s.stage.opening;
    if(s.dash) return '';
    const obstacle=s.stage.items.find(o=>
      (!o.arm||s.arm===o.arm) && o.d>s.d && o.d<s.d+s.speed*1.32 &&
      ['cart','cut','duck','jump'].includes(o.kind));
    if(obstacle) {
      const word={duck:'滑铲',jump:'起跳',cart:'跳过推车',cut:'劈瓜'}[obstacle.kind];
      const up=obstacle.kind==='jump'||obstacle.kind==='cart';
      if((up&&s.y)||(!up&&s.slide)) return '';
      const soon=(obstacle.d-s.d)/s.speed < (up?.60:.68);
      if(soon) return (touch?(up?'上滑':'下滑'):(up?'↑ ':'↓ '))+word;
      return '准备'+word;
    }
    if(s.charge===C.TANK && !s.dashes && s.d>100 && s.d<194) return touch?'点右下角保熟，冲过去！':'按 E 保熟冲刺！';
    return '';
  }
  function hud() {
    const s=state;
    text('score',s.score);
    text('gold',s.gold+(s.challenge?'/9':'/3'));
    text('left',Math.ceil(s.stage.length-s.d)+' m');
    $('distance').style.width=100*s.d/s.stage.length+'%';
    const hearts=$('hearts');
    if(hearts.dataset.left!==String(s.hearts)) {
      hearts.dataset.left=s.hearts;hearts.setAttribute('aria-label','剩余 '+s.hearts+' 颗心');
      Array.from(hearts.children).forEach((el,i)=>el.classList.toggle('lost',i>=s.hearts));
    }
    $('combo').hidden=s.combo<3;
    if(s.combo>=3) text('combo',s.combo+' 连击');
    const ready=s.charge===C.TANK;
    const skill=$('skill');
    skill.disabled=!ready;
    skill.classList.toggle('ready',ready);
    skill.classList.toggle('power',s.dash>0);
    $('juice').style.width=100*(s.dash?s.dash/C.DASH:s.charge/C.TANK)+'%';
    text('skillWord',s.dash?'冲刺':'保熟');
    text('charge',s.dash?s.dash.toFixed(1)+'s':ready?(touch?'点我':'E'):s.charge+'/'+C.TANK);
    const sign=C.sign(s);
    $('sign').hidden=!sign;
    if(sign) {
      for(const dir of [-1,1]) {
        const button=$(dir===-1?'goLeft':'goRight');
        const safe=dir===s.stage.safe, chosen=s.selected===dir;
        button.hidden=!!sign.dir&&dir!==sign.dir;
        button.classList.toggle('safe',!sign.dir&&safe);
        button.classList.toggle('selected',chosen);
        button.classList.toggle('dim',!!s.selected&&!chosen);
        const arrow=dir===-1?'←':'→';
        text(button.id,sign.dir?(chosen?'✓ 已转向':arrow+(dir===-1?' 左转':' 右转')+' '+Math.max(0,Math.ceil(sign.d-s.d))+'m'):
          (chosen?'✓ ':arrow+' ')+(safe?(s.challenge?'平稳小路':'补心小路'):'高分险路'));
      }
    }
    const how=sign?'':teach(s);
    $('prompt').hidden=!how;
    if(how) text('prompt',how);
    if(s.time>=messageEnd || (how && innerWidth<=900)) $('notice').hidden=true;
    $('burst').classList.toggle('show',s.dash>0);
  }
  function frame(timestamp) {
    if(mode!=='run') return;
    const elapsed=last?C.clamp((timestamp-last)/1000,0,.10):0;
    // A browser may deliver the first RAF with a timestamp preceding audio startup.
    // Do not turn that wait into a sudden forward step.
    last=last?timestamp:Math.max(timestamp,performance.now());
    bank+=elapsed;
    while(bank>=1/120 && state.status==='playing') {
      C.step(state,1/120);
      bank-=1/120;
    }
    for(const ev of state.events) handle(ev);
    state.events.length=0;
    view.draw(state,elapsed);
    hud();
    if(state.status!=='playing') finish();
    else raf=requestAnimationFrame(frame);
  }
  function start(index,challenge=false,previous=null) {
    if(failed) {location.reload();return;}
    if(index<0||index>=C.stages.length || index>0&&!book.records[index-1].stars) return;
    close();Sound.unlock();
    if(!loaded) {
      pending={index,challenge};
      text('loading','就绪后自动开跑…');
      return;
    }
    mode='run';point=null;last=0;bank=0;messageEnd=0;
    state=C.create(index,challenge);
    if(previous) {
      for(const k of ['score','gold','cuts','charge','maxCombo','perfect','slices','time','dashes']) state[k]=previous[k];
    }
    view.load(state);
    $('home').hidden=true; track.hidden=$('hud').hidden=false;
    $('flash').className='';
    text('location',state.stage.title);
    $('hearts').classList.toggle('single',challenge);
    $('forkMark').style.left=100*state.stage.fork/state.stage.length+'%';
    hud();view.draw(state,1/60);
    Sound.start(index);
    cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  }
  $('startBtn').addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button===0)Sound.unlock();
  });
  $('startBtn').onclick=()=>start(bestNext());
  // A swipe can suppress the compatibility click. Conversely a release that changes
  // screens can make it land on an entirely different button at the same coordinates.
  // Consume just this gesture in the capture phase, including across view changes.
  let consumedTouch=null;
  window.addEventListener('pointerdown',()=>{consumedTouch=null;},true);
  window.addEventListener('click',e=>{
    if(consumedTouch===null)return;
    const duplicate=(e.pointerType==='touch'&&e.pointerId===consumedTouch) ||
      (!e.pointerType&&e.detail>0&&e.sourceCapabilities?.firesTouchEvents!==false);
    if(duplicate) {
      consumedTouch=null;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  function tap(btn,run) {
    let held=null;
    btn.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&e.pointerType==='touch'&&!btn.disabled)held=e.pointerId;
    });
    btn.addEventListener('pointercancel',()=>{held=null;});
    btn.addEventListener('pointerup',e=>{
      if(e.pointerId!==held)return;
      held=null;
      if(!btn.disabled && btn.contains(document.elementFromPoint(e.clientX,e.clientY))) {
        consumedTouch=e.pointerId;
        run();
      }
    });
    btn.addEventListener('click',()=>run());
  }
  tap($('pauseBtn'),pause);
  $('mapBtn').onclick=levels;
  $('helpBtn').onclick=help;
  if(window.SUMMER_PACKED) $('versionBtn').hidden=true;
  else tap($('versionBtn'),versions);
  const act=key=>{if(mode==='run') C.input(state,key);};
  tap($('skill'),()=>act('dash'));
  tap($('goLeft'),()=>act('left'));
  tap($('goRight'),()=>act('right'));
  document.querySelectorAll('.sound').forEach(b=>tap(b,toggleSound));

  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyE:'dash'};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    const code=e.code||e.key;
    if(e.repeat && (keys[code]||['Space','Enter','KeyP','Escape'].includes(code))) {e.preventDefault();return;}
    if(code==='KeyM') {toggleSound();return;}
    if(mode==='cast') {
      if(code==='Escape')returnFromCast();
      if(code==='ArrowLeft'||code==='ArrowRight') turnActor(code==='ArrowLeft'?-.35:.35);
      if((place>=0||detail) && (code==='ArrowUp'||code==='ArrowDown'))turnActor(0,code==='ArrowUp'?.117:-.117);
      return;
    }
    if(modal.open) {
      if(pageKind==='pause' && (code==='KeyP'||code==='Space')) {e.preventDefault();resume();}
      return;
    }
    if(mode==='home') {
      if(code==='Enter'&& !e.target.closest('button,a')) {e.preventDefault();start(bestNext());}
      return;
    }
    if(mode!=='run')return;
    if(code==='Escape'||code==='Space'||code==='KeyP') {e.preventDefault();pause();}
    if(keys[code]) {e.preventDefault();act(keys[code]);}
  });
  track.addEventListener('pointerdown',e=>{
    if((mode!=='run'&&mode!=='cast')||point||e.button!==0)return;
    track.setPointerCapture(e.pointerId);
    point={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  function swipe(e) {
    if(!point||e.pointerId!==point.id)return;
    const x=e.clientX-point.x,y=e.clientY-point.y;
    if(mode==='cast') {
      if(x||y&&(place>=0||detail))turnActor(x*.012,y*.006);
      point.x=e.clientX;point.y=e.clientY;
      return;
    }
    if(Math.max(Math.abs(x),Math.abs(y))>Math.max(17,Math.min(35,innerWidth*.046))) {
      act(Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down'));
      point=null;
    }
  }
  track.addEventListener('pointermove',swipe);
  track.addEventListener('pointerup',e=>{swipe(e);if(point?.id===e.pointerId)point=null;});
  track.addEventListener('pointercancel',()=>{point=null;});
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('resize',()=>{
    if(!view) return;
    view.resize();
    if(mode==='cast')portrait();
    if(state && mode!=='run') view.draw(state,0);
  });
  track.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();});
  if(book.muted)syncSound();
  homeLabel();
  async function boot() {
    try {
      view=SummerScene.create(track);
      await view.ready;
      if(!pending)text('loading','正在铺路…');
      await new Promise(resolve=>setTimeout(resolve,32));
      const requestedView=params.get('view');
      const inspection=['haoge','huaqiang','market','ferry'].includes(requestedView);
      if(!inspection||pending) {
        await view.prepare(pending?.index??bestNext(),stage=>{
          if(!pending)text('loading',stage);
        });
      }
      loaded=true;
      $('castBtn').disabled=false;
      $('loading').hidden=true;
      if(pending) {
        const requested=pending;pending=null;
        start(requested.index,requested.challenge);
        if(document.hidden)pause();
      }else if(inspection)openCast(requestedView);
    } catch(err) {
      failed=true;homeLabel();
      text('loading',view?'角色加载失败，请重载或打开离线成品':'无法启动 3D，请使用支持 WebGL 的浏览器');
      console.error(err);
    }
  }
  if(params.get('debug')==='1') window.summerDebug={get state(){return state;},get view(){return view;},get mode(){return mode;},book};
  boot();
})(SummerCourse,SummerSound);
