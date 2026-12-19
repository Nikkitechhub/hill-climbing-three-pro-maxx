
(() => {
"use strict";

const $ = id => document.getElementById(id);
const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const SAVE_KEY = "hillClimbAdventure2_v1";

const vehicles = [
 {id:"scout",name:"Trail Scout",emoji:"🚙",color:"#f4a340",desc:"A balanced starter.",price:0,stats:[5,5,5]},
 {id:"buggy",name:"Dune Buggy",emoji:"🏎️",color:"#f05b4f",desc:"Lightweight and quick.",price:350,stats:[7,5,4]},
 {id:"truck",name:"Monster Truck",emoji:"🚚",color:"#5cb9e8",desc:"Big tyres and great grip.",price:600,stats:[5,8,6]},
 {id:"rally",name:"Rally Pro",emoji:"🚗",color:"#b8df55",desc:"A nimble all-rounder.",price:850,stats:[8,6,5]},
 {id:"van",name:"Adventure Van",emoji:"🚐",color:"#ba91f5",desc:"A sturdy explorer.",price:1100,stats:[4,8,8]},
 {id:"tractor",name:"Hill Tractor",emoji:"🚜",color:"#e8bd42",desc:"Built for steep climbs.",price:1300,stats:[3,10,7]},
 {id:"racer",name:"Street Racer",emoji:"🏁",color:"#e9edf4",desc:"Fast acceleration.",price:1600,stats:[10,4,4]},
 {id:"electric",name:"Volt Runner",emoji:"⚡",color:"#55d9d0",desc:"Electric power and boost.",price:1900,stats:[9,5,7]},
 {id:"rescue",name:"Rescue 4x4",emoji:"🚑",color:"#ef6868",desc:"Dependable all-terrain ride.",price:2300,stats:[6,9,8]},
 {id:"legend",name:"Summit Legend",emoji:"🏆",color:"#e2c1ff",desc:"A top-tier adventure ride.",price:3000,stats:[10,10,9]}
];

const worlds = [
 {id:"green",name:"Green Highlands",emoji:"🌲",desc:"Rolling hills and forest trails.",sky:"#91d5dc",ground:"#5c9d54",dark:"#35643d",unlock:0},
 {id:"desert",name:"Dusty Desert",emoji:"🏜️",desc:"Dunes and rocky paths.",sky:"#f4c77d",ground:"#c88b4d",dark:"#93613c",unlock:250},
 {id:"snow",name:"Frozen Peaks",emoji:"❄️",desc:"Icy slopes and snowy ridges.",sky:"#b7d9ef",ground:"#e7f3f6",dark:"#91b5ca",unlock:500},
 {id:"volcano",name:"Ember Valley",emoji:"🌋",desc:"Dark rock and lava seams.",sky:"#d88b73",ground:"#51444a",dark:"#2e3039",unlock:900},
 {id:"city",name:"Neon City",emoji:"🌆",desc:"A night drive through the skyline.",sky:"#263a66",ground:"#3b526c",dark:"#202c47",unlock:1300}
];

const missions = [
 {id:"m1",name:"First Expedition",desc:"Travel 300 metres.",goal:300,reward:100,type:"distance"},
 {id:"m2",name:"Coin Collector",desc:"Collect 20 coins.",goal:20,reward:120,type:"coins"},
 {id:"m3",name:"Air Time",desc:"Perform 3 jumps.",goal:3,reward:100,type:"jumps"},
 {id:"m4",name:"Long Haul",desc:"Travel 1000 metres.",goal:1000,reward:250,type:"distance"}
];

const freshSave = () => ({
 coins:500,
 gems:0,
 selected:"scout",
 world:"green",
 owned:["scout"],
 upgrades:{},
 best:0,
 completed:[],
 sound:true,
 totalRuns:0,
 totalJumps:0
});

let save;

try {
 save = {
  ...freshSave(),
  ...JSON.parse(localStorage.getItem(SAVE_KEY)||"{}")
 };
} catch {
 save = freshSave();
}

save.upgrades ||= {};
save.owned ||= ["scout"];
save.completed ||= [];

const persist = () => {
 localStorage.setItem(SAVE_KEY,JSON.stringify(save));
 updateWallet();
};

const currentVehicle = () =>
 vehicles.find(v=>v.id===save.selected)||vehicles[0];

const currentWorld = () =>
 worlds.find(w=>w.id===save.world)||worlds[0];

let screen = "menuScreen";
let raf = 0;
let last = 0;
let keys = {};
let touch = {};
let audioCtx = null;

let game = {};

const upgradeDefs = [
 {id:"engine",name:"Engine",desc:"Improves acceleration and speed.",max:5,base:120},
 {id:"suspension",name:"Suspension",desc:"Improves stability and landing.",max:5,base:110},
 {id:"tyres",name:"Tyres",desc:"Improves terrain grip.",max:5,base:100},
 {id:"fuel",name:"Fuel Tank",desc:"Increases fuel capacity.",max:5,base:130}
];

function level(id) {
 return (save.upgrades[save.selected]||{})[id]||0;
}

function show(id) {
 document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));
 $(id).classList.add("active");
 screen=id;

 if(id==="garageScreen") renderGarage();
 if(id==="mapScreen") renderWorlds();
 if(id==="missionScreen") renderMissions();
}

