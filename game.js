(() => {
  'use strict';
  const canvas = document.querySelector('#field');
  const ctx = canvas.getContext('2d');
  const $ = (s) => document.querySelector(s);
  const power = $('#power');
  let aim = { x: 706, y: 355 }, active = false, flight = null, attempts = 0, goals = 0;
  let keeper = { x: 640, y: 432, diveX: 640, diveY: 432, blend: 0 };
  let toastTimer = 0, audioCtx = null, muted = false;
  const W = 1280, H = 790, goal = { l: 455, r: 825, t: 294, b: 462 }, ballStart = { x: 646, y: 665 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  function resize() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  function poly(points, fill, stroke, width = 1) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function line(points, color, width = 1) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function ellipse(x, y, rx, ry, color) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  }
  function roundedRect(x, y, w, h, r, color) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = color; ctx.fill();
  }
  function drawStadium(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#091319'); sky.addColorStop(.55, '#17252a'); sky.addColorStop(1, '#435049');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(650, 285, 15, 650, 285, 540); glow.addColorStop(0, '#fff3cf23'); glow.addColorStop(1, '#fff3cf00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 510);
    // upper stadium roof and stands
    poly([[0,176],[155,191],[330,213],[490,226],[790,226],[960,210],[1120,188],[1280,172],[1280,358],[0,358]], '#101a1c');
    poly([[0,208],[175,220],[360,246],[510,260],[770,260],[940,246],[1110,219],[1280,202],[1280,347],[0,347]], '#26302d');
    // crowd tiers with tiny, irregular stadium spectators
    for (let row = 0; row < 8; row++) {
      const y = 225 + row * 15;
      for (let x = -8 + (row % 2) * 5; x < 1290; x += 10) {
        const edge = Math.abs(x - 640) / 640;
        const rise = Math.abs(x - 640) * .045;
        const yy = y + rise;
        if (yy < 337) {
          const n = Math.sin(x * 12.8 + row * 5.7) + Math.cos(x * 4.1 + row * 7.2);
          const palette = n > 1.25 ? '#f7d08a' : n > .28 ? '#d9e3dc' : n < -1.15 ? '#d05b48' : n < -.4 ? '#456d66' : '#7d9384';
          ellipse(x, yy, 1.25 + (row % 3) * .16, 2.2, palette);
        }
      }
    }
    // stadium fascia and luminous ribbon
    poly([[0,326],[192,330],[405,340],[875,340],[1088,329],[1280,321],[1280,360],[0,365]], '#111a18');
    ctx.fillStyle = '#c9ef71'; ctx.shadowColor = '#ceff67'; ctx.shadowBlur = 13; ctx.fillRect(0, 340, W, 2); ctx.shadowBlur = 0;
    for (let x = 18; x < 1280; x += 85) {
      roundedRect(x, 347, 49, 8, 2, '#20342b');
      ctx.fillStyle = x % 3 ? '#d7efce' : '#edcc8e'; ctx.font = '700 5px Arial'; ctx.fillText('WORLD FOOTBALL', x + 4, 353);
    }
    // floodlight trusses
    line([[25,173],[200,130],[368,147]], '#53615c', 3); line([[912,144],[1080,124],[1250,158]], '#53615c', 3);
    [[55,165],[83,158],[111,151],[139,145],[167,139],[195,136],[1080,132],[1108,129],[1136,130],[1164,135],[1192,140],[1220,147]].forEach(([x,y],i)=>{
      ctx.fillStyle = i % 3 === 0 ? '#fff3d6' : '#d9edff'; ctx.shadowColor = '#eff8ff'; ctx.shadowBlur = 13; ellipse(x,y,3,2.4,ctx.fillStyle); ctx.shadowBlur = 0;
    });
    // grass plane
    const turf = ctx.createLinearGradient(0, 355, 0, H); turf.addColorStop(0, '#416f3e'); turf.addColorStop(.28, '#2c6133'); turf.addColorStop(1, '#123f24');
    poly([[0,355],[1280,355],[1280,790],[0,790]], turf);
    // broad mow stripes follow depth perspective
    for (let i=0;i<10;i++) {
      const x0 = i * 142 - 70, x1 = i * 142 + 12;
      poly([[x0,355],[x1,355],[x1 + 230,790],[x0 + 170,790]], i%2 ? '#ffffff05' : '#05190b10');
    }
    // distant penalty box and field markings
    line([[282,355],[420,524],[861,524],[1000,355]], '#e6eddf9a', 2.2);
    line([[420,355],[477,428],[803,428],[860,355]], '#e6eddf75', 1.4);
    line([[455,462],[495,516],[785,516],[825,462]], '#e6eddf85', 1.5);
    ellipse(640, 534, 2.7, 2.7, '#f4f3df');
    // nearby white field detail and grass texture
    line([[0,704],[350,680],[510,674]], '#ffffff45', 1.3); line([[790,674],[950,680],[1280,704]], '#ffffff45', 1.3);
    for(let i=0;i<90;i++) { const x=(i*167+53)%1280, y=rand(480,790); ctx.fillStyle=i%2?'#c7e7ae12':'#0b2c1817'; ctx.fillRect(x,y,rand(2,8),1); }
    // subtle light haze over the distant grass
    const mist=ctx.createLinearGradient(0,350,0,505);mist.addColorStop(0,'#fff4d410');mist.addColorStop(1,'#fff4d400');ctx.fillStyle=mist;ctx.fillRect(0,350,W,160);
  }
  function drawGoal() {
    // goal net behind its frame
    poly([[457,294],[823,294],[870,461],[410,461]], '#08140c26', '#e8eee0b5', 3.5);
    ctx.save(); ctx.beginPath(); ctx.moveTo(459,297);ctx.lineTo(821,297);ctx.lineTo(867,459);ctx.lineTo(413,459);ctx.closePath();ctx.clip();
    ctx.strokeStyle='#e6eadc55';ctx.lineWidth=1;
    for(let x=420;x<=865;x+=18){ctx.beginPath();ctx.moveTo(x,293);ctx.lineTo(x+(x-640)*.18,462);ctx.stroke();}
    for(let y=307;y<=459;y+=15){const inset=(y-294)*.28;ctx.beginPath();ctx.moveTo(457-inset,y);ctx.lineTo(823+inset,y);ctx.stroke();}
    ctx.restore();
    // inner shadow gives the net a deep, taut appearance
    const shade=ctx.createLinearGradient(0,300,0,459);shade.addColorStop(0,'#101c1733');shade.addColorStop(.3,'#ffffff00');shade.addColorStop(1,'#07130e61');ctx.fillStyle=shade;ctx.fillRect(457,295,366,165);
    line([[455,294],[825,294],[867,459]], '#f5f6ea', 5); line([[455,294],[413,459]], '#eef2e6', 5); line([[413,459],[867,459]], '#dfe8d9', 3);
    // goal frame glint
    line([[456,294],[824,294]], '#ffffff', 1.2);
  }
  function drawKeeper(x=keeper.x,y=keeper.y,diving=false) {
    const dx=x-640, lean=diving?clamp(dx*.12,-18,18):0, s=.88;
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ellipse(0,11,32,6,'#06150d5e');
    // legs and orange boots
    line([[-5,0],[-12,19+Math.abs(dx)*.06],[-18,28]], '#17232a', 10);line([[6,0],[13,17+Math.abs(dx)*.05],[20,27]], '#17232a', 10);
    line([[-18,28],[-28,30]], '#f2a63f', 6);line([[20,27],[30,28]], '#f2a63f', 6);
    // bright keeper shirt, narrow waist, gloves and shoulder panels
    line([[0,-42],[lean,-11],[0,3]], '#e0a936', 24);line([[0,-41],[lean,-13],[1,0]], '#18a89a', 17);
    line([[-8,-38],[-19,-21],[-28+Math.sign(dx)*8,-27]], '#18a89a', 10);
    line([[8,-38],[18,-21],[27+Math.sign(dx)*8,-28]], '#18a89a', 10);
    ellipse(-29+Math.sign(dx)*8,-28,7,6,'#f1eee0');ellipse(28+Math.sign(dx)*8,-29,7,6,'#f1eee0');
    ellipse(lean,-57,11,12,'#bf8058');
    // dark hairline and face highlight
    ctx.beginPath();ctx.arc(lean,-61,11,Math.PI,Math.PI*2);ctx.fillStyle='#181b18';ctx.fill();
    line([[lean+4,-56],[lean+8,-55]],'#4f3023',1.5);
    ctx.restore();
  }
  function drawPlayer(t=0) {
    const kick=flight ? Math.sin(Math.min(flight.p,1)*Math.PI)*1 : 0;
    const x=500,y=651;
    ctx.save();ctx.translate(x,y);
    ellipse(0,4,48,10,'#06160c70');
    // far leg, swinging leg, socks and boots
    line([[6,-57],[18,-28],[26,-3]], '#17252a', 17);
    line([[26,-3],[37,0]], '#d5ff45', 9);line([[37,0],[47,-1]], '#111c20', 8);
    line([[-9,-55],[-21,-27],[-33+kick*26,-8-kick*16]], '#17252a', 17);
    line([[-33+kick*26,-8-kick*16],[-21+kick*30,-4-kick*15]], '#d5ff45', 10);
    line([[-21+kick*30,-4-kick*15],[-10+kick*29,-2-kick*15]], '#101a1c', 8);
    // torso, arm movement and shirt detailing
    line([[0,-125],[-12,-108],[-7,-77],[4,-55]], '#15212a', 31);
    line([[-3,-126],[-15,-108],[-10,-78],[1,-58]], '#d5ff45', 5);
    line([[12,-116],[30,-95],[32,-75]], '#a97050', 10);line([[32,-75],[34,-71]], '#ead8b7', 6);
    line([[-12,-117],[-30,-101],[-36,-82]], '#15212a', 10);line([[-36,-82],[-34,-77]], '#a97050', 7);
    // neck, head, close-cropped hair and profile
    line([[0,-143],[1,-130]],'#a97050',9);ellipse(0,-154,14,17,'#b77e5b');
    ctx.beginPath();ctx.ellipse(1,-162,14,10,-.2,Math.PI,Math.PI*2);ctx.fillStyle='#171b1b';ctx.fill();
    ellipse(8,-153,1.4,1.4,'#17120f');line([[12,-150],[16,-149]],'#75482f',1.3);
    // jersey number
    ctx.fillStyle='#f3f7e7';ctx.font='800 14px Arial';ctx.textAlign='center';ctx.fillText('9',0,-91);
    ctx.restore();
  }
  function drawBall(x,y,r,rotation=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
    const sh=ctx.createRadialGradient(-r*.28,-r*.35,r*.12,0,0,r);sh.addColorStop(0,'#ffffff');sh.addColorStop(.72,'#e8e9df');sh.addColorStop(1,'#8b938e');
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=sh;ctx.fill();ctx.strokeStyle='#242a28';ctx.lineWidth=Math.max(1,r*.09);ctx.stroke();
    ctx.fillStyle='#202726';
    // classic pentagon panel pattern
    ctx.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;const px=Math.cos(a)*r*.33,py=Math.sin(a)*r*.33;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fill();
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(a)*r*.79,Math.sin(a)*r*.79,r*.15,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  function drawAim() {
    const x=aim.x,y=aim.y;
    ctx.save();ctx.strokeStyle='#e6ffb5';ctx.lineWidth=2;ctx.shadowColor='#d5ff45';ctx.shadowBlur=11;
    ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x-21,y);ctx.lineTo(x-8,y);ctx.moveTo(x+8,y);ctx.lineTo(x+21,y);ctx.moveTo(x,y-21);ctx.lineTo(x,y-8);ctx.moveTo(x,y+8);ctx.lineTo(x,y+21);ctx.stroke();
    ctx.fillStyle='#d5ff45';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawScene(now) {
    ctx.clearRect(0,0,W,H);drawStadium(now);drawGoal();
    // Keeper rendered in goal plane, scale smaller than the shooter
    drawKeeper(keeper.x, keeper.y, !!flight);
    drawPlayer(now);
    if(flight){
      const f=flight.p,e=1-Math.pow(1-f,2.4), bx=ballStart.x+(flight.x-ballStart.x)*e+Math.sin(f*Math.PI)*flight.curve;
      const by=ballStart.y+(flight.y-ballStart.y)*e-Math.sin(f*Math.PI)*flight.lift;
      const radius=19*(1-e)+4.2*e;
      ellipse(bx+7,by+radius*.7,radius*.91,radius*.24,'#07130c70');drawBall(bx,by,radius,f*17);
    } else {
      ellipse(ballStart.x+6,ballStart.y+15,20,5,'#07130c70');drawBall(ballStart.x,ballStart.y,19,now*.0003);
      if(active)drawAim();
    }
    // warm vignette and fine cinematic grain
    const vignette=ctx.createRadialGradient(640,390,330,640,390,790);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#02080675');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
  }
  function frame(now){
    if(flight){
      flight.p=clamp((now-flight.start)/flight.duration,0,1);
      keeper.blend=clamp((now-flight.start)/550,0,1);
      keeper.x=640+(keeper.diveX-640)*(1-Math.pow(1-keeper.blend,3));keeper.y=432+(keeper.diveY-432)*keeper.blend;
      if(flight.p>=1)finishShot();
    }
    drawScene(now);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function beep(freq=440,duration=.13,type='sine',volume=.045){
    if(muted)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();
      const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
    }catch(_){}}
  function announce(text,kind){const box=$('#toast');box.textContent=text;box.className=`toast show ${kind}`;clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),1350)}
  function updatePower(){const p=Number(power.value);$('#powerReadout').textContent=`${p}%`;power.style.background=`linear-gradient(90deg,#d5ff45 0 ${p}%,#ffffff36 ${p}%)`}
  power.addEventListener('input',updatePower);updatePower();
  function startGame(){active=true;attempts=0;goals=0;$('#goals').textContent='0';$('#attempts').textContent='0';$('#intro').classList.remove('final');$('.intro-kicker').textContent='The biggest stage';$('.intro-title').innerHTML='Own the<span>moment.</span>';$('.intro-desc').textContent='The stadium is holding its breath. Pick your spot, find the perfect power, and send the keeper the wrong way. Five shots to make history.';$('#start').innerHTML='Take the pitch <span>→</span>';$('.record').innerHTML='World final <strong>· 5 kicks · one champion</strong>';$('#intro').classList.add('hidden');$('#roundTitle').innerHTML='FINAL <span>STRIKE</span>';$('#roundSub').textContent='One kick. Make it count.';$('#hintLabel').textContent='Pick your corner';$('#hintText').innerHTML='Tap anywhere in the goal to aim. Set your power, then <b>take the shot.</b>';$('#kick').disabled=false;aim={x:706,y:355};keeper={x:640,y:432,diveX:640,diveY:432,blend:0}}
  $('#start').addEventListener('click',startGame);
  $('#kick').addEventListener('click',shoot);
  $('#sound').addEventListener('click',()=>{muted=!muted;$('#sound').textContent=muted?'◌':'♫';$('#sound').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');if(!muted)beep(620,.07)});
  function pointerPosition(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
  canvas.addEventListener('pointerdown',e=>{if(!active||flight)return;const p=pointerPosition(e);if(p.x>goal.l-18&&p.x<goal.r+18&&p.y>goal.t-18&&p.y<goal.b+15){aim={x:clamp(p.x,goal.l+9,goal.r-9),y:clamp(p.y,goal.t+9,goal.b-8)};beep(580,.035,'sine',.018)}});
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&active){e.preventDefault();shoot()}if(e.code==='Enter'&&!active)startGame()});
  function shoot(){
    if(!active||flight||attempts>=5)return;
    attempts++;$('#attempts').textContent=String(attempts);$('#kick').disabled=true;$('#hintLabel').textContent='The shot is away';$('#hintText').textContent='Can the keeper get there in time?';
    const p=Number(power.value)/100, onTarget=aim.x>=goal.l&&aim.x<=goal.r&&aim.y>=goal.t&&aim.y<=goal.b;
    const direction=Math.sign(aim.x-640)|| (Math.random()<.5?-1:1);
    const keeperGuess=(aim.x>590&&aim.x<690)
      ? (Math.random()<.68?0:(Math.random()<.5?-1:1))
      : (Math.random()<.69?direction:-direction);
    // The keeper holds the middle on central shots and anticipates corners; high corners are toughest to reach.
    const diveX=640+keeperGuess*rand(105,155), diveY=clamp(aim.y+42,365,442);
    const keeperNear=Math.hypot(aim.x-diveX,aim.y-diveY)<(p>.87?47:59);
    const highCorner=(aim.y<342&&(aim.x<535||aim.x>745));
    const saved=onTarget&&!highCorner&&keeperNear&&Math.random()<(p>.88?.48:.76);
    const miss=!onTarget;
    flight={start:performance.now(),duration:clamp(1350-(p*.55)*350,800,1280),x:aim.x,y:aim.y,curve:rand(-24,24),lift:clamp((ballStart.y-aim.y)*.16,24,73),p:0, result:miss?'MISS':saved?'SAVED':'GOAL'};
    keeper.diveX=diveX;keeper.diveY=diveY;beep(125,.2,'triangle',.085);
  }
  function finishShot(){
    const outcome=flight.result;flight=null;keeper.blend=0;
    if(outcome==='GOAL'){goals++;$('#goals').textContent=String(goals);announce('GOAL!','goal');beep(760,.18,'triangle',.055);setTimeout(()=>beep(940,.28,'triangle',.045),100)}
    else if(outcome==='SAVED'){announce('SAVED!','saved');beep(220,.24,'sawtooth',.035)}
    else {announce('WIDE!','miss');beep(180,.2,'triangle',.035)}
    if(attempts>=5){setTimeout(endGame,1000)}else{
      $('#kick').disabled=false;$('#hintLabel').textContent='Your next chance';$('#hintText').innerHTML='Pick a new corner—or keep the same one—and <b>take the shot.</b>';
      $('#roundSub').textContent=`${5-attempts} ${5-attempts===1?'shot':'shots'} remaining · keep your nerve`;
    }
  }
  function endGame(){
    active=false;$('#intro').classList.remove('hidden');$('#intro').classList.add('final');
    const title=goals>=4?'LEGENDARY<span>FINISH.</span>':goals>=3?'A WINNER<span>IS YOU.</span>':'THE CROWD<span>WANTS MORE.</span>';
    $('.intro-kicker').textContent='Full time · final score';$('.intro-title').innerHTML=title;$('.intro-desc').textContent=`You scored ${goals} ${goals===1?'goal':'goals'} from 5 penalties. The stadium will remember every one.`;$('#start').innerHTML='Play again <span>→</span>';$('.record').innerHTML=`FINAL SCORE <strong>${goals} / 5 GOALS</strong>`;$('#kick').disabled=true;
  }
})();
