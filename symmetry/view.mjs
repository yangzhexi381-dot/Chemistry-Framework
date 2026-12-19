import {apply, rotation, multiply, unit} from '../src/models/molecular-symmetry.mjs?v=phase-b';

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const colors={
  O:['#ffb0a3','#db6359','#6e2929'], H:['#fcffff','#c6e7e7','#528078'],
  N:['#b9dfff','#71a0e4','#244a86'], C:['#b5c8c5','#56756e','#263b3a'],
  S:['#fff0a3','#e8ba54','#846026'], F:['#c5f5a5','#83c575','#3c6d47'],
  B:['#b1efd7','#59b69f','#2c655d'], Cl:['#a7f2ae','#5bbd73','#246549'],
  Xe:['#d7c9f4','#a18dc4','#58416e'], Ni:['#d4e2e5','#729dae','#3b6478']
};
const radii={H:.19,B:.25,C:.34,N:.34,O:.35,S:.41,F:.30,Cl:.35,Xe:.43,Ni:.38};
const scale=(a,s)=>a.map(x=>x*s);
const sum=(a,b)=>a.map((x,i)=>x+b[i]);
export function createView(canvas,{select,redraw,rotateView,zoomView}) {
  const ctx=canvas.getContext('2d');
  const uhd=globalThis.CFSpatialResolution.isUhd();
  let w=1,h=1,points=[];
  let skipTap=false;
  const pointers=new Map();
  let origin;
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function resize(){
    const size=canvas.getBoundingClientRect();
    w=size.width; h=size.height;
    if(!w||!h)return;
    const economy=document.body.classList.contains('economy');
    const {width,height}=globalThis.CFSpatialResolution.bufferSize(w,h,window.devicePixelRatio,economy,uhd);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    canvas.dataset.quality=economy?'economy':uhd?'4k':'auto';
    ctx.setTransform(width/w,0,0,height/h,0,0);
    redraw();
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener("labquality",resize);
  function point(e){const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};}
  canvas.addEventListener('pointerdown',event=>{
    const p=point(event);
    if(!pointers.size){origin=p;skipTap=false;}
    else skipTap=true;
    pointers.set(event.pointerId,p);canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    const old=pointers.get(event.pointerId);
    if(!old)return;
    const next=point(event);
    if(pointers.size>=2){
      const other=[...pointers].find(([id])=>id!==event.pointerId)[1];
      const previousGap=gap(old,other);
      if(previousGap>8)zoomView(gap(next,other)/previousGap);
    }else if(skipTap || gap(next,origin)>5){
      skipTap=true;rotateView((next.x-old.x)*.012,(next.y-old.y)*.012);
    }
    pointers.set(event.pointerId,next);
  });
  canvas.addEventListener('pointerup',event=>{
    if(!pointers.has(event.pointerId))return;
    const p=point(event);
    if(!skipTap&&pointers.size===1){
      const hit=[...points].sort((a,b)=>b.z-a.z).find(a=>gap(a,p)<=a.r+7);
      if(hit)select(hit.index);
    }
    pointers.delete(event.pointerId);
  });
  canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomView(Math.exp(-e.deltaY*.001));},{passive:false});
  canvas.addEventListener('keydown',event=>{
    const offsets={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]};
    if(offsets[event.key]){event.preventDefault();rotateView(...offsets[event.key]);}
    else if(['+','=','-'].includes(event.key)){event.preventDefault();zoomView(event.key==='-'?.9:1.1);}
  });

  return function draw(model,state){
    if(w<1||h<1)return;
    const camera=multiply(rotation([1,0,0],state.pitch-Math.PI/2),rotation([0,0,1],state.yaw));
    const radius=Math.max(...model.atoms.map(a=>Math.hypot(...a.position)))+.35;
    const zoom=state.zoom*Math.min(w,h)*.41/radius;
    const project=position=>{
      const [x,y,z]=apply(camera,position);
      const p=7/(7-z);
      return {x:w/2+x*zoom*p,y:h/2-y*zoom*p,z,p};
    };
    const line=(a,b,color,width=1,dash=[])=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
    };
    const glow=ctx.createRadialGradient(w*.39,h*.28,0,w*.48,h*.44,Math.max(w,h)*.68);
    glow.addColorStop(0,'#396b60');
    glow.addColorStop(.53,'#21443d');
    glow.addColorStop(1,'#091e1b');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    const bounce=ctx.createRadialGradient(w*.66,h*.68,0,w*.66,h*.68,Math.min(w,h)*.43);
    bounce.addColorStop(0,'#5a77743d');
    bounce.addColorStop(1,'#5a777400');
    ctx.fillStyle=bounce;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#e5f5e21a';
    for(let x=12;x<w;x+=24)for(let y=12;y<h;y+=24)ctx.fillRect(x,y,1,1);

    if(state.guides){
      const {op}=state;
      if(op.type==='sigma'||op.type==='S'){
        const a=unit(cross(op.axis,Math.abs(op.axis[0])<.8?[1,0,0]:[0,1,0]));
        const b=unit(cross(op.axis,a));
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>project(sum(scale(a,x*radius*.94),scale(b,y*radius*.94))));
        ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
        const glass=ctx.createLinearGradient(corners[0].x,corners[0].y,corners[2].x,corners[2].y);
        glass.addColorStop(0,'#abefd43d');glass.addColorStop(1,'#6cb08d17');
        ctx.fillStyle=glass;ctx.fill();ctx.strokeStyle='#a8d9bd9a';ctx.lineWidth=1;ctx.stroke();
      }
      if(op.axis&&op.type!=='sigma'){
        const top=project(scale(op.axis,radius*1.32)),bottom=project(scale(op.axis,-radius*1.32));
        line(bottom,top,'#ecf2a6',1.8,[5,5]);
        ctx.fillStyle='#f0f1ad';ctx.font='13px system-ui';ctx.fillText('轴',top.x+5,top.y+4);
      }
      if(op.type==='i'||op.type==='I'){
        const p=project([0,0,0]);
        ctx.fillStyle='#f3e8ac';ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();
      }
    }
    if(state.trail.length){
      for(let i=1;i<state.trail.length;i++)line(project(state.trail[i-1]),project(state.trail[i]),'#f4e79dd9',1.65,[4,4]);
    }
    const mapPositions=(matrix,indices)=>indices.map(i=>project(apply(matrix,model.atoms[i].position)));
    const indices=model.atoms.map((_,i)=>i);
    points=mapPositions(state.current,indices).map((p,i)=>({...p,index:i,r:Math.max(4,radii[model.atoms[i].element]*zoom*p.p*(state.space?1.7:1))}));
    const layers=points.map(p=>({kind:'atom',z:p.z,p}));
    if(!state.space)for(const [from,to] of model.bonds){
      const a=points[from], b=points[to];
      const length=gap(a,b);
      const start=a.r*.91/length,end=1-b.r*.91/length;
      if(start>=end)continue;
      const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
      const left=at(start),mid=at((start+end)/2),right=at(end);
      layers.push(
        {kind:'bond',z:(left.z+mid.z)/2,a:left,b:mid,width:Math.max(3,a.r*.15)},
        {kind:'bond',z:(right.z+mid.z)/2,a:mid,b:right,width:Math.max(3,b.r*.15)}
      );
    }
    for(const item of layers.sort((a,b)=>a.z-b.z)){
      if(item.kind==='bond'){
        const {a,b,width}=item;
        const span=Math.max(1,gap(a,b));
        const nx=(b.y-a.y)*width/span,ny=(a.x-b.x)*width/span;
        const alloy=ctx.createLinearGradient(a.x-nx,a.y-ny,a.x+nx,a.y+ny);
        alloy.addColorStop(0,'#18332e');alloy.addColorStop(.31,'#7eae9e');
        alloy.addColorStop(.45,'#d4eadd');alloy.addColorStop(.58,'#7ea599');
        alloy.addColorStop(.83,'#406e66');alloy.addColorStop(1,'#536c64');
        ctx.lineCap='round';line(a,b,alloy,width*2);ctx.lineCap='butt';
        continue;
      }
      const {p}=item;
      const [light,tone,shade]=colors[model.atoms[p.index].element];
      const gradient=ctx.createRadialGradient(p.x-p.r*.37,p.y-p.r*.42,p.r*.035,p.x,p.y,p.r);
      gradient.addColorStop(0,'#fbfff6');gradient.addColorStop(.22,light);
      gradient.addColorStop(.51,tone);gradient.addColorStop(.86,shade);
      gradient.addColorStop(.97,'#244843');gradient.addColorStop(1,'#112d2a');
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,2*Math.PI);ctx.fillStyle=gradient;ctx.fill();
      if(p.index===state.atom){
        ctx.beginPath();ctx.arc(p.x,p.y,p.r+2.4,0,2*Math.PI);
        ctx.strokeStyle='#f9ee94';ctx.lineWidth=1.6;ctx.stroke();
      }
    }
    if(state.overlay){
      // Show only the tracked atom on dense cages to keep the endpoint legible.
      const tracked=[state.atom];
      for(const [matrix,color] of [[state.start,'#a2ece9'],[state.finish,'#fff391']]){
        for(const p of mapPositions(matrix,tracked)){
          ctx.beginPath();ctx.arc(p.x,p.y,9,0,2*Math.PI);ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke();
        }
      }
    }
    if(state.labels||state.atom>=0){
      ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      const ordered=[...points].sort((a,b)=>b.z-a.z),seen=[];
      for(const p of ordered){
        if(p.index!==state.atom&&(!state.labels||seen.some(other=>gap(other,p)<23)))continue;
        seen.push(p);
        const text=model.atoms[p.index].element+(p.index+1);
        const y=p.y-p.r-9;
        ctx.lineWidth=3;ctx.strokeStyle='#102923';ctx.strokeText(text,p.x,y);
        ctx.fillStyle=p.index===state.atom?'#fff3a5':'#eef7ef';ctx.fillText(text,p.x,y);
      }
      ctx.textAlign='start';ctx.textBaseline='alphabetic';
    }
  };
}