function updateWallet() {
 $("coinBalance").textContent=save.coins;
 $("gemBalance").textContent=save.gems;
 $("bestDistance").textContent=save.best+" m";
}

function beep(freq=420,dur=.06,type="sine") {
 if(!save.sound) return;

 try {
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();

  const o=audioCtx.createOscillator();
  const g=audioCtx.createGain();

  o.type=type;
  o.frequency.value=freq;
  g.gain.value=.035;

  o.connect(g);
  g.connect(audioCtx.destination);

  o.start();
  g.gain.exponentialRampToValueAtTime(
   .001,audioCtx.currentTime+dur
  );
  o.stop(audioCtx.currentTime+dur);
 } catch {}
}

function renderGarage() {
 const v=currentVehicle();

 $("vehiclePreview").textContent=v.emoji;
 $("vehicleName").textContent=v.name;
 $("vehicleDescription").textContent=v.desc;

 $("vehicleStats").innerHTML =
  ["SPEED","GRIP","DURABILITY"].map((x,i)=>
   `<span>${x} ${v.stats[i]}/15</span>`
  ).join("");

 $("vehicleList").innerHTML=vehicles.map(a=>`
  <button class="vehicle-tile ${a.id===v.id?"selected":""}" data-car="${a.id}">
   <span class="emoji">${a.emoji}</span>
   <b>${a.name}</b>
   <small>${save.owned.includes(a.id)?"OWNED":`🪙 ${a.price}`}</small>
  </button>
 `).join("");

 $("upgradeList").innerHTML=upgradeDefs.map(u=>{
  const lv=level(u.id);
  const cost=u.base*(lv+1);

  return `
   <div class="upgrade-row">
    <div>
     <b>${u.name} · Lv ${lv}/${u.max}</b>
     <small>${u.desc}</small>
    </div>
    <button class="buy-btn" data-up="${u.id}"
     ${lv>=u.max||save.coins<cost?"disabled":""}>
     ${lv>=u.max?"MAX":`🪙 ${cost}`}
    </button>
   </div>
  `;
 }).join("");

 document.querySelectorAll("[data-car]").forEach(b=>
  b.onclick=()=>selectCar(b.dataset.car)
 );

 document.querySelectorAll("[data-up]").forEach(b=>
  b.onclick=()=>buyUpgrade(b.dataset.up)
 );
}

function selectCar(id) {
 const v=vehicles.find(x=>x.id===id);

 if(save.owned.includes(id)) {
  save.selected=id;
  persist();
  renderGarage();
 } else if(save.coins>=v.price) {
  save.coins-=v.price;
  save.owned.push(id);
  save.selected=id;
  persist();
  renderGarage();
  beep(700,.12);
 }
}

function buyUpgrade(id) {
 const u=upgradeDefs.find(x=>x.id===id);
 const lv=level(id);
 const cost=u.base*(lv+1);

 if(lv>=u.max||save.coins<cost) return;

 save.coins-=cost;
 save.upgrades[save.selected] ||= {};
 save.upgrades[save.selected][id]=lv+1;

 persist();
 renderGarage();
 beep(650,.1);
}

