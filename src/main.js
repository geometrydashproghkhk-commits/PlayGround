import * as THREE from 'three';

const app=document.getElementById('app');
app.innerHTML=`<div id="scene"></div><div class="hud"><div class="topbar"><div class="brand">VICE <b>DISTRICT</b> 7</div><div class="cash">$<span id="cash">1250</span></div></div><div class="wanted" id="wanted"></div><div class="mission"><strong>CURRENT JOB</strong><br><span id="mission">Steal a marked vehicle</span></div><div class="bars"><div class="bar health"><i id="health"></i></div><div class="bar"><i></i></div></div><div class="speed" id="speed"></div><div class="minimap"><div class="dot" id="dot"></div></div><div class="controls"><div class="stick" id="stick"><i></i></div><button class="act brake" id="brake">◆</button><button class="act" id="action">A</button></div><div class="toast" id="toast">Vehicle stolen</div></div><div class="start" id="start"><div class="card"><div class="logo">VICE DISTRICT<span>7</span></div><button class="play" id="play">ENTER THE CITY</button><small>WASD / arrows to drive • E for action • Drag or use on-screen controls</small></div></div>`;

const sceneEl=document.getElementById('scene');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x090d18); scene.fog=new THREE.Fog(0x090d18,55,180);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; sceneEl.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x8ebcff,0x171020,2));
const sun=new THREE.DirectionalLight(0xffc8a0,2.4); sun.position.set(-30,60,20); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const asphalt=new THREE.MeshStandardMaterial({color:0x1a1d24,roughness:.9});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),asphalt);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

function box(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.75}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
// road grid
for(let i=-100;i<=100;i+=20){box(.12,.025,200,0x39404a,i,.012,0);box(200,.025,.12,0x39404a,0,.012,i)}
for(let i=-100;i<=100;i+=20){box(.12,.035,200,0xc5b98d,i+.8,.018,0);box(200,.035,.12,0xc5b98d,0,.018,i+.8)}
// buildings
const colors=[0x27374a,0x3b3150,0x263e43,0x4a3338,0x30354b];
for(let gx=-100;gx<100;gx+=20){for(let gz=-100;gz<100;gz+=20){if(Math.abs(gx%40)<2&&Math.abs(gz%40)<2)continue;if(Math.random()<.18)continue;const w=12,h=10+Math.random()*38,d=12;const b=box(w,h,d,colors[Math.floor(Math.random()*colors.length)],gx+(Math.random()*3-1.5),h/2,gz+(Math.random()*3-1.5));if(Math.random()<.7){const sign=box(w*.8,.8,.3,Math.random()<.5?0xff4f9a:0xffcf40,b.position.x,.25+h*.65,b.position.z+d/2+.16)}}}
// club district
box(22,10,22,0x26152e,-38,5,38);
// neon club
const club=box(24,12,24,0x4b1745,-38,6,38); club.receiveShadow=true;
box(24,1,.5,0xff3aaa,-38,10,50.3); box(18,.6,.6,0x60dcff,-38,6.5,50.25);
for(let i=-5;i<=5;i+=5){box(.25,3,.25,0xffd55a,-38+i,1.5,50.5)}
// palms
function palm(x,z){const trunk=box(.35,5,.35,0x604c32,x,2.5,z);const crown=new THREE.Mesh(new THREE.ConeGeometry(2.5,.8,7),new THREE.MeshStandardMaterial({color:0x1f6c50}));crown.position.set(x,5.4,z);crown.rotation.z=.8;scene.add(crown)}
[[-65,-30],[65,30],[65,-65],[-65,65],[-70,38],[-25,-70]].forEach(p=>palm(...p));

// player and cars
const player=new THREE.Group(); const body=box(.9,1.8,.7,0xffcf40,0,0.9,0);player.add(body); scene.remove(body); player.position.set(0,0,0);scene.add(player);
function makeCar(x,z,color=0xc52e55){const g=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color,metalness:.35,roughness:.25});const base=new THREE.Mesh(new THREE.BoxGeometry(3.4,.7,7),mat);base.position.y=.8;base.castShadow=true;g.add(base);const cab=new THREE.Mesh(new THREE.BoxGeometry(2.7,.8,3.4),mat);cab.position.set(0,1.5,-.2);cab.castShadow=true;g.add(cab);for(const sx of [-1.7,1.7])for(const sz of [-2.2,2.2]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.35,12),new THREE.MeshStandardMaterial({color:0x111217}));w.rotation.z=Math.PI/2;w.position.set(sx,.55,sz);g.add(w)}g.position.set(x,0,z);scene.add(g);return g}
const playerCar=makeCar(12,0,0x32a9aa); const cars=[makeCar(-10,20,0xe85e43),makeCar(32,-35,0x8b67d6),makeCar(-42,-18,0xf1c45b),makeCar(52,18,0x3d77d1)];

