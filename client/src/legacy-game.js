export function initializeLegacyGame(){

/* ===== LEVELS: add photo URLs (or local "img/x.jpg"). Use PORTRAIT photos (2:3). Nature + Food are mixed automatically. Check licences before publishing. ===== */
const U=id=>`https://images.unsplash.com/${id}?w=1200&h=1800&fit=crop&q=85`;
const PHOTOS=[
 U("photo-1506744038136-46273834b3fb"),U("photo-1504674900247-0877df9cc836"),
 U("photo-1470071459604-3b5ec3a7fe05"),U("photo-1493770348161-369560ae357d"),
 U("photo-1507525428034-b723cf961d3e"),U("photo-1565299624946-b28f40a0ae38"),
 U("photo-1501785888041-af3ef285b470"),U("photo-1495474472287-4d71bcdd2085")
];
const gridFor=l=>Math.min(6,3+Math.floor(l/2));
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);

/* ===== save ===== */
const KEY="rpbp_v3",DS={sound:true,vib:true,dark:true,cb:false,cong:true};
let D={lv:0,timer:180,hints:3,played:[],S:{...DS}};
try{const x=JSON.parse(localStorage.getItem(KEY));if(x){Object.assign(D,x);D.S={...DS,...x.S}}}catch(e){}
const S=D.S;let cloudSaveWarned=false;const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){};fetch(`/api/progress/${encodeURIComponent(localStorage.getItem("rpbp_profile"))}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(D)}).then(r=>{if(!r.ok)throw new Error("Cloud save failed")}).catch(()=>{if(!cloudSaveWarned){cloudSaveWarned=true;toast("Cloud sync unavailable; saved on this device")}})};
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const markPlayed=()=>{const t=ymd(new Date());if(!D.played.includes(t)){D.played.push(t);persist()}};
function toast(m){const t=$("#toast");t.textContent=m;t.style.display="block";clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display="none",1300)}

/* ===== audio / haptics ===== */
let ac;
function unlock(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=="running")ac.resume()}catch(e){}}
["pointerdown","touchstart","touchend","click","keydown"].forEach(ev=>addEventListener(ev,unlock,{passive:true}));
function tone(f,d=.15,v=.3,type="sine"){unlock();if(!ac)return;const go=()=>{try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02)}catch(e){}};ac.state==="running"?go():ac.resume().then(go).catch(()=>{})}
const beep=(f,d,v)=>{if(S.sound)tone(f,d,v)},vib=m=>{if(S.vib&&navigator.vibrate)try{navigator.vibrate(m)}catch(e){}};

/* ===== screens ===== */
function show(id){$$(".scr").forEach(s=>s.classList.toggle("on",s.id===id));if(id==="s2")home();if(id==="s3")startLevel()}
let p=0;const sp=setInterval(()=>{p+=2;$("#pfill").style.width=p+"%";if(p>=100){clearInterval(sp);show("s2")}},40);
function home(){const k=D.lv%8;$("#lvbtn").textContent="Level "+(D.lv+1);$("#pf").style.width=k/8*100+"%";$("#pt").textContent=k+"/8"}
$("#lvbtn").onclick=()=>show("s3");

/* ===== game ===== */
const board=$("#board");let n,bw,bh,occ,pcs,locked,gid,endAt,tick,imgUrl,gameOn=false,drag=null,boardReady=false;
function fit(){const w=$("#wrap");bw=Math.floor(Math.min(w.clientWidth*.98,(w.clientHeight-16)*2/3,450));bh=Math.floor(bw*1.5);board.style.width=bw+"px";board.style.height=bh+"px"}
addEventListener("resize",()=>{if(pcs){fit();layoutAll()}});
function startLevel(){
  clearInterval(tick);gameOn=false;boardReady=false;$("#msg").classList.remove("show");$("#start").classList.add("show");
  board.classList.remove("done");board.innerHTML="";n=gridFor(D.lv);imgUrl=PHOTOS[D.lv%PHOTOS.length];fit();ui();info();
  const pr=new Image();pr.onerror=()=>{imgUrl=fallback();build(false)};pr.onload=()=>build(false);pr.src=imgUrl;
}
function fallback(){/* offline/preview image: a distinct painted scene per level (used only if the photo URL fails) */
  const c=document.createElement("canvas");c.width=600;c.height=900;const x=c.getContext("2d"),h=(D.lv*47)%360;
  const g=x.createLinearGradient(0,0,0,900);g.addColorStop(0,`hsl(${h},70%,32%)`);g.addColorStop(.55,`hsl(${(h+40)%360},85%,62%)`);g.addColorStop(1,`hsl(${(h+20)%360},60%,42%)`);x.fillStyle=g;x.fillRect(0,0,600,900);
  let r=D.lv*9301+49297;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  x.fillStyle="rgba(255,240,200,.92)";x.beginPath();x.arc(120+rnd()*360,300+rnd()*80,70,0,7);x.fill();
  for(let k=0;k<30;k++){x.fillStyle="rgba(255,255,255,.3)";x.fillRect(rnd()*600,rnd()*420,30+rnd()*80,6)}
  for(let k=0;k<3;k++){x.fillStyle=`hsl(${(h+200)%360},${32-k*6}%,${32-k*9}%)`;x.beginPath();x.moveTo(0,900);for(let px=0;px<=600;px+=50)x.lineTo(px,520+k*120-rnd()*170);x.lineTo(600,900);x.fill()}
  return c.toDataURL()}function adjOK(a,b,s,t){/* are pieces a (cell s) and b (cell t) true image-neighbours sitting side by side? */
  return (t===s+1&&s%n<n-1&&b===a+1&&a%n<n-1)||(t===s+n&&b===a+n)}
function hasAdj(arr){for(let s=0;s<arr.length;s++){if(s%n<n-1&&adjOK(arr[s],arr[s+1],s,s+1))return true;if(s<n*(n-1)&&adjOK(arr[s],arr[s+n],s,s+n))return true}return false}
function build(auto=true){
  board.innerHTML="";const T=n*n;let a,t=0;
  do{a=[...Array(T).keys()].sort(()=>Math.random()-.5)}while((a.some((v,i)=>v===i)||hasAdj(a))&&++t<500);
  occ=a;locked=Array(T).fill(false);gid=[...Array(T).keys()];pcs=[];
  for(let q=0;q<T;q++){
    const d=document.createElement("div");d.className="pc";d.style.backgroundImage=`url("${imgUrl}")`;d.style.backgroundSize=`${n*100}% ${n*100}%`;
    d.style.backgroundPosition=`${q%n/(n-1)*100}% ${Math.floor(q/n)/(n-1)*100}%`;d.innerHTML=`<span class="nb">${q+1}</span>`;
    d.addEventListener("pointerdown",e=>dStart(e,q));board.appendChild(d);pcs[q]=d;
  }
  layoutAll();borders();info();boardReady=true;auto?startTimer():draw(true);
}
const slotOf=q=>occ.indexOf(q);
const members=g=>pcs.map((_,q)=>q).filter(q=>gid[q]===g);
function place(q,s){const w=bw/n,h=bh/n,d=pcs[q];d.style.width=w+"px";d.style.height=h+"px";d.style.left=(s%n)*w+"px";d.style.top=Math.floor(s/n)*h+"px"}
function layoutAll(){if(pcs)pcs.forEach((_,q)=>place(q,slotOf(q)))}
/* joined pieces lose the seam between them */
function borders(){
  for(let s=0;s<n*n;s++){
    const q=occ[s],g=gid[q],sh=[],same=t=>gid[occ[t]]===g;
    if(!(s%n<n-1&&same(s+1)))sh.push("inset -1px 0 0 rgba(0,0,0,.4)");
    if(!(s%n>0&&same(s-1)))sh.push("inset 1px 0 0 rgba(0,0,0,.4)");
    if(!(s<n*(n-1)&&same(s+n)))sh.push("inset 0 -1px 0 rgba(0,0,0,.4)");
    if(!(s>=n&&same(s-n)))sh.push("inset 0 1px 0 rgba(0,0,0,.4)");
    pcs[q].style.boxShadow=sh.join(",");
  }
}
/* auto-join: pieces that belong side by side stick together wherever they are */
function merge(){
  let any=false;
  const join=(a,b)=>{const g=gid[b],h=gid[a];gid.forEach((v,i)=>{if(v===g)gid[i]=h});members(h).forEach(m=>{pcs[m].classList.remove("mg");void pcs[m].offsetWidth;pcs[m].classList.add("mg")});any=true};
  for(let s=0;s<n*n;s++){
    const a=occ[s];
    if(s%n<n-1&&adjOK(a,occ[s+1],s,s+1)&&gid[a]!==gid[occ[s+1]])join(a,occ[s+1]);
    if(s<n*(n-1)&&adjOK(a,occ[s+n],s,s+n)&&gid[a]!==gid[occ[s+n]])join(a,occ[s+n]);
  }
  return any;
}
/* pieces that sit in their real place get a snap + glow, but stay movable */
function lockCheck(){
  let k=0;for(let s=0;s<n*n;s++){const c=occ[s]===s;
    if(c&&!locked[s]){k++;pcs[s].classList.remove("lock");void pcs[s].offsetWidth;pcs[s].classList.add("lock")}
    else if(!c&&locked[s])pcs[occ[s]].classList.remove("lock");
    locked[s]=c}
  return k;
}
function dStart(e,q){
  if(!gameOn)return;e.preventDefault();
  const mem=members(gid[q]),cw=bw/n,ch=bh/n,x0=e.clientX,y0=e.clientY;
  const start=mem.map(m=>{const s=slotOf(m);return [m,(s%n)*cw,Math.floor(s/n)*ch]});
  beep(440,.06,.2);mem.forEach(m=>{pcs[m].classList.add("drag");pcs[m].style.zIndex=50});
  const d=pcs[q];d.setPointerCapture(e.pointerId);
  d.onpointermove=ev=>start.forEach(([m,l,t])=>{pcs[m].style.left=l+ev.clientX-x0+"px";pcs[m].style.top=t+ev.clientY-y0+"px"});
  d.onpointerup=d.onpointercancel=ev=>{
    d.onpointermove=d.onpointerup=d.onpointercancel=null;
    mem.forEach(m=>{pcs[m].classList.remove("drag");pcs[m].style.zIndex=""});
    const rr=board.getBoundingClientRect();
    drop(q,mem,Math.floor((ev.clientX-rr.left)/cw),Math.floor((ev.clientY-rr.top)/ch));
  };
}
/* drop a piece or a joined group: the grabbed piece lands on (col,row), the others keep their shape around it */
function drop(q,mem,col,row){
  const sq=slotOf(q),qc=sq%n,qr=Math.floor(sq/n);
  const mv=mem.map(m=>{const s=slotOf(m),c=col+(s%n-qc),r=row+(Math.floor(s/n)-qr);return{m,from:s,c,r,to:r*n+c}});
  if(mv.some(v=>v.c<0||v.c>=n||v.r<0||v.r>=n)){layoutAll();return}
  const inG=new Set(mem),tgt=new Set(mv.map(v=>v.to)),disp=[];
  for(const v of mv){const o=occ[v.to];if(inG.has(o))continue;disp.push(o)}
  const free=mv.map(v=>v.from).filter(s=>!tgt.has(s));
  disp.forEach(o=>members(gid[o]).forEach(m=>gid[m]=m)); /* pushed-out pieces leave their old group */
  mv.forEach(v=>occ[v.to]=v.m);disp.forEach((o,i)=>occ[free[i]]=o);
  layoutAll();
  const joined=merge(),got=lockCheck();borders();info();
  if(got){beep(660,.18,.35);setTimeout(()=>beep(990,.25,.35),90);vib(25)}
  else if(joined){beep(520,.12,.28);setTimeout(()=>beep(780,.16,.28),80);vib(15)}
  else beep(320,.09,.25,"triangle");
  if(locked.every(Boolean))win();
}
function win(){
  clearInterval(tick);gameOn=false;board.classList.add("done");
  [523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.35,.35),200+i*140));vib([40,60,80]);
  D.lv++;let extra="";if(D.lv%8===0){D.hints+=3;extra="Bonus: +3 hints! 💡"}
  markPlayed();persist();
  setTimeout(()=>{if(S.cong){$("#mp").textContent=extra;$("#msg").classList.add("show")}else startLevel()},1500);
}
function startTimer(){clearInterval(tick);endAt=Date.now()+D.timer*1000;draw();tick=setInterval(()=>{draw();if(endAt-Date.now()<=0)timeUp()},250)}
function draw(idle){const s=idle?D.timer:Math.max(0,Math.ceil((endAt-Date.now())/1000)),t=$("#time");t.textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");t.classList.toggle("low",!idle&&s<=10)}
function timeUp(){clearInterval(tick);toast("⏰ Time up! Board reset");beep(180,.5,.3,"sawtooth");vib(200);setTimeout(()=>build(true),1300)}
$("#start").onclick=e=>{const t=e.target.dataset.t;if(!t)return;if(!boardReady){toast("Puzzle is still loading");return}D.timer=+t;persist();gameOn=true;markPlayed();$("#start").classList.remove("show");ui();startTimer()};
$("#next").onclick=()=>startLevel();
$("#back").onclick=()=>{clearInterval(tick);gameOn=false;show("s2")};
$("#hintb").onclick=()=>{
  if(!gameOn)return;if(D.hints<=0){toast("No hints left");return}
  const w=[...Array(n*n).keys()].filter(s=>!locked[s]);if(!w.length)return;
  D.hints--;persist();ui();
  const q=w[Math.random()*w.length|0],cw=bw/n,ch=bh/n;pcs[q].classList.add("hint");
  const c=document.createElement("div");c.className="cell";c.style.cssText=`width:${cw}px;height:${ch}px;left:${(q%n)*cw}px;top:${Math.floor(q/n)*ch}px`;board.appendChild(c);
  setTimeout(()=>{pcs[q].classList.remove("hint");c.remove()},2000);
};
function info(){const t=n*n,k=locked?locked.filter(Boolean).length:0;$("#info").textContent="Level "+(D.lv+1)+" · "+k+"/"+t+" placed"}
function ui(){$("#hc").textContent=D.hints;$("#tl").textContent=gameOn||!$("#start").classList.contains("show")?(D.timer/60)+" Min game":"";draw(!gameOn)}

/* ===== calendar popup ===== */
let cmon=new Date();cmon.setDate(1);
function calHTML(){
  const y=cmon.getFullYear(),m=cmon.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),today=new Date(),t=ymd(today);
  today.setHours(0,0,0,0);
  let h=["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<b>${d}</b>`).join("")+`<span class="empty" aria-hidden="true"></span>`.repeat(first),cnt=0;
  for(let d=1;d<=days;d++){
    const k=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0"),pl=D.played.includes(k),date=new Date(y,m,d),isToday=k===t;
    const classes=["day",date<today?"past":"future",pl?"played":"",isToday?"today":""].filter(Boolean).join(" ");
    cnt+=pl;h+=`<span class="${classes}"${isToday?' aria-current="date"':""}>${d}</span>`;
  }
  let st=0,c=new Date();if(!D.played.includes(ymd(c)))c.setDate(c.getDate()-1);while(D.played.includes(ymd(c))){st++;c.setDate(c.getDate()-1)}
  return `<button class="daily-close" id="mx" type="button" aria-label="Close calendar">×</button><h2 class="daily-title">DAILY PUZZLE</h2><div class="ch"><button type="button" data-cal="-1" aria-label="Previous month">‹</button><span>${cmon.toLocaleString("en",{month:"long",year:"numeric"})}</span><button type="button" data-cal="1" aria-label="Next month">›</button></div><div class="cal">${h}</div><div class="sm">Played ${cnt} day${cnt==1?"":"s"} this month · 🔥 ${st}-day streak</div><button class="daily-play" id="daily-play" type="button">Play</button>`;
}
$("#calb").onclick=()=>{$("#mc").classList.add("daily-content");$("#mc").innerHTML=calHTML();$("#modal").classList.add("daily","on")};

