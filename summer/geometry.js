/* Geometric primitives in metres. Parametric pieces share one set of buffers per material.
   The same builder creates rigid street props and surfaces bound to the original GLB rig. */
window.SummerGeometry=(function(T){
  'use strict';
  const tau=Math.PI*2;
  const {sin,cos,abs,sqrt,max,min,pow,exp}=Math;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const xyz=a=>new T.Vector3(...a);
  const clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const bump=(x,c,w)=>exp(-((x-c)*(x-c))/(w*w));
  const cache=new Map();
  function rgb(c) {
    if(typeof c!=='number')return c;
    if(!cache.has(c))cache.set(c,new T.Color(c).convertSRGBToLinear());
    return cache.get(c);
  }
  function curve(rows,x,j=1) {
    let a=0;
    while(a<rows.length-2&&x>rows[a+1][0])a++;
    const p=rows[a],q=rows[a+1],b=rows[Math.max(0,a-1)],c=rows[Math.min(rows.length-1,a+2)];
    const h=q[0]-p[0],t=clamp((x-p[0])/h);
    const l=h*(q[j]-b[j])/(q[0]-b[0]),r=h*(c[j]-p[j])/(c[0]-p[0]);
    return mix(p[j],q[j],t*t*(3-2*t))+t*(1-t)*((1-t)*l-t*r);
  }
  function tex(source) {
    return new Promise((resolve,reject)=>new T.TextureLoader().load(window.SUMMER_OBJECTS?.[source]||source,t=>{
      t.encoding=T.sRGBEncoding; t.anisotropy=4; resolve(t);
    },undefined,reject));
  }
  const fixed=i=>[i,i,0];
  const between=(a,b,t)=>[a,b,clamp(t)];
  const detailLevels=new WeakMap();
  function raceDetail(mesh,playing) {
    const levels=detailLevels.get(mesh);
    if(levels)mesh.geometry.setIndex(playing?levels.race:levels.close);
  }
  class Form {
    constructor(skinned=false) {
      this.positions=[]; this.colors=[]; this.uvs=[]; this.index=[]; this.seams=[];
      this.skinned=skinned;this.joints=[];this.weights=[];this.rig=fixed(0);this.denseGrids=[];
    }
    get size(){return this.positions.length/3;}
    vertex(p,color=0xffffff,u=0,v=0,k=1,bind=this.rig) {
      if(!Array.isArray(p)) p=[p.x,p.y,p.z];
      this.positions.push(p[0],p[1],p[2]);
      const c=rgb(color);
      this.colors.push(c.r*k,c.g*k,c.b*k);this.uvs.push(u,v);
      if(this.skinned) {
        const [j,h,t]=typeof bind==='function'?bind(...p):bind;
        this.joints.push(j,h,0,0);this.weights.push(1-t,t,0,0);
      }
    }
    quad(a,b,c,d,col,uv=[0,0,1,1],k=1) {
      const i=this.size;
      this.vertex(a,col,uv[0],uv[1],k);this.vertex(b,col,uv[2],uv[1],k);
      this.vertex(c,col,uv[2],uv[3],k);this.vertex(d,col,uv[0],uv[3],k);
      this.index.push(i,i+1,i+2,i,i+2,i+3);
    }
    grid(nx,ny,emit,reverse=false,weld=false) {
      const start=this.size,n=nx+1;
      if(this.skinned&&nx>=24&&ny>=24)
        this.denseGrids.push({offset:this.index.length,start,nx,ny,reverse});
      for(let iy=0;iy<=ny;iy++) {
        for(let ix=0;ix<=nx;ix++) {
          const i=start+iy*n+ix;
          emit(ix/nx,iy/ny,ix,iy);
          if(ix<nx&&iy<ny) {
            if(reverse)this.index.push(i,i+n,i+1,i+1,i+n,i+n+1);
            else this.index.push(i,i+1,i+n,i+1,i+n+1,i+n);
          }
        }
        if(weld)this.seams.push(start+iy*n,start+iy*n+nx);
      }
    }
    oval(col,x,y,z,a,b=a,c=a,n=12,m=8,k=1) {
      this.grid(n,m,(s,t)=>{
        const l=s*tau,h=(t-.5)*Math.PI;
        this.vertex([x+a*sin(l)*cos(h),y+b*sin(h),z+c*cos(l)*cos(h)],col,s,t,k);
      },false,true);
    }
    box(col,x,y,z,w,h,d,roll=0,pitch=0,yaw=0,k=1) {
      const cr=cos(roll),sr=sin(roll),cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
      const v=[];
      for(const c of [-d/2,d/2])for(const b of [-h/2,h/2])for(const a of [-w/2,w/2]){
        const xx=a*cr-b*sr,yy=a*sr+b*cr,zz=c*cp+yy*sp;
        v.push([x+xx*cy+zz*sy,y+yy*cp-c*sp,z+zz*cy-xx*sy]);
      }
      for(const f of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]]) {
        this.quad(v[f[0]],v[f[1]],v[f[2]],v[f[3]],col,undefined,k);
      }
    }
    // Parallel transport of the cross-section keeps cuffs, bent pipes and fingers untwisted.
    tube(col,path,radius,segments=8,closed=false,cap=true) {
      const points=path.map(p=>Array.isArray(p)?xyz(p):p),n=points.length;
      let tangent=points[1].clone().sub(points[0]).normalize();
      let u=V().crossVectors(tangent,abs(tangent.y)>.9?V(0,0,1):V(0,1,0)).normalize();
      const start=this.size;
      this.grid(segments,n-1,(s,t,i,j)=>{
        if(!i) {
          const p=points[j===0?(closed?n-2:0):j-1];
          const q=points[j+1===n?(closed?1:n-1):j+1];
          const next=q.clone().sub(p).normalize();
          u.applyQuaternion(new T.Quaternion().setFromUnitVectors(tangent,next)).normalize();
          tangent=next;
        }
        const r=typeof radius==='function'?radius(t,j):radius;
        const v=V().crossVectors(u,tangent);
        this.vertex(points[j].clone().addScaledVector(u,r*cos(s*tau)).addScaledVector(v,r*sin(s*tau)),col,s,t);
      },false,true);
      if(!closed&&cap){
        const end=start+(segments+1)*(n-1);
        for(let k=1;k<segments-1;k++)this.index.push(start,start+k,start+k+1,end,end+k+1,end+k);
      }
    }
    line(c,a,b,r,n=7) {this.tube(c,[a,b],r,n);}
    loop(c,x,y,z,rx,ry,r,n=28,plane=0) {
      const pts=Array.from({length:n+1},(_,j)=>{
        const a=tau*j/n;
        if(plane===0)return [x+rx*sin(a),y+ry*cos(a),z];
        if(plane===1)return [x+rx*sin(a),y,z+ry*cos(a)];
        return [x,y+rx*sin(a),z+ry*cos(a)];
      });
      this.tube(c,pts,r,6,true);
    }
    build(name,material,skin=null) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2));
      g.setIndex(this.index);
      g.computeVertexNormals();
      const n=g.attributes.normal;
      for(let i=0;i<this.seams.length;i+=2) {
        const a=this.seams[i],b=this.seams[i+1];
        const v=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize();
        n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
      }
      let mesh;
      if(skin) {
        g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4));
        g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4));
        mesh=new T.SkinnedMesh(g,material);
        mesh.bind(skin.skeleton,skin.bindMatrix);
        mesh.frustumCulled=false;
        mesh.position.copy(skin.position);mesh.quaternion.copy(skin.quaternion);mesh.scale.copy(skin.scale);
        skin.parent.add(mesh);
      } else mesh=new T.Mesh(g,material);
      mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
      // At chase distance a whole head is only a few dozen pixels high. Reuse all
      // vertex attributes and the skeleton, changing only the indices on dense grids.
      if(this.denseGrids.length) {
        const indices=[];
        let cursor=0;
        for(const {offset,start,nx,ny,reverse} of this.denseGrids){
          while(cursor<offset)indices.push(this.index[cursor++]);
          for(let y=0;y<ny;y+=2)for(let x=0;x<nx;x+=2) {
            const a=start+y*(nx+1)+x,b=a+min(2,nx-x);
            const c=a+min(2,ny-y)*(nx+1),d=c+b-a;
            if(reverse)indices.push(a,c,b,b,c,d);
            else indices.push(a,b,c,b,d,c);
          }
          cursor=offset+nx*ny*6;
        }
        while(cursor<this.index.length)indices.push(this.index[cursor++]);
        detailLevels.set(mesh,{close:g.index,race:new T.BufferAttribute(new g.index.array.constructor(indices),1)});
      }
      return mesh;
    }
  }
  return {Form,tex,V,xyz,clamp,mix,smooth,bump,curve,rgb,between,fixed,tau,raceDetail};
})(THREE);
