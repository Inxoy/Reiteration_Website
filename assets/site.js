/* ===== Reiteration – shared script for every page =====
   Everything here only runs if the matching element exists on the page.

   Pages change without reloading (see "page changes" below), so the pipes keep sounding from one page to the next.
   That is why the script has two kinds of parts:
     Page.add(fn)  runs for every page that is shown (the first one and every one after a link click)
     the rest      runs once and stays: cursor trail and the page changes themselves */
const $=id=>document.getElementById(id),R=document.documentElement,G="▓▒░01/\\|·",
  rm=matchMedia("(prefers-reduced-motion: reduce)").matches,
  /* absolute address of the site's root folder, so sound files are still found after a page change */
  ROOT=new URL(R.dataset.root||"",location.href).href;

const Page={fns:[],ctl:null,
  add(f){this.fns.push(f)},
  run(){this.stop();this.ctl=new AbortController();const sig=this.ctl.signal;
    for(const f of this.fns){try{f(sig)}catch(e){console.error(e)}}dispatchEvent(new Event("pageshown"))},
  stop(){if(this.ctl){dispatchEvent(new Event("pageleave"));this.ctl.abort();this.ctl=null}}};
window.Page=Page;
/* organ.js (loaded after this file) adds its own parts, so the first page starts once everything is read.
   Both files are "defer": while they run, readyState is already "interactive", so wait for DOMContentLoaded
   (it comes after all deferred files), with "load" as a fallback; a timer here could start before organ.js. */
{let go=false;const start=()=>{if(!go){go=true;Page.run()}};
  if(document.readyState==="complete")setTimeout(start);else{addEventListener("DOMContentLoaded",start,{once:true});addEventListener("load",start,{once:true})}}

/* ---------- Mysterii Paschalis ----------
   From Palm Sunday to the Sunday after Easter, Mysterii Paschalis appears on the start page.
   To try another day: add ?day=2027-03-25 to the address (stays for this tab, ?day= alone resets). */
const Season=(()=>{
  let now=new Date();try{const q=new URLSearchParams(location.search);
    if(q.has("day")){const v=q.get("day");v?sessionStorage.setItem("day",v):sessionStorage.removeItem("day")}
    const d=sessionStorage.getItem("day");if(d&&/^\d{4}-\d\d-\d\d$/.test(d))now=new Date(d+"T12:00:00")}catch(e){}
  const Y=now.getFullYear(),t=new Date(Y,now.getMonth(),now.getDate()).getTime(),add=(dt,n)=>new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+n).getTime();
  /* Easter Sunday (Gregorian calendar) */
  const a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),
    h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1,
    E=new Date(Y,mo-1,da);
  return{paschal:t>=add(E,-7)&&t<=add(E,7),holy:t<E.getTime()}})();

/* ================= parts for every page ================= */

/* opened straight from the folder (file://): links to a folder ("mariia-iii/", "../") would show a file list,
   so point them at the index.html inside. Online nothing changes. */
