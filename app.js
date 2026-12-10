/* Device-tiered, honest recommendation model */
(function(){
'use strict';
const $=id=>document.getElementById(id);const clamp=(v,a=0,b=200)=>Math.max(a,Math.min(b,Math.round(v)));let latest=null;
function read(){
 const refresh=$('refresh').value==='custom'?Number($('refreshCustom').value):Number($('refresh').value);
 return {platform:$('platform').value,model:$('model').value.trim(),ram:Number($('ram').value),tier:$('tier').value,refresh,fps:Number($('fps').value),size:$('size').value,fingers:Number($('fingers').value),style:$('style').value,drag:$('drag').value,goal:$('goal').value,currentDpi:$('currentDpi').value?Number($('currentDpi').value):null};
}
function validate(d){if(!Number.isFinite(d.refresh)||d.refresh<30||d.refresh>240)return 'Enter a screen refresh rate from 30 to 240 Hz.';if(d.platform==='android'&&d.currentDpi!==null&&(d.currentDpi<200||d.currentDpi>700))return 'Android DPI must be between 200 and 700, or leave it blank.';return ''}
function recommend(d){
 // Higher FPS and good hardware reduce input compensation.
 // Low-end devices receive a meaningfully higher drag/general starting point.
 const tierBase={low:178,mid:151,high:132}[d.tier];
 const fpsAdjustment={30:18,40:12,60:4,90:-5,120:-12}[d.fps]||0;
 const ramAdjustment={2:10,3:8,4:5,6:2,8:0,12:-3,16:-5}[d.ram]||0;
 const refreshAdjustment=d.refresh<=60?10:d.refresh<=90?6:d.refresh>=144?-4:0;
 const sizeAdjustment={small:3,standard:0,large:-3}[d.size]||0;
 const fingerAdjustment={2:-5,3:0,4:5,5:8}[d.fingers]||0;
 const styleAdjustment={balanced:0,rush:7,steady:-6}[d.style]||0;
 const dragAdjustment={light:8,medium:0,heavy:-8}[d.drag]||0;
 const goalAdjustment={balanced:0,tracking:3,drag:8}[d.goal]||0;
 let general=tierBase+fpsAdjustment+ramAdjustment+refreshAdjustment+sizeAdjustment+fingerAdjustment+styleAdjustment+dragAdjustment+goalAdjustment;
 if(d.platform==='ios') general-=6;
 general=clamp(general,90,200);
 const stability=d.tier==='low'?-2:d.tier==='high'?3:0;
 return {
  'General':clamp(general),
  'Red Dot':clamp(general+5),
  '2× Scope':clamp(general-12),
  '4× Scope':clamp(general-22),
  'Sniper Scope':clamp(general-35),
  'Free Look':clamp(general-8+stability)
 };
}
function dpi(d){
 if(d.platform==='ios')return {title:'Not applicable',detail:'iPhone does not expose Android DPI settings. Use in-game sensitivity only; do not attempt an Android DPI change.'};
 let base=d.tier==='low'?480:d.tier==='mid'?430:390;
 base+=d.ram<=3?25:d.ram<=6?15:d.ram>=12?-25:d.ram>=16?-35:0;
 base+=d.size==='large'?20:d.size==='small'?-15:0;
 base+=d.refresh>=144?-10:0;
 base=clamp(base,300,560);
 const low=clamp(base-20,300,540),high=clamp(base+20,320,560);
 if(d.currentDpi){return {title:d.currentDpi+' DPI',detail:'Your current value is kept as the reference. A safe test range is '+low+'–'+high+' DPI. Start by changing only '+(base-d.currentDpi>0?'a few points upward':'a few points downward')+' or revert to '+d.currentDpi+'.'}}
 return {title:base+' DPI',detail:'Model-independent starting suggestion: '+low+'–'+high+' DPI. This is not a verified manufacturer/default value. Keep original DPI and change cautiously.'};
}
function render(d,values){
 const grid=$('valueGrid');grid.replaceChildren();Object.entries(values).forEach(([name,v])=>{const el=document.createElement('div');el.className='value';el.innerHTML='<strong>'+v+'</strong><span>'+name+'</span>';grid.append(el)});
 const model=d.model||'Custom '+(d.platform==='ios'?'iPhone':'Android')+' device';$('resultTitle').textContent=model+' — starting profile';$('resultMeta').textContent=d.platform==='ios'?'iPhone / iOS':'Android'+' · '+d.ram+' GB RAM · '+d.tier+' tier · '+d.refresh+' Hz · '+d.fps+' FPS';
 const dp=dpi(d);$('dpiResult').innerHTML='<div class="dpi-main"><strong>'+dp.title+'</strong><span>'+ (d.platform==='ios'?'iOS has no Android DPI control':'Suggested starting point')+'</span></div><p class="dpi-detail">'+dp.detail+'</p>';
 $('deviceCheck').textContent=d.refresh>=144?'144 Hz display ≠ 144 FPS. This profile uses your actual '+d.fps+' FPS target.':'The screen refresh rate and stable game FPS are both used. Do not use maximum FPS if the game throttles.';
 $('result').hidden=false;latest={model,details:d,values};try{localStorage.setItem('sensi-profile-v2',JSON.stringify(latest))}catch(e){}$('result').scrollIntoView({behavior:'smooth',block:'start'});
}
function toast(t){const x=$('toast');x.textContent=t;x.classList.add('show');clearTimeout(toast.tm);toast.tm=setTimeout(()=>x.classList.remove('show'),2000)}
async function copy(){if(!latest)return;const text=[latest.model+' — Free Fire starting settings','Platform: '+latest.details.platform,'RAM: '+latest.details.ram+' GB','Tier: '+latest.details.tier,'Screen: '+latest.details.refresh+' Hz','Stable FPS: '+latest.details.fps,'',...Object.entries(latest.values).map(([k,v])=>k+': '+v),'','Starting points only — tune in Training Grounds.'].join('\n');try{await navigator.clipboard.writeText(text);toast('Copied')}catch(e){toast('Clipboard unavailable')}}
$('refresh').addEventListener('change',()=>{$('refreshCustom').hidden=$('refresh').value!=='custom'});
$('platform').addEventListener('change',()=>{const ios=$('platform').value==='ios';$('currentDpi').disabled=ios;$('currentDpi').placeholder=ios?'Not applicable on iOS':'Optional, e.g. 420'});
$('sensiForm').addEventListener('submit',e=>{e.preventDefault();const d=read(),error=validate(d);$('formError').textContent=error;$('formError').hidden=!error;if(error)return;render(d,recommend(d))});
$('copyBtn').addEventListener('click',copy);$('saveBtn').addEventListener('click',()=>{if(!latest)return;try{localStorage.setItem('sensi-saved-profile',JSON.stringify(latest));toast('Saved on this device')}catch(e){toast('Browser storage unavailable')}});$('resetBtn').addEventListener('click',()=>{$('sensiForm').reset();$('refreshCustom').hidden=true;$('result').hidden=true;$('formError').hidden=true;window.scrollTo({top:$('generator').offsetTop,behavior:'smooth'})});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
