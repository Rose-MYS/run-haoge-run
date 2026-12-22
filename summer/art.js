/* Street miniatures. Static props are batched into vertex-coloured meshes, so a whole
   shop full of fruit costs the same number of draw calls as a single wooden crate. */
window.SummerArt = (function(T) {
  'use strict';
  const TAU = Math.PI*2, ink = 0x202b49, white = 0xfff2d3, red = 0xf23c39, gold = 0xffbf29;
  const faceMat = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide});
  const palette = new Map();
  const rgb = hex => {
    if (!palette.has(hex)) palette.set(hex,new T.Color(hex).convertSRGBToLinear());
    return palette.get(hex);
  };
  function random(seed) {
    return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function group(parent,x=0,y=0,z=0) {
    const g = new T.Group();
    if (parent) parent.add(g);
    g.position.set(x,y,z);
    return g;
  }
  function canvas(w,h,paint) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex = new T.CanvasTexture(c);
    tex.encoding=T.sRGBEncoding;
    tex.anisotropy=4;
    return tex;
  }
  function panel(parent,tex,x,y,z,w,h,turn=0,alpha=false) {
    const plane = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({
      map:tex,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide
    }));
    plane.rotation.y=turn;
    plane.position.set(x,y,z);
    parent.add(plane);
    return plane;
  }
  const faces = [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]];
  const light = [.91,.66,.63,.79,1.16,.47];
  const corners = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const sph = new T.IcosahedronGeometry(1,0).attributes.position;
  class Batch {
    constructor(theme=-1) {
      this.pos=[]; this.colors=[]; this.faces=[]; this.theme=theme;
    }
    face(c,brightness,...v) {
      const start = this.pos.length/3;
      const col=rgb(c), night=this.theme===2, dusk=this.theme===1;
      let r=col.r*brightness,g=col.g*brightness,b=col.b*brightness;
      if (night && c!==0xffdd7b && c!==0xff5331 && c!==0xffab39) {
        r=r*.33+.008; g=g*.38+.014; b=b*.68+.045;
      } else if (dusk) {r=r*1.15+.028;g=g*.79+.008;b=b*.7+.026;}
      for (const p of v) {this.pos.push(...p); this.colors.push(r,g,b);}
      this.faces.push(start,start+1,start+2);
      if(v.length===4) this.faces.push(start,start+2,start+3);
    }
    box(c,x,y,z,w,h,d,roll=0,pitch=0) {
      const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const pts=corners.map(([a,b,e])=>{
        const i=a*w*.5, j=b*h*.5, k=e*d*.5, u=i*sr+j*cr;
        return [x+i*cr-j*sr,y+u*cp-k*sp,z+k*cp+u*sp];
      });
      faces.forEach((f,i)=>this.face(c,light[i],...f.map(j=>pts[j])));
    }
    ball(c,x,y,z,w,h=w,d=w) {
      const p = i=>[x+w*sph.getX(i),y+h*sph.getY(i),z+d*sph.getZ(i)];
      for(let i=0;i<sph.count;i+=3) {
        const f=.88+.12*sph.getX(i)+.32*sph.getY(i+1);
        this.face(c,f,p(i),p(i+1),p(i+2));
      }
    }
    mesh(parent) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      geo.setIndex(this.faces);
      const mesh=new T.Mesh(geo,faceMat);
      if(parent) parent.add(mesh);
      return mesh;
    }
  }
  function board(text,bg,fg='#fff4cc',ratio=4) {
    return canvas(128*ratio,128,(c,w,h)=>{
      c.fillStyle=bg; c.fillRect(0,0,w,h);
      c.lineWidth=3; c.strokeStyle=fg; c.strokeRect(7,7,w-14,h-14);
      c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle=fg; c.font='900 80px "Microsoft YaHei", sans-serif';
      c.fillText(text,w/2,h*.54,w-36);
    });
  }
  function lantern(b,x,y,z,r) {
    b.box(ink,x,y+r*1.1,z,r*.16,r*1.35,r*.16);
    b.ball(0xff5331,x,y,z,r,1.15*r,r);
    b.box(0xffab39,x,y+r*.87,z,r, .2*r,r);
    b.box(0xffab39,x,y-r*.87,z,r, .2*r,r);
    b.box(0xffab39,x,y-r*1.45,z,.15*r,r,.15*r);
    b.box(0xffdd7b,x-r*.22,y+.12*r,z+r*.86,r*.16,r*.7,.025);
  }
  function shop(theme,id) {
    const g=group(),b=new Batch(theme), rnd=random(id*34+7);
    const body=[0xffd092,0xfff1c4,0xf3a081,0x99dcd0,0xeebd8b,0xf4e1bd][id];
    const trim=[0xd54430,0x208d84,0x4265ac,0xe98733,0x209b84,0xb32d46][id];
    const glass=theme===2?0xffdd7b:0x417291;
    const floors=[1,2,2,1,3,1][id];
    const w=8.2, top=3.85+floors*2.8;
    b.box(body,0,top/2-.16,-2.1,w,top+.32,4.25);
    b.box(0x805657,0,.35,.1,w,.72,.27);
    for(let i=0;i<floors;i++) {
      const y=5.1+i*2.8;
      for(let j=-1;j<=1;j++) {
        const x=j*2.57;
        b.box(0x795c56,x,y,.06,1.86,1.94,.14);
        b.box(0xffe3b2,x,y,.14,1.75,1.78,.06);
        b.box(rnd()<.78?glass:0x304867,x,y,.19,1.56,1.6,.07);
        b.box(0x96735c,x,y,.24,.074,1.68,.05);
        b.box(0xc19b74,x,y+.31,.24,1.63,.074,.05);
        b.box(white,x,y-.95,.18,2,.14,.42);
        if(j===0 && i===0 && id%2) {
          b.box(0xe4c78e,x,y+.14,.48,1.4,.68,.6);
          for(let a=-2;a<=2;a++) b.box(0x575864,x+.24,y+a*.09,.79,.68,.045,.03);
          b.ball(0x646173,x-.37,y,.79,.24,.24,.04);
        } else if(rnd()>.55) {
          b.box(0x505363,x,y-.85,.43,2.1,.14,.87);
          b.box(0x654c51,x,y-.17,.84,2.1,.065,.065);
          for(let k=-3;k<=3;k++) b.box(0x654c51,x+k*.33,y-.52,.84,.042,.68,.04);
          b.box(id%2?red:0x5dbbc1,x-.27,y-.45,.9,.52,.65,.03);
          b.box(white,x+.35,y-.38,.9,.46,.54,.03);
        }
      }
    }
    b.box(0x374665,0,top,-1.86,w+.18,.29,4.9);
    b.box(0x74474b,0,top+.18,.28,w+.26,.16,.38);
    if(id%2===0) {
      b.box(0x425976,0,top+.75,-.77,w+.38,.24,3,0,.4);
      for(let i=-10;i<=10;i++) b.box(0x4d6781,i*.413,top+.89,-.77,.09,.1,3,0,.4);
    } else {
      b.box(0xbf9e80,1.6,top+.56,-1.72,2.4,1.06,1.95);
      b.box(ink,-2,top+.96,-1.4,.06,2.2,.06);
      b.box(ink,-2,top+1.8,-1.4,2,.045,.06);
    }
    b.box(0x514050,0,1.68,.18,7.3,3.08,.25);
    for(let j=-2;j<=2;j++) {
      b.box(j===0?0x2a3348:0x275477,j*1.32,1.63,.34,1.22,2.64,.12);
      b.box(0x91c5cb,j*1.32,2.36,.41,1.23,.08,.08);
    }
    b.box(trim,0,3.61,.29,7.78,1.12,.54);
    const name=['东街瓜行','大碗面馆','钟表修理','冰镇汽水','春风照相','小卖部'][id];
    const sign=board(name,['#bb3428','#087572','#2d4879','#e9801e','#0b8071','#ab263c'][id]);
    panel(g,sign,0,3.61,.58,4.23,1);
    for(let j=-1;j<=1;j+=2) {
      b.box(trim,j*3.57,1.65,.36,.19,3.3,.28);
      b.box(0x442f3e,j*2.83,1.36,1.82,.08,2.95,.08);
      if(id%2===0) lantern(b,j*3.13,2.08,2,.31);
    }
    for(let j=0;j<14;j++) {
      const color=j%2 ? trim : white, x=(j-6.5)*.54;
      b.box(color,x,2.98,1.12,.546,.09,1.95,0,.27);
      b.box(color,x,2.57,2.04,.545,.31,.07);
    }
    // Fruit crates, stacked goods, a smiling shopkeeper.
    if(id===0 || id===3 || id===5) {
      b.box(0x81503e,0,.68,1.62,5.4,.76,1.25);
      for(let j=-3;j<=3;j++) b.box(0xd9984d,j*.8,.68,2.25,.74,.7,.06);
      for(let j=-5;j<=5;j++) for(let k=0;k<2;k++) {
        const c=(id===0?[0x87c735,0x32994c]:[0xffb320,0xf25a2f])[k];
        b.ball(c,j*.48,1.25,1.45+.46*k,.25,.245,.24);
      }
    } else {
      b.box(0xbf783b,1.43,.51,1.48,1.38,1,1.15);
      b.box(trim,1.43,1.25,1.48,1.05,.47,.98);
      b.box(white,-2.23,.74,1.14,1.1,1.48,.95);
      b.box(0x5395a0,-2.23,1.48,1.14,1.2,.1,1);
    }
    if (id!==2 && id!==4) {
      const top=[white,0xffc548,0x7590ff,0x2cd5b0,white,0xf99152][id];
      for(const s of [-1,1]) {
        b.box(0x33405b,-.73+.114*s,.55,1.01,.185,.91,.26);
        b.box(ink,-.73+.114*s,.156,1.09,.2,.16,.36);
        b.box(top,-.73+.25*s,1.32,1.04,.153,.32,.17,.32*s);
        b.ball(0x231f39,-.73+.095*s,1.731,1.283,.024,.034,.024);
      }
      b.ball(top,-.73,1.17,1.02,.32,.52,.26);
      b.ball(0xf7ad74,-.73,1.73,1.05,.245,.292,.26);
      b.ball(0x312a3d,-.73,1.84,1.01,.28,.236,.31);
      b.box(0x703335,-.73,1.631,1.282,.083,.022,.008);
      b.box(0xeaa171,-.377,1.08,1.14,.13,.37,.14,.002);
      b.box(0xf7ad74,-1.129,1.45,1.17,.128,.4,.14,.60);
      b.ball(0xf7ad74,-1.26,1.68,1.17,.101,.126,.097);
      if(id===3 || id===0) {
        b.ball(trim,-.73,1.95,1.01,.307,.174,.31);
        b.box(trim,-.73,1.878,1.26,.48,.038,.29);
      }
    } else {
      for(const x of [-.7,1.9]) {
        b.box(0xc86a40,x,.32,2.03,.45,.46,.45);
        for(let j=-1;j<2;j++) b.ball(j!==1?0x4f9a47:0xa1ca39,x+.21*j,.9-.17*Math.abs(j),2.04,.21,.44,.19);
      }
    }
    b.mesh(g);
    return g;
  }
  function tree(theme,id) {
    const b=new Batch(theme),rnd=random(id+345);
    b.box(0x76503a,0,1.7,0,.29,3.65,.34);
    b.box(0xffefcc,0,.51,0,.32,1.24,.36);
    b.box(0x604340,-.58,3,0,.19,2.3,.19,.59);
    b.box(0x755041,.54,3.62,0,.23,2.5,.23,-.62);
    b.ball(0x216a59,0,4.82,0,2.6,1.95,2.26);
    const colors=theme===1?[0xd44f24,0xff9431,0xffbd36,0xffd451]:[0x237760,0x47a755,0x7fc546,0xc3dc4d];
    for(let k=0;k<18;k++) {
      const a=k*2.4,y=k/18, r=1.8-y*y;
      b.ball(colors[Math.floor(y*3.99)],r*Math.cos(a),4.09+2.13*y+rnd()*.48,r*Math.sin(a),
        1.03+rnd()*.52,.85+rnd()*.45,1.36);
    }
    return b.mesh();
  }
  function festoon(theme,id) {
    const b=new Batch(theme);
    for(const x of [-4.9,4.9]) {
      b.box(0x6e5549,x,3.32,0,.12,6.8,.12);
      b.box(ink,x,6.65,0,.32,.12,.25);
    }
    for(let i=-7;i<=7;i++) {
      const x=i*.663,y=5.46+x*x*.052;
      b.box(ink,x,y,0,.71,.028,.03, x*.096);
      if(theme===2 || id) {
        if(i%2===0) lantern(b,x,y-.48,0,.27);
      } else b.face([red,0xffc632,0x16b398,white,0x4180c9][(i+7)%5],1.1,
        [x-.31,y,0],[x+.31,y,0],[x+.04,y-.74,.19]);
    }
    return b.mesh();
  }
  function pole(theme) {
    const b=new Batch(theme);
    b.box(0x8e7568,0,3.94,0,.19,8.36,.2);
    b.box(0x493b42,0,7.77,0,2.15,.14,.16);
    b.box(0x464259,0,5.5,0,1.78,.09,.14);
    for(const x of [-.72,0,.72]) {
      b.box(ink,x,7.95,0,.12,.37,.12);
    }
    b.box(0xffdd7b,-.66,5.36,0,.63,.21,.37);
    return b.mesh();
  }

  function arrow(b,x,y,z,size,dir,color=white) {
    const p=(u,v)=>[x+u*size,y+v*dir*size,z];
    b.face(color,1,p(-.57,-.2),p(0,.33),p(0,.02),p(-.57,-.51));
    b.face(color,1,p(.57,-.2),p(0,.33),p(0,.02),p(.57,-.51));
  }
  function melon(g,rare) {
    const skin=canvas(256,128,(c,w,h)=>{
      c.fillStyle=rare?'#ffed53':'#81dc43'; c.fillRect(0,0,w,h);
      for(let i=0;i<10;i++) {
        c.fillStyle=rare?'#ffa80b':'#126842';
        c.beginPath();
        for(let j=0;j<=64;j++) c.lineTo(i*25.6+4+3*Math.sin(j*.48+i)+2*Math.cos(j*1.34),j*2);
        for(let j=64;j>=0;j--) c.lineTo(i*25.6+16+3*Math.sin(j*.48+i)+Math.cos(j*2.81),j*2);
        c.fill();
      }
    });
    const mesh=new T.Mesh(new T.SphereGeometry(.48,18,12),new T.MeshLambertMaterial({map:skin,
      emissive:rare?0x8b4506:0x031c02}));
    g.add(mesh);
    const b = new Batch();
    b.box(rare?gold:0x3d8036, .04,.49,0, .058,.19,.06,-.4);
    b.ball(rare?white:0x8ee43a,.14,.53,0,.14,.034,.07);
    b.ball(white,.19,.21,.37,.077,.099,.045);
    if (rare) {
      const circle = new T.Mesh(new T.TorusGeometry(.62,.043,5,32), new T.MeshBasicMaterial({color:rgb(0xffed75)}));
      g.add(circle);
      for (const x of [-.63,.63]) {
        b.ball(white,x,.02,0,.18,.041,.05); b.ball(white,x,.02,0,.05,.18,.05);
      }
    } else {
      b.box(ink,0,.97,0,.82,.58,.11);
      b.box(0xff4433,0,.97,.065,.75,.50,.08);
      arrow(b,0,.93,.115,.39,-1);
    }
    b.mesh(g);
  }
  function slice(g) {
    const b=new Batch();
    const p=(r,i,z)=>[r*Math.sin(i*.132),.185-r*Math.cos(i*.132),z];
    for(let i=-10;i<10;i++) {
      for(const j of [1,-1]) {
        const z=j*.12;
        b.face(0xff403c,1.1,[0,.185,z],p(.36,i,z),p(.36,i+1,z));
        b.face(0xffffb5,1,p(.36,i,z),p(.42,i,z),p(.42,i+1,z),p(.36,i+1,z));
        b.face(0x009359,1,p(.42,i,z),p(.492,i,z),p(.492,i+1,z),p(.42,i+1,z));
      }
      b.face(0x21ae5c,.87,p(.492,i,.12),p(.492,i+1,.12),p(.492,i+1,-.12),p(.492,i,-.12));
    }
    for(const side of [-1,1]) b.face(0xff6659,1,[0,.185,-.12],p(.492,10*side,-.12),p(.492,10*side,.12),[0,.185,.12]);
    for (const i of [-6,-3,0,3,6]) {
      b.ball(ink,...p(.238,i,.128),.025,.046,.015);
    }
    b.mesh(g);
    const ring = new T.Mesh(new T.TorusGeometry(.49,.021,4,26),new T.MeshBasicMaterial({color:rgb(0xffffb2)}));
    g.add(ring);
  }
  function item(kind) {
    const g=group(), b=new Batch();
    if(kind==='slice') slice(g);
    if(kind==='gold'||kind==='cut') melon(g,kind==='gold');
    if(kind==='jump'||kind==='box') {
      const w=kind==='jump'?6.52:1.84;
      const panels=kind==='jump'?3:1;
      b.box(0x853c23,0,.485,0,w,.97,.88);
      for(let i=0;i<3;i++) b.box(0xd3722a,0,.167+i*.307,0,w+.01,.277,.91);
      for(let i=0;i<=panels;i++) b.box(0xffbc51,(w-.14)*(i/panels-.5),.5,0,.14,.98,1);
      b.box(ink,0,1.009,0,w+.03,.126,1.02);
      for(let i=0;i<w-.1;i+=.5) b.box(0xffbd19,i-w/2+.15,1.01,0,.265,.124,1.05,-.28);
      for(let i=0;i<panels;i++) {
        const x=w*((i+.5)/panels-.5);
        b.box(0xe13d21,x,.5,.5,1.17,.74,.09);
        arrow(b,x,.58,.56,.78,1);
      }
    }
    if(kind==='duck') {
      for (const x of [-3.26,3.26]) {
        b.box(ink,x,1.71,0,.13,3.42,.18);
        b.box(gold,x,.44,0,.18,.72,.24);
      }
      b.box(ink,0,2.47,0,6.81,2.19,.47);
      b.box(0x0063b1,0,2.48,0,6.67,2.04,.52);
      for(let i=-6;i<=6;i++) b.box(0x55cedf,i*.51,3.24,0,.236,.37,.54);
      b.box(0x57ddf2,0,1.53,0,6.65,.16,.55);
      for (const x of [-2.05,0,2.05]) {
        arrow(b,x,2.21,.3,1.02,-1);
        arrow(b,x,1.85,.3,.92,-1);
      }
    }
    if(kind==='van') {
      for(const x of [-.72,.72]) for(const z of [-.92,.92]) b.box(ink,x,.34,z,.29,.68,.66);
      b.box(0x852d32,0,1.28,0,1.89,1.93,2.6);
      b.box(0xe54639,0,1.39,.05,1.84,1.87,2.62);
      b.box(white,0,2.32,0,1.91,.13,2.68);
      b.box(0x202a46,0,1.79,1.37,1.58,.61,.06);
      b.box(0x4c8094,0,1.84,1.41,1.45,.43,.024);
      b.box(ink,0,.52,1.37,1.96,.19,.16);
      for (const x of [-.71,.71]) {
        b.box(gold,x,.78,1.37,.26,.26,.09);
        b.box(0xff4430,x,.95,1.37,.26,.10,.09);
        b.box(0x273854,x*1.31,1.73,-.51,.07,.7,1.27);
      }
      b.box(0x991e31,0,1.29,1.47,.93,.92,.09);
      for(const i of [-1,1]) b.box(white,0,1.29,1.55,.16,.92,.06,i*Math.PI/4);
    }
    if(kind==='cart') {
      for(const x of [-.84,.84]) {
        b.ball(ink,x,.34,.39,.35,.35,.11); b.ball(white,x,.34,.46,.19,.19,.09);
      }
      b.box(0x229c95,0,.78,0,2.34,.57,.94);
      b.box(white,0,1.02,0,2.4,.1,.99);
      for(let i=-2;i<=2;i++) b.ball(i%2?0x85be26:0x448331,i*.418,1.17,0,.24);
      arrow(b,0,.83,.51,.55,1);
    }
    if(b.pos.length) b.mesh(g);
    return g;
  }
  function gate(st,i) {
    const g=group(), b=new Batch(i);
    for(const x of [-3.82,3.82]) {
      b.box(0xaa3026,x,2.92,0,.39,6,.5);
      b.box(ink,x,.45,0,.77,.91,.8);
      lantern(b,x*.79,4.17,0,.46);
    }
    b.box(0xbc3c2e,0,5.8,0,9.06,1.5,.55);
    b.box(0x233f5b,0,6.69,0,10.2,.27,1.33);
    b.box(0x31547a,0,6.98,0,8.89,.47,1.16);
    for(let j=-7;j<=7;j++) b.box(0xffdd7b,j*.576,5.05,0,.21,.23,.7);
    b.mesh(g);
    panel(g,board(st.exit,'#123c4d','#ffdb70'),0,5.87,.34,5.2,1.25);
    return g;
  }

  function sky(theme) {
    return canvas(1920,1080,(c,w,h)=>{
      const rnd=random(7712);
      const colors=[['#168cde','#71d4fe','#fff1bc'],['#975ea2','#ff915c','#ffe298'],['#141443','#304397','#e47b91']][theme];
      const grad=c.createLinearGradient(0,0,0,h*.55);
      grad.addColorStop(0,colors[0]); grad.addColorStop(.47,colors[1]); grad.addColorStop(1,colors[2]);
      c.fillStyle=grad; c.fillRect(0,0,w,h);
      const circle=(x,y,r,fill)=>{
        c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,TAU);c.fill();
      };
      const sx=theme===0?1270:566, sy=theme===1?283:171;
      const sun=c.createRadialGradient(sx,sy,42,sx,sy,240);
      sun.addColorStop(0,theme===2?'#b9d8ff71':'#fffebbcc');sun.addColorStop(1,'#ffec8000');
      circle(sx,sy,240,sun);circle(sx,sy,theme===1?82:49,'#fffee6');
      if(theme===2) {
        for(let i=0;i<280;i++) circle(rnd()*w,rnd()*350,rnd()*1.88+.42,'#fffddd');
        for(let k=0;k<4;k++) {
          const x=[220,890,1390,1690][k],y=90+rnd()*145;
          const color=['#ffc665','#ff9ebd','#63eeff','#ff958c'][k];
          for(let j=0;j<32;j++) {
            const a=TAU*j/32, r=44+rnd()*78;
            for(let m=2;m<10;m++) {
              circle(x+Math.cos(a)*r*m*.1,y+Math.sin(a)*r*m*.1+m*m*.25,1+m*.1,color);
            }
          }
        }
      } else {
        for(let j=0;j<11;j++) {
          const x=rnd()*w,y=65+rnd()*241;
          c.save(); c.translate(x,y); c.scale(.52+rnd(),.35+rnd()*.47);
          for(let i=0;i<10;i++) {
            const u=i*36,r=15+rnd()*66*Math.sin(i*Math.PI/10);
            circle(u,-r*.45,r,theme?'#ffcc97':'#fffbec');
            circle(u-4,-r*.33+10,r*.82,theme?'#fb967a':'#ccf2ff');
          }
          c.restore();
        }
        c.lineWidth=2.3; c.strokeStyle='#323958aa';
        for(let i=0;i<11;i++){
          let x=180+rnd()*1520,y=50+rnd()*172;
          c.beginPath(); c.moveTo(x-12,y-5); c.quadraticCurveTo(x-4,y-7,x,y);c.quadraticCurveTo(x+2,y-6,x+9,y-8);c.stroke();
        }
      }
      for(let row=0;row<3;row++) {
        const tint=[['#90c5d6','#71adbc','#53909e'],['#eb9a77','#bb7573','#7d5674'],['#544881','#383969','#222b5a']][theme];
        for(let x=0;x<w;) {
          const span=25+rnd()*90, top=279+row*55+rnd()*105;
          c.fillStyle=tint[row]; c.fillRect(x,top,span,460);
          if(rnd()>.54) c.fillRect(x+10,top-17,span*.49,20);
          c.fillStyle=theme===2?'#ffca7e':'#ffffff3c';
          for(let u=x+6;u<x+span-9;u+=14) for(let y=top+10;y<506;y+=20) {
            if(rnd()>.36) c.fillRect(u,y,7,10);
          }
          x+=span;
        }
      }
    });
  }

  function surface(theme,risk) {
    return canvas(512,1024,(c,w,h)=>{
      const rnd=random(33);
      c.fillStyle=risk?'#906148':['#978e8b','#997572','#46466a'][theme];
      c.fillRect(0,0,w,h);
      for(let i=0;i<33000;i++) {
        c.fillStyle=rnd()>.5?'rgba(255,247,230,.095)':'rgba(21,19,42,.09)';
        c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,2);
      }
      if(risk) {
        for(let j=0;j<h;j+=48) {
          c.fillStyle='#593b3d';c.fillRect(0,j,w,3);
          c.fillStyle='#f8ba7280';c.fillRect(0,j+3,w,3);
          c.fillStyle='#413339'; for(const x of [65,449]) c.fillRect(x,j+21,5,5);
        }
      } else {
        for(let i=0;i<100;i++) {
          const x=rnd()*w,y=rnd()*h;
          c.fillStyle='#1b163113'; c.fillRect(x,y,1+rnd()*2,28+rnd()*135);
        }
        for(let i=0;i<5;i++){
          c.beginPath();const x=rnd()*w,y=rnd()*h;
          c.moveTo(x-25,y-14);c.lineTo(x+19,y-1);c.lineTo(x+7,y+42);c.lineTo(x-18,y+25);
          c.closePath(); c.fillStyle='#25304410'; c.fill();
        }
      }
      for (const x of [0,w]) {
        const grad=c.createLinearGradient(x,0,x===0?112:w-112,0);
        grad.addColorStop(0,'#11153255');grad.addColorStop(1,'#1f304000');
        c.fillStyle=grad;c.fillRect(x,0,x===0?112:-112,h);
      }
      for (const x of [18,488]) {
        c.fillStyle=risk?'#ffd04c':'#fff1c7'; c.fillRect(x,0,5,h);
      }
      for (const x of [172,335]) for(let j=0;j<h;j+=256) {
        c.fillStyle='#fff8d893';c.fillRect(x,j+59,5,123);
      }
      // Broad patches of dappled street shade. Keep the playable middle lane legible.
      if(!risk){
        for(let j=0;j<52;j++) {
          const x=rnd()*119+367, y=94+rnd()*195;
          c.fillStyle='#29295119'; c.beginPath(); c.ellipse(x,y,16+rnd()*65,18+rnd()*23,-.54,0,TAU); c.fill();
        }
      }
    });
  }

  function brick(theme) {
    return canvas(1024,256,(c,w,h)=>{
      const warm=['#b76345','#aa4e39','#564761'][theme];
      c.fillStyle=warm; c.fillRect(0,0,w,h);
      for(let i=0;i<11;i++) {
        c.fillStyle='#ffedbe68';
        c.fillRect(0,i*24,w,2);
        for(let j=-1;j<17;j++) {
          const x=j*64+(i%2)*32;
          c.fillStyle='#ffe8ac4d';c.fillRect(x,i*24,2,24);
          c.fillStyle=['#72374025','#ffd49822','#130e281c'][(j+1+i*2)%3];
          c.fillRect(x+2,i*24+2,62,22);
        }
      }
      c.fillStyle='#23173e4d'; c.fillRect(0,0,w,36);c.fillRect(0,208,w,48);
      c.fillStyle=theme===2?'#b8b0ac':'#ffefd5'; c.fillRect(252,61,520,124);
      c.fillStyle=warm; c.font='900 76px "Microsoft YaHei",sans-serif';c.textAlign='center';
      c.fillText(['东 街 瓜 市','滨 河 路','渡 口 夜 市'][theme],512,150);
    });
  }
  function ferry(theme) {
    const b=new Batch(), hull=theme===2?0x374c85:0xb94836;
    b.box(hull,0,.3,0,3.78,1.4,12.4);
    b.box(white,0,1.08,0,4.12,.2,12.9);
    for(let j=0;j<2;j++) {
      const z=1.3*j;
      b.box(white,0,1.79+j*1.49,z,3.25,1.44,10-3*j);
      b.box(0x2f5687,0,2.54+j*1.49,z,3.73,.13,10.3-3*j);
      for(let k=0;k<8-j*3;k++) b.box(0xffdd7b,0,1.88+j*1.48,4.2-k*1.19,3.33,.68,.87);
      for(const x of [-1,0,1]) b.box(0xffdd7b,x,1.87+j*1.48,z,.68,.63,10.08-3*j);
    }
    b.box(0x243355,.56,4.8,2.46,.74,1.58,.71);
    b.box(0xff5331,.56,5.16,2.46,.77,.31,.74);
    b.box(ink,-.39,5.19,-1.27,.08,2.4,.08);
    b.box(red,-.39,6.1,-.74,.09,.56,1.1);
    return b.mesh();
  }

  function dispose(objects) {
    const unique=new Set();
    for(const root of objects) root.traverse(o=>{
      if(o.userData.reusable)return;
      if(o.geometry) unique.add(o.geometry);
      if(o.material && o.material!==faceMat) {
        if(o.material.map&&!o.material.map.userData.reusable) unique.add(o.material.map);
        unique.add(o.material);
      }
    });
    unique.forEach(o=>o.dispose());
  }
  return {Batch,group,canvas,panel,board,random,rgb,shop,tree,festoon,pole,item,gate,sky,surface,brick,ferry,dispose,lantern};
})(THREE);
