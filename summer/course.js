/* All distances are longitudinal metres. Pure, fixed-step simulation shared with the route tests. */
(function (root) {
  'use strict';
  const LANE = 2.05, TANK = 12, SLIDE = .81, DASH = 3.15;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const ease = t => (t = clamp(t, 0, 1), t*t*(3-2*t));
  const stages = [
    {
      title: '东街瓜市', exit: '市场南门', time: '午后', speed: 11.4, length: 520,
      turns: [[148, 1], [433, -1]], fork: 222, safe: -1, roads: ['树荫道', '棚顶捷径'],
      story: ['郝哥', '他就问了句“这瓜保熟吗”，我怎么跑起来了？'],
      quote: '华强在后头喊了一路。风太大，郝哥就听清了一个“你”字。',
      opening: '郝哥，后面那人好像在喊你！',
      goal: '跟着瓜走，试试跳箱和滑铲。',
    },
    {
      title: '落日河堤', exit: '拱桥尽头', time: '黄昏', speed: 13.2, length: 665,
      turns: [[107, -1], [425, 1], [566, 1]], fork: 208, safe: 1, roads: ['拱桥飞渡', '沿河慢道'],
      story: ['华强', '你那车！车——！'],
      quote: '夕阳底下，他手里有个小东西，一闪一闪。郝哥又加了把劲。',
      opening: '河堤上的车可不会给你让路。',
      goal: '看准车道，桥上还有一颗金瓜。',
    },
    {
      title: '灯火码头', exit: '末班渡口', time: '入夜', speed: 15.0, length: 810,
      turns: [[98, 1], [247, -1], [538, -1], [704, 1]], fork: 337, safe: -1, roads: ['灯市里巷', '高架货道'],
      story: ['华强', '你车钥匙落秤上了！我追了你三条街！'],
      quote: '郝哥把最甜的那半个瓜递过去。“早说啊，这半个算我的。”',
      opening: '最后一班船，还来得及！',
      goal: '连续转向，留一次保熟冲过货场。',
    },
  ];

  // The common road and both arms of each fork are authored independently.
  function write(index) {
    const st = stages[index], list = [];
    let arm = 0;
    const at = (d, kind, lane = 0, y = .93) => list.push({d, kind, lane, y, arm});
    const trail = (d, lane, n = 4, step = 3) => {
      for (let i=0; i<n; i++) at(d+i*step, 'slice', lane);
    };
    const block = (d, ...lanes) => lanes.forEach(l => at(d, 'van', l));
    const box = (d, ...lanes) => lanes.forEach(l => at(d, 'box', l));
    const leap = (d, lane, star = false) => {
      at(d, 'jump');
      at(d-3.7, 'slice', lane, 1.75);
      at(d, star ? 'gold' : 'slice', lane, 2.48);
      at(d+3.7, 'slice', lane, 1.75);
    };
    const duck = (d, lane) => { at(d, 'duck'); at(d, 'slice', lane, .46); };
    const cut = (d, lane = 0) => at(d, 'cut', lane);
    const gold = (d, lane) => at(d, 'gold', lane);
    // Branches begin at fork, reach full separation after 30m and merge after 146m.
    const split = (safe, risky) => {
      arm = st.safe;
      safe(st.fork);
      arm = -st.safe;
      risky(st.fork);
      arm = 0;
    };
    if (index === 0) {
      trail(12, 0, 5); trail(32, -1, 6); block(46, 0);
      trail(55, 0, 3); leap(70, 0, true); trail(80, 0, 3);
      duck(97, 0); trail(103, 0, 3);
      trail(164, 0); cut(186); trail(194, 0, 2);
      split(f => {
        trail(f+15, 0, 5); trail(f+36, -1, 4); block(f+44, 0, 1);
        gold(f+52, -1); trail(f+62, 0, 5); box(f+69, -1);
        trail(f+84, 1, 6); block(f+93, -1, 0); trail(f+110, 0, 6);
      }, f => {
        trail(f+15, 0, 6); leap(f+42, 0); duck(f+60, 0);
        trail(f+66, 1, 5, 2); block(f+75, -1, 0); gold(f+79, 1);
        trail(f+85, 0, 3); leap(f+99, 0); cut(f+118); trail(f+122, 0, 8, 2);
      });
      trail(368, 1, 4); block(380, -1, 0); gold(386, 1);
      trail(450, 0); leap(472, 0); trail(483, 0, 9);
    } else if (index === 1) {
      trail(10, 0); box(31, 0); trail(26, 1, 4); trail(46, 0, 5);
      at(59, 'cart', -1); gold(66, 0);
      trail(125, -1, 5); duck(143, -1); trail(151, 0, 4); cut(170);
      split(f => {
        trail(f+15, 0, 6); box(f+41, 0, -1); trail(f+36, 1, 6);
        duck(f+65, 1); trail(f+75, 0, 6); gold(f+94, 0);
        block(f+102, -1, 1); trail(f+107, 0, 7);
      }, f => {
        trail(f+14, 0, 8, 2.3); leap(f+41, 0, true); trail(f+47, -1, 5, 2.4);
        duck(f+63, -1); box(f+78, -1, 1); trail(f+72, 0, 6, 2.3);
        at(f+94, 'cart', 1); leap(f+112, 0); cut(f+131);
      });
      trail(352, 0, 4); leap(377, 0);
      trail(443, 1); block(456, -1, 0); trail(467, 0);
      at(484, 'cart', 1); trail(492, -1, 4); gold(504, -1); duck(517, -1);
      trail(587, 0); cut(607); leap(628, 0); trail(636, 0, 7);
    } else {
      trail(11, 0); trail(28, -1, 4); block(38, 0, 1);
      leap(55, -1, true);
      trail(118, 1); at(134, 'cart', -1); duck(156, 0); trail(163, 0, 5);
      block(189, 0, -1); trail(181, 1); cut(204, 1);
      trail(268, 0, 3); leap(287, 0);
      split(f => {
        trail(f+15, 0, 5); block(f+41, -1, 1); trail(f+40, 0, 4);
        duck(f+60, 0); trail(f+70, 1); gold(f+81, 1); box(f+84, -1, 0);
        trail(f+95, 0, 4); leap(f+116, 0); trail(f+126, 0, 5);
      }, f => {
        trail(f+15, 0, 7, 2); duck(f+36, 0); leap(f+55, 0);
        trail(f+61, -1, 6, 2); block(f+73, 0, 1); gold(f+78, -1);
        trail(f+84, 0, 5, 2); block(f+94, -1, 1);
        duck(f+109, 0); cut(f+128); trail(f+133, 0, 6, 2);
      });
      trail(486, 0, 5);
      trail(558, 0); at(579, 'cart', -1); leap(602, 0); duck(623, 0);
      trail(633, -1, 5); block(646, 0, 1); gold(652, -1);
      trail(726, 0, 3); leap(744, 0); duck(765, 0); trail(775, 0, 10);
    }
    return list.sort((a,b) => a.d - b.d);
  }
  stages.forEach((st,i) => {
    st.items = write(i);
    st.signs = st.turns.map(([d, dir]) => ({d, dir, kind:'turn'}))
      .concat({d:st.fork, dir:0, kind:'fork'}).sort((a,b) => a.d-b.d);
  });
  // Shared by width strips, scenery, avatar, pickups and the chase camera.
  function centre(st, d, arm) {
    let x = 1.55*Math.sin(d*.044) + .6*Math.sin(d*.081);
    for (const [start,dir] of st.turns) x += dir*26*ease((d-start+2)/36);
    const t = d-st.fork;
    x += arm*8.2*ease(t/30)*ease((146-t)/30);
    return x;
  }
  function height(st, d, arm) {
    const t = d-st.fork;
    let y = .32*Math.sin(d*.054) + .2*Math.cos(d*.04);
    if (st === stages[1]) y += 1.95*Math.sin(d*.025);
    // Keep the two decks level until their inner edges fully separate.
    if (arm && arm !== st.safe) y += 3.3*ease((t-16)/30)*ease((130-t)/30);
    return y;
  }
  function path(st, d, arm=0, lateral=0) {
    const a = Math.atan((centre(st,d+.5,arm)-centre(st,d-.5,arm)));
    return {x:centre(st,d,arm)+lateral*Math.cos(a), y:height(st,d,arm),
      z:-d+lateral*Math.sin(a), angle:a};
  }
  function create(index,challenge=false) {
    const stage = stages[index];
    return {index, stage, status:'playing', d:0, time:0, speed:stage.speed, lane:0,
      x:0, y:0, vy:0, jumps:0, slide:0, dash:0, immune:0, hurt:0, charge:0, hearts:challenge?1:3,challenge,
      combo:0, maxCombo:0, comboTime:0, score:0, slices:0, gold:0, hits:0, cuts:0, dashes:0,
      perfect:0, arm:0, signIndex:0, selected:0, picked:new Set(), events:[], lastHit:''};
  }
  function emit(s, type, data) { s.events.push({type, data, time:s.time}); }
  function sign(s) {
    const n = s.stage.signs[s.signIndex];
    return n && n.d-s.d <= (n.dir ? 34 : 43) ? n : null;
  }
  function input(s, action) {
    if (s.status !== 'playing') return;
    if (action === 'left' || action === 'right') {
      const dir = action === 'left' ? -1 : 1;
      const n = sign(s);
      if (n && (!n.dir || n.dir === dir) && (!n.dir || !s.selected)) {
        if (s.selected !== dir) emit(s, 'select', dir);
        s.selected = dir;
        return;
      }
      const lane = clamp(s.lane+dir, -1, 1);
      if (lane !== s.lane) emit(s, 'lane', dir);
      s.lane = lane;
    } else if (action === 'up' && s.jumps < 2) {
      s.slide = 0;
      s.vy = s.jumps ? 8.7 : 10.5;
      s.jumps++;
      emit(s, 'jump', s.jumps);
    } else if (action === 'down') {
      if (s.y > 0) s.vy = -23;
      s.slide = SLIDE;
      emit(s, 'slide');
    } else if (action === 'dash' && s.charge >= TANK && !s.dash) {
      s.charge = 0; s.dash = DASH; s.hurt = 0; s.dashes++;
      emit(s, 'dash');
    }
  }
  function award(s, base, fuel) {
    s.combo++;
    s.maxCombo = Math.max(s.combo,s.maxCombo);
    s.comboTime = 2.7;
    const points = base * Math.min(4, 1+Math.floor(s.combo/10));
    s.score += points;
    if (s.charge < TANK && !s.dash) {
      s.charge = Math.min(TANK, s.charge+fuel);
      if (s.charge === TANK) emit(s, 'ready');
    }
    return points;
  }
  function hit(s, reason) {
    if (s.immune > 0 || s.dash > 0) return;
    s.hearts--; s.hits++; s.hurt = .52; s.immune = 1.65;
    s.combo = s.comboTime = 0; s.lastHit = reason;
    emit(s, 'hit', reason);
    if (!s.hearts) s.status = 'caught';
  }
  function resolveSign(s) {
    const n = sign(s);
    if (!n || s.d < n.d + (n.dir ? 2 : 0)) return;
    if (n.kind === 'fork') {
      s.arm = s.selected || s.stage.safe;
      if (s.arm === s.stage.safe && !s.challenge) s.hearts = Math.min(3,s.hearts+1);
      emit(s,'fork',s.arm);
    } else if (s.selected || s.dash) {
      if (s.selected) { s.perfect++; award(s,80,2); }
      emit(s,'turn',n.dir);
    } else hit(s, 'turn');
    s.selected = 0; s.signIndex++;
  }
  // A cart traverses the street relative to distance, so replay and dash never disagree with its mesh.
  function lateral(o, d) {
    if (o.kind === 'cart') return o.lane * 3.9 * (1-2*ease((d-o.d+21)/37));
    return o.lane * LANE;
  }
  function collide(s, o) {
    const dz = o.d-s.d, dx = Math.abs(lateral(o,s.d)-s.x);
    const k = o.kind;
    const item = k === 'gold' || k === 'slice';
    if (item) {
      if (s.dash) {
        if (dz > 3.2) return;
      } else if (dz > 1.14 || dx > .99 || Math.abs(s.y + (s.slide ? .5 : 1.05)-o.y)>1.25) return;
      if (k === 'slice') s.slices++;
      else s.gold++;
      award(s,k === 'gold' ? 150 : 10,k === 'gold' ? 3 : 1);
      emit(s,k,o);
    } else if (k === 'cut') {
      if (dz > 1.5 || dx > 1.14 || !(s.dash || (s.slide && s.y < .68))) return;
      s.cuts++; award(s,100,6); emit(s,'cut',o);
    } else {
      const wide = k === 'jump' || k === 'duck';
      if (dz > (k === 'van' ? 1.45 : .63)) return;
      if (!wide && dx > (k === 'cart' ? 1.38 : 1.02)) return;
      if (s.dash) { award(s,40,0); emit(s,'smash',o); }
      else if (k === 'duck' ? (!s.slide || s.y > .35) :
        k === 'van' || s.y < (k === 'cart' ? 1.06 : .83)) hit(s,k);
      else { award(s,30,1); emit(s,'dodge',o); }
    }
    s.picked.add(o);
  }
  function step(s, dt) {
    if (s.status !== 'playing') return;
    s.time += dt;
    for (const key of ['slide','dash','hurt','immune','comboTime']) s[key]=Math.max(0,s[key]-dt);
    if (!s.comboTime) s.combo = 0;
    s.speed = s.stage.speed + 1.95*s.d/s.stage.length + (s.dash ? 4.6 : 0) - (s.hurt ? 3.6 : 0);
    s.d = Math.min(s.stage.length,s.d+s.speed*dt);
    const delta = s.lane*LANE-s.x;
    s.x += clamp(delta, -14*dt, 14*dt);
    s.vy -= 27*dt; s.y += s.vy*dt;
    if (s.y <= 0) { s.y = s.vy = s.jumps = 0; }
    resolveSign(s);
    for (const o of s.stage.items) {
      if (o.d > s.d+3.25 || s.status !== 'playing') break;
      if (o.d < s.d-.95 || s.picked.has(o) || (o.arm && o.arm !== s.arm)) continue;
      collide(s,o);
    }
    if (s.d >= s.stage.length && s.status === 'playing') {
      s.status = 'complete'; s.score += 200*s.hearts; emit(s,'finish');
    }
  }
  function rating(s) { return s.status === 'complete' ? 1 + Number(!s.hits) + Number(s.gold===3) : 0; }
  root.SummerCourse = {stages, LANE, SLIDE, TANK, DASH, path, ease, clamp, lateral, create, sign, input, step, rating};
})(typeof window === 'object' ? window : module.exports);
