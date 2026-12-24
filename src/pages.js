// A page is a window into the current pattern, never a new launch.
const PatternPages = (() => {
  let clipboard=null, position=0, context='';
  function attach({wrap,scr,grid,events,total,offset,pageTicks,identity,zoom,commit}){
    if(identity!==context){position=0;context=identity;}
    const bar=document.createElement('section');
    bar.className='page-strip';
    bar.innerHTML='<div class="page-map"></div><div class="page-ops"><button>Fit</button><button>Copy page</button><button>Paste</button><button>Duplicate</button></div><output></output>';
    const map=bar.firstChild, msg=bar.lastChild;
    const count=Math.ceil(total/pageTicks);
    const start=e=>Math.max(0,e.time-offset);
    const inPage=i=>events.filter(e=>Math.floor(start(e)/pageTicks)===i);
    const buttons=[];
    let selected=Math.min(count-1,Math.floor(position*total/pageTicks));
    function paint(){
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));
      msg.textContent='Page '+(selected+1)+' · '+inPage(selected).length+' notes'+(clipboard?' · Copied P'+clipboard.page:'');
    }
    function jump(i){
      selected=i;
      const inner=scr.querySelector('.pr-inner');
      zoom(Math.max(1,total/pageTicks)); const width=(scr.clientWidth-46)*Math.max(1,total/pageTicks);
      inner.style.width='calc(46px + (100% - 46px) * '+Math.max(1,total/pageTicks)+')';
      position=i*pageTicks/total;
      scr.scrollLeft=position*width;
      paint();
    }
    for(let i=0;i<count;i++){
      const b=document.createElement('button');b.textContent='P'+(i+1);
      const notes=inPage(i);
      for(const e of notes){
        const dot=document.createElement('i');
        dot.style.left=((start(e)%pageTicks)*100/pageTicks)+'%';
        dot.style.width=Math.max(2,Math.min(e.gate,pageTicks-start(e)%pageTicks)*100/pageTicks)+'%';
        dot.style.bottom=(4+(e.note%12))+'px';b.append(dot);
      }
      b.onclick=()=>jump(i);map.append(b);buttons.push(b);
      if(i){
        const line=document.createElement('i');line.className='page-line';line.style.left=(100*i*pageTicks/total)+'%';grid.append(line);
      }
    }
    function copy(){
      const notes=inPage(selected).map(e=>({time:e.time-offset-selected*pageTicks,note:e.note,vel:e.vel,gate:e.gate}));
      if(!notes.length){msg.textContent='No notes starting on this page.';return false;}
      clipboard={page:selected+1,notes};paint();return true;
    }
    function paste(i){
      if(!clipboard){msg.textContent='Copy a page first.';return;}
      if(i>=count){msg.textContent='Extend the pattern first.';return;}
      if(inPage(i).length){msg.textContent='Choose an empty page to avoid overwriting notes.';return;}
      const add=clipboard.notes.map(e=>({...e,time:e.time+i*pageTicks+offset}));
      if(add.some(e=>e.time<0||e.time>=total||e.time+e.gate>total+offset)){
        msg.textContent='Selection exceeds the pattern. Extend it first.';return;
      }
      const error=commit(add);
      if(error)msg.textContent=error;
      else jump(i);
    }
    const [fit,c,p,d]=bar.querySelectorAll('.page-ops button');
    fit.onclick=()=>{zoom(1);scr.querySelector('.pr-inner').style.width='100%';scr.scrollLeft=0;position=selected=0;paint();};
    c.onclick=copy;p.onclick=()=>paste(selected);d.onclick=()=>{if(copy())paste(selected+1);};
    wrap.insertBefore(bar,scr);paint();
    const restore=()=>{scr.scrollLeft=position*(grid.clientWidth+2);};
    restore();
    const observer=new ResizeObserver(()=>{
      if(!scr.isConnected){observer.disconnect();return;}
      if(scr.clientWidth)restore();
    });
    observer.observe(scr);
    scr.addEventListener('scroll',()=>{
      position=scr.scrollLeft/Math.max(1,grid.clientWidth);
      const next=Math.min(count-1,Math.floor(position*total/pageTicks+0.02));
      if(selected!==next){selected=next;paint();}
    });
  }
  return {attach};
})();
