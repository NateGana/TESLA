const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const store={color:'#E82127',glow:'#00D9FF',weather:'day',quality:2,vol:.5,best:{},dist:0,fly:0,landings:0,missions:0,flights:0};
try{Object.assign(store,JSON.parse(localStorage.getItem('roadsterx')||'{}'));}catch(e){}
const persist=()=>{try{localStorage.setItem('roadsterx',JSON.stringify(store));}catch(e){}};
let seed=7;
const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const canvas=$('c');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(e){$('load').textContent='WebGL is not available in this browser.';throw e;}
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(65,1,.2,2500);
const amb=new THREE.AmbientLight(0xffffff,.6);
const sun=new THREE.DirectionalLight(0xffffff,1);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:400});
scene.add(amb,sun,sun.target);
const bm=[0x1b2431,0x26323f,0x2d3b4d,0x3a4658].map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.7,roughness:.25,emissive:0xffd88a,emissiveIntensity:0}));
const heights={};
const WX={day:[0x8fd0ff,.0022,1.2,.7,0],sunset:[0xff8a5c,.003,.8,.5,.3],night:[0x04060c,.003,.12,.25,1],fog:[0xaeb7c2,.012,.7,.6,0],rain:[0x3d4752,.008,.45,.45,.3]};
const car=new THREE.Group(),body=new THREE.Group();
car.add(body);
scene.add(car);
const paint=new THREE.MeshStandardMaterial({color:store.color,metalness:.8,roughness:.25});
const glowMat=new THREE.MeshBasicMaterial({color:store.glow});
const head=new THREE.SpotLight(0xffffff,0,90,.5,.5);
const glowLight=new THREE.PointLight(0x00d9ff,0,18);
const wheels=[],wings=[],thr=[];
let ring,beam,mis=null;
function mesh(g,m,x,y,z,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;(p||body).add(o);return o;}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
function buildCar(){
const dark=new THREE.MeshStandardMaterial({color:0x101114,metalness:.5,roughness:.4});
const rim=new THREE.MeshStandardMaterial({color:0xcdd4df,metalness:1,roughness:.2});
const glass=new THREE.MeshStandardMaterial({color:0x16222f,metalness:.9,roughness:.05});
const lamp=new THREE.MeshBasicMaterial({color:0xffffff});
const tail=new THREE.MeshBasicMaterial({color:0xe82127});
mesh(box(1.9,.45,4.4),paint,0,.55,0);
mesh(box(1.8,.18,1.6),paint,0,.8,1.35).rotation.x=.1;
mesh(box(1.5,.42,1.7),glass,0,1,-.25);
mesh(box(1.55,.07,1.3),paint,0,1.24,-.3);
mesh(box(1.8,.06,.45),paint,0,1.05,-2.05);
mesh(box(.06,.3,.06),dark,-.6,.9,-2.0);
mesh(box(.06,.3,.06),dark,.6,.9,-2.0);
mesh(box(1.9,.12,4.2),dark,0,.28,0);
mesh(box(.5,.08,.05),lamp,-.6,.68,2.2);
mesh(box(.5,.08,.05),lamp,.6,.68,2.2);
mesh(box(1.5,.06,.05),tail,0,.75,-2.2);
mesh(box(.2,.12,.3),paint,-1.05,.95,.5);
mesh(box(.2,.12,.3),paint,1.05,.95,.5);
[[-1,1.4],[1,1.4],[-1,-1.4],[1,-1.4]].forEach(([s,z])=>{
const w=new THREE.Group();
w.position.set(s*.95,.38,z);
mesh(new THREE.CylinderGeometry(.38,.38,.28,20),dark,0,0,0,w).rotation.z=Math.PI/2;
mesh(new THREE.CylinderGeometry(.24,.24,.3,10),rim,0,0,0,w).rotation.z=Math.PI/2;
body.add(w);
wheels.push(w);
const t=new THREE.Mesh(new THREE.CircleGeometry(.3,16),glowMat);
t.rotation.x=Math.PI/2;
t.position.set(s*.7,.2,z*.8);
body.add(t);
thr.push(t);
});
[-1,1].forEach(s=>{
const g=box(1.4,.05,1);
g.translate(s*.7,0,0);
const w=mesh(g,paint,s*.95,.75,-.2);
w.scale.x=.01;
wings.push(w);
});
head.position.set(0,.8,2);
head.target.position.set(0,0,25);
glowLight.position.set(0,.1,0);
car.add(head,head.target,glowLight);
}
function buildWorld(){
const g=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshStandardMaterial({color:0x0e1116,roughness:1}));
g.rotation.x=-Math.PI/2;
g.position.set(30,0,30);
g.receiveShadow=true;
scene.add(g);
const rm=new THREE.MeshStandardMaterial({color:0x232932,roughness:.5,metalness:.2});
const lm=new THREE.MeshBasicMaterial({color:0xf2b84b});
const gx=[new THREE.PlaneGeometry(20,900),new THREE.PlaneGeometry(900,20),new THREE.PlaneGeometry(.4,900),new THREE.PlaneGeometry(900,.4)];
for(let k=-7;k<=8;k++){
[[gx[0],rm,k*60,30,.02],[gx[1],rm,30,k*60,.02],[gx[2],lm,k*60,30,.04],[gx[3],lm,30,k*60,.04]].forEach(([geo,m,x,z,y])=>{
const o=new THREE.Mesh(geo,m);
o.rotation.x=-Math.PI/2;
o.position.set(x,y,z);
o.receiveShadow=true;
scene.add(o);
});
}
for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
if(rnd()<.08)continue;
const h=20+Math.pow(rnd(),2)*90;
heights[i+','+j]=h;
const b=new THREE.Mesh(box(40,h,40),bm[Math.floor(rnd()*4)]);
b.position.set(i*60+30,h/2,j*60+30);
b.castShadow=true;
b.receiveShadow=true;
scene.add(b);
}
const mt=new THREE.MeshBasicMaterial({color:0x151b26,fog:false});
for(let a=0;a<24;a++){
const m=new THREE.Mesh(new THREE.ConeGeometry(120+rnd()*100,200+rnd()*250,5),mt);
const t=a/24*Math.PI*2;
m.position.set(30+Math.cos(t)*1000,80,30+Math.sin(t)*1000);
scene.add(m);
}
const pad=new THREE.Mesh(new THREE.RingGeometry(6,8,32),new THREE.MeshBasicMaterial({color:0x42d69a,side:THREE.DoubleSide}));
pad.rotation.x=-Math.PI/2;
pad.position.y=.06;
scene.add(pad);
ring=new THREE.Mesh(new THREE.TorusGeometry(1,.06,8,40),new THREE.MeshBasicMaterial({color:0x00d9ff}));
beam=new THREE.Mesh(new THREE.CylinderGeometry(3,3,240,12,1,true),new THREE.MeshBasicMaterial({color:0x00d9ff,transparent:true,opacity:.15}));
ring.visible=beam.visible=false;
scene.add(ring,beam);
}
function groundH(x,z){
const i=Math.floor(x/60),j=Math.floor(z/60),lx=x-i*60,lz=z-j*60;
return lx>10&&lx<50&&lz>10&&lz<50?(heights[i+','+j]||0):0;
}
function applyWeather(){
const w=WX[store.weather];
scene.background=new THREE.Color(w[0]);
scene.fog=new THREE.FogExp2(w[0],w[1]);
sun.intensity=w[2];
amb.intensity=w[3];
bm.forEach(m=>m.emissiveIntensity=w[4]*.6);
head.intensity=w[4]*2;
}
function applyStyle(){
paint.color.set(store.color);
glowMat.color.set(store.glow);
glowLight.color.set(store.glow);
}
function applyQuality(){
const q=store.quality;
renderer.setPixelRatio([.5,.75,1,Math.min(devicePixelRatio,2)][q]);
renderer.shadowMap.enabled=q>=1;
sun.castShadow=q>=1;
sun.shadow.mapSize.set(q>=3?4096:2048,q>=3?4096:2048);
resize();
}
function resize(){
renderer.setSize(innerWidth,innerHeight,false);
camera.aspect=innerWidth/innerHeight;
camera.updateProjectionMatrix();
}
const keys={};
let state='menu',flying=false,landing=false,px=0,py=0,pz=0,heading=0,speed=0,vy=0,slip=0,bat=100,tf=0,wing=0,cam=0,ang=0,tPitch=0,tRoll=0,mapAng=0;
const MIS=[
{n:'City Time Trial',air:false,t:110,p:[[0,0,180],[180,0,180],[180,0,0],[-120,0,0],[-120,0,-120],[0,0,-120],[0,0,0]]},
{n:'Skyline Flight',air:true,t:110,p:[[0,50,120],[0,70,300],[180,90,300],[180,60,60],[-60,80,60],[-60,50,-180],[0,40,0]]}
];
let ac,osc,gain;
function audio(){
if(ac)return;
try{
ac=new AudioContext();
osc=ac.createOscillator();
osc.type='sawtooth';
const f=ac.createBiquadFilter();
f.type='lowpass';
f.frequency.value=500;
gain=ac.createGain();
gain.gain.value=0;
osc.connect(f);
f.connect(gain);
gain.connect(ac.destination);
osc.start();
}catch(e){}
}
function beep(f,d){
if(!ac)return;
const o=ac.createOscillator(),g=ac.createGain();
o.frequency.value=f;
g.gain.value=.1*store.vol;
o.connect(g);
g.connect(ac.destination);
o.start();
g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);
o.stop(ac.currentTime+d);
}
let tt;
function toast(t){
const e=$('toast');
e.textContent=t;
e.classList.add('show');
clearTimeout(tt);
tt=setTimeout(()=>e.classList.remove('show'),2200);
}
function panel(title,html){
const p=$('panel');
p.innerHTML='<h3>'+title+'</h3>'+html+'<button onclick="closePanel()">CLOSE</button>';
p.classList.remove('hidden');
}
function closePanel(){
$('panel').classList.add('hidden');
if(state==='pause')pausePanel();
}
function pausePanel(){
panel('PAUSED','<button onclick="resume()">RESUME</button><button onclick="restart()">RESTART</button><button onclick="showSettings()">SETTINGS</button><button onclick="showHelp()">CONTROLS GUIDE</button><button onclick="toMenu()">MAIN MENU</button>');
$('panel').lastChild.remove();
}
function showMissions(){
const b=store.best;
panel('MISSIONS',MIS.map((m,i)=>'<button onclick="startMission('+i+')">'+m.n.toUpperCase()+'</button><p>Best: '+(b[i]?b[i].toFixed(1)+'s':'--')+'</p>').join('')+'<p>Missions completed: '+store.missions+'<br>Distance driven: '+store.dist.toFixed(1)+' km<br>Distance flown: '+store.fly.toFixed(1)+' km<br>Flights: '+store.flights+' | Landings: '+store.landings+'</p>');
}
function showGarage(){
const cols=[['Midnight Black','#0B0B0E'],['Pearl White','#F2F2F2'],['Metallic Red','#C1121F'],['Electric Blue','#0A6CFF'],['Silver','#B8C0CC'],['Racing Green','#0B5D3B']];
panel('GARAGE','<p>Paint</p><div class="row">'+cols.map(c=>'<button class="sw" title="'+c[0]+'" style="background:'+c[1]+'" onclick="setStyle(\'color\',\''+c[1]+'\')"></button>').join('')+'<input type="color" value="'+store.color+'" oninput="setStyle(\'color\',this.value)"></div><p>Thruster and underglow color</p><input type="color" value="'+store.glow+'" oninput="setStyle(\'glow\',this.value)"><p>Weather</p><div class="row">'+Object.keys(WX).map(w=>'<button onclick="setWeather(\''+w+'\')">'+w.toUpperCase()+'</button>').join('')+'</div>');
}
function showSettings(){
const q=['LOW','MEDIUM','HIGH','ULTRA'];
panel('SETTINGS','<p>Graphics quality</p><div class="row">'+q.map((n,i)=>'<button onclick="setQuality('+i+')">'+n+'</button>').join('')+'</div><p>Sound volume</p><input type="range" min="0" max="1" step=".05" value="'+store.vol+'" oninput="store.vol=+this.value;persist()"><button onclick="resetProgress()">RESET PROGRESS</button>');
}
function showHelp(){
panel('HOW TO PLAY','<p>GROUND: W accelerate, S brake/reverse, A/D steer, SPACE handbrake drift, SHIFT boost.</p><p>FLIGHT: W/S thrust, A/D bank and turn, Q/E yaw, SPACE ascend, CTRL or X descend, SHIFT boost.</p><p>F toggles fictional flight mode and lands automatically. C camera, R reset to nearest intersection, H HUD, ESC pause.</p><p>Drive onto the green pad at the start to recharge. Battery values are simulation variables, not Tesla specifications. Flying is a fictional feature.</p>');
}
function setStyle(k,v){store[k]=v;applyStyle();persist();}
function setWeather(w){store.weather=w;applyWeather();persist();}
function setQuality(q){store.quality=q;applyQuality();persist();}
function resetProgress(){
if(!confirm('Reset all saved progress and settings?'))return;
localStorage.removeItem('roadsterx');
location.reload();
}
function resetCar(){
px=Math.round(px/60)*60;
pz=Math.round(pz/60)*60;
py=0;vy=0;speed=0;
flying=false;landing=false;tf=0;
toast('Vehicle reset');
}
function startPlay(fly){
audio();
$('panel').classList.add('hidden');
$('menu').classList.add('hidden');
$('hud').classList.remove('hidden');
mis=null;
state='play';
if(fly){resetCar();toggleFlight();}
}
function startMission(i){
startPlay(false);
resetCar();
heading=0;
mis={def:MIS[i],i,idx:0,time:MIS[i].t};
toast(MIS[i].n+': go!');
}
function pause(){state='pause';pausePanel();}
function resume(){state='play';$('panel').classList.add('hidden');}
function restart(){persist();startPlay(false);resetCar();heading=0;bat=100;}
function toMenu(){
persist();
state='menu';
mis=null;
$('panel').classList.add('hidden');
$('hud').classList.add('hidden');
$('menu').classList.remove('hidden');
}
function toggleFlight(){
if(!flying){
flying=true;landing=false;tf=0;speed*=.7;
store.flights++;
beep(520,.5);
toast('Flight mode engaged (fictional)');
}else if(tf>=1&&!landing){
landing=true;
toast('Auto landing');
}
}
function onKey(k){
if(k==='Escape'){if(state==='play')pause();else if(state==='pause')resume();return;}
if(state!=='play')return;
if(k==='f')toggleFlight();
if(k==='c'){cam=(cam+1)%4;toast(['Chase','Close','Cockpit','Cinematic'][cam]+' camera');}
if(k==='r')resetCar();
if(k==='h')$('hud').classList.toggle('off');
}
addEventListener('keydown',e=>{
const k=e.key.length===1?e.key.toLowerCase():e.key;
keys[k]=true;
if(k===' '||k==='Control'||k.startsWith('Arrow'))e.preventDefault();
if(!e.repeat)onKey(k);
});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
addEventListener('resize',resize);
function hit(){beep(90,.25);}
function update(dt){
const k=keys,boost=!!k.Shift&&bat>12;
const fwd=(k.w?1:0)-(k.s?1:0),turn=(k.a?1:0)-(k.d?1:0);
if(!flying){
const top=boost?72:46;
if(fwd>0)speed+=(boost?34:22)*dt;
else if(fwd<0)speed-=(speed>1?42:16)*dt;
else speed-=Math.sign(speed)*Math.min(Math.abs(speed),4*dt);
const hand=!!k[' '];
if(hand)speed-=Math.sign(speed)*Math.min(Math.abs(speed),14*dt);
speed=clamp(speed,-12,top);
heading+=turn*dt*(2.2/(1+Math.abs(speed)*.06))*(hand?1.7:1)*Math.min(1,Math.abs(speed)/5)*(speed<0?-1:1);
slip+=((hand?turn*.35:0)-slip)*Math.min(1,6*dt);
vy-=30*dt;
tPitch=-fwd*.03;
tRoll=-turn*clamp(speed*.002,-.06,.06);
}else{
slip+=(0-slip)*Math.min(1,6*dt);
if(tf<1){tf=Math.min(1,tf+dt/1.6);vy=Math.min(vy+10*dt,6);speed*=1-.5*dt;}
else if(!landing){
speed+=fwd*(boost?40:24)*dt;
speed*=1-.35*dt;
speed=clamp(speed,-15,boost?80:42);
vy+=((k[' ']?1:0)-((k.Control||k.x)?1:0))*24*dt;
vy*=1-1.8*dt;
heading+=(turn*1.3+((k.q?1:0)-(k.e?1:0))*1.1)*dt;
}else{
speed*=1-1.2*dt;
vy+=(-7-vy)*Math.min(1,3*dt);
}
tPitch=landing?0:fwd*.18;
tRoll=-turn*.5;
}
let nx=px+Math.sin(heading)*speed*dt,nz=pz+Math.cos(heading)*speed*dt;
const h=groundH(nx,nz);
if(h>0&&py<h-.4){
if(Math.abs(speed)>8)hit();
nx=px;nz=pz;speed*=-.25;
}
px=clamp(nx,-419,479);
pz=clamp(nz,-419,479);
py+=vy*dt;
const gh=groundH(px,pz);
if(py<=gh){
if(flying&&tf>=1){
if(vy<-14){bat=Math.max(0,bat-5);toast('Hard landing');}
flying=false;landing=false;speed*=.4;
store.landings++;
beep(200,.3);
toast('Landing complete');
}
py=gh;vy=0;
}
const mv=Math.abs(speed)*dt/1000;
if(flying)store.fly+=mv;else store.dist+=mv;
bat-=dt*(flying?.5:.08)*(boost&&(fwd>0||flying)?3:1);
if(!flying&&fwd<0&&speed>5)bat+=dt*.4;
if(!flying&&Math.hypot(px,pz)<14&&Math.abs(speed)<3)bat+=12*dt;
bat=clamp(bat,0,100);
if(bat<=0&&flying&&!landing)landing=true;
if(mis)missionUpdate(dt);
for(let i=0;i<wheels.length;i++)wheels[i].rotation.x+=speed*dt/.38;
}
function missionUpdate(dt){
mis.time-=dt;
const p=mis.def.p[mis.idx],air=mis.def.air;
const d=air?Math.hypot(px-p[0],py-p[1],pz-p[2]):Math.hypot(px-p[0],pz-p[2]);
if(d<(air?22:14)&&(air||py<4)){
mis.idx++;
beep(880,.2);
if(mis.idx>=mis.def.p.length){
const t=mis.def.t-mis.time;
if(!store.best[mis.i]||t<store.best[mis.i])store.best[mis.i]=t;
store.missions++;
toast('Complete in '+t.toFixed(1)+'s');
persist();
mis=null;
return;
}
}
if(mis.time<=0){toast('Time expired');mis=null;}
}
function anim(dt){
car.position.set(px,py,pz);
car.rotation.y=heading;
body.rotation.y=slip;
body.rotation.x+=(tPitch-body.rotation.x)*Math.min(1,5*dt);
body.rotation.z+=(tRoll-body.rotation.z)*Math.min(1,5*dt);
wing+=((flying?1:0)-wing)*Math.min(1,3*dt);
wings.forEach(w=>w.scale.x=Math.max(.01,wing));
const pulse=.8+Math.sin(performance.now()*.02)*.2;
thr.forEach(t=>{t.visible=wing>.1;t.scale.setScalar(wing*pulse*(keys.Shift?1.5:1));});
glowLight.intensity=wing*2;
sun.position.set(px+60,100,pz+40);
sun.target.position.set(px,0,pz);
if(osc){
osc.frequency.value=50+Math.abs(speed)*3+(flying?80:0);
gain.gain.value=state==='play'?.05*store.vol:0;
}
const m=mis;
ring.visible=beam.visible=!!m&&state==='play';
if(m){
const p=m.def.p[m.idx],r=m.def.air?22:14;
ring.position.set(p[0],p[1]+(m.def.air?0:1),p[2]);
beam.position.set(p[0],p[1]+100,p[2]);
ring.scale.setScalar(r);
ring.rotation.set(m.def.air?0:Math.PI/2,m.def.air?performance.now()*.001:0,0);
}
}
const tp=new THREE.Vector3(),lk=new THREE.Vector3(),lkT=new THREE.Vector3();
function updateCam(dt){
const fx=Math.sin(heading),fz=Math.cos(heading);
if(state!=='play'){
ang+=dt*.3;
tp.set(px+Math.sin(ang)*9,py+2.5,pz+Math.cos(ang)*9);
lkT.set(px,py+.8,pz);
}else if(cam===2){
tp.set(px+fx*.2,py+1.15,pz+fz*.2);
lkT.set(px+fx*20,py+1+body.rotation.x*-8,pz+fz*20);
}else if(cam===3){
ang+=dt*.15;
tp.set(px+Math.sin(ang+heading)*14,py+3.5,pz+Math.cos(ang+heading)*14);
lkT.set(px,py+1,pz);
}else{
const back=cam===0?10:6.5,up=cam===0?4:2.2;
tp.set(px-fx*(back+speed*.04),py+up,pz-fz*(back+speed*.04));
lkT.set(px+fx*8,py+1.2,pz+fz*8);
}
tp.y=Math.max(tp.y,.8);
if(cam===2&&state==='play')camera.position.copy(tp);
else camera.position.lerp(tp,1-Math.exp(-6*dt));
lk.lerp(lkT,1-Math.exp(-8*dt));
camera.lookAt(lk);
}
const mx=$('map').getContext('2d');
function drawMap(){
mx.clearRect(0,0,150,150);
mx.save();
mx.translate(75,75);
mx.rotate(heading);
mx.scale(-.22,-.22);
mx.translate(-px,-pz);
mx.strokeStyle='#2b3340';
mx.lineWidth=14;
mx.beginPath();
for(let k=-7;k<=8;k++){mx.moveTo(k*60,-420);mx.lineTo(k*60,480);mx.moveTo(-420,k*60);mx.lineTo(480,k*60);}
mx.stroke();
mx.fillStyle='#42D69A';
mx.beginPath();mx.arc(0,0,10,0,7);mx.fill();
if(mis){
const p=mis.def.p[mis.idx];
mx.fillStyle='#00D9FF';
mx.beginPath();mx.arc(p[0],p[2],16,0,7);mx.fill();
}
mx.restore();
mx.fillStyle='#E82127';
mx.beginPath();mx.moveTo(75,66);mx.lineTo(70,82);mx.lineTo(80,82);mx.fill();
}
function hud(){
const deg=((heading*180/Math.PI)%360+360)%360;
$('spd').textContent=Math.round(Math.abs(speed)*3.6);
$('alt').textContent=Math.round(py);
$('vs').textContent=vy.toFixed(1);
$('hdg').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8];
$('hd2').textContent=Math.round(deg)+' DEG';
$('bat').textContent=Math.round(bat);
$('mode').textContent=flying?(landing?'FLIGHT MODE - LANDING':'FLIGHT MODE'):'DRIVE';
$('hud').classList.toggle('fly',flying);
$('warn').textContent=bat<15?'LOW BATTERY - BOOST LIMITED - '+(flying?'LAND NOW':'RETURN TO GREEN PAD'):'';
$('mission').textContent=mis?mis.def.n+'  '+mis.idx+'/'+mis.def.p.length+'  '+mis.time.toFixed(1)+'s':'';
drawMap();
}
let last=performance.now();
function loop(now){
requestAnimationFrame(loop);
const dt=Math.min(.05,(now-last)/1000);
last=now;
if(state==='play')update(dt);
anim(dt);
updateCam(dt);
if(state!=='menu')hud();
renderer.render(scene,camera);
}
buildWorld();
buildCar();
applyStyle();
applyWeather();
applyQuality();
$('load').classList.add('hidden');
requestAnimationFrame(loop);
