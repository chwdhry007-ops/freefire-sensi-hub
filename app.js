// Sensi Lab functional core
const CONFIG = {
  base: { general: 85, redDot: 90, _2x: 80, _4x: 70, awm: 60, freeLook: 75 },
  refreshBonus: { 60: 0, 90: 3, 120: 6, 144: 8 },
  fingerBonus: { 2: 0, 3: 4, 4: 7 },
  ramBonus: { 4: -4, 6: -2, 8: 0, 12: 2 },
  style: { balanced: 0, aggressive: 6, passive: -5 },
  drag: { light: 4, medium: 0, heavy: -4 },
  platform: { android: 0, ios: 2 }
};

const MODELS = [
  "Redmi Note 12","Redmi Note 13","Poco X5","Poco X6","Realme 11","Realme Narzo","Samsung A54","Samsung S23","iPhone 13","iPhone 14","iPhone 15","OnePlus Nord","Vivo V27","Oppo F23","Motorola Edge","Nothing Phone"
];

function clamp(v){ return Math.max(0, Math.min(200, Math.round(v))); }

function generate(){
  const platform = document.getElementById("platform").value;
  const ram = +document.getElementById("ram").value;
  const refresh = +document.getElementById("refresh").value;
  const fingers = +document.getElementById("fingers").value;
  const style = document.getElementById("style").value;
  const drag = document.getElementById("drag").value;
  const model = document.getElementById("model").value || "Custom";

  const bonus = (CONFIG.refreshBonus[refresh]||0) + (CONFIG.fingerBonus[fingers]||0) + (CONFIG.ramBonus[ram]||0) + (CONFIG.style[style]||0) + (CONFIG.drag[drag]||0) + (CONFIG.platform[platform]||0);

  const vals = {
    "General": clamp(CONFIG.base.general + bonus),
    "Red Dot": clamp(CONFIG.base.redDot + bonus + 2),
    "2x Scope": clamp(CONFIG.base._2x + bonus - 2),
    "4x Scope": clamp(CONFIG.base._4x + bonus - 6),
    "AWM Scope": clamp(CONFIG.base.awm + bonus - 10),
    "Free Look": clamp(CONFIG.base.freeLook + bonus)
  };

  const grid = document.getElementById("valueGrid");
  grid.innerHTML = Object.entries(vals).map(([k,v]) => `<div class="value-card"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("");
  document.getElementById("resultBox").hidden = false;
  document.getElementById("resultTitle").textContent = model + " settings";
  document.getElementById("resultMeta").textContent = `${platform} · ${ram}GB · ${refresh}Hz · ${fingers}F · ${style}`;
  window._lastVals = vals;
  const p = btoa(JSON.stringify({platform,ram,refresh,fingers,style,drag,model,vals})).replace(/=+$/,'');
  history.replaceState(null,"","#p="+p);
}

function copyVals(){
  if(!window._lastVals) return;
  const text = Object.entries(window._lastVals).map(([k,v])=>`${k}: ${v}`).join("\n");
  navigator.clipboard.writeText(text).then(()=>toast("Copied!")).catch(()=>toast("Copy failed"));
}

function shareVals(){
  if(!window._lastVals) return;
  const text = "My Free Fire Sensi Lab settings:\n" + Object.entries(window._lastVals).map(([k,v])=>`${k}: ${v}`).join("\n") + "\n" + location.href;
  if(navigator.share){
    navigator.share({title:"Sensi Lab", text}).catch(()=>{});
  } else {
    navigator.clipboard.writeText(text).then(()=>toast("Link + settings copied"));
  }
}

function toast(msg){
  let t = document.querySelector(".toast");
  if(!t){ t=document.createElement("div"); t.className="toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"), 2000);
}

function fillModels(){
  const dl = document.getElementById("models");
  if(dl) dl.innerHTML = MODELS.map(m=>`<option value="${m}">`).join("");
}

function setupTheme(){
  const btn = document.getElementById("themeBtn");
  if(!btn) return;
  btn.onclick = ()=>{
    document.body.classList.toggle("light");
    localStorage.setItem("sensi-theme", document.body.classList.contains("light") ? "light" : "dark");
  };
  if(localStorage.getItem("sensi-theme")==="light") document.body.classList.add("light");
}

function setupMenu(){
  const btn = document.getElementById("menuBtn");
  const nav = document.getElementById("nav");
  if(btn && nav) btn.onclick = ()=> nav.classList.toggle("open");
}

function setupGuides(){
  const list = document.getElementById("guideList");
  if(!list || !window.GUIDES) return;
  list.innerHTML = GUIDES.map(g => `<details class="guide-card"><summary>${g.t}</summary><div class="body">${g.b}</div></details>`).join("");
}

function setupTools(){
  const fps = document.getElementById("fpsOpt");
  const tip = document.getElementById("fpsTip");
  if(fps && tip){
    const update = ()=>{
      const v = +fps.value;
      tip.textContent = v<=30 ? "Low FPS: prioritize stability, lower graphics, close background apps." : v<=60 ? "60 FPS is a solid target for most phones. Keep temperature in check." : "High FPS needs strong cooling and a capable chipset. Watch for thermal throttling.";
    };
    fps.onchange = update; update();
  }
  const dpiBtn = document.getElementById("dpiBtn");
  const dpiTip = document.getElementById("dpiTip");
  if(dpiBtn && dpiTip){
    dpiBtn.onclick = ()=>{
      dpiTip.hidden = false;
      dpiTip.textContent = "Changing smallest width / DPI can affect all apps and may cause UI issues. Prefer in-game sensitivity first. Always note original value so you can revert. This tool does not change any Android setting.";
    };
  }
  const hudBtn = document.getElementById("hudBtn");
  const prev = document.getElementById("hudPreview");
  if(hudBtn && prev){
    hudBtn.onclick = ()=>{
      prev.hidden = !prev.hidden;
      if(!prev.hidden){
        prev.innerHTML = `
          <div class="hud-btn" style="left:8%;bottom:18%;width:52px;height:52px">Fire</div>
          <div class="hud-btn" style="right:12%;bottom:22%;width:48px;height:48px">Scope</div>
          <div class="hud-btn" style="left:12%;bottom:42%;width:44px;height:44px">Jump</div>
          <div class="hud-btn" style="right:8%;top:28%;width:40px;height:40px">Peek</div>
          <div class="hud-btn" style="left:40%;bottom:12%;width:70px;height:36px">Move</div>
        `;
      }
    };
  }
}

function loadFromHash(){
  const h = location.hash;
  if(!h.startsWith("#p=")) return;
  try{
    const data = JSON.parse(atob(h.slice(3)));
    if(data.platform) document.getElementById("platform").value = data.platform;
    if(data.ram) document.getElementById("ram").value = data.ram;
    if(data.refresh) document.getElementById("refresh").value = data.refresh;
    if(data.fingers) document.getElementById("fingers").value = data.fingers;
    if(data.style) document.getElementById("style").value = data.style;
    if(data.drag) document.getElementById("drag").value = data.drag;
    if(data.model) document.getElementById("model").value = data.model;
    if(data.vals){
      window._lastVals = data.vals;
      const grid = document.getElementById("valueGrid");
      grid.innerHTML = Object.entries(data.vals).map(([k,v]) => `<div class="value-card"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("");
      document.getElementById("resultBox").hidden = false;
      document.getElementById("resultTitle").textContent = (data.model||"Profile") + " settings";
    }
  }catch(e){}
}

document.addEventListener("DOMContentLoaded", ()=>{
  document.getElementById("year") && (document.getElementById("year").textContent = new Date().getFullYear());
  fillModels();
  setupTheme();
  setupMenu();
  setupGuides();
  setupTools();
  loadFromHash();
  const gen = document.getElementById("generateBtn");
  if(gen) gen.onclick = generate;
  const copy = document.getElementById("copyBtn");
  if(copy) copy.onclick = copyVals;
  const share = document.getElementById("shareBtn");
  if(share) share.onclick = shareVals;
});
