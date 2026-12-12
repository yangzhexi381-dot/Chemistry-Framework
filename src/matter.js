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
  function box(points,lo,hi){
    for(let k=0;k<8;k++)for(let j=0;j<3;j++)if(!(k>>j&1)){
      const a=lo.map((v,i)=>k>>i&1?hi[i]:v),b=a.slice();b[j]=hi[j];
      line(points,a,b,.008,'8aaebd',46);
    }
  }
  function gas(n,count){
    const pts=[],rand=random();
    box(pts,[-1.44,-.91,-.91],[1.44,.91,.91]);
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
  function chain(c,b,low){
    const pts=[],rand=random(),n=c.length;
    const step=Math.min(1.07,2.95/Math.max(1,n-1)),size=Math.min(.86,step*1.22);
    const max=Math.max(...c.map(Math.abs));
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*step,amp=Math.abs(c[i])/max;
      if(i&&b>0)line(pts,[x-step,0,0],[x,0,0],(.022+.018*b)*size,'a3bace',32);
      pts.push([x,0,0,.105*size,white]);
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
      pts.push([i*.4,-.3-j*.4,k*.4,.193,'8096ae']);
    for(let i=0;i<9;i++)pts.push([i%3-1,.21+(i*7%9)*.105,Math.sin(i*4)*.78,.105,'b1efff']);
    return pts;
  }
  Object.assign(CFSpace,{gas,chain,density,water,surface});
})();