function renderWorlds() {
 $("worldGrid").innerHTML=worlds.map(w=>{
  const unlocked=save.best>=w.unlock||w.unlock===0;

  return `
   <button class="world-card ${save.world===w.id?"selected":""}"
    data-world="${w.id}" ${unlocked?"":"disabled"}>
    <span class="world-emoji">${w.emoji}</span>
    <h3>${w.name}</h3>
    <p>${w.desc}</p>
    <div class="world-status">
     ${unlocked?(save.world===w.id?"✓ SELECTED":"SELECT WORLD"):`🔒 BEST DISTANCE ${w.unlock} m`}
    </div>
   </button>
  `;
 }).join("");

 document.querySelectorAll("[data-world]").forEach(b=>{
  b.onclick=()=>{
   save.world=b.dataset.world;
   persist();
   renderWorlds();
   beep();
  };
 });
}

function renderMissions() {
 $("missionList").innerHTML=missions.map(m=>{
  const done=save.completed.includes(m.id);

  return `
   <div class="mission">
    <b>${m.name}</b>
    <p>${m.desc}</p>
    <small>${done?"✓ COMPLETED":`REWARD 🪙 ${m.reward}`}</small>
   </div>
  `;
 }).join("");

 const ach=[
  ["🏁","First Run",save.totalRuns>0],
  ["🪙","Coin Starter",save.coins>=600],
  ["🛫","Airborne",save.totalJumps>=5],
  ["🗺️","Explorer",save.best>=500],
  ["🚙","Collector",save.owned.length>=5]
 ];

 $("achievementList").innerHTML=`
  <div class="achievement-grid">
   ${ach.map(a=>`
    <div class="achievement ${a[2]?"":"locked"}">
     ${a[0]} ${a[1]} ${a[2]?"✓":"🔒"}
    </div>
   `).join("")}
  </div>
 `;
}

function groundAt(x) {
 return 390
  +Math.sin(x*.006)*38
  +Math.sin(x*.014+1.7)*17
  +Math.sin(x*.0025)*48
  +Math.sin(x*.0018)*22;
}

function resetGame() {
 game={
  active:true,
  paused:false,
  x:0,
  speed:0,
  y:groundAt(0)-34,
  vy:0,
  angle:0,
  angVel:0,
  groundY:groundAt(0),
  fuel:100+level("fuel")*12,
  nitro:100,
  coins:0,
  jumps:0,
  distance:0,
  objects:[],
  particles:[],
  jumpHeld:false,
  wasGrounded:true,
  boosting:false
 };

 spawnObjects();

 $("gameMessage").textContent="";
 $("fuelFill").style.width="100%";
 $("nitroFill").style.width="100%";
 $("runCoins").textContent="0";
 $("distance").textContent="0 m";

 show("gameScreen");

 last=performance.now();
 cancelAnimationFrame(raf);
 raf=requestAnimationFrame(loop);
}

function spawnObjects() {
 game.objects=[];

 for(let x=360;x<26000;x+=170+Math.random()*150) {
  const r=Math.random();

  const type=
   r<.52?"coin":
   r<.60?"gem":
   r<.70?"fuel":
   r<.84?"rock":
   r<.93?"log":"barrel";

  game.objects.push({
   x,
   y:groundAt(x),
   type,
   got:false,
   phase:Math.random()*6
  });
 }
}

function startJump() {
 if(!game.active||game.paused) return;

 const ground=groundAt(game.x);

 // Only allow jumping while touching the ground.
 if(game.y<ground-36) return;

 game.vy=-600-level("suspension")*12;
 game.angVel=-.12;
 game.jumps++;
 game.wasGrounded=false;

 beep(260,.1,"triangle");

 for(let i=0;i<7;i++) {
  game.particles.push({
   x:game.x,
   y:game.y+20,
   vx:(Math.random()-.5)*100,
   vy:-Math.random()*100,
   life:.4,
   color:"#fff"
  });
 }
}

function loop(t) {
 if(!game.active) return;

 const dt=Math.min(.033,(t-last)/1000||.016);
 last=t;

 if(!game.paused) update(dt);

 draw();
 raf=requestAnimationFrame(loop);
}

