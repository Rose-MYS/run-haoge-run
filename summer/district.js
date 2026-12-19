/* Art direction and detailed street-side models. Local +Z is out of each shop.
   The kit preserves true depths and combines many small parts per surface finish. */
window.SummerDistrict=(function(T,G,A) {
  'use strict';
  const {Form,tex,rgb,tau,V,clamp,mix,curve,smooth}=G;
  const {cos,sin,abs,min,max,PI,sqrt,pow}=Math;
  const {random,group}=A;
  const base={};
  let palette,skyline;
  const buildings=['market-house','repair','shop','apartment','courtyard','entrance-gate','stall'];
  const ready=Promise.all([
    tex('summer/surfaces.jpg').then(t=>{palette=t;t.userData.reusable=true;}),
    tex('summer/skies.jpg').then(t=>{skyline=t;}),
    ...buildings.map(async id=>{
      const path='assets/models/scene-'+id+'.glb';
      const {scene}=await new T.GLTFLoader().loadAsync(window.SUMMER_OBJECTS?.[path]||path);
      scene.traverse(o=>{
        if(!o.isMesh)return;
        o.userData.reusable=true;
        o.receiveShadow=true;o.castShadow=true;
        o.material.roughness=.88;
        o.material.side=T.DoubleSide;
        if(o.material.map)o.material.map.anisotropy=4;
      });
      base[id]=scene;
    })
  ]);
  const cream=0xffedcd, ink=0x283142, coral=0xc62f23, brass=0xe6ae4c;
  const breeze={value:0};
  let sprig,halo;
  const districtNames=['东街瓜行','河口鲜果','码头瓜铺'];
  function sky(i) {
    // The skyline is sampled like a distant sky dome and never substitutes for foreground meshes.
    const t=A.canvas(1960,1100,(c,w,h)=>{
      const img=skyline.image, ph=img.height/3;
      c.fillStyle=['#93bdc8','#ed9b73','#352d68'][i];c.fillRect(0,0,w,h);
      c.drawImage(img,1,i*ph+2,img.width-2,ph-4,0,0,w,452);
    });
    return t;
  }
  function tile(id,u=1,v=1,left=0,bottom=0) {
    const x=id%3,y=2-Math.floor(id/3);
    return [(x+.014+.972*left)/3,(y+.014+.972*bottom)/3,(x+.014+.972*u)/3,(y+.014+.972*v)/3];
  }
  function board(f,slot,x,y,z,w,h,col=0xffffff,uv=tile(slot),yaw=0) {
    const a=cos(yaw)*w*.5,b=-sin(yaw)*w*.5;
    f.quad([x-a,y-h*.5,z-b],[x+a,y-h*.5,z+b],[x+a,y+h*.5,z+b],[x-a,y+h*.5,z-b],col,uv);
  }
  function mat(options={}) {
    return new T.MeshLambertMaterial(Object.assign({vertexColors:true,side:T.DoubleSide},options));
  }
  function parcel(root,f,name,opts={},shade=true) {
    if(!f.size)return;
    const mesh=f.build(name,mat(opts));
    mesh.castShadow=shade;
    root.add(mesh);
    return mesh;
  }
  function stamp(root,name,x,y,z,w,h,bg,fg,angle=0,small='') {
    const tall=h>w;
    const t=A.canvas(tall?154:768,tall?600:170,(c,width,height)=>{
      c.fillStyle=bg;c.fillRect(0,0,width,height);
      c.fillStyle='#20162c33';c.fillRect(0,0,width,8);c.fillRect(0,height-11,width,11);
      c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(10,12,width-20,height-24);
      c.textBaseline='middle';c.textAlign='center';
      c.fillStyle=fg;
      c.font='900 '+(tall?92:small?92:108)+'px "Microsoft YaHei",sans-serif';
      c.shadowColor='#451b1470';c.shadowOffsetX=3;c.shadowOffsetY=4;
      if(tall) [...name].forEach((v,i)=>c.fillText(v,width*.5,(i+.5)*(height-42)/name.length+25));
      else {
        const label=name.length<5?name.split('').join('  '):name.split('').join(' ');
        c.fillText(label,width/2,small?69:90,width-56);
        if(small){
          c.font='bold 25px "Microsoft YaHei",sans-serif';c.shadowColor='transparent';
          c.fillText(small,width/2,134,width-60);
        }
      }
      const r=random(62);
      for(let i=0;i<490;i++) {
        c.fillStyle=r()<.5?'#453c351e':'#ffefcc31';
        c.fillRect(r()*width,r()*height,r()*5,r()*3);
      }
    });
    const m=A.panel(root,t,x,y,z,w,h,angle);
    m.name='Painted sign • '+name;
    return m;
  }
  function lantern(f,x,y,z,r) {
    const rings=[[-1,.48],[-.86,.74],[-.49,.92],[0,1],[.49,.92],[.86,.74],[1,.48]];
    f.grid(24,8,(u,t,j)=>{
      const a=u*tau,s=curve(rings,2*t-1)*r;
      f.vertex([x+s*sin(a),y+(t-.5)*2.28*r,z+s*cos(a)],j%2?0xe92c20:0xff4821,u,t,1.25-.62*abs(t-.5));
    },false,true);
    for(const side of [-1,1])f.loop(brass,x,y+side*r*.99,z,r*.70,r*.70,.043*r,16,1);
    f.line(0x774129,[x,y+1.06*r,z],[x,y+1.88*r,z],.016,5);
    f.line(0xedb544,[x,y-1.02*r,z],[x,y-1.66*r,z],r*.09,6);
    f.oval(0xf59f21,x,y-r*1.81,z,r*.12,r*.23,r*.12,6,4);
  }
  function fruit(f,x,y,z,r,kind=0,n=12) {
    if(kind!==0) {
      f.oval([0,0xff9b09,0xe4451b,0xb2c636][kind],x,y,z,r,r*.98,r,7,5);
      f.line(0x386826,[x,y+r*.88,z],[x+.015,y+r*1.14,z],r*.06,4);
      return;
    }
    // Stripes follow the polar form, with the characteristic irregular edges of a local melon.
    f.grid(n,7,(u,t,j)=>{
      const a=u*tau,b=(t-.5)*PI,d=cos(b);
      const k=a+.09*cos(b*9+a*4);
      f.vertex([x+r*sin(k)*d,y+r*sin(b)*1.045,z+r*cos(k)*d],
        j%3===1?0x185525:j%3===2?0x4f932a:0x9fce49,u,t,.67+.53*t);
    },false,true);
    f.line(0x365429,[x,y+r*.94,z],[x+.04,y+r*1.15,z],.008,4);
  }
  function crate(f,x,y,z,w,h,d) {
    f.box(0x6d3926,x,y+.04,z,w,.08,d);
    for(const sign of [-1,1]) {
      for(let k=0;k<3;k++) {
        const yy=y+(k+.52)*h/3;
        f.box(k===1?0xb56c38:0xd59253,x,yy,z+sign*d*.5,w,h*.275,.038);
        f.box(k===1?0xc98241:0xdf9d56,x+sign*w*.5,yy,z,.045,h*.276,d);
      }
      for(const s of [-1,1])f.box(0x9e6337,x+sign*(w/2-.046),y+h/2,z+s*(d/2-.044),.076,h+.015,.071);
    }
  }
  function flowerPot(f,x,y,z,r,seed) {
    const rnd=random(seed);
    f.grid(12,3,(u,v)=>f.vertex([x+sin(u*tau)*r*(.67+.33*v),y+r*v*1.42,z+cos(u*tau)*r*(.67+.33*v)],0xa45332),false,true);
    f.loop(0xd88659,x,y+1.38*r,z,r,r,.088*r,12,1);
    f.oval(0x49342b,x,y+1.29*r,z,r*.97,.13*r,r,9,4);
    for(let j=0;j<20;j++) {
      const a=rnd()*tau,h=1.6+rnd()*2,w=.42+rnd()*1.36;
      const p=(q,k)=>[x+sin(a)*w*r*q+cos(a)*k*r,y+r*(1.34+h*q-.91*q*q),z+cos(a)*w*r*q-sin(a)*k*r];
      f.quad(p(0,0),p(.5,.17),p(1,0),p(.5,-.17),[0x3e8f36,0x559d48,0x95bc44][j%3]);
    }
  }
  function canopy(f,x,y,z,w,depth,c,sections=14) {
    for(let k=0;k<sections;k++) {
      const col=k%2?0xffe8bf:c,xx=x-w/2+w*(k+.5)/sections;
      f.box(col,xx,y+.21,z-depth/2,w/sections+.005,.046,depth*1.02,0,Math.atan(.45/depth));
      f.grid(8,1,(s,t)=>{
        const lower=y-.197-.106*sqrt(max(0,1-(2*s-1)**2));
        f.vertex([xx+(s-.5)*w/sections,mix(lower,y+.019,t),z+.015],col,s,t,.82+t*.17);
      });
    }
    f.box(ink,x,y+.01,z,w+.11,.038,.072);
    for(const s of [-1,1]) {
      f.line(ink,[x+s*(w*.5-.05),y-.64,z-depth],[x+s*(w*.5-.05),y-.038,z-.03],.021);
    }
  }
  function upperFloor(f,texs,y,theme,slot,balcony) {
    board(texs,slot,0,y,-.02,8.3,2.92,0xfff7dd);
    for(const s of [-1,1])board(texs,slot,s*4.141,y,-2.14,4.3,2.9,0xf3e3ce,undefined,s*PI/2);
    f.box(0xffe1ac,0,y+1.401,.018,8.46,.125,.22);
    for(let j=-1;j<=1;j++) {
      const x=j*2.58;
      f.box(0x5d5050,x,y,.002,1.964,1.877,.12);
      f.box(0xc9b492,x,y,.068,1.845,1.771,.054);
      const uv=tile(8,.958,.958,.038,.038);
      board(texs,8,x,y,.103,1.73,1.67,theme===2?0xffd596:0xe8f9fc,uv);
      if(theme===2&&j%2===0)f.box(0xffcf6d,x,y+.02,.105,1.67,1.58,.027);
      f.box(cream,x,y,.154,.048,1.7,.056);
      f.box(cream,x,y+.382,.155,1.76,.044,.054);
      f.box(0xc6b297,x,y-1,.14,2.13,.153,.48);
      if(balcony) {
        f.box(0x989084,x,y-.965,.52,2.35,.18,1.18);
        f.box(0x303e42,x,y-.24,1.05,2.34,.046,.049);
        for(let k=0;k<12;k++)f.box(0x435455,x-1.135+k*.205,y-.613,1.05,.019,.739,.028);
        for(const side of [-1,1])f.box(0x303e42,x+side*1.14,y-.24,.56,.046,.048,1);
        if(j===0){
          flowerPot(f,x-.34,y-.875,.78,.166,477);
          flowerPot(f,x+.27,y-.875,.69,.191,575);
        } else {
          f.line(ink,[x-1,y+.39,.79],[x+1,y+.39,.79],.011,5);
          for(let k=-1;k<=1;k++) {
            f.box([0x65b4c9,cream,0xdf704a][k+1],x+k*.55,y-.01,.784,.43,.81,.07,k*.037,.025);
            f.box(0x745032,x+k*.55,y+.42,.794,.052,.14,.075);
          }
        }
      } else {
        for(let k=-4;k<=4;k++)f.box(0x48515a,x+.205*k,y,.22,.023,1.81,.027);
        f.box(0x444857,x,y-.24,.225,1.91,.03,.038);
      }
    }
    f.line(0x956246,[3.926,y-1.5,.17],[3.926,y+1.49,.17],.077,9);
    f.loop(0xe8d9bd,3.926,y-.63,.17,.08,.08,.014,10,1);
  }

  function breakfast(f,x) {
    const y=.925,z=1.321;
    // Glazed bowl with an inner rim, broth, pulled noodles, chives and half an egg.
    f.grid(25,7,(u,t)=>{
      const r=.067+.133*sqrt(t);
      f.vertex([x+sin(u*tau)*r,y+.146*t,z+cos(u*tau)*r],t>.81?0x285288:0xfff2d8);
    },false,true);
    f.loop(cream,x,1.069,z,.196,.196,.008,24,1);
    f.line(0x9d572a,[x,1.031,z],[x,1.05,z],.181,24);
    const r=random(Math.round(780+x*14));
    for(let j=0;j<11;j++) {
      const knots=Array.from({length:10},(_,k)=>{
        const a=.946*k+j*.617,w=.076+.035*sin(k*.82+j);
        return [x+w*sin(a),1.06+.012*sin(j+k*1.351),z+w*cos(a)];
      });
      f.tube(0xffca67,knots,.007,4);
      f.box(0x397542,x+(r()-.5)*.237,1.076,z+(r()-.5)*.166,.028,.014,.012,r()*.634);
    }
    f.oval(0xffefdd,x+.082,1.084,z+.039,.059,.022,.068);
    f.oval(0xff9021,x+.082,1.102,z+.039,.036,.011,.043);
    for(const s of [-1,1]) {
      f.line(0x9a3c20,[x-.006,1.063,z-.01],[x-.22+s*.026,1.348,z-.056],.007,7);
      f.line(0xbba584,[x-.163+s*.019,1.276,z-.046],[x-.182+s*.022,1.296,z-.049],.008,7);
    }
    const b=x+.445;
    f.line(0xa83917,[b,.927,z],[b,1.088,z],.062,14);
    f.oval(0xb43118,b,1.079,z,.062,.043,.061);
    f.line(coral,[b,1.103,z],[b,1.15,z],.023,9);
    f.line(cream,[b,1.139,z],[b,1.153,z],.029,9);
    f.line(cream,[b,.974,z],[b,1.039,z],.064,14);
    f.box(coral,b,1.006,z+.065,.044,.041,.009);
    const tea=x-.21;
    f.line(0xc1bb97,[tea,.92,z-.147],[tea,1.018,z-.147],.052,12);
    f.loop(0x7c866e,tea,1.016,z-.147,.05,.05,.003,12,1);
    f.line(0xae6333,[tea,1.02,z-.147],[tea,1.026,z-.147],.044,12);
  }
  function repairBench(g,f) {
    const rubber=0x28282f,rust=0xb54722,alum=0x838893;
    // Spare tyres, a floor pump with hose, pedal spanner and open tool chest.
    for(let j=0;j<4;j++) {
      const y=.154+.132*j,x=-2.006+.029*sin(j),z=.993+.042*cos(j*3);
      f.loop(rubber,x,y,z,.42,.42,.073,28,1);
      for(const t of [-1,1])f.loop(0x453c37,x,y+.042*t,z,.474,.474,.011,25,1);
    }
    f.box(ink,-1.129,.137,1.235,.412,.079,.184);
    f.line(0x617f70,[-1.129,.153,1.233],[-1.129,.855,1.233],.055,14);
    f.line(alum,[-1.129,.839,1.233],[-1.129,1.145,1.233],.021,10);
    f.line(rubber,[-1.338,1.161,1.233],[-.92,1.161,1.233],.033,9);
    f.tube(rubber,[[-1.18,.213,1.21],[-1.312,.217,1.182],[-1.383,.62,1.143],
      [-1.322,.887,1.195],[-1.196,.933,1.25],[-1.077,.866,1.32],[-1.014,.641,1.329]],.016,6);
    f.box(rust,1.573,.229,1.406,.791,.281,.433);
    f.box(0x75302a,1.573,.372,1.406,.735,.015,.386);
    f.box(rust,1.573,.534,1.206,.791,.405,.055,0,-.16);
    for(let j=0;j<9;j++){
      const x=1.256+.079*j;
      f.box(j%3?alum:ink,x,.398,1.433,.045,.034,.274,0,0,-.223);
      f.loop(alum,x-.024,.399,1.549,.031,.034,.009,8,1);
    }
    for(const s of [-1,1])f.box(brass,1.573+s*.273,.294,1.63,.088,.096,.027);
    f.box(0x874227,3.348,.771,1.315,.827,1.387,.109,-.043);
    for(const s of [-1,1])f.box(0x55271c,3.348+s*.273,.729,1.108,.049,1.327,.051,0,.302);
    stamp(g,'打气补胎',3.348,.81,1.392,.71,1.23,'#264538','#ffebbd');
    f.line(0x785139,[-3.87,4.96,1.088],[-3.87,6.977,1.088],.046,7);
    f.box(0xa64129,-3.87,5.511,1.149,.11,1.968,1.07);
    for(const s of [-1,1])stamp(g,'修车',-3.799+(s-1)*.071,5.511,1.149,.955,1.871,'#a83724','#fff3cf',s*PI/2);
    f.line(0x55392b,[-3.87,6.831,0],[-3.87,6.831,1.758],.051);
    f.line(0x55392b,[-3.87,5.776,-.5],[-3.87,6.831,.814],.049);
    f.line(0x55392b,[-3.87,5.671,-.241],[-3.87,6.916,-.182],.066);
  }

  function shop(theme,id,vendor=false) {
    const g=group(), f=new Form(), t=new Form(),lit=new Form(),r=random(133+id*23);
    const rows=[1,2,2,1,3,1,2,2][id], slot=[2,1,0,2,0,1,1,2][id],height=3.86+rows*2.86;
    const names=[districtNames[theme],'大碗面馆','钟表修理','冰镇汽水','春风照相','街口小卖部','大众理发','东升粮油'];
    const trim=[0x198376,0xd34928,0x275795,0xd2462c,0x118486,0x9f2529,0x166385,0xb64625][id];
    const label=['#11604c','#bc2a16','#133d6f','#c1211e','#126871','#8b2618','#1a527a','#912f19'][id];
    g.name=names[id];
    // Recessed shop front, transom bars, glass leaves, patterned display shelving.
    f.box(0x967969,0,height*.5-.25,-2.67,8.25,height+.5,3.00);
    f.box(0x3f3431,0,1.42,-1.115,7.32,2.92,.16);
    f.box(0x948371,0,.07,-.32,8.24,.16,2.23);
    f.box(0xccb69a,0,.201,-.56,7.73,.108,1.64);
    for(const s of [-1,1]) {
      const x=s*3.79;
      f.box(0xb7a077,x,1.73,-.51,.72,4.03,1.11);
      board(t,slot,x,2.07,.057,.72,2.92,cream,tile(slot,.24,.97,.04,.03));
      board(t,1,x,.42,.062,.72,.74,0xffffff,tile(1,.5,.52));
      board(t,slot,s*4.16,1.93,-2.12,4.34,3.88,0xf8dcc9,undefined,s*PI/2);
      f.box(0xdcc096,x,2.93,.115,.97,.16,.29);
      f.box(0xe4c49d,x,.944,.122,.87,.088,.26);
    }
    for(let i=0;i<7;i++) {
      const x=-2.96+.985*i;
      if(i!==3) {
        f.box(0x5d4636,x,1.45,-.91,.954,2.37,.18);
        if((id===3||id===5||id===7) && i%2) {
          for(let n=0;n<4;n++) {
            const y=.63+.47*n;
            f.box(0xd09857,x,y,-.665,.985,.041,.36);
            for(let k=0;k<4;k++) {
              const xx=x+(k-1.5)*.206;
              f.box([0x4d8361,0x9f2a16,0xf0b647,cream][(n+k)%4],xx,y+.174,-.61,.155,.293,.133);
              f.box(cream,xx,y+.17,-.537,.117,.085,.022);
            }
          }
        }else{
          board(t,8,x,1.683,-.766,.93,1.8,0xffedd4,tile(8,.68,.99,.21,.014));
          f.box(trim,x,.5,-.77,.935,.449,.09);
          f.box(0x8e806a,x,2.03,-.73,.994,.044,.06);
        }
      }
      f.box(0x745645,x+.49,1.55,-.69,.067,2.72,.082);
      f.box(0x284342,x,2.828,-.639,.94,.31,.06);
    }
    f.box(0x453b35,0,3.516,-.28,8.35,1.21,.76);
    f.box(trim,0,3.56,.14,8.18,.99,.15);
    const sub=['香甜 · 多汁 · 包熟','手擀面 · 卤蛋 · 凉菜','修表　配钥匙','冰棍 · 酸梅汤','证件照　彩色冲印','烟酒 · 糖茶','剪发 · 烫发','米面　食用油'][id];
    stamp(g,names[id],0,3.57,.23,6.41,1.12,label,'#fff2c4',0,sub);
    for(let j=0;j<rows;j++)upperFloor(f,t,5.49+j*2.87,theme,slot,(j+id)%3===0||id===1&&j===1);
    f.box(0x4c4750,0,height+.276,-1.88,8.79,.216,5.11);
    f.box(0xd8bfa2,0,height+.116,.494,8.67,.132,.215);
    if(id%2) {
      f.box(0x48576a,0,height+.85,-1.06,8.82,.21,3.41,0,.32);
      for(let k=0;k<38;k++)f.box(0x394457,(k-18.5)*.23,height+.963,-1.04,.074,.092,3.37,0,.32);
      f.box(0x37475d,0,height+.863,-3.522,8.82,.21,1.984,0,-.552);
      for(let k=0;k<38;k++)f.box(0x354357,(k-18.5)*.23,height+.963,-3.54,.074,.092,1.974,0,-.552);
      f.line(0x253747,[-4.51,height+1.448,-2.657],[4.51,height+1.448,-2.657],.115,9);
      for(const s of [-1,1]){
        const x=4.134*s;
        f.quad([x,height+.325,-4.21],[x,height+.35,.297],[x,height+1.359,-2.643],[x,height+1.36,-2.659],0x80584a);
      }
    } else {
      f.box(0xe7d0a5,-1.46,height+.823,-1.74,3.02,1.04,1.71);
      f.box(ink,2.48,height+.89,-1.63,.064,2.73,.064);
      for(let k=0;k<4;k++)f.box(ink,2.48,height+1.58+k*.18,-1.63,2.11-k*.35,.037,.046);
    }
    // Outdoor condenser, louvres, coax and water drain.
    f.box(0xddd1b9,2.08,4.462,.418,1.23,.74,.512);
    for(let j=0;j<13;j++)f.box(0x7a7166,2.35,4.15+j*.05,.681,.58,.02,.036);
    f.loop(0x73695e,1.821,4.48,.685,.274,.274,.031,18);
    for(let k=0;k<5;k++)f.loop(0x928777,1.821,4.48,.69,.05+k*.046,.05+k*.046,.009,16);
    f.tube(0xe8d5be,[[2.7,4.5,.58],[3.18,4.21,.45],[3.46,4.31,.28],[3.53,4.92,.16],[3.53,5.03,.04]],.023);
    if(vendor)f.box(0x726858,0,2.925,-.51,7.33,.061,1.59);
    else if(id!==2&&id!==6)canopy(f,0,2.705,2,7.32,2.19,trim,18);
    else {
      f.box(0x68777a,0,2.76,.35,7.43,.135,1.5);
      for(let j=-2;j<=2;j++)f.box(0xd3d6bf,j*1.63,2.70,.412,.063,.18,1.54);
      board(t,6,-1.92,1.524,.021,2.85,2.36,0xb9c6c4);
      f.box(0x363e41,-1.92,.346,.06,2.95,.065,.076);
    }
    for(const s of [-1,1])lantern(lit,s*3.045,2.047,1.772,.283);
    if(id%2===0) {
      f.box(ink,-3.73,4.53,1.01,.093,.084,2.22);
      f.box(trim,-3.72,3.39,1.58,.192,2.14,.96);
      const short=['鲜果','','钟表','','照相','','理发'][id];
      for(const s of [-1,1])stamp(g,short,-3.72+.107*s,3.39,1.58,.841,2.03,label,'#ffebbc',s*PI/2);
    }
    // Per-shop inventory, varied in depth so the view down the street has parallax.
    if(vendor) {
      const stall=SummerMarket.stall();
      stall.position.set(0,.065,1.171);
      g.add(stall);
      for(const side of [-1,1])crate(f,side*2.953,.069,.939,.854,.444,.619);
    } else if(id===0 || id===7) {
      for(const side of [-1,1]) {
        const x=side*1.71;
        f.box(0x855033,x,.546,1.20,2.77,.844,1.16);
        board(t,3,x,.554,1.795,2.723,.792,0xe9c29c);
        for(let j=-1;j<=1;j++) {
          const xx=x+j*.884;
          crate(f,xx,.94,1.26,.823,.218,.97);
          const kind=(j+(side===-1?1:3)+id)%4;
          for(let a=-1;a<=1;a++)for(let v=0;v<3;v++)
            fruit(f,xx+a*.255,1.16+(v%2)*.072,1.01+.256*v,.122,kind);
        }
      }
      crate(f,0,.109,1.73,1.35,.495,.736);
      crate(f,-.067,.63,1.7,1.3,.434,.71);
      for(let j=-1;j<=1;j++)fruit(f,j*.38,1.16,1.71,.194,0,18);
    } else if(id===1) {
      const table=new Form();
      f.box(0xa39787,0,.014,.93,7.129,.193,2.811);
      for(let j=-1;j<=1;j++) {
        const x=j*2.15;
        f.box(0xba6430,x,.872,1.29,1.27,.094,.824);
        f.box(0x834222,x,.75,1.29,1.17,.151,.746);
        t.quad([x-.63,.921,1.695],[x+.63,.921,1.695],[x+.63,.921,.881],[x-.63,.921,.881],
          0xcf874b,tile(3,.89,.524));
        for(const s of [-1,1]) {
          f.box(0xd97838,x+.394*s,.559,1.998,.426,.074,.415);
          f.box(0x8a4525,x+.394*s,.489,1.998,.334,.094,.326);
          for(const d of [-1,1]){
            f.box(0x784632,x+s*.517,.449,1.29+d*.315,.094,.686,.089);
            for(const n of [-1,1])f.box(0x6f4128,x+.394*s+.156*n,.315,1.998+.152*d,.055,.433,.055,.079*n);
            f.box(0x925435,x+.394*s,.241,1.998+.152*d,.346,.043,.04);
          }
        }
        breakfast(table,x-.104);
      }
      parcel(g,table,'面、卤蛋与调料').userData.near=28;
      f.box(0x673f34,3.311,1.13,.109,.753,1.383,.088);
      stamp(g,'手擀面',3.311,1.13,.163,.696,1.296,'#265045','#ffefd0');
      for(let j=0;j<3;j++){
        const y=2.14+j*2.81;
        board(t,1,0,y,-4.179,8.29,2.916,0xb19a84,undefined,PI);
        for(const x of [-2.034,1.826]) {
          f.box(0x665044,x,y,-4.191,2.234,1.71,.182);
          board(t,8,x,y,-4.29,2.106,1.555,0xdccab2,undefined,PI);
          f.box(0x91735f,x,y-.908,-4.35,2.391,.137,.306);
        }
      }
      f.line(0x6a5340,[-3.587,.053,-4.284],[-3.587,9.89,-4.284],.082,8);
    } else {
      f.box(0xf0ddb3,-2.036,.82,1.013,1.83,1.403,.912);
      f.box(trim,-2.036,1.536,1.013,1.919,.138,.97);
      stamp(g,id===3?'冰镇汽水':names[id],-2.03,.942,1.488,1.68,.447,label,'#fff0b9');
      crate(f,2.68,.122,1.51,1.02,.536,.793);
      crate(f,2.717,.678,1.52,.93,.48,.74);
      flowerPot(f,1.643,.125,1.384,.216,id+15);
    }
    if(r()>.35)flowerPot(f,3.648,.123,1.25,.34,id+207);
    parcel(g,f,'Built facade • '+names[id]);
    parcel(g,t,'Tiled masonry and shop glazing',{map:palette});
    parcel(g,lit,'Silk lanterns',{emissive:rgb(theme===2?0xe43008:0x421401)},false);
    return g;
  }

  // Older buildings are left in their native coordinates and only aligned at the facade.
  function laneHouse(theme,id) {
    const key=buildings[id],g=group(),home=base[key].clone(),f=new Form();
    const scale=[1.40,1.44,1.34,1.46,1.4][id];
    home.scale.setScalar(scale);
    home.position.set(0,.05,-[2.61,2.37,2.38,2.72,2.12][id]);
    g.add(home);
    g.name=['沿街小楼','补胎铺','老百货','筒子楼','四合院'][id];
    f.box(0xa39584,0,-.24,-.62,8.3,.61,5.54);
    const floor=new Form();
    for(let j=0;j<3;j++) {
      const x=-4.15+j*2.766;
      floor.quad([x,.069,2.14],[x+2.767,.069,2.14],[x+2.767,.069,-.162],[x,.069,-.162],0xe6d6c5,tile(5));
    }
    parcel(g,floor,'Paving in front of the shop',{map:palette},false);
    if(id===1)repairBench(g,f);
    if(id===0||id===4) {
      const stall=base.stall.clone();
      stall.scale.setScalar(1.15);
      stall.position.set(id===4?2.08:-1.56,.07,1.132);
      stall.rotation.y=id===4?-.064:.047;
      g.add(stall);
      const xx=id===4?-2.2:2.3;
      crate(f,xx,.067,1.281,1.05,.45,.725);
      for(let n=-1;n<=1;n++)fruit(f,xx+.324*n,.544,1.28,.15,0,18);
      flowerPot(f,xx*.62,.064,1.286,.28,id+14);
    } else {
      flowerPot(f,-3.475,.082,1.397,.324,id+19);
      flowerPot(f,-2.927,.082,1.516,.22,id+121);
    }
    if(theme===2 || id!==1) {
      for(const j of [-1,1])lantern(f,3.711*j,2.545,.534,.289);
    }
    parcel(g,f,'Pavement stalls');
    return g;
  }

  // A forked twig with curved leaves and veins, cut out on each canopy card.
  // It is sampled in all three seasons with the colours of the parent tree.
  function leafTexture(){
    if(sprig)return sprig;
    sprig=A.canvas(256,256,(c,w,h)=>{
      c.lineCap='round';
      c.strokeStyle='#887f68';c.lineWidth=5;
      c.beginPath();c.moveTo(4,146);c.bezierCurveTo(57,158,131,78,215,141);c.stroke();
      for(const [x,y,a,l,b] of [[23,143,-1.27,89,23],[49,138,.957,111,21],
        [69,129,-1.118,112,26],[104,116,1.343,103,21],[117,116,-.727,111,25],
        [156,118,.9,124,24],[179,126,-.52,79,19],[197,131,.31,62,18]]){
        c.save();c.translate(x,y);c.rotate(a);
        const ramp=c.createLinearGradient(0,-b,l,b);
        ramp.addColorStop(0,'#afafa0');ramp.addColorStop(.84,'#fffef7');
        c.fillStyle=ramp;
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(l*.19,-b*.99,l*.50,-b*1.52,l,-b*.18);
        c.bezierCurveTo(l*.7,b*.45,l*.36,b*1.23,0,0);c.fill();
        c.strokeStyle='#e8e9d9';c.lineWidth=1.95;
        c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(l*.49,-.22*b,l*.919,-.19*b);c.stroke();
        for(let j=1;j<5;j++){
          c.lineWidth=.8;c.beginPath();
          c.moveTo(l*j*.129,-b*.143);c.lineTo(l*(j*.129+.22),-b*(.68-j*.029));c.stroke();
        }
        c.restore();
      }
    });
    sprig.userData.reusable=true;
    return sprig;
  }
  function lightSpill(g,areas) {
    if(!halo) {
      halo=A.canvas(96,96,c=>{
        const grad=c.createRadialGradient(48,48,0,48,48,48);
        for(const [p,k] of [[0,1],[.194,.695],[.48,.226],[.73,.061],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+k+')');
        c.fillStyle=grad;c.fillRect(0,0,96,96);
      });
      halo.userData.reusable=true;
    }
    const f=new Form();
    for(const [x,y,z,r,c,floor=false] of areas){
      const q=(i,j)=>floor?[x+i*r,y,z-j*r*1.276]:[x+i*r,y+r*j,z];
      f.quad(q(-1,-1),q(1,-1),q(1,1),q(-1,1),c);
    }
    const mesh=f.build('Lamp spill',new T.MeshBasicMaterial({
      map:halo,transparent:true,vertexColors:true,blending:T.AdditiveBlending,
      depthWrite:false,fog:false,opacity:.51
    }));
    mesh.castShadow=mesh.receiveShadow=false;mesh.userData.near=45;
    g.add(mesh);
  }
  // A continuous trunk supports several crown layers. Small leaves on the outer hull
  // make a broken silhouette at street level. They are culled together in the distance.
  function tree(theme,id) {
    const g=group(),f=new Form(),leaves=new Form(),rnd=random(107+id*226);
    const shade=[[0x29553b,0x438439,0x689d38,0x87b743,0xb5c951],
      [0x77412e,0xaf4820,0xe76b1c,0xff9823,0xffca3c],
      [0x162f44,0x224e4a,0x3a7971,0x51a288,0x99b567]][theme];
    g.name=['香樟','栾树','梧桐'][id];
    const wood=0x695347, trunk=[[0,0,0],[.044,.33,.066],[.061,1.21,.05],[-.038,2.47,.075],[0,3.35,0],[.247,4.16,.279],[.085,5.03,.36]];
    f.tube(wood,trunk,(t,i)=>[.294,.227,.192,.152,.124,.091,.021][i],12);
    f.tube(0xe1d8b7,trunk.slice(0,3),(t,i)=>[.307,.236,.199][i],12);
    f.tube(0xad2e22,[[.059,1.16,.052],[.061,1.214,.05]],.205,12);
    f.box(0x535147,0,.119,0,1.139,.041,1.139);
    for(let k=-6;k<=6;k++) {
      for(const a of [-1,1])f.box(0x2d3138,k*.08,.142,.345*a,.035,.01,.355);
    }
    for(let n=0;n<7;n++){
      const a=tau*n/7+.33*rnd(),h=3.82+.82*rnd(),b=1.22+.758*rnd();
      const v=(s,y,t=0)=>[b*s*sin(a)+t*cos(a),y,b*s*cos(a)-t*sin(a)];
      f.tube(wood,[v(0,2.38+.92*rnd()),v(.36,3.325,.105),v(.64,h-.32,-.06),v(1,h+.166)],t=>mix(.127,.026,t),7);
      for(const s of [-1,1]){
        const q=v(.686+.273*rnd(),h+.49*rnd(),s*(.44+.24*rnd()));
        f.tube(0x644938,[v(.573,h-.39,-.039),v(.709,h-.22,s*.39),q],t=>mix(.068,.014,t),6);
        crown(q,.76+rnd()*.42,1);
      }
    }
    for(let j=0;j<5;j++)crown([sin(j*1.268)*.834,5.22+rnd()*.708,cos(j*1.268)*.842],1.35,2);
    function crown([x,y,z],r,n) {
      const width=r*(.86+rnd()*.28),h=r*(.65+.21*rnd());
      f.grid(10,6,(s,t)=>{
        const a=s*tau,b=(t-.5)*PI, l=cos(b)*(.676+.098*sin(5*a+3*b)+rnd()*.13);
        f.vertex([x+r*sin(a)*l,y+h*sin(b)*.81,z+width*cos(a)*l],shade[n-1+Math.round(t*1.18)],s,t,.82+.36*rnd());
      },false,true);
      for(let k=0;k<102;k++) {
        const a=tau*rnd(),b=Math.asin(rnd()*2-1),d=.668+.482*rnd();
        const xx=x+sin(a)*cos(b)*r*d, yy=y+sin(b)*h*d,zz=z+cos(a)*cos(b)*width*d;
        const w=.121+.104*rnd(),u=a+.88*(rnd()-.5),v=-.778+1.389*rnd(),tilt=u*2.82+v;
        const p=(q,i)=>[xx+(q*sin(u)+i*cos(u)*cos(tilt))*w,yy+(q*v+i*sin(tilt))*w,zz+(q*cos(u)-i*sin(u)*cos(tilt))*w];
        const col=shade[clamp(n+Math.round(1.15*sin(b)+1.83*rnd()),0,4)];
        leaves.quad(p(-1.89,-1.46),p(2.108,-1.46),p(2.108,1.46),p(-1.89,1.46),col,undefined,.86+.56*rnd());
      }
    }
    parcel(g,f,'Trunk and layered crown');
    const twigs=parcel(g,leaves,'Outer leaves',{map:leafTexture(),alphaTest:.418},false);
    twigs.userData.near=39;
    twigs.material.onBeforeCompile=shader=>{
      shader.uniforms.windTime=breeze;
      shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=windTime*1.713+modelMatrix[3].z+position.y;
        transformed.x+=.058*sin(phase+position.z*1.25)*(.317+uv.x);
        transformed.y+=.031*cos(phase*1.87+position.x)*uv.x;
      `);
    };
    return g;
  }

  function festoon(theme,id) {
    const g=group(),f=new Form(),light=new Form(),n=id||theme===2?8:15,halos=[];
    const point=t=>[-4.65+9.3*t,6.66-.76*sin(PI*t),.18*sin(t*tau)];
    const line=Array.from({length:25},(_,i)=>point(i/24));
    f.tube(0x413d3b,line,.024,6);
    for(let k=0;k<n;k++) {
      const [x,y,z]=point((k+.5)/n);
      if(id||theme===2) {
        lantern(light,x,y-.552,z,.302);
        if(theme===2)halos.push([x,y-.552,z+.302,1.142,0xff8123]);
        f.line(ink,[x,y,z],[x,y-.37,z],.021,6);
      }else{
        const col=[0xc63220,0xeaa72c,0x108783,0xf05f23,cream][k%5];
        f.quad([x-.263,y,z],[x+.061,y-.594,z+.16],[x+.073,y-.594,z+.161],[x+.278,y,z+.026],col);
      }
    }
    if(halos.length)lightSpill(g,halos);
    parcel(g,f,'Cord and pennants',{},false);
    parcel(g,light,'Festival lights',{emissive:rgb(theme===2?0xeb2f09:0x5a220a)},false);
    return g;
  }
  function pole(theme,side) {
    const g=group(),f=new Form(),light=new Form(),grey=0x6c6969;
    f.tube(0x9a9588,[[0,0,0],[0,8.08,0]],v=>.127-.052*v,12);
    for(const y of [.34,.59,3.92,5.04,7.11,7.43]) f.line(0x565558,[0,y-.042,0],[0,y+.017,0],.145-y*.006,8);
    for(let k=0;k<6;k++)f.line(k%2?brass:ink,[0,.59+k*.143,0],[0,.726+k*.143,0],.148,8);
    f.box(grey,0,7.705,0,1.87,.083,.085);
    for(const x of [-.72,0,.72]) {
      f.line(ink,[x,7.69,0],[x,8.07,0],.038);
      for(let n=0;n<3;n++)f.line(cream,[x,7.76+n*.085,0],[x,7.808+n*.085,0],.099,8);
    }
    const sign=-side;
    f.tube(grey,[[0,4.99,0],[.36*sign,5.51,0],[.71*sign,5.706,0],[1.679*sign,5.82,0]],.044);
    f.line(grey,[0,5.8,0],[1.151*sign,5.761,0],.026,6);
    f.oval(0x4a5063,1.68*sign,5.765,0,.485,.146,.227);
    light.oval(0xffedca,1.68*sign,5.711,0,.44,.155,.20);
    f.box(0x3f665c,.027,2.179,.146,.436,.639,.124);
    f.box(0xdad2be,.027,2.171,.211,.378,.557,.021);
    for(let k=0;k<6;k++)f.box(grey,0,2.06+k*.045,.229,.243,.015,.01);
    f.tube(ink,[[.118,2.45,.15],[.18,2.826,.126],[.09,3.344,0],[.087,7.68,.02]],.018,5);
    parcel(g,f,'Utility pole and insulators');
    parcel(g,light,'Streetlamp',{emissive:rgb(theme===2?0xffbd4f:0x643717)},false);
    if(theme===2)lightSpill(g,[[1.68*sign,5.71,.232,1.447,0xffca68],[2.32*sign,.093,0,2.894,0xc7662d,true]]);
    return g;
  }

  // Collapse the detailed neighbourhood cast to two draws each. Leave the head
  // on its own pivot so that a shopper can actually follow the chase with her eyes.
  const residents=new Map(),fabricSamples=new WeakMap();
  function resident(kind) {
    if(residents.has(kind))return residents.get(kind).clone();
    const original=kind==='aunt'?StreetPedestrian.create():StreetPedestrian.createPasserby(kind);
    const g=group(),body=new Form(),head=new Form();
    const {leftArm,rightArm,arms}=original.userData;
    const armL=leftArm||arms[0],armR=rightArm||arms[1];
    armL.rotation.z=-.115;armR.rotation.z=.093;
    armL.rotation.x=kind==='mechanic'?-.8:kind==='commuter'?-.391:-.126;
    original.updateMatrixWorld(true);
    const skull=original.userData.head,pivot=skull.getWorldPosition(V());
    const v=V(),tint=new T.Color();
    function swatch(tex) {
      if(!fabricSamples.has(tex)){
        const c=tex.image;
        fabricSamples.set(tex,c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height));
      }
      return fabricSamples.get(tex);
    }
    function bake(o,top=false) {
      top=top||o===skull;
      for(const child of o.children)bake(child,top);
      if(!o.isMesh||o.material.transparent)return;
      const f=top?head:body,geo=o.geometry,attrs=geo.attributes;
      const {position:p,color:c,uv}=attrs,baseIndex=f.size,mat=o.material;
      const fabric=mat.map && uv?swatch(mat.map):null;
      function vertex(i){
        v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
        if(top)v.sub(pivot);
        if(c)tint.fromBufferAttribute(c,i);else tint.copy(mat.color);
        if(fabric){
          const u=Math.floor(uv.getX(i)*fabric.width),vv=Math.floor((1-uv.getY(i))*fabric.height);
          const j=4*(clamp(u,0,fabric.width-1)+clamp(vv,0,fabric.height-1)*fabric.width);
          tint.setRGB(fabric.data[j]/255,fabric.data[j+1]/255,fabric.data[j+2]/255);
        }
        f.vertex(v,tint.convertSRGBToLinear());
      }
      // Decimate only regular legacy grids, never arbitrary imported geometry.
      if(geo.type==='SphereGeometry'||geo.type==='BufferGeometry'&&uv&&p.count>60&&geo.index) {
        const cols=geo.parameters?geo.parameters.widthSegments+1:geo.index.getX(2),rows=p.count/cols;
        if(cols>1&&rows>1&&Number.isInteger(rows)){
          const nx=Math.min(cols-1,geo.parameters?8:18),ny=Math.min(rows-1,geo.parameters?5:22);
          f.grid(nx,ny,(s,t)=>vertex(Math.round(s*(cols-1))+cols*Math.round(t*(rows-1))),false,true);
          return;
        }
      }
      for(let i=0;i<p.count;i++)vertex(i);
      for(let i=0;i<(geo.index?geo.index.count:p.count);i++)f.index.push(baseIndex+(geo.index?geo.index.getX(i):i));
    }
    bake(original);
    g.name=original.name;
    const suit=parcel(g,body,'服装与随身物件'),face=parcel(g,head,'行人回头');
    face.position.copy(pivot);
    suit.userData.reusable=face.userData.reusable=true;
    residents.set(kind,g);
    return g.clone();
  }
  function ferry(theme) {
    const g=group(),f=new Form(),light=new Form(),t=new Form();
    g.name='江面渡轮';
    const enamel=0xe2d3ad,blue=0x23617a,red=0xca4230,grey=0x464652;
    // Width, sheer and freeboard all vary from transom to bow.
    const profile=[[-1,.026,.74],[-.77,.804,.185],[-.46,1,.035],[0,1,0],[.8,.978,.122],[1,.801,.22]];
    const beam=z=>curve(profile,z),bow=z=>curve(profile,z,2);
    for(const s of [-1,1]) {
      f.grid(34,9,(u,t,j,k)=>{
        const q=u*2-1;
        f.vertex([s*beam(q)*(1.78+.729*t),t*2.16-.275+bow(q)*t,q*7.7],k<3?red:k===7?enamel:blue,u,t);
      },s>0);
      const rail=[];
      for(let j=0;j<=26;j++) {
        const q=j/13-1,x=s*beam(q)*2.463,y=1.87+bow(q),z=q*7.7;
        for(const r of [0,.5])rail.push([x,y+.896*r,z]);
        f.line(cream,[x,y,z],[x,y+.98,z],.028,6);
        if(j%4===0 && j!==0) {
          f.loop(ink,x+s*.158,y-.417,z,.484,.484,.14,16,2);
          f.line(cream,[x,y+.438,z],[x+s*.154,y-.228,z],.032,6);
        }
        if(j%2===0&&j>4&&j<24)f.oval(0x122f41,x*.985,.946,z,.096,.223,.223);
      }
      for(const step of [0,1]) {
        const row=rail.filter((_,k)=>k%2===step);
        f.tube(cream,row.map(([x,y,z])=>[x,y+.462,z]),.032,5);
      }
    }
    for(const end of [-1,1]) {
      f.grid(6,10,(s,v)=>{
        const w=beam(end)*(1.78+.729*v);
        f.vertex([(s*2-1)*w,v*2.16-.275+bow(end)*v,end*7.7],v<.333?red:blue);
      },end<0);
    }
    f.grid(2,30,(s,t)=>{
      const q=t*2-1;f.vertex([(s-.5)*4.957*beam(q),1.88+bow(q),q*7.7],0x86765f);
    },true);
    for(const y of [2.531,3.001])f.line(cream,[-2.003,y,7.701],[2.003,y,7.701],.036,6);
    for(let j=-3;j<=3;j++)f.line(cream,[j*.565,2.076,7.7],[j*.565,3.001,7.7],.029,6);
    f.box(cream,0,1.573,7.715,3.696,.218,.057);
    f.box(enamel,0,3.01,.665,3.774,2.28,9.92);
    f.box(blue,0,4.204,.66,4.63,.234,10.98);
    f.box(enamel,0,5.035,-1.36,3.34,1.62,5.157);
    f.box(0xe4b054,0,5.935,-1.36,3.838,.212,5.72);
    for(const s of [-1,1]) {
      for(let j=0;j<9;j++){
        f.box(blue,1.898*s,3.171,j*1.055-3.586,.064,1.268,.908);
        light.box(0x436479,1.938*s,3.181,j*1.055-3.586,.058,1.107,.768);
      }
      for(let j=0;j<5;j++)light.box(0x394a5b,1.682*s,5.137,j*-1.01+.695,.064,.979,.852);
      for(let k=0;k<3;k++)light.box(0x394a5b,1.003*(k-1),5.108,-1.36+2.576*s,.915,1.062,.087);
      for(const z of [-2.52,-.147]) {
        f.loop(coral,s*2.338,4.668,z,.381,.381,.094,22,2);
        for(const k of [-1,1])f.box(cream,s*2.338,4.668+k*.381,z,.203,.205,.118);
      }
    }
    f.line(ink,[0,4.336,3],[0,6.85,3],.553,18);
    f.line(red,[0,5.384,3],[0,6.268,3],.563,18);
    f.line(cream,[0,6.277,3],[0,6.428,3],.567,18);
    f.line(cream,[0,5.89,-3.31],[0,8.617,-3.31],.069);
    f.line(ink,[-1.39,7.72,-3.31],[1.39,7.72,-3.31],.047);
    f.grid(8,3,(u,v)=>f.vertex([.137*sin(u*7.44),7.707+v*.788-.195*u,u*1.71-3.31],coral));
    for(const z of [-6.84,6.51]) {
      f.line(grey,[0,8.54,-3.31],[0,3,z],.016,5);
      for(let k=1;k<10;k++) {
        const y=8.54-.554*k,zz=mix(-3.31,z,k/10);
        light.oval(0xffba46,0,y-.074,zz,.096,.109,.096,7,4);
      }
    }
    board(t,7,0,3.213,5.644,3.52,1.34);
    stamp(g,theme===2?'末班渡轮':'东江客渡',0,3.195,5.662,3.40,1.141,'#963328','#ffe096');
    parcel(g,f,'Painted steel hull and cabins');
    parcel(g,light,'Deck lights and windows',{emissive:rgb(theme===2?0xff9932:0x734330)},false);
    parcel(g,t,'Paint weathering',{map:palette},false);
    return g;
  }

  function chevron(f,x,y,z,r,dir) {
    const p=(a,b)=>[x+a*r,y+dir*b*r,z];
    for(const s of [-1,1]) {
      f.quad(p(s*.567,-.245),p(0,.324),p(0,.017),p(s*.567,-.55),0xfff9dc);
    }
  }
  function hazard(f,x,y,z,w,h) {
    f.box(ink,x,y,z,w,h,.064);
    const n=Math.floor(w/.471);
    for(let k=0;k<n;k++) {
      const xx=x+w*((k+.49)/n-.5),r=w/n*.214;
      f.quad([xx-r-.035,y-h/2,z+.038],[xx+r-.035,y-h/2,z+.038],
        [xx+r+.035,y+h/2,z+.038],[xx-r+.035,y+h/2,z+.038],0xffc223);
    }
  }
  function jump(full) {
    const g=group(),f=new Form(),mark=new Form(),t=new Form(),w=full?6.52:1.84,n=full?3:1;
    g.name=full?'连排货箱':'木箱';
    const pw=w/n;
    for(let i=0;i<n;i++) {
      const x=w*((i+.5)/n-.5);
      crate(f,x,.025,0,pw-.071,.936,.87);
      f.box(0x824122,x,.539,0,pw-.108,.794,.764);
      board(t,3,x,.521,.469,pw-.095,.893,0xec9345,tile(3,.594,.72,.015,.31));
      const u=tile(3,.99,.489,.02,.06);
      t.quad([x-pw*.483,.965,.44],[x+pw*.483,.965,.44],[x+pw*.483,.965,-.44],[x-pw*.483,.965,-.44],0xcf9151,u);
      for(const s of [-1,1]) {
        const xx=x+s*(pw*.5-.099);
        f.box(0xffb455,xx,.505,0,.124,.993,.981);
        f.box(0xec9e49,x+s*.365,.51,.493,.089,1.086,.057,-s*.86);
        for(let k=0;k<3;k++)f.line(0x753f27,[xx,.199+k*.307,.487],[xx,.199+k*.307,.524],.023);
        for(const zz of [-.31,.31])f.oval(0x63422a,xx,1.013,zz,.027,.014,.027,6,4);
      }
      f.box(0x812421,x,.511,.533,1.213,.784,.087);
      mark.box(0xe43819,x,.519,.58,1.151,.717,.017);
      chevron(mark,x,.604,.597,.724,1);
      for(const s of [-1,1])for(const side of [-1,1]) {
        mark.oval(cream,x+.536*s,.517+side*.309,.591,.017,.017,.012,6,4);
      }
    }
    f.box(0x2f3545,0,1.001,0,w+.024,.097,.895);
    hazard(mark,0,1.009,.485,w,.135);
    hazard(mark,0,1.009,-.491,w,.133);
    for(let k=0;k<n*5;k++)f.box(0xf9ab18,w*((k+.475)/(n*5)-.5),1.053,0,.17,.017,.924,0,0,.2);
    parcel(g,f,'Crates with riveted brackets');
    parcel(g,t,'Timber slats',{map:palette});
    parcel(g,mark,'Jump markings',{emissive:rgb(0x713511)},false);
    return g;
  }
  function duck() {
    const g=group(),f=new Form(),m=new Form(),cloth=new Form();
    g.name='低矮蓝棚';
    for(const s of [-1,1]){
      const x=s*3.288;
      f.line(0x254155,[x,0,0],[x,3.615,0],.089,12);
      f.box(0x424f56,x,.118,0,.342,.234,.598);
      f.oval(0xfbb324,x,3.695,0,.133,.165,.133);
      for(let i=0;i<5;i++)f.line(i%2?ink:brass,[x,.243+i*.212,0],[x,.455+i*.212,0],.105,9);
      for(let j=0;j<7;j++)f.loop(cream,x,1.486+.322*j,0,.156,.173,.024,12,1);
    }
    for(const y of [3.527,1.438]) f.line(ink,[-3.4,y,0],[3.4,y,0],.097,9);
    cloth.grid(80,12,(u,t)=>{
      const k=sin(u*82),s=sin(PI*u);
      cloth.vertex([(u-.5)*6.5,1.433+2.083*t-.03*s,.11+k*.05*sin(PI*t)+.086*s],
        0x0071bc,u,t,.947+k*.093+.02*cos(51*u+3*t));
    });
    canopy(f,0,3.457,.624,6.766,.985,0x117cac,21);
    for(let i=0;i<24;i++) {
      const x=6.384*(i/23-.5);
      f.loop(cream,x,1.486,.209,.033,.032,.008,7);
      f.line(0xf6be51,[x,1.487,.21],[x,1.361,0],.012,5);
    }
    for(const x of [-2.05,0,2.05]){
      for(const d of [0,.398])chevron(m,x,1.981+d,.292,.955,-1);
      for(const s of [-1,1]) {
        f.box(0x0f4a8b,x+s*.982,2.307,.218,.031,1.532,.04);
      }
    }
    m.box(0x4fcbea,0,1.561,.24,6.396,.057,.035);
    parcel(g,f,'Tied canvas and posts');
    parcel(g,cloth,'Draped weather cloth',{emissive:rgb(0x052856)});
    parcel(g,m,'Slide markings',{emissive:rgb(0xd2c89c)},false);
    return g;
  }

  function cart() {
    const g=group(),f=new Form(),mark=new Form(),t=new Form(),peel=new Form();
    const wheels=new Form();
    g.name='瓜农的手推车';
    f.box(0xa36536,0,.591,0,2.144,.121,.964);
    for(const s of [-1,1]) {
      const z=.546*s;
      f.line(0x283142,[-1.139,.862,z],[1.487,.862,z],.045);
      f.line(0xa46237,[1.199,.862,z],[1.576,.862,z],.057);
      for(const v of [-1,1]) {
        f.line(0x498582,[v*1.069,.499,z],[v*1.069,1.106,z],.035);
        f.line(0x384a46,[v*.795,.385,z],[v*1.038,.836,z],.024);
      }
      board(t,3,0,.833,z*.937,2.13,.431,0x5cc7af,tile(3,.923,.471));
      wheels.loop(0x17202a,0,0,z*1.13,.348,.348,.056,22);
      wheels.loop(0x929181,0,0,z*1.13,.301,.301,.021,22);
      wheels.line(ink,[0,0,z],[0,0,z*1.23],.083);
      for(let k=0;k<16;k++){
        const a=tau*k/16;
        wheels.line(0xb9b195,[0,0,z*1.17],[.305*sin(a),.305*cos(a),z*1.121],.009,4);
      }
      f.tube(0x3f5a55,[[-.49,.392,z*1.164],[-.894,.65,z],[-.98,1.091,z]],.031,5);
      f.line(ink,[.77,.028,z*.72],[.771,.567,z*.72],.044);
      f.oval(ink,.77,.044,z*.72,.053,.044,.086);
    }
    for(const y of [.637,1.063])f.box(0xb9d5a3,0,y,0,2.219,.078,1.133);
    f.box(0x164645,0,.833,.598,.791,.489,.045);
    chevron(mark,0,.881,.628,.512,1);
    for(const x of [-2,-1,0,1,2])for(const z of [-1,1])
      SummerMarket.whole(f,peel,x*.418,1.131,z*.215,.202,.739*cos(x+z),.33*x,22);
    for(const x of [-1.5,-.5,.5,1.5])SummerMarket.whole(f,peel,x*.411,1.42,.022,.197,x*.357,x,22);
    parcel(g,peel,'瓜车 • 条纹瓜皮',{map:SummerMarket.rind()});
    parcel(g,wheels,'Handcart wheels').position.set(-.49,.404,0);
    parcel(g,f,'Spoked hand cart with watermelons');
    parcel(g,t,'Painted timber',{map:palette});
    parcel(g,mark,'Jump mark',{emissive:rgb(0xb4966c)},false);
    return g;
  }

  // Small delivery van. The quarter-panel, sloped windshield and roof follow a
  // continuous section, with separate weather seals, glass and lamp lenses.
  function van() {
    const g=group(),f=new Form(),lens=new Form(),t=new Form();
    g.name='东街送货车';
    const red=0xd73525,shine=0xec4936,dark=0x252937,black=0x161d26,glass=0x30475c,steel=0xbab8a5;
    const profile=[[.402,.813,-1.24,1.245],[.493,.896,-1.39,1.362],[.955,.924,-1.399,1.368],
      [1.329,.926,-1.346,1.373],[1.424,.914,-1.29,1.372],[1.963,.902,-.984,1.362],
      [2.205,.876,-.891,1.332],[2.315,.811,-.824,1.256],[2.373,.68,-.747,1.187]];
    const corner=(x,z,w,y,a,b)=>[x*w,y,mix(a,b,(z+1)/2)];
    const hull=[[-.89,1],[.89,1],[.968,.984],[.999,.947],[1,.90],[1,-.876],[.978,-.954],[.89,-.998],
      [-.89,-.998],[-.978,-.954],[-1,-.876],[-1,.9],[-.999,.947],[-.968,.984],[-.89,1]];
    f.grid(hull.length-1,25,(s,q,j)=>{
      const h=mix(.402,2.373,q);
      f.vertex(corner(...hull[j],curve(profile,h),h,curve(profile,h,2),curve(profile,h,3)),h>2.30?cream:red,s,q,.849+.151*q);
    });
    f.box(0xe5dabd,0,2.366,.198,1.431,.021,1.992);
    for(let k=-2;k<=2;k++)f.box(cream,k*.237,2.397,.241,.072,.046,1.739);
    f.box(black,0,.399,0,1.47,.16,2.57);
    f.box(dark,0,.531,1.371,1.93,.196,.186);
    f.box(steel,0,.637,1.412,1.737,.045,.084);
    f.box(dark,0,1.793,1.371,1.556,.763,.066);
    board(t,8,0,1.808,1.409,1.419,.635,0xa9d3d9,tile(8,.732,.732,.266,.519));
    f.box(black,0,1.809,1.422,.056,.657,.032);
    f.box(0x843322,0,1.047,1.379,.057,.772,.059);
    // Front grille, headlights and inset windscreen.
    f.box(black,0,.886,-1.404,1.105,.422,.049);
    for(let j=0;j<6;j++)f.box(steel,0,.714+.065*j,-1.447,.96,.017,.041);
    f.box(dark,0,.519,-1.387,1.895,.178,.199);
    f.box(dark,0,1.786,-1.128,1.668,.944,.099,0,.464);
    f.box(glass,0,1.804,-1.163,1.614,.841,.102,0,.464);
    for(const s of [-1,1]) {
      const x=s*.744;
      for(const z of [-.863,.863]){
        const cx=.855*s;
        f.line(black,[cx-s*.116,.354,z],[cx+s*.111,.354,z],.333,28);
        f.loop(0x1f2023,cx+s*.08,.355,z,.268,.268,.055,24,2);
        f.line(steel,[cx+s*.104,.355,z],[cx+s*.135,.355,z],.208,20);
        f.loop(0xf5d7ad,cx+s*.136,.355,z,.185,.185,.012,20,2);
        for(let j=0;j<6;j++){
          const a=tau*j/6;
          f.oval(dark,cx+s*.138,.355+.134*sin(a),z+.134*cos(a),.013,.038,.038,6,4);
        }
        f.line(dark,[cx+s*.135,.355,z],[cx+s*.163,.355,z],.072,12);
        const arch=Array.from({length:15},(_,j)=>[s*.951,.319+.406*sin(PI*j/14),z+.407*cos(PI*j/14)]);
        f.tube(0x88302a,arch,.043,7);
      }
      f.box(dark,x,.991,1.377,.248,.624,.104);
      for(const [k,c] of [0xf5b32a,0xe62211,0xeccc9c].entries()){
        lens.box(c,x,.826+k*.179,1.437,.206,.168,.046);
        for(let j=0;j<4;j++)f.box(0x8d291c,x,.766+k*.179+.041*j,1.462,.211,.009,.014);
      }
      f.box(steel,s*.572,1.197,1.396,.084,.281,.067);
      f.box(black,s*.569,1.234,1.441,.072,.129,.057);
      f.line(dark,[s*.356,1.528,1.441],[s*.187,1.771,1.448],.012);
      f.box(black,s*.341,1.793,1.45,.519,.027,.029,.16*s);
      f.box(black,x,.989,-1.399,.344,.328,.065);
      lens.box(cream,x,.994,-1.432,.281,.243,.039);
      f.box(ink,s*.927,1.79,-.554,.028,.771,.899);
      f.box(glass,s*.944,1.798,-.551,.024,.657,.816);
      f.box(black,s*.933,1.002,-.034,.021,.909,.018);
      f.box(black,s*.943,1.242,-.256,.039,.059,.219);
      f.box(dark,s*.936,.775,0,.042,.061,2.591);
      f.box(0xffc553,s*.934,.895,0,.036,.099,2.612);
      f.line(dark,[s*.927,1.492,-.859],[s*1.023,1.634,-.972],.029);
      f.oval(black,s*1.029,1.689,-.971,.101,.152,.061);
      f.oval(steel,s*1.03,1.694,-.927,.089,.127,.037);
      f.line(dark,[s*.677,2.451,-.655],[s*.677,2.451,1.103],.037);
      for(const z of [-.521,.886])f.box(dark,s*.677,2.386,z,.084,.131,.138);
      f.box(0x94261e,s*.918,1.708,.624,.037,.918,1.105);
      stamp(g,'东街鲜果',s*.944,1.741,.627,1.061,.491,'#bc2a16','#fff3ba',PI*.5*s);
      f.box(shine,s*.933,1.175,.664,.025,.07,1.121);
    }
    f.box(ink,0,.731,1.449,.584,.193,.061);
    stamp(g,'东街 207',0,.732,1.486,.567,.18,'#1556a0','#ffffff');
    f.box(0x741724,0,1.36,1.519,.949,.939,.071);
    lens.box(0xb40d15,0,1.36,1.558,.881,.883,.021);
    for(const i of [-1,1])lens.box(0xfffbcd,0,1.36,1.59,.146,.929,.047,i*PI/4);
    parcel(g,f,'Pressed body, lights and running gear');
    parcel(g,t,'Rear window',{map:palette},false);
    parcel(g,lens,'Stop and warning lights',{emissive:rgb(0xad4932)},false);
    return g;
  }
  function item(kind) {
    if(kind==='van')return van();
    if(kind==='duck')return duck();
    if(kind==='cart')return cart();
    if(kind==='box'||kind==='jump')return jump(kind==='jump');
    return A.item(kind);
  }
  function gate(st,theme) {
    const g=group(),f=new Form(),lights=new Form();
    g.name=st.exit;
    const arch=base['entrance-gate'].clone();
    g.add(arch);
    f.box(0x243346,0,5.925,1.077,5.6,1.387,.28);
    for(const s of [-1,1]){
      f.box(brass,0,5.924+.69*s,1.186,5.691,.065,.161);
      f.box(brass,2.766*s,5.925,1.186,.062,1.432,.159);
      lantern(lights,3.238*s,4.77,1.228,.51);
    }
    stamp(g,st.exit,0,5.925,1.221,5.439,1.229,'#0e4951','#ffdb79');
    parcel(g,f,'Gate plaque');
    parcel(g,lights,'Gateway lanterns',{emissive:rgb(theme===2?0xdc350e:0x6a2413)},false);
    return g;
  }

  // Create tileable road skins once per district, using the same atlas as the shop fronts.
  function pavement(theme,kind) {
    const walkway=kind==='walk',wood=kind==='wood',source=walkway?null:A.surface(theme,wood);
    const tex=A.canvas(walkway?512:1024,walkway?512:2048,(c,w,h)=>{
      const img=palette.image,part=img.width/3,slot=walkway?2:wood?0:1;
      if(source)c.drawImage(source.image,0,0,w,h);
      const count=walkway?1:2;
      c.globalAlpha=walkway?1:wood?.29:.39;
      for(let x=0;x<count;x++)for(let y=0;y<count*(h/w);y++)
        c.drawImage(img,slot*part+3,part+3,part-6,part-6,w*x/count,w*y/count,w/count,w/count);
      c.globalAlpha=1;
      if(!walkway) {
        // Repaint the lane rules over the mottled stone.
        for(const x of [18,488,172,335])c.drawImage(source.image,x,0,6,1024,x*2,0,12,2048);
        if(wood){
          c.fillStyle='#301e2461';
          for(let k=0;k<h;k+=96)c.fillRect(0,k,w,5);
        }
        const rnd=random(37);
        for(const x of [124,w-124]){
          for(let j=0;j<53;j++){
            const pos=x+(rnd()-.5)*126,top=rnd()*(h-120);
            c.fillStyle='#14162710';c.fillRect(pos,top,1+rnd()*6,17+rnd()*122);
          }
        }
      }else{
        const grad=c.createLinearGradient(0,0,w,0);
        grad.addColorStop(0,'#24172107');grad.addColorStop(1,'#211d2e4d');
        c.fillStyle=grad;c.fillRect(0,0,w,h);
      }
    });
    if(source)source.dispose();
    tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  function drain() {
    const g=group(),f=new Form();
    f.box(0x57585b,0,.017,0,.376,.023,.652);
    for(let j=0;j<8;j++) {
      const z=(j-3.5)*.072;
      f.box(0x171f28,0,.034,z,.288,.009,.043);
      f.box(0x73777a,0,.041,z,.035,.015,.061);
    }
    parcel(g,f,'Storm drain',{},false);return g;
  }
  return {ready,sky,shop,laneHouse,tree,resident,pole,festoon,ferry,gate,item,pavement,drain,breeze,
    parcel,stamp,lantern,board,crate,fruit,canopy,tile,get palette(){return palette;}};
})(THREE,SummerGeometry,SummerArt);
