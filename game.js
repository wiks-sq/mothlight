'use strict';
const $=s=>document.querySelector(s);
const L={
 en:{sub:'Leap from lantern to lantern and stay out of the dark.',play:'Play',best:'Best',out:'Lost in the dark',again:'Try again',relight:'Watch ad: relight once',tap:'Tap to let go',ch:['Dusk','Nightfall','Frost','Small hours','Dawn']},
 fi:{sub:'Loikkaa lyhdyltä lyhdylle ja pysy poissa pimeästä.',play:'Pelaa',best:'Ennätys',out:'Eksyit pimeään',again:'Uudestaan',relight:'Katso mainos: sytytä kerran',tap:'Napauta irrottaaksesi',ch:['Hämärä','Ilta','Halla','Aamuyö','Sarastus']},
 ru:{sub:'Перелетайте от фонаря к фонарю и не теряйтесь в темноте.',play:'Играть',best:'Рекорд',out:'Темнота победила',again:'Ещё раз',relight:'Реклама: зажечь снова',tap:'Нажмите, чтобы отпустить',ch:['Сумерки','Ночь','Иней','Глубокая ночь','Рассвет']},
 es:{sub:'Salta de farol en farol y no te pierdas en la oscuridad.',play:'Jugar',best:'Récord',out:'Perdida en la noche',again:'Otra vez',relight:'Ver anuncio: reavivar',tap:'Toca para soltarte',ch:['Ocaso','Anochecer','Escarcha','Madrugada','Alba']},
 pt:{sub:'Salte de lanterna em lanterna e fuja do escuro.',play:'Jogar',best:'Recorde',out:'Perdida no escuro',again:'Tentar de novo',relight:'Ver anúncio: reacender',tap:'Toque para soltar',ch:['Crepúsculo','Anoitecer','Geada','Madrugada','Alvorada']},
 de:{sub:'Flattere von Laterne zu Laterne und bleib im Licht.',play:'Spielen',best:'Rekord',out:'Im Dunkeln verloren',again:'Nochmal',relight:'Werbung ansehen: neu entfachen',tap:'Tippen zum Loslassen',ch:['Abendrot','Nacht','Frost','Tiefe Nacht','Morgengrauen']},
 tr:{sub:'Fenerden fenere atla, karanlıkta kaybolma.',play:'Oyna',best:'En iyi',out:'Karanlıkta kayboldun',again:'Tekrar dene',relight:'Reklam izle: yeniden yak',tap:'Bırakmak için dokun',ch:['Alacakaranlık','Gece','Ayaz','Gece yarısı sonrası','Şafak']}};
let T=L.en;
// sky top, sky bottom, far hills, near hills
const SKY=[['#2a2358','#8a4f6e','#3b2a55','#241c42'],['#12123a','#3a3470','#24214c','#181636'],['#0e2038','#3e6a85','#1d3b55','#132a40'],['#070716','#241a3e','#151230','#0d0b20'],['#3a3a72','#e99a7a','#6a4670','#412f56']];
const cv=$('#c'),g=cv.getContext('2d'),W=420,R=44;
let vw,vh,dpr,s=1,ox=0,H=760;
function resize(){dpr=Math.min(devicePixelRatio||1,2);vw=innerWidth;vh=innerHeight;cv.width=vw*dpr;cv.height=vh*dpr;s=Math.min(vw/W,vh/680);H=vh/s;ox=(vw-W*s)/2}
addEventListener('resize',resize);resize();

