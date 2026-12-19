/* Perspective chase camera, shared skinned cast, and the three independent street sets. */
window.SummerScene = (function(T,C,A,D) {
  'use strict';
  const {path,clamp,ease,LANE} = C;
  const {group,Batch,rgb,random} = A;
  const River=SummerRiver;
  function place(obj,p) {
    obj.position.set(p.x,p.y,p.z);
    obj.rotation.y=-p.angle;
    return obj;
  }
  function sample(st,d,arm,l,y) {
    const p=path(st,d,arm,l);
    return [p.x,p.y+y,p.z];
  }
  function ribbon(g,st,material,from,to,arm,l1,l2,y,y2=y,unit=14) {
    const pos=[],uv=[],idx=[];
    for(let d=from; d<=to; d++) {
      const i=(d-from)*2;
      pos.push(...sample(st,d,arm,l1,y),...sample(st,d,arm,l2,y2));
      if(l1===l2) {
        const u=(l1>0?-1:1)*d/unit;
        uv.push(u,0,u,1);
      } else uv.push(0,d/unit,1,d/unit);
      if(d<to) idx.push(i,i+1,i+2,i+2,i+1,i+3);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,material);
    mesh.receiveShadow=true;
    g.add(mesh);
  }
  function pavedSurface(st,i,road,scenery) {
    const plain=hex=> new T.MeshLambertMaterial({color:rgb(hex),side:T.DoubleSide});
    const asphalt=type=>new T.MeshLambertMaterial({map:D.pavement(i,type),side:T.DoubleSide});
    const mat=asphalt('road'),hard=asphalt('wood'),walk=asphalt('walk');
    const curb=plain([0xf4d39f,0xe7a56b,0x8983a0][i]);
    const wall=plain([0x806967,0x874e43,0x353458][i]);
    const rail=plain(i===2?0xff863e:0xffd669),post=plain(0x50455c);
    const foam=plain(0xffeecc);
    const masonry=A.brick(i);
    masonry.wrapS=T.RepeatWrapping;
    const fence=new T.MeshLambertMaterial({map:masonry,side:T.DoubleSide});
    const tiles=plain(0x3b425a);
    const grass=plain([0x948779,0xa36d52,0x484664][i]);
    if(i===2) {
      // The short run of quayside shops extends past the rail, on a solid wharf.
      ribbon(road,st,walk,505,682,0,6.2,12.8,.07,.07,6);
      ribbon(road,st,wall,505,682,0,12.77,12.77,.07,-6);
      const pier=new Batch(2);
      for(const d of [505,682]) pier.box(0x483d54,...sample(st,d,0,9.31,-2.75),6.98,5.57,.41);
      pier.mesh(road);
    }
    const f=st.fork;
    const sections=[[-32,f,0],[f,f+146,-1],[f,f+146,1],[f+146,st.length+54,0]];
    sections.forEach(([a,b,arm])=>{
      const high=arm && arm!==st.safe, lift=high?.013:0;
      ribbon(road,st,high?hard:mat,a,b,arm,-3.25,3.25,lift);
      for(const side of [-1,1]) {
        const inside=arm && side!==arm;
        const start=inside?a+17:a, end=inside?b-17:b;
        const edge=arm?3.86:i!==0&&side===1?6.3:7.55;
        ribbon(road,st,curb,start,end,arm,side*3.25,side*3.38,lift,.105);
        ribbon(road,st,walk,start,end,arm,side*3.38,side*edge,.105,.105,arm?1.4:3.5);
        ribbon(road,st,wall,start,end,arm,side*edge,side*edge,.106,-8);
        if(!inside && (i===0 || side<0)) {
          ribbon(road,st,arm?walk:grass,start,end,arm,side*edge,side*9.4,.103,.082,5);
        }
        if(arm || (i!==0 && side===1)) {
          const x=side*3.71;
          ribbon(road,st,rail,start,end,arm,x-.064,x+.064,.88);
          ribbon(road,st,post,start,end,arm,x,x,.88,.71);
          ribbon(road,st,curb,start,end,arm,x,x,.52,.43);
          for(let k=start;k<end;k+=39) {
            const stop=Math.min(k+39,end);
            if(stop-k<1)continue;
            const railing=River.rail(st,k,stop,arm,side,i);
            road.add(railing);
            scenery.push({d:stop,model:railing,detail:[],limit:117});
          }
        }
      }
    });
    for(const [d] of st.turns) for(const side of [-1,1]) {
      if(i>0 && side===1) continue;
      const start=d-11,end=d+47,x=side*5.83;
      ribbon(road,st,fence,start,end,0,x,x,.11,2.21,10);
      ribbon(road,st,tiles,start,end,0,x-.29,x+.29,2.26);
      ribbon(road,st,tiles,start,end,0,x-side*.28,x-side*.28,2.14,2.265);
    }
    // Painted crossing and finish tape.
    for (const d of [5,...st.turns.map(([d])=>d-8),st.length-1]) {
      for(let l=-3;l<3;l+=.74) ribbon(road,st,foam,d,d+2,0,l,l+.36,.021);
    }
    const chevrons=new Batch();
    for(const [d,dir] of st.turns) {
      for(const delta of [-18,-12,-6,1,6,12,18]) {
        const p=(u,v)=>sample(st,d+delta+v,0,dir*u,.035);
        const col=0xffdf40;
        chevrons.face(col,1,p(-.93,-1.34),p(1.2,0),p(.38,0),p(-1.2,-.83));
        chevrons.face(col,1,p(-.93,1.34),p(1.2,0),p(.38,0),p(-1.2,.83));
      }
    }
    chevrons.mesh(road);
    road.add(River.bridge(st,i));
    if(i===0) {
      const ground=new T.Mesh(new T.PlaneGeometry(330,st.length+220),plain(0xb49375));
      ground.rotation.x=-Math.PI/2;
      ground.position.set(0,-4.35,-st.length*.5);
      road.add(ground);
    } else {
      road.add(River.water(st,i));
    }
  }


  function buildDistrict(st,i,world) {
    const scenery=[];
    function add(obj,d,arm=0,l=0,dy=0,turn=0) {
      const model=place(obj,path(st,d,arm,l));
      model.position.y+=dy;
      model.rotation.y+=turn;
      model.visible=false;
      world.add(model);
      const detail=[];
      let head=null;
      model.traverse(o=>{
        if(o.userData.near)detail.push(o);
        if(o.name==='行人回头')head=o;
      });
      scenery.push({d,model,detail,head,limit:head?32:103});
      return model;
    }
    pavedSurface(st,i,world,scenery);
    const shops=Array.from({length:8},(_,j)=>D.shop(i,j));
    const counter=i===0?D.shop(0,0,true):null;
    const houses=Array.from({length:5},(_,j)=>D.laneHouse(i,j));
    const trees=[0,1,2].map(j=>D.tree(i,j)),drain=D.drain();
    const flags=[0,1].map(j=>D.festoon(i,j));
    const r=random(48635+i);
    const f=st.fork;
    const nearBend=d=>st.turns.some(([at])=>d>at-6&&d<at+44);
    const span=d=>d>f-3 && d<f+149;
    for(const side of [-1,1]) {
      const pole=D.pole(i,side);
      let prevPole=null;
      const wires=new Batch();
      const streetside=-side*Math.PI/2;
      for(let j=0,d=-14;d<st.length+46;j++,d+=8.74) {
        const arm=span(d)?side:0;
        if((i===0||side<0|| (i===2&&d>510&&d<675)) && !nearBend(d)) {
          // This row repeats after 13 blocks. Offset the opposite pavement by half a block.
          const block=(j+(side===1?7:2)+i*4)%13;
          const slot=[0,10,3,5,9,2,12,4,1,11,6,7,8][block];
          const featured=counter&&side===-1&&[2,23,47].includes(j);
          const model=(featured?counter:slot<8?shops[slot]:houses[slot-8]).clone();
          add(model,d,arm,side*(arm?7.41:6.87),.04,streetside);
          if(!arm && !featured && j%2===(side===1?0:1)) {
            const kind=slot===9?'mechanic':['aunt','elder','commuter','mechanic'][Math.floor(j/2)%4];
            const shopper=add(D.resident(kind),d-.69,0,side*4.064,.11,streetside+.32*side);
            shopper.scale.setScalar(.91+r()*.098);
          }
          if(j%2)add(drain.clone(),d-2.3,arm,side*2.96,.003);
        }
        if(!nearBend(d) && (r()>.57||j===1) && (!i || side<0)) {
          const o=add(trees[j%3].clone(),d+3.33,arm,side*(arm?5:4.33),0);
          o.scale.setScalar(.8+r()*.44);
        } else if(j%2===0 && !nearBend(d)) {
          add(pole.clone(),d+2.884,arm,side*4.43,0);
          if(prevPole && d-prevPole.d<39 && prevPole.arm===arm) {
            for(const offset of [-.72,0,.72]) {
              const x=side*4.43+offset;
              const src=sample(st,prevPole.d+2.884,arm,x,8.04),dest=sample(st,d+2.884,arm,x,8.04);
              const wire=(n,dy)=>src.map((a,j)=>a+(dest[j]-a)*n/8+(j===1?dy-.71*Math.sin(n*Math.PI/8):0));
              for(let k=0;k<8;k++) {
                wires.face(0x24293e,1,wire(k,0),wire(k+1,0),wire(k+1,.032),wire(k,.032));
              }
            }
          }
          prevPole={d,arm};
        }
      }
      if(wires.pos.length) wires.mesh(world);
    }
    if(i!==0) {
      const banks=[0,1,2,3].map(k=>River.quay(i,k));
      for(let d=-3,k=0;d<st.length+92;d+=34.38,k++){
        const model=add(banks[k%4].clone(),d,0,0,0,0);
        // Keep the far bank upriver of the entire switchback, including both decks.
        const x=Math.max(...[-24,-12,0,12,24].map(a=>path(st,d+a).x));
        model.position.set(x+44,River.sea,-d);
        model.rotation.y=-Math.PI/2;
        scenery.at(-1).limit=106;
      }
      const boat=D.ferry(i);
      for(let d=29;d<st.length;d+=93) {
        if(nearBend(d)||span(d)||(i===2 && d>500 && d<686)) continue;
        const vessel=add(boat.clone(),d,0,15,0,-.15);
        vessel.position.y=River.sea;
        vessel.userData.afloat=true;
      }
      const arrival=add(boat.clone(),st.length+8,0,13,0,-.2);
      arrival.position.y=River.sea;
      arrival.userData.afloat=true;
      arrival.scale.setScalar(1.44);
    }
    // High curved corners need a deeper row of foliage to avoid clipping the camera.
    for(const [d,dir] of st.turns) {
      for(const side of [-1,1]) {
        if(i>0 && side===1) continue;
        for(let k=0;k<9;k++) {
          add(trees[k%3].clone(),d-4+k*5.9,0,side*(k%2?4.98:7.45),0)
            .scale.setScalar(.86+.32*r());
          if(k%2===0) add(houses[(k+i)%5].clone(),d+k*5.9,0,side*11.57,0,-side*Math.PI/2);
        }
      }
      if(i===0) {
        const roofs=new Batch(0);
        for(let k=0;k<7;k++) {
          const y=1+r()*.32;
          roofs.ball(0x3c7651,0,y,-k*4,3.51,2.28,3.39);
          roofs.ball(0x92b635,0,y+1,-k*4,2.41,1.94,2.3);
        }
        add(roofs.mesh(),d+1,0,-dir*18,-1);
      }
      for(const j of [0,1,2]) {
        const at=d+4+j*8;
        const g=group(),b=new Batch();
        b.box(0x414252,0,1,0,.11,2.1,.12);
        b.box(0xffbd21,0,2,0,1.54,1.54,.16,Math.PI/4);
        for(const t of [-1,1]) b.box(0x252b48,0,2+t*.26,.095,.29,.91,.08,t*dir*.88);
        b.mesh(g);
        add(g,at,0,-dir*3.68,.09,dir*.28);
      }
    }
    for(let j=0,d=18;d<st.length-10;d+=i===2?17:33,j++) {
      if(!span(d) && !nearBend(d)) add(flags[j%3===1?1:0].clone(),d);
    }
    for(const arm of [-1,1]) {
      const hard=arm!==st.safe;
      const entry=group(),b=new Batch();
      for(const x of [-3.49,3.49]) b.box(0x36405a,x,2.51,0,.14,5,.14);
      b.box(0x28324a,0,4.9,0,7.3,1.18,.32); b.mesh(entry);
      A.panel(entry,A.board(st.roads[arm<0?0:1],hard?'#f7a01c':'#087669',hard?'#202347':'#fff8cd'),
        0,4.89,.175,5.28,1.11);
      add(entry,f+23,arm);
      if(!hard) for(let n=0;n<6;n++) add(flags[n%2].clone(),f+41+13*n,arm);
    }
    for(let n=0;n<15;n++) {
      const shrub=add(trees[n%3].clone(),f+21+n*7.3,0,Math.sin(n)*.94,-3.2);
      shrub.scale.setScalar(.74+r()*.43);
    }
    if(i===0)add(D.gate({exit:'东街瓜市'},0),-6,0,0,0,Math.PI);
    add(D.gate(st,i),st.length+1);
    return scenery;
  }
  function attach(kind) {
    const holder=group(),visual=group(holder),actor=group(visual);
    const ready=new Promise((resolve,reject)=>{
      RunnerModels.loadRunner(actor,kind,{height:kind==='haoge'?2.12:2.19,onSettled:ok=>{
        if(!ok) {reject(new Error(kind)); return;}
        SummerTailor.dress(actor,kind).then(()=>{
          actor.rotation.y=Math.PI;
          RunnerAnim.play(actor,'run');
          resolve();
        }).catch(reject);
      }});
    });
    return {holder,actor,ready};
  }
  function animateRunner(actor,s) {
    const u=actor.userData;
    u.clearRigPose(); u.groundPose=false;
    actor.rotation.set(0,Math.PI,0);
    if(s.y>0) {
      const k=clamp(.5-s.vy/21,0,1);
      RunnerAnim.play(actor,'jump',{at:.43+k*.90,blend:.05});
      u.leftArm.rotation.z=-.38; u.rightArm.rotation.z=.38;
    } else if(s.slide) {
      if(u.currentAction) RunnerAnim.freeze(actor);
      const k=ease((C.SLIDE-s.slide)/.115)*ease(s.slide/.13);
      actor.rotation.set(1.34*k,Math.PI-.31*k,-.1*k);
      u.spine.rotation.x=.30*k; u.chest.rotation.x=.24*k;
      u.upperChest.rotation.x=.18*k; u.neck.rotation.x=.26*k;u.head.rotation.x=.26*k;
      u.leftLeg.rotation.x=-.34*k; u.leftKnee.rotation.x=.16*k;
      u.rightLeg.rotation.set(-.34*k,-.32*k,.44*k);
      u.rightKnee.rotation.x=1.39*k;
      u.leftArm.rotation.set(-.36*k,0,-.55*k); u.leftForeArm.rotation.x=-.35*k;
      u.rightArm.rotation.set(-.67*k,0,.32*k); u.rightForeArm.rotation.x=-1.11*k;
      u.groundPose=true;
    } else if(s.hurt) {
      const k=1-s.hurt/.52;
      RunnerAnim.play(actor,'slide',{at:.09+.27*Math.sin(k*Math.PI),blend:.06});
      u.groundPose=true;
    } else {
      RunnerAnim.play(actor,'run',{timeScale:.88+s.speed*.022,blend:.065});
      u.spine.rotation.x=s.dash?.20:.04;
      u.head.rotation.y=s.time<1.5?-.78*Math.sin(s.time*2.09):0;
    }
  }

  function numberPlate(front) {
    const texture=A.canvas(front?876:474,front?240:382,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#ffe372');g.addColorStop(.51,'#ffce32');g.addColorStop(1,'#e99713');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.strokeStyle='#2b231b';c.lineWidth=7;
      c.strokeRect(10,10,w-20,h-20);
      c.textBaseline='middle';c.textAlign='center';
      c.shadowColor='#fff2b8';c.shadowOffsetY=3;
      c.font='bold '+(front?165:138)+'px "Microsoft YaHei",Arial,sans-serif';c.fillStyle='#1f1d1a';
      if(front)c.fillText('冀A·E7168',w*.5,.525*h,w-101);
      else{
        c.fillText('冀 A',w*.5,106,w-169);
        c.fillText('E7168',w*.5,272,w-53);
      }
      const r=random(612);
      c.shadowOffsetY=0;
      for(let j=0;j<3100;j++) {
        c.fillStyle=r()<.5?'#7d430926':'#ffe89836';
        c.fillRect(r()*w,r()*h,r()*3,r()*3);
      }
    });
    texture.flipY=false;
    return texture;
  }
  async function bike(holder) {
    const src='assets/models/scooter-jia-e7168.glb';
    const load=new T.GLTFLoader();
    try {
      const gltf=await load.loadAsync(window.SUMMER_OBJECTS?.[src]||src);
      const model=gltf.scene;
      model.scale.setScalar(1.13);
      model.position.z=-.042;
      model.rotation.y=Math.PI;
      // All opaque scooter finishes share one material layout. Retain the authored
      // clear coat and specular levels but avoid an extra transmission pass.
      const neutral=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
      neutral.needsUpdate=true;
      const finishes=new Map();
      model.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=o.receiveShadow=true;
        const source=o.material;
        if(!finishes.has(source)){
          const m=source.isMeshPhysicalMaterial?source:new T.MeshPhysicalMaterial({
            color:source.color,side:source.side,roughness:source.roughness,metalness:source.metalness,
            map:source.map,emissive:source.emissive,name:source.name
          });
          if(m.name.endsWith('yellow registration'))m.map=numberPlate(m.name.startsWith('Front'));
          if(!m.map)m.map=neutral;
          if(!m.clearcoat)m.clearcoat=.001;
          if(m.transmission) {
            m.transmission=0;m.opacity=.38;m.transparent=true;m.side=T.FrontSide;
          }
          finishes.set(source,m);
        }
        o.material=finishes.get(source);
      });
      holder.add(model);
      return [model.getObjectByName('WheelFront'),model.getObjectByName('WheelRear')].filter(Boolean);
    } catch {
      scooter(holder);
      return [];
    }
  }
  function scooter(holder) {
    const g=group(holder,0,0,-.22), b=new Batch();
    const navy=0x3c4560, tire=0x181725;
    b.box(navy,0,.55,0,.55,.15,1.52);
    b.box(navy,0,.73,.4,.68,.38,.94);
    b.box(tire,0,.94,.35,.65,.15,.95);
    b.box(0x202936,0,.69,.88,.58,.37,.11);
    b.box(0xff4525,0,.85,.95,.54,.12,.08);
    b.box(0xffbc16,0,.58,.96,.33,.17,.04);
    b.box(navy,0,.84,-.65,.61,.86,.24,0,.25);
    b.box(navy,0,1.27,-.62,.88,.22,.31);
    b.box(0xfff6b9,0,1.26,-.8,.48,.18,.07);
    b.box(tire,0,1.29,-.60,1.12,.07,.08);
    for(const x of [-1,1]) {
      b.box(0xbbc4d2,x*.39,1.48,-.62,.03,.4,.03,-x*.27);
      b.ball(tire,x*.45,1.71,-.63,.135,.092,.048);
      b.box(0xff8426,x*.36,1.26,-.79,.12,.13,.05);
    }
    for(const z of [.68,-.71]) {
      const wheel=new T.Mesh(new T.CylinderGeometry(.33,.33,.19,18),new T.MeshBasicMaterial({color:rgb(tire)}));
      wheel.rotation.z=Math.PI/2; wheel.position.set(0,.335,z); g.add(wheel);
      b.box(navy,0,.62,z,.32,.16,.53);
    }
    b.mesh(g);
  }

  function create(canvas) {
    const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.09,158);
    const sun=new T.DirectionalLight(0xffedcb,1.06);
    sun.castShadow=true;
    const shadowSize=Math.min(renderer.capabilities.maxTextureSize,innerWidth<760?1024:2048);
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:79});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00024;
    sun.shadow.normalBias=.022;
    const hemi=new T.HemisphereLight(0xf0fcff,0xffb595,.74);
    const rim=new T.DirectionalLight(0xffe594,1.17);
    rim.position.set(-3,4,-6);
    scene.add(hemi,sun,sun.target,rim);
    const lightOffset=new T.Vector3();
    function lightAt(p,portrait=false) {
      sun.target.position.set(p.x,p.y+1.5,p.z);
      if(portrait)lightOffset.set(7,14,-16);
      else if(shown===1)lightOffset.set(14,14,-15);
      else lightOffset.set(13,21,10);
      sun.position.copy(sun.target.position).add(lightOffset);
      sun.intensity=portrait?1.14:[1.19,1.57,.93][shown];
      hemi.intensity=portrait?.88:[.77,.78,.64][shown];
      rim.intensity=portrait?.93:[.68,.72,.96][shown];
      rim.position.set(-7,6,portrait?7:shown===1?7:-6);
    }
    const player=attach('haoge'), chaser=attach('huaqiang');
    scene.add(player.holder,chaser.holder);
    let wheels=[];
    const ready=Promise.all([player.ready,chaser.ready,bike(chaser.holder),D.ready]).then(([, , pair])=>{
      wheels=pair;
      RunnerAnim.freeze(chaser.actor);
      chaser.actor.position.y=-.10;
      ride(chaser.actor.userData,0);
      SummerTailor.grip(chaser.holder);
    });
    function ride(u,headYaw) {
      u.applyScooterRidePose({mount:1,headYaw});
      for(const [key,side] of [['left',1],['right',-1]]) {
        u[key+'Leg'].rotation.set(-1.44,0,.21*side);
        u[key+'Knee'].rotation.set(1.5,0,0);
        u[key+'Arm'].rotation.set(-.78,-.30*side,-.025*side);
        u[key+'ForeArm'].rotation.set(-.33,0,0);
      }
    }
    const shadowTex=A.canvas(64,64,c=>{
      const g=c.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'#140e2fe0'); g.addColorStop(.62,'#1b16368f');g.addColorStop(1,'#18143200');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
    const square=new T.PlaneGeometry(1,1);
    function shadow(parent,w,d) {
      const mesh=new T.Mesh(square,shadowMat);
      mesh.position.y=.044; mesh.rotation.x=-Math.PI/2;
      mesh.scale.set(w,d,1); parent.add(mesh);
      return mesh;
    }
    const foot=shadow(scene,1.8,1.35);
    shadow(chaser.holder,1.58,2.82);
    const ring=new T.Mesh(new T.RingGeometry(.69,.735,48),new T.MeshBasicMaterial({
      color:rgb(0xfffaab),transparent:true,depthWrite:false,side:T.DoubleSide
    }));
    ring.rotation.x=-Math.PI/2;scene.add(ring);
    const glow=new T.Mesh(new T.SphereGeometry(1.25,18,12),new T.MeshBasicMaterial({
      color:rgb(0xffbf26),transparent:true,opacity:.22,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending
    }));
    glow.position.y=1.05;
    ring.visible=glow.visible=false;
    player.holder.add(glow);
    const pools={},templates={};
    const particles=[], particleGeo=new T.BoxGeometry(.085,.085,.085);
    const mats=[0xff502e,0xffea49,0x6aea58,0xfff2dd,0x191c32,0x61faff].map(c=>new T.MeshBasicMaterial({color:rgb(c)}));
    // The cut fruit is a real rind and two red cross sections. It never pauses the runner.
    const halves=[];
    for(const side of [-1,1]) {
      const half=group(scene);
      half.visible=false;
      const skin=new T.Mesh(new T.SphereGeometry(.52,18,9,0,Math.PI*2,0,Math.PI/2),
        new T.MeshLambertMaterial({color:rgb(0x429830)}));
      skin.rotation.x=-Math.PI/2;half.add(skin);
      for(const [r,color,z] of [[.52,0x91d246,0],[.468,0xfff2b3,.008],[.416,0xff392e,.016]]) {
        const disc=new T.Mesh(new T.CircleGeometry(r,24),new T.MeshBasicMaterial({color:rgb(color)}));
        disc.position.z=z;half.add(disc);
      }
      const seeds=new Batch();
      for(let k=0;k<9;k++) seeds.ball(0x281e34,Math.sin(k*.698)*.282,Math.cos(k*.698)*.282,.023,.023,.035,.01);
      seeds.mesh(half);halves.push({side,half});
    }
    let split=null;
    for(let n=0;n<84;n++) {
      const mesh=new T.Mesh(particleGeo,mats[0]);
      mesh.visible=false; scene.add(mesh);
      particles.push({mesh,t:0});
    }
    let next=0,world,river,shown=-1,scenery=[],gap=1.6,rideX=-1.83;
    function load(s) {
      player.holder.visible=true;
      gap=1.6;rideX=-1.83;
      split=null;
      halves.forEach(h=>h.half.visible=false);
      for(const p of particles) {p.mesh.visible=false;p.t=0;}
      if (shown===s.index) return;
      if (world) {
        scene.remove(world);
        A.dispose([world]);scene.background.dispose();
      }
      shown=s.index;
      world=group(scene);
      scene.background=D.sky(shown);
      cropSky();
      scene.fog=new T.Fog(new T.Color([0xcfdcd7,0xe39888,0x404379][shown]),19,shown?114:106);
      sun.color.copy(rgb([0xffeed5,0xffc386,0xffb48a][shown]));
      hemi.color.copy(rgb([0xdcebff,0xffe6de,0xa4baff][shown]));
      hemi.groundColor.copy(rgb([0xffcaac,0xffb78e,0xd7809f][shown]));
      rim.color.copy(rgb([0xffedca,0xffb788,0x81baff][shown]));
      scenery=buildDistrict(s.stage,shown,world);
      river=world.getObjectByName('东江 • 水面');
    }
    function particle(s,x,y,z,kind) {
      const p=particles[next++%particles.length], m=p.mesh;
      p.t=.34+Math.random()*.24;
      p.vx=(Math.random()-.5)*6; p.vy=2+Math.random()*4;
      p.vz=(Math.random()-.5)*6;
      m.material=mats[kind];m.visible=true;
      m.position.set(x,y,z);m.scale.setScalar(1);
    }
    function effect(s,e) {
      const options={slice:[1,2,3],gold:[1,3],dodge:[5,3],hit:[0,4],cut:[0,0,2,4],dash:[1,5,3],smash:[1,0,3],turn:[1,3],slide:[3]};
      const set=options[e.type];
      if(!set) return;
      const o=e.data;
      const pickup=o && typeof o==='object';
      const p=pickup? path(s.stage,o.d,s.arm,C.lateral(o,s.d)):path(s.stage,s.d,s.arm,s.x);
      if(e.type==='cut') split={t:0,origin:p,lane:o.lane};
      const n=e.type==='slice'?5:e.type==='cut'?32:17;
      for(let i=0;i<n;i++) particle(s,p.x,p.y+(pickup?o.y:.3),p.z,set[i%set.length]);
    }
    function template(k){
      if(!pools[k]){pools[k]=[];templates[k]=D.item(k);}
      return templates[k];
    }
    function drawItems(s) {
      const used={};
      for(const o of s.stage.items) {
        const dz=o.d-s.d;
        if(dz>64) break;
        if(dz< -5 || (o.arm && s.arm && s.arm!==o.arm)) continue;
        const k=o.kind;
        const fruit=k==='gold'||k==='slice'||k==='cut';
        if(s.picked.has(o) && (fruit || s.dash || s.hurt || dz<-.38)) continue;
        template(k);
        const index=used[k]||0;
        used[k]=index+1;
        let carrier=pools[k][index];
        if(!carrier) {
          carrier=group(scene);
          carrier.add(templates[k].clone());
          shadow(carrier,fruit?1.1:k==='jump'||k==='duck'?7:2.48,k==='van'?3.78:1.14);
          pools[k].push(carrier);
        }
        carrier.visible=true;
        const p=path(s.stage,o.d,o.arm,C.lateral(o,s.d));
        place(carrier,p);
        const visual=carrier.children[0];
        if(k==='cart'){
          const axles=visual.getObjectByName('Handcart wheels');
          axles.rotation.z=-(C.lateral(o,s.d)-3.9*o.lane)/.404;
        }
        if(fruit) {
          visual.position.y=(k==='cut'?.60:o.y)+.065*Math.sin(s.time*5+o.d*.21);
          visual.rotation.y=.22*Math.sin(s.time*3.8+o.d*.14);
          visual.rotation.z=.1*Math.cos(s.time*3.4+o.d*.3);
          if(s.dash && k!=='cut' && dz<11) {
            const dest=path(s.stage,s.d,s.arm,s.x), blend=ease((11-dz)/9);
            carrier.position.x+=(dest.x-p.x)*blend;
            visual.position.y+=(s.y+.85-visual.position.y)*blend;
          }
        }
      }
      for(const k in pools) for(let i=used[k]||0;i<pools[k].length;i++) pools[k][i].visible=false;
    }
    function resize() {
      camera.aspect=innerWidth/innerHeight;
      camera.fov=clamp(53+(1.05-camera.aspect)*41,53,78);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65,Math.sqrt(2150000/(innerWidth*innerHeight))));
      renderer.setSize(innerWidth,innerHeight,false);
      cropSky();
    }
    function cropSky() {
      const sky=scene.background;
      if(!sky) return;
      const fraction=Math.min(1,camera.aspect/(16/9));
      sky.repeat.set(fraction,1);
      sky.offset.x=(1-fraction)*(shown===1?.35:.58);
    }
    resize();
    function showStreet(d,t,range=103) {
      D.breeze.value=t;
      if(river)river.material.uniforms.clock.value=t;
      for(const prop of scenery) {
        const dz=prop.d-d;
        prop.model.visible=dz>-15&&dz<Math.min(range+(prop.limit>90?34:0),prop.limit);
        if(!prop.model.visible)continue;
        if(prop.model.userData.afloat) {
          prop.model.position.y=River.sea+.071*Math.sin(t*1.47+prop.d);
          prop.model.rotation.z=.019*Math.sin(t*1.068+.1*prop.d);
        }
        for(const mesh of prop.detail)mesh.visible=dz<mesh.userData.near;
        if(prop.head) {
          prop.head.rotation.y=Math.sign(prop.model.rotation.y)*clamp(.32-Math.atan2(dz,5),-.78,.78);
          prop.head.rotation.x=.083+.056*Math.sin(2.9*t+prop.d);
        }
      }
    }
    let racing=null;
    function detailAtChaseDistance(playing){
      if(racing===playing)return;
      racing=playing;
      for(const {actor} of [player,chaser])actor.userData.model.traverse(mesh=>SummerGeometry.raceDetail(mesh,playing));
    }
    function draw(s,dt) {
      detailAtChaseDistance(true);
      const st=s.stage,d=s.d;
      player.actor.userData.blink(0);
      chaser.actor.userData.blink(0);
      scene.background.repeat.y=1;scene.background.offset.y=0;
      showStreet(d,s.time);
      drawItems(s);
      const p=path(st,d,s.arm,s.x);
      place(player.holder,p);
      const lean=clamp((s.lane*LANE-s.x)*.135,-.28,.28);
      player.holder.position.y+=s.y;
      player.holder.rotation.z=-lean;
      player.holder.rotation.y-=lean*.78;
      foot.position.set(p.x,p.y+.048,p.z);
      foot.scale.x=1.76-s.y*.13;
      ring.position.set(p.x,p.y+.063,p.z);
      ring.visible=!!(s.y||s.dash||s.immune);
      ring.material.opacity=s.dash?.95:.59;
      glow.visible=!!s.dash;
      animateRunner(player.actor,s);
      // Scooter stays behind the physical player and to one side, never over the sightline.
      const target=s.dash?9:s.hearts===1?1.84:s.hearts===2?2.82:6.65;
      gap+=(target-gap)*Math.min(1,dt*(s.time<.96?.08:2.3));
      const side=s.x<-.73?1:-1;
      const narrow=camera.aspect<.8;
      const halfWidth=(6.24-gap)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
      const desired=narrow?s.x*.51+side*clamp(halfWidth-.61,.82,1.71):side*1.71;
      rideX+=(desired-rideX)*(s.time<.075?1:Math.min(1,dt*2.8));
      const chase=path(st,d-gap,s.arm,rideX);
      place(chaser.holder,chase);
      ride(chaser.actor.userData,rideX*.22);
      for(const wheel of wheels) wheel.rotation.x=d/.264;
      chaser.holder.visible=gap<5;
      RunnerModels.update(dt);
      const follow=path(st,d,s.arm,s.x*(camera.aspect<.8?.51:.38));
      const ahead=path(st,d+7.8,s.arm,s.x*(camera.aspect<.8?.31:.10));
      lightAt(ahead);
      const back=path(st,d-3,s.arm);
      const yaw=Math.atan2(ahead.x-back.x,back.z-ahead.z);
      const tall=camera.aspect<.80;
      const dist=tall?6.24:5.87;
      const ground=path(st,d+3,s.arm).y;
      camera.position.set(follow.x-dist*Math.sin(yaw),ground+3.26+s.y*.22,follow.z+dist*Math.cos(yaw));
      camera.lookAt(ahead.x,ground+(tall?.43:1.06)+s.y*.22,ahead.z);
      camera.rotateZ(-lean*.048);
      if(split) {
        split.t+=dt;
        const t=split.t;
        for(const {side,half} of halves) {
          half.visible=t<.64;
          const trail=path(st,d+1.1,s.arm,split.lane*LANE+side*(.2+4.35*t));
          half.position.set(trail.x,split.origin.y+.53+6.62*t-10.4*t*t,trail.z);
          half.rotation.set(-.4+2*t,-trail.angle-side*(1.23-4.1*t),side*t*5);
          half.scale.setScalar(1-ease((t-.39)/.25));
        }
        if(t>=.64)split=null;
      }
      for(const p of particles) {
        if(p.t<=0) continue;
        p.t-=dt;
        const m=p.mesh;
        m.visible=p.t>0;
        p.vy-=15*dt;
        m.position.x+=dt*p.vx; m.position.y+=dt*p.vy; m.position.z+=dt*p.vz;
        m.rotation.x+=dt*8; m.rotation.z+=dt*7;
        m.scale.setScalar(Math.max(.01,p.t*2.85));
      }
      renderer.render(scene,camera);
    }
    function portrait(index,angle,close,detail=false,tilt=0,clock=0) {
      detailAtChaseDistance(false);
      const s=C.create(0);
      load(s);
      showStreet(5,0,38);
      scene.background.repeat.y=.682;scene.background.offset.y=.318;
      for(const pool of Object.values(pools)) for(const carrier of pool) carrier.visible=false;
      const p=path(s.stage,22);
      lightAt(p,true);
      player.holder.visible=!index;chaser.holder.visible=!!index;
      const holder=index?chaser.holder:player.holder;
      place(holder,p);
      holder.rotation.set(0,angle,0);
      glow.visible=ring.visible=false;
      foot.visible=!index;
      foot.position.set(p.x,p.y+.035,p.z);
      const breath=Math.sin(1.83*clock),look=Math.sin(.89*clock);
      const phase=clock%(index?4.316:3.844);
      const blink=ease((phase-2.179)/.091)*ease((2.418-phase)/.123);
      (index?chaser.actor:player.actor).userData.blink(blink);
      if(index)ride(chaser.actor.userData,.15+.104*look);
      else {
        player.actor.rotation.set(0,Math.PI,0);
        const u=player.actor.userData;
        u.clearRigPose();
        RunnerAnim.freeze(player.actor);
        u.leftArm.rotation.set(-.18,0,.06);
        u.rightArm.rotation.set(-.12,0,-.091);
        u.leftForeArm.rotation.set(-.48-.034*breath,0,-.16);
        u.rightForeArm.rotation.set(-.16,0,.01);
        u.upperChest.rotation.x=.011*breath;
        u.head.rotation.x=.07+.024*breath;
        u.head.rotation.y=.089*look;
        u.groundPose=true;
      }
      RunnerModels.update(.02);
      const mobile=camera.aspect<.91;
      const y=close?(mobile?1.669:1.58):1.02;
      const z=close?(mobile?2.32:2.18):3.55;
      camera.fov=close?(mobile?46:36):(mobile?60:47);
      camera.updateProjectionMatrix();
      camera.position.set(p.x,p.y+y+.07,p.z-z);
      camera.lookAt(p.x,p.y+y,p.z);
      if(detail){
        const target=new T.Vector3();
        // SkinnedMesh refreshes its inverse bind transform in updateMatrixWorld.
        holder.updateMatrixWorld(true);
        if(index)holder.localToWorld(target.set(0,.932,-.763));
        else {
          // Centre the camera on the skinned dial rather than a fixed point in world space.
          const watch=holder.getObjectByName('Gold link watch • indices and hands');
          const j=watch.userData.dialPivot;
          target.fromBufferAttribute(watch.geometry.attributes.position,j);
          watch.boneTransform(j,target).applyMatrix4(watch.matrixWorld);
        }
        camera.fov=index?35:29;
        const r=(index?1.76:.648)*(mobile?1.39:1),pitch=tilt+(index?.18:.235);
        camera.position.copy(target).add(new T.Vector3(0,r*Math.sin(pitch),-r*Math.cos(pitch)));
        camera.near=.023;
        camera.lookAt(target);
      }else camera.near=.09;
      // Offset the principal point, leaving space for the biography without tilting the model.
      camera.setViewOffset(innerWidth,innerHeight,mobile?0:-innerWidth*(detail?.214:.145),mobile?innerHeight*.13:0,innerWidth,innerHeight);
      renderer.render(scene,camera);
      camera.clearViewOffset();
      camera.near=.09;
      foot.visible=true;
    }
    async function prepare(index,progress) {
      // Compile the actual skinned, shadow and background passes behind the cover.
      // The temporary pose never touches the active run, record, audio or game clock.
      const sample=C.create(index);
      load(sample);
      // Stagger the first shader links. Three r147 synchronously queries each
      // program. Yield between groups so a queued start can still be signalled.
      const delay=()=>new Promise(resolve=>setTimeout(resolve,16));
      const lights=[sun,hemi,rim].map(o=>o.clone());
      const warm=new T.Scene();
      warm.add(...lights);
      warm.fog=scene.fog;
      function compile(root){
        const batch=new T.Group(),unique=new Set();
        root.traverseVisible(mesh=>{
          if(!mesh.isMesh||unique.has(mesh.material))return;
          unique.add(mesh.material);
          const copy=mesh.isSkinnedMesh?new T.SkinnedMesh(mesh.geometry,mesh.material):new T.Mesh(mesh.geometry,mesh.material);
          if(mesh.isSkinnedMesh)copy.skeleton=mesh.skeleton;
          batch.add(copy);
        });
        warm.add(batch);
        renderer.compile(warm,camera);
        warm.remove(batch);
      }
      progress('郝哥收摊中…');
      await delay();
      compile(player.holder);
      progress('华强发动了车…');
      await delay();
      compile(chaser.holder);
      progress('街口集合…');
      await delay();
      showStreet(0,0,36);
      compile(world);
      await delay();
      const streetItems=group();
      for(const k of ['slice','gold','cut','box','jump','duck','cart','van'])
        streetItems.add(template(k).clone());
      for(const {half} of halves){
        const opened=half.clone();opened.visible=true;streetItems.add(opened);
      }
      for(const acc of [ring,glow,particles[0].mesh]){
        const part=acc.clone();part.visible=true;streetItems.add(part);
      }
      compile(streetItems);
      await delay();
      draw(sample,0);
      await delay();
      // The first pass allocates the shadow render target. Warm its actual depth
      // and effect variants before input begins, then restore the starting pose.
      sample.dash=.2;
      draw(sample,0);
      sample.dash=0;
      draw(sample,0);
    }
    return {ready,prepare,load,draw,portrait,resize,effect,renderer,player,chaser,camera,scene};
  }
  return {create};
})(THREE,SummerCourse,SummerArt,SummerDistrict);
