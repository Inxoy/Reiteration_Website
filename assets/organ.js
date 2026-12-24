/* ===== Reiteration – organ sound engine (needs site.js first) =====
   1. PIPES   the eleven playable pipes on the start page
   2. RANK    21 Rysum pipes, E to d′ (used for the photo scores and for singing along)
   3. engine  binaural space (headphones), wind, rooms
   4. wind    the little "wind" box at the bottom left: scroll / voice / steady
   5. photo scores: every opened photo is read like a barrel-organ roll
   6. space   the top view on the start page where pipes are dragged around your head */

/* ---------- 1. PIPES (start page) ----------
   left (longest, lowest) to right (shortest, highest). hz = pitch shown under the organ,
   ls/le = where the held part of the note starts/ends (seconds, used for the loop), gain = level match.
   Some recordings have a click in them (e.g. pipe-06 at 2.68 s): ls/le are set so that the loop never repeats it. */
const PIPES=[
  {file:"audio/pipes/pipe-01.wav",hz:198.7,ls:0.45,le:4.25,gain:0.63},
  {file:"audio/pipes/pipe-02.wav",hz:222.3,ls:0.35,le:4.05,gain:0.89},
  {file:"audio/pipes/pipe-03.wav",hz:248.6,ls:0.35,le:4.9, gain:1.79},
  {file:"audio/pipes/pipe-04.wav",hz:266.9,ls:0.5, le:4.25,gain:1.16},
  {file:"audio/pipes/pipe-05.wav",hz:318.7,ls:0.4, le:4.15,gain:0.62},
  {file:"audio/pipes/pipe-06.wav",hz:355.9,ls:0.35,le:2.6,gain:0.6},
  {file:"audio/pipes/pipe-07.wav",hz:398.0,ls:0.35,le:3.75,gain:0.6},
  {file:"audio/pipes/pipe-08.wav",hz:444.7,ls:0.5, le:3.65,gain:0.67},
  {file:"audio/pipes/pipe-09.wav",hz:475.7,ls:0.35,le:4.2, gain:0.73},
  {file:"audio/pipes/pipe-10.wav",hz:498.0,ls:0.35,le:3.85,gain:0.76},
  {file:"audio/pipes/pipe-11.wav",hz:636.9,ls:0.35,le:4.35,gain:1.15}];
PIPES.forEach(p=>{p.note=Math.round(p.hz)+" Hz";p.file=ROOT+p.file.replace(/\.wav$/,".mp3")});

/* ---------- 2. RANK (Rysum, meantone, measured pitches) ----------
   f = file name in audio/pipes, n = note name, s = measured level of the held part (sets gain automatically).
   F♯ and G♯ in the bass are missing on purpose: short octave. */
const RANK=[
  ["040_E","E",82.99,.55,2.70,.1264],["041_F","F",88.67,.57,2.62,.0820],["043_G","G",99.29,.61,2.84,.1525],
  ["045_A","A",111.05,.82,3.02,.1039],["046_Bb","B♭",118.93,.57,2.68,.1514],["047_B","B",123.96,.47,2.41,.1367],
  ["048_c","c",132.84,.40,2.80,.0915],["049_c#","c♯",138.89,.55,1.52,.2293],["050_d","d",148.59,.34,2.63,.0483],
  ["051_eb","e♭",158.89,.51,2.55,.1447],["052_e","e",166.17,.59,2.36,.1159],["053_f","f",177.98,.67,2.79,.0324],
  ["054_f#","f♯",185.30,1.35,3.34,.1208],["055_g","g",198.62,.30,2.33,.0650],["056_g#","g♯",207.64,.42,2.83,.1035],
  ["057_a","a",221.88,.60,2.52,.1186],["058_bb","b♭",237.67,.44,2.65,.0867],["059_b","b",248.02,.34,1.9,.1275],
  ["060_cp","c′",265.50,.35,2.8,.0692],["061_c#p","c♯′",277.31,.37,2.68,.1136],["062_dp","d′",296.77,.32,2.69,.0672]
].map(([f,n,hz,ls,le,s])=>({file:ROOT+"audio/pipes/"+encodeURIComponent(f)+".mp3",note:n,hz,ls,le,gain:Math.min(7,.3/s),midi:69+12*Math.log2(hz/440)}));

