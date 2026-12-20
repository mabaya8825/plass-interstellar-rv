"use strict";
// All destinations, journeys, capacities and status messages are fictional.
// The reserve indicator models only story-mode packaged food, not real flight safety.
const worlds=[
 {id:"aster",name:"Aster Vale",type:"Temperate world",travel:12,summary:"Green valleys, clear rivers and distant twin moons. A peaceful world for a residential stay and garden routines.",landing:"Surveyed firm riverside plain above the flood zone.",outside:"Environment assessment and local suit requirements apply; never assume an alien atmosphere is breathable.",routine:"Settle beside the valley, enjoy the view, maintain the indoor garden, and explore in the surface vehicle.",watch:"Rain and changing river levels",event:"Aster Vale’s clearing skies reveal distant twin moons. Exterior cameras survey the river from the landing area.",departure:"Retract the outdoor equipment before the next weather window."},
 {id:"solis",name:"Solis Dunes",type:"Arid desert world",travel:18,summary:"A warm, rocky desert with giant dunes, ochre cliffs and a long golden twilight.",landing:"Stable rocky shelf rather than loose dunes.",outside:"Suit and environment checks in the story; protection from dust and heat.",routine:"Spend mornings in the shade, scout mesas by drone, check dust seals, and return to the climate-controlled cabin.",watch:"Dust and heat",event:"A dusty haze passes across the mesas; the crew remains in the cabin while exterior crawlers inspect the airlock.",departure:"Secure dust covers and inventory exterior equipment."},
 {id:"nivalis",name:"Nivalis",type:"Ice world",travel:24,summary:"Vast glaciers, blue ice canyons and a pale, low sun. A quiet location for enclosed observation and scheduled excursions.",landing:"Surveyed rock plateau clear of unstable ice.",outside:"Protective equipment, environmental monitoring and limited exterior activities.",routine:"Watch the glaciers through the lounge window, maintain warm living quarters and use remote inspection drones.",watch:"Cold and ice movement",event:"A striking blue glacier glows in the low sunlight. The crew monitors conditions remotely and enjoys a warm meal indoors.",departure:"Confirm the fictional cold-weather systems are ready and the landing area remains clear."},
 {id:"kestrel",name:"Kestrel Moon",type:"Airless moon",travel:8,summary:"A quiet lunar landscape beneath a black sky, with a spectacular ringed planet dominating the horizon.",landing:"Surveyed level regolith plain with a clear departure area.",outside:"Pressurized habitat and fictional suit systems required. No unprotected outdoor access.",routine:"Observe the ringed planet from the rear deck, run equipment inspections and use a rover where available.",watch:"Vacuum, radiation and dust",event:"The ringed planet rises above the horizon. The crew observes from inside while drones survey the surrounding terrain.",departure:"Confirm the airlock and equipment storage are secured before leaving the surface."}
];
const exp=id=>document.getElementById(id);
const expModel=exp("expModel"),expWorld=exp("expWorld"),expCrew=exp("expCrew"),expStay=exp("expStay");
let running=false,complete=false,step=-1,surfaceDay=0,elapsed=0,autoTimer=null,plan=null;
const events=[];
const steps=["Departure checks","Outbound cruise","Orbital survey","Planetary landing","Deploy the habitat","Life on the surface","Prepare for departure","Homeward cruise","Mission complete"];
fleet.forEach((m,i)=>{let opt=document.createElement("option");opt.value=String(i);opt.textContent=m.name+" · "+m.people+" resident"+(m.people===1?"":"s");expModel.append(opt)});
worlds.forEach((w,i)=>{let opt=document.createElement("option");opt.value=String(i);opt.textContent=w.name+" · "+w.type;expWorld.append(opt)});
function crewOptions(){const max=fleet[Number(expModel.value)].people,previous=Number(expCrew.value);expCrew.replaceChildren();for(let i=1;i<=max;i++){const option=document.createElement("option");option.textContent=i+" resident"+(i===1?"":"s");option.value=String(i);expCrew.append(option)}expCrew.value=String(Math.max(1,Math.min(previous||max,max)))}
function calculate(){
 const m=fleet[Number(expModel.value)],w=worlds[Number(expWorld.value)],crew=Number(expCrew.value),stay=Number(expStay.value);
 const valid=Number.isInteger(stay)&&stay>=1&&stay<=365&&crew>=1&&crew<=m.people;
 const duration=valid?stay+w.travel*2:0;
 const capacity=parseInt(m.range,10)*30*m.people;
 const usage=duration*crew;
 return {m,w,crew,stay,duration,capacity,usage,percent:valid?usage/capacity*100:0,valid};
}
function showMetrics(p){
 const valid=p.valid;
 exp("expHeroArt").dataset.world=String(worlds.indexOf(p.w));
 exp("expHeroArt").setAttribute("aria-label","Concept artwork of "+p.w.name);
 exp("expHeroName").textContent=p.w.name;
 exp("expHeroDesc").textContent=p.w.summary;
 exp("expDuration").textContent=valid?p.duration+" days":"—";
 exp("expTransit").textContent=p.w.travel+" days";
 exp("expCrewMetric").textContent=p.crew+" / "+p.m.people;
 let shown=Math.min(100,Math.max(0,p.percent));
 exp("expReserveFill").style.width=shown+"%";
 exp("expReserveFill").className=p.percent>100?"danger":p.percent>=80?"warning":"";
 exp("expReservePercent").textContent=valid?Math.round(p.percent)+"% required":"—";
 exp("expReserveMeter").setAttribute("aria-valuenow",String(Math.round(shown)));
 const msg=exp("expPlanWarning");msg.className="exp-warning";
 if(!valid){msg.textContent="Enter a whole-number surface stay from 1 to 365 days.";msg.classList.add("danger")}
 else if(p.percent>100){msg.textContent="Planned journey exceeds the model’s fictional food capacity. Shorten your stay, reduce crew or choose a larger model.";msg.classList.add("danger")}
 else if(p.percent>=80){msg.textContent="Projected reserve is low: "+Math.max(0,p.capacity-p.usage)+" resident-days remaining in the model.";msg.classList.add("warning")}
 else{msg.textContent=(p.capacity-p.usage)+" of "+p.capacity+" packaged-food resident-days would remain after return."}
 exp("expStart").disabled=!valid||p.percent>100||running;exp("expCopyPlan").disabled=!valid;
 exp("expLanding").textContent=p.w.landing;
 exp("expOutside").textContent=p.w.outside;
 exp("expRoutine").textContent=p.w.routine;
}
function updatePlan(){if(!running)showMetrics(calculate())}
crewOptions();expModel.onchange=()=>{crewOptions();updatePlan()};expWorld.onchange=updatePlan;expCrew.onchange=updatePlan;expStay.oninput=updatePlan;
function addEvent(note){events.unshift({day:elapsed,note});events.splice(12);const log=exp("expLog");log.replaceChildren();events.forEach(({day,note})=>{const li=document.createElement("li"),t=document.createElement("time");t.textContent="Day "+day;li.append(t,document.createTextNode(note));log.append(li)})}
function setStatus(id,text,mode){const node=exp(id);node.querySelector("strong").textContent=text;node.dataset.type=mode||""}
function status(){
 const isSurface=step>=3&&step<=6;
 setStatus("expFlightStatus",step===0?"Preflight":step===1||step===7?"Cruising":step===2?"In orbit":isSurface?"Landed":complete?"Returned":"Standby",step>=1&&!complete?"active":"");
 setStatus("expHabitatStatus",step>=4&&step<=5?"Deployed":step>=6?"Stowed":"Sealed travel mode",step>=4&&step<=5?"active":"");
 setStatus("expRobotStatus",step===4||step===5?"Inspection & exploration":step===6?"Equipment secured":"Docked",step===4||step===5?"active":"");
 setStatus("expEnvStatus",isSurface?plan.w.watch:step===2?"Survey active":"Monitored",isSurface?"watch":"");
 const used=plan.crew*elapsed,remaining=Math.max(0,plan.capacity-used);
 exp("expFoodLeft").textContent=Math.round(remaining/plan.capacity*100)+"%";
 exp("expElapsed").textContent=elapsed+" / "+plan.duration+" days";
 exp("expSurfaceCount").textContent=surfaceDay+" / "+plan.stay+" days";
}
function paintStage(){
 const p=plan,w=p.w;
 exp("expStageCount").textContent=complete?"Expedition completed":"Phase "+(step+1)+" of "+steps.length;
 exp("expStageTitle").textContent=steps[step];
 const descriptions=[
  "Your "+p.m.name+" is ready with "+p.crew+" resident"+(p.crew===1?"":"s")+". Review the fictional food reserve, cabin systems and destination plan.",
  "The fictional Stellar Drive carries your residential craft toward "+w.name+". Meals, work, rest and household routines continue in transit.",
  "Map the destination from orbit. Planned landing site: "+w.landing+" Environment assessment: "+w.watch+".",
  "Touchdown at the selected fictional site. Landing supports are deployed; the cabin remains isolated from the outside environment.",
  "Extend the landing stairs or ramp only in the story's approved conditions. Inspect the hull, activate the habitat's surface mode and prepare "+p.m.rover.toLowerCase()+". "+w.outside,
  "Surface day "+surfaceDay+" of "+p.stay+". "+w.routine,
  "Pack the rover or drones, retrieve equipment and return the cabin to travel mode. "+w.departure,
  "Homeward cruise on the fictional Stellar Drive. Complete household chores and review the expedition’s remaining food reserve.",
  "The crew has returned after "+p.duration+" simulated days, including "+p.stay+" days living on "+w.name+". The mission log and remaining reserve are available below."
 ];
 exp("expStageText").textContent=descriptions[step];
 const bar=exp("expProgress");bar.replaceChildren();steps.forEach((_,i)=>{const span=document.createElement("span");span.className=i<step||complete?"done":i===step?"current":"";bar.append(span)});
 exp("expNext").textContent=step===5&&surfaceDay<p.stay?"Advance "+Math.min(7,p.stay-surfaceDay)+" surface days":complete?"Expedition complete":step===6?"Start homeward cruise":"Next phase";
 exp("expNext").disabled=complete;exp("expHomeTransfer").hidden=!(step>=3&&step<=6&&!complete);
 status();
}
function stopAuto(){if(autoTimer!==null)clearInterval(autoTimer);autoTimer=null;exp("expAuto").textContent="Auto-run expedition";exp("expAuto").setAttribute("aria-pressed","false")}
function lockPlan(value){[expModel,expWorld,expCrew,expStay].forEach(n=>n.disabled=value);document.querySelectorAll("[data-choose-world]").forEach(b=>b.disabled=value)}
function startMission(){
 if(running)return;const p=calculate();if(!p.valid||p.percent>100)return;
 plan=p;running=true;complete=false;step=0;surfaceDay=0;elapsed=0;events.length=0;lockPlan(true);showMetrics(plan);exp("expSim").hidden=false;
 exp("expPlanFoot").hidden=true;exp("expAuto").disabled=false;exp("expCopy").disabled=false;
 addEvent("Expedition plan loaded: "+plan.m.name+" to "+plan.w.name+".");paintStage();exp("expSim").scrollIntoView({block:"start"});
}
function advance(){
 if(!running||complete)return;
 if(step===5&&surfaceDay<plan.stay){const days=Math.min(7,plan.stay-surfaceDay);surfaceDay+=days;elapsed=plan.w.travel+surfaceDay;addEvent("Surface day "+surfaceDay+": "+plan.w.event);paintStage();return;}
 step++;
 if(step===1){elapsed=plan.w.travel;addEvent("Outbound transit completed.")}
 if(step===2)addEvent("Orbital survey: "+plan.w.landing);
 if(step===3)addEvent("Fictional landing completed; cabin sealed.");
 if(step===4)addEvent("Habitat deployed. "+plan.m.rover+" prepared.");
 if(step===5)addEvent("The surface stay begins.");
 if(step===6)addEvent("Equipment stowed and departure checklist complete.");
 if(step===7){elapsed=plan.duration;addEvent("Homeward transit completed.")}
 if(step===8){complete=true;stopAuto();exp("expAuto").disabled=true;addEvent("Mission complete. All simulated residents returned.");document.dispatchEvent(new CustomEvent("aurelis:expedition-complete",{detail:plan}));}
 paintStage();
}
function resetMission(){stopAuto();running=false;complete=false;step=-1;plan=null;elapsed=surfaceDay=0;events.length=0;exp("expLog").replaceChildren();exp("expSim").hidden=true;exp("expPlanFoot").hidden=false;exp("expCopyResult").textContent="";exp("expSimCopyResult").textContent="";lockPlan(false);updatePlan();exp("expeditionPlanner").scrollIntoView({block:"start"})}
exp("expStart").onclick=startMission;exp("expNext").onclick=advance;exp("expAuto").onclick=()=>{if(autoTimer!==null){stopAuto();return}if(!running||complete)return;exp("expAuto").setAttribute("aria-pressed","true");exp("expAuto").textContent="Pause auto-run";autoTimer=setInterval(advance,1300)};exp("expReset").onclick=resetMission;
window.addEventListener("hashchange",()=>{if(!location.hash.startsWith("#expeditions")&&autoTimer!==null)stopAuto()});
function summaryText(p){return "AURELIS INTERSTELLAR — fictional expedition\n"+p.m.name+" · "+p.crew+" resident"+(p.crew===1?"":"s")+"\nDestination: "+p.w.name+"\nSurface stay: "+p.stay+" days\nTotal expedition: "+p.duration+" days\nPackaged-food provision use: "+Math.round(p.percent)+"%\nLanding concept: "+p.w.landing+"\nStory-mode simulation only, not real flight or safety guidance."}
async function copyPlan(){const p=plan||calculate();if(!p.valid)return;const s=summaryText(p),result=exp(running?"expSimCopyResult":"expCopyResult");try{await navigator.clipboard.writeText(s);result.textContent="Expedition plan copied."}catch{result.textContent=s}}
exp("expCopy").onclick=copyPlan;exp("expCopyPlan").onclick=copyPlan;
const worldList=exp("worldList");
worlds.forEach((w,i)=>{const a=document.createElement("article");a.className="world-card";a.innerHTML='<div class="planet-art" data-world="'+i+'" role="img" aria-label="Fictional spacecraft on '+w.name+'"></div><h3>'+w.name+'</h3><p class="class">'+w.type+' · '+w.travel+' simulated days each way</p><p>'+w.summary+'</p><dl><dt>Landing environment</dt><dd>'+w.landing+'</dd><dt>Surface stay</dt><dd>'+w.routine+'</dd><dt>Conditions to monitor</dt><dd>'+w.watch+'</dd></dl><button class="cta secondary" data-choose-world="'+i+'">Plan a stay on '+w.name+'</button>';worldList.append(a)});
worldList.querySelectorAll("[data-choose-world]").forEach(b=>b.onclick=()=>{if(running)return;expWorld.value=b.dataset.chooseWorld;updatePlan();exp("expeditionPlanner").scrollIntoView({block:"start"})});
updatePlan();
