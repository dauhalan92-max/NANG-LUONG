const $=id=>document.getElementById(id), buttons=[...document.querySelectorAll('.answer')], targets=[...document.querySelectorAll('.target')], names=['☀️ Vương quốc ánh sáng','🎵 Thế giới âm thanh','🌡️ Vùng đất nóng – lạnh'], poses=['Hai tay chữ O','Giơ tay phải','Hai tay chữ V','Chống nạnh hai tay'];
let bank=[],list=[],index=0,score=0,locked=false,mode='pose',stream=null,model=null,session=0,ready=false,candidate=-1,since=0,lastVideo=-1,earned=new Set(),wins={}, audio;
const video=$('video'),canvas=$('canvas'),ctx=canvas.getContext('2d');
try{const r=await fetch('./questions.json');if(!r.ok)throw Error();bank=await r.json()}catch{$('loading').textContent='Không tải được câu hỏi. Hãy mở trang qua GitHub Pages hoặc máy chủ HTTP.'}
function show(id){for(const n of ['setup','game','end'])$(n).classList.toggle('hidden',n!==id)}
function resetHold(){candidate=-1;since=0;$('fill').style.width='0%';buttons.forEach(b=>b.classList.remove('active'));targets.forEach(t=>t.classList.remove('hit'))}
let autoTimer=null;
function cancelAdvance(){clearInterval(autoTimer);autoTimer=null;}
function scheduleAdvance(ok){cancelAdvance();let remaining=ok?3:5;const current=index;const tick=()=>{$('status').textContent=`Tự chuyển câu sau ${remaining} giây — hạ tay và chuẩn bị!`;};tick();autoTimer=setInterval(()=>{if(!locked||index!==current||$('game').classList.contains('hidden')){cancelAdvance();return;}if(--remaining<=0){cancelAdvance();$('next').onclick();}else tick();},1000);}
function drawQuestion(){cancelAdvance();locked=false;ready=false;resetHold();const {q,g}=list[index];$('round').textContent='Tổ '+team+' · '+names[g];$('progress').textContent=`Câu ${index+1}/${list.length}`;$('score').textContent=`⭐ ${score} điểm`;$('crystals').textContent=[0,1,2].map(i=>earned.has(i)?'💎':'◇').join('  ');$('question').textContent=q[0];$('feedback').textContent='';$('next').disabled=true;$('skip').disabled=false;buttons.forEach(b=>{let i=+b.dataset.i;b.classList.remove('good','bad');b.disabled=false;b.replaceChildren();let title=document.createElement('b');title.textContent='ABCD'[i];let label=document.createElement('span');label.textContent=q[1][i];let small=document.createElement('small');small.textContent=mode==='pose'?poses[i]:mode==='touch'?'Chạm ô '+'ABCD'[i]:'Phím '+'ABCD'[i];if(mode==='pose'){let words=document.createElement('div');words.className='words';words.append(title,label);let img=document.createElement('img');img.className='pose-img';img.src=`pose-${i}.png`;img.alt=poses[i];b.append(words,img)}else b.append(title,label,small)});$('status').textContent=mode==='mouse'?'Chọn đáp án bằng chuột hoặc phím A–D.':'Hạ tay về tư thế nghỉ trước khi chọn.';targets.forEach(t=>t.classList.toggle('on',mode==='touch'&&!!stream))}
function beep(ok){try{audio??=new AudioContext();audio.resume();[0,1].forEach((j)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+j*.13;o.frequency.value=ok?660+j*220:240-j*60;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.18)})}catch{}}
function answer(i){if(locked||!list[index])return;locked=true;resetHold();const {q,g}=list[index],ok=i===q[2];if(ok){celebrate();score+=10;wins[g]=(wins[g]||0)+1}if(!list[index+1]||list[index+1].g!==g){if(wins[g]===list.filter(x=>x.g===g).length)earned.add(g)}buttons.forEach(b=>{let n=+b.dataset.i;b.disabled=true;if(n===q[2])b.classList.add('good');else if(n===i)b.classList.add('bad')});$('score').textContent=`⭐ ${score} điểm`;$('crystals').textContent=[0,1,2].map(n=>earned.has(n)?'💎':'◇').join('  ');$('feedback').textContent=(ok?'🎉 Chính xác! +10 điểm. ':i<0?'Đã bỏ qua. ':'Chưa chính xác! ')+'Đáp án đúng: '+ 'ABCD'[q[2]]+'. '+q[1][q[2]]+'. '+q[3];$('next').disabled=false;$('skip').disabled=true;beep(ok);scheduleAdvance(ok)}
function stopCamera(){session++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;ctx.clearRect(0,0,canvas.width,canvas.height);$('placeholder').textContent='Camera chưa bật';$('placeholder').classList.remove('hidden');$('camera').textContent='Bật camera';targets.forEach(t=>t.classList.remove('on'))}
// Xáo trộn mỗi lượt, không thay đổi ngân hàng câu hỏi hoặc tư thế A–D.
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const historyKey='energy-quiz-last-order-v1';
let previous={};try{previous=JSON.parse(localStorage.getItem(historyKey)||'{}')||{}}catch{}
function newRound(g,n){
 const source=bank.slice(g*8,g*8+8).map((q,i)=>({q,id:g*8+i}));
 let order=shuffle(source), last=previous['round'+g];
 if(order.length>1&&order[0].id===last)order.push(order.shift());
 // Giữ cùng nhóm câu hỏi khi chọn ít hơn 8 câu để các lượt công bằng.
 const chosen=order.filter(x=>x.id<g*8+n);
 if(chosen.length>1&&chosen[0].id===last)chosen.push(chosen.shift());
 if(chosen.length)previous['round'+g]=chosen[0].id;
 const result=chosen.map(({q,id})=>{
  const opts=shuffle(q[1].map((text,i)=>({text,i})));
  let correct=opts.findIndex(x=>x.i===q[2]);
  if(correct===previous['q'+id]){const j=(correct+1+Math.floor(Math.random()*3))%4;[opts[correct],opts[j]]=[opts[j],opts[correct]];correct=j}
  previous['q'+id]=correct;
  return {g,q:[q[0],opts.map(x=>x.text),correct,q[3]]};
 });
 try{localStorage.setItem(historyKey,JSON.stringify(previous))}catch{}
 return result;
}
const storageKey='energy-quiz-teams-v1';
let team=1, tournament={results:{},last:{},config:null};
try{let saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved&&saved.results&&saved.last)tournament=saved}catch{}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(tournament))}catch{}}
function refreshTeams(){let done=Object.keys(tournament.results);$('teamstate').textContent='Đã hoàn thành: '+done.length+'/3 tổ. '+(done.length===3?'Đặt lại kết quả để mở lượt thi mới.':'Chọn tổ chưa chơi.');for(let o of $('team').options)o.disabled=done.includes(o.value);let next=[1,2,3].find(n=>!done.includes(String(n)));if(next)$('team').value=String(next);$('start').disabled=done.length===3;let c=tournament.config;if(c){$('topic').value=c.topic;$('count').value=c.count}$('topic').disabled=!!c;$('count').disabled=!!c; $('mode').disabled=!!c&&!!c.mode;if(c?.mode)$('mode').value=c.mode;renderRanking($('setupRanking'))}
function renderRanking(root){let rows=Object.entries(tournament.results);root.replaceChildren();if(rows.length<3){root.textContent='Đã hoàn thành '+rows.length+'/3 tổ. Bảng xếp hạng sẽ hiện khi cả 3 tổ hoàn thành.';return}let title=document.createElement('h2');title.textContent='🏆 BẢNG VÀNG THI ĐUA';root.append(title);rows.sort((a,b)=>b[1].score-a[1].score);rows.forEach(([id,r])=>{let rank=rows.findIndex(x=>x[1].score===r.score)+1;let p=document.createElement('p');p.textContent=`Hạng ${rank} · Tổ ${id} — ${r.score}/${r.max} điểm`;root.append(p)})}
function finishTeam(){tournament.results[team]={score,max:list.length*10};persist();renderRanking($('ranking'))}
$('resetTeams').onclick=()=>{if(confirm('Xóa kết quả của cả 3 tổ và bắt đầu cuộc thi mới?')){tournament={results:{},last:{},config:null};persist();refreshTeams()}};
refreshTeams();
$('start').onclick=()=>{if(!bank.length)return;team=+$('team').value;if(tournament.results[team])return;const config=tournament.config??={topic:$('topic').value,count:$('count').value,mode:$('mode').value};mode=config.mode||$('mode').value;let selected=config.topic==='all'?[0,1,2]:[+config.topic],n=+config.count;persist();list=selected.flatMap(g=>newRound(g,n));index=score=0;earned.clear();wins={};show('game');drawQuestion();if(mode!=='mouse')startCamera()};
$('next').onclick=()=>{cancelAdvance();if(!locked)return;if(++index<list.length)drawQuestion();else{stopCamera();show('end');$('result').textContent=`Tổ ${team} đạt ${score}/${list.length*10} điểm · ${earned.size} tinh thể hoàn hảo. Chúc mừng nhà khoa học nhí!`;finishTeam()}};
$('skip').onclick=()=>answer(-1);buttons.forEach(b=>b.onclick=()=>answer(+b.dataset.i));document.addEventListener('keydown',e=>{if($('game').classList.contains('hidden')||e.repeat)return;let i='abcd'.indexOf(e.key.toLowerCase());if(e.key.length===1&&i>=0)answer(i)});$('home').onclick=$('again').onclick=()=>{cancelAdvance();stopCamera();list=[];index=score=0;locked=false;ready=false;earned.clear();wins={};resetHold();show('setup');refreshTeams()};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('status').textContent='Trình duyệt không hỗ trợ toàn màn hình.'}};$('camera').onclick=()=>{if(stream){stopCamera();resetHold();$('status').textContent='Camera đã tắt. Có thể dùng chuột.'}else{if(mode==='mouse')mode='pose';startCamera()}};
async function startCamera(){let token=++session;$('camera').disabled=true;$('status').textContent='Đang mở camera và tải AI…';try{let s=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});if(token!==session){s.getTracks().forEach(t=>t.stop());return}stream=s;video.srcObject=s;await video.play();if(token!==session)return;$('placeholder').classList.add('hidden');$('camera').textContent='Tắt camera';$('status').textContent='Camera đã mở. Đang tải AI…';if(!model){const {FilesetResolver,PoseLandmarker}=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs');const files=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm');model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1})}if(token!==session)return;$('placeholder').classList.add('hidden');$('camera').textContent='Tắt camera';targets.forEach(t=>t.classList.toggle('on',mode==='touch'));lastVideo=-1;ready=false;requestAnimationFrame(t=>loop(t,token))}catch(e){if(token===session){console.error('Camera/AI:',e);if(stream){$('placeholder').classList.add('hidden');$('camera').textContent='Tắt camera';$('status').textContent='Camera đã mở nhưng AI gặp lỗi: '+(e?.message||String(e))+'. Tắt rồi bật camera để thử lại.'}else{stopCamera();$('status').textContent='Không mở được camera: '+(e?.message||String(e))}}}finally{$('camera').disabled=false}}
const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28]];function visible(p){return p&&(p.visibility??1)>.55}function pose(p){
 if(![11,12,13,14,15,16].every(i=>visible(p[i])))return -2;
 const l=p[11],r=p[12],le=p[13],re=p[14],a=p[15],b=p[16],head=p[0];
 const aspect=(video.videoWidth||640)/(video.videoHeight||480), dx=(u,v)=>(u.x-v.x)*aspect, dist=(u,v)=>Math.hypot(dx(u,v),u.y-v.y), w=Math.max(.05,dist(l,r));
 const up=(h,s)=>h.y<s.y-w*.45, down=(h,s)=>h.y>s.y+w*.38;
 const above=visible(head)&&a.y<head.y-w*.12&&b.y<head.y-w*.12;
 if(up(a,l)&&up(b,r)){
  if(above&&dist(a,b)<w*.75)return 0;
  if(Math.abs(dx(a,b))>w*1.15)return 2;
  return -2;
 }
 if(up(b,r)&&down(a,l))return 1;
 if(down(a,l)&&down(b,r)){
  if([23,24].every(i=>visible(p[i]))){const lh=p[23],rh=p[24];const center=(l.x+r.x)/2;
   const outward=(e,h)=>Math.abs(e.x-center)>Math.abs(h.x-center)+w*.10/aspect;
   if(dist(a,lh)<w*.65&&dist(b,rh)<w*.65&&outward(le,a)&&outward(re,b))return 3;
  }
  if(Math.abs(dx(a,le))<w*.35&&Math.abs(dx(b,re))<w*.35)return -1;
 }
 return -2;
}
function celebrate(){let root=document.createElement('div');root.className='confetti';for(let i=0;i<32;i++){let el=document.createElement('i');el.style.setProperty('--x',`${Math.random()*100}%`);el.style.setProperty('--delay',`${Math.random()*.4}s`);el.style.background=['#ffe16b','#52e6ff','#ff78b4','#64ffb4'][i%4];root.append(el)}document.body.append(root);setTimeout(()=>root.remove(),1800)}
function touch(p){if(!visible(p[15])&&!visible(p[16]))return -2;let rect=$('cam').getBoundingClientRect(),w=video.videoWidth,h=video.videoHeight,scale=Math.min(rect.width/w,rect.height/h),hits=new Set();for(let j of [15,16]){if(!visible(p[j]))continue;let x=rect.left+(rect.width-w*scale)/2+(1-p[j].x)*w*scale,y=rect.top+(rect.height-h*scale)/2+p[j].y*h*scale;targets.forEach((t,i)=>{let r=t.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)hits.add(i)})}return hits.size===1?[...hits][0]:hits.size===0?-1:-2}
function loop(t,token){if(token!==session||!stream)return;try{if(video.readyState>=2&&video.currentTime!==lastVideo){lastVideo=video.currentTime;let result=model.detectForVideo(video,t),p=result.landmarks?.[0];canvas.width=video.videoWidth;canvas.height=video.videoHeight;ctx.clearRect(0,0,canvas.width,canvas.height);if(p){ctx.strokeStyle='#65ffd0';ctx.lineWidth=3;for(let [a,b] of links){if(!visible(p[a])||!visible(p[b]))continue;ctx.beginPath();ctx.moveTo(p[a].x*canvas.width,p[a].y*canvas.height);ctx.lineTo(p[b].x*canvas.width,p[b].y*canvas.height);ctx.stroke()}ctx.fillStyle='#ffe179';for(let k of p){if(!visible(k))continue;ctx.beginPath();ctx.arc(k.x*canvas.width,k.y*canvas.height,3,0,Math.PI*2);ctx.fill()} }if(!locked){let n=p?(mode==='touch'?touch(p):pose(p)):-2;if(n===-1)ready=true;if(!ready||n<0){resetHold();$('status').textContent=n===-2?'Đưa hai tay vào khung hình, chọn một tư thế rõ ràng.':ready?'Sẵn sàng! Chọn đáp án.':'Hạ tay để bắt đầu.'}else{if(candidate!==n){resetHold();candidate=n;since=t}let elapsed=t-since;$('fill').style.width=Math.min(100,elapsed/15)+'%';buttons.find(b=>+b.dataset.i===n)?.classList.add('active');targets[n].classList.add('hit');$('status').textContent='Đang chọn '+ 'ABCD'[n]+' — giữ nguyên…';if(elapsed>=1500)answer(n)}}}}catch(e){console.error('AI:',e);resetHold();model=null;$('status').textContent='AI gặp lỗi: '+(e?.message||String(e))+'. Tắt rồi bật camera để thử lại.';return}requestAnimationFrame(v=>loop(v,token))}
window.addEventListener('pagehide',()=>{cancelAdvance();stopCamera()});
