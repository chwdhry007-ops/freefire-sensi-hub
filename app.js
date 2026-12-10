/* Transparent, browser-only recommendation model. Values are starting points, not device benchmark claims. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (n,min,max) => Math.max(min,Math.min(max,Math.round(n)));
  let latest = null;

  function readForm(){
    const platform=$('platform').value;
    const refreshChoice=$('refresh').value;
    const refresh=refreshChoice==='other' ? Number($('refreshCustom').value) : refreshChoice==='unknown' ? null : Number(refreshChoice);
    const fps=$('fps').value==='unknown'?null:Number($('fps').value);
    const ram=$('ram').value==='unknown'?null:Number($('ram').value);
    const screenSize=$('screenSize').value?Number($('screenSize').value):null;
    const currentDpi=$('currentDpi').value?Number($('currentDpi').value):null;
    return {platform,brand:$('brand').value.trim(),model:$('model').value.trim(),refresh,fps,ram,screenSize,currentDpi,fingers:Number($('fingers').value),style:$('style').value,drag:$('drag').value};
  }
  function validate(d){
    if($('refresh').value==='other'&&(!Number.isFinite(d.refresh)||d.refresh<30||d.refresh>240)) return 'Enter a refresh rate between 30 and 240 Hz, or choose a listed value.';
    if(d.screenSize!==null&&(!Number.isFinite(d.screenSize)||d.screenSize<3||d.screenSize>10)) return 'Screen size must be between 3 and 10 inches.';
    if(d.currentDpi!==null&&(!Number.isFinite(d.currentDpi)||d.currentDpi<100||d.currentDpi>1000)) return 'Current DPI must be between 100 and 1000, or leave it blank.';
    return '';
  }
  function recommend(d){
    // Refresh rate and stable FPS are deliberately weighted modestly; RAM has no direct aim bonus.
    let motion=0;
    if(d.refresh!==null) motion += clamp((d.refresh-60)/20,-1,4);
    if(d.fps!==null) motion += clamp((d.fps-30)/20,-1,3);
    const ramNudge=d.ram!==null&&d.ram<=3?-1:0;
    const touch={light:3,medium:0,heavy:-3}[d.drag];
    const style={balanced:0,rush:4,steady:-4}[d.style];
    const fingers={2:-1,3:0,4:1,5:1}[d.fingers];
    const base=92+motion+ramNudge+touch+style+fingers;
    const vals={
      'General':clamp(base,0,200),
      'Red Dot':clamp(base+3,0,200),
      '2× Scope':clamp(base-8,0,200),
      '4× Scope':clamp(base-18,0,200),
      'Sniper Scope':clamp(base-30,0,200),
      'Free Look':clamp(base-10,0,200)
    };
    return vals;
  }
  function esc(s){const el=document.createElement('span');el.textContent=s;return el.innerHTML;}
  function render(d,vals){
    const grid=$('valuesGrid');grid.replaceChildren();
    Object.entries(vals).forEach(([name,value])=>{const item=document.createElement('div');item.className='value-item';const strong=document.createElement('strong');strong.textContent=value;const label=document.createElement('span');label.textContent=name;item.append(strong,label);grid.append(item);});
    const device=[d.brand,d.model].filter(Boolean).join(' ')||'Custom device';
    $('resultTitle').textContent=device+' settings';
    $('resultMeta').textContent=[d.platform==='ios'?'iOS':'Android',d.ram===null?'RAM not specified':d.ram+' GB RAM',d.refresh===null?'refresh rate not specified':d.refresh+' Hz screen',d.fps===null?'FPS not specified':d.fps+' FPS target'].join(' · ');
    const notes=[];
    notes.push(d.fps!==null&&d.refresh!==null&&d.fps>d.refresh?'Your selected FPS is higher than the screen refresh rate. Check the game/device limit.':'Refresh rate and FPS are separate; the chosen FPS is a target, not a live measurement.');
    notes.push(d.ram!==null&&d.ram<=3?'Low RAM can contribute to stutter. Close background apps and prioritize stable graphics; RAM does not directly set aim sensitivity.':'RAM is shown for context and has little/no direct effect on the aim formula.');
    if(d.platform==='ios') notes.push('iOS does not provide an Android-style user DPI setting. No DPI value is recommended.');
    else if(d.currentDpi!==null) notes.push('You entered '+d.currentDpi+' DPI as your current value. Keep your familiar default first; this tool does not verify the manufacturer default.');
    else notes.push('Android DPI: no verified model-specific value is available from the information entered. Keep the phone default. Avoid copying a random DPI or changing “smallest width” without knowing how to restore it.');
    if(d.screenSize!==null) notes.push('Screen size ('+d.screenSize+' in) is recorded for this profile but is not enough by itself to infer the phone’s actual density.');
    $('deviceNotes').replaceChildren();const ul=document.createElement('ul');notes.forEach(text=>{const li=document.createElement('li');li.textContent=text;ul.append(li);});$('deviceNotes').append(ul);
    $('result').hidden=false;latest={device,details:d,values:vals};
    try{localStorage.setItem('sensi-last-profile',JSON.stringify(latest));}catch(_e){}
    $('result').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function toast(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2200);}
  function plainText(){return [latest.device+' — Free Fire MAX starting settings','Platform: '+latest.details.platform,'RAM: '+(latest.details.ram??'Not specified')+' GB','Refresh: '+(latest.details.refresh??'Not specified')+' Hz','Stable FPS target: '+(latest.details.fps??'Not specified'),'',...Object.entries(latest.values).map(([k,v])=>k+': '+v),'','Starting points only; not guaranteed.'].join('\n');}
  async function copy(){if(!latest)return;try{await navigator.clipboard.writeText(plainText());toast('Settings copied.');}catch(_e){const ta=document.createElement('textarea');ta.value=plainText();ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?'Settings copied.':'Copy is not available in this browser.');}}
  $('refresh').addEventListener('change',()=>{$('refreshCustom').hidden=$('refresh').value!=='other';});
  $('platform').addEventListener('change',()=>{const ios=$('platform').value==='ios';$('currentDpi').disabled=ios;$('currentDpi').placeholder=ios?'Not applicable on iPhone':'Leave blank if unknown';});
  $('sensiForm').addEventListener('submit',e=>{e.preventDefault();const d=readForm(),error=validate(d);$('formError').textContent=error;$('formError').hidden=!error;if(error){$('formError').focus();return;}render(d,recommend(d));});
  $('copyBtn').addEventListener('click',copy);
  $('saveBtn').addEventListener('click',()=>{if(!latest)return;try{localStorage.setItem('sensi-saved-profile',JSON.stringify(latest));toast('Profile saved on this device only.');}catch(_e){toast('Browser storage is unavailable.');}});
  $('resetBtn').addEventListener('click',()=>{ $('sensiForm').reset();$('refreshCustom').hidden=true;$('formError').hidden=true;$('result').hidden=true;latest=null;window.scrollTo({top:$('generator').offsetTop-70,behavior:'smooth'}); });
  document.querySelectorAll('[data-vote]').forEach(button=>button.addEventListener('click',()=>{try{const key='sensi-local-votes';const votes=JSON.parse(localStorage.getItem(key)||'[]');votes.push({vote:button.dataset.vote,time:Date.now()});localStorage.setItem(key,JSON.stringify(votes));$('feedbackStatus').textContent='Thanks — saved privately on this device.';}catch(_e){$('feedbackStatus').textContent='Thanks for the feedback.';}}));
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
