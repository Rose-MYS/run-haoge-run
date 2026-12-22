/* Independent input scripts. Each entry is an intended key press at a distance in metres. */
const tapes = [
  ['27L 50R 65U 92D 132R 181D',
    '208L 253L 278R 301R 328L',
    '208R 258U 277D 286R 304L 315U 335D',
    '365R 418L 466U'],
  ['21R 41L 53U 91L 116L 138D 149R 165D',
    '193R 238R 267D 276L 303U',
    '193L 243U 255L 265D 275R 296U 314U 333D',
    '371U 410R 440R 461L 478U 489L 511D 548R 582R 601D 622U'],
  ['24L 48U 80R 110R 114R 127U 149D 162L 178R 198D 232L 260L 280U',
    '313L 391D 405R 429L 446U',
    '313R 366D 385U 397L 420R 439D 458D',
    '518L 572U 595U 616D 629L 687R 720R 737U 758D']
];
function script(i,hard) {
  const parts=tapes[i];
  return [parts[0], parts[hard?2:1], parts[3]].join(' ').split(' ').map(s=>[Number(s.slice(0,-1)),s.slice(-1)]);
}
if(typeof module!=='undefined') {
  const assert=require('node:assert/strict');
  const C=require('../summer/course.js').SummerCourse;
  module.exports=script;
  function run(index,hard,rate,offset,boost=false,automatic=false) {
    const s=C.create(index);
    const presses=script(index,hard).filter(([d])=>!automatic || d>=s.stage.fork || d<s.stage.fork-30);
    const events=[];
    const tick=1/rate;
    while(s.status==='playing' && s.time<90) {
      while(presses.length&&s.d>=presses[0][0]+offset) {
        const [,k]=presses.shift();
        C.input(s,{L:'left',R:'right',U:'up',D:'down'}[k]);
      }
      if(boost && s.charge===C.TANK) C.input(s,'dash');
      C.step(s,tick);
      for(const e of s.events) events.push({at:+s.d.toFixed(1),type:e.type,key:e.data?.kind||e.data});
      s.events.length=0;
    }
    const snapshot={stage:index+1,arm:s.arm,speed:s.speed,time:s.time.toFixed(2),hearts:s.hearts,
      gold:s.gold,cuts:s.cuts,turns:s.perfect,score:s.score,stars:C.rating(s),dashes:s.dashes,
      missed:events.filter(e=>e.type==='hit')};
    const report=JSON.stringify({rate,offset,boost,automatic,...snapshot});
    assert.equal(s.status,'complete',report);
    assert.equal(C.rating(s),3,report);
    assert.equal(s.perfect,s.stage.turns.length,report);
    assert.equal(s.arm,hard?-s.stage.safe:s.stage.safe,report);
    assert(s.cuts>=1,report);
    if(boost) assert(s.dashes>=2,report);
    return snapshot;
  }
  if(require.main===module) {
    let tests=0;
    for(let i=0;i<3;i++) {
      for(const risk of [false,true]) {
        console.log(JSON.stringify(run(i,risk,120,0)));
        for(const hz of [30,60,120,144]) for(const x of [-1,0,1]) for(const b of [false,true]) {
          run(i,risk,hz,x,b);tests++;
        }
      }
      run(i,false,120,0,false,true);
      const s=C.create(i);
      while(s.status==='playing'&&s.time<90) C.step(s,1/120);
      assert.equal(s.status,'caught');
      assert.equal(s.hearts,0);assert.equal(C.rating(s),0);
      const d=s.d;C.step(s,1/60);C.input(s,'up');assert.equal(s.d,d);assert.equal(s.jumps,0);
      const st=C.stages[i];
      for(const d of [st.fork,st.fork+146]) {
        assert(Math.abs(C.path(st,d,1).x-C.path(st,d,-1).x)<1e-8);
        assert(Math.abs(C.path(st,d,1).y-C.path(st,d,-1).y)<1e-8);
      }
      for(const arm of [-1,1]) assert.equal(st.items.filter(o=>o.kind==='gold'&&(!o.arm||o.arm===arm)).length,3);
    }
    console.log(tests+' three-star route variants passed, plus default forks, idle losses and continuity checks.');
  }
}
