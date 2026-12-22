// Projected stage. Only the labelled traces, coefficients and readouts carry data.
function CFJourneyArt(canvas){
 const ctx=canvas.getContext('2d'),pi=Math.PI,tau=2*pi;
 const ice='#83e3e0',warm='#ffcf85',paper='#ebf6fa',lav='#c9aeff',amber='#f49069';
 let w,h,ratio,px=.5,mark=[1,1],economy=false,slow=0,last=0;
 const stars=Array.from({length:360},(_,i)=>[(i*.618034)%1,Math.sin(i*379.7)*.46+.46,.25+(i%9)*.1]);
 function path(color,width,draw,fill=false){
   ctx.beginPath();draw();
   if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 }
 function line(x,y,u,v,color,width=1){
   path(color,width,()=>{ctx.moveTo(x,y);ctx.lineTo(u,v)});
 }
 function oval(x,y,r,q,color,fill=false,tilt=0){
   path(color,1,()=>ctx.ellipse(x,y,r,q,tilt,0,tau),fill);
 }
 function glow(x,y,r,color){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function label(x,y,str,color=paper,size=13){
   ctx.font=size+'px system-ui';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(str,x,y);
 }
 function pilot(x,y,t){
   ctx.save();ctx.translate(x,y+3*Math.sin(t*2));ctx.scale(.86,.86);
   glow(0,0,48,warm+'44');
   oval(0,-22,15,3,warm,false,-.18);
   path(warm,2,()=>{ctx.moveTo(-4,5);ctx.bezierCurveTo(-28,4,-22,19,-44,11+5*Math.cos(t*3))});
   path('#c1dee5',1,()=>{ctx.moveTo(-6,4);ctx.lineTo(-13,26);ctx.quadraticCurveTo(0,20,10,24);ctx.lineTo(6,4)},true);
   oval(0,-3,12,13,paper,true);oval(3,-3,9,8,'#102637',true);
   for(const j of [1,7])oval(j,-4,1.3,2.6,ice,true);
   line(-6,8,7,7,warm,3);ctx.restore();
 }
 function landscape(t,stage,depth){
   const g=ctx.createLinearGradient(0,0,0,h);
   const sky=['#235467','#33456b','#215653','#6b483e','#473760','#22526d','#17574e','#63403a','#3a4f67','#365259','#233556','#473752'][stage];
   g.addColorStop(0,'#030d19');g.addColorStop(.58,sky);g.addColorStop(.85,'#061623');g.addColorStop(1,'#030d17');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(const [a,b,r] of stars)oval(a*w,b*h*.69,r,r,'#dcf4ff88',true);
   glow(w*.73,h*.54,h*.54,stage===3?'#ffc68333':'#7aecff22');
   const radius=Math.min(w*.36,h*.5);
   for(let j=0;j<3;j++)oval(w*.56,h*.48,radius+j*7,radius+j*7,'#b1dce421');
   for(let j=0;j<6;j++){
     const y=h*(.53+j*.041);
     path(['#10293660','#0b223861','#0a20359a','#071d2aac','#071728ce','#06131fff'][j],1,()=>{
       ctx.moveTo(0,h);
       for(let x=0;x<=w+5;x+=4){
         const a=x/w+depth*.012*j+px*j*.005;
         const z=(Math.sin(17*a+j*4)+.43*Math.sin(47*a-j)+.21*Math.sin(87*a+j)+.1*Math.sin(193*a))*h*.025;
         ctx.lineTo(x,y+z-h*.19*Math.pow(Math.abs(2*a-1),3));
       }
       ctx.lineTo(w,h);
     },true);
   }
   for(let j=0;j<24;j++){
     const z=j/24;
     path('#87b9ce22',.7,()=>{
       for(let x=0;x<=w+6;x+=6){
         const a=x/w;
         ctx.lineTo(x,h*(.655+.151*z*z+.009*Math.sin(a*18+z*3+t*.25)-.042*Math.cos(a*7+z)));
       }
     });
   }
 }
 const previous=document.createElement("canvas");
 function draw(f,bottom,top){
   w=innerWidth;h=innerHeight;
   const now=performance.now();
   slow=now-last>46?slow+1:0;last=now;
   if(slow>24)economy=true;
   const size=CFSpatialResolution.bufferSize(w,h,devicePixelRatio,economy,CFSpatialResolution.isUhd());
   if(canvas.width!==size.width||canvas.height!==size.height){canvas.width=size.width;canvas.height=size.height}
   ratio=size.width/w;ctx.setTransform(ratio,0,0,size.height/h,0,0);
   const {i,clock:t,transition:d}=f;
   px+=(f.probe-px)*.12;
   landscape(t,i,d);
   const short=h<=520,lo=short?78:top+12;
   const x=w/2,y=(lo+bottom)*.5,R=Math.min(w*.38,480),H=Math.max(44,Math.min((bottom-lo)*.38,170));
   ctx.save();ctx.translate(x,y);ctx.scale(1-.65*d,1-.65*d);ctx.translate(-x,-y);
   ctx.globalAlpha=1-.88*d;
   let pilotY=y+H*.63,pilotX=x+(px-.5)*2*R;
   if(i<2){
     const B=y+H*.32,visible=i||f.shots.length;
     const bins=new Array(40).fill(0);
     for(const a of f.shots)bins[Math.min(39,Math.floor(a*40))]++;
     const showBars=!i&&f.shots.length>=12;
     const scale=H*1.22/(showBars?Math.max(4,Math.max(...bins)*40/f.shots.length):4);
     const points=Array.from({length:201},(_,k)=>CFOdyssey.field(f.psi,k/200));
     if(visible){
       line(x-R,B,x+R,B,'#c5e7ee7a');
       for(const j of [-1,1])line(x+j*R,B-H*1.12,x+j*R,B+H*.5,'#ddf4ff66');
       if(showBars)bins.forEach((v,k)=>{
         const height=v*40/f.shots.length*scale;
         ctx.fillStyle='#fff2bc59';ctx.fillRect(x-R+k*R/20,B-height,R/20-1,height);
       });
       for(const [key,color] of [['real',ice],['imag',lav],['rho',warm]]){
         if(key==='imag'&&Math.abs(f.psi[2])<.0001)continue;
         for(let j=15;j>=0;j--){
           const z=j/15;
           path(j?color+'25':color,j?.7:2,()=>{
             points.forEach((p,k)=>ctx.lineTo(x+R*(k/100-1)*(1-.17*z),B-H*z*.23-p[key]*scale*(1-.25*z)));
           });
         }
       }
       const Y=B-CFOdyssey.field(f.psi,px).rho*scale;
       line(pilotX,Y,pilotX,B,warm+'ac');
       glow(pilotX,Y,27,warm+'ad');oval(pilotX,Y,3,3,paper,true);
       label(x-R*.8,y-H*.94,'Re ψ',ice);label(x-R*.34,y-H*.94,'Im ψ',lav);label(x+R*.75,y-H*.94,'|ψ|²',warm);
       pilotY=B+H*.38;
     }else{
       const pulse=1+.08*Math.sin(t*2);
       for(let k=0;k<5;k++)oval(x,y,R*.67*pulse+k*4,H*.42+k*2,'#f4dbab50',false,-.29);
       glow(x,y,H*1.1,'#ffdaa95c');glow(x,y,32,warm);oval(x,y,6,6,paper,true);
       pilotX=x-R*.67;
     }
     if(i){
       const c=f.comparison;
       const ax=x-R*.84,ay=y-H*.12;
       for(const [v,col] of [[c.h,warm],[c.v,ice]]){
         const a=ax+v[0]*H*.18,b=ay-v[1]*H*.18;
         line(ax,ay,a,b,col,col===warm?5:2);oval(a,b,3,3,col,true);
       }
       label(ax,ay+15,'v',ice);label(ax+24,ay+15,'Hv',warm);
       const str=v=>'('+v.map(n=>n.toFixed(1)).join(', ')+')';
       label(x+R*.34,y-H*.72,'H → '+f.op+'   '+str(c.left),paper,12);
       label(x+R*.34,y-H*.72+17,f.op+' → H   '+str(c.right),paper,12);
     }
   }else if(i===2){
     const a=Math.min(R*.7,H*.94),b=a*.63;
     for(let j=0;j<18;j++){
       const z=j/18;
       ctx.strokeStyle=ice+(j?'25':'cc');ctx.lineWidth=j?.7:2;
       ctx.strokeRect(x-a+z*22,y-b-z*19,2*a,2*b);
     }
     line(x-a*1.35,y,x+a*1.35,y,ice+'88');line(x,y-b*1.65,x,y+b*1.65,warm);
     mark=mark.map((v,k)=>v+(((f.group>>k)&1?-1:1)-v)*.14);
     for(const j of [-1,1])for(const k of [-1,1])oval(x+j*a,y+k*b,6,6,ice,true);
     const mx=x+a*mark[0],my=y+b*mark[1];
     glow(mx,my,34,warm);oval(mx,my,7,7,warm,true);
     for(const j of [-1,1]){
       const X=x+j*a*.54;
       glow(X,y,a*.47,(j===1&&f.parity<0?amber:ice)+'ab');
       label(X,y+4,j===1&&f.parity<0?'−':'+');
       if(f.gate)line(X,y,x,y,warm,2);
     }
     label(x,y-b-27,'σyz  ·  '+(f.odd?'V −':'V +'),warm);
     pilotX=mx;pilotY=my-30;
   }else if(i===3){
     const p=f.pair,coeff=f.upper?p.upper:p.lower;
     const a=R*.48,r=Math.min(R*.4,H*.62);
     for(let j=0;j<2;j++){
       const X=x+(2*j-1)*a,c=coeff[j],color=c<0?amber:ice;
       glow(X,y,r*1.48,color+'63');
       for(let k=1;k<=28;k++)oval(X,y,r*Math.abs(c),r*Math.abs(c)*Math.abs(Math.cos(k*pi/28+t*.12)),color+'60',false,k*.09);
       oval(X,y,4,4,paper,true);
       label(X,y+H*.64,(j?'B  ':'A  ')+p.pop[j].toFixed(2)+' e⁻',paper);
       line(X-r*.65,y+H*.74,X+r*.65,y+H*.74,paper+'33',4);
       line(X-r*.65,y+H*.74,X-r*.65+r*.65*p.pop[j],y+H*.74,warm,4);
       const E=j?p.high:p.low,Y=y-H*.34*E;
       line(x-R*.25,Y,x+R*.25,Y,(!!j===f.upper)?warm:paper,2);
       label(x,Y+(j?-9:19),E.toFixed(2)+'  ·  '+p.filling[j]+'e',paper,12);
     }
     pilotX=x+R*(.83+.18*(px-.5));pilotY=y+H*.35;
   }else{
     ctx.save();ctx.translate(x,y);
     f.stage({ctx,R,H,line,oval,glow,label});
     ctx.restore();
     pilotY=y+H*1.12;pilotX=x+R*(px-.5)*1.7;
   }
   ctx.save();
   if(i>=4){ctx.translate(pilotX,pilotY);ctx.scale(.62,.62);pilot(0,0,t)}
   else pilot(pilotX,pilotY,t);
   ctx.restore();
   ctx.restore();
   if(d>0&&previous.width){
     ctx.save();ctx.globalAlpha=d;
     const zoom=1+(1-d)*.6;
     ctx.drawImage(previous,x*(1-zoom),h*(1-zoom)/2,w*zoom,h*zoom);
     ctx.restore();
   }
 }
 draw.depart=()=>{
   previous.width=canvas.width;previous.height=canvas.height;
   previous.getContext('2d').drawImage(canvas,0,0);
 };
 return draw;
}