/* ---------- 3. engine ---------- */
window.Organ=(()=>{
  let ac=null,out,wG,wLP,gate,comp,rooms,quiet=0;
  const cache=new Map(),local=location.protocol==="file:",srcs=new Set(),oscs=new Set(),els=new Set(),tickers=new Set();
  /* wind state: W = bellows 0…1, det = pitch offset in cents, td = tremble depth */
  const wind={W:1,mode:"scroll",det:0,td:0,j1:0,j2:0,lvl:1};

  /* three synthetic rooms: small chamber, hall, stone church */
  /* reverb is the most expensive part of the sound: a room is only built when a pipe first uses it,
     and its tail ends where it is no longer audible (-50 dB, at 79 % of its length) */
  const ROOMS=[[1.4,.3],[3.6,.6],[7.5,.85]];
  const roomAt=i=>rooms[i]||(rooms[i]=room(...ROOMS[i]));
  function room(sec,dark){const n=Math.floor(ac.sampleRate*sec),m=Math.floor(n*.79),fo=Math.floor(m*.06),b=ac.createBuffer(2,m,ac.sampleRate);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;
      for(let k=0;k<m;k++){const t=k/n,a=Math.min(1,k/(ac.sampleRate*.012),(m-k)/fo),f=.85-dark*t*.75;lp+=((Math.random()*2-1)-lp)*f;d[k]=lp*a*Math.pow(1-t,2.2)*Math.exp(-t*3)}
      let e=0;for(let k=0;k<m;k++)e+=d[k]*d[k];e=1/Math.sqrt(e);for(let k=0;k<m;k++)d[k]*=e}
    const cv=ac.createConvolver();cv.normalize=false;cv.buffer=b;cv.connect(out);return cv}
  function ctx(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:.06}); /* 60 ms in reserve, so a busy page does not make the sound crackle */
      out=ac.createGain();out.gain.value=.38;wG=ac.createGain();wLP=ac.createBiquadFilter();wLP.type="lowpass";wLP.frequency.value=14000;wLP.Q.value=.4;
      const c=comp=ac.createDynamicsCompressor();c.threshold.value=-12;c.knee.value=6;c.ratio.value=20;c.attack.value=.003;c.release.value=.25;
      out.connect(wG);wG.connect(wLP);gate=ac.createGain();wLP.connect(gate);gate.connect(c);c.connect(ac.destination);
      rooms=[]}
    quiet=performance.now();if(ac.state==="suspended")ac.resume();return ac}

  /* cache: Promise → AudioBuffer, "el" (opened from the folder, file://) or null (missing → synth) */
  function load(S){if(cache.has(S.file))return cache.get(S.file);let p;
    if(local)p=new Promise(r=>{const a=new Audio();a.preload="auto";a.oncanplaythrough=()=>{a.oncanplaythrough=null;r("el")};a.onerror=()=>r(null);a.src=S.file});
    else p=fetch(S.file).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const q=ctx().decodeAudioData(b,ok,no);if(q&&q.catch)q.catch(()=>{})})).then(b=>bake(S,b)).catch(()=>null);
    cache.set(S.file,p);return p}

  const env=(g,t,to,dur)=>{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(to,t+dur)};
  const rateOf=k=>Math.pow(2,(wind.det+wind.td*(k*wind.j1+(1-Math.abs(k))*wind.j2))/1200);

  /* binaural position: x = right, y = up, z = behind (front is −z) */
  function panner(){const p=ac.createPanner();p.panningModel="HRTF";p.rolloffFactor=0;return p}
  const near=([x,y,z])=>1/(1+.85*(Math.max(1,Math.hypot(x,y,z))-1)); /* louder when close */
  function setPos(p,[x,y,z]){if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z)}

  /* synthesized flue pipe, stands in when a sample is missing */
  function synth(S,g,k){const t=ac.currentTime,o=ac.createOscillator(),w=ac.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.42,.2,.09,.05]));
    o.setPeriodicWave(w);o.frequency.value=S.hz;o._k=k;oscs.add(o);const lp=ac.createBiquadFilter();lp.frequency.value=S.hz*5;
    const n=ac.createBufferSource(),nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    n.buffer=nb;n.loop=true;const bp=ac.createBiquadFilter();bp.type="bandpass";bp.frequency.value=S.hz*2;bp.Q.value=2;const ng=ac.createGain();ng.gain.value=.05;
    o.connect(lp);lp.connect(g);n.connect(bp);bp.connect(ng);ng.connect(g);o.start(t);n.start(t);
    return{stop(f){const e=ac.currentTime+f+.1;o.stop(e);n.stop(e);o.onended=()=>oscs.delete(o)}}}

  /* sample loop, prepared once per recording: the end of the held part is blended into its beginning, at the point where
     the two waves match best. After that the sound card repeats it by itself – no timer, so a busy page cannot tear it. */
  function bake(S,b){const sr=b.sampleRate,d=b.duration,ls=Math.min(S.ls??.5,d*.4),le=Math.min(S.le??d-.35,d),n=Math.floor(Math.min(.3,(le-ls)/3)*sr),
      A0=Math.floor(ls*sr),per=Math.ceil(sr/S.hz),x=b.getChannelData(0),E0=Math.min(b.length,Math.floor(le*sr))-n;
    let A=A0,best=-2;for(let o=0;o<per;o++){let c=0,p=1e-9,q=1e-9;for(let i=0;i<n;i+=3){const u=x[E0+i],v=x[A0+o+i];c+=u*v;p+=u*u;q+=v*v}
      const r=c/Math.sqrt(p*q);if(r>best){best=r;A=A0+o}}
    const o=ac.createBuffer(b.numberOfChannels,E0+n,sr),r=Math.max(0,best);
    for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),t=o.getChannelData(c);t.set(s.subarray(0,E0+n));
      for(let i=0;i<n;i++){const k=i/n,j=1-k;t[E0+i]=(s[E0+i]*j+s[A+i]*k)/Math.sqrt(j*j+k*k+2*j*k*r)}}
    o._ls=(A+n)/sr;o._le=(E0+n)/sr;return o}
  /* one source per pipe; the wind keeps bending its pitch while it plays */
  function looper(S,b,g,k){const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=b._ls;s.loopEnd=b._le;s._k=k;s.playbackRate.value=rateOf(k);
    s.connect(g);s.start();srcs.add(s);s.onended=()=>srcs.delete(s);
    return{stop(f){try{s.stop(ac.currentTime+f+.1)}catch(e){}}}}

  /* opened from the folder (file://): plain audio elements – no space, wind only as volume and pitch */
  function elVoice(S,level){const top=Math.min(1,level*.55*Math.min(4,S.gain||1)),a=new Audio(S.file);a.loop=true;a.volume=0;a.preservesPitch=false;a._top=0;
    a.play().catch(()=>{});els.add(a);const up=setInterval(()=>{a._top=Math.min(top,a._top+.02);if(a._top>=top)clearInterval(up)},30);
    return{stop(){clearInterval(up);const dn=setInterval(()=>{a._top=Math.max(0,a._top-.02);if(!a._top){clearInterval(dn);a.pause();els.delete(a)}},30)},at(){}}}

  /* one sounding pipe: sample → level → fade → binaural panner → master (+ a random room) */
  async function voice(S,o={}){ctx();const b=await load(S);
    if(b==="el")return elVoice(S,o.level??.3);
    const k=Math.random()*2-1,lv=ac.createGain(),f=ac.createGain(),p=panner(),ds=ac.createGain();lv.gain.value=(o.level??.3)*(b?S.gain||1:.6);f.gain.value=0;
    lv.connect(f);f.connect(ds);ds.connect(p);
    const wet=o.wet??(.05+Math.pow(Math.random(),1.3)*.75),dry=ac.createGain(),send=ac.createGain();dry.gain.value=1-wet*.5;send.gain.value=wet*.8;
    p.connect(dry);dry.connect(out);f.connect(send);send.connect(roomAt(o.room??(Math.random()*ROOMS.length|0)));
    const p0=o.pos||[0,0,-2];setPos(p,p0);ds.gain.value=near(p0);let moved=0,late=0;env(f,ac.currentTime,1,o.attack??.08);
    const h=b?looper(S,b,lv,k):synth(S,lv,k);let gone=false;
    return{lv,b,stop(t=.5){if(gone)return;gone=true;env(f,ac.currentTime,0,t);h.stop(t);clearTimeout(late);setTimeout(()=>{try{p.disconnect();send.disconnect();dry.disconnect()}catch(e){}},(t+.3)*1000)},
      /* turning the binaural filter costs a lot, so a moving pipe gets a new direction about 5 times a second (the browser blends between them) */
      at(pos){ds.gain.setTargetAtTime(near(pos),ac.currentTime,.05);clearTimeout(late);const w=moved+180-performance.now();
        const go=()=>{moved=performance.now();setPos(p,pos)};if(w<=0)go();else late=setTimeout(go,w)}}}

  /* ---------- 4. wind ---------- */
  /* scroll: the height on the page is the wind – top of the page = full wind, bottom = none */
  let lastT=performance.now(),mic=null,first=true;
  function tick(){const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;
    let target=1,up=.4,down=1.5;
    if(wind.mode==="scroll"){const m=R.scrollHeight-innerHeight;target=m<40?1:Math.max(0,Math.min(1,1-scrollY/m));up=.18;down=.35}
    else if(wind.mode==="voice"&&mic){const m=listen();target=m.wind;up=.07;down=.5}
    if(first){wind.W=target;first=false}
    wind.W+=(target-wind.W)*(1-Math.exp(-dt/(target>wind.W?up:down)));
    const W=wind.W,lack=1-W;
    /* random walks for the trembling of a weak wind */
    wind.j1=Math.max(-1,Math.min(1,wind.j1*.96+(Math.random()-.5)*.5));wind.j2=Math.max(-1,Math.min(1,wind.j2*.9+(Math.random()-.5)*.7));
    wind.det=-62*Math.pow(lack,1.6)+(W>.93?(W-.93)*40:0);wind.td=3+16*lack*lack;
    wind.lvl=Math.pow(W,.8)*(1+(Math.random()-.5)*.35*lack*lack);
    /* only touch the sound when something sounds */
    if(ac&&(srcs.size||oscs.size)){const t=ac.currentTime;wG.gain.setTargetAtTime(wind.lvl,t,.04);wLP.frequency.setTargetAtTime(600+13000*Math.pow(W,1.7),t,.05);
      for(const s of srcs)s.playbackRate.setTargetAtTime(rateOf(s._k),t,.05);
      for(const o of oscs)o.detune.setTargetAtTime(wind.det+wind.td*o._k*wind.j1,t,.05)}
    for(const a of els){a.volume=Math.max(0,Math.min(1,a._top*wind.lvl));try{a.playbackRate=rateOf(0)}catch(e){}}
    tickers.forEach(f=>f(dt));if(++gt%4===0)gauge()}
  /* 30 times a second while sound plays or the wind moves; slower when nothing happens; stopped in a hidden tab */
  let gt=0,still=0;
  /* nothing has sounded for 10 seconds (longer than the longest room): switch the sound engine off, it costs power even in silence */
  function idle(){if(!ac||ac.state!=="running")return;const now=performance.now();if(srcs.size||oscs.size||mic)quiet=now;else if(now-quiet>1e4)ac.suspend()}
  (function loop(){idle();if(document.hidden){setTimeout(loop,500);return}
    const busy=srcs.size||oscs.size||els.size||tickers.size||mic;const w0=wind.W;tick();
    still=Math.abs(wind.W-w0)<.0005&&!busy?still+1:0;setTimeout(loop,still>20?250:33)})();

  /* the wind box */
  const box=document.createElement("div");box.id="wind";box.dataset.keep="";box.setAttribute("role","group");box.setAttribute("aria-label","organ wind");
  /* at rest only a thin line (its bright part is the wind); a click or touch opens the rest, a click elsewhere closes it */
  box.innerHTML='<button type="button" class="wo" aria-expanded="false" title="wind and pipes"><span class="wl">wind</span><span class="wt" aria-hidden="true"><i></i></span><span class="wn"></span></button>'+
    '<span class="wb"><span class="wg" aria-hidden="true"></span>'+
    ["scroll","voice","steady"].map(m=>`<button type="button" data-m="${m}" aria-pressed="false" title="${{scroll:"top of the page = full wind, bottom = no wind",voice:"blow or sing into the microphone",steady:"full, steady wind"}[m]}">${m}</button>`).join("")+
    '<button type="button" class="mt" aria-expanded="false" aria-controls="mini" title="play the pipes from any page">pipes</button></span><span class="ws" aria-live="polite"></span>'+
    '<div id="mini" hidden><div class="mh"><span>pipes</span><button type="button" class="moff">silence</button></div><div class="mp"></div><div class="mn" aria-live="polite"></div></div>';
  document.body.appendChild(box);const gEl=box.querySelector(".wg"),sEl=box.querySelector(".ws"),btns=[...box.querySelectorAll("button[data-m]")];
  let lastG="",lastW="";
  function gauge(){const w=wind.W.toFixed(2);if(w!==lastW){lastW=w;box.style.setProperty("--w",w)}
    const n=12,f=wind.W*n;let s="";for(let i=0;i<n;i++){const d=f-i;s+=d>=1?"▓":d>0?(Math.random()<d?"▒":"░"):(Math.random()<.04*(1-wind.W)?G[Math.random()*G.length|0]:"░")}
    if(s!==lastG){lastG=s;gEl.textContent=s}}
  async function setMode(m){if(m==="voice"&&!mic){sEl.textContent="…";
      try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
        ctx();const an=ac.createAnalyser();an.fftSize=2048;ac.createMediaStreamSource(st).connect(an);mic={st,an,buf:new Float32Array(2048),hold:null,cand:-1,cn:0,quiet:0,cur:-1};sEl.textContent="blow or sing"}
      catch(e){sEl.textContent="no microphone";m="scroll"}}
    if(m!=="voice"&&mic){mic.st.getTracks().forEach(t=>t.stop());if(mic.hold)mic.hold.then(v=>v.stop(.8));mic=null;sEl.textContent=""}
    wind.mode=m;btns.forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m));try{if(m!=="voice")localStorage.setItem("wind",m);sessionStorage.setItem("wind-voice",m==="voice"?"1":"")}catch(e){}}
  btns.forEach(b=>b.onclick=()=>{ctx();setMode(b.dataset.m)});
  let saved=null,sv=null;try{saved=localStorage.getItem("wind");sv=sessionStorage.getItem("wind-voice")}catch(e){}setMode(saved==="steady"?"steady":"scroll");
  if(sv)setMode("voice");

  /* voice: loudness = wind; a steady sung pitch makes the nearest Rysum pipe sound along with you */
  function listen(){const {an,buf}=mic;an.getFloatTimeDomainData(buf);let e=0;for(let i=0;i<buf.length;i++)e+=buf[i]*buf[i];
    const rms=Math.sqrt(e/buf.length),db=20*Math.log10(rms+1e-9),w=Math.max(.04,Math.min(1,(db+52)/34));
    mic.k=(mic.k||0)+1;const hz=rms>.012?(mic.k%2?mic.hz||0:(mic.hz=pitch(buf,ac.sampleRate))):0;
    if(hz){let m=69+12*Math.log2(hz/440);while(m>RANK[RANK.length-1].midi+.5)m-=12;while(m<RANK[0].midi-.5)m+=12;
      let bi=0,bd=99;RANK.forEach((r,i)=>{const d=Math.abs(r.midi-m);if(d<bd){bd=d;bi=i}});
      if(bi===mic.cand)mic.cn++;else{mic.cand=bi;mic.cn=0}mic.quiet=0;
      if(mic.cn>=7&&mic.cur!==bi){if(mic.hold)mic.hold.then(v=>v.stop(.7));mic.cur=bi;mic.hold=voice(RANK[bi],{level:.34,pos:[0,.4,-1.3],attack:.35,wet:.4});sEl.textContent="● "+RANK[bi].note}}
    else if(++mic.quiet>12&&mic.cur>=0){mic.hold.then(v=>v.stop(1.2));mic.hold=null;mic.cur=-1;mic.cand=-1;sEl.textContent="blow or sing"}
    return{wind:w}}
  /* normalized autocorrelation, 70–1000 Hz, first strong peak (avoids octave jumps) */
  function pitch(b,sr){const n=b.length,mn=Math.floor(sr/1000),mx=Math.floor(sr/70),L=n-mx,r=new Float32Array(mx+2);let best=0;
    for(let lag=mn;lag<=mx+1;lag++){let s=0,e1=0,e2=0;for(let i=0;i<L;i+=2){const a=b[i],c=b[i+lag];s+=a*c;e1+=a*a;e2+=c*c}r[lag]=s/Math.sqrt(e1*e2+1e-12);if(r[lag]>best)best=r[lag]}
    if(best<.82)return 0;for(let lag=mn+1;lag<=mx;lag++)if(r[lag]>.9*best&&r[lag]>=r[lag-1]&&r[lag]>=r[lag+1]){const a=r[lag-1],c=r[lag+1],d=a-2*r[lag]+c;return sr/(lag+(d?(a-c)/(2*d):0))}return 0}

  /* ---------- 5. photo scores ----------
     The photo is cut into 21 horizontal bands (top = high, bottom = low) and read from left to right
     like a barrel-organ roll: bright and grainy places open the pipe of their band.
     The sound travels with the reading line from your left ear to your right; high bands sound above you. */
  const DUR=14,TAIL=5,cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true}),COLS=56;
  function read(img){const R=RANK.length,H=R*4,Wd=COLS*3;cv.width=Wd;cv.height=H;let d;
    try{cx.drawImage(img,0,0,Wd,H);d=cx.getImageData(0,0,Wd,H).data}catch(e){return null}
    const L=[];let sum=0,sq=0;
    for(let r=0;r<R;r++){L.push(new Float32Array(COLS));for(let c=0;c<COLS;c++){let s=0,v=0;
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){const i=((r*4+y)*Wd+c*3+x)*4,l=(.3*d[i]+.59*d[i+1]+.11*d[i+2])/255;s+=l;v+=l*l}
      s/=12;L[r][c]=s+Math.sqrt(Math.max(0,v/12-s*s))*1.5;sum+=s;sq+=s*s}}
    const n=R*COLS,mean=sum/n,sd=Math.sqrt(Math.max(1e-6,sq/n-mean*mean));
    const all=L.flatMap(a=>[...a]).sort((a,b)=>a-b),hi=all[Math.floor(all.length*.93)];
    return{A:L.map(row=>row.map(v=>Math.max(0,Math.min(1.2,(v-mean)/Math.max(.02,hi-mean))))),sd}}
  function fake(src){let h=2166136261;for(const ch of src)h=Math.imul(h^ch.charCodeAt(0),16777619);const rnd=()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296};
    const bl=[...Array(5)].map(()=>({r:rnd()*RANK.length,c:rnd()*COLS,s:2+rnd()*5,w:4+rnd()*14}));
    return{A:RANK.map((_,r)=>Float32Array.from({length:COLS},(_,c)=>Math.min(1,bl.reduce((a,b)=>a+Math.exp(-((r-b.r)**2)/(2*b.s)-((c-b.c)**2)/(2*b.w*b.w)),0)))),sd:.2}}
  function choose({A,sd}){const R=A.length,score=A.map(row=>{const s=[...row].sort((a,b)=>b-a);return s.slice(0,Math.ceil(s.length*.25)).reduce((a,b)=>a+b,0)});
    const K=Math.max(3,Math.min(6,Math.round(2+sd*14))),order=[...score.keys()].sort((a,b)=>score[b]-score[a]),pick=[];
    for(const r of order){if(pick.length>=K)break;if(pick.every(p=>Math.abs(p-r)>=2))pick.push(r)}
    return pick.map(r=>({band:r,pipe:R-1-r,row:A[r]}))}
  const smooth=a=>Float32Array.from(a,(_,i)=>{let s=0,n=0;for(let k=-3;k<=3;k++){const j=i+k;if(j>=0&&j<a.length){const w=4-Math.abs(k);s+=a[j]*w;n+=w}}return s/n});

  let lb=null,line=null,lbs=null;
  function ui(){if(lb&&lb.isConnected)return;lb=$("lb");if(!lb)return;line=document.createElement("div");line.id="lbscan";line.setAttribute("aria-hidden","true");
    lbs=document.createElement("span");lbs.id="lbs";lb.append(line,lbs)}
  /* ---------- the fault ----------
     About one opened photo in ten breaks: the sound drops out and hangs for a few hundredths of a second, like a computer that
     cannot keep up, and in the same moments the picture breaks up like a damaged file. Between the faults everything is normal.
     FAULT = chance (0 = never, 1 = always). To try it: add ?glitch=1 to the address (stays for this tab, ?glitch= resets).
     The sound is only ever cut or repeated, never made louder. With "reduced motion" set, only the sound breaks. */
  const FAULT=.1;
  const broken=()=>{let f=null;try{const q=new URLSearchParams(location.search);if(q.has("glitch"))q.get("glitch")?sessionStorage.setItem("glitch","1"):sessionStorage.removeItem("glitch");f=sessionStorage.getItem("glitch")}catch(e){}
    return !!f||Math.random()<FAULT};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  let hang=null; /* a loop of the last 23 ms, heard instead of the sound while it "hangs" */
  function hanger(){if(hang)return hang;const i=ac.createGain(),d=ac.createDelay(.1),fb=ac.createGain(),o=ac.createGain();d.delayTime.value=.023;fb.gain.value=0;o.gain.value=0;
    wLP.connect(i);i.connect(d);d.connect(fb);fb.connect(d);d.connect(o);o.connect(comp);return hang={i,fb,o}}
  function fault(img,t0){const h=hanger(),P=[gate.gain,h.i.gain,h.fb.gain,h.o.gain],set=(t,...v)=>P.forEach((p,i)=>p.setValueAtTime(v[i],t));
    /* when: a first short stumble, then one to three worse ones, unevenly spread over the photo */
    const B=[];let t=t0+rnd(1.2,4.5);const n=2+(Math.random()*3|0);
    for(let k=0;k<n&&t<t0+DUR-1;k++){const len=k?rnd(.18,.75):rnd(.06,.16);B.push([t,t+len]);
      let u=t;while(u<t+len){if(Math.random()<.55){set(u,0,1,0,0);u+=rnd(.002,.022)}else{set(u,0,0,1,1);u+=rnd(.03,.12)}
        set(u,1,1,0,0);u+=Math.random()<.7?rnd(.003,.03):rnd(.04,.11)}
      B[k][1]=u;t=u+(Math.random()<.35?rnd(.15,.5):rnd(1.5,4.5))}
    const cv=document.createElement("canvas"),g=cv.getContext("2d");cv.id="lbfault";cv.setAttribute("aria-hidden","true");if(!rm)lb.append(cv);
    let raf=0,next=0,rest=0,on=false;const wind=$("wind"),shift=x=>{lb.style.transform=wind.style.transform=x?`translateX(${x}px)`:""};
    /* one broken picture. It stands still for a moment, as real faults do, instead of flickering all the time */
    function tear(light){const r=img.getBoundingClientRect(),W=innerWidth,H=innerHeight,iw=img.naturalWidth,ih=img.naturalHeight;if(!r.width||!iw)return;
      if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}else g.clearRect(0,0,W,H);
      const k=r.width/iw,bs=16*Math.max(1,Math.round(iw/900)),row=()=>Math.floor(Math.random()*ih/bs)*bs;g.imageSmoothingEnabled=false;
      const band=(y,h,dx,sy=y)=>{h=Math.min(h,ih-y,ih-sy);if(h<1)return;g.fillStyle="#000";g.fillRect(r.left,r.top+y*k,r.width,h*k);
        g.drawImage(img,0,sy,iw,h,r.left+dx,r.top+y*k,r.width,h*k)};
      if(!light){
        if(Math.random()<.45){const y=row();band(y,ih-y,rnd(-1,1)*r.width*.05)}                       /* everything below a line has slipped */
        for(let i=1+Math.random()*4|0;i--;)band(row(),bs*(1+Math.random()*3|0),rnd(-1,1)*r.width*(Math.random()<.2?.3:.04));   /* slipped strips */
        if(Math.random()<.5){const y=row(),h=bs*rnd(2,9);g.drawImage(img,0,y,iw,1,r.left,r.top+y*k,r.width,Math.min(h,ih-y)*k)}  /* one row, smeared down */
        if(Math.random()<.3)band(row(),bs*(2+Math.random()*5|0),0,row())}                             /* a piece from somewhere else */
      /* damaged blocks, always in runs along a row, some with wrong colour as in a broken JPEG */
      for(let i=light?1:2+Math.random()*4|0;i--;){const y=row(),x0=Math.floor(Math.random()*iw/bs),len=2+Math.random()*(light?6:22)|0,flat=Math.random()<.4,sx=Math.random()*(iw-bs),sy=Math.random()*(ih-bs);
        for(let b=0;b<len;b++){const x=(x0+b)*bs;if(x>=iw)break;if(Math.random()<.12)continue;
          g.drawImage(img,flat?x:Math.min(iw-bs,sx+b*3),flat?y:sy,flat?1:bs,flat?1:bs,r.left+x*k,r.top+y*k,bs*k+.5,bs*k+.5)}
        if(Math.random()<.35){g.globalCompositeOperation="multiply";g.fillStyle=["#8fd6a0","#d79ad0","#9db4e0"][Math.random()*3|0];
          g.fillRect(r.left+x0*bs*k,r.top+y*k,Math.min(len*bs,iw-x0*bs)*k,bs*k);g.globalCompositeOperation="source-over"}}}
    function run(){const now=ac.currentTime-(ac.outputLatency||0),b=B.find(b=>now>=b[0]&&now<b[1]);frozen=!!b;
      if(b){on=true;if(now>=next){tear(b===B[0]);shift(Math.random()<.3?Math.round(rnd(-7,7)):0);next=now+rnd(.07,.2);rest=0}}
      else if(on){on=false;shift(0);next=0;
        /* sometimes a few wrong blocks stay behind, as if the picture had not been repaired */
        if(Math.random()<.45){tear(true);rest=now+rnd(.4,2.2)}else g.clearRect(0,0,cv.width,cv.height)}
      else if(rest&&now>rest){rest=0;g.clearRect(0,0,cv.width,cv.height)}
      if(now<B[B.length-1][1]+3)raf=requestAnimationFrame(run)}
    if(!rm)run();
    return()=>{cancelAnimationFrame(raf);frozen=false;shift(0);cv.remove();const t=ac.currentTime;P.forEach((p,i)=>{p.cancelScheduledValues(t);p.setValueAtTime([1,1,0,0][i],t)})}}
  let frozen=false; /* the reading line hangs together with the sound */
  function score(img){ctx();ui();const read1=read(img)||fake(img.currentSrc||img.src),picks=choose(read1),t0=ac.currentTime+.08,base=.42/Math.sqrt(picks.length);
    const vs=[];let dead=false,raf=0;const mend=lb&&broken()?fault(img,t0):null;
    if(lbs)lbs.textContent=picks.slice().sort((a,b)=>a.pipe-b.pipe).map(p=>RANK[p.pipe].note).join("   ");
    picks.forEach((p,j)=>{const S=RANK[p.pipe],row=smooth(p.row),curve=new Float32Array(COLS+1);curve[0]=0;
      for(let c=0;c<COLS;c++)curve[c+1]=base*(.16+.84*Math.pow(Math.min(1,row[c]),1.15));
      const elev=-.7+1.9*(p.pipe/(RANK.length-1)),lag=.75+Math.random()*.4;
      vs.push(voice(S,{level:local?.16:0,attack:.05,wet:.25+Math.random()*.45}).then(v=>{if(dead){v.stop(.05);return v}
        if(!v.lv){setTimeout(()=>v.stop(),DUR*1000);return v}
        const g=v.lv.gain,gg=S.gain||1,now=ac.currentTime,el=now-t0,cs=curve.map(x=>x*gg);
        if(el<DUR-.3){const i0=Math.max(0,Math.floor(el/DUR*COLS));const part=cs.slice(i0);if(i0>0)part[0]=0;g.setValueCurveAtTime(part,now,t0+DUR-now)}
        else g.setValueAtTime(cs[COLS],now);
        g.setValueAtTime(cs[COLS],Math.max(now,t0+DUR)+.01);g.linearRampToValueAtTime(0,t0+DUR+TAIL);
        v._p=(pr)=>{const az=(-80+160*Math.min(1,pr*lag))*Math.PI/180,dd=2.2;v.at([Math.sin(az)*dd,elev,-Math.cos(az)*dd],.08)};v._p(0);return v}))});
    const tk=()=>{const pr=Math.min(1,(ac.currentTime-t0)/DUR);vs.forEach(p=>p.then(v=>v&&v._p&&v._p(pr)))};tickers.add(tk);
    const draw=()=>{if(dead||!line)return;if(frozen){raf=requestAnimationFrame(draw);return}const pr=(ac.currentTime-t0)/DUR,r=img.getBoundingClientRect();
      if(pr>=0&&pr<=1&&r.width){line.style.cssText=`left:${r.left+r.width*pr}px;top:${r.top}px;height:${r.height}px;opacity:${Math.min(1,(1-pr)*8)}`}else line.style.opacity=0;
      raf=requestAnimationFrame(draw)};draw();
    const end=setTimeout(()=>stop(.2),(DUR+TAIL+.5)*1000);
    function stop(t){if(dead)return;dead=true;clearTimeout(end);tickers.delete(tk);cancelAnimationFrame(raf);if(mend)mend();if(line)line.style.opacity=0;vs.forEach(p=>p.then(v=>v&&v.stop(t)))}
    return{stop}}
  let cur=null,seq=0,wait=0;

  /* ---------- 6. the eleven pipes on every page ----------
     Which pipes sound is kept for this browser tab (sessionStorage), so they keep sounding on the next page.
     Where they stand around the listener (space) is kept in localStorage. */
  const live={},N=PIPES.length,subs=new Set(),ON="pipes-on",KEY="pipe-space";
  const arc=()=>PIPES.map((_,i)=>({a:(-70+140*i/(N-1))*Math.PI/180,r:.5}));
  let SP=null;try{SP=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!Array.isArray(SP)||SP.length!==N)SP=arc();
  const sp={get:()=>SP,set(v){SP=v},arc,save(){try{localStorage.setItem(KEY,JSON.stringify(SP))}catch(e){}},
    pos(i){const d=.5+5.5*SP[i].r;return[Math.sin(SP[i].a)*d,0,-Math.cos(SP[i].a)*d]}};
  const isOn=i=>!!live[i],keep=()=>{try{sessionStorage.setItem(ON,JSON.stringify(PIPES.map((_,i)=>i).filter(isOn)))}catch(e){}},tell=()=>{keep();subs.forEach(f=>f())};
  function setPipe(i,on,fade=.5){if(on===isOn(i))return;if(on){live[i]=voice(PIPES[i],{level:.3,pos:sp.pos(i),attack:fade>1?fade:.08})}else{const v=live[i];live[i]=null;v.then(x=>x.stop(.5))}tell()}
  /* coming from another page: start the pipes again. Browsers may hold the sound back until the first touch or key. */
  let waiting=false;
  const wake=()=>{if(ac&&ac.state!=="running")ac.resume();setTimeout(()=>{waiting=!!ac&&ac.state!=="running";tell()},150)};
  (()=>{let was=[];try{was=JSON.parse(sessionStorage.getItem(ON)||"[]")}catch(e){}if(!was.length)return;
    was.forEach(i=>{if(i>=0&&i<N)setPipe(i,true,1.6)});wake();
    ["pointerdown","keydown","touchend"].forEach(t=>addEventListener(t,function f(){wake();if(!waiting)["pointerdown","keydown","touchend"].forEach(u=>removeEventListener(u,f,true))},true))})();
  return{n:N,wind,tickers,sp,isOn,
    get waiting(){return waiting},
    on(f){subs.add(f);f();return()=>subs.delete(f)},
    /* for pages with their own sound (the empty church on the 404 page) */
    ctx(){return ctx()},bus(){ctx();return out},voice:(S,o)=>voice(S,o),
    toggle(i){setPipe(i,!isOn(i));return isOn(i)},
    silence(){PIPES.forEach((_,i)=>setPipe(i,false))},
    move(i){if(live[i])live[i].then(v=>v&&v.at(sp.pos(i),.05))},
    /* called by the photo viewer for every photo shown (open, arrows, swipe) */
    photo(img){const my=++seq;clearTimeout(wait);if(cur){cur.stop(1.4);cur=null}if(lbs)lbs.textContent="";
      wait=setTimeout(()=>{const go=()=>{if(my===seq&&!$("lb").hidden)cur=score(img)};
        if(img.complete&&img.naturalWidth)go();else img.addEventListener("load",go,{once:true})},140)},
    hush(){seq++;clearTimeout(wait);if(cur){cur.stop(2.5);cur=null}},
    preload(){PIPES.forEach(load)}}})();

