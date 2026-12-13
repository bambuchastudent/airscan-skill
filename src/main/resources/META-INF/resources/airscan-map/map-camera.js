(() => {
  const svg=document.getElementById("map"), frame=document.getElementById("map-frame");
  if(!svg||!frame)return;
  const plus=document.getElementById("map-zoom-in"),minus=document.getElementById("map-zoom-out");
  const reset=document.getElementById("map-reset"), status=document.getElementById("map-zoom-status");
  const pointers=new Map();
  let view={x:0,y:0,w:1064,h:590}, home={...view}, bounds=[210,115,920,520], moved=false, suppress=false, hasFit=false;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function rect(){const r=svg.getBoundingClientRect();return r.width&&r.height?r:{left:0,top:0,width:1064,height:590};}
  function apply(v){
    view=v;
    svg.setAttribute("viewBox",[v.x,v.y,v.w,v.h].map(n=>n.toFixed(3)).join(" "));
    const z=home.w/v.w;
    if(status)status.textContent=Math.round(z*100)+"%";
    if(plus)plus.disabled=z>=7.99;
    if(minus)minus.disabled=z<=.751;
  }
  function fit(){
    const r=rect(), aspect=r.width/r.height,[l,t,right,bottom]=bounds;
    const w=Math.max(150,right-l,(bottom-t)*aspect)*1.13;
    const h=w/aspect;
    home={x:(l+right-w)/2,y:(t+bottom-h)/2,w,h};
    apply({...home});
  }
  function worldAt(x,y,v=view){
    const r=rect(); return [v.x+(x-r.left)*v.w/r.width,v.y+(y-r.top)*v.h/r.height];
  }
  function zoom(factor,oldX,oldY,newX=oldX,newY=oldY){
    const r=rect();
    if(oldX===undefined){oldX=newX=r.left+r.width/2;oldY=newY=r.top+r.height/2;}
    const [wx,wy]=worldAt(oldX,oldY);
    const w=clamp(view.w/factor,home.w/8,home.w/.75), h=w*r.height/r.width;
    const x=wx-(newX-r.left)*w/r.width,y=wy-(newY-r.top)*h/r.height;
    apply({x:clamp(x,-w*.75,1064-w*.25),y:clamp(y,-h*.75,590-h*.25),w,h});
  }
  const pos=e=>[e.clientX,e.clientY];
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  svg.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse"&&e.button!==0)return;
    if(!pointers.size){moved=false;suppress=false;}
    pointers.set(e.pointerId,{cur:pos(e),start:pos(e)});
    if(pointers.size>1)moved=true;
  });
  svg.addEventListener("pointermove",e=>{
    const item=pointers.get(e.pointerId);if(!item)return;
    const p=pos(e), prev=item.cur;
    if(!moved&&length(p,item.start)<6)return;
    moved=true;item.cur=p;
    try{if(!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);}catch{}
    const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1]?.cur;
    if(other){
      const a=mid(prev,other),b=mid(p,other),d=length(prev,other);
      if(d>2)zoom(length(p,other)/d,...a,...b);
    }else zoom(1,...prev,...p);
  });
  function end(e){
    if(!pointers.delete(e.pointerId))return;
    if(moved){suppress=true;setTimeout(()=>{if(!pointers.size)suppress=false;},420);}
  }
  for(const name of ["pointerup","pointercancel","lostpointercapture","pointerleave"])svg.addEventListener(name,e=>{
    if(name==="pointerleave"&&svg.hasPointerCapture?.(e.pointerId))return;end(e);
  });
  svg.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
  svg.addEventListener("wheel",e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(e.deltaY<0?1.18:1/1.18,...pos(e));}},{passive:false});
  plus?.addEventListener("click",()=>zoom(1.42));
  minus?.addEventListener("click",()=>zoom(1/1.42));
  reset?.addEventListener("click",fit);
  svg.addEventListener("keydown",e=>{
    if(!["+", "=", "-", "0","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    if(e.key==="+"||e.key==="="||e.key==="-")zoom(e.key==="-"?1/1.42:1.42);
    else if(e.key==="0")fit();
    else{
      const r=rect(),x=r.left+r.width/2,y=r.top+r.height/2;
      zoom(1,x,y,x+({ArrowLeft:50,ArrowRight:-50}[e.key]||0),y+({ArrowUp:50,ArrowDown:-50}[e.key]||0));
    }
    e.preventDefault();
  });
  if(typeof ResizeObserver==="function")new ResizeObserver(()=>{
    const r=rect(),aspect=r.width/r.height;
    if(Math.abs(view.w/view.h-aspect)>.02){
      const ratio=home.w/view.w, cx=view.x+view.w/2,cy=view.y+view.h/2;
      fit();if(ratio>1.01){const w=home.w/ratio,h=w/aspect;apply({x:cx-w/2,y:cy-h/2,w,h});}
    }
  }).observe(svg);
  window.AirScanMapCamera={
    setPoints(points){if(points.length>1){bounds=[Math.min(...points.map(p=>p[0]))-28,Math.min(...points.map(p=>p[1]))-24,Math.max(...points.map(p=>p[0]))+28,Math.max(...points.map(p=>p[1]))+24];if(!hasFit){hasFit=true;fit();}}},
    screenPoint(x,y){const r=rect();return [r.left+(x-view.x)*r.width/view.w,r.top+(y-view.y)*r.height/view.h];},
    fit,
  };
})();
