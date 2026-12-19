/* World coordinates -> perspective camera -> depth-tested particles.
   The software backend uses the same projected XYZ and far-to-near ordering. */
(() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const mix=(a,b,t)=>a+(b-a)*t;
  const materials=Object.freeze({plain:0,ceramic:1,alloy:2,glass:3,light:4});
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
    shader(gl.VERTEX_SHADER,`attribute vec3 point; attribute vec4 tint; attribute vec3 shape; attribute vec4 finish;
      varying mediump vec4 color;
      varying mediump vec3 surface;
      varying ${depthPrecision} vec4 material;
      varying ${depthPrecision} float depth;
      void main(){
        depth=point.z;
        gl_Position=vec4(point.xy*depth,depth-.2,depth);
        color=tint; surface=shape; material=finish;
      }`);
    shader(gl.FRAGMENT_SHADER,`${fragmentDepth?'#extension GL_EXT_frag_depth : enable':''}
      precision ${depthPrecision} float;
      varying mediump vec4 color;
      varying mediump vec3 surface;
      varying ${depthPrecision} vec4 material;
      varying ${depthPrecision} float depth;
      uniform bool passage;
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
            float lobe=max(0.,dot(n,normalize(vec3(-.31,-.41,1.))));
            float sheen=.26*pow(lobe,12.)+.31*pow(lobe,57.);
            float rim=pow(1.-n.z,2.8);
            shaded.rgb=color.rgb*(.22+.76*key+.16*fill)
              +vec3(.85,.94,1.)*sheen + vec3(.19,.29,.37)*rim*fill;
            fragDepth=1.-.1/max(.105,depth-surface.z*n.z);
          }
        }else if(material.w>0.){
          vec3 p=material.xyz;
          float footprint=max(1.,depth*.09);
          float falloff=1./footprint;
          if(material.w<1.5){
            float grain=sin(p.x*37.+sin(p.z*13.))*sin(p.z*43.+sin(p.y*9.));
            float glaze=.94+.13*sin(p.x*.74+p.z*.92)+.028*grain*falloff;
            shaded.rgb*=glaze;
          }else if(material.w<2.5){
            float brushes=sin(p.x*49.+p.y*77.+p.z*28.);
            float band=pow(.5+.5*sin(p.x*2.1+p.y*3.7+p.z*1.44),7.);
            shaded.rgb=color.rgb*(.93+.041*brushes*falloff)+vec3(.075,.106,.123)*band;
          }else if(material.w<3.5){
            float reflection=pow(max(0.,sin(p.x*3.+p.y*4.5-p.z*2.7)),9.);
            shaded.rgb=mix(color.rgb,vec3(.53,.83,.87),reflection*.52);
            shaded.a*=.46+.75*reflection;
          }else{
            shaded.rgb=color.rgb*(.95+.11*sin(p.x*10.+p.z*5.));
          }
          if(passage){
            float mist=smoothstep(7.,30.,depth);
            shaded.rgb=mix(shaded.rgb,vec3(.078,.133,.171),mist*.68);
          }
        }
        ${fragmentDepth?'gl_FragDepthEXT=fragDepth;':''}
        gl_FragColor=shaded;
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const passage=gl.getUniformLocation(program,'passage');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,size,offset] of [['point',3,0],['tint',4,12],['shape',3,28],['finish',4,40]]){
      const attribute=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,56,offset);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const corners=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];
    let data=new Float32Array(0);
    return (rows,_scale,walking)=>{
      if(data.length<rows.length*126)data=new Float32Array(Math.ceil(rows.length*1.12)*126);
      let offset=0;
      function vertex(x,y,d,color,a,u,v,r,worldX=0,worldY=0,worldZ=0,material=0){
        data[offset++]=2*x/canvas.width-1;
        data[offset++]=1-2*y/canvas.height;
        data[offset++]=d;
        data[offset++]=color[0]; data[offset++]=color[1]; data[offset++]=color[2];
        data[offset++]=a;
        data[offset++]=u; data[offset++]=v; data[offset++]=r;
        data[offset++]=worldX; data[offset++]=worldY; data[offset++]=worldZ; data[offset++]=material;
      }
      for(const [x,y,d,size,c,a,r,material] of rows){
        const color=rgb(c);
        if(Array.isArray(x)){
          for(let i=1;i<x.length-1;i++){
            for(const [px,py,pd,wx,wy,wz] of [x[0],x[i],x[i+1]])vertex(px,py,pd,color,a,0,0,0,wx,wy,wz,material);
          }
        }else{
          for(const [u,v] of corners)vertex(x+u*size,y+v*size,d,color,a,u,v,r);
        }
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,offset),gl.DYNAMIC_DRAW);
      gl.uniform1i(passage,Number(walking));
      gl.drawArrays(gl.TRIANGLES,0,offset/14);
    };
  }
  function software(canvas){
    const ctx=canvas.getContext('2d');
    return (rows,scale,walking)=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(const [x,y,d,r,c,a,,material] of rows){
        ctx.globalAlpha=a;
        ctx.beginPath();
        if(Array.isArray(x)){
          ctx.fillStyle='#'+c;
          if(material){
            const [u,v]=x[0], [endX,endY]=x[2];
            const light=ctx.createLinearGradient(u,v,endX,endY);
            light.addColorStop(0,'#'+c);
            light.addColorStop(.42,material===materials.alloy?'#789393':'#'+c);
            light.addColorStop(1,material===materials.light?'#'+c:'#101f2b');
            ctx.fillStyle=light;
            if(walking)ctx.globalAlpha=a*(1-.50*clamp((d-7)/23,0,1));
          }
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
        clipped.push(a.map((value,i)=>i===2?near:mix(value,b[i],fraction)));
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
      function project([x,y,d,...world]){
        return [w*(.5+dx)+x*f/d,h*(.5+dy)-y*f/d,d,...world];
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
      for(const {vertices,color,alpha,group,material=materials.plain} of faces){
        if(!visible(group))continue;
        const clipped=clipNear(vertices.map(p=>[...camera(...p),...p]));
        if(clipped.length<3||clipped.every(p=>p[2]>far))continue;
        const projected=clipped.map(project);
        const depth=clipped.reduce((sum,p)=>sum+p[2],0)/clipped.length;
        rows.push([projected,null,depth,0,color,alpha,0,material]);
      }
      paint(rows.sort((a,b)=>b[2]-a[2]),rasterScale,walking);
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
  window.CFSpace={viewer,materials};
})();
