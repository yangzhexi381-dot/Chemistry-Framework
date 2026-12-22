// An alternate view of chapter 06, sharing its driving force and surface energy.
(()=>{
 const base=CFEnsembleChapters[6];
 function data({s,all}){
   const cap=CFCap(s.wet);
   const homogeneous=CFEnsemble.nucleus(0,s.gamma,s.driving,all[5].temperature);
   return {...cap,homogeneous};
 }
 CFEnsembleChapters[6]={
   ...base,init:()=>({...base.init(),wet:0,cap:false}),
   controls(api){
     const {s,button,tr,range}=api;
     if(!s.cap)base.controls(api);
     else range('wet','(γₛᵥ − γₛₗ) / γ',-.94,.94,.01);
     button(s.cap?tr('返回地形','Landscape'):tr('润湿','Wetting'),()=>{s.cap=!s.cap});
   },
   update(a,dt){if(!a.s.cap)base.update(a,dt)},
   hint(a){
     return a.s.cap?a.tr('保持液滴体积，改变接触角，观察异相成核势垒。','Vary contact angle at fixed drop volume. Watch the nucleation barrier.'):base.hint(a);
   },
   info(a){
     if(!a.s.cap)return base.info(a);
     const c=data(a);
     return 'θ '+(c.theta*180/Math.PI).toFixed(1)+'°   ·   ΔG* '+(c.factor*c.homogeneous.barrier).toFixed(2)+' kBT   ·   f '+c.factor.toFixed(3);
   },
   notes(a){
     if(!a.s.cap)return base.notes(a);
     return [a.tr('理想润湿与异相成核','Ideal wetting and heterogeneous nucleation'),
       'cos θ=(γₛᵥ−γₛₗ)/γₗᵥ.   f=(2+cos θ)(1−cos θ)²/4.   ΔG*het=f ΔG*hom.',
       a.tr('液滴为固定体积球冠，接触角从液相内测量。比较相同界面张力和体相驱动力下的成核势垒。','Fixed-volume spherical cap. The angle is measured through the liquid. Barriers use the same surface tension and driving force.'),
       a.tr('假定平滑、刚性、均匀的平面和部分润湿，忽略重力、接触线张力和滞后。液滴图示不代表临界核的实际大小。','Partial wetting on an ideal rigid plane. Gravity, line tension and hysteresis omitted. The displayed cap is not scaled to a critical nucleus.')];
   },
   draw(a){
     if(!a.s.cap)return base.draw(a);
     const {ctx,R,H,line,label,tr}=a,c=data(a),y=H*.48,u=Math.min(R*.39,H*.62);
     const top=y-c.height*u,start=-Math.PI/2-c.theta,end=start+2*c.theta;
     const g=ctx.createLinearGradient(0,top,0,y);
     g.addColorStop(0,'#dafcffff');g.addColorStop(.2,'#73dedeb5');g.addColorStop(1,'#19729144');
     line(-R,y,R,y,'#ffd292',2);
     ctx.beginPath();ctx.arc(0,top+c.radius*u,c.radius*u,start,end);
     ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#a7eeff';ctx.stroke();
     const x=-c.base*u;
     line(x,y,x+u*.62*Math.cos(c.theta),y-u*.62*Math.sin(c.theta),'#ffcf85',2);
     ctx.beginPath();ctx.arc(x,y,u*.32,-c.theta,0);ctx.stroke();
     label(0,-H*.86,tr('固体表面上的液滴','Drop on a solid'), '#daefff');
     line(-R*.74,H*.78,R*.74,H*.78,'#ebe8f745',6);
     line(-R*.74,H*.78,R*(1.48*c.factor-.74),H*.78,'#ffcf85',6);
   }
 };
})();
