/* The weighing counter is the common object between the race and the model viewer.
   Origin is the centre of the table at pavement level. +Z faces the customer. */
window.SummerMarket=(function(T,G,A,D){
  'use strict';
  const {Form,rgb,tau,clamp,mix,bump}=G;
  const {PI,sin,cos,sqrt,pow,abs}=Math;
  const {group,random}=A;
  const {board,parcel,crate,stamp}=D;
  const cream=0xffebc4,green=0x216754,red=0xb02b20,timber=0x78442b,metal=0x546363;
  const dark=0x231e26,brass=0xc6872c;
  let stripes;
  function rind() {
    if(stripes)return stripes;
    stripes=A.canvas(512,256,(c,w,h)=>{
      const r=random(9138),data=c.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        const i=4*(y*w+x),a=tau*x/w,v=y/h;
        const wave=sin(a*11+.61*cos(a*5+v*18)+.21*cos(a*13+v*62)+.111*sin(v*173+a*7));
        const line=clamp((wave-.484+r()*.24)*5);
        const tone=.57+.118*sin(a*22+v*11)+.079*sin(73*a+v*277)+.10*r();
        const pale=bump(v,.825,.118)*bump(a,2.56,.758);
        const speck=(r()-.5)*25+6*sin(17*a+13*v)*sin(v*110);
        const k=clamp(tone-.563*line+.23*pale);
        data.data[i]=24+k*178+speck;
        data.data[i+1]=70+k*169+speck;
        data.data[i+2]=42+k*43+speck;
        data.data[i+3]=255;
      }
      c.putImageData(data,0,0);
    });
    stripes.wrapS=T.RepeatWrapping;
    stripes.userData.reusable=true;
    return stripes;
  }
  function whole(f,peel,x,y,z,r,roll,phase=0,n=24) {
    const c=cos(roll),s=sin(roll);
    const p=(a,h,d)=>[x+r*(c*a-s*h),y+r*(s*a+c*h),z+r*d];
    peel.grid(n,Math.ceil(n*.542),(u,t)=>{
      const a=tau*u,b=(t-.5)*PI,w=cos(b)*(1+.012*cos(11*a)+.007*sin(3*a));
      peel.vertex(p(w*sin(a),1.086*sin(b),w*cos(a)),0xffffff,u+phase,t,.521+.576*sqrt(t));
    },false,true);
    f.tube(0x69612f,[p(0,1.027,0),p(.025,1.152,0),p(.09,1.203,.024),p(.127,1.191,.033)],r*.032,6);
    f.oval(0x62512d,...p(0,-1.072,0),r*.047,r*.042,r*.05,7,4);
  }
  function wedge(f,peel,x,y,z,r,turn=0) {
    const p=(a,k,d)=>[x+r*k*sin(a),y+r*(-k*cos(a)*cos(turn)-d*sin(turn)),z+r*(-k*cos(a)*sin(turn)+d*cos(turn))];
    const edge=u=>mix(-1.47,1.47,u);
    const fruit=[0xfa5341,0xeb3732,0xffe2ac,0xf4efb7,0x92ca46];
    for(const side of [-1,1]){
      const layers=[0,.652,.817,.834,.948,1];
      for(let i=0;i<5;i++)f.grid(27,1,(s,t)=>{
        f.vertex(p(edge(s),mix(layers[i],layers[i+1],t),side*.204),fruit[i],s,t,.915+.16*t);
      },side<0);
      for(const row of [0,1])for(let j=-4+row;j<5-row;j++) {
        const a=j*.294+.05*row,k=.63-.21*row+.041*cos(j*17);
        const q=p(a,k,side*.209);
        f.oval(j===-3?cream:0x361f1b,...q,r*.031,r*.059,r*.021,7,4);
      }
      f.grid(17,3,(s,t)=>f.vertex(p(edge(side<0?0:1),s,.408*t-.204),s>.84?cream:0xeb3522));
    }
    peel.grid(28,7,(u,t)=>peel.vertex(p(edge(u),1,.408*t-.204),0xffffff,u*.48,.395+t*.129));
  }
  function bananas(f,x,y,z,sign) {
    for(let i=0;i<6;i++) {
      const a=(i-2.49)*.349,w=.225+.041*sin(i*3.34);
      const p=t=>[x+t*w*cos(a)*sign,y+.062*(1-sin(t*PI))+.014*t+.009*sin(i*4.96),z+t*w*sin(a)];
      const path=Array.from({length:11},(_,k)=>p(k/10));
      f.tube(i%2?0xeaa825:0xfad351,path,t=>.013+.017*pow(sin(t*PI),.46),7);
      f.oval(0x8d431e,...p(1),.011,.013,.008,6,4);
    }
    f.line(0x846731,[x,y+.062,z],[x-sign*.046,y+.097,z],.024);
  }
  function price(g,f,x,y,z,label,w=.54,h=.291) {
    f.box(0xc79557,x,y-.223,z,.039,.479,.029);
    f.box(0x835731,x,y,z,w+.04,h+.035,.047);
    const tex=A.canvas(448,214,(c,w,h)=>{
      c.fillStyle='#264a41';c.fillRect(0,0,w,h);
      c.strokeStyle='#faf1c6a6';c.lineWidth=4;c.strokeRect(11,12,w-23,h-25);
      c.textAlign='center';c.textBaseline='middle';c.font='bold 79px "KaiTi","STKaiti","Microsoft YaHei",sans-serif';
      c.fillStyle='#fff4c5';c.fillText(label,w*.5,h*.497,w-47);
      const r=random(185);
      for(let j=0;j<737;j++) {
        c.fillStyle='#33564a89';c.fillRect(r()*w,r()*h,r()*3.793,r()*3.21);
      }
    });
    A.panel(g,tex,x,y,z+.027,w,h).name='小黑板 • '+label;
  }
  function scale(g,f,t,m) {
    const x=.479,z=.346;
    f.box(0x1a484c,x,.922,z,.501,.046,.443);
    for(const s of [-1,1])for(const k of [-1,1])f.box(0x282b2c,x+s*.201,.883,z+.172*k,.046,.054,.043);
    f.box(0x26666a,x,.946,z,.474,.041,.394);
    f.box(0x15615a,x,1.078,z-.027,.396,.255,.281);
    f.box(0x24484c,x,1.188,z-.051,.302,.186,.309);
    f.line(0x27545b,[x,1.106,z-.126],[x,1.106,z+.195],.189,44);
    m.loop(0xd9d1b2,x,1.106,z+.194,.179,.179,.013,44);
    m.line(0xf5f0d6,[x,1.106,z+.187],[x,1.106,z+.207],.169,48);
    for(let k=0;k<=60;k++) {
      const a=-2.438+k*4.876/60;
      const p=r=>[x+sin(a)*r,1.106+cos(a)*r,z+.211];
      f.line(k%5===0?red:dark,p(k%5?.136:.123),p(.157),k%5?.0011:.002,4);
    }
    const dial=A.canvas(512,512,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 28px sans-serif';ctx.fillStyle='#273637';
      for(let j=0;j<13;j++){
        const a=j/12*4.876-2.438;
        ctx.fillText(j,256+161*sin(a),256-161*cos(a));
      }
      ctx.fillStyle='#963327';ctx.fillText('东 江 牌',256,199);
      ctx.font='bold 25px sans-serif';ctx.fillStyle='#21393e';ctx.fillText('千 克',256,339);
    });
    A.panel(g,dial,x,1.106,z+.214,.334,.334,0,true).name='秤盘刻度';
    f.line(red,[x+.033,1.074,z+.22],[x-.113,1.196,z+.22],.004,6);
    f.oval(dark,x,1.106,z+.222,.014,.014,.005);
    m.line(0xb7b9ab,[x,1.234,z],[x,1.338,z],.034,16);
    for(const s of [-1,1])m.line(0x90968f,[x,1.248,z],[x+s*.166,1.351,z],.013);
    m.grid(50,6,(u,t)=>{
      const r=.271*t;
      m.vertex([x+r*sin(u*tau),1.329+.066*t*t,z+r*cos(u*tau)],0xece9d9);
    },true,true);
    m.loop(0xb7bbb6,x,1.397,z,.271,.271,.009,46,1);
    whole(f,t,x,1.563,z,.207,.306,.5,44);
    // A familiar bit of brass waiting beside the weighing pan.
    const key=(a,b,h=0)=>[.873+a*.886+b*.464,.873+h,.566-a*.464+b*.886];
    m.loop(0xd6d2b6,...key(.035,0),.051,.051,.005,28,1);
    m.box(brass,...key(-.069,0),.116,.009,.024,0,0,.486);
    m.loop(brass,...key(0,0,.002),.026,.025,.008,17,1);
    for(let j=0;j<4;j++)m.box(brass,...key(-.074-j*.013,.016),.006,.009,.014+j%2*.012,0,0,.486);
    f.box(0xa92b21,...key(.125,0,.003),.105,.022,.063,0,0,.486);
    f.box(cream,...key(.134,0,.016),.051,.003,.032,0,0,.486);
  }

  let counter;
  function stall() {
    if(counter)return counter.clone();
    const g=group(),f=new Form(),t=new Form(),cloth=new Form(),peel=new Form(),m=new Form();
    g.name='郝哥瓜摊';
    for(const s of [-1,1]) {
      for(const q of [-1,1]){
        const x=2.18*s,z=.69*q;
        f.box(timber,x,.43,z,.093,.871,.093);
        f.box(0x654232,x,.121,z,.11,.187,.114);
        f.box(0x9d643e,s*2.091,.58,z,.077,.575,.073,.41*s);
        f.line(0x4f6449,[x,.775,z],[x,q===1?2.502:2.72,z],.027,8);
        f.line(0x624237,[x,.839,z],[x,.93,z],.049);
        for(const y of [1.871,1.904,1.93])f.line(0xc09459,[x,y,z],[x,y+.014,z],.031);
        m.oval(0xa59789,x,.737,z+.05,.014,.014,.013,7,4);
      }
      f.box(0x734333,s*2.175,.692,0,.105,.11,1.433);
      f.box(timber,0,.651,.668*s,4.475,.102,.075);
      board(t,3,0,.659,s*.709,4.292,.101,0xcd9264,D.tile(3,.965,.173,.046,.084),s<0?PI:0);
      f.line(0x4e4e45,[s*2.18,1.881,-.685],[s*2.18,2.524,-.285],.021);
    }
    f.box(0x784827,0,.811,0,4.471,.088,1.56);
    for(let j=0;j<6;j++) {
      const z=(j-2.5)*.259;
      t.quad([-2.236,.859,z+.126],[2.236,.859,z+.126],[2.236,.859,z-.126],[-2.236,.859,z-.126],
        0xe1b591,D.tile(3,.977,.123,.041,.02));
    }
    // White towel with a woven hem dropping separately over both edges of the counter.
    cloth.grid(114,44,(u,v)=>{
      const x=-2.112+4.201*u,hang=Math.max(0,abs(v-.5)*2-.789);
      const shade=hang>0?.907+.073*sin(x*28):1;
      const p=[x,.868-.834*hang-.123*hang*sin(11*x)-.068*hang*sin(7*x),
        clamp((v-.5)*2,-.819,.819)+hang*(.052*sin(x*28)+.079*sin(x*13))];
      const rim=v<.064||v>.945;
      const crease=.986+.026*cos(x*26)*sin(v*19);
      const darken=1-.28*bump(x,-1.127,.833)*bump(p[2],-.036,.581)-
        .29*bump(x,.477,.269)*bump(p[2],.315,.273)-.24*bump(x,1.36,.724)*bump(p[2],.036,.716);
      cloth.vertex(p,rim?0xb2a590:0xd3c3ae,u,v,shade*darken*crease);
    },true);
    price(g,f,-1.813,1.719,-.549,'沙瓤西瓜',.629,.303);
    price(g,f,1.634,1.61,-.512,'现称现卖',.657,.286);
    // Stack the fruit with staggered layers. Each melon has its own orientation.
    const rnd=random(9464);
    for(let j=0;j<2;j++)for(let k=0;k<5-j;k++) {
      const x=-1.93+k*.452+j*.224;
      whole(f,peel,x,1.098,-.487+j*.412,.218+rnd()*.008,.58*(rnd()-.5),rnd(),22);
    }
    for(let k=0;k<4;k++)whole(f,peel,-1.719+k*.451,1.45,-.237,.222,.671*(rnd()-.5),rnd(),25);
    whole(f,peel,-1.802,1.092,.416,.218,.45,.055);
    wedge(f,peel,-1.417,1.265,.418,.25,-.374);
    wedge(f,peel,-.936,1.219,.499,.213,-.535);
    wedge(f,peel,-.491,1.243,.374,.225,-.148);
    f.box(timber,-.971,.927,.421,1.563,.121,.579);
    f.box(0xdaa66a,-.971,1.002,.421,1.581,.033,.598);
    // Lower storage, trestles, spare crates and a low wooden stool.
    for(let j=-1;j<=1;j++){
      const x=j*1.126;
      crate(f,x,.028,.32,1.033,.291,.754);
      for(const s of [-1,1])whole(f,peel,x+.227*s,.35,.293,.221,.452*s,rnd(),16);
    }
    crate(f,-1.82,.029,1.133,1.226,.356,.648);
    for(let k=0;k<3;k++)whole(f,peel,-2.201+.392*k,.408,1.143,.194,.43*(k-1),rnd(),22);
    f.box(0xad6133,1.773,.403,1.156,.543,.086,.41);
    for(const s of [-1,1]){
      for(const d of [-1,1])f.box(0x8c5032,1.777+s*.206,.21,1.162+d*.136,.054,.391,.053,s*.114);
      f.box(timber,1.777,.177,1.162+s*.136,.461,.043,.052);
    }
    // A pair of red bowls, apples, and bananas just beyond the scale.
    crate(f,1.065,.868,-.361,1.971,.181,.625);
    f.box(0x8b5228,1.065,1.008,-.361,1.924,.061,.586);
    for(let j=0;j<6;j++)for(let k=0;k<2;k++)bananas(f,.311+j*.291,1.064,-.439+k*.169,j%2?1:-1);
    for(let j=0;j<2;j++) {
      const x=1.379+j*.457;
      f.grid(24,4,(u,v)=>{
        const r=.083+.148*sqrt(v);
        f.vertex([x+r*sin(u*tau),.87+.126*v,.44+r*cos(u*tau)],0xbb391f);
      },false,true);
      f.loop(cream,x,.992,.44,.23,.23,.008,23,1);
      for(let k=0;k<14;k++){
        const a=k*2.399,r=.152*sqrt(k/14);
        D.fruit(f,x+sin(a)*r,1.121-r*.761,.434+cos(a)*r,.061,j+1);
      }
    }
    scale(g,f,peel,m);
    // Sunshade ribs, guy ropes and gently scalloped edges.
    for(let i=-2;i<=2;i++)f.line(metal,[i*1.088,2.737,-.842],[i*1.088,2.584,.859],.022);
    for(const s of [-1,1])f.line(metal,[-2.403,2.66-.08*s,s*.85],[2.403,2.66-.08*s,s*.85],.029);
    for(let i=0;i<18;i++) {
      const color=i%2?0xeadcba:green;
      const x=-2.407+i*.268;
      cloth.grid(6,7,(s,v)=>{
        cloth.vertex([x+s*.268,2.787-.173*v-.039*sin(PI*s)-.042*sin(PI*v),-.898+v*1.85],color);
      },true);
      cloth.grid(7,2,(s,v)=>{
        const h=2.439-.044*sin(s*PI);
        cloth.vertex([x+.268*s,mix(h,2.614-.039*sin(s*PI),v),.957+.012*cos(PI*s)],color);
      });
    }
    f.box(0x6a3625,0,2.741,.951,2.156,.465,.056);
    stamp(g,'郝哥瓜摊',0,2.741,.984,2.103,.433,'#a22c19','#fff1ad');
    for(const s of [-1,1]) {
      f.box(0x804522,s*.987,2.71,.893,.074,.493,.088);
      f.line(0xdebc79,[s*2.18,2.61,.701],[s*2.241,1.056,.699],.012);
    }
    parcel(g,f,'Fruit, crates and joinery');
    parcel(g,t,'Timber grain',{map:D.palette});
    parcel(g,cloth,'Counter cloth and awning');
    const fruit=peel.build('Watermelon • striped rind',new T.MeshStandardMaterial({
      map:rind(),roughness:.622,metalness:0,vertexColors:true,side:T.DoubleSide}));
    g.add(fruit);
    const moving=m.build('Weighing pan and keys',new T.MeshStandardMaterial({
      vertexColors:true,metalness:.28,roughness:.34,side:T.DoubleSide}));
    g.add(moving);
    g.traverse(o=>{if(o.isMesh)o.userData.reusable=true;});
    counter=g;
    return g.clone();
  }
  return {stall,whole,wedge,rind};
})(THREE,SummerGeometry,SummerArt,SummerDistrict);