function update(dt) {
 const eng=level("engine");
 const grip=level("tyres");

 const gas=keys.ArrowRight||keys.d||touch.gas;
 const brake=keys.ArrowLeft||keys.a||touch.brake;

 game.boosting=!!keys.Shift&&game.nitro>0;

 let accel=(gas?280+eng*28:0)-(brake?360:0);

 if(game.boosting) accel+=260;

 game.speed+=accel*dt;
 game.speed*=Math.pow(.986,dt*60);
 game.speed=Math.max(0,Math.min(620+eng*22,game.speed));

 game.x+=game.speed*dt;
 game.distance=Math.floor(game.x/10);

 game.fuel-=dt*(.65+game.speed/900);

 if(game.boosting) {
  game.nitro=Math.max(0,game.nitro-28*dt);
 } else {
  game.nitro=Math.min(100,game.nitro+5*dt);
 }

 if(game.fuel<=0) {
  endRun("OUT OF FUEL");
  return;
 }

 const ground=groundAt(game.x);
 const grounded=game.y>=ground-34&&game.vy>=0;

 if(!grounded) {
  game.vy+=1450*dt;
  game.y+=game.vy*dt;

  const lean=(keys.d||touch.right?1:0)-
             (keys.a||touch.left?1:0);

  game.angVel+=lean*(2.8+grip*.1)*dt;
  game.angVel*=.985;
  game.angle+=game.angVel*dt*60;
 } else {
  if(!game.wasGrounded&&Math.abs(game.angle)>1.45) {
   endRun("ROUGH LANDING");
   return;
  }

  game.y=ground-34;
  game.vy=0;
  game.angle*=.82;
  game.angVel*=.7;
 }

 game.wasGrounded=grounded;
 game.groundY=ground;

 // Pickups and obstacle collisions.
 for(const o of game.objects) {
  if(o.got) continue;

  const dx=o.x-game.x;
  const dy=o.y-game.y;

  if(Math.abs(dx)<30&&Math.abs(dy)<72) {
   if(["coin","gem","fuel"].includes(o.type)) {
    o.got=true;

    if(o.type==="coin") {
     game.coins++;
     beep(760,.04);
    }

    if(o.type==="gem") {
     save.gems++;
     beep(920,.08);
    }

    if(o.type==="fuel") {
     game.fuel=Math.min(
      100+level("fuel")*12,
      game.fuel+35
     );
    }
   } else if(Math.abs(dx)<27&&Math.abs(dy)<42&&game.y>ground-58) {
    endRun("OBSTACLE HIT");
    return;
   }
  }
 }

 game.particles=game.particles.filter(p=>{
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
  p.vy+=200*dt;
  p.life-=dt;
  return p.life>0;
 });

 $("distance").textContent=game.distance+" m";
 $("runCoins").textContent=game.coins;

 $("fuelFill").style.width=
  Math.max(0,game.fuel/(100+level("fuel")*12)*100)+"%";

 $("nitroFill").style.width=game.nitro+"%";
}

