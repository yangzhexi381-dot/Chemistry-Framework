// cf.observer.v1 — independent synthetic specimens and a series laminate
((root)=>{
 const check=ok=>{if(!ok)throw new RangeError('Outside the response model')};
 const specimens=[0,1,2,3].map(i=>Object.freeze({
   a:i<2?.4:.46, resistance:i%2?80:40, optical:i<2?2.2:2.6,
   thermal:i%2?8:5, modulus:i<2?40:70
 }));
 const modes=['XRD','EIS','I–V','UV','Cᵥ','σ–ε'];
 const axes=[
   ['2θ / °','I / a.u.',15,75,1.05],
   ['Z′ / Ω','−Z″ / Ω',0,95,48],
   ['U / mV','I / mA',0,100,2.3],
   ['E / eV','A',1.6,3.2,1.05],
   ['T / K','Cᵥ / R',50,950,.5],
   ['ε / %','σ / MPa',0,.2,150]
 ];
 function impedance(r,c,f){
   check([r,c,f].every(v=>Number.isFinite(v)&&v>0));
   const q=2*Math.PI*f*r*c;
   return [5+r/(1+q*q),r*q/(1+q*q)];
 }
 function peaks(a){
   check(Number.isFinite(a)&&a>=.3&&a<=.6);
   return [1,2,3,4].map(n=>360/Math.PI*Math.asin(.15406*Math.sqrt(n)/(2*a)));
 }
 function response(k,id,u){
   check(Number.isInteger(k)&&axes[k]&&Number.isInteger(id)&&specimens[id]&&Number.isFinite(u)&&u>=0&&u<=1);
   const p=specimens[id],[,,lo,hi]=axes[k],x=lo+u*(hi-lo);
   switch(k){
     case 0:return [x,peaks(p.a).reduce((v,mu)=>v+Math.exp(-.5*((x-mu)/.57)**2),0)];
     case 1:return impedance(p.resistance,.0001,10**(5*u-1));
     case 2:return [x,x/(5+p.resistance)];
     case 3:return [x,.92*Math.exp(-.5*((x-p.optical)/.1)**2)];
     case 4:{
       const z=1000*p.thermal/(8.314*x),e=Math.exp(-z);
       return [x,z*z*e/(1+e)**2];
     }
     case 5:return [x,p.modulus*x*10];
   }
 }
 const curves=modes.map((_,k)=>specimens.map((p,id)=>Array.from({length:241},(_,j)=>response(k,id,j/240))));
 function residual(k,id,target){
   check(curves[k]?.[id]&&curves[k]?.[target]);
   const [,,lo,hi,max]=axes[k];
   return Math.sqrt(curves[k][id].reduce((sum,[x,y],j)=>{
     const [X,Y]=curves[k][target][j];
     return sum+((x-X)/(hi-lo))**2+((y-Y)/max)**2;
   },0)/241);
 }
 function candidates(observed,target){
   check(Array.isArray(observed)&&Number.isInteger(target)&&!!specimens[target]);
   return specimens.map((p,id)=>id).filter(id=>observed.every(k=>residual(k,id,target)<1e-8));
 }
 // Deliberately an explicit design rule, not a first-principles property prediction.
 function laminate({coherence,dp,diffusion,fraction,area,thickness}){
   check([coherence,dp,diffusion,fraction,area,thickness].every(Number.isFinite)&&Math.abs(coherence)<=1.000001&&dp>=1&&diffusion>=0&&fraction>=0&&fraction<=1&&area>0&&thickness>0);
   const polymer=.01*(1+1/dp),solid=.02*(.05+diffusion)*(1+Math.abs(coherence));
   const sigma=1/(fraction/polymer+(1-fraction)/solid);
   const r=thickness*1e-6/(sigma*area*1e-4);
   const c=area*1e-4;
   return {sigma,r,c,peak:1/(2*Math.PI*r*c),dc:100/(5+r)};
 }
 const api={axes,modes,curves,specimens,peaks,response,impedance,residual,candidates,laminate};
 if(typeof module==='object')module.exports=api;else root.CFObserver=api;
})(globalThis);
