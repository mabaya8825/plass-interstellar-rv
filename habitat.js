"use strict";
// The home-control dashboard is a local, fictional resource management simulator.
// No safety-critical real spacecraft control, engineering model, or real purchase.
const homeId=id=>document.getElementById(id);
const homeKey="aurelis-habitat-v1",homeSelectionKey=homeKey+"-selection";
const homeModel=homeId("homeModel"),homeCrew=homeId("homeCrew"),homeMode=homeId("homeMode"),homeWorld=homeId("homeWorld");
const bounded=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const homeModes=["dock","cruise","surface"];
let homeIndex=0,homeState=null,homeAutoTimer=null,homeStates={},homeStorageAvailable=true;
const homeFoodCapacity=i=>parseInt(fleet[i].range,10)*30*fleet[i].people;
function gardenInstalled(i){
 if(i>0)return true;
 try{return JSON.parse(localStorage.getItem("aurelis-"+fleet[i].id)||"null")?.garden===true}catch{return false}
}
function makeHome(i){return {day:0,crew:fleet[i].people,mode:"surface",world:0,deployed:false,food:homeFoodCapacity(i),water:100,power:95,clean:100,exterior:100,garden:100,autoCare:true,gardenCare:gardenInstalled(i),log:[{day:0,text:"Welcome aboard the "+fleet[i].name+". Household systems are ready for your first simulated day."}]}}
function validateHome(raw,i){
 const fresh=makeHome(i);if(!raw||typeof raw!=="object")return fresh;
 const numbers={day:[0,1e7],crew:[1,fleet[i].people],world:[0,worlds.length-1],food:[0,homeFoodCapacity(i)],water:[0,100],power:[0,100],clean:[0,100],exterior:[0,100],garden:[0,100]};
 Object.entries(numbers).forEach(([k,[lo,hi]])=>{if(typeof raw[k]==="number"&&Number.isFinite(raw[k]))fresh[k]=bounded(Math.round(raw[k]*10)/10,lo,hi)});
 ["day","crew","world"].forEach(k=>fresh[k]=Math.round(fresh[k]));
 if(homeModes.includes(raw.mode))fresh.mode=raw.mode;
 fresh.deployed=raw.deployed===true&&fresh.mode==="surface";
 fresh.autoCare=raw.autoCare!==false;fresh.gardenCare=raw.gardenCare!==false&&gardenInstalled(i);
 if(Array.isArray(raw.log))fresh.log=raw.log.filter(e=>e&&Number.isFinite(e.day)&&typeof e.text==="string").slice(0,30).map(e=>({day:Math.max(0,Math.round(e.day)),text:e.text.slice(0,300)}));
 return fresh;
}
function readHomes(){try{const data=JSON.parse(localStorage.getItem(homeKey)||"{}");homeStates=data&&typeof data==="object"&&!Array.isArray(data)?data:{};const selection=Number(localStorage.getItem(homeSelectionKey));if(Number.isInteger(selection)&&selection>=0&&selection<fleet.length)homeIndex=selection}catch{homeStorageAvailable=false;homeStates={}}}
function saveHome(){
 homeStates[fleet[homeIndex].id]=homeState;
 try{localStorage.setItem(homeKey,JSON.stringify(homeStates));localStorage.setItem(homeSelectionKey,String(homeIndex));homeStorageAvailable=true}catch{homeStorageAvailable=false}
 homeId("homeStorage").textContent=homeStorageAvailable?"Your simulation is saved locally on this device. Each spacecraft model has a separate household.":"Local storage is unavailable. Changes last only while this page remains open.";
}
function homeLog(text){homeState.log.unshift({day:homeState.day,text});homeState.log.splice(30)}
function homeFeedback(text){homeId("homeFeedback").textContent=text}
function homeCrewOptions(){
 const max=fleet[homeIndex].people;homeCrew.replaceChildren();
 for(let i=1;i<=max;i++){const o=document.createElement("option");o.value=String(i);o.textContent=i+" resident"+(i===1?"":"s");homeCrew.append(o)}
 homeCrew.value=String(homeState.crew);
}
function homeMeter(id,pct,desc){
 const box=homeId(id),value=bounded(pct,0,100),level=value<=15?"critical":value<=35?"warning":"";
 const b=box.querySelector("b"),fill=box.querySelector(".meter-track span");b.textContent=Math.round(value)+"%";b.className=level;fill.style.width=value+"%";fill.className=level;
 box.querySelector(".meter-track").setAttribute("aria-valuenow",String(Math.round(value)));box.querySelector("small").textContent=desc;
}
const homeTasks=[
 {id:"clean",name:"Clean the cabin",robot:"Floor & ceiling crawlers",cost:6,description:"Robot vacuuming, wiping and routine cabin cleaning.",run:s=>{s.clean=bounded(s.clean+28,0,100);return "Floor and ceiling crawlers cleaned the living quarters."}},
 {id:"inspect",name:"Inspect the exterior",robot:"Inspection drones & crawlers",cost:7,description:"Check exterior condition and return to the equipment bay.",run:s=>{s.exterior=bounded(s.exterior+24,0,100);return "Exterior cameras and inspection robots completed routine checks."}},
 {id:"utilities",name:"Service utilities",robot:"Household service robot",cost:8,description:"Run a fictional maintenance cycle on the utility module.",run:s=>{s.water=bounded(s.water+12,0,100);return "Utility service cycle restored simulated water-loop readiness."}},
 {id:"laundry",name:"Run laundry",robot:"Household service robot",cost:5,description:"Wash and organize the household linen.",run:s=>{s.clean=bounded(s.clean+14,0,100);return "Laundry is complete and household linens are organized."}},
 {id:"garden",name:"Tend hydroponics",robot:"Garden maintenance system",cost:4,description:"Monitor growing trays and perform routine plant care.",requires:s=>gardenInstalled(homeIndex),run:s=>{s.garden=bounded(s.garden+30,0,100);return "The hydroponic routine tended plants and checked the garden."}},
 {id:"explore",name:"Explore the surroundings",robot:"Model-specific surface equipment",cost:9,description:"A fictional surface survey using the installed exploration equipment.",requires:s=>s.mode==="surface"&&s.deployed,run:(s,m)=>{return m.rover+" completed a surface survey near "+worlds[s.world].name+"."}}
];
const homeRoutines=[
 ["Morning coffee and breakfast","A quiet galley routine starts the day before household checks."],
 ["Personal work and study","Residents use their desks, read, learn or work on creative projects."],
 ["Exercise and recreation","Take a movement break or spend time in the observation lounge."],
 ["Evening meal and rest","Prepare dinner, tidy the cabin and settle into the sleeping quarters."]
];
function homeTaskAvailability(t){return homeState.power>=t.cost&&(!t.requires||t.requires(homeState))}
function renderHome(){
 const s=homeState,m=fleet[homeIndex],w=worlds[s.world],cap=homeFoodCapacity(homeIndex);
 homeId("homeModelName").textContent="Aurelis "+m.code+" — "+m.name;
 homeId("homeHeroDescription").textContent=s.mode==="surface"?"Living on "+w.name+". Manage your traveling household while your spacecraft is on the surface.":s.mode==="cruise"?"Living between destinations. Maintain your household and settle into an everyday routine.":"At a fictional service dock. Replenish your reserve and care for your home.";
 homeMode.value=s.mode;homeCrew.value=String(s.crew);homeWorld.value=String(s.world);homeWorld.disabled=s.mode!=="surface";
 homeId("homeDay").textContent="Day "+s.day;
 homeId("homeOccupancy").textContent=s.crew+" / "+m.people;
 homeMeter("homeFood",s.food/cap*100,Math.floor(s.food)+" of "+cap+" packaged-food resident-days");
 homeMeter("homeWater",s.water,"Fictional recycled-water loop reserve index");
 homeMeter("homePower",s.power,"Simulated household energy buffer");
 homeMeter("homeClean",s.clean,"Cabin cleanliness & household readiness");
 homeMeter("homeExterior",s.exterior,"Fictional exterior maintenance condition");
 homeMeter("homeGarden",gardenInstalled(homeIndex)?s.garden:0,gardenInstalled(homeIndex)?"Garden condition & plant-care index":"Optional garden not installed on this model");
 homeId("homeGarden").hidden=!gardenInstalled(homeIndex);
 homeId("homeAutoCare").checked=s.autoCare;
 homeId("homeGardenCare").checked=s.gardenCare&&gardenInstalled(homeIndex);
 homeId("homeGardenCare").disabled=!gardenInstalled(homeIndex);
 homeId("homeGardenCopy").textContent=gardenInstalled(homeIndex)?"Automatic routine for installed hydroponic equipment.":"Choose the expanded garden in a saved Nomad configuration to make this available.";
 homeId("homeDeploymentStatus").textContent=s.mode!=="surface"?"Not available in "+(s.mode==="cruise"?"cruise":"service dock")+" mode":s.deployed?"Surface equipment deployed":"Surface equipment stowed";
 homeId("homeDeploymentButton").textContent=s.deployed?"Stow equipment":"Deploy equipment";
 homeId("homeDeploymentButton").disabled=s.mode!=="surface";
 homeId("homeSurfaceGear").textContent=m.rover+" · "+detailData[homeIndex].gear;
 homeId("homeResupply").disabled=s.mode!=="dock";
 homeId("homeSupplyHelp").textContent=s.mode==="dock"?"A fictional dock refill restores packaged food, water-loop reserve and energy.":"Resupply is available in Service dock mode.";
 const tasks=homeId("homeTaskList").querySelectorAll("button");
 tasks.forEach((b,i)=>b.disabled=!homeTaskAvailability(homeTasks[i]));
 const warning=homeId("homeWarning"),foodPct=s.food/cap*100;
 let problems=[];if(foodPct<=15)problems.push("packaged food");if(s.water<=15)problems.push("water-loop reserve");if(s.power<=15)problems.push("power buffer");if(s.clean<=15)problems.push("cabin readiness");if(s.exterior<=15)problems.push("exterior condition"); 
 if(problems.length){warning.className="home-warning critical";warning.textContent="Low simulated "+problems.join(", ")+". Review maintenance tasks or move the scenario to a service dock."}
 else if([foodPct,s.water,s.power,s.clean,s.exterior].some(v=>v<=35)){warning.className="home-warning warning";warning.textContent="A household indicator is getting low. Consider a maintenance cycle or dock refill."}
 else{warning.className="home-warning";warning.textContent="Household indicators are within normal story-mode ranges."}
 const log=homeId("homeLog");log.replaceChildren();s.log.forEach(e=>{const li=document.createElement("li"),time=document.createElement("time");time.textContent="Day "+e.day;li.append(time,document.createTextNode(e.text));log.append(li)});
 homeId("homeAuto").textContent=homeAutoTimer===null?"Auto-run days":"Pause auto-run";
 homeId("homeAuto").setAttribute("aria-pressed",String(homeAutoTimer!==null));homeId("homeNextDay").disabled=homeAutoTimer!==null;homeId("homeWeek").disabled=homeAutoTimer!==null;
 saveHome();
}
function stopHomeAuto(){if(homeAutoTimer!==null)clearInterval(homeAutoTimer);homeAutoTimer=null}
function loadHome(i){stopHomeAuto();homeIndex=i;homeModel.value=String(i);homeState=validateHome(homeStates[fleet[i].id],i);homeCrewOptions();homeFeedback("");["homeTaskFeedback","homeDeploymentFeedback","homeRefillFeedback","homeCopyFeedback"].forEach(id=>homeId(id).textContent="");renderHome()}
function useHomeTask(t){
 if(!homeTaskAvailability(t)){homeId("homeTaskFeedback").textContent="This task is unavailable in the current state.";return}
 homeState.power=bounded(homeState.power-t.cost,0,100);homeLog(t.run(homeState,fleet[homeIndex]));homeId("homeTaskFeedback").textContent=t.name+" complete. Energy used: "+t.cost+" points.";renderHome();
}
function advanceHomeDay(){
 const s=homeState,m=fleet[homeIndex],ratio=s.crew/m.people;
 // These are arbitrary story points, not physical engineering or water/energy calculations.
 if(s.food<s.crew||s.water<5||s.power<5){stopHomeAuto();homeFeedback("The day simulation is paused. Enter Service dock mode to replenish reserves or perform maintenance.");renderHome();return false}
 s.day++;s.food=Math.max(0,s.food-s.crew);
 s.water=bounded(s.water-(.7+ratio*.8),0,100);
 s.power=bounded(s.power+(s.mode==="dock"?10:s.mode==="cruise"?7:6)-(3+ratio*1.5+(s.deployed?1:0)+(s.gardenCare&&gardenInstalled(homeIndex)?1:0)+(s.autoCare?2:0)),0,100);
 s.clean=bounded(s.clean-(3+ratio*3)+(s.autoCare?7:0),0,100);
 s.exterior=bounded(s.exterior-(s.mode==="surface"?3:s.mode==="cruise"?2:1)+(s.autoCare?3:0),0,100);
 if(gardenInstalled(homeIndex))s.garden=bounded(s.garden-(s.gardenCare?0:5)+(s.gardenCare?1:0),0,100);
 const routine=homeRoutines[(s.day-1)%homeRoutines.length][0];
 const setting=s.mode==="surface"?"on "+worlds[s.world].name:s.mode==="cruise"?"during interstellar cruise":"at the service dock";
 homeLog(routine+" "+setting+". "+(s.autoCare?"Automated household maintenance completed.":"Manual maintenance mode is active."));
 if(s.day%7===0){homeLog("Weekly household review: "+Math.floor(s.food)+" packaged-food resident-days remaining.")}
 return true;
}
function advanceDays(n){let done=0;for(let i=0;i<n;i++){if(!advanceHomeDay())break;done++}if(done===n)homeFeedback("Advanced "+done+" simulated day"+(done===1?"":"s")+".");renderHome()}
function setMode(mode){
 if(!homeModes.includes(mode))return;
 if(homeState.mode!==mode){if(homeState.deployed&&mode!=="surface"){homeState.deployed=false;homeLog("Surface equipment stowed before changing simulation environment.")}
 homeState.mode=mode;homeLog("Simulation environment changed to "+(mode==="dock"?"service dock":mode==="cruise"?"interstellar cruise":"planetary surface")+".")}
 homeFeedback("");renderHome();
}
fleet.forEach((m,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=m.name+" · "+m.people+" resident"+(m.people===1?"":"s");homeModel.append(o)});
worlds.forEach((w,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=w.name;homeWorld.append(o)});
homeTasks.forEach(t=>{const b=document.createElement("button");b.type="button";b.innerHTML="<strong>"+t.name+"</strong><span>"+t.robot+" — "+t.description+"</span><small>"+t.cost+" fictional energy points</small>";b.onclick=()=>useHomeTask(t);homeId("homeTaskList").append(b)});
homeRoutines.forEach((r,i)=>{const d=document.createElement("div");d.innerHTML="<strong>"+["Morning","Daytime","Afternoon","Evening"][i]+" · "+r[0]+"</strong><span>"+r[1]+"</span>";homeId("homeRoutine").append(d)});
readHomes();loadHome(homeIndex);
homeModel.onchange=()=>loadHome(Number(homeModel.value));
homeCrew.onchange=()=>{homeState.crew=Number(homeCrew.value);homeLog("Household occupancy set to "+homeState.crew+".");renderHome()};
homeMode.onchange=()=>setMode(homeMode.value);
homeWorld.onchange=()=>{if(homeState.mode!=="surface")return;if(homeState.deployed){homeState.deployed=false;homeLog("Surface equipment stowed before changing worlds.")}homeState.world=Number(homeWorld.value);homeLog("Story-mode surface location set to "+worlds[homeState.world].name+".");renderHome()};
homeId("homeAutoCare").onchange=e=>{homeState.autoCare=e.target.checked;homeLog("Automatic household maintenance "+(homeState.autoCare?"enabled":"paused")+".");renderHome()};
homeId("homeGardenCare").onchange=e=>{homeState.gardenCare=e.target.checked&&gardenInstalled(homeIndex);homeLog("Automatic garden care "+(homeState.gardenCare?"enabled":"paused")+".");renderHome()};
homeId("homeDeploymentButton").onclick=()=>{if(homeState.mode!=="surface")return;homeState.deployed=!homeState.deployed;homeLog(homeState.deployed?"Surface mode active. Fictional access equipment and "+fleet[homeIndex].rover.toLowerCase()+" prepared.":"Surface equipment stowed.");homeId("homeDeploymentFeedback").textContent=homeState.deployed?"Surface camp deployed.":"Surface camp stowed.";renderHome()};
homeId("homeResupply").onclick=()=>{if(homeState.mode!=="dock")return;homeState.food=homeFoodCapacity(homeIndex);homeState.water=100;homeState.power=100;homeLog("Fictional dock replenished packaged food, water and household energy reserve.");homeId("homeRefillFeedback").textContent="Dock resupply completed.";renderHome()};
homeId("homeNextDay").onclick=()=>advanceDays(1);homeId("homeWeek").onclick=()=>advanceDays(7);
homeId("homeAuto").onclick=()=>{if(homeAutoTimer!==null){stopHomeAuto();homeFeedback("Auto-run paused.");renderHome();return}homeAutoTimer=setInterval(()=>advanceDays(1),1000);homeFeedback("Auto-run is advancing one fictional day per second.");renderHome()};
homeId("homeReset").onclick=()=>{if(!confirm("Reset the "+fleet[homeIndex].name+" household simulation on this device?"))return;stopHomeAuto();homeState=makeHome(homeIndex);homeCrewOptions();homeFeedback("Household simulation reset.");renderHome()};
homeId("homeCopy").onclick=async()=>{const s=homeState,m=fleet[homeIndex],text="AURELIS "+m.name+" — household simulation\nDay "+s.day+" · "+s.crew+" residents\nMode: "+s.mode+(s.mode==="surface"?" · "+worlds[s.world].name:"")+"\nFood: "+Math.floor(s.food)+" resident-days\nWater index: "+Math.round(s.water)+"%\nPower index: "+Math.round(s.power)+"%\nCabin cleanliness: "+Math.round(s.clean)+"%\nExterior readiness: "+Math.round(s.exterior)+"%\nFictional story-mode only.";try{await navigator.clipboard.writeText(text);homeId("homeCopyFeedback").textContent="Household status copied."}catch{homeId("homeCopyFeedback").textContent=text}};
window.addEventListener("hashchange",()=>{if(!location.hash.startsWith("#habitat")){stopHomeAuto();renderHome()}else{if(!gardenInstalled(homeIndex))homeState.gardenCare=false;renderHome()}});
