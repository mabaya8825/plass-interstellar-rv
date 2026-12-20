"use strict";
// The deck diagrams are interactive concept layouts, not engineering drawings.
// Room dimensions and configurations are fictional and may vary with the selected model.
const roomLibrary={
 cockpit:{name:"Cockpit",kind:"travel",img:0,meta:"Navigation • forward viewing",description:"Panoramic flight deck with a pilot’s desk, navigation displays, foldaway workstation and exterior camera controls. The autopilot can manage routine cruise while residents live normally."},
 cabin:{name:"Private cabin",kind:"living",img:1,meta:"Rest • personal storage",description:"A private berth with under-bed storage, dimmable lighting, a wardrobe and a privacy partition. The nominal sleeping arrangement is sized for the listed resident count."},
 galley:{name:"Galley",kind:"living",img:1,meta:"Cooking • daily meals",description:"An induction cooking surface, refrigerator, freezer, sink, foldaway table and a coffee station keep the home usable during transit and surface stays."},
 bath:{name:"Wet bath",kind:"service",meta:"Hygiene • water conservation",description:"An enclosed shower, toilet, hand basin, ventilation and a greywater return loop share a compact service area."},
 pantry:{name:"Pantry",kind:"service",meta:"Food • household storage",description:"Dry staples, sealed food containers, shelf inventory and household supplies are organized for easy access. Cold storage is separate from dry provisions."},
 water:{name:"Water room",kind:"system",img:3,meta:"Water • air • utility monitoring",description:"Conceptual freshwater reserve, greywater treatment, filtration and air-regeneration equipment. Status displays track reserves and maintenance intervals."},
 machinery:{name:"Engineering bay",kind:"system",img:3,meta:"Propulsion • energy • diagnostics",description:"A separate engineering space houses the fictional Stellar Drive, power management and monitored access panels. Routine work is handled by automated diagnostic systems."},
 airlock:{name:"Airlock",kind:"travel",meta:"Entry • surface access",description:"A sealed transition area with suit and equipment storage, a retractable stair or ramp, and an exterior environment status display. Safe access depends on the world’s conditions."},
 storage:{name:"Equipment locker",kind:"service",meta:"Supplies • tools",description:"Secured compartments for spare parts, tools, suits, and exploration equipment. Tie-down points keep items organized during travel."},
 lounge:{name:"Observation lounge",kind:"living",img:2,meta:"Relaxation • views",description:"A comfortable seating area facing broad observation windows, with reading lights, media, charging and a convertible table."},
 garden:{name:"Hydroponic garden",kind:"service",img:3,meta:"Herbs • greens • recreation",description:"Stacked growing trays, lighting and monitored water circulation for growing herbs and greens. The garden supplements stored food rather than guaranteeing food independence."},
 family:{name:"Family lounge",kind:"living",img:2,meta:"Dining • gathering",description:"A full-width shared room with flexible seating, a dining table, work surfaces, panoramic windows and entertainment for daily family life."},
 primary:{name:"Primary bedroom",kind:"living",img:1,meta:"Privacy • rest",description:"A residential bedroom with a double bed, two wardrobes, space for personal items and adjustable lighting."},
 guest:{name:"Guest bedroom",kind:"living",img:1,meta:"Privacy • flexible sleeping",description:"A compact private room with modular sleeping and storage furniture, suitable for guests or family members."},
 classroom:{name:"Learning room",kind:"living",img:2,meta:"Education • remote work",description:"Desks, shelves, a display and digital learning equipment give residents dedicated study and work space during long journeys."},
 laundry:{name:"Laundry",kind:"service",meta:"Laundry • household care",description:"Compact laundry units, cleaning supplies, a folding counter and organized linen storage."},
 workshop:{name:"Workshop",kind:"system",img:3,meta:"Repairs • maintenance",description:"A protected maintenance bench, tool inventory and replacement components allow routine equipment servicing. Service robots have a dedicated charging point."},
 robot:{name:"Robotics bay",kind:"system",img:3,meta:"Inspection • automation",description:"Docking and charging for floor and ceiling crawlers, exterior inspection crawlers and utility drones. Camera feeds support inspection before outdoor excursions."},
 rover:{name:"Rover bay",kind:"travel",meta:"Exploration • transport",description:"A sheltered surface-vehicle berth with charging and a deployment ramp. The model’s rover is intended for local exploration rather than hazardous terrain."},
 medical:{name:"Medical station",kind:"service",meta:"First aid • wellbeing",description:"First-aid storage, a private examination surface and a fictional remote-care interface. This is a concept amenity, not a real medical facility."},
 library:{name:"Library & recreation",kind:"living",img:2,meta:"Study • exercise • leisure",description:"Quiet seats, digital library, games and flexible exercise space help residents maintain everyday routines."},
 shuttle:{name:"Emergency shuttle",kind:"travel",meta:"Contingency • independent craft",description:"A separately housed fictional evacuation craft. Its availability depends on the story-world conditions and a successful systems check."},
 cold:{name:"Cold storage",kind:"service",meta:"Refrigerated & frozen provisions",description:"Independent refrigerated and frozen storage expands the available food reserve and separates household supplies from the galley’s daily-use appliances."},
 deck:{name:"Observation deck",kind:"living",img:2,meta:"Enclosed viewing • recreation",description:"An enclosed rear viewing space with protective fictional transparent panels, a resting seat and exterior camera views."}
};
const cell=(key,span,label,description)=>({key,span,label,description});
const deckPlans=[
 [{name:"Residential deck",note:"Compact solo layout: forward desk, living area, bath, pantry and rear access.",rows:[[cell("cockpit",3,"Pilot desk"),cell("cabin",4,"Bed & galley","A single bed, integrated galley, folding table, wardrobe, compact coffee station and fridge share the central six-foot living zone."),cell("bath",2,"Wet bath"),cell("pantry",3,"Water & pantry access")],[cell("storage",3,"Suit locker"),cell("galley",4,"Kitchen"),cell("airlock",2,"Airlock hall"),cell("deck",3,"Rear viewing deck")]]},
 {name:"Utility bay",note:"A separated lower service bay with stair access; approximate fictional arrangement.",rows:[[cell("water",4,"Water room"),cell("machinery",5,"Engine room"),cell("cold",3,"Fridge & freezer")],[cell("storage",4,"Bulk pantry"),cell("workshop",4,"Workshop"),cell("robot",4,"Drone dock")]]}],
 [{name:"Residential deck",note:"A spacious two-person floor with a full galley, shared lounge and enclosed bedroom.",rows:[[cell("cockpit",3),cell("lounge",4),cell("galley",3),cell("primary",2)],[cell("airlock",3),cell("garden",3),cell("pantry",3),cell("bath",3)]]},
 {name:"Utility bay",note:"The compact rover and household machinery are separated from living areas.",rows:[[cell("water",4),cell("machinery",5),cell("robot",3)],[cell("workshop",3),cell("cold",3),cell("rover",6)]]}],
 [{name:"Main residential deck",note:"Three bedrooms, shared family space and independent study space.",rows:[[cell("cockpit",3),cell("family",4),cell("galley",3),cell("primary",2)],[cell("classroom",3),cell("guest",3,"Bedroom 2"),cell("guest",3,"Bedroom 3"),cell("bath",3,"Baths ×2")]]},
 {name:"Utility & surface deck",note:"Garden, medical supplies, exploration and household services.",rows:[[cell("garden",3),cell("pantry",3),cell("medical",3),cell("laundry",3)],[cell("water",3),cell("machinery",3),cell("robot",3),cell("rover",3)],[cell("airlock",3),cell("workshop",3),cell("cold",6)]]}],
 [{name:"Observation deck",note:"Shared gathering spaces with generous room for family routines.",rows:[[cell("cockpit",3),cell("lounge",5,"Observation lounge"),cell("family",4,"Dining room")],[cell("library",4),cell("galley",4),cell("classroom",4)]]},
 {name:"Residential deck",note:"Five bedrooms and three bathrooms arranged on a private deck.",rows:[[cell("primary",3),cell("guest",3,"Bedroom 2"),cell("guest",3,"Bedroom 3"),cell("guest",3,"Bedroom 4")],[cell("guest",3,"Bedroom 5"),cell("bath",3,"Baths ×3"),cell("laundry",3),cell("medical",3)]]},
 {name:"Engineering deck",note:"Independent utilities, agricultural equipment and contingency transportation.",rows:[[cell("garden",4),cell("water",4),cell("machinery",4)],[cell("workshop",3),cell("robot",3),cell("cold",3),cell("pantry",3)],[cell("rover",4),cell("shuttle",5),cell("airlock",3)]]}]
];
function buildTour(model,i){
 const old=model.querySelector(".plan"),oldNote=old.nextElementSibling;
 oldNote.remove();
 const tour=document.createElement("section");tour.className="deck-tour";tour.setAttribute("aria-label",fleet[i].name+" interactive deck tour");
 tour.innerHTML='<div class="deck-tabs" role="group" aria-label="Select a deck"></div><p class="deck-help deck-note"></p><div class="deck-direction"><span>← Forward / nose</span><span>Aft / rear →</span></div><div class="deck-scroll" tabindex="0" aria-label="Scrollable schematic deck plan"><div class="deck-map" role="group" aria-label="Select a room"></div></div><p class="deck-help">Tap a room or choose one below to explore. Concept arrangement, not to scale.</p><select class="room-choice" aria-label="Choose a room"></select><div class="room-information" aria-live="polite"><div class="room-information-inner"><div><h4></h4><p class="room-meta"></p><p class="room-description"></p></div><div class="interior-image" role="img"></div></div></div>';
 old.replaceWith(tour);
 const tabs=tour.querySelector(".deck-tabs"),map=tour.querySelector(".deck-map"),choice=tour.querySelector(".room-choice"),info=tour.querySelector(".room-information"),pic=info.querySelector(".interior-image");
 let deckIndex=0,rooms=[];
 function chooseRoom(n){
  const room=rooms[n];if(!room)return;const data=roomLibrary[room.key];choice.value=String(n);
  [...map.children].forEach((b,k)=>b.setAttribute("aria-pressed",String(k===n)));
  info.querySelector("h4").textContent=room.label||data.name;
  info.querySelector(".room-meta").textContent=data.meta;
  info.querySelector(".room-description").textContent=room.description||data.description;
  if(data.img===undefined){pic.hidden=true;pic.style.display="none"}else{pic.hidden=false;pic.style.removeProperty("display");pic.dataset.interior=data.img;pic.setAttribute("aria-label","Illustrative spacecraft interior for "+(room.label||data.name))}
 }
 function paintDeck(n){
  deckIndex=n;const d=deckPlans[i][n];rooms=d.rows.flat();map.replaceChildren();choice.replaceChildren();
  [...tabs.children].forEach((b,k)=>b.setAttribute("aria-pressed",String(k===n)));
  tour.querySelector(".deck-note").textContent=d.note;
  rooms.forEach((room,k)=>{const data=roomLibrary[room.key],name=room.label||data.name;
   const b=document.createElement("button");b.type="button";b.dataset.kind=data.kind;b.style.gridColumn="span "+room.span;b.textContent=name;b.onclick=()=>chooseRoom(k);map.append(b);
   const opt=document.createElement("option");opt.value=String(k);opt.textContent=name;choice.append(opt);
  });
  chooseRoom(0);
 }
 deckPlans[i].forEach((d,n)=>{const b=document.createElement("button");b.type="button";b.textContent=d.name;b.onclick=()=>paintDeck(n);tabs.append(b)});
 choice.onchange=()=>chooseRoom(Number(choice.value));paintDeck(deckIndex);
}
document.querySelectorAll(".model").forEach(buildTour);
const presets=[
 {id:"essential",title:"Essential Living",lead:"Everything you need, nothing you don’t.",price:0,finish:"0",garden:false,robots:false,img:1,desc:"Warm neutral cabinetry, practical storage, flexible seating and an easy-to-maintain household. Designed around everyday independent living.",highlights:[["Warm neutral finish","Calm, durable, practical"],["Flexible furniture","Foldaway surfaces and seats"],["Standard systems","Basic garden and robotics setup"]],defaultModel:0},
 {id:"botanical",title:"Botanical Living",lead:"Bring a small piece of Earth with you.",price:23500,finish:"8500",garden:true,robots:false,img:3,desc:"Eucalyptus-inspired finishes and an expanded hydroponic garden bring greenery, fresh herbs and a daily growing routine into your travel home.",highlights:[["Botanical interior","Green cabinetry and natural finishes"],["Expanded hydroponics","Additional growing capacity"],["Plant-care station","Water and growing monitors"]],defaultModel:1},
 {id:"observatory",title:"Observatory Living",lead:"A home built around the view.",price:21000,finish:"12000",garden:false,robots:true,img:0,desc:"A quieter, more panoramic interior style with observation-oriented seating, a comfortable workstation and additional exterior inspection drones.",highlights:[["Observatory finish","Dark accents and wide-window styling"],["Enhanced exterior robots","Additional repair and inspection drones"],["Star-gazing workspace","Flexible viewing and desk arrangement"]],defaultModel:2}
];
const templateList=document.getElementById("templateList"),templateToc=document.getElementById("templateToc");
presets.forEach((p,i)=>{
 const li=document.createElement("li");li.innerHTML='<a href="#template-'+p.id+'"><span>'+p.title+'<br><small>'+p.lead+'</small></span><strong>'+ (p.price?"+ "+dollars(p.price):"Included")+'</strong></a>';templateToc.append(li);
 const a=document.createElement("article");a.className="template-card";a.id="template-"+p.id;
 a.innerHTML='<div class="interior-image" role="img" data-interior="'+p.img+'" aria-label="Fictional spacecraft interior representing '+p.title+'"></div><h2>'+p.title+'</h2><p class="tagline">'+p.lead+'</p><div class="template-cost">'+(p.price?"+ "+dollars(p.price)+" above base model":"Included in base price")+'</div><p>'+p.desc+'</p><div class="detail">'+p.highlights.map(h=>'<div><strong>'+h[0]+'</strong>'+h[1]+'</div>').join("")+'</div><label for="template-model-'+i+'">Choose your model</label><select id="template-model-'+i+'">'+fleet.map((m,j)=>'<option value="'+j+'"'+(p.defaultModel===j?" selected":"")+'>'+m.name+' · '+m.people+' resident'+(m.people===1?"":"s")+' · '+dollars(m.price+p.price)+'</option>').join("")+'</select><div><button class="cta" type="button">Customize this template</button></div>';
 templateList.append(a);
 a.querySelector("button").onclick=()=>{const model=Number(a.querySelector("select").value);document.querySelector('[data-config="'+model+'"]').click();q("finish").value=p.finish;q("garden").checked=p.garden;q("robots").checked=p.robots;q("saved").textContent="Template applied. Customize the options, then save if you wish.";cost()};
});