function draw() {
 const w=currentWorld();
 const cam=game.x-250;

 ctx.clearRect(0,0,1000,560);
 ctx.fillStyle=w.sky;
 ctx.fillRect(0,0,1000,560);

 // Sun
 ctx.fillStyle="#fff7c7";
 ctx.beginPath();
 ctx.arc(800,95,42,0,Math.PI*2);
 ctx.fill();

 // Mountains
 for(let layer=0;layer<3;layer++) {
  ctx.fillStyle=[w.dark,w.ground+"aa","#ffffff22"][layer];
  ctx.beginPath();
  ctx.moveTo(0,420);

  for(let x=0;x<=1000;x+=20) {
   const yy=290+layer*42+
    Math.sin((x+cam*(.12+layer*.12))*.006+layer)*55+
    Math.sin(x*.013+layer)*18;

   ctx.lineTo(x,yy);
  }

  ctx.lineTo(1000,560);
  ctx.lineTo(0,560);
  ctx.fill();
 }

 // Ground
 ctx.beginPath();
 ctx.moveTo(0,560);

 for(let sx=0;sx<=1000;sx+=8) {
  ctx.lineTo(sx,groundAt(cam+sx));
 }

 ctx.lineTo(1000,560);
 ctx.closePath();
 ctx.fillStyle=w.ground;
 ctx.fill();

 ctx.strokeStyle="#ffffff66";
 ctx.lineWidth=5;
 ctx.beginPath();

 for(let sx=0;sx<=1000;sx+=8) {
  const yy=groundAt(cam+sx);

  if(sx===0) ctx.moveTo(sx,yy);
  else ctx.lineTo(sx,yy);
 }

 ctx.stroke();

 // Trees and city skyline
 for(let x=-100;x<1150;x+=95) {
  const wx=cam+x*1.25;
  const gy=groundAt(wx)-10;

  if(w.id==="city") {
   ctx.fillStyle="#172b49";
   const h=70+(Math.sin(wx*.03)+1)*55;
   ctx.fillRect(x,gy-h,48,h);

   ctx.fillStyle="#d9e9a5";

   for(let yy=gy-h+12;yy<gy-8;yy+=16) {
    ctx.fillRect(x+10,yy,5,5);
   }
  } else if(w.id!=="desert"&&w.id!=="volcano") {
   ctx.fillStyle="#315c45";
   ctx.beginPath();
   ctx.moveTo(x,gy-8);
   ctx.lineTo(x+20,gy-65);
   ctx.lineTo(x+40,gy-8);
   ctx.fill();
   ctx.fillRect(x+17,gy-10,6,12);
  }
 }

 // Objects
 for(const o of game.objects) {
  const sx=o.x-cam;

  if(sx<-50||sx>1050||o.got) continue;

  const bob=Math.sin(performance.now()*.004+o.phase)*4;

  ctx.save();
  ctx.translate(sx,o.y+bob);

  if(o.type==="coin"||o.type==="gem") {
   ctx.fillStyle=o.type==="coin"?"#ffd44d":"#62e5e5";
   ctx.beginPath();
   ctx.arc(0,-34,12,0,Math.PI*2);
   ctx.fill();
  } else if(o.type==="fuel") {
   ctx.fillStyle="#e85b50";
   ctx.fillRect(-11,-53,22,27);
  } else {
   ctx.fillStyle=o.type==="rock"?"#59616b":
    o.type==="log"?"#98603d":"#c46a3f";

   if(o.type==="rock") {
    ctx.beginPath();
    ctx.moveTo(-20,0);
    ctx.lineTo(-12,-29);
    ctx.lineTo(10,-34);
    ctx.lineTo(22,0);
    ctx.fill();
   } else {
    ctx.fillRect(-22,-20,44,20);
   }
  }

  ctx.restore();
 }

 // Car
 ctx.save();
 ctx.translate(250,game.y);
 ctx.rotate(game.angle);

 const color=currentVehicle().color;

 if(game.boosting) {
  ctx.fillStyle="#5de8ff";
  ctx.beginPath();
  ctx.moveTo(-39,5);
  ctx.lineTo(-75,-4);
  ctx.lineTo(-39,17);
  ctx.fill();
 }

 ctx.fillStyle="#171e28";

 for(const wx of [-25,25]) {
  ctx.beginPath();
  ctx.arc(wx,20,15,0,Math.PI*2);
  ctx.fill();

  ctx.fillStyle="#aab7c2";
  ctx.beginPath();
  ctx.arc(wx,20,7,0,Math.PI*2);
  ctx.fill();

  ctx.fillStyle="#171e28";
 }

 ctx.fillStyle=color;
 ctx.beginPath();
 ctx.roundRect(-48,-10,96,28,8);
 ctx.fill();

 ctx.fillStyle="#263c50";
 ctx.beginPath();
 ctx.moveTo(-22,-10);
 ctx.lineTo(-8,-31);
 ctx.lineTo(22,-31);
 ctx.lineTo(37,-10);
 ctx.closePath();
 ctx.fill();

 ctx.fillStyle="#91d9e7";
 ctx.fillRect(-5,-27,22,14);

 ctx.fillStyle="#fff3b2";
 ctx.fillRect(42,-2,7,7);

 ctx.restore();

 // Particles
 for(const p of game.particles) {
  ctx.globalAlpha=Math.max(0,p.life*2);
  ctx.fillStyle=p.color;
  ctx.fillRect(p.x-cam,p.y,4,4);
 }

 ctx.globalAlpha=1;

 ctx.fillStyle="#102032";
 ctx.font="bold 17px Inter";
 ctx.fillText(currentWorld().name,850,32);

 if(game.paused) {
  ctx.fillStyle="#07111dcc";
  ctx.fillRect(0,0,1000,560);
  ctx.fillStyle="white";
  ctx.font="bold 54px Arial";
  ctx.textAlign="center";
  ctx.fillText("PAUSED",500,280);
  ctx.textAlign="left";
 }
}