/* the pipe panel in the wind box (every page): eleven small pipes, same state as the big ones on the start page */
(()=>{const box=$("wind"),mini=$("mini"),t=box.querySelector(".mt"),mp=mini.querySelector(".mp"),mn=mini.querySelector(".mn"),wo=box.querySelector(".wo"),wn=box.querySelector(".wn");
  const bs=PIPES.map((P,i)=>{const b=document.createElement("button");b.type="button";b.className="mpi";b.style.setProperty("--h",(100-i*6.2)+"%");
    b.setAttribute("aria-label","pipe "+(i+1)+", "+P.note);b.title=P.note;b.innerHTML="<i></i>";b.onclick=()=>Organ.toggle(i);mp.appendChild(b);return b});
  mini.querySelector(".moff").onclick=()=>Organ.silence();
  const open=o=>{mini.hidden=!o;t.setAttribute("aria-expanded",o)};
  const unfold=o=>{box.classList.toggle("open",o);wo.setAttribute("aria-expanded",o);if(!o)open(false)};
  wo.onclick=()=>unfold(!box.classList.contains("open"));
  addEventListener("pointerdown",e=>{if(!box.contains(e.target))unfold(false)},true);
  t.onclick=()=>open(mini.hidden);addEventListener("keydown",e=>{if(e.key==="Escape"&&$("lb")?.hidden!==false)mini.hidden?unfold(false):open(false)});
  Organ.on(()=>{let n=0;bs.forEach((b,i)=>{const on=Organ.isOn(i);b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);n+=on});
    t.classList.toggle("on",n>0);t.textContent=n?"pipes · "+n:"pipes";
    wn.classList.toggle("on",n>0);wn.textContent=Organ.waiting&&n?"touch to let the pipes sound":t.textContent;
    mn.textContent=Organ.waiting&&n?"touch anywhere to let them sound":PIPES.filter((_,i)=>Organ.isOn(i)).map(P=>P.note).join("  ·  ")})})();

