"use strict";
// Fictional properties share the spaceport demo wallet and the existing household.
// Nothing is purchased or transferred outside the browser-local simulation.
const st=id=>document.getElementById(id),settleKey="aurelis-settlements-v1";
const settlePlaces=[
 {id:"aster-home",kind:"world",index:0,name:"Aster Vale Bungalows",type:"Valley homestead",price:160,starter:"A two-person bungalow with a lounge, galley, bedroom, bath, one greenhouse bed and utility alcove.",desc:"A quiet hillside residence with views of twin moons and a distant river. Return to your own home between voyages.",life:["Open the observation blinds and enjoy breakfast overlooking the valley.","Spend the afternoon tending the indoor garden and reading by the window.","Share dinner while the two moons rise beyond the ridge."]},
 {id:"solis-home",kind:"world",index:1,name:"Solis Mesa Residences",type:"Desert atrium home",price:180,starter:"A sheltered two-person residence with a shaded atrium and enclosed growing room.",desc:"Tucked into the surveyed mesa settlement, a private home looks across ochre cliffs and immense dunes.",life:["Have coffee in the shaded atrium while the desert glows gold.","Organize supplies in the pantry and enjoy the enclosed garden.","Watch the long sunset from the observation lounge."]},
 {id:"nivalis-home",kind:"world",index:2,name:"Nivalis Glacier Lodges",type:"Enclosed ice-world lodge",price:200,starter:"A compact enclosed lodge with warm living rooms, private sleeping quarters and a greenhouse.",desc:"A fictional residential lodge overlooks blue glaciers from an established plateau settlement.",life:["Prepare a warm breakfast as the glacier catches the morning light.","Care for indoor plants and enjoy a quiet reading afternoon.","Watch distant ice ridges through the warm observation room."]},
 {id:"kestrel-home",kind:"world",index:3,name:"Kestrel Moon Homesteads",type:"Lunar residential pod",price:170,starter:"An enclosed two-resident home with a galley, private sleeping area, utility module and growing bed.",desc:"A protected lunar community with private homes beneath an extraordinary view of a giant ringed planet.",life:["Wake beside the observation window to a view of the great planetary rings.","Tend the enclosed growing beds and spend time on a creative project.","Enjoy a quiet evening meal in the residential pod."]},
 {id:"lunar-home",kind:"port",index:1,name:"Lunar Garden Homes",type:"Agricultural settlement residence",price:150,starter:"A private two-person residence beside the fictional enclosed greenhouse district.",desc:"A small permanent home in Lunar Gardens provides a peaceful retreat alongside the produce market and community growing spaces.",life:["Visit the community garden paths and return home for fresh breakfast.","Work in your private greenhouse and organize harvested produce.","Have a leisurely dinner after a stroll through the enclosed commons."]},
 {id:"belt-home",kind:"port",index:2,name:"Belt Private Asteroid Homes",type:"Private asteroid residence",price:220,starter:"A personal habitat inside a fictional serviced asteroid, with a private living suite, pantry and greenhouse bed.",desc:"Your own quiet residential retreat in the asteroid belt, connected in the story to Belt Exchange services. Add a workshop and garden modules as your household grows.",life:["Watch distant stars through the habitat observation window while the RV rests nearby.","Spend an afternoon on workshop projects and indoor gardening.","Return to the private living suite for dinner and a peaceful night."]}
];
const settleModuleDefs=[
 {id:"home",name:"Living quarters",max:3,prices:[100,170],describe:h=>"Capacity: "+settleCapacity(h)+" residents. Larger homes add bedrooms and pantry space."},
 {id:"garden",name:"Greenhouse",max:4,prices:[75,110,150],describe:h=>h.garden+" growing bed"+(h.garden===1?"":"s")+" · "+settleYield(h)+" harvest units per three residence days."},
 {id:"utility",name:"Utility room",max:3,prices:[80,120],describe:h=>"Level "+h.utility+" · restores up to "+(10*h.utility)+" water and energy story points per residence day."},
 {id:"workshop",name:"Workshop",max:2,prices:[90,130],describe:h=>h.workshop?"Level "+h.workshop+" · restores up to "+(14*h.workshop)+" exterior condition points per residence day.":"Add a maintenance bay for visiting spacecraft."}
];
let settleIndex=0,settleCraft=homeIndex,settleHomes={},settleJournal=[],settleTimer=null,settleStorageOK=true;
function settleCapacity(h){return [0,2,4,8][h.home]}
function settleStorageCap(h){return 30+15*h.home}
function settleYield(h){return h.garden*6}
function settleFresh(p){return {name:p.name,home:1,garden:1,utility:1,workshop:0,day:0,growth:0,food:0,utilityDay:-1,workshopDay:-1}}
function settleInt(n,lo,hi,def){return Number.isFinite(n)?bounded(Math.floor(n),lo,hi):def}
function settleNormalize(raw,p){
 const h=settleFresh(p);
 h.name=typeof raw.name==="string"&&raw.name.trim()?raw.name.trim().slice(0,40):h.name;
 h.home=settleInt(raw.home,1,3,1);h.garden=settleInt(raw.garden,1,4,1);h.utility=settleInt(raw.utility,1,3,1);h.workshop=settleInt(raw.workshop,0,2,0);
 h.day=settleInt(raw.day,0,10000000,0);h.growth=settleInt(raw.growth,0,3,0);h.food=settleInt(raw.food,0,settleStorageCap(h),0);
 h.utilityDay=settleInt(raw.utilityDay,-1,h.day,-1);h.workshopDay=settleInt(raw.workshopDay,-1,h.day,-1);return h;
}
try{const raw=JSON.parse(localStorage.getItem(settleKey)||"null");if(raw&&typeof raw==="object"){
 for(const p of settlePlaces){const h=raw.homes?.[p.id];if(h&&typeof h==="object")settleHomes[p.id]=settleNormalize(h,p)}
 if(Array.isArray(raw.log))settleJournal=raw.log.filter(e=>e&&settlePlaces.some(p=>p.id===e.id)&&typeof e.text==="string"&&Number.isFinite(e.day)).slice(0,80).map(e=>({id:e.id,text:e.text.slice(0,400),day:Math.max(0,Math.floor(e.day))}));
 if(Number.isInteger(raw.site)&&settlePlaces[raw.site])settleIndex=raw.site;
 if(Number.isInteger(raw.craft)&&fleet[raw.craft])settleCraft=raw.craft;
}}catch{settleStorageOK=false}
function settleSave(){try{localStorage.setItem(settleKey,JSON.stringify({homes:settleHomes,log:settleJournal,site:settleIndex,craft:settleCraft}));settleStorageOK=true}catch{settleStorageOK=false}st("settleStorage").textContent=settleStorageOK?"Properties, garden inventory and the latest 80 journal entries are saved on this device.":"Local storage is unavailable. This session will not persist after closing."}
function settleCurrent(){return settlePlaces[settleIndex]}
function settleHome(){return settleHomes[settleCurrent().id]}
function settleFeedback(text){st("settleFeedback").textContent=text}
function settleNote(text,p=settleCurrent(),h=settleHomes[p.id]){settleJournal.unshift({id:p.id,day:h?.day||0,text});settleJournal.splice(80);settleSave()}
function settleTourOwns(){return tourLocked()&&tourRun.config.model===settleCraft}
function settleTourMatches(p=settleCurrent()){if(!settleTourOwns())return true;const place=tourPlaceById(tourRun.config.stops[tourRun.index].place);return tourRun.stage==="stay"&&place.kind===p.kind&&place.index===p.index}
function settlePresent(p=settleCurrent(),i=settleCraft){
 if(i===settleCraft&&!settleTourMatches(p))return false;
 const s=portState(i);return p.kind==="world"?s.mode==="surface"&&s.world===p.index:isDocked(i,p.index);
}
function settleActualLocation(){const s=portState(settleCraft),m=fleet[settleCraft];return s.mode==="surface"?worlds[s.world].name:s.mode==="cruise"?"Interstellar cruise":ports.find(p=>p.id===network.docks[m.id])?.name||"Service dock"}
function settleSetArt(el,p){el.className=p.kind==="world"?"planet-art":"port-art";if(p.kind==="world"){delete el.dataset.port;el.dataset.world=String(p.index)}else{delete el.dataset.world;el.dataset.port=String(p.index)}el.setAttribute("role","img");el.setAttribute("aria-label","Concept scenery of "+p.name)}
function settleStop(){if(settleTimer!==null)clearInterval(settleTimer);settleTimer=null}
function settleSiteFor(kind,index){return settlePlaces.findIndex(p=>p.kind===kind&&p.index===index)}
function settleSelectHousehold(){stopTourTimer();stopHomeAuto();if(homeIndex!==settleCraft)loadHome(settleCraft);return homeState}
function settleUpgradeCost(h,id){const def=settleModuleDefs.find(d=>d.id===id);if(!def||h[id]>=def.max)return null;return def.prices[id==="workshop"?h[id]:h[id]-1]}
function settlePay(amount){const credits=portCredits(settleCraft);if(credits<amount)return false;portSetCredits(settleCraft,credits-amount);savePorts();return true}
function settleRoom(parent,label,sub="",cls=""){const node=document.createElement("div"),strong=document.createElement("strong"),small=document.createElement("small");node.className="settle-room "+cls;strong.textContent=label;small.textContent=sub;node.append(strong);if(sub)node.append(small);parent.append(node)}
function settleRenderPlan(h){
 const plan=st("settlePlan");plan.replaceChildren();settleRoom(plan,"Observation lounge","Living & dining","large");settleRoom(plan,"Galley","Cooking");settleRoom(plan,"Pantry",settleStorageCap(h)+" units","service");
 const bedrooms=[0,1,2,4][h.home];for(let i=1;i<=bedrooms;i++)settleRoom(plan,"Bedroom "+i,"2 berths");settleRoom(plan,"Bath","Hygiene");settleRoom(plan,"Utility room","Level "+h.utility,"service");
 for(let i=1;i<=h.garden;i++)settleRoom(plan,"Growing bed "+i,"Hydroponics","garden");
 if(h.workshop)settleRoom(plan,"Workshop","Level "+h.workshop,"service large");
}
function settleRenderSites(){
 const list=st("settleSites");list.replaceChildren();
 settlePlaces.forEach((p,i)=>{const b=document.createElement("button"),art=document.createElement("div"),copy=document.createElement("div"),type=document.createElement("span"),name=document.createElement("strong"),label=document.createElement("small");
  b.type="button";b.className="settle-site"+(settleIndex===i?" active":"");b.setAttribute("aria-pressed",String(settleIndex===i));settleSetArt(art,p);copy.className="settle-site-copy";type.textContent=p.type;name.textContent=p.name;label.textContent=settleHomes[p.id]?"✓ My residence":p.price+" demo credits";if(settleHomes[p.id])label.className="owned";
  copy.append(type,name,label);b.append(art,copy);b.disabled=settleTimer!==null;b.onclick=()=>{settleStop();settleIndex=i;settleFeedback("");settleRender(true);st("settleDetail").scrollIntoView({block:"start"})};list.append(b);
 });
}
function settleRender(resetName=false){
 const p=settleCurrent(),h=settleHome(),s=portState(settleCraft),present=settlePresent(),credits=portCredits(settleCraft),owned=!!h,tour=settleTourOwns();
 const homes=Object.values(settleHomes);
 st("settleOwned").textContent=homes.length+" / "+settlePlaces.length;st("settleGardenCount").textContent=homes.reduce((n,a)=>n+a.garden,0);st("settleFoodCount").textContent=homes.reduce((n,a)=>n+a.food,0)+" units";
 settleRenderSites();settleSetArt(st("settleArt"),p);st("settleType").textContent=p.type;st("settleName").textContent=p.name;st("settleDescription").textContent=p.desc;
 st("settleShip").value=String(settleCraft);st("settleShip").disabled=settleTimer!==null;st("settleLocation").textContent=displayCraftName(fleet[settleCraft].id)+" · "+settleActualLocation();st("settleCredits").textContent=credits.toLocaleString("en-US")+" demo credits";
 st("settlePresent").textContent=present?"Your spacecraft is visiting this location.":tour&&!settleTourMatches()?"This spacecraft is on a different Grand Tour leg. Continue the tour before visiting this residence.":"Your spacecraft is elsewhere. You can browse or claim a residence remotely, but on-site actions require a visit.";
 st("settleVisit").disabled=settleTimer!==null||tour&&!settleTourMatches();st("settleVisit").textContent=present?"Open local surface or dock":"Plan a visit";st("settleTour").hidden=!tour;st("settleClaimPanel").hidden=owned;st("settleResidence").hidden=!owned;
 st("settlePrice").textContent=p.price;st("settleStarter").textContent=p.starter;st("settleClaim").disabled=owned||credits<p.price;st("settleClaim").textContent=credits<p.price?"Not enough demo credits":"Claim for "+p.price+" demo credits";
 if(h){
  st("settleHomeName").textContent=h.name;st("settleHomeDay").textContent="Residence day "+h.day;
  if(resetName)st("settleRename").value=h.name;
  st("settleSaveName").disabled=settleTimer!==null;st("settleRename").disabled=settleTimer!==null;
  settleRenderPlan(h);st("settleBeds").textContent=settleCapacity(h)+" residents";st("settleBedsGarden").textContent=h.garden;st("settlePantry").textContent=settleStorageCap(h)+" units";st("settleHarvestStore").textContent=h.food+" units";
  const list=st("settleModules");list.replaceChildren();settleModuleDefs.forEach(d=>{const a=document.createElement("article"),title=document.createElement("h3"),desc=document.createElement("p"),level=document.createElement("strong"),b=document.createElement("button"),cost=settleUpgradeCost(h,d.id);a.className="settle-module";title.textContent=d.name;desc.textContent=d.describe(h);level.textContent=h[d.id]?"Level "+h[d.id]+" / "+d.max:"Not installed";b.type="button";b.className="cta secondary";b.textContent=cost===null?"Fully expanded":credits<cost?"Needs "+cost+" credits":(h[d.id]?"Expand":"Install")+" · "+cost+" credits";b.disabled=cost===null||credits<cost||!present||settleTimer!==null;b.onclick=()=>settleUpgrade(d.id);a.append(title,desc,level,b);list.append(a)});
  const growth=h.growth/3*100;st("settleGrowthFill").style.width=growth+"%";st("settleGrowth").setAttribute("aria-valuenow",String(Math.round(growth)));
  st("settleGardenStatus").textContent=h.growth===3?"Harvest ready: "+settleYield(h)+" fictional resident-day food units.":h.growth+" / 3 residence days to harvest. "+h.garden+" growing bed"+(h.garden===1?"":"s")+" active.";
  const transfer=Math.min(h.food,Math.max(0,homeFoodCapacity(settleCraft)-Math.ceil(s.food)));st("settleTransferInfo").textContent=h.food+" units stored here · "+Math.floor(s.food)+" resident-days aboard "+displayCraftName(fleet[settleCraft].id)+".";
  st("settleHarvest").disabled=!present||h.growth!==3||h.food+settleYield(h)>settleStorageCap(h)||settleTimer!==null;
  st("settleHarvest").textContent=h.growth!==3?"Harvest produce":h.food+settleYield(h)>settleStorageCap(h)?"Pantry too full":"Harvest "+settleYield(h)+" units";
  st("settleTransfer").disabled=!present||transfer<1||settleTimer!==null;st("settleTransfer").textContent=transfer?"Load "+transfer+" food units":"Transfer to spacecraft pantry";
  st("settleUtilities").disabled=!present||h.utilityDay===h.day||s.water>=100&&s.power>=100||settleTimer!==null;st("settleUtilities").textContent=h.utilityDay===h.day?"Utilities used today":"Service spacecraft utilities";
  st("settleWorkshop").disabled=!present||!h.workshop||h.workshopDay===h.day||s.exterior>=100||settleTimer!==null;st("settleWorkshop").textContent=!h.workshop?"Workshop not installed":h.workshopDay===h.day?"Workshop used today":"Workshop maintenance";
  st("settleDailyLife").textContent=p.life[h.day%p.life.length];
  const canStay=present&&s.crew<=settleCapacity(h)&&(!tour||tourRun.status==="active");
  st("settleDay").disabled=!canStay||settleTimer!==null;st("settleDay").textContent=tour?"Spend 1 tour stopover day":"Stay one day";
  st("settleAuto").disabled=settleTimer===null&&(!canStay||h.growth===3);st("settleAuto").textContent=settleTimer===null?"Auto-stay until harvest":"Pause auto-stay";st("settleAuto").setAttribute("aria-pressed",String(settleTimer!==null));
  st("settleDayHelp").textContent=s.crew>settleCapacity(h)?"Expand the home to accommodate your "+s.crew+" residents before staying.":tour?"A residence day also advances the Grand Tour by one stopover day. Auto-stay stops if you depart.":"A residence day also advances the spacecraft household by one simulated day. Gardens grow only on residence days.";
 }
 st("settleHousehold").disabled=settleTimer!==null;
 const log=st("settleLog");log.replaceChildren();if(!settleJournal.length){const li=document.createElement("li");li.textContent="Claim your first fictional home to start the property journal.";log.append(li)}
 settleJournal.forEach(e=>{const li=document.createElement("li"),t=document.createElement("time");t.textContent=settlePlaces.find(p=>p.id===e.id).name+" · Day "+e.day;li.append(t,document.createTextNode(e.text));log.append(li)});
 settleSave();
}
function settleClaim(){
 const p=settleCurrent();if(settleHome()||!settlePay(p.price))return false;
 settleHomes[p.id]=settleFresh(p);settleNote("Starter residence claimed for "+p.price+" fictional demo credits. No real transaction.");settleFeedback("Your permanent residence is registered. Visit this location to expand it or use the greenhouse.");settleRender(true);return true;
}
function settleUpgrade(id){
 const h=settleHome();if(!h||!settlePresent()||settleTimer!==null)return false;const cost=settleUpgradeCost(h,id);if(cost===null||!settlePay(cost))return false;
 h[id]++;const def=settleModuleDefs.find(d=>d.id===id);settleNote(def.name+" expanded to level "+h[id]+" for "+cost+" demo credits.");settleFeedback(def.name+" is now level "+h[id]+".");settleRender();return true;
}
function settleHarvest(){
 const h=settleHome();if(!h||!settlePresent()||h.growth!==3||h.food+settleYield(h)>settleStorageCap(h)||settleTimer!==null)return false;
 const quantity=settleYield(h);h.food+=quantity;h.growth=0;settleNote("Harvested "+quantity+" fictional food units into the residence pantry.");settleFeedback("Harvest saved. Load supplies aboard whenever the spacecraft has room.");settleRender();return true;
}
function settleTransfer(){
 const h=settleHome();if(!h||!settlePresent()||settleTimer!==null)return false;
 const s=portState(settleCraft),n=Math.min(h.food,Math.max(0,homeFoodCapacity(settleCraft)-Math.ceil(s.food)));if(n<1)return false;
 settleSelectHousehold().food+=n;h.food-=n;homeLog("Loaded "+n+" fictional food units from "+h.name+".");renderHome();settleNote("Transferred "+n+" resident-day food units to "+displayCraftName(fleet[settleCraft].id)+".");settleFeedback(n+" food units transferred to the spacecraft.");settleRender();return true;
}
function settleService(kind){
 const h=settleHome(),s=portState(settleCraft);if(!h||!settlePresent()||settleTimer!==null)return false;
 if(kind==="utility"){
  if(h.utilityDay===h.day||s.water>=100&&s.power>=100)return false;settleSelectHousehold();homeState.power=bounded(homeState.power+h.utility*10,0,100);homeState.water=bounded(homeState.water+h.utility*10,0,100);h.utilityDay=h.day;
 }else{
  if(!h.workshop||h.workshopDay===h.day||s.exterior>=100)return false;settleSelectHousehold();homeState.exterior=bounded(homeState.exterior+h.workshop*14,0,100);h.workshopDay=h.day;
 }
 const text=kind==="utility"?"Residence utilities serviced the spacecraft.":"Residence workshop completed spacecraft maintenance.";homeLog(text);renderHome();settleNote(text);settleFeedback(text+" Available once per residence day.");settleRender();return true;
}
function settleAdvance(){
 const h=settleHome(),s=portState(settleCraft),p=settleCurrent(),tour=settleTourOwns();
 if(!h||!settlePresent()||s.crew>settleCapacity(h)||tour&&tourRun.status!=="active"){settleStop();settleFeedback("Residence stay paused. Check the visiting spacecraft and guest capacity.");settleRender();return false}
 let progressed=false;
 if(tour){const elapsed=tourRun.elapsed;settleSelectHousehold();advanceTour(1);progressed=tourRun.elapsed===elapsed+1}
 else{settleSelectHousehold();progressed=advanceHomeDay();renderHome()}
 if(!progressed){settleStop();settleFeedback("Residence stay paused because spacecraft reserves are low.");settleRender();return false}
 h.day++;h.growth=Math.min(3,h.growth+1);settleNote(p.life[(h.day-1)%p.life.length]+" Garden: "+h.growth+"/3 days.",p,h);
 if(settleTimer!==null&&(h.growth===3||!settlePresent()||tour&&!settleTourOwns()||tour&&tourRun?.status==="blocked")){settleStop();settleFeedback(h.growth===3?"Harvest ready! Auto-stay stopped.":"Stopover ended or supplies need attention. Auto-stay stopped.")}
 else settleFeedback("Residence day "+h.day+" completed. Your spacecraft household advanced one day.");
 settleRender();return true;
}
function settleOpenVisit(){
 if(settleTourOwns()&&!settleTourMatches())return;
 const p=settleCurrent();settleStop();
 if(p.kind==="world")openSurfaceForCraft(settleCraft,p.index);
 else{openSpaceportsForCraft(settleCraft);portSelect.value=String(p.index);renderPorts()}
}
function openSettlementsForCraft(i,kind=null,index=null){
 if(!fleet[i])return;settleStop();stopHomeAuto();stopTourTimer();settleCraft=i;
 if(kind!==null){const n=settleSiteFor(kind,index);if(n>=0)settleIndex=n}
 else{const s=portState(i),n=s.mode==="surface"?settleSiteFor("world",s.world):s.mode==="dock"?settleSiteFor("port",ports.findIndex(p=>p.id===network.docks[fleet[i].id])):-1;if(n>=0)settleIndex=n}
 settleFeedback("");location.hash="settlements";route();settleRender(true);
}
fleet.forEach((m,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=displayCraftName(m.id)+" · "+m.people+" resident"+(m.people===1?"":"s");st("settleShip").append(o)});
st("settleShip").onchange=()=>{settleStop();settleCraft=Number(st("settleShip").value);settleFeedback("");settleRender()};
st("settleClaim").onclick=settleClaim;st("settleHarvest").onclick=settleHarvest;st("settleTransfer").onclick=settleTransfer;st("settleUtilities").onclick=()=>settleService("utility");st("settleWorkshop").onclick=()=>settleService("workshop");st("settleDay").onclick=settleAdvance;
st("settleSaveName").onclick=()=>{const h=settleHome(),name=st("settleRename").value.trim().slice(0,40);if(!h||!name)return;h.name=name;settleNote("Residence renamed to "+name+".");settleFeedback("Residence name saved.");settleRender(true)};
st("settleAuto").onclick=()=>{if(settleTimer!==null){settleStop();settleFeedback("Auto-stay paused.");settleRender();return}const h=settleHome();if(!h||h.growth===3||!settlePresent())return;settleTimer=setInterval(settleAdvance,1150);settleFeedback("Auto-stay advances one residence day per step, stopping at harvest.");settleRender()};
st("settleVisit").onclick=settleOpenVisit;st("settleHousehold").onclick=()=>{settleStop();openHousehold(settleCraft)};st("settleTour").onclick=()=>{settleStop();location.hash="grand-tour";route()};
st("surfaceSettlement").onclick=()=>openSettlementsForCraft(surfaceIndex,"world",surfaceTarget);
st("portSettlement").onclick=()=>openSettlementsForCraft(currentPortModel(),"port",currentPortIndex());
st("tourSettlement").onclick=()=>{if(!tourRun)return;const p=tourPlaceById(tourRun.config.stops[tourRun.index].place);if(tourRun.stage==="stay"&&settleSiteFor(p.kind,p.index)>=0)openSettlementsForCraft(tourRun.config.model,p.kind,p.index)};
window.addEventListener("hashchange",()=>{if(location.hash==="#settlements"){stopHomeAuto();stopTourTimer();surfaceStop();settleRender(true)}else{settleStop();settleSave()}});
document.addEventListener("visibilitychange",()=>{if(document.hidden){settleStop();settleSave()}else if(location.hash==="#settlements")settleRender()});
settleRender(true);
