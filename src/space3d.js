/* World coordinates -> perspective camera -> depth-tested particles.
   The software backend uses the same projected XYZ and far-to-near ordering. */
(() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const mix=(a,b,t)=>a+(b-a)*t;
  const colors=new Map();
  function rgb(c){
    if(!colors.has(c))colors.set(c,c.match(/../g).map(x=>parseInt(x,16)/255));
    return colors.get(c);
  }
  function hardware(canvas){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
    if(!gl)return null;
    const fragmentDepth=gl.getExtension('EXT_frag_depth');
    const depthPrecision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision?'highp':'mediump';
    const program=gl.createProgram();
    function shader(type,source){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,source);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,`attribute vec3 point; attribute vec4 tint; attribute vec3 shape;
      varying mediump vec4 color;
      varying mediump vec3 surface;
      varying ${depthPrecision} float depth;
      void main(){
        depth=point.z;
        gl_Position=vec4(point.xy*depth,depth-.2,depth);
        color=tint; surface=shape;
      }`);
    shader(gl.FRAGMENT_SHADER,`${fragmentDepth?'#extension GL_EXT_frag_depth : enable':''}
      precision ${depthPrecision} float;
      varying mediump vec4 color;
      varying mediump vec3 surface;
      varying ${depthPrecision} float depth;
      void main(){
        float fragDepth=gl_FragCoord.z;
        vec4 shaded=color;
        if(surface.z>0.){
          float rr=dot(surface.xy,surface.xy);
          if(rr>1.)discard;
          vec3 n=vec3(surface.xy,sqrt(1.-rr));
          if(color.a<.99){
            shaded.a*=1.-smoothstep(.22,1.,rr);
          }else{
            float key=max(0.,dot(n,normalize(vec3(-.52,-.66,.82))));
            float fill=max(0.,dot(n,normalize(vec3(.76,.26,.49))));
            float sheen=pow(max(0.,dot(n,normalize(vec3(-.31,-.41,1.)))),33.);
            float rim=pow(1.-n.z,2.8);
            shaded.rgb=color.rgb*(.23+.68*key+.22*fill)
              +vec3(.85,.94,1.)*sheen*.55 + vec3(.13,.23,.32)*rim*(.5+.5*fill);
            fragDepth=1.-.1/max(.105,depth-surface.z*n.z);
          }
        }
        ${fragmentDepth?'gl_FragDepthEXT=fragDepth;':''}
        gl_FragColor=shaded;
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,size,offset] of [['point',3,0],['tint',4,12],['shape',3,28]]){
      const attribute=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,40,offset);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const corners=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];
    let data=new Float32Array(0);
    return rows=>{
      if(data.length<rows.length*90)data=new Float32Array(Math.ceil(rows.length*1.12)*90);
      let offset=0;
      function vertex(x,y,d,color,a,u,v,r){
        data[offset++]=2*x/canvas.width-1;
        data[offset++]=1-2*y/canvas.height;
        data[offset++]=d;
        data[offset++]=color[0]; data[offset++]=color[1]; data[offset++]=color[2];
        data[offset++]=a;
        data[offset++]=u; data[offset++]=v; data[offset++]=r;
      }
      for(const [x,y,d,size,c,a,r] of rows){
        const color=rgb(c);
        if(Array.isArray(x)){
          for(let i=1;i<x.length-1;i++){
            for(const [px,py,pd] of [x[0],x[i],x[i+1]])vertex(px,py,pd,color,a,0,0,0);
          }
        }else{
          for(const [u,v] of corners)vertex(x+u*size,y+v*size,d,color,a,u,v,r);
        }
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,offset),gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,offset/10);
    };
  }
  function software(canvas){
    const ctx=canvas.getContext('2d');
    return (rows,scale)=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(const [x,y,,r,c,a] of rows){
        ctx.globalAlpha=a;
        ctx.beginPath();
        if(Array.isArray(x)){
          ctx.fillStyle='#'+c;
          for(const [i,[u,v]] of x.entries())i?ctx.lineTo(u,v):ctx.moveTo(u,v);
          ctx.closePath();
        }else{
          if(r>4*scale&&a===1){
            const g=ctx.createRadialGradient(x-r*.32,y-r*.41,r*.05,x,y,r*1.02);
            g.addColorStop(0,'#eefaff');g.addColorStop(.23,'#'+c);
            g.addColorStop(.72,'#'+c+'d0');g.addColorStop(1,'#142a42');
            ctx.fillStyle=g;
          }else ctx.fillStyle='#'+c;
          ctx.arc(x,y,r,0,Math.PI*2);
        }
        ctx.fill();
      }
      ctx.globalAlpha=1;
    };
  }
  function clipNear(vertices,near=.12){
    const clipped=[];
    let a=vertices.at(-1);
    for(const b of vertices){
      if((a[2]>=near)!==(b[2]>=near)){
        const fraction=(near-a[2])/(b[2]-a[2]);
        clipped.push([mix(a[0],b[0],fraction),mix(a[1],b[1],fraction),near]);
      }
      if(b[2]>=near)clipped.push(b);
      a=b;
    }
    return clipped;
  }
  function viewer(host,wide=false,{walking=false}={}){
    host.innerHTML=`<div class="space-window"><canvas tabindex="0" aria-label="三维空间，方向键旋转，加减缩放，Shift 加方向键平移"></canvas><div class="markers"></div></div>
      <div class="orbit-tools">${wide?'<button data-cmd="all">全景</button>':''}<button data-cmd="spin" aria-pressed="false">自转</button><button data-cmd="out" aria-label="缩小">−</button><button data-cmd="reset">复位</button><button data-cmd="in" aria-label="放大">＋</button></div>`;
    let canvas=host.querySelector('canvas'),paint;
    const uhd=CFSpatialResolution.isUhd();
    try{paint=hardware(canvas)}catch{const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next}
    function fallback(){
      const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;
      paint=software(canvas);host.dataset.renderer='cpu';pointer.clear();draw();
    }
    if(walking){
      host.querySelector('.orbit-tools').hidden=true;
      canvas.setAttribute('aria-label','核间距走廊，W 或向上靠近，S 或向下后退');
    }
    if(!paint){
      paint=software(canvas);host.dataset.renderer='cpu';
    }
    else{
      host.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
    }
    const panel=host.querySelector('.space-window'),pointer=new Map();
    let yaw=.37,pitch=.28,zoom=1,dx=0,dy=0,origin=[0,0,0,5],target=origin;
    let points=[],faces=[],labels=[],low=false,spin=false,raf=0,prev=0,travel=null;
    function draw(){
      if(!canvas.offsetWidth||document.hidden)return;
      const cssWidth=canvas.clientWidth,cssHeight=canvas.clientHeight;
      const {width:w,height:h}=CFSpatialResolution.bufferSize(cssWidth,cssHeight,devicePixelRatio,low,uhd);
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
      canvas.dataset.quality=low?'economy':uhd?'4k':'auto';
      const rasterScale=w/cssWidth;
      const f=Math.min(w,h)*1.32*zoom,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      function camera(x,y,z){
        x-=origin[0];y-=origin[1];z-=origin[2];
        const b=cy*z-sy*x;
        return [cy*x+sy*z,cp*y-sp*b,origin[3]-(sp*y+cp*b)];
      }
      function project([x,y,d]){
        return [w*(.5+dx)+x*f/d,h*(.5+dy)-y*f/d,d];
      }
      const rows=[];
      canvas.dataset.samples=points.length;
      const panoramic=origin[3]>14;
      const far=walking?35:origin[3]+(panoramic||travel?30:4);
      const visible=group=>!wide||panoramic||travel||group===home[4];
      for(const [x,y,z,r,c,a=1,group] of points){
        if(!visible(group))continue;
        const [u,v,d]=project(camera(x,y,z));
        if(d<=.12||d>far)continue;
        const size=Math.min(w*.28,Math.max(.73*rasterScale,r*f/d));
        if(u>=-size&&u<=w+size&&v>=-size&&v<=h+size)rows.push([u,v,d,size,c,a,r]);
      }
      for(const {vertices,color,alpha,group} of faces){
        if(!visible(group))continue;
        const clipped=clipNear(vertices.map(p=>camera(...p)));
        if(clipped.length<3||clipped.every(p=>p[2]>far))continue;
        const projected=clipped.map(project);
        const depth=clipped.reduce((sum,p)=>sum+p[2],0)/clipped.length;
        rows.push([projected,null,depth,0,color,alpha,0]);
      }
      paint(rows.sort((a,b)=>b[2]-a[2]),rasterScale);
      for(const [x,y,z,el] of labels){
        const [u,v,d]=project(camera(x,y,z));
        el.hidden=!panoramic||!!travel||d<.2||u<0||v<0||u>w||v>h;
        el.style.left=u*cssWidth/w+'px';el.style.top=v*cssHeight/h+'px';
      }
      canvas.dataset.camera=[yaw,pitch,zoom,dx,dy,...origin].map(x=>x.toFixed(3)).join(',');
    }
    function tick(now){
      raf=0;
      if(!canvas.offsetWidth||document.hidden)return pause();
      if(spin)yaw+=Math.min(50,now-prev)*.00038;
      prev=now;
      if(travel){
        const t=clamp((now-travel.start)/680,0,1);
        origin=travel.from.slice(0,4).map((x,i)=>mix(x,target[i],t*t*(3-2*t))+(i===3?6*Math.sin(Math.PI*t):0));
        if(t===1)travel=null;
      }
      draw();
      if(spin||travel)raf=requestAnimationFrame(tick);
    }
    function request(){if(!raf)raf=requestAnimationFrame(tick)}
    function pause(){
      cancelAnimationFrame(raf);raf=0;spin=false;travel=null;origin=target;
      host.querySelector('[data-cmd=spin]').setAttribute('aria-pressed','false');
      pointer.clear();
    }
    function focus(next,animate=true){
      api.onFocus?.(next[3]>14);
      target=next;zoom=1;dx=dy=0;yaw=.37;pitch=.28;
      if(animate&&!low&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        travel={from:origin,start:performance.now()};request();
      }else{travel=null;origin=next;draw()}
    }
    function adjust(x,y,z,pan=false){
      if(pan){dx=clamp(dx+x/canvas.clientWidth,-.32,.32);dy=clamp(dy+y/canvas.clientHeight,-.32,.32)}
      else{yaw+=x*.009;pitch=clamp(pitch+y*.009,-1.45,1.45)}
      zoom=clamp(zoom*z,.45,3);request();
    }
    panel.onpointerdown=e=>{
      if(walking||e.target!==canvas||pointer.size>=2)return;
      panel.setPointerCapture(e.pointerId);pointer.set(e.pointerId,e);
    };
    panel.onpointermove=e=>{
      const old=pointer.get(e.pointerId);
      if(!old)return;
      const other=[...pointer.values()].find(p=>p!==old);
      const gap=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
      const k=other ? .5 : 1;
      adjust((e.clientX-old.clientX)*k,(e.clientY-old.clientY)*k,other&&gap(old)>8?gap(e)/gap(old):1,!!other||e.shiftKey);
      pointer.set(e.pointerId,e);
    };
    panel.onlostpointercapture=panel.onpointerup=panel.onpointercancel=e=>pointer.delete(e.pointerId);
    panel.onwheel=e=>{if(walking)return;e.preventDefault();adjust(0,0,Math.exp(-e.deltaY*.001))};
    panel.onkeydown=e=>{
      if(walking)return;
      const d={ArrowUp:[0,-16,1],ArrowDown:[0,16,1],ArrowLeft:[-16,0,1],ArrowRight:[16,0,1],'+':[0,0,1.2],'=':[0,0,1.2],'-':[0,0,1/1.2]}[e.key];
      if(d){e.preventDefault();adjust(...d,e.shiftKey)}
    };
    host.onclick=e=>{
      const cmd=e.target.dataset.cmd;
      if(cmd==='spin'){spin=!spin;e.target.setAttribute('aria-pressed',String(spin));request()}
      if(cmd==='in'||cmd==='out')adjust(0,0,cmd==='in'?1.2:1/1.2);
      if(cmd==='reset'){pause();focus(home,false)}
      if(cmd==='all')focus([0,0,0,20]);
    };
    let home=origin;
    new ResizeObserver(draw).observe(panel);
    const api={pause,draw,walk(z,data,mesh=[]){
      if(!walking||!Number.isFinite(z))return;
      yaw=0;pitch=.055;zoom=.82;dx=0;dy=0;origin=target=[0,1.56,z,0];points=data;faces=mesh;draw();
    },panorama(animate){focus([0,0,0,20],animate)},
      closeUp(){if(target[3]>14)focus(home)},
      quality(v){low=v;draw()},set(data,mesh=[]){points=data;faces=mesh;draw()},
      look(next,animate){home=next;focus(next,animate)},
      labels(items){
        const layer=host.querySelector('.markers');layer.replaceChildren();
        labels=items.map(([x,y,z,name,url])=>{
          const el=document.createElement(url?'a':'span');
          if(url){
            el.href=url;
            el.onclick=()=>{if(location.hash===url)focus(home)};
          }
          el.textContent=name;layer.append(el);return [x,y,z,el];
        });draw();
      }};
    return api;
  }
  window.CFSpace={viewer};
})();
