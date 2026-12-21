"use strict";
// The surface module shares the existing story-mode household, not a second resource system.
const sf=id=>document.getElementById(id),surfaceKey="aurelis-surface-v1";
const surfaceSites=[
 [
  {name:"Twin-Moon Lookout",kind:"drone",brief:"A ridge overlooking the valley and its two moons.",report:"Panoramas reveal a sweeping river basin and two moons above the ridge. A scenic observation waypoint is added."},
  {name:"Silver River Bend",kind:"ground",brief:"A winding river beyond the landing plain.",report:"The scout returns images of winding channels and reflective shallows. The survey remains remote; no water is taken."},
  {name:"Emerald Meadow",kind:"drone",brief:"A patchwork of unusual green formations.",report:"The drone maps a mosaic of green and gold formations. Their origin remains unknown; the area is marked for observation."}
 ],
 [
  {name:"Sunset Mesa",kind:"drone",brief:"Terraced cliffs visible from the base.",report:"The drone captures layers of ochre and copper rock against the sunset. A panoramic waypoint is recorded."},
  {name:"Whispering Dunes",kind:"ground",brief:"A sheltered viewing point above the immense dune field.",report:"The scout photographs shifting dune patterns from the surveyed viewpoint. No terrain disturbance is recorded."},
  {name:"Glass Canyon",kind:"drone",brief:"A narrow canyon with bright, reflective surfaces.",report:"Remote imagery reveals shimmering mineral-like formations along the canyon wall. The field note flags them as unidentified."}
 ],
 [
  {name:"Blue Glacier",kind:"drone",brief:"A vast glacial face seen from the plateau.",report:"The drone sends back luminous blue patterns and distant ridges. Glacier imagery is saved for the journal."},
  {name:"Frost Observatory",kind:"ground",brief:"A remote rock viewpoint above the ice field.",report:"The scout records a wide view of the frozen landscape from the story-mode observation area."},
  {name:"Aurora Basin",kind:"drone",brief:"A quiet basin beneath luminous skies.",report:"A long exposure captures a ribbon of violet light reflected in the ice. The aurora panorama joins the collection."}
 ],
 [
  {name:"Ringrise Point",kind:"drone",brief:"A viewpoint toward the giant ringed planet.",report:"The drone returns an extraordinary view of the rings rising across the black sky. A celestial photography waypoint is saved."},
  {name:"Regolith Terrace",kind:"ground",brief:"A surveyed plain with small crater formations.",report:"The scout maps a group of overlapping craters without disturbing the surface. The terrain image is recorded."},
  {name:"Silent Ridge",kind:"drone",brief:"A remote ridge on the far side of the landing plain.",report:"The drone captures distant peaks and sharply defined shadows. The ridge survey is filed in the explorer's journal."}
 ]
];
let surfaceIndex=homeIndex,surfaceTarget=homeState.world,surfaceRecords={},surfaceStorageOK=true,surfaceTimer=null,surfaceSurveyed=null;
function surfaceNormalize(raw){
 const result={};
 for(const m of fleet){
  const item=raw?.[m.id];if(!item||typeof item!=="object")continue;
  const discovered={};
  worlds.forEach(w=>{const picks=item.discovered?.[w.id];if(Array.isArray(picks))discovered[w.id]=[...new Set(picks.filter(n=>Number.isInteger(n)&&n>=0&&n<3))]});
  const log=Array.isArray(item.log)?item.log.filter(e=>e&&Number.isFinite(e.day)&&worlds.some(w=>w.id===e.world)&&typeof e.text==="string").slice(0,60).map(e=>({day:Math.max(0,Math.floor(e.day)),world:e.world,text:e.text.slice(0,400)})):[];
  result[m.id]={discovered,log};
 }
 return result;
}
try{surfaceRecords=surfaceNormalize(JSON.parse(localStorage.getItem(surfaceKey)||"{}"))}catch{surfaceStorageOK=false}
function surfaceRecord(i=surfaceIndex){const id=fleet[i].id;return surfaceRecords[id]||(surfaceRecords[id]={discovered:{},log:[]})}
function surfacePicks(i=surfaceIndex,w=surfaceTarget){return surfaceRecord(i).discovered[worlds[w].id]||[]}
function surfaceSave(){
 try{localStorage.setItem(surfaceKey,JSON.stringify(surfaceRecords));surfaceStorageOK=true}catch{surfaceStorageOK=false}
 sf("surfaceStorage").textContent=surfaceStorageOK?"Field discoveries and the last 60 journal entries per spacecraft are saved on this device.":"Local storage is unavailable. Discoveries will last only until this page closes.";
}
function surfaceNote(text,w=surfaceTarget){const r=surfaceRecord();r.log.unshift({day:homeState.day,world:worlds[w].id,text});r.log.splice(60);surfaceSave()}
function surfaceFeedback(text){sf("surfaceFeedback").textContent=text}
function surfaceExploreFeedback(text){sf("surfaceExploreFeedback").textContent=text}
function surfaceTourOwns(){return tourLocked()&&tourRun.config.model===surfaceIndex}
function surfaceTourAllows(){
 if(!surfaceTourOwns())return true;
 const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);
 return tourRun.stage==="stay"&&p.kind==="world"&&p.index===surfaceTarget;
}
function surfaceHere(s){return s.mode==="surface"&&s.world===surfaceTarget}
function surfaceReady(s){return surfaceTourAllows()&&surfaceHere(s)&&s.deployed}
function surfaceSelectHome(){
 stopHomeAuto();stopTourTimer();
 if(homeIndex!==surfaceIndex)loadHome(surfaceIndex);
 return homeState;
}
function surfaceTaskName(site){return site.kind==="drone"||surfaceIndex===0?"Exploration drone":fleet[surfaceIndex].rover.includes("shuttle")?"Ground rover":fleet[surfaceIndex].rover}
function surfaceCost(site){return site.kind==="ground"&&surfaceIndex!==0?7:5}
function surfaceStop(){if(surfaceTimer!==null)clearInterval(surfaceTimer);surfaceTimer=null}
function surfaceCanSurvey(s){return !surfaceTourOwns()&&!surfaceHere(s)&&!s.deployed&&s.power>=2}
function surfaceCanLand(s){return !surfaceTourOwns()&&!surfaceHere(s)&&!s.deployed&&surfaceSurveyed===surfaceIndex+":"+surfaceTarget&&s.power>=5}
function surfaceRender(){
 const m=fleet[surfaceIndex],w=worlds[surfaceTarget],s=portState(surfaceIndex),here=surfaceHere(s),ready=surfaceReady(s),owned=surfaceTourOwns(),allowed=surfaceTourAllows(),picks=surfacePicks();
 sf("surfaceModel").value=String(surfaceIndex);sf("surfaceWorld").value=String(surfaceTarget);
 sf("surfaceModel").disabled=surfaceTimer!==null;sf("surfaceWorld").disabled=surfaceTimer!==null;
 sf("surfaceArt").dataset.world=String(surfaceTarget);sf("surfaceArt").setAttribute("aria-label","Fictional landscape of "+w.name);
 sf("surfaceType").textContent=w.type;sf("surfaceName").textContent=w.name;sf("surfaceDescription").textContent=w.summary;
 sf("surfaceLocation").textContent=displayCraftName(m.id)+" · "+(s.mode==="surface"?worlds[s.world].name:s.mode==="dock"?"Service dock":"Interstellar cruise");
 sf("surfaceStatus").textContent=ready?"Base deployed":here?"Landed":surfaceSurveyed===surfaceIndex+":"+surfaceTarget?"Landing zone surveyed":"Awaiting landing";
 sf("surfaceContext").textContent=owned?(allowed&&here?"This is a Grand Tour stop. Explore with existing energy; advance stay days and depart in Grand Tour.":"This spacecraft is on a Grand Tour. Open its current planetary stop from Grand Tour to explore."):"The selected household's actual saved location, supplies and deployment status are shown.";
 const stages=sf("surfaceStages");stages.replaceChildren();
 [["Survey",here||surfaceSurveyed===surfaceIndex+":"+surfaceTarget],["Land",here],["Deploy",here&&s.deployed]].forEach(([title,done])=>{const el=document.createElement("div");el.textContent=(done?"✓ ":"")+title;if(done)el.className="done";stages.append(el)});
 sf("surfaceLandingInfo").textContent=here?(s.deployed?"Camp is ready for remote surveys.":"The spacecraft is on the surface with its equipment stowed."):"Landing concept: "+w.landing;
 sf("surfaceSurvey").disabled=!surfaceCanSurvey(s)||surfaceTimer!==null;sf("surfaceLand").disabled=!surfaceCanLand(s)||surfaceTimer!==null;
 sf("surfaceDeploy").disabled=!allowed||!here||s.deployed||s.power<4||surfaceTimer!==null;
 sf("surfaceStow").disabled=owned||!s.deployed||surfaceTimer!==null;sf("surfaceLeave").disabled=owned||!here||s.deployed||surfaceTimer!==null;
 sf("surfaceStow").textContent=s.deployed&&!here?"Stow gear at current world":"Stow base";
 sf("surfaceDay").textContent="Day "+s.day;sf("surfaceFood").textContent=Math.floor(s.food);sf("surfaceWater").textContent=Math.round(s.water)+"%";sf("surfacePower").textContent=Math.round(s.power)+"%";
 sf("surfaceGear").textContent=m.rover+" · "+detailData[surfaceIndex].gear+(gardenInstalled(surfaceIndex)?" · Indoor garden":"");
 sf("surfaceWeather").textContent="Story setting: "+w.watch+". "+w.outside;
 sf("surfaceInspect").disabled=!ready||s.power<7||surfaceTimer!==null;sf("surfaceGarden").disabled=!ready||!gardenInstalled(surfaceIndex)||s.power<4||surfaceTimer!==null;
 sf("surfaceCount").textContent=picks.length+" / 3 discovered";sf("surfaceProgressFill").style.width=(picks.length/3*100)+"%";sf("surfaceProgress").setAttribute("aria-valuenow",String(Math.round(picks.length/3*100)));
 const list=sf("surfaceSites");list.replaceChildren();
 surfaceSites[surfaceTarget].forEach((site,n)=>{
  const done=picks.includes(n),row=document.createElement("article"),info=document.createElement("div"),h=document.createElement("h3"),p=document.createElement("p"),small=document.createElement("small"),button=document.createElement("button");
  row.className="surface-site";h.textContent=site.name;p.textContent=site.brief;small.textContent=done?"Discovered":surfaceTaskName(site)+" · "+surfaceCost(site)+" energy points";info.append(h,p,small);
  if(done){const report=document.createElement("p");report.className="result";report.textContent=site.report;info.append(report)}
  button.type="button";button.className=done?"cta secondary":"cta";button.textContent=done?"✓ Survey complete":"Send scout";button.disabled=done||!ready||s.power<surfaceCost(site)+5||surfaceTimer!==null;button.onclick=()=>{surfaceDiscover(n);surfaceRender()};row.append(info,button);list.append(row);
 });
 sf("surfaceDayHelp").textContent=owned?"Camp days belong to your tour itinerary. Field surveys consume energy, not an additional tour day.":"Each camp day advances the selected household. Auto-explore advances a day and sends one scout, stopping when all three locations are discovered or reserves are low.";
 sf("surfaceNext").disabled=owned||!ready||surfaceTimer!==null;sf("surfaceAuto").disabled=owned||!ready||picks.length===3;sf("surfaceAuto").textContent=surfaceTimer===null?"Auto-explore":"Pause exploration";sf("surfaceAuto").setAttribute("aria-pressed",String(surfaceTimer!==null));sf("surfaceTour").hidden=!owned;
 const log=sf("surfaceLog"),r=surfaceRecord();log.replaceChildren();sf("surfaceTotalDiscoveries").textContent=Object.values(r.discovered).reduce((total,a)=>total+a.length,0)+" / 12 sites";
 if(!r.log.length){const li=document.createElement("li");li.textContent="Your field journal is empty. Complete a survey to begin.";log.append(li)}
 r.log.forEach(e=>{const li=document.createElement("li"),t=document.createElement("time");t.textContent="Day "+e.day+" · "+worlds.find(w=>w.id===e.world).name;li.append(t,document.createTextNode(e.text));log.append(li)});
 surfaceSave();
}
function surfaceSurvey(){
 let s=portState(surfaceIndex);if(!surfaceCanSurvey(s))return false;
 s=surfaceSelectHome();s.power=bounded(s.power-2,0,100);surfaceSurveyed=surfaceIndex+":"+surfaceTarget;homeLog("Fictional landing-zone survey completed for "+worlds[surfaceTarget].name+".");surfaceNote("Remote landing-zone survey completed. "+worlds[surfaceTarget].landing);renderHome();surfaceFeedback("Landing zone surveyed. Land when ready.");surfaceRender();return true;
}
function surfaceLand(){
 let s=portState(surfaceIndex);if(!surfaceCanLand(s))return false;
 s=surfaceSelectHome();s.power=bounded(s.power-5,0,100);s.mode="surface";s.world=surfaceTarget;s.deployed=false;surfaceSurveyed=null;
 if(network.docks[fleet[surfaceIndex].id]){delete network.docks[fleet[surfaceIndex].id];savePorts()}
 homeLog("Opened a fictional landing scenario on "+worlds[surfaceTarget].name+". No travel days added.");surfaceNote("Spacecraft landed. Equipment is still stowed.");renderHome();surfaceFeedback("Touchdown! Deploy the base when ready.");surfaceRender();return true;
}
function surfaceDeploy(){
 let s=portState(surfaceIndex);if(!surfaceTourAllows()||!surfaceHere(s)||s.deployed||s.power<4)return false;
 s=surfaceSelectHome();s.power=bounded(s.power-4,0,100);s.deployed=true;homeLog("Surface base deployed on "+worlds[surfaceTarget].name+".");surfaceNote("Base deployed. "+fleet[surfaceIndex].rover+" and inspection equipment ready.");renderHome();surfaceFeedback("Base deployed. Your robot explorers are ready.");surfaceRender();return true;
}
function surfaceStow(){
 const s=portState(surfaceIndex);if(surfaceTourOwns()||!s.deployed)return false;
 surfaceSelectHome().deployed=false;homeLog("Surface base stowed.");surfaceNote("All scouts and base equipment returned to storage.",s.world);renderHome();surfaceFeedback("Base stowed.");surfaceRender();return true;
}
function surfaceDepart(){
 const s=portState(surfaceIndex);if(surfaceTourOwns()||!surfaceHere(s)||s.deployed)return false;
 surfaceSelectHome().mode="cruise";surfaceSurveyed=null;homeLog("Fictional departure from "+worlds[surfaceTarget].name+".");surfaceNote("Departed the planet. Field discoveries retained.");renderHome();surfaceFeedback("Departed surface. Household is now in cruise mode.");surfaceRender();return true;
}
function surfaceDiscover(n){
 const site=surfaceSites[surfaceTarget][n],s=portState(surfaceIndex);
 if(!site||!surfaceReady(s)||surfacePicks().includes(n)||s.power<surfaceCost(site)+5)return false;
 surfaceSelectHome().power=bounded(homeState.power-surfaceCost(site),0,100);
 const r=surfaceRecord(),key=worlds[surfaceTarget].id;if(!r.discovered[key])r.discovered[key]=[];r.discovered[key].push(n);
 homeLog("Survey completed: "+site.name+".");surfaceNote(site.name+" — "+site.report);renderHome();surfaceExploreFeedback(site.name+" discovered! Field report saved.");return true;
}
function surfaceMaintenance(id){
 const s=portState(surfaceIndex);if(!surfaceReady(s))return false;
 const task=homeTasks.find(t=>t.id===id);if(!task||id==="garden"&&!gardenInstalled(surfaceIndex)||s.power<task.cost)return false;
 surfaceSelectHome();useHomeTask(task);surfaceNote(task.name+" completed.");surfaceFeedback(task.name+" completed. Used "+task.cost+" story energy points.");surfaceRender();return true;
}
function surfaceAdvance(){
 const s=portState(surfaceIndex);if(surfaceTourOwns()||!surfaceReady(s))return false;
 surfaceSelectHome();if(!advanceHomeDay()){surfaceStop();surfaceExploreFeedback("Camp paused: supplies are low. Open household to review reserves.");surfaceRender();return false}
 renderHome();surfaceExploreFeedback("Advanced one camp day. "+worlds[surfaceTarget].event);surfaceRender();return true;
}
function surfaceTick(){
 const s=portState(surfaceIndex),picks=surfacePicks(),next=surfaceSites[surfaceTarget].findIndex((site,n)=>!picks.includes(n));
 if(surfaceTourOwns()||!surfaceReady(s)||next<0){surfaceStop();surfaceExploreFeedback(next<0?"All three locations have been discovered. Autoplay stopped.":"Exploration paused because the base is no longer available.");surfaceRender();return}
 if(s.food<s.crew||s.water<5||s.power<surfaceCost(surfaceSites[surfaceTarget][next])+9){surfaceStop();surfaceExploreFeedback("Autoplay paused: review household resources before another survey.");surfaceRender();return}
 if(!surfaceAdvance())return;
 if(!surfaceDiscover(next)){surfaceStop();surfaceExploreFeedback("Autoplay paused: insufficient energy for another field survey.");surfaceRender();return}
 if(surfacePicks().length===3){surfaceStop();surfaceExploreFeedback("All three locations discovered! Autoplay stopped. Your journal is saved.")}
 surfaceRender();
}
function openSurfaceForCraft(i,w=null){
 if(!fleet[i])return;surfaceStop();stopHomeAuto();stopTourTimer();surfaceIndex=i;surfaceTarget=Number.isInteger(w)&&worlds[w]?w:portState(i).world;surfaceSurveyed=null;surfaceFeedback("");surfaceExploreFeedback("");location.hash="surface";route();surfaceRender();
}
fleet.forEach((m,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=m.name;sf("surfaceModel").append(opt)});
worlds.forEach((w,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=w.name;sf("surfaceWorld").append(opt)});
sf("surfaceModel").onchange=()=>{surfaceStop();surfaceIndex=Number(sf("surfaceModel").value);surfaceTarget=portState(surfaceIndex).world;surfaceSurveyed=null;surfaceFeedback("");surfaceExploreFeedback("");surfaceRender()};
sf("surfaceWorld").onchange=()=>{surfaceStop();surfaceTarget=Number(sf("surfaceWorld").value);surfaceSurveyed=null;surfaceFeedback("");surfaceExploreFeedback("");surfaceRender()};
sf("surfaceSurvey").onclick=surfaceSurvey;sf("surfaceLand").onclick=surfaceLand;sf("surfaceDeploy").onclick=surfaceDeploy;sf("surfaceStow").onclick=surfaceStow;sf("surfaceLeave").onclick=surfaceDepart;
sf("surfaceInspect").onclick=()=>surfaceMaintenance("inspect");sf("surfaceGarden").onclick=()=>surfaceMaintenance("garden");sf("surfaceHome").onclick=()=>{surfaceStop();openHousehold(surfaceIndex)};
sf("surfaceNext").onclick=surfaceAdvance;sf("surfaceAuto").onclick=()=>{if(surfaceTimer!==null){surfaceStop();surfaceExploreFeedback("Auto-explore paused.");surfaceRender();return}if(surfaceTourOwns()||!surfaceReady(portState(surfaceIndex))||surfacePicks().length===3)return;surfaceTimer=setInterval(surfaceTick,1150);surfaceExploreFeedback("Auto-explore is running: one camp day and one scout per step.");surfaceRender()};
sf("surfaceTour").onclick=()=>{surfaceStop();location.hash="grand-tour";route()};
sf("surfaceCopy").onclick=async()=>{const r=surfaceRecord(),name=displayCraftName(fleet[surfaceIndex].id),text="AURELIS — "+name+" FIELD JOURNAL\nFictional simulation\n"+r.log.map(e=>"Day "+e.day+" · "+worlds.find(w=>w.id===e.world).name+" — "+e.text).join("\n");try{await navigator.clipboard.writeText(text);sf("surfaceStorage").textContent="Field journal copied."}catch{sf("surfaceStorage").textContent=text}};
sf("homeOpenSurface").onclick=()=>openSurfaceForCraft(homeIndex,homeState.world);
window.addEventListener("hashchange",()=>{if(location.hash==="#surface"){stopHomeAuto();stopTourTimer();surfaceRender()}else{surfaceStop();surfaceSave()}});
document.addEventListener("visibilitychange",()=>{if(document.hidden){surfaceStop();surfaceSave()}else if(location.hash==="#surface")surfaceRender()});
surfaceRender();