function endRun(reason) {
 if(!game.active) return;

 game.active=false;
 cancelAnimationFrame(raf);

 const earned=game.coins+Math.floor(game.distance/100);

 save.coins+=earned;
 save.totalRuns++;
 save.totalJumps+=game.jumps;
 save.best=Math.max(save.best,game.distance);

 const rewards=[];

 for(const m of missions) {
  const val=m.type==="distance"?game.distance:
   m.type==="coins"?game.coins:game.jumps;

  if(val>=m.goal&&!save.completed.includes(m.id)) {
   save.completed.push(m.id);
   save.coins+=m.reward;
   rewards.push(`${m.name} +${m.reward} coins`);
  }
 }

 persist();

 $("resultTitle").textContent=
  reason==="OBSTACLE HIT"?"WATCH THE ROAD!":
  reason==="ROUGH LANDING"?"ROUGH LANDING!":
  "NICE DRIVE!";

 $("resultDistance").textContent=game.distance+" m";

 $("resultRewards").innerHTML=
  `🪙 ${earned} coins earned`+
  (rewards.length?`<br><small>${rewards.join("<br>")}</small>`:"");

 show("resultScreen");
 beep(180,.18,"sawtooth");
}

function togglePause() {
 if(!game.active) return;

 game.paused=!game.paused;
 $("pauseBtn").textContent=game.paused?"▶":"Ⅱ";
}

function bindHold(id,key) {
 const el=$(id);

 const down=e=>{
  e.preventDefault();
  touch[key]=true;
 };

 const up=e=>{
  e.preventDefault();
  touch[key]=false;
 };

 el.addEventListener("pointerdown",down);

 ["pointerup","pointercancel","pointerleave"].forEach(ev=>
  el.addEventListener(ev,up)
 );
}

// Buttons
$("playBtn").onclick=resetGame;
$("retryBtn").onclick=resetGame;

$("quitBtn").onclick=()=>{
 game.active=false;
 cancelAnimationFrame(raf);
 show("menuScreen");
};

$("pauseBtn").onclick=togglePause;

$("resultMenuBtn").onclick=()=>show("menuScreen");

$("soundToggle").onclick=()=>{
 save.sound=!save.sound;
 $("soundToggle").textContent=save.sound?"🔊":"🔇";
 persist();
};

document.querySelectorAll("[data-screen]").forEach(b=>{
 b.onclick=()=>show(b.dataset.screen);
});

document.querySelectorAll(".back-btn").forEach(b=>{
 b.onclick=()=>show("menuScreen");
});

// Mobile driving controls
bindHold("gasBtn","gas");
bindHold("brakeBtn","brake");
bindHold("tiltLeftBtn","left");
bindHold("tiltRightBtn","right");

// Mobile jump
$("jumpBtn").addEventListener("pointerdown",e=>{
 e.preventDefault();

 if(!game.jumpHeld) {
  startJump();
  game.jumpHeld=true;
 }
});

["pointerup","pointercancel","pointerleave"].forEach(e=>
 $("jumpBtn").addEventListener(e,()=>{
  game.jumpHeld=false;
 })
);

// Keyboard
window.addEventListener("keydown",e=>{
 if(["ArrowLeft","ArrowRight","ArrowUp"," ","Shift"].includes(e.key)) {
  e.preventDefault();
 }

 keys[e.key]=true;

 if((e.code==="Space"||e.key==="ArrowUp"||e.key==="w")&&!e.repeat) {
  startJump();
 }

 if(e.key==="p"||e.key==="P") {
  togglePause();
 }
});

window.addEventListener("keyup",e=>{
 keys[e.key]=false;
});

window.addEventListener("blur",()=>{
 keys={};
 touch={};
 game.jumpHeld=false;
});

updateWallet();
$("soundToggle").textContent=save.sound?"🔊":"🔇";

renderGarage();
renderWorlds();
renderMissions();

})();
