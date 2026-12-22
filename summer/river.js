/* Architecture along the other bank, water, and the actual span of the high road.
   All ornaments sit outside the playable envelope, including on the curved approaches. */
window.SummerRiver=(function(T,C,A,D,G){
  'use strict';
  const {Form,tau,rgb,mix}=G;
  const {group,random}=A;
  const {parcel,lantern,stamp}=D;
  const {sin,cos,PI}=Math;
  const sea=-3.46;
  const blue=0x264457,teal=0x198885,red=0xc94926,cream=0xfce8bc,ink=0x243340;
  function water(st,theme) {
    const night=theme===2;
    const material=new T.ShaderMaterial({
      uniforms:{
        top:{value:rgb(night?0x514587:0xffae78)},deep:{value:rgb(night?0x101e47:0x554b6b)},
        glint:{value:rgb(night?0xfe9946:0xffd593)},sky:{value:rgb(night?0x5368b0:0xed8172)},
        day:{value:night?0:1},clock:{value:0}
      },
      vertexShader:`
        varying vec3 surface;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          surface=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform vec3 top,deep,glint,sky;
        uniform float day,clock;
        varying vec3 surface;
        float hash(vec2 v){
          vec3 a=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float noise(vec2 p){
          vec2 f=fract(p),k=floor(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
                     mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
        }
        void main(){
          vec3 sight=surface-cameraPosition;
          float distance=length(sight),horizon=smoothstep(27.,82.,distance);
          vec2 dir=normalize(sight.xz);
          vec2 uv=surface.xz*vec2(.58,3.99);
          float sun=pow(max(dot(dir,normalize(vec2(.395,-1.))),0.),43.);
          float coarse=noise(uv*vec2(.31,.211)+vec2(.1,.32)*clock);
          float fine=noise(uv+coarse*2.-vec2(.21,.53)*clock);
          float crest=noise(uv*vec2(.71,2.3)+fine+vec2(.11,.49)*clock);
          float v=coarse*.42+fine*.39+crest*.19;
          float high=smoothstep(.46,.85,v);
          float wav=mix(.32,.87,smoothstep(7.,41.,distance));
          vec3 c=mix(deep,sky,wav*(.46+.67*v));
          c=mix(c,top,high*.56+sun*.31);
          float buildings=noise(vec2((dir.x+v*.063)*67.,.782));
          float lamps=smoothstep(.65,.91,buildings)*smoothstep(.36,.79,v);
          float spark=smoothstep(.61,.69,v+sun*.122)*(.13+.87*sun);
          c+=glint*(.43*day*sun+spark+lamps*(1.-.69*day));
          c=mix(c,top,horizon*.75);
          gl_FragColor=vec4(c,1.);
          #include <encodings_fragment>
        }`
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(372,st.length+302),material);
    mesh.name='东江 • 水面';
    mesh.rotation.x=-PI/2;
    mesh.position.set(0,sea,-st.length*.5);
    return mesh;
  }
  function swingRoof(f,x,y,z,r,w,h,shade,sides=8) {
    for(let i=0;i<sides;i++) {
      function profile(u,t) {
        const a=tau*(i+.5+u)/sides;
        const d=mix(1,.505,t)/cos((u-.5)*tau/sides);
        const lift=.273*Math.pow(2*u-1,2)*(1-t);
        return [x+sin(a)*r*d,y+h*t*t+lift,z+cos(a)*w*d];
      }
      f.grid(8,5,(s,t)=>f.vertex(profile(s,t),shade,s,t,.82+.19*t+.1*cos(s*8*PI)));
      const path=Array.from({length:8},(_,j)=>profile(j/7,0));
      f.tube(0x987349,path,.05,5);
      f.tube(shade,Array.from({length:7},(_,j)=>profile(0,j/6)),.093,5);
      const end=profile(0,0);
      f.line(cream,end,[end[0],end[1]-.256,end[2]],.037,5);
    }
  }
  function pagoda(f,light,x,z) {
    f.box(0x7f5845,x,1.84,z,9.51,3.69,9.51);
    for(let floor=0;floor<5;floor++){
      const y=3.37+3.197*floor,r=4.2-floor*.44;
      f.line(0xb65936,[x,y,z],[x,y+2.774,z],r*.729,8);
      for(let j=0;j<8;j++){
        const a=PI*j/4,xx=x+sin(a)*r*.704,zz=z+cos(a)*r*.704;
        light.box(cream,xx,y+1.248,zz,r*.301,1.568,.092,0,0,a);
        f.box(red,xx,y+1.248,zz,.097,1.708,.117,0,0,a);
      }
      swingRoof(f,x,y+2.248,z,r,r,1.096,blue);
    }
    f.tube(0xcda648,[[x,19.06,z],[x,20.217,z],[x,22.31,z]],t=>.525-.51*t,9);
    for(let j=0;j<4;j++)f.loop(0xf8b34f,x,20+j*.35,z,.5-.096*j,.5-.096*j,.074,12,1);
  }
  function docksideCrane(f,light,x,z,dir) {
    const c=0xe39a38;
    const u=(k,h,d)=>[x+dir*k,h,z+d];
    const truss=(a,b,r=.108)=>f.line(c,u(...a),u(...b),r,5);
    for(const s of [-1,1]){
      truss([4*s,0,-2.2],[s,10,0],.41);
      truss([4*s,0,2.2],[s,10,0],.41);
      truss([s,9,0],[0,16,0],.273);
    }
    f.box(0x8a5641,x,.699,z,9.898,1.316,6.29);
    f.box(blue,x,10,z,4.1,1.537,2.837);
    light.box(0xfdb95e,x,10.359,z+1.463,3.68,.588,.17);
    for(let i=-4;i<7;i++){
      const p=i=>[i*1.722,11.3+.377*i,.3];
      const q=i=>[i*1.722,12.318+.377*i,.3];
      truss(p(i),p(i+1));truss(q(i),q(i+1));
      truss(p(i),q(i),.077);truss(p(i),q(i+1),.077);
    }
    truss([0,16,0],[12.052,14.972,.3],.038);
    truss([0,16,0],[-6.87,10.75,.3],.038);
    for(const s of [-.23,.23]) f.line(ink,u(11.07+s,14.5,.3),u(11.07,7.5,.3),.031);
    f.box(red,x+dir*11.07,7.38,z+.3,.966,.689,.653);
    light.oval(0xff2c09,x,16,z,.25,.25,.25,7,5);
  }
  function container(f,x,y,z,hue) {
    f.box(hue,x,y+1.06,z,5.78,2.103,2.293);
    for(let i=-9;i<=9;i++)f.box(hue,x+i*.289,y+1.06,z+1.152,.123,1.953,.095);
    for(const s of [-1,1]){
      for(const d of [-.73,0,.73])f.line(cream,[x+2.915*s,y+.08,z+d],[x+2.915*s,y+2.06,z+d],.031,5);
      f.box(0x41282a,x+s*2.852,y+1.08,z+1.161,.089,2.169,.126);
    }
    f.box(cream,x-1.67,y+1.45,z+1.224,1.233,.612,.057);
  }
  function quay(theme,key) {
    const g=group(),f=new Form(),lit=new Form(),r=random(251+key*119),night=theme===2;
    g.name=night?'旧货运港':'江畔人家';
    f.box(night?blue:0x80645b,0,1.606,0,34.57,3.527,9.755);
    f.box(0x86726a,0,3.48,4.42,34.72,.415,1.356);
    for(let k=0;k<17;k++) {
      const x=k*2.11-16.807;
      f.line(ink,[x,0,5.003],[x,3.614,5.003],.132,6);
      if(k%4===0) {
        f.line(ink,[x,3.596,4.758],[x,5.258,4.758],.057,6);
        lit.oval(cream,x,5.286,4.758,.167,.228,.167,8,6);
      }
    }
    for(let i=0;i<4;i++){
      const x=-12.9+8.61*i;
      if(key===1&&i===1) {
        if(night)docksideCrane(f,lit,x,2.52,1);
        else pagoda(f,lit,x,-1.781);
        continue;
      }
      if(night && (key===0||i===2)) {
        for(let k=0;k<(i%3)+1;k++)container(f,x+.128*k,3.689+2.163*k,1.436,
          [0x185e70,0xbf4722,0x705e3c,0xbb6c32][(i+k+key)%4]);
        continue;
      }
      const wall=night?[0x365679,0x273860,0x2c4761][(i+key)%3]:[0xd7ac7b,0xab6648,0xb2866e][(i+key)%3];
      const floors=1+Math.floor(r()*(night?2.99:2.33)),h=2.794*floors;
      f.box(wall,x,3.588+h/2,-.575,8.194,h,6.324);
      f.box(blue,x,3.621+h,-.524,8.434,.243,6.61);
      for(const sign of [-1,1]) {
        f.box(0x354054,x,4.237+h,-.505+sign*1.646,8.495,.205,3.86,0,sign*.345);
        for(let j=0;j<9;j++)f.box(0x343342,x-4.11+j*1.023,4.347+h,-.5+sign*1.64,.075,.073,3.835,0,sign*.345);
      }
      if(i%2)f.box(wall,x+2.877,h+4.812,-.726,.677,2.084,.807);
      for(let k=0;k<floors;k++){
        const y=5.012+2.794*k;
        f.box(0x966453,x,y-1.288,2.706,8.351,.226,.339);
        for(let j=-2;j<=2;j++){
          const xx=x+j*1.542;
          f.box(ink,xx,y,2.619,1.131,1.829,.165);
          (night&&r()>.43?lit:f).box(night?0xc18d5e:0x634f50,xx,y,2.704,.998,1.604,.084);
          f.box(0x574545,xx,y,2.761,.083,1.602,.091);
          f.box(0x574545,xx,y+.163,2.762,1.016,.093,.081);
        }
        for(const s of [-1,1])for(let j=0;j<3;j++) {
          f.box(ink,x+4.113*s,y,1.344-j*1.805,.125,1.453,1.062);
        }
      }
    }
    parcel(g,f,'Riverfront architecture',{},false);
    parcel(g,lit,'Riverside beacons',{emissive:rgb(night?0xfeb763:0x7d4832)},false);
    return g;
  }

  function bridge(st,theme) {
    const arm=-st.safe,g=group(),f=new Form(),marks=new Form();
    const col=[0x31645c,0xb63720,0x3f78a1][theme];
    const trim=theme===2?0xf0a540:cream;
    g.name=st.roads[arm===1?1:0];
    const p=(side,t,y,reach=0)=>{
      const pos=C.path(st,st.fork+30+t*86,arm,(4.06+reach)*side);
      return [pos.x,pos.y+y,pos.z];
    };
    const high=t=>theme===0?5.63+.27*cos(8*PI*t):.18+8.46*sin(PI*t);
    const span=(s,rise,reach=0)=>Array.from({length:49},(_,k)=>p(s,k/48,high(k/48)+rise,reach));
    for(const s of [-1,1]){
      f.tube(col,span(s,0),.234,10);
      f.tube(col,span(s,.856,.051),.139,8);
      f.tube(trim,span(s,.16,-.136),.038,6);
      for(let k=0;k<24;k++){
        const t=k/24,u=t+1/24;
        f.line(col,p(s,t,high(t)),p(s,u,high(u)+.856),.068,5);
        f.line(col,p(s,t,high(t)+.856),p(s,u,high(u)),.059,5);
        if(k>0&&theme!==0) {
          f.line(blue,p(s,t,high(t)),p(s,t,.272),.029,6);
          f.line(trim,p(s,t,1.728),p(s,t,.132),.074);
        }
        if(k%2===0) {
          const a=p(s,t,.26),b=p(s,t,-.595);
          f.line(col,a,b,.19);
          marks.oval(trim,...p(s,t,high(t)+.98),.105,.128,.105,7,4);
        }
      }
      f.tube(ink,Array.from({length:28},(_,k)=>p(s,k/27,-.472)),.268,8);
      for(const t of [0,.216,.5,.784,1]){
        const a=p(s,t,-.524);
        f.line(0x685950,a,[a[0],sea-.45,a[2]],.584,8);
      }
    }
    for(let k=0;k<=16;k++){
      const t=k/16,h=high(t);
      if(theme!==0&&(h<5.43||k%2!==0))continue;
      f.line(col,p(1,t,h),p(-1,t,h),.138,8);
      f.line(col,p(1,t,h+.703),p(-1,t,h+.703),.079,8);
      for(let j=-4;j<4;j++){
        const q=(j,delta)=>p(j/4,t,h+delta);
        f.line(col,q(j,0),q(j+1,.701),.057,5);
        f.line(col,q(j+1,0),q(j,.701),.047,5);
      }
      if(theme===0) {
        for(const s of [-1,1])f.line(col,p(s,t,0),p(s,t,h+.79),.128,7);
        if(k%4===2)for(const s of [-1,1])lantern(marks,...p(s*.724,t,h-.873),.388);
        if(k%2===0){
          for(const s of [-1,1])f.quad(p(s,t,h+.812),p(s*.391,t,h+1.298),
            p(s*.391,t+.0625,h+1.298),p(s,t+.0625,h+.812),k%4?0xc15330:0xefb34a);
        }
      }
    }
    parcel(g,f,'Steel bows, bracing and suspension rods');
    parcel(g,marks,'Bridge lights',{emissive:rgb(theme===2?0xff8e27:0x792e13)},false);
    return g;
  }
  function rail(st,a,b,arm,side,theme) {
    const g=group(),f=new Form(),lit=new Form(),n=Math.floor((b-a)/1.5);
    const q=(t,y,l=3.71)=>{
      const p=C.path(st,mix(a,b,t),arm,l*side);
      return [p.x,p.y+y,p.z];
    };
    for(let j=0;j<n;j++) {
      const t=j/n,u=(j+1)/n;
      f.line(blue,q(t,.063),q(t,.879),.055,6);
      f.line(ink,q(t,.061),q(t,.251),.113,6);
      f.line(0xb3b5ae,q(t,.632),q(u,.632),.021,5);
      for(let k=0;k<5;k++) {
        const r=mix(t,u,(k+.53)/5);
        f.line(blue,q(r,.156),q(r,.717),.014,4);
      }
      if(j%4===0){
        f.line(0x4b4d55,q(t,.094),q(t,.993),.115,7);
        f.line(0x516477,q(t,.925),q(t,.994),.149,7);
        lit.oval(cream,...q(t,1.084),.122,.131,.122,8,5);
      }
    }
    parcel(g,f,'Cast-iron balusters',{},false);
    parcel(g,lit,'Parapet lights',{emissive:rgb(theme===2?0xff963e:0x763b12)},false);
    return g;
  }
  return {water,quay,bridge,rail,sea};
})(THREE,SummerCourse,SummerArt,SummerDistrict,SummerGeometry);
