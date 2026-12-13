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
    const program=gl.createProgram();
    function shader(type,source){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,source);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,`attribute vec4 point; attribute vec4 tint;
      varying lowp vec4 color;
      void main(){gl_Position=vec4(point.xyz,1.);gl_PointSize=point.w;color=tint;}`);
    shader(gl.FRAGMENT_SHADER,`precision mediump float;
      varying lowp vec4 color;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float rr=dot(p,p);
        if(rr>1.)discard;
        vec3 n=vec3(p,sqrt(1.-rr));
        float light=.34+.68*max(0.,dot(n,normalize(vec3(-.48,-.65,.85))));
        float hi=pow(max(0.,dot(n,normalize(vec3(-.27,-.34,1.)))),28.);
        gl_FragColor=vec4(color.rgb*(color.a<.99?1.:light)+.45*hi,color.a);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Point program failed');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [i,name] of ['point','tint'].entries()){
      const a=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,16*i);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return rows=>{
      const data=new Float32Array(rows.length*8);
      for(let i=0;i<rows.length;i++){
        const [x,y,d,r,c,a]=rows[i];
        data.set([2*x/canvas.width-1,1-2*y/canvas.height,1-.2/d,2*r,...rgb(c),a],8*i);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS,0,rows.length);
    };
  }
  function software(canvas){
    const ctx=canvas.getContext('2d');
    return rows=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(const [x,y,,r,c,a] of rows){
        ctx.globalAlpha=a;
        if(r>5&&a===1){
          const g=ctx.createRadialGradient(x-r*.32,y-r*.38,0,x,y,r);
          g.addColorStop(0,'#fff');g.addColorStop(.36,'#'+c);g.addColorStop(1,'#'+c+'70');
          ctx.fillStyle=g;
        }else ctx.fillStyle='#'+c;
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    };
  }
  function viewer(host,wide=false,{walking=false}={}){
    host.innerHTML=`<div class="space-window"><canvas tabindex="0" aria-label="三维空间，方向键旋转，加减缩放，Shift 加方向键平移"></canvas><div class="markers"></div></div>
      <div class="orbit-tools">${wide?'<button data-cmd="all">全景</button>':''}<button data-cmd="spin" aria-pressed="false">自转</button><button data-cmd="out" aria-label="缩小">−</button><button data-cmd="reset">复位</button><button data-cmd="in" aria-label="放大">＋</button></div>`;
    let canvas=host.querySelector('canvas'),paint;
    try{paint=hardware(canvas)}catch{const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next}
    function fallback(){
      const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;
      paint=software(canvas);host.dataset.renderer='cpu';draw();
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
    let points=[],labels=[],low=false,spin=false,raf=0,prev=0,travel=null;
    function draw(){
      if(!canvas.offsetWidth||document.hidden)return;
      const dpr=low?1:Math.min(devicePixelRatio,2);
      const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
      const f=Math.min(w,h)*1.32*zoom,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      function project(x,y,z){
        x-=origin[0];y-=origin[1];z-=origin[2];
        const a=cy*x+sy*z,b=cy*z-sy*x,d=origin[3]-(sp*y+cp*b);
        return [w*(.5+dx)+a*f/d,h*(.5+dy)-(cp*y-sp*b)*f/d,d];
      }
      const rows=[];
      canvas.dataset.samples=points.length;
      const panoramic=origin[3]>14;
      for(const [x,y,z,r,c,a=1,group] of points){
        if(wide&&!panoramic&&!travel&&group!==home[4])continue;
        const [u,v,d]=project(x,y,z);
        if(d<=.12||d>(walking?35:origin[3]+(panoramic||travel?30:4)))continue;
        const size=Math.min(w*.28,Math.max(.8*dpr,r*f/d));
        if(u>=-size&&u<=w+size&&v>=-size&&v<=h+size)rows.push([u,v,d,size,c,a]);
      }
      paint(rows.sort((a,b)=>b[2]-a[2]));
      for(const [x,y,z,el] of labels){
        const [u,v,d]=project(x,y,z);
        el.hidden=!panoramic||!!travel||d<.2||u<0||v<0||u>w||v>h;
        el.style.left=u/dpr+'px';el.style.top=v/dpr+'px';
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
    const api={pause,draw,walk(z,data){
      if(!walking||!Number.isFinite(z))return;
      yaw=0;pitch=.055;zoom=.82;dx=0;dy=0;origin=target=[0,1.56,z,0];points=data;draw();
    },panorama(animate){focus([0,0,0,20],animate)},
      closeUp(){if(target[3]>14)focus(home)},
      quality(v){low=v;draw()},set(data){points=data;draw()},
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
