/* Deterministic spatial glyphs. Lengths are display coordinates except for the
   H2+ density sampler, which passes bohr coordinates to the original solver. */
(() => {
  const cyan='75ebff',amber='ffb369',white='ecf8ff';
  function random(){
    let s=781;
    return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  }
  function line(points,a,b,r=.013,c='6199ae',steps=32){
    for(let i=0;i<=steps;i++)points.push([...a.map((x,j)=>x+(b[j]-x)*i/steps),r,c,.8]);
  }
  const {plain,ceramic,alloy,glass,light}=CFSpace.materials;
  function quad(mesh,a,b,c,d,color,alpha=1,material=plain){
    mesh.push({vertices:[a,b,c,d],color,alpha,material});
  }
  function block(mesh,[x,y,z],[u,v,w],[top,front,side],material=alloy){
    quad(mesh,[x,v,z],[u,v,z],[u,v,w],[x,v,w],top,1,material);
    quad(mesh,[x,y,z],[u,y,z],[u,y,w],[x,y,w],side,1,material);
    quad(mesh,[x,y,w],[u,y,w],[u,v,w],[x,v,w],front,1,material);
    quad(mesh,[x,y,z],[u,y,z],[u,v,z],[x,v,z],side,1,material);
    quad(mesh,[x,y,z],[x,y,w],[x,v,w],[x,v,z],front,1,material);
    quad(mesh,[u,y,z],[u,y,w],[u,v,w],[u,v,z],side,1,material);
  }
  function rim(x,y,z,corner){
    return [[-x+corner,-z],[x-corner,-z],[x,-z+corner],[x,z-corner],
      [x-corner,z],[-x+corner,z],[-x,z-corner],[-x,-z+corner]].map(([a,b])=>[a,y,b]);
  }
  function skin(mesh,inner,outer,color,material){
    for(let i=0;i<inner.length;i++){
      const next=(i+1)%inner.length;
      quad(mesh,inner[i],inner[next],outer[next],outer[i],Array.isArray(color)?color[i%color.length]:color,1,material);
    }
  }
  function floorGrid(mesh,y,x,z,step,appearance){
    const [base,edge,wall,grid,accent]=appearance;
    const top=rim(x-.055,y,z-.055,.16);
    const outer=rim(x,y-.04,z,.18);
    const bottom=rim(x-.07,y-.22,z-.07,.17);
    const foot=rim(x-.17,y-.31,z-.17,.11);
    skin(mesh,top,outer,[edge,wall,edge,wall],alloy);
    skin(mesh,outer,bottom,[wall,edge,wall,edge],ceramic);
    skin(mesh,bottom,foot,wall,alloy);
    for(let i=0;i<top.length;i++){
      mesh.push({vertices:[top[i],top[(i+1)%top.length],[0,y,0]],color:base,alpha:1,material:ceramic});
    }
    const yGrid=y+.002,xGrid=x-.23,zGrid=z-.23;
    for(let i=-xGrid+step;i<xGrid-.02;i+=step)
      quad(mesh,[i,yGrid,-zGrid],[i+.009,yGrid,-zGrid],[i+.009,yGrid,zGrid],[i,yGrid,zGrid],grid);
    for(let i=-zGrid+step;i<zGrid-.02;i+=step)
      quad(mesh,[-xGrid,yGrid,i],[xGrid,yGrid,i],[xGrid,yGrid,i+.009],[-xGrid,yGrid,i+.009],grid);
    skin(mesh,rim(x-.14,yGrid,z-.14,.13),rim(x-.115,yGrid,z-.115,.13),accent,alloy);
    for(const side of [-1,1]){
      const edgeZ=side*(z-.18),lipZ=side*(z-.215);
      for(let i=-2;i<=2;i++){
        const start=i*.105-.033,end=start+.054;
        quad(mesh,[start,yGrid,edgeZ],[end,yGrid,edgeZ],[end,yGrid,lipZ],[start,yGrid,lipZ],accent,1,light);
      }
      const frontZ=side*(z-.025);
      quad(mesh,[-x*.69,y-.088,frontZ],[x*.69,y-.088,frontZ],
        [x*.69,y-.109,frontZ],[-x*.69,y-.109,frontZ],accent,1,light);
    }
  }
  const settings=[
    ['1a334e','526d86','193046','314962','69aabd'],
    ['204344','597773','1b3439','3a595a','78b3a8'],
    ['263854','5c738c','243045','3b526d','82aaca'],
    ['334b60','708897','2a3b4b','4a6270','a7bfca'],
    ['264247','5d7c80','253739','456267','85bab4']
  ].map((appearance,id)=>{
    const mesh=[];
    if(id===4){
      const rails=['95b7bd','4d7279','324e60'];
      for(const y of [-.91,.91]){
        for(const x of [-1.44,1.44])
          block(mesh,[x-.018,y-.016,-.91],[x+.018,y+.016,.91],rails);
        for(const z of [-.91,.91])
          block(mesh,[-1.44,y-.016,z-.018],[1.44,y+.016,z+.018],rails);
      }
      for(const x of [-1.44,1.44])for(const z of [-.91,.91]){
        block(mesh,[x-.02,-.91,z-.02],[x+.02,.91,z+.02],rails);
        for(const y of [-.91,.91]){
          block(mesh,[x-.051,y-.036,z-.051],[x+.051,y+.036,z+.051],rails);
        }
      }
      for(const z of [-.907,.907])
        quad(mesh,[-1.42,-.89,z],[1.42,-.89,z],[1.42,.89,z],[-1.42,.89,z],'72b7c6',.09,glass);
      for(const x of [-1.437,1.437])
        quad(mesh,[x,-.89,-.89],[x,-.89,.89],[x,.89,.89],[x,.89,-.89],'72b7c6',.085,glass);
      floorGrid(mesh,-.94,1.57,1.04,.29,appearance);
    }else{
      const halfWidth=id===2?1.86:1.58,halfDepth=id===0?1.18:1.34;
      floorGrid(mesh,id===3?-1:-1.25,halfWidth,halfDepth,.28,appearance);
    }
    return mesh;
  });
  function gas(n,count){
    const pts=[],rand=random();
    for(let i=0;i<count;i++){
      const k=i*37%count,x=(k%5-2)*.54+(rand()-.5)*.18,
        y=(Math.floor(k/5)%4-1.5)*.42+(rand()-.5)*.18,
        z=(Math.floor(k/20)-(count/20-1)/2)*.44+(rand()-.5)*.18;
      for(const d of i<n?[-.066,.066]:[0])pts.push([x+d,y+d*.5,z,.083,i<n?cyan:amber]);
    }
    return pts;
  }
  function density(R,state,low){
    const points=[],rand=random(),m=low?14:22,range=3.4;
    const scale=1.4/(R/2+1.65);
    const samples=[];
    let total=0;
    for(const side of [-1,1]){
      const nucleus=side*R/2;
      points.push([nucleus*scale,0,0,.048,'ffcd77']);
      for(let i=0;i<m;i++)for(let j=0;j<m;j++)for(let k=0;k<m;k++){
        const u=t=>((t+.5)/m*2-1)*range;
        const x=nucleus+u(i),y=u(j),z=u(k);
        if(side*x<0)continue;
        total+=CFModels.h2plus.density({R,state,x,y,z});
        samples.push([x,y,z,total]);
      }
    }
    const count=low?1800:6000;
    let index=0;
    for(let i=0;i<count;i++){
      const q=(i+rand())/count*total;
      while(index<samples.length-1&&samples[index][3]<q)index++;
      const pos=samples[index].slice(0,3).map(x=>(x+(rand()-.5)*2*range/m)*scale);
      points.push([...pos,low?.018:.012,cyan,.36]);
    }
    return points;
  }
  function chain(c,b,low,distribution){
    const pts=[],rand=random(),n=c.length;
    const step=Math.min(1.07,2.95/Math.max(1,n-1)),size=Math.min(.86,step*1.22);
    const max=Math.max(...c.map(Math.abs));
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*step,amp=Math.abs(c[i])/max;
      if(i&&b>0)line(pts,[x-step,0,0],[x,0,0],(.022+.018*b)*size,'a3bace',32);
      pts.push([x,0,0,.105*size,white]);
      if(distribution){
        const height=distribution[i]*1.65;
        if(height>1e-8){
          line(pts,[x,0,0],[x,height,0],.053*size,'bfa0ef',60);
          pts.push([x,height,0,.088*size,'dfcaff']);
        }
        continue;
      }
      if(amp<1e-8)continue;
      for(const sign of [-1,1]){
        const tint=c[i]*sign>0?cyan:amber;
        const a=size*Math.sqrt(amp);
        const count=Math.ceil((low?480:1550)*amp/Math.sqrt(n));
        for(let j=0;j<count;j++){
          const t=rand(),phi=rand()*2*Math.PI;
          const radius=.41*a*Math.sqrt(t)*(1-t*t)*Math.sqrt(rand());
          pts.push([x+radius*Math.cos(phi),sign*(.055+1.02*t)*a,radius*Math.sin(phi),.017+.009*a,tint,.55]);
        }
      }
    }
    return pts;
  }
  function water(model){
    const pts=[],coords=model.atoms.map(a=>[a.position[0],a.position[2]-.32,a.position[1]]);
    coords.forEach((p,i)=>{
      if(i)line(pts,coords[0],p,.087,'aec8d6',26);
      pts.push([...p,i?.22:.39,i?white:'ff736c']);
    });
    line(pts,[0,-1.2,0],[0,1.24,0],.012,cyan);
    return pts;
  }
  function surface(){
    const pts=[];
    for(let j=0;j<2;j++)for(let i=-3;i<=3;i++)for(let k=-2;k<=2;k++)
      pts.push([i*.4,-.3-j*.4,k*.4,.193,j?'5d778b':'9cb3c7']);
    for(let i=0;i<9;i++)pts.push([i%3-1,.21+(i*7%9)*.105,Math.sin(i*4)*.78,.105,'b1efff']);
    return pts;
  }
  Object.assign(CFSpace,{gas,chain,density,water,surface,quad,block,setting:id=>settings[id]});
})();