Page.add(()=>{if(location.protocol!=="file:")return;document.querySelectorAll("a[href]").forEach(a=>{const h=a.getAttribute("href");
  if(!/^[a-z]+:|^#|^\/\//i.test(h)){const [p,hash]=h.split("#");if(p===""||p.endsWith("/"))a.setAttribute("href",(p||"./")+"index.html"+(hash!==undefined?"#"+hash:""))}})});

/* Mysterii Paschalis on the start page around Easter */
Page.add(()=>{
  const idx=$("pages");if(!Season.paschal||!idx||$("paschal"))return;
  const s=document.createElement("section");s.className="paschal";s.id="paschal";
  s.innerHTML=`<div class="lab">${Season.holy?"holy week":"easter"}</div>
    <p class="pt" data-r>Mysterii Paschalis</p>
    <p class="ps">${Season.holy?"For the days before Easter":"For the days of Easter"}, from <a href="mariia-iii/">Mariia III</a>.</p>
    <div class="bc"><button type="button" data-bc="https://bandcamp.com/EmbeddedPlayer/album=2392678967/size=small/bgcol=050505/linkcol=d9d6cf/track=1443381737/transparent=true/" data-title="Mysterii Paschalis – Reiteration">▶ Mysterii Paschalis <small>(load player · bandcamp.com)</small></button></div>`;
  idx.parentNode.insertBefore(s,idx)});

/* e-mail addresses are assembled here so spam bots can't read them from the page */
Page.add(()=>document.querySelectorAll(".m").forEach(a=>{const e=a.dataset.u+"@"+a.dataset.d;a.href="mailto:"+e;if(!a.textContent.trim())a.textContent=e}));

/* photography "nights": each band is a block (.night) with its photos placed by hand-set slots, cycled.
   A slot is [left %, width %, gap below the photos above it (in % of the page width, negative = overlap)].
   The first landscape photo of a night opens it big. On phones the photos zigzag down and overlap a little. */
Page.add(sig=>{const cs=[...document.querySelectorAll(".comp")];if(!cs.length)return;
  const SL=[[4,38,0],[50,26,14],[80,18,4],[30,34,-8],[72,24,10],[0,22,18],[56,40,6],[12,28,-4]],
        SN=[[0,74,0],[26,74,-22]],LW=[[16,68],[32,68],[2,72]];let was=null;
  function lay(){const narrow=innerWidth<=700;if(narrow===was)return;was=narrow;
    cs.forEach(c=>{const R=[];let prev=-1e9,k=0,lk=0;
      [...c.children].forEach((f,i)=>{const im=f.firstElementChild,a=im.getAttribute("height")/im.getAttribute("width"),land=a<.87;let x,w,g;
        if(i===0&&land){x=narrow?0:7;w=narrow?100:86;g=0}
        else if(narrow){[x,w,g]=land?[0,100,8]:SN[k++%2]}
        else if(land){[x,w]=LW[lk++%LW.length];g=10}
        else{[x,w,g]=SL[k++%SL.length];if(i===0){x=6;w=44}}
        const h=w*a;let top=0;for(const r of R)if(r.x<x+w&&x<r.x+r.w)top=Math.max(top,r.y+r.h);
        top=R.length?Math.max(top+g,prev+(narrow?0:6)):0;R.push({x,w,y:top,h});prev=top;
        f.style.left=x+"%";f.style.width=w+"%";f.style.top=top+"cqw"});
      c.style.height=Math.max(...R.map(r=>r.y+r.h))+"cqw"});
    setTimeout(()=>{if(!sig.aborted)dispatchEvent(new Event("resize"))},0)}
  lay();addEventListener("resize",lay,{signal:sig})});

/* gallery layout + parallax + "lamp" brightness, and the background that gains contrast while scrolling */
Page.add(sig=>{const bg=$("bg"),figs=[...document.querySelectorAll(".ph:not([data-fixed])")],col=R.dataset.bg==="color";let last=-1,tick=false;
  function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  const rd=mul(11),pick=a=>a[rd()*a.length|0];let lw=-9;
  figs.forEach((f,i)=>{const im=f.firstElementChild,land=+im.getAttribute("width")>im.getAttribute("height")*1.15;
    if(land&&i-lw>=5){f.classList.add("wide");lw=i}
    else{f.style.setProperty("--w",(land?pick([38,44,52,58]):pick([19,23,27,31]))+"%");
      if(rd()<.55)f.style.setProperty("--ml",pick([2,6,10,14])+"%");
      f.style.setProperty("--mt",pick([0,4,9,14])+"vh")}
    f._s=rm?0:rd()*.14-.04;f._y=0});
  const b0=parseFloat(R.dataset.bright||(col?.3:.4));
  /* positions of the photos are measured only on load/resize (page coordinates), so scrolling never forces a re-layout */
  const scan=document.querySelector(".scan");let H=0,M=1;
  function measure(){H=innerHeight;M=Math.max(1,R.scrollHeight-H);for(const f of figs){f.style.transform="";f._y=0}
    for(const f of figs){const r=f.getBoundingClientRect();f._c=r.top+scrollY+r.height/2;f._h=r.height/2;f._b=-1;f._t=null}}
  function frame(){tick=false;const vh=H,sy=scrollY,d=Math.min(1,Math.max(0,sy/M));
    /* background contrast changes in small steps only – every change repaints the whole background */
    if(bg&&Math.abs(d-last)>=.02){last=d;if(scan)scan.style.opacity=(d*.5).toFixed(3);
      bg.style.filter=(col?"":"grayscale(1) ")+`brightness(${(b0+d*.1).toFixed(3)}) contrast(${(1+d*.9).toFixed(3)})`}
    for(const f of figs){const off=f._c-sy-vh/2;const near=Math.abs(off)<vh*1.6;if(near!==f._n){f._n=near;f.classList.toggle("near",near)}const y=-off*f._s;
      /* only photos on the screen (plus a margin) move and change their light */
      if(Math.abs(off+y)>vh*.5+f._h+140&&f._b>=0)continue;
      const t=y.toFixed(1);if(t!==f._t){f._t=t;f.style.transform=`translate3d(0,${t}px,0)`}
      const dist=Math.min(1,Math.abs(off+y)/(vh*.7)),b=Math.round((.3+.7*Math.pow(1-dist,1.3))*20)/20;
      if(b!==f._b){f._b=b;f.firstElementChild.style.setProperty("--b",b)}}}
  addEventListener("scroll",()=>{if(!tick){tick=true;requestAnimationFrame(frame)}},{passive:true,signal:sig});
  /* many photos finish loading at the same time: measure once per frame, not once per photo */
  let rq=0;const re=()=>{if(!rq)rq=requestAnimationFrame(()=>{rq=0;if(sig.aborted)return;measure();last=-1;frame()})};addEventListener("resize",re,{signal:sig});addEventListener("load",re,{signal:sig});
  document.querySelectorAll(".ph img").forEach(im=>{if(!im.complete)im.addEventListener("load",re,{once:true})});
  re();if(document.fonts)document.fonts.ready.then(re)});

/* smaller copies (made by tools/small-copies.py): once the gallery is laid out, tell the browser how wide each photo
   is really shown, so it loads the smallest copy that is still sharp on this screen. The big view always gets the full photo. */
Page.add(sig=>{const ims=[...document.querySelectorAll(".ph img[srcset]")];if(!ims.length)return;
  const set=()=>ims.forEach(im=>{const w=Math.ceil(im.parentNode.getBoundingClientRect().width);if(w)im.sizes=w+"px"});
  set();addEventListener("resize",set,{signal:sig})});

/* scramble on hover (elements with data-r) */
Page.add(()=>document.querySelectorAll("[data-r]").forEach(el=>{if(el._r)return;el._r=1;const o=el.textContent;let t;el.setAttribute("aria-label",o);el.textContent="";
  const sp=[...o].map(c=>{const s=document.createElement("span");s.textContent=c;s.setAttribute("aria-hidden","true");el.appendChild(s);return s});
  const trig=el.closest("a")||el;
  trig.addEventListener("mouseenter",()=>{let i=0;clearInterval(t);t=setInterval(()=>{
    sp.forEach(s=>{if(s.textContent!==" "&&Math.random()<=.12+i*.04){s.dataset.g=G[Math.random()*G.length|0];s.classList.add("x")}else s.classList.remove("x")});
    if(++i>14){clearInterval(t);sp.forEach(s=>s.classList.remove("x"))}},60)})}));

/* photo viewer: click = open (the photo is played as an organ score, see organ.js), click again = zoom, arrows/swipe = next, esc = close.
   Each gallery is browsed on its own; data-cap is shown under the photo. */
Page.add(sig=>{const lb=$("lb");if(!lb)return;const all=[...document.querySelectorAll(".ph img")],li=$("lbi");let ph=all,ci=0;
  function show(i){ci=(i+ph.length)%ph.length;li.src=ph[ci].src;lb.classList.remove("z");li.style.transformOrigin="50% 50%";
    $("lbt").textContent=ph[ci].dataset.cap||"";$("lbc").textContent=(ci+1)+" / "+ph.length;lb.hidden=false;R.classList.add("lbo");document.body.style.overflow="hidden";if(window.Organ)Organ.photo(li)}
  function shut(){lb.hidden=true;R.classList.remove("lbo");document.body.style.overflow="";if(window.Organ)Organ.hush()}
  all.forEach((im,i)=>im.onclick=()=>{if(im.dataset.egg)return portal(im);ph=[...im.closest(".gal").querySelectorAll(".ph img")];show(ph.indexOf(im))});
  /* hidden easter egg: a photo with data-egg="URL" does not open the viewer – the screen tears and a friend's site opens in a new tab */
  function portal(im){const v=document.createElement("div");v.className="tear";document.body.appendChild(v);
    const w=window.open("about:blank","_blank");if(w)w.opener=null;
    setTimeout(()=>{if(w)w.location.href=im.dataset.egg;else location.href=im.dataset.egg},650);setTimeout(()=>v.remove(),1100)}
  $("lbx").onclick=shut;$("lbp").onclick=()=>show(ci-1);$("lbn").onclick=()=>show(ci+1);
  lb.onclick=e=>{if(e.target===lb)shut()};li.onclick=()=>lb.classList.toggle("z");
  const pan=(x,y)=>{if(lb.classList.contains("z"))li.style.transformOrigin=`${x/innerWidth*100}% ${y/innerHeight*100}%`};
  lb.onmousemove=e=>pan(e.clientX,e.clientY);
  let sx=0;lb.addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});
  lb.addEventListener("touchmove",e=>pan(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
  lb.addEventListener("touchend",e=>{if(lb.classList.contains("z"))return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)show(ci+(dx<0?1:-1))});
  addEventListener("keydown",e=>{if(lb.hidden)return;if(e.key==="Escape")shut();if(e.key==="ArrowLeft")show(ci-1);if(e.key==="ArrowRight")show(ci+1)},{signal:sig})});

/* bandcamp players: <button data-bc="EmbeddedPlayer URL" data-big> loads the player only when clicked */
Page.add(()=>document.querySelectorAll("button[data-bc]").forEach(b=>b.onclick=()=>{const f=document.createElement("iframe");f.src=b.dataset.bc;f.title=b.dataset.title||"Bandcamp player";f.allow="autoplay";if(b.hasAttribute("data-big"))f.className="big";b.replaceWith(f)}));

/* quick links: smooth scroll for links to a section on the same page */
Page.add(()=>document.querySelectorAll('#nav a[href^="#"]').forEach(a=>a.onclick=e=>{const t=document.querySelector(a.getAttribute("href"));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:rm?"auto":"smooth",block:"start"})}));

/* listen button (plays the audio element #au) */
Page.add(()=>{const au=$("au"),sb=$("snd");if(!au||!sb)return;
  sb.onclick=()=>{if(au.paused){au.play().catch(()=>{});sb.firstChild.textContent="● listening ";sb.setAttribute("aria-pressed","true")}else{au.pause();sb.firstChild.textContent="◌ listen ";sb.setAttribute("aria-pressed","false")}}});

/* easter egg: the eye does not like being clicked */
Page.add(sig=>{const e=$("eye"),m=$("eyemsg");if(!e||!m)return;let t;
  e.addEventListener("click",ev=>{ev.stopPropagation();ev.preventDefault();m.hidden=false;m.style.animation="none";void m.offsetWidth;m.style.animation="";
  clearTimeout(t);t=setTimeout(()=>m.hidden=true,2600)});addEventListener("click",()=>{m.hidden=true},{signal:sig})});

/* moving grain: jumps to a new place about 7 times a second (same steps as the old CSS animation).
   Done here so the browser only draws a new frame when the grain jumps, not 60 times a second. */
Page.add(sig=>{const g=document.querySelector(".grain");if(!g||rm)return;
  const P=[[0,0],[-6,4],[4,-8],[-8,-2],[6,6]];let i=0;
  const t=setInterval(()=>{if(document.hidden)return;i=(i+1)%P.length;g.style.transform=`translate3d(${P[i][0]}vw,${P[i][1]}vh,0)`},150);
  sig.addEventListener("abort",()=>clearInterval(t))});

/* Hellfire (data-burn on <html>): the deeper you scroll, the further the page burns in from its edges.
   A charred rim, a glowing seam, a brown scorch in front of it. Drawn small and stretched, so it stays soft and cheap. */
Page.add(sig=>{if(!R.hasAttribute("data-burn"))return;
  const cv=document.createElement("canvas");cv.id="burn";cv.setAttribute("aria-hidden","true");document.body.appendChild(cv);sig.addEventListener("abort",()=>cv.remove());
  const c=cv.getContext("2d");let W=0,H=0,F=null,img=null,run=true;sig.addEventListener("abort",()=>run=false);
  function hash(x,y){let h=x*374761393+y*668265263;h=(h^h>>>13)*1274126177;return((h^h>>>16)>>>0)/4294967296}
  function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t),u=s(xf),v=s(yf);
    return(hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v}
  function size(){const a=innerWidth/innerHeight;W=Math.round(Math.min(260,Math.max(140,170*Math.sqrt(a))));H=Math.round(W/a);cv.width=W;cv.height=H;img=c.createImageData(W,H);F=new Float32Array(W*H);
    /* how far each point is from the edge (0 at the edge), roughened by noise so the fire eats in unevenly */
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const nx=x/W,ny=y/H,e=Math.min(nx,1-nx,ny*.85+.0,(1-ny)*1.15)*2,
      n=vn(nx*7,ny*7/a*1.6)*.55+vn(nx*19,ny*19/a*1.6)*.3+vn(nx*48,ny*48/a*1.6)*.15;F[y*W+x]=e*.9+n*.42}}
  size();addEventListener("resize",size,{signal:sig});
  let last=0,lastT=-1;
  function draw(now){if(!run)return;requestAnimationFrame(draw);if(now-last<90)return;last=now;
    const m=Math.max(1,R.scrollHeight-innerHeight),d=Math.min(1,Math.max(0,scrollY/m)),T=-.12+d*.54,tt=now/1000;
    if(T<=.06){if(lastT>.06)c.clearRect(0,0,W,H);lastT=T;return}lastT=T;
    const D=img.data;
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const df=F[i]-T,o=i*4;
      if(df< -.014){const k=Math.min(1,-df/.05);D[o]=6+8*(1-k);D[o+1]=3;D[o+2]=2;D[o+3]=255*(.82+.16*k)}          /* char */
      else if(df<0){D[o]=70;D[o+1]=48;D[o+2]=36;D[o+3]=225}                                                     /* curled rim */
      else if(df<.028){const g=1-df/.028,fl=.6+.4*vn(x*.35+tt*3,y*.35-tt*2);                                    /* glowing seam */
        D[o]=255*Math.min(1,g*fl*1.2);D[o+1]=255*g*g*fl*.42;D[o+2]=255*g*g*g*fl*.1;D[o+3]=255*Math.min(1,g*1.1)}
      else if(df<.085){const k=1-(df-.028)/.057;D[o]=46;D[o+1]=16;D[o+2]=5;D[o+3]=150*k*k}                      /* scorch */
      else D[o+3]=0}
    c.putImageData(img,0,0)}
  requestAnimationFrame(draw)});