/* ===== side settings panel ===== */
const MODALS={
 ads:`<h3>Remove Ads</h3><p>Enjoy the game without ads with a one-time purchase.</p><button class="pill" onclick="toast('Connect Google Play Billing here')">Remove Ads</button>`,
 restore:`<h3>Restore Purchase</h3><p>No previous purchase found. Connect Google Play Billing to restore purchases made with your account.</p>`,
 privacy:`<h3>Privacy Policy</h3><p>This game stores progress and settings only on your device. We do not collect personal data. If ads or purchases are enabled, third-party providers (such as Google) may process limited data under their own policies. Replace this text with your final policy and hosted URL before publishing.</p>`,
 faq:`<h3>FAQ</h3><p><b>How do I play?</b><br>Drag a piece onto another cell to swap. Pieces that belong side by side join together wherever you put them; drag the joined piece to move all of it at once. Pieces snap with a sound when they reach their real place, but you can still move them again.</p><p><b>What if time runs out?</b><br>The board reshuffles and the timer restarts from the time you chose.</p><p><b>Can I change the timer?</b><br>Only before starting, or after finishing or restarting the level.</p>`,
 help:`<h3>Help &amp; Support</h3><p>Questions or feedback?</p><p><a href="mailto:support@example.com?subject=Puzzle%20Feedback">support@example.com</a></p>`
};
const TOG=[["sound","🔊","Sounds"],["vib","📳","Vibrations"],["dark","🌙","Dark Mode"],["cb","👁️","Color Blind Mode"],["cong","🎉","Congrats Pop-up"]];
function items(){
  const t=TOG.map(([k,i,l])=>`<button class="it" data-k="${k}"><span class="ic">${i}</span><span class="lb">${l}</span><span class="tg ${S[k]?"on":""}"></span></button>`).join("");
  const r=(i,l,a)=>`<button class="it" ${a}><span class="ic">${i}</span><span class="lb">${l}</span></button>`;
  $("#items").innerHTML=`<div class="grp">${t}</div><div class="grp">${r("♻️","Restore Purchase",'data-m="restore"')+r("🚫","Remove Ads",'data-m="ads"')+r("🛡️","Privacy Policy",'data-m="privacy"')+r("❓","FAQ",'data-m="faq"')+r("✉️","Help &amp; Support",'data-m="help"')}</div><div class="grp">${r("⏭️","Skip Level",'data-a="skip"')+r("🔄","Restart Level",'data-a="restart"')}</div>`;
}
const apply=()=>{document.body.classList.toggle("light",!S.dark);document.body.classList.toggle("cb",S.cb)};
function side(on){$("#side").classList.toggle("on",on);$("#bk").classList.toggle("on",on);$("#app").scrollLeft=0;if(on)items()}
$$("[data-menu]").forEach(b=>b.onclick=()=>side(true));$("#cl").onclick=$("#bk").onclick=()=>side(false);
const inGame=()=>$("#s3").classList.contains("on");
function openModal(k){$("#mc").classList.remove("daily-content");$("#mc").innerHTML=MODALS[k]+`<div style="margin-top:12px"><button class="pill" id="mx">Close</button></div>`;$("#modal").classList.remove("daily");$("#modal").classList.add("on")}
document.addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(b&&!b.closest("#items"))openModal(b.dataset.m)});
$("#items").onclick=e=>{
  const b=e.target.closest(".it");if(!b)return;
  if(b.dataset.k){const k=b.dataset.k;S[k]=!S[k];persist();apply();if(k==="sound")beep(660,.2,.35);if(k==="vib")vib(30);items()}
  else if(b.dataset.a==="restart"){side(false);inGame()?startLevel():show("s3")}
  else if(b.dataset.a==="skip"){D.lv++;persist();side(false);inGame()?startLevel():home()}
  else if(b.dataset.m)openModal(b.dataset.m);
};
$("#mc").onclick=e=>{if(e.target.closest("#mx")){$("#modal").classList.remove("daily","on");return}if(e.target.closest("#daily-play")){$("#modal").classList.remove("daily","on");show("s3");return}const c=e.target.closest("[data-cal]");if(c){cmon.setMonth(cmon.getMonth()+ +c.dataset.cal);$("#mc").innerHTML=calHTML()}};
$("#modal").onclick=e=>{if(e.target.id==="modal")$("#modal").classList.remove("daily","on")};
apply();

}