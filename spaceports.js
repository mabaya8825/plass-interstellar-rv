"use strict";
// Fictional port services and demo credits. All actions modify only story-mode household indexes.
const portId=id=>document.getElementById(id);
const portKey="aurelis-port-network-v1";
const portModel=portId("portModel"),portSelect=portId("portSelect");
const ports=[
 {id:"haven",name:"Haven Orbital",type:"Orbital terminal",summary:"The main arrival and departure terminal for interstellar RV travelers, with generous docking bays, service facilities and a quiet observation deck.",amenities:"Full service dock · supply market · observation lounge · traveler café",day:"Spend a day watching the planet from the observation lounge, visiting the supply market and returning to your own cabin.",services:["food","water","energy","exterior","stay"]},
 {id:"lunar",name:"Lunar Gardens",type:"Lunar agricultural settlement",summary:"An enclosed community of greenhouses and home gardens beneath a lunar sky. Visitors can replenish pantry supplies and enjoy time among plants.",amenities:"Greenhouses · produce market · seed exchange · enclosed gardens",day:"Walk through the greenhouse corridors, enjoy the greenery and collect fictional supplies for your next voyage.",services:["harvest","water","garden","pantry","stay"]},
 {id:"belt",name:"Belt Exchange",type:"Asteroid repair & logistics outpost",summary:"A practical engineering station inside a rocky asteroid. Service crews and maintenance robots support traveling homes in need of inspection and repair.",amenities:"Maintenance hangar · spare parts exchange · utility workshop · supply lockers",day:"Spend a day browsing spare components, checking your equipment and enjoying a quiet meal in the worker lounge.",services:["exterior","water","energy","workshop","food","stay"]},
 {id:"meridian",name:"Meridian Commons",type:"Orbital residential community",summary:"A peaceful orbital neighborhood with cafés, library rooms, enclosed gardens, shared recreational facilities and residential docking spaces.",amenities:"Café · library · recreation · laundry · community gardens",day:"Enjoy a coffee in the commons, read at the library, meet fictional travelers and return to your spacecraft in the evening.",services:["pantry","clean","garden","energy","stay"]}
];
const portServices={
 food:{name:"Packaged food refill",price:70,description:"Replenish the model’s entire fictional packaged-food reserve.",apply:(s,i)=>{s.food=homeFoodCapacity(i)}},
 pantry:{name:"Pantry top-up",price:25,description:"Add up to one quarter of the model’s packaged-food capacity.",apply:(s,i)=>{s.food=Math.min(homeFoodCapacity(i),s.food+Math.round(homeFoodCapacity(i)*.25))}},
 harvest:{name:"Garden harvest & food supplies",price:35,description:"Collect fictional produce and packaged supplies equivalent to up to one third of the reserve.",apply:(s,i)=>{s.food=Math.min(homeFoodCapacity(i),s.food+Math.round(homeFoodCapacity(i)/3))}},
 water:{name:"Utility loop service",price:30,description:"Restore the simulated water-loop reserve index to 100%.",apply:s=>{s.water=100}},
 energy:{name:"Household energy refill",price:30,description:"Restore the fictional household energy buffer to 100%.",apply:s=>{s.power=100}},
 exterior:{name:"Exterior inspection & maintenance",price:55,description:"Restore exterior maintenance condition to 100%.",apply:s=>{s.exterior=100}},
 workshop:{name:"Workshop service package",price:65,description:"Restore exterior condition and cabin cleanliness to 100%.",apply:s=>{s.exterior=100;s.clean=100}},
 clean:{name:"Laundry & cabin service",price:20,description:"Restore simulated household cleanliness to 100%.",apply:s=>{s.clean=100}},
 garden:{name:"Hydroponic maintenance",price:25,description:"Restore installed garden condition to 100%.",requires:i=>gardenInstalled(i),apply:s=>{s.garden=100}},
 stay:{name:"Visit the community",price:0,description:"Enjoy a fictional day at the station; ordinary household resources are used.",visit:true}
};
let network={selected:0,port:0,wallets:{},docks:{},log:[]},portStorage=true;
const portModelIndex=model=>fleet.findIndex(m=>m.id===model);
const currentPortIndex=()=>Number(portSelect.value);
const currentPortModel=()=>Number(portModel.value);
function sanitizeNetwork(raw){
 const data={selected:0,port:0,wallets:{},docks:{},log:[]};
 if(Number.isInteger(raw?.selected)&&fleet[raw.selected])data.selected=raw.selected;
 if(Number.isInteger(raw?.port)&&ports[raw.port])data.port=raw.port;
 fleet.forEach(m=>{const credits=raw?.wallets?.[m.id];if(Number.isFinite(credits))data.wallets[m.id]=Math.min(999999,Math.max(0,Math.floor(credits)));
 const dock=raw?.docks?.[m.id];if(ports.some(p=>p.id===dock))data.docks[m.id]=dock});
 if(Array.isArray(raw?.log))data.log=raw.log.filter(e=>e&&fleet.some(m=>m.id===e.model)&&(e.port===null||ports.some(p=>p.id===e.port))&&typeof e.text==="string").map(e=>({model:e.model,port:e.port,text:e.text.slice(0,300)})).slice(0,40);
 return data;
}
try{network=sanitizeNetwork(JSON.parse(localStorage.getItem(portKey)||"null"))}catch{portStorage=false}
function portCredits(i){const id=fleet[i].id;if(!Number.isFinite(network.wallets[id]))network.wallets[id]=500;return network.wallets[id]}
function portSetCredits(i,credits){network.wallets[fleet[i].id]=Math.max(0,Math.min(999999,Math.floor(credits)))}
function savePorts(){
 network.selected=currentPortModel();network.port=currentPortIndex();
 try{localStorage.setItem(portKey,JSON.stringify(network));portStorage=true}catch{portStorage=false}
 portId("portStorage").textContent=portStorage?"Demo credit balances, docking selections and the latest 40 service events are saved locally on this device.":"Local storage is unavailable. Port data is saved for this page session only.";
}
function recordPort(i,p,text){network.log.unshift({model:fleet[i].id,port:p===null?null:ports[p].id,text});network.log.splice(40)}
function showPortFeedback(text){portId("portFeedback").textContent=text}
function portState(i){
 // Use the stored per-model household, never create or overwrite user data merely to view an estimate.
 const m=fleet[i],raw=homeIndex===i&&homeState?homeState:homeStates[m.id];return validateHome(raw,i);
}
function isDocked(i,p){const s=portState(i);return network.docks[fleet[i].id]===ports[p].id&&s.mode==="dock"}
function serviceChanged(service,state,i){
 if(service.visit)return true;
 const copy={...state};service.apply(copy,i);
 return ["food","water","power","clean","exterior","garden"].some(k=>copy[k]!==state[k]);
}
function serviceAvailability(service,i,p){
 if(!isDocked(i,p))return "Dock this spacecraft first";
 if(service.requires&&!service.requires(i))return "Equipment not installed";
 if(portCredits(i)<service.price)return "Insufficient demo credits";
 if(!serviceChanged(service,portState(i),i))return "Already at full condition";
 return "";
}
function renderPortLog(){
 const list=portId("portLog");list.replaceChildren();
 if(!network.log.length){const li=document.createElement("li");li.textContent="No station service events yet.";list.append(li);return}
 network.log.forEach(e=>{const li=document.createElement("li"),head=document.createElement("strong");head.textContent=displayCraftName(e.model)+" · "+(ports.find(p=>p.id===e.port)?.name||"Network reward");li.append(head,document.createTextNode(e.text));list.append(li)});
}
function renderPorts(){
 const i=currentPortModel(),p=currentPortIndex(),station=ports[p],m=fleet[i];if(!station||!m)return;
 const state=portState(i),docked=isDocked(i,p),credits=portCredits(i);
 portId("portHeroArt").dataset.port=String(p);portId("portHeroArt").setAttribute("aria-label","Concept image of "+station.name);
 portId("portHeroName").textContent=station.name;portId("portHeroText").textContent=station.summary;
 portId("portCredit").textContent=credits.toLocaleString("en-US");portId("portCreditShip").textContent=displayCraftName(m.id)+" demo credits";
 portId("portShipName").textContent=displayCraftName(m.id);portId("portShipModel").textContent="Aurelis "+m.code+" · "+m.people+" residents maximum";
 const status=portId("portStatus");status.className="port-dock-status"+(docked?"":" pending");status.textContent=docked?"Docked at "+station.name+". Household is in service dock mode.":network.docks[m.id]&&state.mode==="dock"?"Docked in the story at "+(ports.find(pt=>pt.id===network.docks[m.id])?.name||"another station")+". Select Dock here to switch scenarios.":"Select Dock here to open a fictional service-dock scenario for this spacecraft.";
 portId("portDock").textContent=docked?"Docked here":"Dock here";portId("portDock").disabled=docked;
 portId("portUndock").disabled=!docked;
 portId("portHome").disabled=!docked;
 if(portId("portSettlement"))portId("portSettlement").hidden=!(p===1||p===2);
 portId("portFood").textContent=Math.floor(state.food)+" / "+homeFoodCapacity(i);portId("portWater").textContent=Math.round(state.water)+"%";portId("portEnergy").textContent=Math.round(state.power)+"%";portId("portExterior").textContent=Math.round(state.exterior)+"%";
 const wrap=portId("portServices");wrap.replaceChildren();
 station.services.forEach(id=>{
  const svc=portServices[id],reason=serviceAvailability(svc,i,p),a=document.createElement("article");a.className="port-service";
  const h=document.createElement("h3");h.textContent=svc.name;
  const desc=document.createElement("p");desc.textContent=svc.description;
  const price=document.createElement("strong");price.textContent=svc.price?svc.price+" demo credits":"Included";
  const b=document.createElement("button");b.className="cta secondary";b.type="button";b.disabled=Boolean(reason);b.textContent=reason||"Use service";b.onclick=()=>usePortService(id);
  a.append(h,desc,price,b);wrap.append(a);
 });
 portId("portDayText").textContent=station.day;renderPortLog();savePorts();
}
function dockPort(){
 const i=currentPortModel(),p=currentPortIndex(),m=fleet[i],station=ports[p];
 if(isDocked(i,p))return;
 loadHome(i);setMode("dock");
 network.docks[m.id]=station.id;
 if(regFind(m.id)){registry.active=m.id;saveRegistry()}
 homeLog("Opened a fictional docking scenario at "+station.name+".");renderHome();
 recordPort(i,p,"Docking scenario opened. No journey duration or actual spacecraft maneuver has been modeled.");
 showPortFeedback("Docked at "+station.name+". Services are available.");
 renderPorts();
}
function undockPort(){
 const i=currentPortModel(),p=currentPortIndex();if(!isDocked(i,p))return;
 loadHome(i);setMode("cruise");delete network.docks[fleet[i].id];
 homeLog("Left the fictional docking scenario at "+ports[p].name+".");renderHome();
 recordPort(i,p,"Departed the service-dock scenario; household set to cruise mode.");showPortFeedback("Docking scenario ended. My Spacecraft is now in cruise mode.");renderPorts();
}
function usePortService(id){
 const i=currentPortModel(),p=currentPortIndex(),station=ports[p],svc=portServices[id],m=fleet[i];
 if(!station.services.includes(id)||!svc)return;
 const reason=serviceAvailability(svc,i,p);if(reason){showPortFeedback(reason+".");return}
 loadHome(i);
 // Revalidate after selecting the current household. No action may spend credits without a valid dock.
 if(homeState.mode!=="dock"||network.docks[m.id]!==station.id||portCredits(i)<svc.price){showPortFeedback("The household is no longer docked or has insufficient credits.");renderPorts();return}
 if(svc.visit){if(!advanceHomeDay()){showPortFeedback("The household simulation is paused. Restore its reserves before spending a day in port.");renderPorts();return}homeLog("A community day at "+station.name+". "+station.day);recordPort(i,p,"Spent a fictional community day. Household reserves use ordinary story-mode daily consumption.");}
 else{
  svc.apply(homeState,i);portSetCredits(i,portCredits(i)-svc.price);
  homeLog(station.name+": "+svc.name+" completed using "+svc.price+" demo credits.");
  recordPort(i,p,svc.name+" · "+svc.price+" demo credits.");
 }
 renderHome();showPortFeedback(svc.name+" completed. The household state has been updated.");renderPorts();
}
function openPortHousehold(){
 const i=currentPortModel(),p=currentPortIndex();if(!isDocked(i,p))return;
 openHousehold(i);regId("homeContext").hidden=false;regId("homeContext").textContent="Your simulated spacecraft is at "+ports[p].name+". Household reserves remain available in My Spacecraft.";
}
function openSpaceportsForCraft(i){if(!Number.isInteger(i)||!fleet[i])return;portModel.value=String(i);if(network.docks[fleet[i].id]){const p=ports.findIndex(p=>p.id===network.docks[fleet[i].id]);if(p>=0)portSelect.value=String(p)}location.hash="spaceports";route();renderPorts()}
fleet.forEach((m,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=m.name+" · "+m.people+" resident"+(m.people===1?"":"s");portModel.append(opt)});
ports.forEach((p,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=p.name+" · "+p.type;portSelect.append(opt)});
portModel.value=String(network.selected);portSelect.value=String(network.port);
const portList=portId("portList");
ports.forEach((station,i)=>{
 const a=document.createElement("article");a.className="port-card";
 const art=document.createElement("div");art.className="port-art";art.dataset.port=String(i);art.setAttribute("role","img");art.setAttribute("aria-label","Concept view of "+station.name);
 const h=document.createElement("h3");h.textContent=station.name;const type=document.createElement("p");type.className="port-type";type.textContent=station.type;
 const desc=document.createElement("p");desc.textContent=station.summary;const amenities=document.createElement("p");amenities.className="port-amenities";amenities.textContent=station.amenities;
 const button=document.createElement("button");button.className="cta secondary";button.type="button";button.textContent="Visit "+station.name;
 button.onclick=()=>{portSelect.value=String(i);showPortFeedback("");renderPorts();portId("portPlanner").scrollIntoView({block:"start"})};a.append(art,h,type,desc,amenities,button);portList.append(a)
});
portModel.onchange=()=>{const id=fleet[currentPortModel()].id,station=network.docks[id];if(station){const p=ports.findIndex(a=>a.id===station);if(p>=0)portSelect.value=String(p)}showPortFeedback("");renderPorts()};
portSelect.onchange=()=>{showPortFeedback("");renderPorts()};portId("portDock").onclick=dockPort;portId("portUndock").onclick=undockPort;portId("portHome").onclick=openPortHousehold;
portId("openHomePorts").onclick=()=>openSpaceportsForCraft(homeIndex);
portId("portGrant").onclick=()=>{const i=currentPortModel(),p=currentPortIndex();portSetCredits(i,portCredits(i)+250);recordPort(i,p,"Added 250 fictional demo credits for free.");showPortFeedback("250 free demo credits added. No payment or transaction.");renderPorts()};
document.addEventListener("aurelis:expedition-complete",e=>{const p=e.detail,i=portModelIndex(p?.m?.id);if(i<0)return;portSetCredits(i,portCredits(i)+100);recordPort(i,null,"Received 100 demo credits for completing an expedition.");renderPorts()});
window.addEventListener("hashchange",()=>{if(location.hash==="#spaceports")renderPorts()});
renderPorts();

