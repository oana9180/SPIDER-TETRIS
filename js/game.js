(() => {
'use strict';

const canvas=document.getElementById('board'),ctx=canvas.getContext('2d');
const nextCanvas=document.getElementById('next'),nctx=nextCanvas.getContext('2d');
const COLS=10,ROWS=20,SIZE=30;
const board=Array.from({length:ROWS},()=>Array(COLS).fill(0));
const COLORS=['#ef173b','#1769e0','#0a0d16','#f5f7ff','#e52b4a','#2c83ff','#9ba7bd'];
const PIECES=[
 [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[0,1,1],[1,1,0]],
 [[1,1,0],[0,1,1]], [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]]
];

let current=null,nextPiece=null,score=0,lines=0,level=1,highScore=Number(localStorage.getItem('spiderTetrisHigh')||0);
let running=false,paused=false,gameEnded=false,dropCounter=0,lastTime=0,timer=120,timeLeft=120;
let dropInterval=800,raf=0,effects=true,soundOn=true,difficulty='normal',dragStartX=null;

const $=id=>document.getElementById(id);
$('highScore').textContent=highScore;

function resizeCanvas(){
  const rect=canvas.getBoundingClientRect();
  const dpr=Math.max(1,Math.min(2,window.devicePixelRatio||1));
  canvas.width=COLS*SIZE*dpr;canvas.height=ROWS*SIZE*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  draw();
}
window.addEventListener('resize',resizeCanvas);

function clone(m){return m.map(r=>r.slice())}
function randomPiece(){
  const id=Math.floor(Math.random()*PIECES.length);
  return {matrix:clone(PIECES[id]),x:Math.floor((COLS-PIECES[id][0].length)/2),y:0,color:id+1};
}
function rotate(m,dir){
  const res=m[0].map((_,i)=>m.map(row=>row[i]));
  if(dir>0)res.forEach(r=>r.reverse());else res.reverse();return res;
}
function collide(p,dx=0,dy=0,m=p.matrix){
  for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]){
    const nx=p.x+x+dx,ny=p.y+y+dy;
    if(nx<0||nx>=COLS||ny>=ROWS||(ny>=0&&board[ny][nx]))return true;
  }return false;
}
function merge(){
  current.matrix.forEach((row,y)=>row.forEach((v,x)=>{
    if(v&&current.y+y>=0)board[current.y+y][current.x+x]=current.color;
  }));
}
function clearLines(){
  let count=0;
  outer:for(let y=ROWS-1;y>=0;y--){
    for(let x=0;x<COLS;x++)if(!board[y][x])continue outer;
    board.splice(y,1);board.unshift(Array(COLS).fill(0));count++;y++;
  }
  if(count){
    const points=[0,100,300,500,800][count]||1000;
    score+=points*level;lines+=count;level=Math.floor(lines/10)+1;
    dropInterval=Math.max(80,800-(level-1)*55);
    showCombo(count===4?'AMAZING!':count===3?'AWESOME!':count===2?'GREAT!':'NICE!');
    beep(180+count*80,.12);
  }
}
function spawnPiece(){
  current=nextPiece||randomPiece();nextPiece=randomPiece();drawNext();
  if(collide(current))endGame();
}
function move(dx){
  if(!running||paused||gameEnded)return;
  if(!collide(current,dx,0)){current.x+=dx;beep(90,.025)}
}
function softDrop(){
  if(!running||paused||gameEnded)return;
  if(!collide(current,0,1)){current.y++;score+=1}else lockPiece();
  dropCounter=0;updateHUD();
}
function hardDrop(){
  if(!running||paused||gameEnded)return;
  let d=0;while(!collide(current,0,1)){current.y++;d++}
  score+=d*2;lockPiece();beep(240,.07);
}
function rotatePiece(dir=1){
  if(!running||paused||gameEnded)return;
  const old=current.matrix;const rotated=rotate(old,dir);const oldX=current.x;
  const kicks=[0,-1,1,-2,2];
  for(const k of kicks){current.matrix=rotated;current.x=oldX+k;if(!collide(current)){beep(130,.04);return}}
  current.matrix=old;current.x=oldX;
}
function lockPiece(){
  merge();clearLines();spawnPiece();updateHUD();
}
function drawCell(c,x,y,color,size=SIZE){
  c.fillStyle=COLORS[color-1]||'#fff';c.fillRect(x*size,y*size,size-1,size-1);
  c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.strokeRect(x*size+1,y*size+1,size-3,size-3);
  if(color===1||color===2||color===4){c.shadowColor=COLORS[color-1];c.shadowBlur=7;c.strokeStyle='rgba(255,255,255,.35)';c.strokeRect(x*size+3,y*size+3,size-7,size-7);c.shadowBlur=0}
}
function drawGrid(){
  ctx.fillStyle='#070a13';ctx.fillRect(0,0,COLS*SIZE,ROWS*SIZE);
  ctx.strokeStyle='rgba(255,255,255,.045)';ctx.lineWidth=1;
  for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*SIZE,0);ctx.lineTo(x*SIZE,ROWS*SIZE);ctx.stroke()}
  for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*SIZE);ctx.lineTo(COLS*SIZE,y*SIZE);ctx.stroke()}
  ctx.strokeStyle='rgba(229,9,47,.08)';ctx.beginPath();ctx.arc(150,300,210,0,Math.PI*2);ctx.stroke();
}
function draw(){
  drawGrid();
  board.forEach((row,y)=>row.forEach((v,x)=>v&&drawCell(ctx,x,y,v)));
  if(current)current.matrix.forEach((row,y)=>row.forEach((v,x)=>v&&drawCell(ctx,current.x+x,current.y+y,current.color)));
}
function drawNext(){
  nctx.clearRect(0,0,130,100);nctx.fillStyle='#070a13';nctx.fillRect(0,0,130,100);
  if(!nextPiece)return;
  const m=nextPiece.matrix,s=22,ox=(130-m[0].length*s)/2,oy=(100-m.length*s)/2;
  m.forEach((row,y)=>row.forEach((v,x)=>v&&drawCell(nctx,x+s?0:0,0,1)));
  m.forEach((row,y)=>row.forEach((v,x)=>{
    if(v){nctx.fillStyle=COLORS[nextPiece.color-1];nctx.fillRect(ox+x*s,oy+y*s,s-2,s-2);nctx.strokeStyle='rgba(255,255,255,.3)';nctx.strokeRect(ox+x*s+1,oy+y*s+1,s-4,s-4)}
  }));
}
function updateHUD(){
  $('score').textContent=score.toLocaleString();$('highScore').textContent=Math.max(highScore,score).toLocaleString();
  $('level').textContent=level;$('lines').textContent=lines;
  $('difficultyLabel').textContent=difficulty.toUpperCase();
  $('timerLabel').textContent=formatTime(timeLeft);
}
function formatTime(s){s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function showCombo(text){
  if(!effects)return;
  const el=$('combo');el.textContent=text;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
}
function toast(text){
  const el=$('toast');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),850);
}
function setStatus(text,on=true){$('statusText').textContent=text;$('statusDot').style.background=on?'#4cff82':'#ff3152';$('statusDot').style.boxShadow=on?'0 0 12px #4cff82':'0 0 12px #ff3152'}
function resetBoard(){board.forEach(r=>r.fill(0))}
function startGame(){
  cancelAnimationFrame(raf);resetBoard();score=0;lines=0;level=1;timeLeft=timer;dropCounter=0;dropInterval={easy:950,normal:800,hard:600}[difficulty];
  gameEnded=false;paused=false;running=true;nextPiece=randomPiece();spawnPiece();$('gameOver').classList.remove('show');setStatus('SWINGING INTO ACTION');lastTime=performance.now();updateHUD();loop(lastTime);beep(320,.1)
}
function pauseGame(){
  if(!running||gameEnded)return;paused=!paused;setStatus(paused?'PAUSED':'SWINGING INTO ACTION',!paused);$('pauseBtn').textContent=paused?'RESUME':'PAUSE';
  if(!paused){lastTime=performance.now();loop(lastTime)}
}
function endGame(){
  running=false;gameEnded=true;
  if(score>highScore){highScore=score;localStorage.setItem('spiderTetrisHigh',highScore);toast('NEW HIGH SCORE!')}
  $('finalScore').textContent=score.toLocaleString();$('finalLevel').textContent=level;$('finalLines').textContent=lines;
  $('gameOver').classList.add('show');setStatus('GAME OVER',false);beep(70,.35);updateHUD()
}
function tick(dt){
  dropCounter+=dt;
  if(dropCounter>dropInterval)softDrop();
  timeLeft-=dt/1000;
  if(timeLeft<=0){timeLeft=0;updateHUD();endGame()}
  updateHUD();
}
function loop(time){
  if(!running||paused||gameEnded)return;
  const dt=Math.min(100,time-lastTime);lastTime=time;tick(dt);draw();raf=requestAnimationFrame(loop)
}
function beep(freq,duration){
  if(!soundOn)return;
  try{const A=window.AudioContext||window.webkitAudioContext;if(!window._audio)window._audio=new A();const a=window._audio,o=a.createOscillator(),g=a.createGain();o.frequency.value=freq;o.type='square';g.gain.setValueAtTime(.025,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+duration);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+duration)}catch(e){}
}
$('startBtn').onclick=startGame;$('playAgain').onclick=startGame;$('restartBtn').onclick=startGame;$('pauseBtn').onclick=pauseGame;
$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent=soundOn?'🔊 SOUND ON':'🔇 SOUND OFF';if(soundOn)beep(300,.08)}
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['arrowleft','arrowright','arrowdown',' ','z','x'].includes(k)||e.code==='Space')e.preventDefault();
  if(k==='arrowleft')move(-1);else if(k==='arrowright')move(1);else if(k==='arrowdown')softDrop();
  else if(k==='z')rotatePiece(-1);else if(k==='x')rotatePiece(1);else if(e.code==='Space')hardDrop();
  else if(k==='p')pauseGame();else if(k==='r')startGame();
});
document.querySelectorAll('[data-action]').forEach(btn=>{
  const action=btn.dataset.action;
  const run=()=>({left:()=>move(-1),right:()=>move(1),down:softDrop,rotate:()=>rotatePiece(1),drop:hardDrop}[action]());
  btn.addEventListener('click',run);btn.addEventListener('touchstart',e=>{e.preventDefault();run()},{passive:false});
});
canvas.addEventListener('pointerdown',e=>{dragStartX=e.clientX});
canvas.addEventListener('pointerup',e=>{
  if(dragStartX===null)return;const dx=e.clientX-dragStartX;
  if(Math.abs(dx)>18)move(dx>0?1:-1);else rotatePiece(1);dragStartX=null;
});
$('difficulty').onchange=e=>{difficulty=e.target.value};
$('saveSettings').onclick=()=>{
  timer=Math.max(30,Math.min(600,Number($('timeSetting').value)||120));timeLeft=timer;
  difficulty=$('difficulty').value;effects=$('effects').checked;
  const theme=$('theme').value,root=document.documentElement;
  if(theme==='night'){root.style.setProperty('--red','#d91e3f');root.style.setProperty('--blue','#183b7a')}
  else if(theme==='white'){root.style.setProperty('--red','#d8203f');root.style.setProperty('--blue','#e9eef8')}
  else{root.style.setProperty('--red','#e5092f');root.style.setProperty('--blue','#1261d8')}
  updateHUD();toast('SETTINGS SAVED');
};
resizeCanvas();drawNext();updateHUD();
})();