/* ================= parts that stay across pages ================= */

/* grain trail: the cursor leaves a fading smear of grain (colours via data-trail="r,g,b" on <html>) */
(()=>{const cv=$("trail");if(!cv)return;cv.dataset.keep="";const c=cv.getContext("2d");let box=null,pts=[],dpr=1,run=false,lx=null,ly=null;
  const size=()=>{dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;box=null};size();addEventListener("resize",size);
  addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const x=e.clientX,y=e.clientY,now=performance.now();
    if(lx===null){lx=x;ly=y}const dx=x-lx,dy=y-ly,steps=Math.max(1,Math.hypot(dx,dy)/6|0);
    for(let k=1;k<=steps;k++)pts.push({x:lx+dx*k/steps,y:ly+dy*k/steps,t:now,r:8+Math.random()*16});
    lx=x;ly=y;if(pts.length>260)pts.splice(0,pts.length-260);if(!run){run=true;requestAnimationFrame(draw)}},{passive:true});
  document.addEventListener("pointerleave",()=>{lx=ly=null});
  /* specks are sorted into 16 brightness steps (light and dark) and each step is filled at once */
  const L=16,lt=[...Array(L)].map(()=>[]),dk=[...Array(L)].map(()=>[]);
  /* only the area the trail covered last time is wiped (the canvas is the size of the screen, wiping all of it was most of the work) */
  const wipe=()=>{if(box)c.clearRect(box[0],box[1],box[2]-box[0],box[3]-box[1]);box=null};
  function draw(now){wipe();pts=pts.filter(p=>now-p.t<1100);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const light=R.dataset.trail||"232,228,220";
    for(let i=0;i<L;i++){lt[i].length=0;dk[i].length=0}
    for(const p of pts){const age=(now-p.t)/1100,a=1-age,n=rm?4:9,spread=p.r*(.5+age*1.4),li=Math.min(L-1,a*L|0);
      for(let k=0;k<n;k++){const ang=Math.random()*6.283,rr=Math.random()*spread,s=(Math.random()<.8?1:2)*dpr;
        const x=(p.x+Math.cos(ang)*rr)*dpr,y=(p.y+Math.sin(ang)*rr)*dpr;(Math.random()<.55?lt:dk)[li].push(x,y,s);
        if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}}
    if(x1>=x0)box=[Math.floor(x0)-2,Math.floor(y0)-2,Math.ceil(x1)+6,Math.ceil(y1)+6];
    for(let i=0;i<L;i++){const a=(i+.5)/L;
      for(const [B,col] of [[lt[i],`rgba(${light},${(a*.75).toFixed(3)})`],[dk[i],`rgba(0,0,0,${(a*.85).toFixed(3)})`]]){if(!B.length)continue;
        c.fillStyle=col;c.beginPath();for(let j=0;j<B.length;j+=3)c.rect(B[j],B[j+1],B[j+2],B[j+2]);c.fill()}}
    if(pts.length)requestAnimationFrame(draw);else{run=false;wipe()}}})();