/* start page: the eleven pipes, and the top view where they are moved around the listener */
Page.add(sig=>{const polys=[...document.querySelectorAll(".org polygon")],notes=$("notes");if(!polys.length)return;
  const svg=$("spc"),dotsG=$("dots"),sp=Organ.sp,dots=[];
  sig.addEventListener("abort",Organ.on(()=>{polys.forEach((p,i)=>{const on=Organ.isOn(i);p.classList.toggle("on",on);p.setAttribute("aria-pressed",on);if(dots[i])dots[i].classList.toggle("on",on)});
    notes.textContent=PIPES.filter((_,i)=>Organ.isOn(i)).map(P=>P.note).join("  ·  ")}));
  /* the glow of the sounding pipes: 9 steps a second, and only while pipes sound and are on the screen */
  const org=document.querySelector(".org"),seen=new Set(),io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target)));
  [org,svg].forEach(e=>e&&io.observe(e));
  const br=rm?0:setInterval(()=>{if(document.hidden||!seen.size||!PIPES.some((_,i)=>Organ.isOn(i)))return;
    const b=(.5-.5*Math.cos(performance.now()/2400*2*Math.PI)).toFixed(2);seen.forEach(e=>e.style.setProperty("--br",b))},110);
  sig.addEventListener("abort",()=>{clearInterval(br);io.disconnect()});
  const hit=i=>Organ.toggle(i);
  polys.forEach((p,i)=>{p.setAttribute("tabindex","0");p.setAttribute("role","button");p.setAttribute("aria-label","pipe "+(i+1)+", "+PIPES[i].note);
    p.addEventListener("click",()=>hit(i));p.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();hit(i)}})});
  addEventListener("pointerdown",()=>Organ.preload(),{once:true,signal:sig});
  if(!svg)return;
  const NS="http://www.w3.org/2000/svg",RAD=100,SP=()=>sp.get();
  function draw(i){const s=SP()[i],x=Math.sin(s.a)*s.r*RAD,y=-Math.cos(s.a)*s.r*RAD;dots[i].setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)})`)}
  PIPES.forEach((P,i)=>{const g=document.createElementNS(NS,"g");g.setAttribute("class","dot"+(Organ.isOn(i)?" on":""));g.setAttribute("tabindex","0");g.setAttribute("role","button");
    g.setAttribute("aria-label",`pipe ${i+1}, ${P.note}. Click to sound, drag or use the arrow keys to move it`);
    g.innerHTML=`<circle class="halo" r="7.5"/><circle r="${5.5-i*.25}"/><text y="-10">${i+1}</text>`;dotsG.appendChild(g);dots.push(g);draw(i);
    let drag=null;
    g.addEventListener("pointerdown",e=>{e.preventDefault();g.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:false}});
    g.addEventListener("pointermove",e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;if(!drag.moved)return;
      const r=svg.getBoundingClientRect(),sx=(e.clientX-r.left)/r.width*220-110,sy=(e.clientY-r.top)/r.height*220-110;
      SP()[i].a=Math.atan2(sx,-sy);SP()[i].r=Math.max(.06,Math.min(1,Math.hypot(sx,sy)/RAD));draw(i);Organ.move(i)});
    const up=()=>{if(!drag)return;if(!drag.moved)hit(i);else sp.save();drag=null};
    g.addEventListener("pointerup",up);g.addEventListener("pointercancel",()=>{drag=null});
    g.addEventListener("keydown",e=>{const k=e.key;if(k==="Enter"||k===" "){e.preventDefault();hit(i);return}
      const st={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]}[k];if(!st)return;e.preventDefault();
      SP()[i].a+=st[0];SP()[i].r=Math.max(.06,Math.min(1,SP()[i].r+st[1]));draw(i);Organ.move(i);sp.save()})});
  /* orbit: every pipe circles the listener at its own speed and direction */
  const orb=$("orbit"),w=PIPES.map(()=>(.18+Math.random()*.6)*(Math.random()<.5?-1:1));let orbit=false;
  if(orb)orb.onclick=()=>{orbit=!orbit;orb.setAttribute("aria-pressed",orbit);if(!orbit)sp.save()};
  const orb_t=dt=>{if(!orbit)return;SP().forEach((s,i)=>{s.a+=w[i]*dt;draw(i);Organ.move(i)})};
  Organ.tickers.add(orb_t);sig.addEventListener("abort",()=>{Organ.tickers.delete(orb_t);if(orbit)sp.save()});
  const set=f=>{sp.set(f());dots.forEach((_,i)=>{draw(i);Organ.move(i)});sp.save()};
  const sc=$("scatter");if(sc)sc.onclick=()=>set(()=>PIPES.map(()=>({a:Math.random()*Math.PI*2,r:.12+Math.random()*.88})));
  const ar=$("arc");if(ar)ar.onclick=()=>set(sp.arc);
});