// audio
let music,sfx={},muted=false,platformAudio=true,paused=false,adOpen=false,unlocked=false;
function initAudio(){music=new Audio('a/music.mp3');music.loop=true;music.volume=.45;for(const n of ['hop','catch','fail','click','revive']){sfx[n]=new Audio('a/'+n+'.mp3');sfx[n].volume=.6}}
const silent=()=>muted||!platformAudio||paused||adOpen||document.hidden;
function syncAudio(){if(!music)return;if(silent()){music.pause();Object.values(sfx).forEach(a=>a.pause())}else if(unlocked)music.play().catch(()=>{})}
function play(n){if(silent()||!sfx[n])return;sfx[n].currentTime=0;sfx[n].play().catch(()=>{})}
const icon=off=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/>${off?'<path d="m22 9-6 6M16 9l6 6"/>':'<path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'}</svg>`;

// state
let state='title',lamps,moth,cam,score,best=0,revived=false,t=0,trail=[],sparks=[],chapterT=0;
const stars=Array.from({length:70},(_, i)=>({x:(i*97.3)%1,y:(i*57.9)%1,r:.5+(i%5)*.25,p:i}));
const rnd=(a,b)=>a+Math.random()*(b-a);
const chapter=n=>Math.min(4,Math.floor(n/10));
function makeLamp(i,prev){
 const x=i?Math.max(70,Math.min(W-70,prev.bx+(Math.random()<.5?-1:1)*rnd(60,170))):W/2;
 const bx=(x<=70||x>=W-70)&&i?rnd(90,W-90):x;
 const l={i,bx,x:bx,y:i?prev.y-rnd(180,240):0,phase:rnd(0,6),amp:0,sp:0,catch:Math.max(46,72-i*.9),fuse:0,thorn:null,lit:i===0};
 if(i>8&&i%3===0||i>26&&i%2===0){l.amp=Math.min(70,25+i);l.sp=Math.min(1.7,.7+i*.02)}
 if(i>15&&i%4===2)l.thorn={dx:(bx>W/2?-1:1)*rnd(70,110),dy:rnd(70,115)};
 if(i>24&&i%5===0)l.fuse=4.5;
 return l;
}
function reset(){
 lamps=[makeLamp(0)];while(lamps.length<8)lamps.push(makeLamp(lamps.length,lamps.at(-1)));
 moth={on:lamps[0],a:Math.PI/2,dir:1,r:R,x:0,y:0,vx:0,vy:0,flown:0,held:0};
 cam=-H*.62;score=0;revived=false;trail=[];sparks=[];chapterT=0;place(0);hud();
}
function place(dt){
 const m=moth,l=m.on;if(!l)return;
 m.held+=dt;m.a+=m.dir*Math.min(5.2,2.7+score*.045)*dt;m.r+=(R-m.r)*Math.min(1,dt*9);
 m.x=l.x+Math.cos(m.a)*m.r;m.y=l.y+Math.sin(m.a)*m.r;
}
function release(){
 const m=moth;if(!m.on||m.held<.08)return;
 const v=560;m.vx=-Math.sin(m.a)*m.dir*v;m.vy=Math.cos(m.a)*m.dir*v;m.from=m.on;m.on=null;m.flown=0;play('hop');
}
function burst(x,y,n,c){for(let i=0;i<n;i++){const a=rnd(0,7),v=rnd(30,170);sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.4,.9),c})}}
function latch(l){
 const m=moth,dx=m.x-l.x,dy=m.y-l.y;
 m.r=Math.hypot(dx,dy);m.a=Math.atan2(dy,dx);m.dir=(dx*m.vy-dy*m.vx)>=0?1:-1;m.on=l;m.held=0;
 if(!l.lit){l.lit=true;const before=chapter(score);score=l.i;if(chapter(score)!==before)chapterT=0;burst(l.x,l.y,18,'#ffd58a');play('catch');hud()}
 while(lamps.at(-1).i<l.i+7)lamps.push(makeLamp(lamps.at(-1).i+1,lamps.at(-1)));
}
function die(){
 state='dying';burst(moth.x,moth.y,26,'#cfc8e4');play('fail');
 if(score>best){best=score;save()}
 setTimeout(()=>{if(state!=='dying')return;state='over';track('game_over',{score,n:nStart});$('#final').textContent=score;bests();
  $('#revive').hidden=revived||score<1||!bridge.advertisement.isRewardedSupported;$('#over').hidden=false;$('#hud').hidden=true},650);
}
function update(dt){
 t+=dt;chapterT+=dt;
 sparks=sparks.filter(p=>(p.life-=dt)>0);for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96}
 if(state==='title'){place(dt);return}
 for(const l of lamps)if(l.amp)l.x=Math.max(50,Math.min(W-50,l.bx+Math.sin(t*l.sp+l.phase)*l.amp));
 if(state!=='play')return;
 const m=moth;
 if(m.on){
  place(dt);if(m.on.fuse&&m.held>m.on.fuse)release();
 }else{
  // sub-steps so a fast moth cannot skip a lantern
  for(let k=0;k<4&&!m.on&&state==='play';k++){
   const h=dt/4;m.x+=m.vx*h;m.y+=m.vy*h;m.flown+=560*h;
   for(const l of lamps){
    if(l!==m.from&&Math.hypot(m.x-l.x,m.y-l.y)<l.catch){latch(l);break}
    if(l.thorn&&Math.hypot(m.x-l.x-l.thorn.dx,m.y-l.y-l.thorn.dy)<17){die();break}
   }
   if(!m.on&&state==='play'&&(m.x<-24||m.x>W+24||m.y>cam+H+20||m.y<cam-60||m.flown>900))die();
  }
 }
 trail.push({x:m.x,y:m.y});if(trail.length>16)trail.shift();
 const target=(m.on||m.from).y-H*.66;if(target<cam)cam+=(target-cam)*Math.min(1,dt*4);
 lamps=lamps.filter(l=>l.y<cam+H+200);
}
// drawing
function glow(x,y,r,c,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c},${a})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function hills(base,amp,col,f){g.fillStyle=col;g.beginPath();g.moveTo(0,vh);for(let x=0;x<=vw+24;x+=24)g.lineTo(x,base+Math.sin(x/s*.011*f+f)*amp*s+Math.sin(x/s*.029+f*3)*amp*.4*s);g.lineTo(vw,vh);g.fill();
 // fir trees
 for(let x=(f*31)%70;x<vw;x+=(46+((x*7)%40))*s){const y=base+Math.sin(x/s*.011*f+f)*amp*s+Math.sin(x/s*.029+f*3)*amp*.4*s+6*s,h=(22+(x*13)%30)*s;g.beginPath();g.moveTo(x,y-h);g.lineTo(x+h*.28,y);g.lineTo(x-h*.28,y);g.fill()}}
function lantern(l){
 const flick=1+Math.sin(t*5+l.phase*3)*.04,left=l.fuse&&moth.on===l?Math.max(0,1-moth.held/l.fuse):1;
 g.strokeStyle='rgba(246,239,226,.16)';g.lineWidth=1;g.beginPath();g.moveTo(l.x,l.y-21);g.lineTo(l.x,l.y-52);g.stroke();
 glow(l.x,l.y,(l.lit?95:70)*flick*(.4+.6*left),l.fuse?'255,130,100':'255,183,90',l.lit?.42:.26);
 g.setLineDash([2,7]);g.strokeStyle=`rgba(255,214,150,${l.lit?.14:.4})`;g.lineWidth=1.5;g.beginPath();g.arc(l.x,l.y,l.catch,0,7);g.stroke();g.setLineDash([]);
 const body=g.createLinearGradient(l.x,l.y-18,l.x,l.y+18);body.addColorStop(0,l.fuse?'#ff9a76':'#ffe3a8');body.addColorStop(1,l.fuse?'#c9485b':'#f29a4a');
 g.fillStyle=body;g.beginPath();g.ellipse(l.x,l.y,14,18,0,0,7);g.fill();
 g.strokeStyle='rgba(120,50,30,.35)';g.lineWidth=1;for(const w of [5,11]){g.beginPath();g.ellipse(l.x,l.y,w,18,0,0,7);g.stroke()}
 g.fillStyle='#4a2f45';g.fillRect(l.x-9,l.y-22,18,5);g.fillRect(l.x-7,l.y+16,14,4);
 g.strokeStyle='#ffc66b';g.beginPath();g.moveTo(l.x,l.y+20);g.lineTo(l.x+Math.sin(t*2+l.phase)*3,l.y+30);g.stroke();
 if(l.fuse&&moth.on===l){g.strokeStyle='#ff9a76';g.lineWidth=3;g.beginPath();g.arc(l.x,l.y,27,-Math.PI/2,-Math.PI/2+left*Math.PI*2);g.stroke()}
 if(l.thorn){const x=l.x+l.thorn.dx,y=l.y+l.thorn.dy;glow(x,y,34,'170,120,255',.35);g.fillStyle='#0b0918';g.strokeStyle='#a98ce8';g.lineWidth=1.5;g.beginPath();for(let i=0;i<18;i++){const a=i/18*6.283+t*.9,r=i%2?8:19;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();g.stroke()}
}
function drawMoth(){
 const m=moth,ang=m.on?m.a+m.dir*Math.PI/2:Math.atan2(m.vy,m.vx),flap=.55+.45*Math.abs(Math.sin(t*17));
 for(let i=1;i<trail.length;i++){g.strokeStyle=`rgba(255,232,190,${i/trail.length*.5})`;g.lineWidth=i/trail.length*4;g.lineCap='round';g.beginPath();g.moveTo(trail[i-1].x,trail[i-1].y);g.lineTo(trail[i].x,trail[i].y);g.stroke()}
 glow(m.x,m.y,26,'255,240,210',.45);
 g.save();g.translate(m.x,m.y);g.rotate(ang+Math.PI/2);g.scale(1.15,1.15);
 for(const k of [-1,1]){g.save();g.scale(k*flap,1);g.fillStyle='#fbf3e2';g.beginPath();g.moveTo(1,-3);g.bezierCurveTo(9,-13,19,-10,15,-1);g.bezierCurveTo(12,3,5,2,1,1);g.fill();g.fillStyle='#d9c6e8';g.beginPath();g.moveTo(1,1);g.bezierCurveTo(10,1,13,9,8,11);g.bezierCurveTo(4,12,1,7,1,3);g.fill();g.fillStyle='#a5729a';g.beginPath();g.arc(10,-5,1.8,0,7);g.fill();g.restore();
  g.strokeStyle='#fbf3e2';g.lineWidth=.8;g.beginPath();g.moveTo(k,-7);g.quadraticCurveTo(k*3,-12,k*7,-13);g.stroke()}
 g.fillStyle='#6a4a66';g.beginPath();g.ellipse(0,0,2.6,8,0,0,7);g.fill();g.restore();
}
function draw(){
 g.setTransform(dpr,0,0,dpr,0,0);
 const c=SKY[chapter(score||0)];const sk=g.createLinearGradient(0,0,0,vh);sk.addColorStop(0,c[0]);sk.addColorStop(1,c[1]);g.fillStyle=sk;g.fillRect(0,0,vw,vh);
 for(const st of stars){g.globalAlpha=.25+.35*Math.abs(Math.sin(t*.7+st.p));g.fillStyle='#fff6e0';g.beginPath();g.arc(st.x*vw,((st.y*vh-cam*.08*s)%vh+vh)%vh,st.r,0,7);g.fill()}g.globalAlpha=1;
 const my=vh*(window.moonY??(state==='title'?.37:.2));
 glow(vw*.8,my,90,'255,236,200',.22);g.fillStyle='#f8ead0';g.beginPath();g.arc(vw*.8,my,19,-1.2,2.25);g.bezierCurveTo(vw*.8-2,my+11,vw*.8+17,my,vw*.8+19*Math.cos(-1.2),my+19*Math.sin(-1.2));g.fill();
 const drop=Math.min(vh*.2,-(cam+H*.62)*.04*s);
 hills(vh*.8+drop*.6,26,c[2],1);hills(vh*.9+drop,20,c[3],2);
 if(ox>60)for(const [x0,x1] of [[ox-24*s,ox-110*s],[vw-ox+24*s,vw-ox+110*s]]){const e=g.createLinearGradient(x0,0,x1,0);e.addColorStop(0,'rgba(8,6,24,0)');e.addColorStop(1,'rgba(8,6,24,.45)');g.fillStyle=e;g.fillRect(Math.min(x0,x0<vw/2?0:x0),0,x0<vw/2?x0:vw-x0,vh)}
 g.save();g.translate(ox,0);g.scale(s,s);g.translate(0,-cam);
 for(const l of lamps)if(state!=='title'||l.i===0)lantern(l);
 if(state==='play'&&score<3&&moth.on){const m=moth,dx=-Math.sin(m.a)*m.dir,dy=Math.cos(m.a)*m.dir;for(let i=1;i<9;i++){g.fillStyle=`rgba(255,255,255,${.6-i*.06})`;g.beginPath();g.arc(m.x+dx*i*22,m.y+dy*i*22,2.4,0,7);g.fill()}}
 if(state!=='dying'&&state!=='over')drawMoth();
 for(const p of sparks){g.globalAlpha=Math.min(1,p.life*2);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,2.2,0,7);g.fill()}g.globalAlpha=1;
 if(state==='play'&&score<1&&moth.on){g.fillStyle='#fff';g.font='500 19px DM';g.textAlign='center';g.globalAlpha=.65+.35*Math.sin(t*4);g.fillText(T.tap,W/2,lamps[0].y+125);g.globalAlpha=1}
 g.restore();
}
function hud(){$('#score').textContent=score;$('#chapter').textContent=T.ch[chapter(score)]}
function bests(){document.querySelectorAll('.bestv').forEach(e=>e.textContent=best)}
function save(){bridge.storage.set(['best','muted'],[best,muted?1:0]).catch(()=>{})}
function track(n,d){try{window.umami&&umami.track(n,d)}catch(e){}}
let nStart=0;
function start(){nStart++;track('play_start',{n:nStart});$('#title').hidden=$('#over').hidden=true;$('#hud').hidden=false;reset();state='play';bridge.platform.sendMessage('level_started')}
function input(){if(state==='play'&&!paused&&!adOpen)release()}
cv.addEventListener('pointerdown',e=>{e.preventDefault();input()});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)input()}});
addEventListener('contextmenu',e=>e.preventDefault());
function unlock(){unlocked=true;syncAudio()}
$('#play').onclick=()=>{unlock();play('click');start()};
$('#again').onclick=()=>{play('click');start();bridge.advertisement.showInterstitial('game_over')};
let rewarded=false;
$('#revive').onclick=()=>{rewarded=false;bridge.advertisement.showRewarded('relight')};
function revive(){track('revive');
 revived=true;const l=[...lamps].filter(l=>l.lit).at(-1)||lamps[0];
 Object.assign(moth,{on:l,a:Math.PI/2,dir:1,r:R,held:0});trail=[];cam=l.y-H*.66;place(0);
 $('#over').hidden=true;$('#hud').hidden=false;state='play';play('revive');
}
$('#mute').onclick=()=>{muted=!muted;$('#mute').innerHTML=icon(muted);unlocked=true;syncAudio();save()};
document.addEventListener('visibilitychange',syncAudio);
let last=0;
function frame(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;if(!paused&&!adOpen&&!document.hidden)update(dt);draw();requestAnimationFrame(frame)}

async function boot(){
 try{await bridge.initialize()}catch(e){console.warn(e)}
 T=L[String(bridge.platform.language||'en').slice(0,2)]||L.en;
 document.documentElement.lang=bridge.platform.language||'en';
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T[e.dataset.t]);
 try{const [b,m]=await bridge.storage.get(['best','muted']);best=Number(b)||0;muted=Number(m)===1}catch(e){}
 platformAudio=bridge.platform.isAudioEnabled!==false;
 const E=bridge.EVENT_NAME;
 bridge.platform.on(E.AUDIO_STATE_CHANGED,v=>{platformAudio=v;syncAudio()});
 bridge.platform.on(E.PAUSE_STATE_CHANGED,v=>{paused=v;syncAudio()});
 bridge.advertisement.on(E.INTERSTITIAL_STATE_CHANGED,st=>{adOpen=st==='opened';syncAudio()});
 bridge.advertisement.on(E.REWARDED_STATE_CHANGED,st=>{adOpen=st==='opened';if(st==='rewarded')rewarded=true;syncAudio();
  if((st==='closed'||st==='failed')&&rewarded&&state==='over'){rewarded=false;revive()}});
 initAudio();$('#mute').innerHTML=icon(muted);bests();
 await document.fonts.ready;
 reset();$('#hud').hidden=true;requestAnimationFrame(frame);
 bridge.platform.sendMessage('game_ready');
}
boot();

let beat=0;setInterval(()=>{if(state==='play'&&!document.hidden){beat+=15;track('playtime',{sec:beat})}},15000);
