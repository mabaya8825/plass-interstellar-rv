"use strict";
// Fictional vehicle registry and expedition history, stored only in this browser.
// A model has at most one registered household, matching My Spacecraft's per-model state.
const regId=id=>document.getElementById(id),regKey="aurelis-private-fleet-v1",regHistoryKey="aurelis-travel-history-v1";
let registry={active:null,ships:[]},travelHistory=[],regStorage=true;
const regFinish={"0":"Standard","8500":"Botanical","12000":"Observatory"};
const regTerm=[0,15,20,30];
const modelIndex=id=>fleet.findIndex(m=>m.id===id);
function cleanName(value,fallback){return typeof value==="string"&&value.trim()?value.trim().slice(0,40):fallback}
function normalizeConfig(raw,m){
 const finish=Object.prototype.hasOwnProperty.call(regFinish,String(raw?.finish))?String(raw.finish):"0";
 const garden=raw?.garden===true,robots=raw?.robots===true,term=regTerm.includes(Number(raw?.term))?Number(raw.term):0;
 return {finish,garden,robots,term,total:m.price+Number(finish)+(garden?15000:0)+(robots?9000:0)}
}
function readSavedConfig(m){try{const value=JSON.parse(localStorage.getItem("aurelis-"+m.id)||"null");return value?normalizeConfig(value,m):null}catch{return null}}
function normalizeRegistry(raw){
 const ships=[];if(Array.isArray(raw?.ships))raw.ships.forEach(s=>{let i=modelIndex(s?.model);if(i<0||ships.some(a=>a.model===s.model))return;const m=fleet[i];ships.push({model:m.id,name:cleanName(s.name,m.name),config:normalizeConfig(s.config,m)})});
 return {ships,active:ships.some(s=>s.model===raw?.active)?raw.active:ships[0]?.model??null}
}
function normalizeHistory(raw){
 if(!Array.isArray(raw))return [];
 return raw.filter(r=>r&&typeof r==="object"&&modelIndex(r.model)>=0&&worlds.some(w=>w.id===r.world)&&Number.isFinite(r.duration)&&r.duration>=1&&Number.isFinite(r.stay)&&r.stay>=1&&Number.isFinite(r.crew)&&r.crew>=1).slice(0,100).map(r=>({
  model:r.model,world:r.world,name:cleanName(r.name,fleet[modelIndex(r.model)].name),crew:Math.min(fleet[modelIndex(r.model)].people,Math.round(r.crew)),stay:Math.round(r.stay),duration:Math.round(r.duration),reserve:Math.max(0,Math.min(100,Math.round(Number(r.reserve)||0))),recorded:typeof r.recorded==="string"?r.recorded.slice(0,32):""
 }))
}
try{registry=normalizeRegistry(JSON.parse(localStorage.getItem(regKey)||"null"));travelHistory=normalizeHistory(JSON.parse(localStorage.getItem(regHistoryKey)||"[]"))}catch{regStorage=false}
function saveRegistry(){
 try{localStorage.setItem(regKey,JSON.stringify(registry));localStorage.setItem(regHistoryKey,JSON.stringify(travelHistory));regStorage=true}catch{regStorage=false}
 regId("registryStorage").textContent=regStorage?"Fleet and expedition history stay on this device. They are independent of actual purchases or accounts.":"Local storage is unavailable. Registry and history are available for this page session only.";
}
function regFind(model){return registry.ships.find(s=>s.model===model)}
function displayCraftName(model){return regFind(model)?.name||fleet[modelIndex(model)]?.name||"Aurelis"}
function writeRegFeedback(text){regId("registryFeedback").textContent=text}
function upsertCraft(i,config,name,replaceConfig=false){
 const m=fleet[i];if(!m)return;
 let s=regFind(m.id);
 if(!s){s={model:m.id,name:cleanName(name,m.name),config:normalizeConfig(config,m)};registry.ships.push(s)}
 else{if(typeof name==="string"&&name.trim())s.name=cleanName(name,m.name);if(replaceConfig)s.config=normalizeConfig(config,m)}
 registry.active=m.id;saveRegistry();renderRegistry();return s;
}
function craftLabel(s){return s.name+" · Aurelis "+fleet[modelIndex(s.model)].name}
function insertText(el,tag,text,className){const n=document.createElement(tag);if(className)n.className=className;n.textContent=text;el.append(n);return n}
function actionButton(text,callback,variant="cta secondary"){const b=document.createElement("button");b.className=variant;b.type="button";b.textContent=text;b.onclick=callback;return b}
function appendShipImage(el,i){const photo=document.createElement("div");photo.className="registry-photo";photo.dataset.ship=String(i);photo.setAttribute("role","img");photo.setAttribute("aria-label","Concept exterior artwork for the Aurelis "+fleet[i].name);el.append(photo)}
function configureShip(i){location.hash="model-"+fleet[i].id;route();document.querySelector('[data-config="'+i+'"]').click()}
function activateShip(s){registry.active=s.model;saveRegistry();renderRegistry();writeRegFeedback(s.name+" is now the active spacecraft.")}
function openHousehold(i,expedition=null){
 if(!Number.isInteger(i)||!fleet[i])return;
 if(regFind(fleet[i].id)){registry.active=fleet[i].id;saveRegistry()}
 loadHome(i);
 if(expedition){
  // Transfer only the scenario/location and crew; preserve the independent household's supplies and history.
  if(homeState.deployed){homeState.deployed=false;homeLog("Surface equipment stowed before opening the expedition scenario.")}
  homeState.mode="surface";homeState.world=worlds.findIndex(w=>w.id===expedition.world);homeState.crew=bounded(expedition.crew,1,fleet[i].people);
  homeCrewOptions();homeLog("Opened a household scenario at "+worlds[homeState.world].name+" from the expedition plan. Household reserves remain independent.");renderHome();
 }
 location.hash="habitat";route();regId("homeContext").hidden=false;
 regId("homeContext").textContent=expedition?"Opened the surface scenario from your expedition. Household reserves and days remain independent.":"Opened "+displayCraftName(fleet[i].id)+" from your simulated fleet.";
}
function planRegisteredExpedition(i){
 if(regFind(fleet[i].id)){registry.active=fleet[i].id;saveRegistry()}
 location.hash="expeditions";route();
 if(running&&!complete){regId("expFleetContext").hidden=false;regId("expFleetContext").textContent="An expedition is already in progress. Complete or reset it before planning a different spacecraft.";return}
 if(complete)resetMission();
 expModel.value=String(i);crewOptions();expCrew.value=String(homeStates[fleet[i].id]?.crew>=1&&homeStates[fleet[i].id]?.crew<=fleet[i].people?Math.round(homeStates[fleet[i].id].crew):fleet[i].people);updatePlan();
 regId("expFleetContext").hidden=false;regId("expFleetContext").textContent="Planning an expedition with "+displayCraftName(fleet[i].id)+". You can change your spacecraft and route before beginning.";
}
function renderRegistry(){
 const act=regId("registryActive");act.replaceChildren();
 const active=regFind(registry.active);
 if(!active){act.hidden=true;regId("registryEmpty").hidden=false}
 else{act.hidden=false;regId("registryEmpty").hidden=true;const i=modelIndex(active.model),m=fleet[i];appendShipImage(act,i);
  const body=document.createElement("div");body.className="registry-body";
  insertText(body,"span","Active spacecraft","registry-active-badge");
  insertText(body,"h2",active.name);
  insertText(body,"p","Aurelis "+m.code+" — "+m.name+" · "+m.people+" resident"+(m.people===1?"":"s")+" · "+m.length+" ft","registry-sub");
  const grid=document.createElement("div");grid.className="registry-configuration";
  [["Simulated build price",dollars(active.config.total)],["Interior finish",regFinish[active.config.finish]],["Extra hydroponics",active.config.garden?"Included":"Standard equipment"],["Extra exterior robots",active.config.robots?"Included":"Standard equipment"]].forEach(([label,value])=>{const d=document.createElement("div");insertText(d,"strong",value);insertText(d,"span",label);grid.append(d)});
  body.append(grid);
  const controls=document.createElement("div");controls.className="buttons";
  controls.append(actionButton("Open household",()=>openHousehold(i),"cta"),actionButton("Plan an expedition",()=>planRegisteredExpedition(i)),actionButton("Configure model",()=>configureShip(i)),actionButton("Visit a spaceport",()=>openSpaceportsForCraft(i)),actionButton("Plan Grand Tour",()=>openGrandTourForCraft(i)),actionButton("Surface operations",()=>openSurfaceForCraft(i)),actionButton("My settlements",()=>openSettlementsForCraft(i)));
  body.append(controls);
  const renameForm=document.createElement("form");renameForm.className="registry-rename-form";
  const input=document.createElement("input");input.className="registry-rename";input.type="text";input.maxLength=40;input.value=active.name;input.setAttribute("aria-label","Spacecraft name");
  const rename=document.createElement("button");rename.className="small-button";rename.type="submit";rename.textContent="Rename";
  renameForm.append(input,rename);renameForm.onsubmit=e=>{e.preventDefault();active.name=cleanName(input.value,m.name);saveRegistry();renderRegistry();writeRegFeedback("Spacecraft renamed to "+active.name+".")};body.append(renameForm);
  act.append(body);
 }
 const grid=regId("registryShips");grid.replaceChildren();
 registry.ships.forEach(s=>{
  const i=modelIndex(s.model),m=fleet[i],a=document.createElement("article");a.className="registry-card";appendShipImage(a,i);
  const body=document.createElement("div");body.className="registry-body";insertText(body,"h3",s.name);insertText(body,"p","Aurelis "+m.code+" · "+m.people+" resident"+(m.people===1?"":"s")+" · "+dollars(s.config.total));
  insertText(body,"p",regFinish[s.config.finish]+" interior · "+(s.model===registry.active?"Active spacecraft":"Registered spacecraft"));
  const controls=document.createElement("div");controls.className="buttons";
  const set=actionButton(s.model===registry.active?"Active":"Set active",()=>activateShip(s),"small-button");set.disabled=s.model===registry.active;
  const remove=actionButton("Remove",()=>{if(!confirm("Remove the "+s.name+" fictional fleet registration? Its household, saved configurations and travel history will remain."))return;registry.ships=registry.ships.filter(a=>a.model!==s.model);if(registry.active===s.model)registry.active=registry.ships[0]?.model??null;saveRegistry();renderRegistry();writeRegFeedback("Registration removed. Household and journey data preserved.")},"small-button");
  controls.append(set,actionButton("Open household",()=>openHousehold(i),"small-button"),remove);body.append(controls);a.append(body);grid.append(a);
 });
 regId("registryOwnedCount").textContent=String(registry.ships.length);
 renderTravelHistory();regFillPreview();saveRegistry();
}
function regFillPreview(){
 const i=Number(regId("registryModel").value),m=fleet[i];if(!m)return;
 const s=regFind(m.id),saved=readSavedConfig(m);let config=s?.config||saved||normalizeConfig(null,m);
 regId("registryPreview").textContent=(s?"Already registered. Adding will make it active. ":"")+(s?"Registered configuration · ":saved?"Saved configuration available · ":"Base configuration · ")+regFinish[config.finish]+" · "+dollars(config.total);
 regId("registryAdd").textContent=s?"Set active spacecraft":"Add to simulated fleet";
}
function renderTravelHistory(){
 const list=regId("registryHistory");list.replaceChildren();regId("registryTripCount").textContent=String(travelHistory.length);
 regId("registryVisitedCount").textContent=String(new Set(travelHistory.map(r=>r.world)).size);
 if(!travelHistory.length){insertText(list,"p","No completed expeditions yet. Run an expedition and its journey will automatically appear here.","muted");return}
 travelHistory.forEach((r)=>{
  const i=modelIndex(r.model),wi=worlds.findIndex(w=>w.id===r.world),w=worlds[wi];
  const row=document.createElement("article");row.className="registry-trip";
  const art=document.createElement("div");art.className="planet-art";art.dataset.world=String(wi);art.setAttribute("role","img");art.setAttribute("aria-label","Concept scenery of "+w.name);row.append(art);
  const body=document.createElement("div");insertText(body,"h3",w.name);insertText(body,"p",r.name+" · "+fleet[i].name+" · "+r.crew+" resident"+(r.crew===1?"":"s"));insertText(body,"p",r.duration+" simulated days · "+r.stay+" on the surface · "+r.reserve+"% food left","trip-stats");
  const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="Read travel diary";details.append(summary);
  insertText(details,"p","The "+r.name+" completed its fictional round trip to "+w.name+". "+w.event+" After "+r.stay+" days living on the surface, the crew stowed the equipment and returned with "+r.reserve+"% of its modeled packaged-food reserve.");
  body.append(details,actionButton("Revisit surface scenario",()=>openHousehold(i,{world:r.world,crew:r.crew}),"small-button"));
  row.append(body);list.append(row);
 });
}
function recordCompletedExpedition(event){
 const p=event.detail;if(!p||!p.m||!p.w)return;
 const row={model:p.m.id,world:p.w.id,name:displayCraftName(p.m.id),crew:p.crew,stay:p.stay,duration:p.duration,reserve:Math.max(0,Math.round((p.capacity-p.usage)/p.capacity*100)),recorded:new Date().toISOString()};
 travelHistory=normalizeHistory([row,...travelHistory]);saveRegistry();renderRegistry();
 regId("expFleetContext").hidden=false;regId("expFleetContext").textContent="This completed expedition has been added to your travel diary in My Fleet.";
}
fleet.forEach((m,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=m.name+" · "+m.people+" resident"+(m.people===1?"":"s");regId("registryModel").append(opt)});
regId("registryModel").onchange=regFillPreview;homeModel.addEventListener("change",()=>{regId("homeContext").hidden=true});homeWorld.addEventListener("change",()=>{regId("homeContext").hidden=true});expModel.addEventListener("change",()=>{regId("expFleetContext").hidden=true});
regId("registryCreate").onsubmit=e=>{e.preventDefault();let i=Number(regId("registryModel").value),m=fleet[i];if(!m)return;let named=regId("registryName").value;let s=upsertCraft(i,readSavedConfig(m)||null,named,false);regId("registryName").value="";writeRegFeedback(s.name+" is active in your fictional fleet.")};
regId("registryCopy").onclick=async()=>{const rows=registry.ships.map(s=>craftLabel(s)+" · "+dollars(s.config.total)+" · "+regFinish[s.config.finish]);const summary="AURELIS INTERSTELLAR — simulated fleet\n"+(rows.join("\n")||"No registered craft")+"\nCompleted expeditions: "+travelHistory.length+"\nWorlds visited: "+new Set(travelHistory.map(r=>r.world)).size+"\nFictional registry only.";try{await navigator.clipboard.writeText(summary);writeRegFeedback("Fleet summary copied.")}catch{writeRegFeedback(summary)}};
regId("registryGoExp").onclick=()=>{if(registry.active){planRegisteredExpedition(modelIndex(registry.active));return}location.hash="expeditions";route()};
regId("registryAddConfig").onclick=()=>{
 // Explicit user action, no purchase: copy the values from the existing configuration dialog.
 const i=selected,m=fleet[i];if(!m)return;
 const config=normalizeConfig({finish:q("finish").value,garden:q("garden").checked,robots:q("robots").checked,term:Number(q("term").value)},m);
 try{localStorage.setItem("aurelis-"+m.id,JSON.stringify(config));renderReservations()}catch{}
 const s=upsertCraft(i,config,null,true);dlg.close();location.hash="fleet";route();writeRegFeedback(s.name+" registered with your selected configuration. No purchase or payment.");
};
document.querySelectorAll(".model").forEach((article,i)=>{const anchor=article.querySelector(".toplink");const b=actionButton("Register spacecraft",()=>{const s=upsertCraft(i,readSavedConfig(fleet[i])||null,null,false);location.hash="fleet";route();writeRegFeedback(s.name+" is active in your fictional fleet.")},"cta secondary");anchor.before(b,document.createTextNode(" "))});
regId("expHomeTransfer").onclick=()=>{if(!running||!plan||step<3||step>6)return;openHousehold(modelIndex(plan.m.id),{world:plan.w.id,crew:plan.crew})};
document.addEventListener("aurelis:expedition-complete",recordCompletedExpedition);
window.addEventListener("hashchange",()=>{if(location.hash==="#fleet"){renderRegistry()}});
renderRegistry();