let keys={},inCar=false,angle=0,speed=0,cash=1250,wanted=0,missionStep=0,lastShot=0;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

const stick=document.getElementById('stick'),joy={x:0,y:0};let joyActive=false;
function joyMove(e){const r=stick.getBoundingClientRect(),p=e.touches?.[0]||e;const dx=p.clientX-(r.left+r.width/2),dy=p.clientY-(r.top+r.height/2);const d=Math.hypot(dx,dy)||1;joy.x=dx/d*Math.min(d/35,1);joy.y=dy/d*Math.min(d/35,1);stick.querySelector('i').style.transform=`translate(${joy.x*20}px,${joy.y*20}px)`}
stick.addEventListener('touchstart',e=>{joyActive=true;joyMove(e)});stick.addEventListener('touchmove',joyMove);stick.addEventListener('touchend',()=>{joyActive=false;joy.x=joy.y=0;stick.querySelector('i').style.transform=''});

function toast(t){const el=document.getElementById('toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1800)}
function action(){if(inCar){inCar=false;player.position.copy(playerCar.position);player.position.x+=4;scene.add(player);toast('Vehicle parked');}else{const d=player.position.distanceTo(playerCar.position);if(d<5){inCar=true;scene.remove(player);toast('Vehicle stolen');cash+=500;document.getElementById('cash').textContent=cash;missionStep=1;document.getElementById('mission').textContent='Reach the neon club';wanted=1}}}
document.getElementById('action').addEventListener('touchstart',e=>{e.preventPreventDefault?.();action()});addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e')action()});

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;const steer=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
if(inCar){speed+=(forward*.9-speed)*dt*3; if(forward===0)speed*=.985;if(keys[' ']||document.getElementById('brake').matches(':active'))speed*=.92;angle-=steer*Math.sign(speed||1)*dt*1.8;playerCar.rotation.y=angle;playerCar.position.x+=Math.sin(angle)*speed*dt*12;playerCar.position.z+=Math.cos(angle)*speed*dt*12;playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,-115,115);playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,-115,115);camera.position.lerp(new THREE.Vector3(playerCar.position.x-Math.sin(angle)*15,10,playerCar.position.z-Math.cos(angle)*15),.06);camera.lookAt(playerCar.position);document.getElementById('speed').textContent=Math.round(Math.abs(speed)*92)+' KM/H';if(missionStep===1&&playerCar.position.distanceTo(new THREE.Vector3(-38,0,38))<18){missionStep=2;cash+=1200;document.getElementById('cash').textContent=cash;document.getElementById('mission').textContent='Job complete — explore the city';toast('Delivery complete! +$1200');wanted=0}}
else{const spd=6*dt;angle=Math.atan2(forward?0:0,1);const dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;const dz=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;if(dx||dz){player.position.x+=dx*spd;player.position.z-=dz*spd;player.rotation.y=Math.atan2(dx,dz)}player.position.x=THREE.MathUtils.clamp(player.position.x,-115,115);player.position.z=THREE.MathUtils.clamp(player.position.z,-115,115);camera.position.lerp(new THREE.Vector3(player.position.x,7,player.position.z+12),.08);camera.lookAt(player.position)}
 document.getElementById('dot').style.left=(51+playerCar.position.x/115*45)+'px';document.getElementById('dot').style.top=(51+playerCar.position.z/115*45)+'px';document.getElementById('wanted').textContent='★'.repeat(wanted)+'☆'.repeat(Math.max(0,5-wanted));camera.updateProjectionMatrix();renderer.render(scene,camera)}

camera.position.set(0,9,14);camera.lookAt(0,0,0);
document.getElementById('play').addEventListener('click',()=>{document.getElementById('start').classList.add('hidden')});
animate();
