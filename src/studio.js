// Display the merged Bluetooth stream. Never echo incoming notes.
const Studio = (() => {
  const panel = document.getElementById('page-controller');
  const storage = 'studio.mpk.v1';
  let running=false, map = {}, focus = 'K1', learning = false, bank = 0, track = 7;
  try { map = JSON.parse(localStorage.getItem(storage)) || {}; } catch {}
  const params = {7:'Volume',10:'Pan',74:'Cutoff',91:'Reverb'};
  const $ = id => panel.querySelector('#'+id);
  const title = id => id[0]==='K' ? 'Knob '+id.slice(1) : 'Pad '+id;
  panel.innerHTML = `
    <div class="st-head"><div><small>AKAI</small><h2>MPK mini MK3</h2></div><select id="st-track" aria-label="Knob destination track"></select></div>
    <div id="st-stream" aria-label="Latest MIDI event">Waiting for MIDI input</div>
    <div class="st-deck">
      <div class="st-left"><div id="st-stick" aria-label="Pitch bend and modulation"><i></i></div>
        <b>AKAI</b><small>MPK mini</small></div>
      <div id="st-pads" class="st-grid" aria-label="Pads"></div>
      <div class="st-console"><output id="st-display"></output><span id="st-bank"><button aria-label="Bank A">A</button><button aria-label="Bank B">B</button></span></div>
      <div id="st-knobs" class="st-grid" aria-label="Knobs"></div>
      <div id="st-keys" aria-label="Keyboard activity"></div>
    </div>
    <section class="st-edit">
      <h3 id="st-title"></h3>
      <div class="st-actions"><button id="st-learn">Learn</button><button id="st-forget">Forget</button>
      <select id="st-target" aria-label="Destination"></select></div>
      <p id="st-status" role="status"></p>
      <label id="st-armrow"><input type="checkbox" id="st-arm"> Enable mapped output on this tab</label>
      <p>Playback and USB input share this stream. Learn with playback stopped. The original control may still affect the instrument.</p>
    </section>`;
  const arm = $('st-arm'), target = $('st-target'), status = $('st-status');
  const trackOptions=SEQTRAK.TRACKS.map((t,i)=>'<option value="'+i+'">'+(i+1)+' · '+t.name+'</option>').join('');
  $('st-track').innerHTML=trackOptions;
  const save = () => {try {localStorage.setItem(storage,JSON.stringify(map));} catch {status.textContent='Storage unavailable. Changes last for this session.';}};
  const cards = new Map(), values = new Map();
  const knob = () => focus.startsWith('K');
  function paint(id) {
    const b=cards.get(id), m=map[id], val=values.get(id);
    if (!b) return;
    b.setAttribute('aria-pressed',String(focus===id));
    b.children[0].textContent=id;
    b.children[1].textContent=val ?? '–';
    b.children[2].textContent=m ? params[m.to] || (m.to==='track'?SEQTRAK.TRACKS[m.part].name:m.key.split('/')[1]+' '+m.key.split('/')[2]) : 'Free';
    b.style.setProperty('--angle',(-135+(val??0)*270/127)+'deg');
    if(focus===id)$('st-display').textContent=id+' · '+(val??'–');
    b.classList.toggle('hit',id[0]!=='K'&&val>0);
    b.style.setProperty('--level', (val||0)*100/127+'%');
  }
  function select(id) {
    focus=id; learning=false;
    $('st-title').textContent=title(id)+(map[id]?' · '+map[id].key.replaceAll('/',' '):'');
    $('st-learn').textContent='Learn';
    $('st-forget').disabled=target.disabled=!map[id];
    target.innerHTML='<option value="">Monitor only</option>'+(knob()
      ? Object.entries(params).map(([v,n])=>'<option value="'+v+'">'+n+' · selected track</option>').join('')
      : '<optgroup label="Set knob destination">'+trackOptions+'</optgroup>');
    target.value=map[id]?.to==='track'?String(map[id].part):map[id]?.to||'';
    status.textContent=map[id]?'Learned on this device.':'Tap Learn, then '+(knob()?'turn this knob.':'strike this pad.');
    cards.forEach((_,k)=>paint(k));
  }
  function deck(){
    cards.clear();
    for(const [container,ids] of [['st-knobs',[1,2,3,4,5,6,7,8]],['st-pads',[5,6,7,8,1,2,3,4]]]){
      const root=$(container); root.replaceChildren();
      for(const i of ids){
        const id=(container==='st-knobs'?'K':bank?'B':'A')+i;
        const b=document.createElement('button'); b.innerHTML='<span></span><strong></strong><small></small>';
        b.setAttribute('aria-label',title(id)); b.onclick=()=>select(id); cards.set(id,b);root.append(b);
      }
    }
    [...$('st-bank').children].forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===bank));
      b.onclick=()=>{bank=i;deck();};
    });
    select(knob()?focus:(bank?'B':'A')+focus.slice(1));
  }
  const keys=Array.from({length:25},(_,i)=>{
    const el=document.createElement('i');
    if([1,3,6,8,10].includes(i%12)){
      el.className='black';
      el.style.left=($('st-keys').querySelectorAll('i:not(.black)').length*100/15)+'%';
    }
    $('st-keys').append(el);return el;
  });
  const held=new Set();
  function setTrack(p){track=p;$('st-track').value=p;}
  $('st-track').onchange=()=>{
    setTrack(+$('st-track').value);
    status.textContent='Knobs target '+SEQTRAK.TRACKS[track].name+'.';
  };
  $('st-learn').onclick=()=>{
    arm.checked=false;
    learning=!learning;
    $('st-learn').textContent=learning?'Cancel':'Learn';
    status.textContent=learning?(knob()?'Turn one knob now…':'Strike one pad now…'):'Learning cancelled.';
  };
  $('st-forget').onclick=()=>{arm.checked=false;delete map[focus];values.delete(focus);save();select(focus);};
  target.onchange=()=>{
    arm.checked=false;
    const route=!knob()&&target.value!=='';
    if(route)map[focus].part=+target.value;
    map[focus].to=route?'track':target.value;
    save();select(focus);
    if(route)status.textContent='When enabled, this pad targets knobs to '+SEQTRAK.TRACKS[map[focus].part].name+'.';
  };
  arm.onchange=()=>{learning=false;select(focus);};
  const reset=()=>{arm.checked=false;learning=false;held.clear();$('st-stick').removeAttribute('style');for(const id of values.keys())if(id[0]!=='K')values.delete(id);keys.forEach(k=>k.classList.remove('lit'));select(focus);};
  document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',reset));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  const sent=new Map();
  function input(d){
    if(panel.classList.contains('hidden')||document.hidden||d.length!==3)return;
    const type=d[0]>>4, ch=(d[0]&15)+1, num=d[1], cc=type===11;
    if(type===14){
      const bend=(d[2]<<7)+d[1]-8192;
      $('st-stick').style.setProperty('--x',bend*22/8192+'%');
      $('st-stream').textContent='Ch'+ch+' · Pitch bend · '+bend;
      return;
    }
    if(cc&&num===1)$('st-stick').style.setProperty('--y',-d[2]*22/127+'%');
    if(!cc&&type!==8&&type!==9)return;
    const v=type===8?0:d[2], key='Ch'+ch+'/'+(cc?'CC':'Note')+'/'+num;
    if(cc&&performance.now()-(sent.get(key)??-Infinity)<250)return;
    $('st-stream').textContent=key.replaceAll('/','  ·  ')+'  →  '+v;
    if(!cc){
      if(v)held.add(key);else held.delete(key);
      const idx=num-48;
      if(keys[idx])keys[idx].classList.toggle('lit',[...held].some(k=>k.endsWith('/'+num)));
    }
    const match=Object.keys(map).find(id=>map[id].key===key);
    if(match&&!cc&&!v){values.set(match,0);paint(match);}
    if(learning){
      if(cc!==knob()||(!cc&&!v))return;
      if(match&&match!==focus){status.textContent='Already assigned to '+title(match)+'. Forget it there first.';return;}
      map[focus]={key,to:''};values.set(focus,v);save();select(focus);return;
    }
    if(!match)return;
    values.set(match,v);paint(match);
    if(!cc&&v&&!cards.has(match))$('st-stream').textContent+=' · Pad '+match;
    const m=map[match];
    if(running||!arm.checked||!m.to||!MIDIManager.isConnected())return;
    if(!cc&&v&&m.to==='track'){
      setTrack(m.part);status.textContent='Knob destination: '+SEQTRAK.TRACKS[track].name;return;
    }
    if(!cc||!Object.hasOwn(params,m.to))return;
    const out='Ch'+(track+1)+'/CC/'+m.to;
    if(out===key||Object.values(map).some(x=>x.key===out)){
      status.textContent='Skipped output: destination already used as an input.';return;
    }
    sent.set(out,performance.now());MIDIManager.sendCC(track,+m.to,v);
  }
  deck();setTrack(track);
  function transport(v){
    running=v;
    if(v){ reset();status.textContent='Monitoring playback. Stop to learn or enable output.'; }
    arm.disabled=$('st-learn').disabled=running;
  }
  return {input,setTrack,reset,transport};
})();