/* fixed layers that every page shares (the veil of the page change) */
const layer=(id,z)=>{const d=document.createElement("div");d.id=id;d.dataset.keep="";d.setAttribute("aria-hidden","true");document.body.appendChild(d);return d};

/* ---------- page changes ----------
   A click on a link to another page of this site does not reload: the new page is fetched and put in place,
   while the sound (organ.js) and the wind box stay. So pipes that are sounding ring on through the change.
   Opened from the folder (file://) or if anything goes wrong, the browser simply loads the page as usual. */
(()=>{if(location.protocol==="file:"||!history.pushState||!window.DOMParser||!window.fetch)return;
  try{history.scrollRestoration="manual"}catch(e){}
  const veil=layer("veil");let busy=0,shown=location.pathname+location.search;
  const isPage=u=>/\/$|\.html?$/i.test(u.pathname)||!/\.[a-z0-9]{2,5}$/i.test(u.pathname);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  document.addEventListener("click",e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest&&e.target.closest("a[href]");if(!a||(a.target&&a.target!=="_self")||a.hasAttribute("download"))return;
    const u=new URL(a.href,location.href);if(u.origin!==location.origin||!isPage(u))return;
    if(u.pathname+u.search===shown){if(u.hash)return;e.preventDefault();scrollTo({top:0,behavior:rm?"auto":"smooth"});return}
    e.preventDefault();go(u.href,true)});
  addEventListener("popstate",e=>{if(location.pathname+location.search===shown)return;go(location.href,false,e.state&&e.state.y)});
  addEventListener("scroll",()=>{clearTimeout(veil._s);veil._s=setTimeout(()=>{try{history.replaceState({...(history.state||{}),y:scrollY},"")}catch(e){}},200)},{passive:true});

  async function go(url,push,y){const my=++busy;R.classList.add("going");
    const [res]=await Promise.all([fetch(url,{credentials:"same-origin"}).catch(()=>null),wait(rm?0:260)]);
    if(my!==busy)return;
    if(!res||!res.ok||!/html/i.test(res.headers.get("content-type")||"")){location.href=url;return}
    let doc;try{doc=new DOMParser().parseFromString(await res.text(),"text/html")}catch(e){location.href=url;return}
    if(my!==busy)return;
    if(!doc.querySelector('script[src*="site.js"]')){location.href=url;return}
    const fin=new URL(res.url||url);fin.hash=new URL(url).hash;
    if(push){try{history.replaceState({...(history.state||{}),y:scrollY},"")}catch(e){}history.pushState({y:0},"",fin.href)}
    /* organ.js not loaded yet (the visit started on a page without it): load it first */
    if(doc.querySelector('script[src*="organ.js"]')&&!window.Organ)await new Promise(r=>{const s=document.createElement("script");s.src=ROOT+"assets/organ.js";s.onload=s.onerror=r;document.head.appendChild(s)});
    try{swap(doc)}catch(e){console.error(e);location.reload();return}
    shown=location.pathname+location.search;
    const h=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const sb=R.style.scrollBehavior;R.style.scrollBehavior="auto";if(h)h.scrollIntoView();else scrollTo(0,y||0);R.style.scrollBehavior=sb;
    const main=document.querySelector("main");if(main){main.setAttribute("tabindex","-1");main.focus({preventScroll:true})}
    requestAnimationFrame(()=>R.classList.remove("going"))}

  function swap(doc){Page.stop();
    if(window.Organ)Organ.hush();R.classList.remove("lbo");document.body.style.overflow="";
    /* head: everything but the shared scripts and the stylesheet */
    const keepHead=n=>n.matches&&n.matches('script[src],link[rel="stylesheet"],meta[charset],meta[name="viewport"]');
    [...document.head.children].forEach(n=>{if(!keepHead(n))n.remove()});
    [...doc.head.children].forEach(n=>{if(!keepHead(n))document.head.appendChild(document.importNode(n,true))});
    document.title=doc.title;
    /* <html> attributes (language, root folder, colour, brightness, trail, burn) */
    ["lang","data-root","data-bg","data-bright","data-trail","data-burn"].forEach(a=>{const v=doc.documentElement.getAttribute(a);v===null?R.removeAttribute(a):R.setAttribute(a,v)});
    /* body: the page's own parts are exchanged, the shared layers stay */
    [...document.body.children].forEach(n=>{if(!n.hasAttribute("data-keep"))n.remove()});
    const scripts=[],frag=document.createDocumentFragment();
    doc.body.querySelectorAll("script").forEach(s=>{if(!s.src)scripts.push(s.textContent);s.remove()});
    [...doc.body.children].forEach(n=>{if(n.id!=="trail")frag.appendChild(document.importNode(n,true))});
    document.body.prepend(frag);
    /* inline scripts of the new page: 'DOMContentLoaded' has already happened, so it is answered right away */
    const q=[],wA=window.addEventListener,dA=document.addEventListener;
    const shim=function(t,f,o){if(t==="DOMContentLoaded"||t==="load"){q.push(f);return}return(this===document?dA:wA).call(this,t,f,o)};
    Page.run();
    window.addEventListener=shim;document.addEventListener=shim;
    try{scripts.forEach(code=>{const s=document.createElement("script");s.textContent="(function(){"+code+"\n}).call(window)";document.body.appendChild(s)})}
    finally{window.addEventListener=wA;document.addEventListener=dA}
    q.forEach(f=>{try{f.call(document,new Event("DOMContentLoaded"))}catch(e){console.error(e)}})}})();
