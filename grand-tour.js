"use strict";
// Grand Tour consumes the real browser-local story-mode household state.
// All locations, elapsed days, resources and travel distances are fictional game parameters.
const tourId=id=>document.getElementById(id),tourKey="aurelis-grand-tour-v1";
const tourModel=tourId("tourModel"),tourCrew=tourId("tourCrew"),tourPlace=tourId("tourPlace"),tourDays=tourId("tourDays");
const tourPlaces=[
 ...ports.map((p,i)=>({id:"p:"+p.id,name:p.name,type:p.type,kind:"port",index:i,description:p.day,xy:[[0,0],[1,1],[4,1],[2,0]][i]})),
 ...worlds.map((w,i)=>({id:"w:"+w.id,name:w.name,type:w.type,kind:"world",index:i,description:w.routine,xy:[[2,3],[5,3],[6,5],[3,2]][i]}))
];
const tourPresets=[
 {name:"Solar community loop",stops:[["p:haven",2],["p:lunar",4],["w:kestrel",5],["p:meridian",3]]},
 {name:"Explorer’s grand tour",stops:[["p:haven",2],["w:aster",7],["w:solis",5],["p:belt",2],["w:nivalis",5],["p:meridian",2]]},
 {name:"Quiet garden getaway",stops:[["p:meridian",3],["w:aster",7],["p:lunar",4]]}
];
let tourDraft={model:0,crew:1,refill:true,stops:tourPresets[0].stops.map(([place,days])=>({place,days}))},tourRun=null,tourHistory=[],tourTimer=null,tourStorage=true;
function tourPlaceById(id){return tourPlaces.find(p=>p.id===id)}
function tourTransit(from,to){const a=tourPlaceById(from),b=tourPlaceById(to);if(!b)return 0;if(!a)return 3;if(a.id===b.id)return 1;return 2+Math.abs(a.xy[0]-b.xy[0])+Math.abs(a.xy[1]-b.xy[1])}
function tourStops(raw){if(!Array.isArray(raw))return [];return raw.filter(s=>s&&tourPlaceById(s.place)&&Number.isInteger(s.days)&&s.days>=1&&s.days<=60).slice(0,10).map(s=>({place:s.place,days:s.days}))}
function tourConfig(raw,fallback){
 const i=Number.isInteger(raw?.model)&&fleet[raw.model]?raw.model:fallback.model;
 const crew=Number.isInteger(raw?.crew)?bounded(raw.crew,1,fleet[i].people):Math.min(fallback.crew,fleet[i].people);
 return {model:i,crew,refill:raw?.refill!==false,stops:Array.isArray(raw?.stops)?tourStops(raw.stops):fallback.stops.map(s=>({...s}))};
}
function tourLegs(config){return config.stops.map((s,i)=>({...s,transit:tourTransit(i?config.stops[i-1].place:null,s.place)}))}
function tourTotal(config){const legs=tourLegs(config),transit=legs.reduce((n,l)=>n+l.transit,0),stay=legs.reduce((n,l)=>n+l.days,0);return {legs,transit,stay,total:transit+stay}}
function validateTourRun(raw){
 if(!raw||!["active","blocked","complete","ended"].includes(raw.status))return null;
 const config=tourConfig(raw.config,tourDraft);if(config.stops.length<2)return null;
 const totals=tourTotal(config),index=bounded(Math.floor(Number(raw.index)||0),0,config.stops.length-1),stage=raw.stage==="stay"?"stay":"travel";
 const leg=totals.legs[index],rem=bounded(Math.floor(Number(raw.remaining)||0),0,stage==="travel"?leg.transit:leg.days);
 const status=raw.status;
 if((status==="active"||status==="blocked")&&rem<1)return null;
 return {config,status,index,stage,remaining:rem,elapsed:bounded(Math.floor(Number(raw.elapsed)||0),0,totals.total),visited:bounded(Math.floor(Number(raw.visited)||0),0,config.stops.length),assists:bounded(Math.floor(Number(raw.assists)||0),0,999),log:Array.isArray(raw.log)?raw.log.filter(e=>e&&Number.isFinite(e.day)&&typeof e.text==="string").slice(0,60).map(e=>({day:Math.round(e.day),text:e.text.slice(0,300)})):[],reason:typeof raw.reason==="string"?raw.reason.slice(0,200):""};
}
function normalizeTourHistory(raw){if(!Array.isArray(raw))return [];return raw.filter(r=>r&&Number.isInteger(r.model)&&fleet[r.model]&&Array.isArray(r.stops)&&Number.isFinite(r.elapsed)&&r.elapsed>=0).slice(0,30).map(r=>({model:r.model,name:typeof r.name==="string"?r.name.slice(0,40):fleet[r.model].name,stops:r.stops.filter(id=>tourPlaceById(id)).slice(0,10),elapsed:Math.floor(r.elapsed),visited:bounded(Math.floor(Number(r.visited)||0),0,10),complete:r.complete===true,assists:bounded(Math.floor(Number(r.assists)||0),0,999)}))}
try{const raw=JSON.parse(localStorage.getItem(tourKey)||"null");if(raw){tourDraft=tourConfig(raw.draft,tourDraft);tourRun=validateTourRun(raw.run);tourHistory=normalizeTourHistory(raw.history)}}catch{tourStorage=false}
function saveTour(){
 try{localStorage.setItem(tourKey,JSON.stringify({draft:tourDraft,run:tourRun,history:tourHistory}));tourStorage=true}catch{tourStorage=false}
 tourId("tourStorage").textContent=tourStorage?"Itinerary, current tour and the latest 30 tour records are saved on this device. Autoplay pauses when you leave this tab or page.":"Local storage is unavailable. Tour progress lasts only while the page remains open.";
}
function tourLocked(){return !!tourRun&&["active","blocked"].includes(tourRun.status)}
function tourCrewOptions(){
 const m=fleet[tourDraft.model];tourCrew.replaceChildren();for(let i=1;i<=m.people;i++){const o=document.createElement("option");o.value=String(i);o.textContent=i+" resident"+(i===1?"":"s");tourCrew.append(o)}
 tourDraft.crew=bounded(tourDraft.crew,1,m.people);tourCrew.value=String(tourDraft.crew);
}
function tourFeedback(text){tourId("tourFeedback").textContent=text}
function tourRunFeedback(text){tourId("tourRunFeedback").textContent=text}
function tourAddLog(text){tourRun.log.unshift({day:tourRun.elapsed,text});tourRun.log.splice(60)}
function tourHistoryRender(){
 const list=tourId("tourHistory");list.replaceChildren();
 if(!tourHistory.length){const p=document.createElement("p");p.className="muted";p.textContent="No Grand Tours recorded yet. Finish a route to create your first entry.";list.append(p);return}
 tourHistory.forEach(r=>{const a=document.createElement("article"),h=document.createElement("h3"),p=document.createElement("p"),route=document.createElement("p");h.textContent=r.name+" · "+(r.complete?"Completed tour":"Ended tour");p.textContent=r.elapsed+" simulated days · "+r.visited+" completed stops · "+r.assists+" story-mode assistance refills";route.textContent=r.stops.map(id=>tourPlaceById(id).name).join(" → ");a.append(h,p,route);list.append(a)});
}
function tourAddArt(el,p){const a=document.createElement("div");if(p.kind==="port"){a.className="port-art";a.dataset.port=String(p.index)}else{a.className="planet-art";a.dataset.world=String(p.index)}a.setAttribute("role","img");a.setAttribute("aria-label","Fictional scenery of "+p.name);el.append(a)}
function estimateTour(config){
 let food=portState(config.model).food;const cap=homeFoodCapacity(config.model),crew=config.crew,legs=tourLegs(config);
 let shortage=null;for(let i=0;i<legs.length;i++){const l=legs[i];food-=l.transit*crew;if(food<0&&!shortage)shortage="before arriving at "+tourPlaceById(l.place).name;
 if(config.refill&&tourPlaceById(l.place).kind==="port")food=cap;
 food-=l.days*crew;if(food<0&&!shortage)shortage="during the stay at "+tourPlaceById(l.place).name}
 return {food,shortage};
}
function renderTourPlanner(){
 const locked=tourLocked(),config=tourDraft,totals=tourTotal(config);
 tourModel.value=String(config.model);tourCrew.value=String(config.crew);tourId("tourRefill").checked=config.refill;
 [tourModel,tourCrew,tourPlace,tourDays,tourId("tourPreset"),tourId("tourLoadPreset"),tourId("tourRefill"),tourId("tourAddStop")].forEach(el=>el.disabled=locked);
 tourId("tourAddStop").disabled=locked||config.stops.length>=10;
 const list=tourId("tourRouteList");list.replaceChildren();totals.legs.forEach((l,i)=>{
  const place=tourPlaceById(l.place),a=document.createElement("article");a.className="tour-stop";const row=document.createElement("div");row.className="tour-stop-top";
  const thumb=document.createElement("div");thumb.className="tour-thumb";tourAddArt(thumb,place);
  const copy=document.createElement("div");copy.className="tour-stop-copy";const h=document.createElement("h3");h.textContent=(i+1)+". "+place.name;const p=document.createElement("p");p.textContent=place.type+" · "+l.transit+" story days from "+(i?tourPlaceById(totals.legs[i-1].place).name:"departure");
  copy.append(h,p);row.append(thumb,copy);a.append(row);
  const controls=document.createElement("div");controls.className="stop-controls";const holder=document.createElement("div"),label=document.createElement("label"),input=document.createElement("input");input.type="number";input.min="1";input.max="60";input.step="1";input.value=String(l.days);input.id="tour-stop-days-"+i;input.disabled=locked;label.htmlFor=input.id;label.textContent="Stay (days)";input.onchange=()=>{if(locked)return;tourDraft.stops[i].days=bounded(Math.round(Number(input.value)||1),1,60);renderTourPlanner();saveTour()};holder.append(label,input);controls.append(holder);
  const move=document.createElement("div");move.className="tour-move";
  const up=document.createElement("button");up.type="button";up.className="small-button";up.textContent="↑";up.setAttribute("aria-label","Move "+place.name+" earlier");up.disabled=locked||i===0;up.onclick=()=>{[config.stops[i-1],config.stops[i]]=[config.stops[i],config.stops[i-1]];renderTourPlanner();saveTour()};
  const down=document.createElement("button");down.type="button";down.className="small-button";down.textContent="↓";down.setAttribute("aria-label","Move "+place.name+" later");down.disabled=locked||i===totals.legs.length-1;down.onclick=()=>{[config.stops[i+1],config.stops[i]]=[config.stops[i],config.stops[i+1]];renderTourPlanner();saveTour()};
  const remove=document.createElement("button");remove.type="button";remove.className="small-button";remove.textContent="Remove";remove.disabled=locked;remove.setAttribute("aria-label","Remove "+place.name+" from itinerary");remove.onclick=()=>{config.stops.splice(i,1);renderTourPlanner();saveTour()};
  move.append(up,down,remove);controls.append(move);a.append(controls);list.append(a)
 });
 if(!config.stops.length){const p=document.createElement("p");p.className="muted";p.textContent="Add at least two stops to create an itinerary.";list.append(p)}
 tourId("tourTotal").textContent=totals.total+" days";tourId("tourTransit").textContent=totals.transit+" days";tourId("tourStays").textContent=totals.stay+" days";
 const estimate=estimateTour(config),warning=tourId("tourPlanWarning");warning.className="tour-warning";
 if(locked){warning.textContent="The itinerary is locked during the tour. See Journey control for live household reserves."}
 else if(config.stops.length<2){warning.textContent="A Grand Tour needs at least two stops.";warning.classList.add("warning")}
 else if(estimate.shortage){warning.textContent="Estimated packaged-food shortfall "+estimate.shortage+". Shorten the itinerary, include a spaceport with automatic refill, or use story-mode assistance if needed.";warning.classList.add("warning")}
 else{warning.textContent="Estimated packaged-food reserve at route end: "+Math.max(0,Math.floor(estimate.food))+" resident-days. This estimate excludes water and energy constraints."}
 tourId("tourStart").disabled=locked||config.stops.length<2;
 tourId("tourStart").textContent=locked?"Tour in progress":"Begin Grand Tour";
 tourId("tourPlanFoot").hidden=locked;
}
function stopTourTimer(){if(tourTimer!==null)clearInterval(tourTimer);tourTimer=null}
function tourSelectHousehold(){
 const c=tourRun.config;stopHomeAuto();if(homeIndex!==c.model)loadHome(c.model);
 if(homeState.crew!==c.crew){homeState.crew=c.crew;homeCrewOptions();homeLog("Grand Tour occupancy set to "+c.crew+".");renderHome()}
}
function tourSetEnvironment(mode,p=null){
 const i=tourRun.config.model,m=fleet[i];tourSelectHousehold();let changed=false;
 if(homeState.deployed&&(mode!=="surface"||p&&homeState.world!==p.index)){homeState.deployed=false;changed=true;homeLog("Surface gear stowed for the Grand Tour.")}
 if(homeState.mode!==mode){homeState.mode=mode;changed=true}
 if(mode==="surface"&&p&&homeState.world!==p.index){homeState.world=p.index;changed=true}
 if(mode==="surface"&&p&&!homeState.deployed){homeState.deployed=true;changed=true}
 if(mode==="dock"&&p){if(network.docks[m.id]!==ports[p.index].id){network.docks[m.id]=ports[p.index].id;changed=true}}
 else if(network.docks[m.id]){delete network.docks[m.id];changed=true}
 if(changed){homeLog(mode==="cruise"?"Grand Tour cruise scenario.":mode==="dock"?"Grand Tour docking scenario at "+p.name+".":"Grand Tour surface scenario at "+p.name+".");renderHome();savePorts()}
}
function tourEnsureScenario(){
 const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);
 if(tourRun.stage==="travel")tourSetEnvironment("cruise");
 else tourSetEnvironment(p.kind==="port"?"dock":"surface",p);
}
function arriveTourStop(p){
 tourRun.stage="stay";tourRun.remaining=tourRun.config.stops[tourRun.index].days;
 tourSetEnvironment(p.kind==="port"?"dock":"surface",p);
 tourAddLog("Arrived at "+p.name+". "+p.description);
 if(p.kind==="port"){const i=tourRun.config.model;recordPort(i,p.index,"Grand Tour docking scenario opened.");if(tourRun.config.refill){homeState.food=homeFoodCapacity(i);homeState.water=100;homeState.power=100;homeLog("Grand Tour automatic basic dock refill at "+p.name+".");recordPort(i,p.index,"Automatic basic household refill (no demo credits charged).");tourAddLog("Automatic basic refill completed at "+p.name+". No demo credits charged.");renderHome()}savePorts()}
}
function saveFinishedTour(completed){
 const c=tourRun.config,m=fleet[c.model];
 tourHistory=normalizeTourHistory([{model:c.model,name:displayCraftName(m.id),stops:c.stops.map(s=>s.place),elapsed:tourRun.elapsed,visited:tourRun.visited,complete:completed,assists:tourRun.assists},...tourHistory]);
}
function endTour(completed){
 stopTourTimer();tourRun.status=completed?"complete":"ended";
 tourAddLog(completed?"Grand Tour complete. You have reached your final stop and the household remains there.":"Grand Tour ended. Household progress has been retained.");
 saveFinishedTour(completed);tourRunFeedback(completed?"Grand Tour completed! Your journey has been saved.":"Tour ended. Household supplies and day history were kept.");saveTour();renderTour();
}
function beginTour(){
 if(tourLocked()||tourDraft.stops.length<2)return;
 const config=tourConfig(tourDraft,tourDraft);tourRun={config,status:"active",index:0,stage:"travel",remaining:tourTransit(null,config.stops[0].place),elapsed:0,visited:0,assists:0,log:[],reason:""};
 const m=fleet[config.model];if(regFind(m.id)){registry.active=m.id;saveRegistry()}
 tourSelectHousehold();tourSetEnvironment("cruise");tourAddLog("Departed aboard "+displayCraftName(m.id)+" with "+config.crew+" resident"+(config.crew===1?"":"s")+".");tourRunFeedback("Tour started with your current household reserves.");saveTour();renderTour();tourId("tourRunner").scrollIntoView({block:"start"});
}
function advanceTour(days){
 if(!tourRun||tourRun.status!=="active")return;
 let processed=0;
 for(let j=0;j<days&&tourRun.status==="active";j++){
  tourEnsureScenario();
  if(!advanceHomeDay()){tourRun.status="blocked";tourRun.reason="A household reserve is too low to advance another story day.";stopTourTimer();tourAddLog("Tour paused for household support. Review current supplies, use a station service if docked or request fictional assistance.");tourRunFeedback(tourRun.reason);break}
  tourRun.elapsed++;tourRun.remaining--;processed++;
  if(tourRun.remaining===0){
   const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);
   if(tourRun.stage==="travel")arriveTourStop(p);
   else{
    tourRun.visited++;tourAddLog("Completed the stay at "+p.name+".");
    if(tourRun.index===tourRun.config.stops.length-1){renderHome();endTour(true);return}
    tourRun.index++;tourRun.stage="travel";tourRun.remaining=tourLegs(tourRun.config)[tourRun.index].transit;tourSetEnvironment("cruise");tourAddLog("Departed for "+tourPlaceById(tourRun.config.stops[tourRun.index].place).name+".")
   }
  }
 }
 renderHome();if(processed===days)tourRunFeedback("Advanced "+processed+" simulated day"+(processed===1?"":"s")+".");saveTour();renderTour();
}
function resumeBlockedTour(){
 if(!tourRun||tourRun.status!=="blocked")return;tourSelectHousehold();tourRun.status="active";tourRun.reason="";tourRunFeedback("Tour resumed; advance a day to recheck your reserves.");saveTour();renderTour()
}
function storyAssist(){
 if(!tourRun||tourRun.status!=="blocked")return;
 tourSelectHousehold();homeState.food=homeFoodCapacity(tourRun.config.model);homeState.water=100;homeState.power=100;tourRun.assists++;homeLog("Grand Tour fictional support refill. No travel time or real transaction modeled.");tourAddLog("Story-mode assistance replenished household reserves. No travel time or credits were charged.");tourRun.status="active";tourRun.reason="";renderHome();tourRunFeedback("Fictional assistance completed. Continue when ready.");saveTour();renderTour()
}
function renderTourRunner(){
 const runner=tourId("tourRunner");runner.hidden=!tourRun;if(!tourRun)return;
 const r=tourRun,c=r.config,totals=tourTotal(c),p=tourPlaceById(c.stops[r.index].place),s=portState(c.model);
 const label=tourId("tourRunStatus");label.textContent=r.status==="complete"?"Completed":r.status==="ended"?"Ended":r.status==="blocked"?"Paused — household support needed":r.stage==="travel"?"Travel stage":"Stopover stage";
 label.className="tour-status-label"+(r.status==="blocked"?" blocked":"");
 tourId("tourRunTitle").textContent=r.status==="complete"?"Final stop: "+p.name:r.status==="ended"?(r.stage==="travel"?"Tour ended en route to ":"Tour ended at ")+p.name:r.stage==="travel"?"Traveling to "+p.name:"Staying at "+p.name;
 tourId("tourRunDesc").textContent=r.status==="complete"?"Your household remains at the last stop, ready for the next adventure.":r.status==="ended"?"Completed household days and resource changes have been retained.":r.stage==="travel"?r.remaining+" story day"+(r.remaining===1?"":"s")+" remaining on this leg.":p.description+" "+r.remaining+" stay day"+(r.remaining===1?"":"s")+" remaining.";
 const art=tourId("tourRunArt");art.replaceChildren();tourAddArt(art,p);
 tourId("tourRunProgress").style.width=100*r.elapsed/Math.max(1,totals.total)+"%";tourId("tourRunBar").setAttribute("aria-valuenow",String(Math.round(100*r.elapsed/Math.max(1,totals.total))));
 tourId("tourRunElapsed").textContent=r.elapsed+" / "+totals.total+" days";
 tourId("tourRunVisited").textContent=r.visited+" / "+c.stops.length;
 tourId("tourRunFood").textContent=String(Math.floor(s.food));tourId("tourRunWater").textContent=Math.round(s.water)+"%";tourId("tourRunPower").textContent=Math.round(s.power)+"%";
 tourId("tourRunShip").textContent=displayCraftName(fleet[c.model].id);
 tourId("tourNextDay").disabled=r.status!=="active"||tourTimer!==null;tourId("tourNextWeek").disabled=r.status!=="active"||tourTimer!==null;
 tourId("tourAuto").disabled=r.status!=="active";tourId("tourAuto").textContent=tourTimer===null?"Auto-run tour":"Pause autoplay";tourId("tourAuto").setAttribute("aria-pressed",String(tourTimer!==null));
 tourId("tourResume").hidden=r.status!=="blocked";tourId("tourAssist").hidden=r.status!=="blocked";
 tourId("tourStop").disabled=!tourLocked();
 if(tourId("tourSettlement"))tourId("tourSettlement").hidden=!(r.stage==="stay"&&(p.kind==="world"||p.kind==="port"&&(p.index===1||p.index===2))&&r.status!=="ended");
 tourId("tourOpenSurface").hidden=!(r.stage==="stay"&&p.kind==="world"&&r.status!=="ended");
 tourId("tourOpenPort").hidden=!(r.stage==="stay"&&p.kind==="port"&&r.status!=="ended");
 const log=tourId("tourLog");log.replaceChildren();r.log.forEach(e=>{const li=document.createElement("li"),head=document.createElement("strong");head.textContent="Tour day "+e.day;li.append(head,document.createTextNode(e.text));log.append(li)});
}
function renderTour(){renderTourPlanner();renderTourRunner();tourHistoryRender();saveTour()}
function openGrandTourForCraft(i){if(!fleet[i])return;location.hash="grand-tour";route();if(tourLocked()){tourFeedback("A Grand Tour is already active. Complete or end it before changing spacecraft.");return}tourDraft.model=i;tourDraft.crew=portState(i).crew;tourCrewOptions();tourFeedback("Selected "+displayCraftName(fleet[i].id)+" for the next Grand Tour.");renderTour()}
fleet.forEach((m,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=m.name+" · "+m.people+" resident"+(m.people===1?"":"s");tourModel.append(o)});
tourPlaces.forEach(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name+" · "+p.type;tourPlace.append(o)});
tourPresets.forEach((p,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=p.name;tourId("tourPreset").append(o)});
tourCrewOptions();renderTour();
tourModel.onchange=()=>{if(tourLocked())return;tourDraft.model=Number(tourModel.value);tourDraft.crew=portState(tourDraft.model).crew;tourCrewOptions();renderTour()};
tourCrew.onchange=()=>{if(tourLocked())return;tourDraft.crew=Number(tourCrew.value);renderTour()};
tourId("tourRefill").onchange=e=>{if(tourLocked())return;tourDraft.refill=e.target.checked;renderTour()};
tourId("tourLoadPreset").onclick=()=>{if(tourLocked())return;tourDraft.stops=tourPresets[Number(tourId("tourPreset").value)].stops.map(([place,days])=>({place,days}));tourFeedback("Preset loaded. Customize the stops and stay lengths below.");renderTour()};
tourId("tourAddStop").onclick=()=>{if(tourLocked()||tourDraft.stops.length>=10)return;const place=tourPlace.value,days=Number(tourDays.value);if(!tourPlaceById(place)||!Number.isInteger(days)||days<1||days>60){tourFeedback("Choose a destination and a whole-number stay from 1 to 60 days.");return}tourDraft.stops.push({place,days});tourFeedback("Added "+tourPlaceById(place).name+".");renderTour()};
tourId("tourStart").onclick=beginTour;tourId("tourNextDay").onclick=()=>advanceTour(1);tourId("tourNextWeek").onclick=()=>advanceTour(7);
tourId("tourAuto").onclick=()=>{if(tourTimer!==null){stopTourTimer();tourRunFeedback("Autoplay paused.");renderTourRunner();return}if(!tourRun||tourRun.status!=="active")return;tourTimer=setInterval(()=>advanceTour(3),1100);tourRunFeedback("Autoplay advances three story days at a time.");renderTourRunner()};
tourId("tourStop").onclick=()=>{if(tourLocked()&&confirm("End this Grand Tour? The household progress and recorded journey will be kept."))endTour(false)};
tourId("tourResume").onclick=resumeBlockedTour;tourId("tourAssist").onclick=storyAssist;
tourId("tourOpenHome").onclick=()=>{if(!tourRun)return;stopTourTimer();openHousehold(tourRun.config.model)};
tourId("tourOpenPort").onclick=()=>{if(!tourRun)return;const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);if(p.kind!=="port"||tourRun.stage!=="stay")return;stopTourTimer();openSpaceportsForCraft(tourRun.config.model);portSelect.value=String(p.index);renderPorts()};
tourId("tourOpenSurface").onclick=()=>{if(!tourRun||tourRun.stage!=="stay")return;const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);if(p.kind==="world")openSurfaceForCraft(tourRun.config.model,p.index)};
tourId("tourCopy").onclick=async()=>{const c=tourRun?.config||tourDraft,total=tourTotal(c),text="AURELIS GRAND TOUR — fictional itinerary\n"+displayCraftName(fleet[c.model].id)+" · "+c.crew+" residents\n"+total.legs.map((l,i)=>(i+1)+". "+tourPlaceById(l.place).name+" · "+l.transit+" travel days · "+l.days+" stay days").join("\n")+"\nTotal: "+total.total+" story days.\nFictional scenario only.";try{await navigator.clipboard.writeText(text);tourRunFeedback("Itinerary copied.")}catch{tourRunFeedback(text)}};
window.addEventListener("hashchange",()=>{if(location.hash!=="#grand-tour"){stopTourTimer();saveTour()}else renderTour()});

document.addEventListener("visibilitychange",()=>{if(document.hidden){stopTourTimer();saveTour()}else if(location.hash==="#grand-tour")renderTour()});


