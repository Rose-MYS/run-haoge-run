/* Summer cast. Units and joint indices match the two reviewed rigs. All geometry is
   created once in bind space, then animated by the same skeleton as the game. */
window.SummerTailor=(function(T,G) {
  'use strict';
  const {Form,V,xyz,tex,rgb,smooth,mix,clamp,curve,bump,between,fixed,tau}=G;
  const {sin,cos,abs,sqrt,pow,max,min,PI}=Math;
  const noise=SummerArt.random;
  const ready=Promise.all([tex('summer/faces.jpg'),tex('summer/jackets.jpg')]);
  const fabric=(props={})=>new T.MeshStandardMaterial(Object.assign({
    roughness:.84,metalness:0,vertexColors:true,side:T.DoubleSide
  },props));
  const range=(n,f)=>Array.from({length:n+1},(_,k)=>f(k/n,k));
  // Fine spatial variation on skin, wool and leather stays anchored to the bind pose.
  // Pixel derivatives attenuate detail as the camera pulls back.
  function surfaceMaterial(style,props={}) {
    const material=fabric(props);
    material.onBeforeCompile=shader=>{
      shader.uniforms.woven={value:style==='skin'?0:1};
      shader.vertexShader='varying vec3 pRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npRest=position;');
      shader.fragmentShader='varying vec3 pRest;uniform float woven;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 thread=vec2(pRest.x+pRest.y*.3+pRest.z*.69,pRest.y+pRest.z*.44)*3100.;
        float fade=1.-smoothstep(.62,3.2,length(fwidth(thread)));
        float micro=sin(thread.x)*cos(thread.y*1.37);
        float grain=fract(sin(dot(floor(pRest*1421.),vec3(33.28,95.12,8.49)))*4459.)-.5;
        float detail=sin(173.*pRest.y+3.6*sin(41.*pRest.z))*sin(91.*pRest.x);
        diffuseColor.rgb*=1.+mix(.072*grain+.015*micro,.22*grain+.094*micro,woven)*fade+
          mix(.015,.046,woven)*detail;
      `);
    };
    material.customProgramCacheKey=()=>'summer-detail';
    return material;
  }
  function mapped(source,rough,pattern=false) {
    const material=fabric({map:source,roughness:rough});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float pigment; varying float vPigment; varying vec3 rest;\n'+
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPigment=pigment;rest=position;');
      shader.uniforms.coatMap={value:pattern};
      shader.fragmentShader='uniform bool coatMap; varying float vPigment; varying vec3 rest;\n'+
        shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 sampleRGB=texture2D(map,vUv).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,sampleRGB*1.08,vPigment);
          if(coatMap) {
            vec2 p=vec2(rest.x+rest.z*.46,rest.y)*3600.;
            float weft=sin(p.x)*sin(p.y);
            diffuseColor.rgb*=1.+.095*weft*(1.-smoothstep(1.,4.,fwidth(p.y)));
          }else{
            float skin=smoothstep(.08,.208,diffuseColor.r);
            vec2 brush=vec2(rest.x+.46*rest.z,rest.y+.23*rest.z);
            float fleck=fract(sin(dot(floor(brush*1364.),vec2(33.28,95.12)))*4479.1);
            float fade=1.-smoothstep(1.1,4.5,length(fwidth(brush*1364.)));
            diffuseColor.rgb*=1.+(1.-vPigment)*fade*(fleck-.5)*mix(.47,.149,skin);
            float hair=(1.-skin)*(1.-vPigment);
            vec2 tuft=vec2(.148,.862)+vec2(.055,.082)*abs(fract(brush*16.)-.5);
            vec3 crop=texture2D(map,tuft).rgb;
            diffuseColor.rgb=mix(diffuseColor.rgb,min(vec3(.035),crop),.36*hair);
          }`).replace('#include <output_fragment>',`
          float rim=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
          outgoingLight+=vec3(.045,.052,.065)*pow(rim,3.);
          outgoingLight/=1.+.23*outgoingLight;
          #include <output_fragment>`);
    };
    material.customProgramCacheKey=()=>'summer-mapped';
    return material;
  }
  function painted(form,id,skin,texture,blend,isCloth=false) {
    const mesh=form.build(id,mapped(texture,isCloth?.87:.77,isCloth),skin);
    mesh.geometry.setAttribute('pigment',new T.Float32BufferAttribute(blend,1));
    return mesh;
  }

  // Cross sections from crown to mandible: image row, half breadth in texels,
  // forward extent and back of skull in mm, centre of the frontal texture.
  const heads=[
    [[8,3,-9,-9,449],[20,119,30,-56,449],[48,212,58,-78,449],
     [99,264,74,-93,449],[175,291,84,-102,451],[245,295,88,-107,453],
     [303,290,89,-109,456],[354,280,90,-108,461],[415,273,87,-106,464],
     [480,275,90,-99,463],[535,275,91,-87,462],[596,266,91,-72,461],
     [650,256,93,-58,461],[707,238,90,-37,460],[755,207,88,-9,458],
     [803,158,84,14,456],[836,104,73,31,455],[852,1,56,56,455]],
    [[3,3,-9,-9,1320],[22,114,28,-55,1320],[60,199,54,-82,1321],
     [128,255,73,-103,1322],[198,278,84,-112,1324],[275,284,89,-116,1326],
     [346,274,90,-115,1330],[409,265,86,-112,1335],[478,264,90,-105,1338],
     [529,259,91,-94,1338],[593,251,92,-80,1338],[650,239,92,-64,1338],
     [690,228,92,-46,1338],[742,192,88,-12,1338],[794,141,89,22,1338],
     [829,86,78,46,1337],[844,1,59,59,1337]]
  ];
  function face(skin,which,texture) {
    const hq=!!which, profile=heads[which], top=hq?1.79:1.739;
    const f=new Form(true), detail=new Form(true), strands=new Form(true);
    const scl=hq?.000301:.000314, width=hq?.000311:.000324;
    const tone=hq?0xc59272:0xd49c80, rootX=-.004;
    f.rig=detail.rig=strands.rig=fixed(21);
    const weights=[], rand=noise(937+which);
    // Landmark relief is in millimetres. One continuous mesh around the eyes,
    // nose wings, mouth, jaw and occipital bone avoids seams at oblique angles.
    function sculpt(X,Y) {
      const x=abs(X),eye=hq?106:114,zy=hq?407:410,lip=hq?690:674,tip=hq?553:530;
      const g=(a,b,c,d)=>bump(x,a,c)*bump(Y,b,d);
      let z=0;
      z+=6.8*g(eye-5,324,95,45)+2.4*g(0,333,46,42);
      z-=8.7*g(eye,zy,74,47)+2.5*g(231,369,43,76);
      z+=6.2*g(eye,zy,46,24)+1.6*g(eye,zy-21,61,8);
      z+=1.2*g(eye,zy+25,50,9)-.87*g(eye,zy+39,49,9);
      z+=(hq?10.8:9)*g(163,487,78,61);
      z+=(hq?-2.5:6)*g(182,576,78,97);
      z+=9*g(0,418,44,91)+12*g(0,488,45,64)+19.8*g(0,tip,48,41);
      z+=12.5*g(51,tip+17,26,26)-4.6*g(36,tip+35,18,9);
      z+=5*g(0,tip+37,18,16)+2.5*g(19,lip-44,13,31)-1.1*g(0,lip-35,11,19);
      z-=2.5*g(81+(Y-tip-25)*.49,tip+97,11,66);
      z+=3.2*g(0,lip-6,126,61)+4.2*g(26,lip-13,50,14)+5.4*g(0,lip+18,72,15);
      z-=3.6*g(0,lip,92,5)+2.5*g(92,lip+4,19,18)+3*g(0,lip+45,68,16);
      z+=5.2*g(0,lip+91,93,52);
      z+=.6*g(0,248,153,7)-.45*g(0,257,146,7);
      return z;
    }
    function hairline(a) {
      const t=abs(a);
      const frontal=hq?142+39*bump(t,0,.12):146+25*bump(t,.18,.45);
      return frontal+smooth(.59,1.49,t)*(hq?255:211)+smooth(1.62,2.65,t)*305+
        15*sin(7*a)+7*cos(13*a)+63*bump(t,1.24,.077);
    }
    function sample(a,y) {
      const s=sin(a),c=cos(a);
      const w=curve(profile,y),x=w*s;
      const front=curve(profile,y,2),back=curve(profile,y,3);
      // Wider midface than a sphere. The silhouette narrows separately below the ears.
      const q=mix(.95,.69,smooth(90,308,y)*smooth(832,700,y));
      let z=mix(back,front,.5+.5*(c>=0?pow(c,q):c));
      if(c>0)z+=sculpt(x,y)*smooth(0,.58,c);
      const jaw=(1-smooth(.13,.93,c))*smooth(490,821,y)*.012;
      return [rootX+x*width,top-y*scl+jaw,z*.001+.009];
    }
    // Vary the jaw cut by azimuth. The nape, neck and underside of the chin share
    // vertices, normals and weights with the face, including during a head turn.
    const mandible=[];
    f.grid(144,149,(u,t,i,j)=>{
      const a=(u-.5)*tau,c=cos(a),s=sin(a),front=smooth(-.46,1,c);
      const cut=771-112*(1-c),y=mix(cut,profile[0][0],clamp((j-33)/116));
      const line=hairline(a),p=sample(a,y);
      let row=y,k=0;
      if(j<33) {
        const l=1-j/33;
        if(!mandible[i]) {
          const q=sample(a,cut+48),start=hq?1.442:1.382;
          const w=hq?.0495:.055, b=back=>rootX+(w+back)*s;
          const z=-.01+(w+.003)*c;
          const h=q[1]-.011;
          mandible[i]=[
            [0,...p],[.126,...sample(a,cut+25)],[.245,...q],
            [.352,mix(q[0],b(-.003),.431),h,mix(q[2],z,.36)],
            [.523,b(-.002),mix(h,start,.281),z+.004*front],
            [.715,b(.002),mix(h,start,.64),z-.002],[1,b(.024),start,z+.012*c-.005]
          ];
        }
        for(let v=0;v<3;v++)p[v]=curve(mandible[i],l,v+1);
        const tendon=.0032*bump(abs(s),.91-l*.51,.167)*sin(PI*l);
        p[0]+=tendon*s;
        p[2]+=tendon*c+.0036*bump(l,.64,.098)*bump(c,1,.043);
        row=min(852,cut+l*196);
        k=smooth(.24,.526,l);
      }
      const hair=smooth(-10,16,line-row)*(1-k);
      const faceColor=rgb(tone).clone().lerp(rgb(hq?0xc39272:0xcd997e),k);
      faceColor.lerp(rgb(hq?0x292629:0x17181e),hair);
      const cx=curve(profile,row,4),sx=(p[0]-rootX)/width;
      const mask=smooth(.021,.629,c)*smooth(846,785,row)*(1-k);
      const l=1-j/33;
      const shade=(.93+.08*c)*(1-.449*front*bump(l,.448,.238)-.095*smooth(.73,1,l));
      f.vertex(p,faceColor,(cx+sx)/1774,1-row/887,shade,j<33?between(11,21,1-smooth(.358,.978,l)):fixed(21));
      weights.push(mask);
    },false,true);
    painted(f,hq?'Qiang • face':'Hao • face',skin,texture,weights);
    // Continuous folds from the inner concha to the outer rim. Project a small
    // patch of the corresponding ear, leaving the shape and occlusion in geometry.
    const earWeights=[];
    for(const s of [-1,1]) {
      const x=rootX+s*(hq?.078:.084),y=top-(hq?.146:.145),z=.001;
      const rim=range(40,t=>[sin(t*tau),cos(t*tau)]);
      detail.grid(40,21,(u,r,i)=>{
        const [sa,ca]=rim[i],a=r*sa,b=r*ca;
        const helix=bump(r,.826,.149);
        const fold=bump(r,.47,.11)*smooth(.806,-.55,a+.58*b);
        const canal=bump(a,.17,.21)*bump(b,-.085,.24);
        const tragus=bump(a,.53,.17)*bump(b,-.15,.31);
        const lobe=bump(b,-.829,.229);
        const out=(.0094+.001*b-.002*a+.0055*helix+.004*fold-.0034*canal+.0051*tragus)*
          (.91-.722*b*b)+.00386*bump(b,.49,.303)+.002*lobe-.013*smooth(.836,1,r);
        const p=[x+s*out,y+.034*b,z+.0197*a*(.91+.172*b)-.0041*b];
        const brightness=.74+.197*helix+.093*fold-.347*canal+.161*tragus+.077*lobe;
        detail.vertex(p,tone,((hq?1045:149)+a*26)/1774,1-((hq?486:459)-b*(hq?79:92))/887,brightness);
        earWeights.push(.48*smooth(.99,.64,r));
      },s<0,true);
      detail.oval(tone,x-.005*s,y-.001,z,.01,.027,.014,24,16,.81);
      while(earWeights.length<detail.size)earWeights.push(0);
    }
    painted(detail,'Ears • helix and concha',skin,texture,earWeights);
    // Short tapered tufts on the actual curved scalp, with denser upright growth for Hao.
    for(let i=0;i<4300;i++) {
      const a=(rand()-.5)*tau,y=12+(hairline(a)-12)*rand();
      const p=xyz(sample(a,y)), d=p.clone().sub(V(rootX,top-.105,-.012)).normalize();
      const root=p.clone().addScaledVector(d,-.0007);
      d.z-=.26; d.y+=.62;
      const k=(hq?.0026:.0039)*(.42+rand()*.58);
      const tip=root.clone().addScaledVector(d,k);
      tip.x+=(rand()-.5)*.003;
      const edge=V(cos(a),0,-sin(a)).multiplyScalar(.00046);
      const n=strands.size, col=[0x242427,0x332b28,0x32333c,0x2c2829,0x17171a][i%5];
      strands.vertex(root.clone().sub(edge),col);
      strands.vertex(root.clone().add(edge),col);
      strands.vertex(tip,col);
      strands.index.push(n,n+1,n+2);
    }
    strands.build('Crew cut • individual tufts',fabric(),skin);
    // Upper lids follow the sculpted orbit. The lash edge travels over the cornea
    // while the roots stay on the brow, in head joint coordinates.
    const lids=new Form(true),samples=[],blend=[];
    lids.rig=fixed(21);
    for(const s of [-1,1]) {
      const cx=hq?(s<0?1231:1447):(s<0?350:583);
      const cy=hq?(s<0?406:407):(s<0?410:413);
      lids.grid(24,9,(u,t)=>{
        const x=u*2-1,span=sqrt(max(0,1-x*x));
        const px=cx+x*(hq?53:57),y=cy-x*s*6;
        const above=y-(hq?19:22)*span-4;
        const below=y+(hq?17:20)*span+3;
        const anchor=above-6*span;
        const row=mix(anchor,below,t);
        const a=Math.asin((px-curve(profile,row,4))/curve(profile,row));
        const p=sample(a,row);
        p[2]+=.001*span;
        samples.push([px,mix(anchor,above,t),row,span,t]);
        const edge=t>.94;
        lids.vertex(p,edge?0x4e2c24:tone,px/1774,1-(above-8+6*t)/887,1);
        blend.push(edge?.17:.45);
      },true);
    }
    const lidsMesh=painted(lids,'Eyelids • upper fold',skin,texture,blend);
    const geometry=lidsMesh.geometry;
    lidsMesh.visible=false;
    const positions=geometry.attributes.position;
    positions.setUsage(T.DynamicDrawUsage);
    return function blink(amount){
      lidsMesh.visible=amount>.02;
      if(!lidsMesh.visible)return;
      for(let j=0;j<samples.length;j++){
        const [px,open,shut,span,t]=samples[j];
        const row=mix(open,shut,amount);
        const a=Math.asin((px-curve(profile,row,4))/curve(profile,row));
        const p=sample(a,row);
        p[2]+=.00065+span*(.00087+.00062*sin(PI*t));
        positions.setXYZ(j,p[0],p[1],p[2]);
      }
      positions.needsUpdate=true;
    };
  }

  function trunk(y,hq) {
    const v=y-(hq?.056:0);
    if(v<1.063)return between(0,9,smooth(.94,1.065,v));
    if(v<1.207)return between(9,10,smooth(1.063,1.207,v));
    return between(10,11,smooth(1.207,1.36,v));
  }
  function jacket(skin,hq,texture) {
    const fabricMesh=new Form(true), trim=new Form(true), hardware=new Form(true),weights=[];
    const base=hq?.903:.852, height=hq?.66:.64, dark=hq?0x201f25:0x182639;
    const profile=hq?
      [[0,.186,.145,.157],[.042,.188,.145,.163],[.16,.183,.138,.158],[.38,.164,.133,.148],
       [.59,.176,.134,.152],[.73,.198,.135,.146],[.82,.211,.116,.136],[.88,.206,.099,.121],
       [.915,.168,.081,.109],[.946,.097,.064,.094],[1,.074,.056,.086]]:
      [[0,.218,.17,.181],[.078,.22,.185,.19],[.12,.236,.202,.201],[.21,.235,.209,.198],
       [.42,.216,.192,.179],[.59,.206,.17,.166],[.74,.219,.158,.164],[.81,.232,.135,.159],
       [.89,.226,.105,.144],[.932,.179,.085,.115],[.966,.096,.068,.10],[1,.080,.063,.096]];
    const rig=(_,y)=>trunk(y,hq);
    fabricMesh.rig=trim.rig=hardware.rig=rig;
    function surface(a,t,extra=0) {
      const c=cos(a), s=sin(a);
      const side=abs(s),h=smooth(.025,.125,t)*smooth(.998,.91,t);
      const folds=(
        .0039*sin(13*a+2.4*sin(9*t)+3*t)+.0027*sin(22*a+8*t)+
        .0048*sin(24*t+6*sin(3*a))*bump(t,.35,.24)+.0036*sin(36*a+7*t)*bump(t,.17,.112)+
        .0032*sin(48*t+3*cos(5*a))*bump(side,.76,.23)
      )*h;
      const f=curve(profile,t,2), back=curve(profile,t,3);
      const rad=curve(profile,t)+extra+folds;
      let z=c>=0 ? f*pow(c,.82) : -back*pow(-c,.88);
      z+=(folds+extra)*c;
      const opening=(hq?.208:.335)-t*(hq?.066:.123);
      if(c>.5)z+=.007*bump(side,opening,.035)-.005*smooth(opening+.015,opening-.01,side);
      const hem=(hq?.009:.004)*sin(a*4+1.37)*pow(1-t,8)-.019*bump(t,.885,.073)*side-
        (.011+.031*smooth(.40,1,c))*smooth(.86,1,t);
      return [rad*s-.004,base+height*t+hem,z];
    }
    for(const half of [0,1]) {
      fabricMesh.grid(64,82,(s,t)=>{
        const a=(s-.5)*PI+half*PI, p=surface(a,t),x=sin((s-.5)*PI);
        let spread=mix(219,238,smooth(.10,.45,t))*mix(1,.31,smooth(.86,1,t));
        if(hq)spread*=.963;
        const u=(half*627+313+x*spread)/1254;
        const v=1-((hq?627:0)+612-t*580)/1254;
        const w=smooth(1,.712,abs(x))*smooth(.997,.934,t);
        fabricMesh.vertex(p,dark,u,v,.91+.07*cos(2*a));
        weights.push(w);
      });
    }
    const coat=painted(fabricMesh,'Jacket • fitted front and back',skin,texture,weights,true);
    coat.material.color.setRGB(.86,.90,1);
    const stripe=hq?0x535159:0xba9152;
    for(const s of [-1,1]) {
      const opening=t=>(hq?.208:.335)-t*(hq?.066:.123);
      const placket=t=>surface(s*Math.asin(opening(t)),t,.002);
      trim.tube(hq?0x17171b:0x253449,range(57,t=>placket(.018+.859*t)),.0043);
      trim.tube(stripe,range(57,t=>surface(s*Math.asin(opening(t)+.03),t,.0038)),hq?.0008:.0013,5);
      if(!hq) {
        for(let k=0;k<71;k++) {
          const p=placket(.028+k*.0119);
          hardware.box(0xb89965,p[0],p[1],p[2]+.004,.0049,.0024,.0038);
        }
      } else if(s<0) {
        for(const t of [.117,.284,.446,.61,.761]) {
          const [x,y,z]=surface(-.18,t,.007);
          hardware.oval(0x373539,x,y,z,.007,.007,.003,12,5);
          hardware.oval(0x07090a,x,y,z+.002,.0049,.0049,.002,10,4);
        }
      }
      // Piped sloping pocket, side seam and twin rows of top stitching.
      const p=t=>surface(s*(.87-.14*t),.177+t*.236,.003);
      trim.tube(0x0d1622,range(21,p),.0067);
      trim.tube(0x506072,range(21,t=>surface(s*(.895-.14*t),.177+t*.236,.006)),.0011,5);
      trim.tube(0x171d27,range(32,t=>surface(s*1.53,.045+t*.74,.002)),.0024,5);
      if(hq) {
        const a=surface(s*.26,.854,.009), b=surface(s*.56,.805,.017), c=surface(s*.67,.919,.018);
        const d=surface(s*1.23,.953,.01);
        trim.quad(a,b,c,d,0x35323b);
        trim.tube(0x4a4652,[a,b,c],.0019,5);
      }
    }
    for(const q of [.12,.84]) {
      const line=s=>surface(PI+(s-.5)*2.66,q+.026*(2*s-1)**2,.0045);
      trim.tube(dark,range(49,line),.0024,6);
      for(let j=0;j<52;j++)trim.line(hq?0x3a363d:0x777061,line(j/52),line((j+.58)/52),.00058,4);
    }
    const collar=(a,t)=>{
      const theta=.251+a*(tau-.502);
      const at=surface(theta,.962+.038*t,.003+.009*t);
      at[1]+=.013*t;
      return at;
    };
    trim.grid(128,7,(s,t,i)=>trim.vertex(collar(s,t),dark,s,t,(.71+.43*t)*(i%2?.84:1.15)));
    // Ribbed undershirt and rolled collar lining meet the neckline through the head turn.
    trim.grid(56,5,(s,t)=>{
      const a=s*tau,p=surface(a,.999,.005);
      trim.vertex([mix(p[0],-.004+.052*sin(a),t),p[1]+.008-.024*t,
        mix(p[2],-.005+.045*cos(a),t)],hq?0x16151d:0x35392c,s,t,.92-.47*t);
    });
    for(const s of [0,1])trim.tube(0x131924,range(8,t=>collar(s,t)),.0034,6);
    trim.tube(hq?0x36323b:0xb69468,range(66,t=>collar(t,.82)),.0025);
    trim.tube(0x101928,range(66,t=>collar(t,1)),.003);
    const pull=surface(hq?.33:-.328,hq?.749:.041,.016);
    hardware.loop(hq?0xd3d1cb:0xe3b358,...pull,.006,.014,.0018,14);
    trim.build('Collar • yoke • welt pockets',surfaceMaterial('weave'),skin);
    hardware.build('Zip • buttons',fabric({roughness:.36,metalness:.44}),skin);
  }

  // Centreline is sampled in anatomical space. Sections stay perpendicular through the elbow.
  function limbFrame(path,t) {
    const point=u=>V(curve(path,u,1),curve(path,u,2),curve(path,u,3));
    const center=point(t);
    // Spread a change of direction over the elbow width instead of making
    // adjacent cloth rings turn sharply enough to intersect each other.
    const axis=point(min(1,t+.132)).sub(point(max(0,t-.132))).normalize();
    const cross=V().crossVectors(V(0,0,1),axis).normalize();
    const front=V().crossVectors(axis,cross).normalize();
    return (a,w,h)=>center.clone().addScaledVector(cross,w*sin(a)).addScaledVector(front,h*cos(a));
  }
  function limbs(skin,hq,texture) {
    const f=new Form(true), accents=new Form(true), sole=new Form(true);
    const sleeves=new Form(true),weights=[];
    for(const s of [-1,1]) {
      const shoulder=hq?.165:.187, elbow=hq?.318:.343, wrist=hq?.501:.506;
      const rise=hq?.069:0,side=s===1?0:4;
      const sleeve=[
        [0,s*(shoulder-.062),1.366+rise,-.024,.04],
        [.1,s*shoulder,1.342+rise,-.028,.087],
        [.2,s*(shoulder+.043),1.308+rise,-.029,.087],
        [.381,s*(elbow-.043),1.227+rise,-.042,.079],
        [.514,s*elbow,1.168+rise,-.044,.078],
        [.7,s*mix(elbow,wrist,.404),1.101+rise,-.027,.075],
        [.87,s*(wrist-.051),1.049+rise*.56,.001,.062],
        [.91,s*(wrist-.04),1.042+rise*.36,.005,.052],
        [.93,s*(wrist-.033),1.033+rise*.21,.01,.043],
        [1,s*wrist,1.005+rise*.04,.017,.038]
      ];
      const jacketColor=hq?0x232126:0x243042;
      const armRig=t=>t<.22?between(11,13+side,smooth(0,.206,t)):
        t<.76?between(13+side,14+side,smooth(.395,.61,t)):between(14+side,15+side,smooth(.928,1.04,t)*.52);
      function arm(t,a,plus=0) {
        const r=curve(sleeve,t,4)*(hq?.932:1),h=smooth(.08,.3,t)*smooth(.934,.9,t);
        const folds=h*(.0036*sin(t*41+4.3*sin(a*2+t*6))+.0029*sin(a*10-t*18)+
          .0031*bump(t,.57,.22)*sin(65*t+4.6*cos(a))+.003*sin(a*8+5*t)*bump(t,.87,.081));
        return limbFrame(sleeve,t)(a,r+folds+plus,r*.988+folds+plus);
      }
      sleeves.grid(36,68,(u,t)=>{
        const a=tau*u,k=(t>.914?.62:.99)+.062*sin(7.5*a+.54*t);
        const v=1-((hq?627:0)+129+408*t)/1254;
        const x=(939+164*sin(a-.96*s)+14*sin(t*7+a))/1254;
        sleeves.vertex(arm(t,a),jacketColor,x,v,k,armRig(t));
        weights.push(.894*smooth(0,.178,t)*smooth(.926,.849,t));
      },false,true);
      accents.tube(0x414951,range(42,t=>arm(.17+t*.73,-s*1.72,.0017)),t=>{
        accents.rig=armRig(.17+t*.73);return .00125;
      },5);
      for(let j=0;j<24;j++){
        const q=.17+.027*j;
        accents.rig=armRig(q);
        accents.line(0x726753,arm(q,-s*1.771,.0021),arm(q+.013,-s*1.771,.0021),.00078,4);
      }
      for(const j of [.919,.966,.988]){
        accents.rig=armRig(j);
        accents.tube(!hq&&j===.966?0xc49b5d:0x141c28,range(28,t=>arm(j,t*tau,.001)),.0022,6,true);
      }
      const thigh=1+side, shin=2+side;
      const leg=[
        [0,.129,-.05,.073,.083],[.069,.127,-.048,.078,.084],[.156,.124,-.049,.071,.079],
        [.305,.118,-.045,.074,.079],[.425,.116,-.026,.073,.082],
        [.493,.114,-.014,.075,.082],[.615,.108,-.003,.084,.094],
        [.737,.102,.003,.098,.114],[.837,.096,-.013,.109,.130],
        [.923,.094,-.003,.101,.129],[1,.093,.003,.086,.122]
      ];
      const trouser=hq?0x23232a:0x303440;
      const legRig=t=>t>.828?between(thigh,0,smooth(.83,.995,t)):
        between(shin,thigh,smooth(.343,.539,t));
      const pants=(t,a,offset=0)=>{
        const height=.082+t*(hq?.905:.846),centre=s*curve(leg,t);
        const wave=(.0043*sin(t*62+3*sin(a)+.83*s)+.0025*sin(t*91+4*cos(2*a)))*(
          .12+.99*bump(t,.066,.105)+1.15*bump(t,.426,.087))+.0022*sin(a*7+t*9);
        const r=wave+offset;
        return [centre+(curve(leg,t,3)+r)*sin(a),height,curve(leg,t,2)+(curve(leg,t,4)+r)*cos(a)];
      };
      f.grid(30,68,(u,t)=>f.vertex(pants(t,u*tau),trouser,u,t,.94+.064*cos(u*21),legRig(t)),false,true);
      accents.rig=(_,y)=>legRig((y-.082)/(hq?.905:.846));
      accents.tube(0x232730,range(54,t=>pants(t*.94,s*1.67,.001)),.0018,5);
      for(const y of [.015,.029]) accents.tube(0x46434b,range(29,t=>pants(y,t*tau,.001)),.0014,5,true);
      // Leather uppers, layered welt, heel strip, five cross-laces and toe panel.
      const shoeBind=fixed(3+side);
      sole.rig=accents.rig=shoeBind;
      const shoe=(a,t,extra=0)=>{
        const width=(.065+extra)*(.93+.13*cos(a));
        return [s*.136+width*sin(a)+s*cos(a)*.035,.011+t*.109,
          .011+(.143+extra)*cos(a)];
      };
      sole.grid(34,6,(u,t)=>sole.vertex(shoe(u*tau,t*.24,.003),t<.41?0x121520:0x756558),false,true);
      sole.grid(34,14,(u,t)=>{
        const a=u*tau,p=shoe(a,.236);
        p[0]=mix(p[0],.128*s,t*t);p[2]=mix(p[2],-.046,t*t);
        p[1]+=.087*t-.038*t*cos(a);
        sole.vertex(p,hq?0x161820:0x262831);
      },false,true);
      sole.oval(0x171921,.134*s,.014,.006,.069,.016,.139,18,6);
      accents.tube(0x9a8063,range(36,t=>shoe(t*tau,.24,.002)),.0017,6,true);
      for(let k=0;k<5;k++){
        const x=s*(.14+.003*k),y=.112-.006*k,z=-.003+k*.016;
        for(const d of [-1,1])accents.line(0x686672,[x-.031,y,z],[x+.031,y-.002,z+.009*d],.0024,5);
      }
    }
    // A short seat panel covers the gap between the leg tubes as the stride opens.
    f.rig=fixed(0);
    f.grid(32,12,(u,t)=>{
      const a=u*tau, w=.173+.026*t;
      f.vertex([w*sin(a),.742+t*.153+(hq?.043:0)+.028*sin(a)**2,-.009+(.062+.059*t)*cos(a)],
        hq?0x222229:0x2d3039);
    },false,true);
    painted(sleeves,'Sleeves • fitted fabric',skin,texture,weights,true);
    f.build('Trouser folds',surfaceMaterial('weave'),skin);
    accents.build('Bound seams • cuffs • laces',surfaceMaterial('weave'),skin);
    sole.build('Shoes • stacked soles',surfaceMaterial('weave',{roughness:.56}),skin);
  }

  function hands(skin,hq) {
    const f=new Form(true), watch=new Form(true);
    const skinTone=hq?0xbd886b:0xc69377;
    for(const side of [-1,1]) {
      const hand=side===1?15:19;
      f.rig=fixed(hand);
      const wrist=V(side*(hq?.501:.506),1.004+(hq?.003:0),.017);
      const direction=V(side*.616,-.708,.35).normalize();
      const outside=V(side*.767,.667,0).normalize();
      const across=V().crossVectors(outside,direction).multiplyScalar(-side);
      const pt=(d,x,z)=>wrist.clone().addScaledVector(direction,d).addScaledVector(across,x).addScaledVector(outside,z);
      const palm=[[-.034,.027,.024],[0,.033,.026],[.041,.043,.025],[.077,.044,.021],[.093,.037,.014],[.098,.026,.005]];
      f.grid(20,16,(u,t)=>{
        const a=u*tau,d=mix(-.034,.098,t);
        f.vertex(pt(d,curve(palm,d)*sin(a),curve(palm,d,2)*cos(a)),skinTone);
      },side===1,true);
      // Three phalanges per finger, with a separate thumb wrapping around the handlebar.
      for(let j=0;j<4;j++) {
        const w=(j-1.5)*.0202, l=[.055,.071,.079,.072][j],r=[.0083,.0092,.0094,.0091][j];
        const bend=hq?1.72:1.07;
        const points=range(10,t=>pt(.079+l*Math.sin(t*bend)/bend*1.24,w*(1+.08*t),
          .003-l*(1-Math.cos(t*bend))*.97/bend));
        f.tube(skinTone,points,(t)=>r*(1.16-.291*t+.057*cos(4*PI*t)),12);
        const tip=points.at(-1);
        f.oval(skinTone,tip.x,tip.y,tip.z,r*.864,r*.91,r*.868,10,7);
        const joint=points[1];
        f.oval(skinTone,joint.x,joint.y,joint.z,r*1.27,r*1.26,r*1.24,12,8);
        // Slightly domed nail plates and the fold over each middle joint.
        f.grid(7,5,(s,t)=>{
          const a=-.69+1.38*s;
          const q=mix(8.29,10,t),start=Math.min(9,Math.floor(q));
          const base=points[start].clone().lerp(points[start+1],q-start);
          const axis=points[10].clone().sub(points[8]).normalize();
          const normal=V().crossVectors(across,axis).normalize().multiplyScalar(side);
          if(normal.dot(outside)<0)normal.negate();
          base.addScaledVector(across,r*sin(a)*(.82+.18*sin(PI*t)));
          base.addScaledVector(normal,r*(.971+.02*t)*cos(a));
          f.vertex(base,0xe0aca1);
        });
      }
      const thumb=pt(.092,.053,-.042);
      f.tube(skinTone,[pt(.024,.018,-.003),pt(.05,.041,-.009),pt(.073,.054,-.023),thumb],
        t=>.016-.006*t,10);
      f.oval(skinTone,thumb.x,thumb.y,thumb.z,.01,.01,.01,9,6);
      if(side!==1 || hq) continue;
      watch.rig=between(14,15,.52);
      const ring=(t,d,r)=>pt(d,r*.88*sin(t*tau),r*.88*cos(t*tau));
      for(let j=0;j<27;j++){
        const a=j/27,b=(j+.94)/27;
        for(const [h,l,r] of [[-.034,-.025,.052],[-.025,-.014,.054],[-.014,-.005,.052]]) {
          const piece=(u,v)=>ring(mix(a,b,u),mix(h,l,v),r+.0014*sin(u*PI));
          watch.grid(3,1,(u,t)=>watch.vertex(piece(u,t),t?0xfad271:0xbf842a));
          watch.quad(piece(0,0),piece(1,0),ring(b,h,r-.005),ring(a,h,r-.005),0x99602a);
        }
      }
      const dial=(t,r,z)=>pt(-.018+r*cos(t*tau),r*sin(t*tau),z*.89);
      const bezel=(r,z,w,c)=>watch.tube(c,range(36,t=>dial(t,r,z)),w,7,true);
      watch.grid(42,5,(u,t)=>watch.vertex(dial(u,.026,.046+t*.014),0xad7428));
      bezel(.026,.047,.0028,0xb47a2b);
      watch.dialPivot=watch.size;
      watch.grid(40,2,(u,t)=>watch.vertex(dial(u,t*.026,.060),0x372823));
      watch.line(0xefa641,dial(.75,.024,.054),dial(.75,.034,.054),.0042,10);
      bezel(.026,.059,.0039,0xe9ae3f);bezel(.022,.061,.00085,0xffec93);
      for(let k=0;k<60;k++){
        const major=k%5===0;
        watch.line(major?0xffdf70:0xd3aa55,dial(k/60,major?.017:.0198,.061),dial(k/60,.021,.061),
          major?.00083:.000228,5);
      }
      for(const [a,r] of [[.1,.014],[.796,.018]])watch.line(0xfff9d9,dial(0,0,.062),dial(a,r,.062),.0011);
      watch.line(0xe0592a,dial(.942,.004,.0631),dial(.442,.019,.0631),.000417);
      const centre=dial(0,0,.063);
      watch.oval(0xffd967,centre.x,centre.y,centre.z,.00185,.00185,.00185,12,6);
    }
    const pair=f.build('Hands • curled fingers',surfaceMaterial('skin',{color:rgb(0xf5efec),roughness:.69}),skin);
    // The separate full-body rig uses its own hands when the handlebars are absent.
    if(hq){pair.visible=false;pair.userData.unmounted=true;}
    if(watch.size) {
      const piece=watch.build('Gold link watch • indices and hands',fabric({metalness:.55,roughness:.25,emissive:0x1e1003}),skin);
      piece.userData.dialPivot=watch.dialPivot;
    }
  }
  async function dress(actor,kind) {
    const [faces,clothing]=await ready;
    const rig=actor.userData;
    const hq=Number(kind==='huaqiang');
    const skin=rig.model.getObjectByName(hq?'Huaqiang':'HaogeReviewed');
    if(!skin?.isSkinnedMesh || skin.skeleton.bones[21].name!=='Head')throw Error('Unexpected cast skeleton');
    const oldWatch=rig.model.getObjectByName('LeftHand')?.userData.haogeWatchGroup;
    if(oldWatch)oldWatch.visible=false;
    if(rig.setKnifeVisible)rig.setKnifeVisible(false);
    // The driver retains morphs, reference points, ground contact and its animation clips.
    // Only the new purpose-built surfaces are drawn.
    skin.visible=false;
    rig.blink=face(skin,hq,faces);
    jacket(skin,hq,clothing);limbs(skin,hq,clothing);
    hands(skin,hq);
    rig.tailored=true;
  }
  function grip(holder) {
    // Both grips and the rider share a moving frame. Lock the fingertips to the actual
    // cylinder axis, spanning the forearm-to-grip gap with the metacarpal surface.
    holder.updateWorldMatrix(true,true);
    const f=new Form(), tone=0xbc8c70;
    for(const side of [-1,1]) {
      const grip=holder.getObjectByName(side===1?'HandleRight':'HandleLeft');
      const p=grip?holder.worldToLocal(grip.getWorldPosition(V())):V(side*.31,1.27,-.78);
      const gx=p.x+.031*side;
      const wrist=V(.332*side,1.183,-.434);
      const radius=[[0,.037,.038],[.35,.043,.037],[.75,.052,.032],[.936,.051,.024],[1,.047,.012]];
      f.grid(20,15,(u,t)=>{
        const a=u*tau,center=V(gx,p.y+.034,p.z+.006);
        const q=wrist.clone().lerp(center,t);
        q.x+=curve(radius,t,1)*sin(a);
        q.y+=curve(radius,t,2)*cos(a)+.007*sin(PI*t);
        f.vertex(q,tone,u,t,.81+.17*cos(a));
      },false,true);
      f.oval(tone,gx,p.y+.026,p.z+.014,.052,.023,.026,16,9);
      for(let i=0;i<4;i++) {
        const x=gx+(i-1.5)*.024;
        const path=range(11,t=>{
          const angle=t*3.6-.56;
          return [x,p.y+.034*cos(angle),p.z-.033*sin(angle)];
        });
        f.tube(tone,path,t=>.0135-.0033*t,9);
        f.oval(tone,...path[11],.0104,.0102,.011,8,5);
        f.oval(tone,...path[1],.0136,.018,.021,12,8);
        f.oval(tone,x,p.y+.035,p.z+.021,.014,.014,.022,12,8);
      }
      const thumb=[[gx-.027*side,p.y+.015,p.z+.068],[gx-.048*side,p.y+.005,p.z+.04],
        [gx-.051*side,p.y-.026,p.z+.026],[gx-.036*side,p.y-.035,p.z+.003]];
      f.tube(tone,thumb,.015,10);
      f.oval(tone,gx-.033*side,p.y+.009,p.z+.047,.021,.023,.027);
      f.oval(tone,...thumb[3],.014,.014,.014);
    }
    holder.add(f.build('Rider • sculpted grip',fabric({roughness:.73})));
  }
  return {dress,grip};
})(THREE,SummerGeometry);
