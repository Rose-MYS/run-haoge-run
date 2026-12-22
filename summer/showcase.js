/* Interactive model inspection. Share the production mesh factories, lighting
   conventions and renderer. The separate scene never advances a run or a save. */
window.SummerShowcase=(function(T,G,A,D){
  'use strict';
  const {Form,rgb,clamp,V}=G;
  const {sin,cos,PI,tan,min,max,abs}=Math;
  // Close-up centres are in model coordinates. Every view can orbit the object.
  const places=[
    {name:'郝哥瓜摊',line:'这瓜一斤多少钱？瞧瞧秤盘，再瞧瞧秤旁边。',make:()=>SummerMarket.stall(),
      size:[5.31,3.19],h:2.98,angle:.31,elev:.206,focus:[.522,1.219,.409,1.62,.22]},
    {name:'修车铺',line:'修车师傅出摊了，门口那辆单车还等着补胎。',make:()=>D.laneHouse(0,1),
      size:[9.36,8.14],h:7.01,z:-1.44,angle:-.50,elev:.32,focus:[1.21,1.119,.66,4.67,.26]},
    {name:'大碗面馆',line:'楼上晾着衣服，楼下的面还没吃完。',make:()=>D.shop(0,1),
      size:[9.46,7.51],h:11.12,z:-1.086,angle:.44,elev:.281,focus:[.12,1.057,1.266,2.142,.374]},
    {name:'手推车',line:'瓜车横穿河堤。看准车轮，起跳就能越过。',make:()=>D.item('cart'),
      size:[3.697,2.118],h:1.71,angle:-.57,elev:.325,focus:[-.348,.779,.452,1.63,.219]},
    {name:'送货车',line:'倒车灯亮了。遇到车尾的红叉，往空车道跑。',make:()=>D.item('van'),
      size:[3.068,4.117],h:2.439,angle:-.939,elev:.292,asphalt:true,focus:[.171,1.407,1.157,2.219,.151]},
    {name:'末班渡轮',line:'看见救生圈上方的灯串，就快到码头了。',make:()=>D.ferry(2),
      size:[9.65,17.89],h:8.801,angle:-1.017,elev:.266,water:true,focus:[-1.363,4.337,-.911,6.518,.234]}
  ];
  function setting(def) {
    const g=A.group(),[w,d]=def.size,z=def.z||0;
    const f=new Form(),tiles=new Form();
    f.box(0x172f43,0,-.14,0,w-.024,.154,d-.024);
    f.box(0xf7bc46,0,-.083,0,w-.013,.026,d-.013);
    f.box(def.water?0x276a91:0xb79c7a,0,-.038,0,w,.067,d);
    const nx=def.water?1:Math.ceil(w/3.8),ny=def.water?1:Math.ceil(d/3.8);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=w*(i/nx-.5),y=d*(j/ny-.5),u=x+w/nx,v=y+d/ny;
      tiles.quad([x,0,v],[u,0,v],[u,0,y],[x,0,y],def.water?0x206990:0xffffff,D.tile(def.asphalt?4:5));
    }
    if(def.asphalt)for(const side of [-1,1])f.box(0xf6e6b6,1.376*side,.006,0,.073,.009,d*.978);
    if(def.water){
      const r=A.random(94);
      for(let j=0;j<226;j++){
        const x=(w-.982)*(r()-.5),p=(d-.76)*(r()-.5);
        f.box(j%6?0x4dacc2:0xffd772,x,.017,p,.122+r()*.728,.026,.021+r()*.095);
      }
    }
    D.parcel(g,f,'展示台',{},false);
    D.parcel(g,tiles,'地面',def.water?{}:{map:D.palette},false);
    const ao=A.canvas(128,128,(c,w,h)=>{
      const grad=c.createRadialGradient(64,64,4,64,64,64);
      grad.addColorStop(0,'#141528c1');grad.addColorStop(.6,'#211f3f62');grad.addColorStop(1,'#211f3f00');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
    const shadow=A.panel(g,ao,0,.013,0,.96*w,.819*d,0,true);
    shadow.rotation.x=-PI*.5;
    g.position.z=z;
    return g;
  }
  function backdrop(night) {
    return A.canvas(1024,1024,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      if(night){
        grad.addColorStop(0,'#17214c');grad.addColorStop(.54,'#514880');grad.addColorStop(1,'#846282');
      }else{
        grad.addColorStop(0,'#1277ac');grad.addColorStop(.62,'#75d9e5');grad.addColorStop(1,'#c5e6c9');
      }
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      const g=c.createRadialGradient(.69*w,.48*h,2,.69*w,.48*h,.57*w);
      g.addColorStop(0,night?'#ffbd8c62':'#fff3c375');g.addColorStop(1,'#fff9cf00');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle=night?'#fffeeb0d':'#efffff20';
      for(let j=0;j<80;j++)for(let k=0;k<80;k++){
        const x=k*14+(j%2)*7,y=j*14;
        c.beginPath();c.arc(x,y,(.35+.52*y/1024)*3.51,0,2*PI);c.fill();
      }
    });
  }
  function create(renderer) {
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.02,155);
    const hemi=new T.HemisphereLight(0xe0f5ff,0xffdecb,.648);
    const key=new T.DirectionalLight(0xffedd6,1.17);
    const edge=new T.DirectionalLight(0xffe5ae,.419);
    const paper=backdrop(false),harbour=backdrop(true);
    edge.position.set(-6,8,-8);
    key.position.set(7,16,9);key.castShadow=true;
    const limit=min(renderer.capabilities.maxTextureSize,innerWidth<700?1024:2048);
    key.shadow.mapSize.set(limit,limit);
    key.shadow.bias=-.000065;
    scene.add(hemi,key,key.target,edge);
    let shown=-1,piece=null;
    function draw(index,yaw,tilt,close) {
      const def=places[index],{focus,size}=def;
      if(index!==shown){
        if(piece){scene.remove(piece);A.dispose([piece]);}
        piece=A.group(scene);
        piece.add(setting(def));
        piece.add(def.make());
        shown=index;
        scene.background=def.water?harbour:paper;
        const w=max(...size)*.89;
        Object.assign(key.shadow.camera,{left:-w,right:w,top:w,bottom:-w,near:.1,far:55});
        key.shadow.camera.updateProjectionMatrix();
        key.shadow.normalBias=.001*w;
        key.target.position.set(0,def.h*.41,def.z||0);
        key.position.copy(key.target.position).add(V(-8,16,12));
        key.intensity=def.water?.818:.95;
        edge.color.setHex(def.water?0x8ecaff:0xffe3ae);
        hemi.color.setHex(def.water?0xbed8ff:0xe0f5ff);
      }
      const aspect=innerWidth/innerHeight,mobile=aspect<=.91;
      const objY=close?focus[1]:def.h*.485,objZ=close?focus[2]:def.z||0;
      const centre=V(close?focus[0]:0,objY,objZ);
      const el=clamp((close?focus[4]:def.elev)+tilt,.045,1.338);
      const away=V(sin(yaw)*cos(el),sin(el),cos(yaw)*cos(el));
      const right=V(cos(yaw),0,-sin(yaw)),up=V().crossVectors(away,right);
      const k=tan(camera.fov*PI/360);
      const width=(mobile?.93:.501)*aspect*k, height=(mobile?.526:.807)*k;
      // Fit in the free region beside or above the controls, without moving the orbit point.
      let radius=close?.5*focus[3]/min(width,height*1.35):0;
      if(!close){
        for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
          const corner=V(size[0]*a*.5,b>0?def.h-objY:-.214-objY,size[1]*c*.5);
          radius=max(radius,corner.dot(away)+max(abs(corner.dot(right))/width,abs(corner.dot(up))/height));
        }
      }
      camera.aspect=aspect;
      camera.position.copy(centre).addScaledVector(away,radius);
      camera.lookAt(centre);
      camera.setViewOffset(innerWidth,innerHeight,mobile?0:-innerWidth*.216,mobile?innerHeight*.118:0,innerWidth,innerHeight);
      renderer.render(scene,camera);
      camera.clearViewOffset();
    }
    return {draw};
  }
  return {create,places};
})(THREE,SummerGeometry,SummerArt,SummerDistrict);
