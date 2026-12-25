{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),mod=(a,n)=>((a%n)+n)%n;
const make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
/* U: one pixel of the 1920 slide. K: one screen pixel, smaller on small screens. The page is always the wide desktop one */
let U=1,K=1,VH=innerHeight,T0=0;
const probe=make('div','');probe.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:calc(var(--u)*100);height:var(--vh);margin-top:var(--T);border-left:calc(var(--k)*100) solid;box-sizing:content-box';document.body.append(probe);
const measure=()=>{const b=probe.getBoundingClientRect();K=parseFloat(getComputedStyle(probe).borderLeftWidth)/100;U=probe.clientWidth?parseFloat(getComputedStyle(probe).width)/100:U;VH=b.height;T0=b.top};measure();

/* ---------- sheets: where each page arrives, and how far it has risen ---------- */
const RIDGE={
  A:[[0,108],[.14,0],[.223,108],[.383,30],[.664,108],[.9025,0],[.981,72],[1,50]],
  B:[[0,80],[.169,22],[.375,74],[.438,31],[.5125,43],[.648,0],[.788,44],[.92,22],[1,52]]};
const sheets=$$('.sheet').map(el=>{const r=RIDGE[el.dataset.ridge];return{el,r,o:r&&r.map(()=>({y:0,v:0})),q:0,at:0,from:0,sig:'',lipEl:$('.bg',el).appendChild(make('div',el.classList.contains('fire')?'lip':''))}});
const layout=()=>{
  let f=0;sheets.forEach((s,i)=>{const h=s.el.offsetHeight,P=parseFloat(getComputedStyle(s.el).paddingTop),m=parseFloat(getComputedStyle(s.el).marginTop);f+=m;s.P=P;s.h=h;s.el.style.setProperty('--t',Math.min(-P,VH-h)+'px');s.at=Math.max(0,f+P);s.from=f-VH;f+=h;
    if(s.r){if(!s.cast){s.cast=make('canvas','cast');s.el.before(s.cast)}
      const up=190*U,H=P+up;s.cast.style.top=T0+s.at-P-up+'px';s.cast.style.height=H+'px';s.cast.width=Math.ceil(s.el.clientWidth/3);s.cast.height=Math.ceil(H/3);s.sig=''}});
  const z=sheets.at(-1);z.at=Math.min(z.at,maxY());
};
const jobs=[],loop=(el,fn)=>jobs.push({s:sheets.findIndex(s=>s.el.contains(el)),fn});
const mouse={x:-999,y:-999};addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY},{passive:true});
let sy=scrollY,sv=0,last=performance.now(),acc=0;
const place=()=>{sheets.forEach((s,i)=>{s.q=i?clamp((scrollY-s.from)/Math.max(1,s.at-s.from),0,1):1})};
/* the soft shadow of a torn edge: a real blur, drawn at a third of the size so it costs next to nothing */
const shade=(s,W)=>{const c=s.cast,g=c.getContext('2d'),z=c.width/W,far=c.width*3,pt=(x,y)=>g.lineTo(x*z-far,(y+190*U)*z),y=i=>s.r[i][1]*U+s.o[i].y,n=s.r.length-1;
  g.clearRect(0,0,c.width,c.height);g.beginPath();pt(-300*U,y(0));s.r.forEach((p,i)=>pt(p[0]*W,y(i)));pt(W+300*U,y(n));pt(W+300*U,900*U);pt(-300*U,900*U);g.closePath();
  g.fillStyle='#000';g.shadowOffsetX=far;for(const[blur,a]of[[84,.34],[26,.26]]){g.shadowBlur=blur*U*z;g.shadowColor=`rgba(20,6,4,${a})`;g.fill()}};
/* the torn edge: peaks lift toward the pointer and stretch with the speed of the scroll */
const edge=s=>{
  if(!s.r)return;const live=s.q>0&&s.q<1.001;if(!live)return;
  const W=s.el.clientWidth,k=U,top=s.el.getBoundingClientRect().top;
  s.r.forEach((p,i)=>{const n=s.o[i];let to=0;
    if(!calm&&s.q<1){const near=Math.max(0,1-Math.hypot((mouse.x-p[0]*W)/(230*K),(mouse.y-top-p[1]*k)/(190*K)));to=-near*46*k-clamp(sv,-60,60)*(i%2?.9:.35)*k}
    n.v=(n.v+(to-n.y)*.08)*.84;n.y+=n.v});
  const sig=s.r.map((p,i)=>`${(p[0]*100).toFixed(2)}% ${(p[1]*k+s.o[i].y).toFixed(1)}px`).join(',');
  if(sig!==s.sig){s.sig=sig;s.el.style.clipPath=`polygon(${sig},100% 100%,0 100%)`;shade(s,W)}
  const lip=(1-clamp((s.q-.35)/.65,0,1)).toFixed(2);if(lip!==s.lip){s.lip=lip;s.lipEl.style.opacity=lip}
};
const seen=i=>sheets[i].q>0&&!(sheets[i+1]&&sheets[i+1].q>=1);
/* pages nobody can see are not drawn; the neighbours stay reachable with the keyboard */
const show_=()=>{let c=0;sheets.forEach((s,i)=>{if(s.q>0)c=i});sheets.forEach((s,i)=>{const o=seen(i)?'':'0',v=Math.abs(i-c)>2?'hidden':'';if(o!==s.op){s.op=o;s.el.style.opacity=o;if(s.cast)s.cast.style.visibility=o?'hidden':''}if(v!==s.vis){s.vis=v;s.el.style.visibility=v}})};
const tick=t=>{
  acc=Math.min(acc+t-last,50);last=t;let n=0;while(acc>=16.6&&n<3){acc-=16.667;n++}
  if(n){const y=scrollY;sv+=((y-sy)/n-sv)*.35;sy=y;place();sheets.forEach(edge);show_();bead();for(const j of jobs)if(seen(j.s))j.fn(n,sheets[j.s])}
  requestAnimationFrame(tick);
};
const go=id=>{const i=sheets.findIndex(s=>s.el.id===id);if(i<0)return;scrollTo({top:sheets[i].at,behavior:calm?'auto':'smooth'})};
addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(a){e.preventDefault();if(!e.defaultPrevented||!a._moved)go(a.hash.slice(1))}});
addEventListener('keydown',e=>{const d={PageDown:1,PageUp:-1}[e.key];if(!d||e.target.closest('dialog'))return;e.preventDefault();const y=scrollY,l=sheets.map(s=>s.at),t=d>0?l.find(v=>v>y+8):l.filter(v=>v<y-8).pop();if(t!=null)scrollTo({top:t,behavior:calm?'auto':'smooth'})});
/* tabbing into a covered page brings that page up */
addEventListener('focusin',e=>{const i=sheets.findIndex(s=>s.el.contains(e.target));if(i<0||!e.target.matches(':focus-visible'))return;if(sheets[i].q<.98||(sheets[i+1]&&sheets[i+1].q>.6))scrollTo({top:sheets[i].at,behavior:'auto'})});

/* ---------- the scrollbar: string, pins, star ---------- */
const nav=$('#string'),beadEl=$('#bead');let beadY=0,beadA=0,held=false;
const pads=()=>[64*K,VH-64*K];
$('#pins').innerHTML=sheets.filter(s=>s.el.dataset.name).map(s=>`<a href="#${s.el.id}" aria-label="${s.el.dataset.name}"><span class="plate">${s.el.dataset.name}</span></a>`).join('');
const maxY=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
const setPins=()=>{const [a,b]=pads(),L=sheets.filter(s=>s.el.dataset.name);$$('#pins a').forEach((p,i)=>p.style.top=a+(b-a)*clamp(L[i].at/maxY(),0,1)+'px')};
const bead=()=>{const [a,b]=pads(),to=a+(b-a)*clamp(scrollY/maxY(),0,1),y0=beadY;beadY=held||calm?to:beadY+(to-beadY)*.3;beadA+=(beadY-y0)*3;
  const x=clamp(-Math.abs(sv)*.28,-14,0)*K,W=nav.clientWidth-29*K;beadEl.style.transform=`translate(${x.toFixed(1)}px,${beadY.toFixed(1)}px) rotate(${beadA.toFixed(1)}deg)`;
  const d=`M${W} 0V${a}Q${(W+x*.2).toFixed(1)} ${((a+beadY)/2).toFixed(1)} ${(W+x).toFixed(1)} ${beadY.toFixed(1)}Q${(W+x*.2).toFixed(1)} ${((b+beadY)/2).toFixed(1)} ${W} ${b}V${VH}`;$$('path',nav).forEach(p=>p.setAttribute('d',d))};

/* ---------- drag helper: start/move/end plus tap ---------- */
const drag=(el,{ok,start,move,end,tap})=>{
  el.addEventListener('pointerdown',e=>{
    if(e.button||(ok&&!ok(e)))return;el._moved=false;
    const x0=e.clientX,y0=e.clientY;let on=false,px=x0,py=y0,vx=0,vy=0,lt=e.timeStamp;
    const mv=m=>{
      if(m.pointerId!==e.pointerId)return;
      const dx=m.clientX-x0,dy=m.clientY-y0;
      if(!on){if(Math.hypot(dx,dy)<5)return;on=true;el._moved=true;try{el.setPointerCapture(e.pointerId)}catch{}start?.(e)}
      const dt=Math.max(1,m.timeStamp-lt);vx=vx*.6+(m.clientX-px)/dt*16.7*.4;vy=vy*.6+(m.clientY-py)/dt*16.7*.4;
      px=m.clientX;py=m.clientY;lt=m.timeStamp;move?.({dx,dy,vx,vy,x:px,y:py});
    };
    const up=u=>{
      if(u.pointerId!==e.pointerId)return;
      for(const [n,f] of [['pointermove',mv],['pointerup',up],['pointercancel',up]])removeEventListener(n,f);
      if(on){if(u.timeStamp-lt>90)vx=vy=0;end?.({vx,vy,x:px,y:py,cancel:u.type==='pointercancel'});}
      else if(u.type==='pointerup')tap?.(u);
    };
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  });
  el.addEventListener('click',e=>{if(el._moved){e.preventDefault();e.stopPropagation()}},true);el.addEventListener('dragstart',e=>e.preventDefault());
};
{let y0;drag(beadEl,{start:()=>{y0=beadY;held=true},move:m=>{const [a,b]=pads();scrollTo({top:clamp((y0+m.dy-a)/(b-a),0,1)*maxY(),behavior:'instant'})},end:()=>held=false,tap:()=>{}})}
/* ---------- colour ramp and the paper star from the deck ---------- */
const ramp=[[0,255,219,0],[.3,217,121,10],[.62,176,18,16],[1,84,12,15]];
const hue=t=>{t=clamp(t,0,1);let i=0;while(i<2&&t>ramp[i+1][0])i++;const a=ramp[i],b=ramp[i+1],k=(t-a[0])/(b[0]-a[0]);return`rgb(${[1,2,3].map(n=>Math.round(a[n]+(b[n]-a[n])*k))})`};
let gid=0;
const starSVG=(a,b)=>{const id='g'+gid++;return`<svg viewBox="-50 -50 100 100"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="25" y1="-45" x2="-20" y2="45"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path fill="url(#${id})" d="${[0,1,2,3,4,5,6].map(i=>{const r=i*Math.PI*2/7,c=Math.cos(r),s=Math.sin(r);return'M'+[[-6,4],[-11,-48],[11,-48],[6,4]].map(([x,y])=>`${(x*c-y*s).toFixed(1)} ${(x*s+y*c).toFixed(1)}`).join('L')+'Z'}).join('')}"/></svg>`};
const burst=(x,y,n=12)=>{
  if(calm)return;
  for(let i=0;i<n;i++){const b=make('div','bit',starSVG(hue(rnd(0,.3)),hue(rnd(.3,.8))));document.body.append(b);
    const a=i/n*6.28+rnd(-.3,.3),d=rnd(70,190)*Math.max(K,.5);
    b.animate([{transform:`translate(${x}px,${y}px) scale(.2)`},{transform:`translate(${x+Math.cos(a)*d}px,${y+Math.sin(a)*d-40}px) rotate(${rnd(-300,300)}deg) scale(1.1)`,offset:.55},{transform:`translate(${x+Math.cos(a)*d*1.2}px,${y+Math.sin(a)*d+90}px) rotate(${rnd(-500,500)}deg) scale(0)`}],{duration:rnd(700,1100),easing:'cubic-bezier(.15,.7,.4,1)'}).onfinish=()=>b.remove()}
};

/* ---------- physics stage for the letters ---------- */
const M=window.Matter;
class Stage{
  constructor(el,build,gate=0){this.el=el;this.build=build;this.items=[];this.reset(true);loop(el,(n,s)=>{if(s.q<gate)return;const r=el.getBoundingClientRect();this.mx=mouse.x-r.left;this.my=mouse.y-r.top;while(n--)this.step();this.paint();this.extra?.()})}
  reset(first){
    this.el.replaceChildren();const b=this.build(this.el.clientWidth,this.el.clientHeight);this.items=b.items;
    if(M){this.eng=M.Engine.create({positionIterations:8});this.eng.gravity.y=1.25*K;
      const S={isStatic:true,friction:.6,restitution:.3},W=this.el.clientWidth,H=this.el.clientHeight,w=this.eng.world;
      const solid=[M.Bodies.rectangle(-60,H/2-600,120,H*2+2400,S),M.Bodies.rectangle(W+60,H/2-600,120,H*2+2400,S),M.Bodies.rectangle(W/2,H+70,W+400,140,S)];
      for(const g of b.grounds||[b.ground])for(let i=1;i<g.length;i++){const [x,y]=g[i-1],[X,Y]=g[i],a=Math.atan2(Y-y,X-x),L=Math.hypot(X-x,Y-y);solid.push(M.Bodies.rectangle((x+X)/2-Math.sin(a)*30,(y+Y)/2+Math.cos(a)*30,L+8,60,{...S,angle:a}))}
      for(const s of b.solids||[])solid.push(s.r?M.Bodies.circle(s.x,s.y,s.r,S):M.Bodies.rectangle(s.x,s.y,s.w,s.h,{...S,chamfer:{radius:s.c||0}}));
      for(const s of b.guards||[])solid.push(M.Bodies.rectangle(s.x,s.y,s.w,s.h,{...S,friction:0,collisionFilter:{category:2}}));
      M.Composite.add(w,solid);
      
    }
    this.items.forEach((it,i)=>{
      this.el.append(it.el);Object.assign(it,{vx:0,vy:0,va:0,wait:first&&!calm?i*5:0});
      Object.assign(it,it.home);if(first&&!calm&&!b.free){it.y=-260*K;it.a=rnd(-1,1)}
      if(M){const o={friction:b.free?.8:.5,restitution:b.free?.28:.42,density:.0016,frictionAir:.012};
        it.body=it.round?M.Bodies.polygon(0,0,14,it.w/2,o):M.Bodies.rectangle(0,0,it.w,it.h,{...o,chamfer:{radius:Math.min(it.w,it.h)*.12}});
        if(it.round&&it.h!==it.w)M.Body.scale(it.body,1,it.h/it.w);
        M.Composite.add(this.eng.world,it.body)}
      this.hold(it);
      if(b.free)it.later=8+i*13;
      drag(it.el,{start:e=>{this.loose(it);const r=this.el.getBoundingClientRect(),p=it.body.position,x=e.clientX-r.left,y=e.clientY-r.top,c=Math.cos(-it.body.angle),s=Math.sin(-it.body.angle),dx=x-p.x,dy=y-p.y;
          it.con=M&&M.Constraint.create({pointA:{x,y},bodyB:it.body,pointB:{x:dx,y:dy},stiffness:.16,damping:.12,length:0});M.Composite.add(this.eng.world,it.con);it.el.style.zIndex=9;it.body.collisionFilter.mask=~2},
        move:m=>{const r=this.el.getBoundingClientRect();it.con.pointA={x:clamp(m.x-r.left,5,r.width-5),y:clamp(m.y-r.top,-200,r.height-5)}},
        end:()=>{M.Composite.remove(this.eng.world,it.con);it.con=null;this.changed?.()},
        tap:()=>{this.loose(it);M.Body.setVelocity(it.body,{x:rnd(-7,7)*K,y:-15*K});M.Body.setAngularVelocity(it.body,rnd(-.2,.2));0;this.changed?.()}});
    });
    this.paint();
  }
  hold(it){it.free=false;if(M){M.Body.setStatic(it.body,true);it.body.isSensor=true}}
  loose(it){if(it.free||!M)return;it.free=true;it.later=0;it.body.isSensor=false;M.Body.setPosition(it.body,{x:it.x,y:it.y});M.Body.setAngle(it.body,it.a);M.Body.setStatic(it.body,false);M.Body.setVelocity(it.body,{x:0,y:0});M.Body.setAngularVelocity(it.body,0)}
  drop(){this.items.forEach((it,i)=>setTimeout(()=>{this.loose(it);if(M){M.Body.setVelocity(it.body,{x:rnd(-5,5)*K,y:rnd(-9,-2)*K});M.Body.setAngularVelocity(it.body,rnd(-.12,.12))}},i*55))}
  gather(){this.items.forEach((it,i)=>{const p=it.body.position;Object.assign(it,{x:p.x,y:p.y,a:Math.atan2(Math.sin(it.body.angle),Math.cos(it.body.angle)),vx:0,vy:0,va:0,wait:i*3});this.hold(it);it.el.style.zIndex=''})}
  kick(v){if(!M)return;this.items.forEach(it=>{if(it.free&&!it.con)M.Body.setVelocity(it.body,{x:it.body.velocity.x+rnd(-.3,.3)*v,y:it.body.velocity.y-Math.abs(v)*rnd(.2,.5)})})}
  step(){
    const lo=this.items.some(i=>i.free);if(lo!==this.lo){this.lo=lo;this.el.parentNode.classList.toggle('loose',lo)}
    for(const it of this.items){
      if(it.free){const b=it.body,s=b.speed;if(s>42)M.Body.setVelocity(b,{x:b.velocity.x*42/s,y:b.velocity.y*42/s});if(b.position.y>this.el.clientHeight+90){M.Body.setPosition(b,{x:this.el.clientWidth/2,y:-80})}continue}
      if(it.later&&!--it.later){this.loose(it);continue}
      if(it.wait-->0)continue;
      /* letters lean away from the pointer, like paper in the wind of a hand */
      const dx=it.home.x-this.mx,dy=it.home.y-this.my,d=Math.hypot(dx,dy)||1,f=calm?0:Math.max(0,1-d/(230*K))*44*K;
      it.vx=(it.vx+(it.home.x+dx/d*f-it.x)*.045)*.83;it.vy=(it.vy+(it.home.y+dy/d*f-it.y)*.045)*.83;it.va=(it.va+(it.home.a+(dx>0?1:-1)*f/K*.006-it.a)*.06)*.84;
      it.x+=it.vx;it.y+=it.vy;it.a+=it.va;
    }
    if(M&&lo)M.Engine.update(this.eng,16.667);
  }
  /* a slap on the paper: everything near the point flies off */
  blast(x,y){for(const it of this.items){const dx=it.x-x,dy=it.y-y,d=Math.hypot(dx,dy)||1,f=Math.max(.25,1-d/(900*K))*K;
    if(it.free){if(!it.con){M.Body.setVelocity(it.body,{x:dx/d*26*f,y:dy/d*20*f-9*f});M.Body.setAngularVelocity(it.body,rnd(-.25,.25))}}
    else{it.vx+=dx/d*62*f;it.vy+=dy/d*62*f;it.va+=rnd(-.3,.3)}}}
  paint(){for(const it of this.items){if(it.free){it.x=it.body.position.x;it.y=it.body.position.y;it.a=it.body.angle}
    it.el.style.transform=`translate(${(it.x-it.pw/2).toFixed(1)}px,${(it.y-it.ph/2).toFixed(1)}px) rotate(${it.a.toFixed(3)}rad)`}}
}
/* a paper-cut letter painted once on its own canvas */
const letter=(ch,h,t,x,y,deg)=>{
  const c=make('canvas',''),g=c.getContext('2d'),d=clamp((devicePixelRatio||1)*1.25,1.5,3),F=s=>`900 ${s}px "Londrina Solid","Arial Black",sans-serif`;
  g.font=F(200);const m=g.measureText(ch),ih=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,fs=200*h/ih,k=fs/200;
  const w=(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)*k,p=20*K;
  c.width=(w+p*2)*d;c.height=(h+p*2)*d;c.style.width=w+p*2+'px';c.style.height=h+p*2+'px';
  g.scale(d,d);g.font=F(fs);const q=g.createLinearGradient(w*.2,0,w*.8,h+p*2);q.addColorStop(0,hue(t*.72));q.addColorStop(1,hue(t*.72+.38));
  g.shadowColor='#0000006e';g.shadowBlur=11*K*d;g.shadowOffsetX=4*K*d;g.shadowOffsetY=7*K*d;g.fillStyle=q;
  g.fillText(ch,p+m.actualBoundingBoxLeft*k,p+m.actualBoundingBoxAscent*k);
  return{el:c,w:w*.94,h:h*.96,pw:w+p*2,ph:h+p*2,round:ch==='O',home:{x,y,a:deg*Math.PI/180}};
};

/* ---------- letters on the first and last page ---------- */
const ground=(H)=>W=>RIDGE.A.map(p=>[p[0]*W,H-200*U+p[1]*U]);
/* the portrait uses the crop from Figma: 1069 x 1604 units, face centred near 571, 370 */
const stand=(img,x,y,k)=>{Object.assign(img.style,{left:x+'px',top:y+'px',width:1069*k+'px'});
  return[{x:x+571*k,y:y+365*k,r:112*k},{x:x+540*k,y:y+840*k,w:480*k,h:620*k,c:80*k}]};
const WORD=[['P',245,166,165,6],['O',314,265,168,-5],['R',377,178,122,-25],['T',462,194,193,5],['O',560,130,126,2],['F',655,112,122,-11],['O',712,192,128,17],['L',832,202,192,-4],['I',857,166,128,-3],['O',947,181,132,5]];
const END=[['T',138,288,170,5],['H',203,303,112,-6],['A',277,258,138,3],['N',374,280,172,5],['K',465,301,108,-4],['Y',612,277,168,14],['O',657,335,90,-4],['U',738,288,112,4]];
const heroBuild=(W,H)=>{
  const s=1.6*U,tl=$('.tl'),tr=$('.tr'),sol=stand($('#heroMan'),W/2-566*U,H-1064*U,U);
  tl.style.cssText=`left:${W/2-603*U}px;top:${H-453*U}px`;tr.style.cssText=`left:${W/2+297*U}px;top:${H-481*U}px`;
  return{ground:ground(H)(W),solids:sol,items:WORD.map(([c,x,y,h,a],i)=>letter(c,h*s,i/9,W/2-600*s+x*s,H-675*s+y*s,a))};
};
const endBuild=(W,H)=>{const s=1.6*U;
  return{ground:ground(H)(W),solids:stand($('#endMan'),Math.min(W/2+94*U,W-920*U),H-1195*U,U),
    items:END.map(([c,x,y,h,a],i)=>letter(c,h*s*1.04,i/7,W/2-600*s+x*s,H-675*s-20*U+y*s,a))};
};
/* the apps fall onto a string hung under Skills; what misses it lands on the next mountains */
const APPS=['t_figma.svg','t_illustrator.svg','t_capcut.svg','t_canva.webp','t_articulate.webp'];
let line_;
const toolBuild=(W,H)=>{const o=$('#toolStage').getBoundingClientRect(),b=$('#shelf').getBoundingClientRect(),x=b.left-o.left-70*U,y=b.top-o.top+88*U,w=436*U,n=10;
  line_=Array.from({length:n+1},(_,i)=>[x+w*i/n,y+84*U*4*(i/n)*(1-i/n)]);
  return{free:true,guards:[-9,w+9].map(d=>({x:x+d*1,y:y-150*U,w:18*U,h:330*U})),grounds:[line_,RIDGE.B.map(p=>[p[0]*W,H-150*U+p[1]*U])],items:APPS.map((f,i)=>{const e=make('div','tool',`<img src="assets/${f}" alt="" draggable="false">`),z=74*U;e.style.width=e.style.height=z+'px';
    return{el:e,w:z,h:z,pw:z,ph:z,home:{x:x+w*(.3+i*.1),y:calm?y-z*(1+i*.3):-90*U-i*170*U,a:rnd(-.7,.7)}}})}};
const stages=[];
loop($('#endStage'),(k,s)=>{const o=clamp((s.q-.2)/.18,0,1);$('#endStage').style.opacity=o;$('#endMan').style.opacity=o});
const boot=()=>{
  {const st=new Stage($('#toolStage'),toolBuild,.72),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.innerHTML='<path class="sh"/><path/><circle/><circle/>';let dip=0,dv=0;stages.push(st);
   const hop=it=>{st.loose(it);it.still=0;it.body.collisionFilter.mask=~2;const i=st.items.indexOf(it),p=it.body.position,t=58,g=.347*K,tx=line_[0][0]+436*U*(.3+i*.1),ty=line_[5][1]-150*U;M.Body.setVelocity(it.body,{x:(tx-p.x)/t*1.4,y:Math.max(-40*K,(ty-p.y)/t-.62*g*t)});M.Body.setAngularVelocity(it.body,rnd(-.28,.28))};
   st.extra=()=>{const [x0,y0]=line_[0],x1=line_[10][0];
     for(const it of st.items){if(!it.free||it.con)continue;const b=it.body,x=b.position.x,y=b.position.y,over=x>x0+it.w*.7&&x<x1-it.w*.7&&y<y0+20*U;
       /* the string keeps what lands on it, and strays hop back after a moment */
       if(over&&y>y0-280*U&&b.velocity.y>-2*K)b.collisionFilter.mask=-1;
       it.still=y>y0+120*U||x<x0||x>x1?(it.still||0)+(b.speed<.6*K+.2?1:0):0;if(it.still>110)hop(it)}
     if(!svg.isConnected)st.el.prepend(svg);let hit=0;for(const it of st.items){const vy=it.body.velocity.y;if(it.free&&it.pv>3*K&&vy<it.pv*.4&&it.y<line_[5][1]+20*U)hit+=it.pv;it.pv=vy}
     dv=(dv+hit*.35-dip*.16)*.86;dip+=dv;const d='M'+line_.map(([x,y],i)=>`${x.toFixed(1)} ${(y+dip*4*(i/10)*(1-i/10)).toFixed(1)}`).join('L');if(d!==st.d){st.d=d;$$('path',svg).forEach(p=>p.setAttribute('d',d));$$('circle',svg).forEach((c,i)=>{const p=line_[i*10];c.setAttribute('cx',p[0]);c.setAttribute('cy',p[1]);c.setAttribute('r',10*U)})}};
   /* Skills throws all of them back up; they come down on the string again */
   $('#shake').onclick=()=>st.items.forEach((it,i)=>setTimeout(()=>hop(it),i*110))}
  for(const [id,i] of [['#top',1],['#contact',2]])$(id).addEventListener('pointerdown',e=>{if(e.button||e.target.closest('a,button,canvas,.star'))return;const st=stages[i],r=st.el.getBoundingClientRect();st.blast(e.clientX-r.left,e.clientY-r.top);burst(e.clientX,e.clientY,9)});
  for(const [id,build,btn] of [['#heroStage',heroBuild,'#drop'],['#endStage',endBuild,'#again']]){const st=new Stage($(id),build),b=$(btn);stages.push(st);
    st.label=st.changed=()=>b.textContent=st.items.some(i=>i.free)?'Put them back':'Drop the letters';
    b.onclick=()=>{if(st.items.some(i=>i.free)){st.gather();b.textContent='Drop the letters'}else{st.drop();b.textContent='Put them back'}}}
  let cool=0;addEventListener('scroll',()=>{const n=performance.now();if(!calm&&Math.abs(sv)>22&&n-cool>250){cool=n;stages.forEach(s=>s.kick(clamp(Math.abs(sv)/4,0,14)*K))}},{passive:true});
};

/* ---------- anything held by a pin: swings, follows the hand, springs home ---------- */
const peg=(el,{ox=.5,oy=0,base=0,sway=.02,tap,back=.05}={})=>{
  const n={el,x:0,y:0,vx:0,vy:0,a:0,va:0,g:null,base,extra:0};
  n.home=()=>{n.hx=el.offsetLeft+el.offsetWidth*ox;n.hy=el.offsetTop+el.offsetHeight*oy};n.home();el.style.transformOrigin=`${ox*100}% ${oy*100}%`;
  drag(el,{start:()=>{n.sx=n.x;n.sy=n.y;n.g={x:n.x,y:n.y};n.grab?.()},move:m=>{n.g={x:n.sx+m.dx,y:n.sy+m.dy}},end:m=>{n.g=null;n.vx=clamp(m.vx,-40,40);n.vy=clamp(m.vy,-40,40)},tap:e=>{n.va+=.07;tap?.(e)}});
  loop(el,k=>{while(k--){const x0=n.x;
      if(n.g){n.x+=(n.g.x-n.x)*.45;n.y+=(n.g.y-n.y)*.45}else{n.vx=(n.vx-n.x*back)*.86;n.vy=(n.vy-n.y*back)*.86;n.x+=n.vx;n.y+=n.vy}
      n.va=(n.va+((n.x-x0)*sway-n.a)*.07)*.94;n.a=clamp(n.a+n.va,-.9,.9)}
    el.style.transform=`translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) rotate(${(n.a/Math.max(K,.3)+n.base*Math.PI/180+n.extra).toFixed(4)}rad)`});
  return n;
};
const NS='http://www.w3.org/2000/svg',sv_=(t,c)=>{const e=document.createElementNS(NS,t);if(c)e.setAttribute('class',c);return e};
const strings=(svg,links,pins,off=()=>[0,0])=>{
  const L=links.map(([a,b])=>{const s={a,b,x:0,y:0,vx:0,vy:0,p:[sv_('path','sh'),sv_('path'),sv_('path','hit')]};svg.append(...s.p);
    s.p[2].addEventListener('pointerenter',e=>{s.vy+=clamp(e.movementY||10,-18,18)*1.2;s.vx+=clamp(e.movementX||0,-18,18)});return s});
  const C=pins.map(([n,r])=>{const e=sv_('circle','cs'),c=sv_('circle');svg.append(e,c);return{c,e,n,r}});
  const pt=n=>typeof n==='function'?n():[n.hx+n.x,n.hy+n.y];
  loop(svg,k=>{for(const s of L){const [x,y]=pt(s.a),[X,Y]=pt(s.b),mx=(x+X)/2,my=(y+Y)/2;while(k-->0){}
      s.vx=(s.vx-s.x*.2)*.9;s.vy=(s.vy-s.y*.2)*.9;s.x+=s.vx;s.y+=s.vy;
      const d=`M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx+s.x*2).toFixed(1)} ${(my+s.y*2).toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)}`;s.p.forEach(p=>p.setAttribute('d',d))}
    for(const {c,e,n,r} of C){const [x,y]=pt(n);c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',r*U);e.setAttribute('cx',x-3*U);e.setAttribute('cy',y+6*U);e.setAttribute('r',r*U*1.1)}});
};
const pegs=[];
{const box=$('#aboutIn'),svg=$('.strings',box);
 const a=peg($('#p1'),{base:-4.17,tap:()=>box.classList.remove('swap')}),b=peg($('#p2'),{base:11.56,sway:.03,tap:()=>box.classList.toggle('swap')});pegs.push(a,b);
 a.grab=()=>box.classList.remove('swap');b.grab=()=>box.classList.add('swap');
 strings(svg,[[()=>[a.hx-1122*U,a.hy+456*U],a],[()=>[a.hx+524*U,a.hy-680*U],a],[a,b]],[[a,23],[b,15]]);
 const to=$('#tocIn'),n=$$('.node',to).map((e,i)=>peg(e,{sway:.012}));pegs.push(...n);
 strings($('.strings',to),[[n[0],n[1]],[n[1],n[2]]],n.map(x=>[x,15]));
 /* chapter plates swing level as their page arrives */
 $$('.huge').forEach(e=>{const p=peg(e,{oy:.5,sway:.006});pegs.push(p);loop(e,(k,s)=>{p.extra=calm?0:(1-clamp((s.q-.2)/.75,0,1))*-.3})});
}
/* paper stars roll as you scroll, and spin when flicked */
$$('.star').forEach(el=>{const s={x:0,y:0,vx:0,vy:0,a:0,va:0,g:null},r=+el.dataset.roll;
  drag(el,{start:()=>{s.sx=s.x;s.sy=s.y;s.g=1},move:m=>{s.g=[s.sx+m.dx,s.sy+m.dy];s.va+=m.vx*.03},end:m=>{s.g=null;s.vx=m.vx;s.vy=m.vy;s.va=clamp(m.vx+m.vy,-34,34)},tap:e=>{s.va+=26;burst(e.clientX,e.clientY,8)}});
  loop(el,(k,sh)=>{el.style.opacity=clamp((sh.q-.3)/.25,0,1);const nx=sheets[sheets.indexOf(sh)+1],roll=calm?0:((sh.q-1)+(nx?nx.q:0))*r*2;while(k--){if(s.g?.length){s.x+=(s.g[0]-s.x)*.4;s.y+=(s.g[1]-s.y)*.4}else{s.vx=(s.vx-s.x*.02)*.93;s.vy=(s.vy-s.y*.02)*.93;s.x+=s.vx;s.y+=s.vy}s.va*=.975;s.a+=s.va}
    el.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${(s.a+roll).toFixed(1)}deg)`})});

/* a picture that fails on a bad connection gets a second try */
const wait=ms=>new Promise(r=>setTimeout(r,ms)),get=u=>{const i=new Image();i.src=u;return i.decode().then(()=>i)};
addEventListener('error',e=>{const i=e.target;if(i instanceof HTMLImageElement&&i.src&&!i._again){i._again=1;setTimeout(()=>{i.src=i.src},2500)}},true);

/* ---------- the two title pages tear open under the pointer and show the work behind them ---------- */
$$('.tear').forEach(cv=>{
  const sec=cv.closest('.sheet'),vid=sec.id==='video',g=cv.getContext('2d');let pat=null,busy=false,P=[],lx,ly,d=1,demo=-1,clean=true;
  const src=vid?[1,2,3,4,5,6,7].map(i=>`assets/vid${i}.jpg`):['h_var1','j_s2','i_s5','h_ibu','i_s8','j_a4','h_newmo','i_s4','j_s25','h_maulid','i_flyer','h_1691','j_s4','h_sepatah'].map(f=>`assets/s/${f}.webp`);let imgs;
  const load=()=>{if(busy)return;busy=true;(imgs?Promise.resolve(imgs):Promise.all(src.map(u=>get(u).catch(()=>wait(2500).then(()=>get(u))).catch(()=>null))).then(a=>a.filter(Boolean))).then(I=>{if(!I.length)throw 0;imgs=I;
    d=Math.min(devicePixelRatio||1,1.5);const W=cv.width=Math.round(cv.clientWidth*d),H=cv.height=Math.round(cv.clientHeight*d),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    x.fillStyle=vid?'#1b0506':'#f0ede8';x.fillRect(0,0,W,H);x.translate(W/2,H/2);x.rotate(-.12);const h=(vid?300:400)*U*d,m=22*U*d;let n=0;
    for(let y=-h*2.4,r=0;y<H*.75;y+=h+m,r++)for(let X=-W*.68-r*h*.23;X<W*.68;){const i=I[n++%I.length],w=h*i.naturalWidth/i.naturalHeight;x.fillStyle='#0003';x.fillRect(X+5*U*d,y+9*U*d,w,h);x.drawImage(i,X,y,w,h);X+=w+m}
    pat=g.createPattern(c,'no-repeat')}).catch(()=>setTimeout(()=>{busy=false},5000))};
  const add=(x,y,r)=>{const n=15,s=Array.from({length:n},(_,i)=>[Math.cos(i/n*6.283),Math.sin(i/n*6.283),rnd(.78,1.12)]);P.push({x,y,r,s,t:0});if(P.length>46)P.shift()};
  const at=(X,Y)=>{const r=cv.getBoundingClientRect(),x=X-r.left,y=Y-r.top,D=lx==null?99:Math.hypot(x-lx,y-ly);if(D<42*U)return;add(x,y,(96+Math.min(90,D*.5/U))*U);lx=x;ly=y};
  sec.addEventListener('pointermove',e=>{if(!calm&&e.pointerType!=='touch')at(e.clientX,e.clientY)});sec.addEventListener('pointerdown',e=>{lx=null;at(e.clientX,e.clientY)});
  const path=(p,k,o)=>{const a=clamp(p.t/9,0,1),b=clamp((104-p.t)/34,0,1),R=p.r*(1-(1-a)**3)*(b*b*(3-2*b))*k*d;if(R<1)return;p.s.forEach(([c,s,r],i)=>g[i?'lineTo':'moveTo'](p.x*d+c*r*R+o,p.y*d+s*r*R+o*1.4));g.closePath()};
  const fill=(k,o,f)=>{g.beginPath();for(const p of P)path(p,k,o);g.fillStyle=f;g.fill()};
  cv._load=load;cv._reset=()=>{pat=null;busy=false;P=[]};
  loop(cv,(k,s)=>{if(!busy)load();
    /* one tear crosses the page by itself, so people find out it can be done */
    if(demo<0&&s.q>=.97&&pat&&!calm)demo=0;if(demo>=0&&demo<40){demo+=k;const W=cv.clientWidth,H=cv.clientHeight,u=demo/40;add(W*(.1+.8*u),H*(vid?.8-.5*u:.3+.52*u)+Math.sin(u*9)*40*U,rnd(90,150)*U)}
    P.forEach(p=>p.t+=k);P=P.filter(p=>p.t<104);if(!pat||(!P.length&&clean))return;g.clearRect(0,0,cv.width,cv.height);clean=!P.length;if(clean)return;
    fill(1.17,9*U*d,'#0005');fill(1.15,0,'#f6f2ec');fill(1,0,'#1a0405');fill(.985,6*U*d,pat)})});

/* ---------- poster walls ---------- */
const T={h_var:'Kabinet Varanthera carousel',h_maulid:'Satu Maulid, Beragam Tradisi',h_jadwal:'Perkuliahan luring and daring timetable',h_opregtpc:'TPers Creativition 2026 open registration',h_newmo:'Newmo 2026 open registration',h_baruuu:'Studi Banding press release',h_sepatah:'Sepatah Kata for new students',h_1691:'Eduphonic Festival 2026 competitions',h_pekan:'Pekan akhir perkuliahan, semester 122',h_snbt:'Welcome TPers 2025, SNBT track',h_djarum:'Djarum Beasiswa Plus',h_antara:'Semester antara announcement',h_ibu:'Untuk Ibu, Mother’s Day greeting',h_tpsound:'TPSound recap story',h_mediaarts:'Mediarts recap story',h_cinecapture:'Cinecapture recap story',
 j_meet:'Let’s meet our team carousel',j_loc:'Internship location carousel',j_pds:'Perpustakaan Jakarta PDS HB Jassin carousel',j_a4:'Little Stories, Big Dream poster',j_live:'Little Stories, Big Dream story frame',j_s25:'Little Stories, Big Dream photo post',j_s21:'Our Innovation Program, last panel',
 i_s31:'Temukan Scope-mu',i_s4:'Breaking down the theme',i_s6:'Save the date',i_s5:'Extended registration',i_s11:'Dynamic societies',i_s8:'Hyper-connected',i_flyer:'4th ICELET conference poster',i_soon:'Coming soon carousel'};
const SETS={h_var:['h_var1','h_var2','h_var3'],j_meet:['j_s1','j_s2','j_s3'],j_loc:['j_s4','j_s5','j_s6'],j_pds:['j_s8','j_s7'],i_soon:['i_s1','i_s2','i_s3']};
const RAT={h_var1:.75,h_var2:.75,h_var3:.75,h_tpsound:.5625,h_mediaarts:.5625,h_cinecapture:.5625,j_live:.5625,j_a4:.7067,j_s25:.8,b_esc:3};
const ratio=f=>RAT[f]||(f[0]==='h'?.8:f[0]==='b'?16/9:.75),workOf=f=>Object.keys(SETS).find(k=>SETS[k].includes(f))||f;
/* each row: centre line, left edge at rest, posters. Numbers read off the slides */
const WALL={
 hmp:[[-667,-262,'h_tpsound h_ibu h_mediaarts h_1691 h_cinecapture h_jadwal'],[-252,-262,'h_newmo h_baruuu h_sepatah h_1691 h_mediaarts h_ibu',1],[163,-943,'h_maulid h_var1 h_var2 h_var3 h_jadwal h_opregtpc'],[578,-951,'h_pekan h_snbt h_djarum h_antara h_tpsound h_ibu h_cinecapture']],
 jak:[[-667,-262,'j_live j_s25 j_a4 j_s21'],[-252,-262,'j_s1 j_s2 j_s3 j_live j_s25',1],[163,-943,'j_a4 j_s4 j_s5 j_s6 j_s25 j_s21'],[578,-951,'j_s21 j_s8 j_s7 j_a4 j_s1 j_s2 j_s3']],
 ice:[[-667,-262,'i_s5 i_s11 i_s4 i_s6'],[-252,-262,'i_s8 i_flyer i_s11 i_s31 i_s5',1],[163,-943,'i_s31 i_s4 i_s6 i_s5 i_s11'],[578,-951,'i_flyer i_s1 i_s2 i_s3 i_s8']],
 bd:[[-36,-983,'b_little b_esc b_transform'],[284,-983,'b_podcast b_transform b_little'],[604,-1200,'b_esc b_podcast b_transform']]};
const BD={b_inaug:'Inaugurasi Semester 122',b_little:'Little Stories, Big Dream',b_transform:'TPers Creativition 2026',b_podcast:'HMPTPodcast',b_esc:'Edutech Super Championship 2025'};
let showBoard=()=>{};
const walls=$$('.wall').map(el=>{
  const acc=el.dataset.acc,flat=acc==='bd',rows=WALL[acc].map(([y,x,list,cut],i)=>{const w=make('div','rowW'+(cut||(!flat&&!i)?' cut':'')),t=make('div','rowT');w.append(t);el.append(w);return{i,y,x,list:list.split(' '),w,t,off:0,v:0}});
  const W={el,off:0,v:0,rows,ready:false},up=new Map();let hot=null;
  const works=[...new Set(rows.flatMap(r=>r.list.map(workOf)))];
  W.build=()=>{const h=(flat?300:392)*U,g=(flat?20:44)*U;hot=null;up.clear();
    rows.forEach((r,i)=>{r.t.replaceChildren();r.len=r.list.reduce((a,f)=>a+Math.round(h*ratio(f))+g,0);
      const y=r.y*U,x=r.x*U;r.x0=x;r.cutx=r.w.classList.contains('cut');
      const span=Math.hypot(innerWidth,innerHeight)*1.15,n=Math.ceil(span/r.len)+2;
      r.w.style.left=(r.cutx?x-g/2:-span/2)+'px';r.w.style.top=y-h/2+'px';r.shift=r.cutx?g/2:x+span/2;r.w.style.width=span+'px';
      for(let c=0;c<n;c++)for(const f of r.list){const b=make('button','');b.type='button';b.style.width=Math.round(h*ratio(f))+'px';b.dataset.f=f;const im=new Image();im.alt='';im.decoding='async';im.draggable=false;b.append(im);
        if(c!==1){b.tabIndex=-1;b.setAttribute('aria-hidden','true')}else b.setAttribute('aria-label',(flat?'Put on the billboard: '+BD[f]:'Open '+T[workOf(f)]));
        b.addEventListener('focus',()=>{if(!b.matches(':focus-visible'))return;const p=b.offsetLeft;r.kick=0;W.off=-(p-r.len)-(r.shift)+ (r.cutx?0:span/2-200*U)});r.t.append(b)}});if(W.ready)W.load()};
  W.load=()=>{W.ready=true;$$('button',el).forEach(b=>{const i=b.firstChild;if(!i.src)i.src=flat?`assets/${b.dataset.f}.webp`:`assets/${392*U*(devicePixelRatio||1)>520?'m':'s'}/${b.dataset.f}.webp`})};
  W.build();
  /* the poster under the pointer lifts off the wall and turns with it */
  el.addEventListener('pointermove',e=>{const b=e.pointerType==='touch'||W.g||calm?null:e.target.closest('button');hot=b;if(!b)return;let u=up.get(b);if(!u){u={p:0,v:0,x:0,y:0,X:0,Y:0};up.set(b,u);b.classList.add('up')}u.X=e.offsetX/b.offsetWidth-.5;u.Y=e.offsetY/b.offsetHeight-.5});
  el.addEventListener('pointerleave',()=>hot=null);
  const lift=k=>{for(const [b,u] of up){while(k-->0){}const to=b===hot&&!W.g?1:0;u.v=(u.v+(to-u.p)*.12)*.72;u.p+=u.v;u.x+=(u.X-u.x)*.18;u.y+=(u.Y-u.y)*.18;
    if(!to&&u.p<.004){b.style.transform='';b.classList.remove('up');up.delete(b);continue}
    b.style.setProperty('--g',Math.max(0,u.p*.5).toFixed(2));b.style.setProperty('--x',50+u.x*100+'%');b.style.setProperty('--y',50+u.y*100+'%');
    b.style.transform=`perspective(${(900*U).toFixed(0)}px) translateY(${(-12*U*u.p).toFixed(1)}px) rotateY(${(u.x*30*u.p).toFixed(2)}deg) rotateX(${(-u.y*24*u.p).toFixed(2)}deg) scale(${(1+(flat?.07:.13)*u.p).toFixed(3)})`}};
  const tilt=(flat?8.36:13.6)*Math.PI/180;let o0;
  drag(el,{start:()=>{o0=W.off;W.g=true},move:m=>{W.off=o0+m.dx*Math.cos(tilt)+m.dy*Math.sin(tilt)},end:m=>{W.g=false;W.v=clamp(m.vx*Math.cos(tilt)+m.vy*Math.sin(tilt),-70,70)},
    tap:e=>{const b=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.dataset?.f);if(b)hit(b)}});
  const hit=b=>{if(flat)showBoard(b.dataset.f);else view(works,works.indexOf(workOf(b.dataset.f)))};
  el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.f){e.preventDefault();hit(e.target)}});
  loop(el,(k,s)=>{if(!W.ready)W.load();el.style.opacity=clamp((s.q-.2)/.18,0,1);const nx=sheets[sheets.indexOf(s)+1],glide=calm?0:((1-s.q)*760-(nx?nx.q:0)*420)*U;lift(k);
    while(k--){if(!W.g){W.off+=W.v;W.v*=.95}
      rows.forEach((r,i)=>{const to=W.off+glide;if(!r.set){r.off=to;r.set=true}r.v=to-r.off;r.off+=r.v*(calm?1:[.2,.26,.34,.16][i])})}
    rows.forEach((r,i)=>{const p=mod(r.off+r.shift,r.len)-r.len;r.t.style.transform=`translate3d(${p.toFixed(1)}px,0,0) skewX(${clamp(-r.v*.05/K,-9,9).toFixed(2)}deg)`})});
  return W});
/* start fetching a wall one page early */
addEventListener('scroll',()=>walls.forEach(w=>{if(!w.ready){const i=sheets.findIndex(s=>s.el.contains(w.el));if(sheets[i-1].q>0)w.load()}}),{passive:true});

/* ---------- the phone stays put while the pages behind it change ---------- */
{const ph=$$('.phone'),s={x:0,y:0,vx:0,vy:0,a:0,va:0,g:null};
 ph.forEach(e=>{drag(e,{start:()=>{s.sx=s.x;s.sy=s.y;s.g=[s.x,s.y]},move:m=>{s.g=[s.sx+m.dx,s.sy+m.dy]},end:m=>{s.g=null;s.vx=m.vx;s.vy=m.vy},tap:()=>{s.va+=1.6}});
  loop(e,(k,q)=>{if(e===ph[0])e.style.opacity=clamp((q.q-.2)/.18,0,1)})});
 const at=ph.map(e=>sheets.findIndex(q=>q.el.contains(e)));
 jobs.push({get s(){return at.find(seen)??at[0]},fn:k=>{while(k--){const x0=s.x;if(s.g){s.x+=(s.g[0]-s.x)*.4;s.y+=(s.g[1]-s.y)*.4}else{s.vx=(s.vx-s.x*.05)*.86;s.vy=(s.vy-s.y*.05)*.86;s.x+=s.vx;s.y+=s.vy}s.va=(s.va+((s.x-x0)*.35-s.a)*.08)*.9;s.a=clamp(s.a+s.va,-16,16)}
  const t=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${s.a.toFixed(2)}deg)`;ph.forEach(e=>e.style.transform=t)}});
}

/* ---------- looking at one piece; carousels open as the single picture they were drawn as ---------- */
const box=$('#box'),strip=$('#strip');let list=[],cur=0;
const show=(i,from=0)=>{cur=mod(i,list.length);const w=list[cur],f=SETS[w]||[w],ar=f.reduce((a,x)=>a+ratio(x),0),W=innerWidth-(innerWidth<700?20:120),H=innerHeight-(innerHeight<500?96:150);
  const h=Math.min(H,W/ar);
  strip.style.setProperty('--h',Math.round(h)+'px');strip.replaceChildren(...f.map((x,k)=>{const im=new Image();im.width=Math.round(h*ratio(x));im.alt=k?'':T[w];im.style.background=`url(assets/s/${x}.webp) center/100% 100%`;im.src=`assets/l/${x}.webp`;return im}));strip.scrollLeft=0;box.setAttribute('aria-label',T[w]);
  if(!calm)strip.animate([{transform:from?`translateX(${from*60}vw) rotate(${from*9}deg)`:'translateY(30vh) rotate(-7deg) scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'})};
const view=(l,i)=>{list=l;show(i);if(!box.open)box.showModal()};
const turn=d=>{if(calm)return show(cur+d,d);strip.animate([{transform:strip.style.transform||'none'},{transform:`translateX(${-d*80}vw) rotate(${-d*14}deg)`,opacity:.4}],{duration:190,easing:'ease-in'}).onfinish=()=>{strip.style.transform='';show(cur+d,d)}};
$('#boxP').onclick=()=>turn(-1);$('#boxN').onclick=()=>turn(1);$('#boxX').onclick=()=>box.close();
box.onclick=e=>{if(e.target===box)box.close()};box.onkeydown=e=>{if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1)};
{let s0,pan;drag(strip,{start:()=>{pan=strip.scrollWidth>strip.clientWidth+4;s0=strip.scrollLeft},move:m=>{if(pan)strip.scrollLeft=s0-m.dx;else strip.style.transform=`translate(${m.dx}px,${m.dy*.4}px) rotate(${m.dx*.02}deg)`},
  end:m=>{if(pan)return;const go=m.vx<-9||m.vx>9||Math.abs(m.x-innerWidth/2)>innerWidth*.45;if(go&&!m.cancel)turn(m.vx<0?1:-1);else{strip.animate([{transform:strip.style.transform},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,1.4,.4,1)'});strip.style.transform=''}}})}

/* ---------- the line of videos ---------- */
const VID=[['After Movie TPC 2025','A look back at TPers Creativition 2025, HMP TP UNJ','IhEqwdNzMp0'],['After Movie Studi Banding','HMP TP UNJ x HIMA PSTI UPI, 2026','G6Yyu-Ah7kw'],['Video Profil HMP TP UNJ 2025','Kabinet Asandhana and its departments','kOfolrPmsrc'],['Gamifikasi untuk Deep Learning','Community service with teachers in Bekasi, 2026','lDiZ5H_vNC4'],['Berpikir Visual untuk Deep Learning','Community service with teachers in Bekasi, 2026','EA2hmO-pRyE'],['EduTechTalk x TPers 2024','“TPers Masa Kini: Bukan Sekadar Teknologi, Tapi Solusi Pendidikan!”','XOvI9bGs6FM'],['NgopiTP x HMPTPodcast, episode 13','Siap masuk dunia kerja? How to prepare as a TPers graduate','slEfbvC53iA']];
let lineSet;
{const el=$('#washing'),svg=$('svg',el),P=[sv_('path','sh'),sv_('path')];svg.append(...P);const L={x:0,v:0,to:null,g:false,pull:0};
 const F=VID.map(([t,m,id],i)=>{const a=make('a','frame','<span class="pic"></span><b></b><span></span><em>Watch on YouTube</em>');a.href='https://www.youtube.com/watch?v='+id;a.target='_blank';a.rel='noopener';a.children[0].style.backgroundImage=`url(assets/vid${i+1}.jpg)`;a.children[1].textContent=t;a.children[2].textContent=m;el.append(a);
   a.addEventListener('click',e=>{if(el._moved){e.preventDefault()}});a.addEventListener('dragstart',e=>e.preventDefault());a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))L.to=-(f.X-W/2)});const f={a,A:0,va:0,X:0};return f});
 let W,w,gap,lo,hi;lineSet=()=>{W=el.clientWidth;w=620*U;gap=70*U;let x=142*U+w/2;F.forEach((f,i)=>{if(i===5)x+=gap*2;f.X=x;x+=w+gap});hi=0;lo=Math.min(0,W-(x-w/2-gap)-142*U);L.x=clamp(L.x,lo,hi)};lineSet();
 const tabs=$$('.tabs button');tabs.forEach((b,i)=>b.onclick=()=>{L.to=i?lo:0;L.v=0});let on=0;
 let x0;drag(el,{start:()=>{x0=L.x;L.g=true;L.to=null},move:m=>{const v=x0+m.dx;L.x=v>hi?hi+(v-hi)*.35:v<lo?lo+(v-lo)*.35:v;L.pull=clamp(m.dy,-40,120)},end:m=>{L.g=false;L.v=clamp(m.vx,-60,60)}});
 const Y=x=>{const t=clamp(x/W,-.3,1.3);return 236*U+46*U*4*t*(1-t)+L.dip*Math.exp(-(((x-W/2)/(W*.3))**2))};L.dip=0;L.dv=0;
 loop(el,(k,s)=>{el.style.opacity=clamp((s.q-.2)/.18,0,1);const sway=calm?0:(1-s.q)*W*.55;
  while(k--){if(L.to!=null){L.x+=(clamp(L.to,lo,hi)-L.x)*.12;if(Math.abs(clamp(L.to,lo,hi)-L.x)<.5)L.to=null}else if(!L.g){L.x+=L.v;L.v*=.94;if(L.x>hi)L.x+=(hi-L.x)*.16;if(L.x<lo)L.x+=(lo-L.x)*.16}
   L.dv=(L.dv+((L.g?L.pull:0)-L.dip)*.12)*.86;L.dip+=L.dv;
   const v=(L.x+sway)-(L.px??L.x+sway);L.px=L.x+sway;for(const f of F){f.va=(f.va+(clamp(v*.012/K,-.35,.35)-f.A)*.05)*.93;f.A+=f.va}}
  for(const f of F){const x=f.X+L.x+sway;f.a.style.transform=`translate(${(x-w/2).toFixed(1)}px,${Y(x).toFixed(1)}px) rotate(${(f.A+(Y(x+20)-Y(x-20))/40*.5).toFixed(4)}rad)`}
  let d='';for(let i=0;i<=24;i++){const x=-60+(W+120)*i/24;d+=(i?'L':'M')+x.toFixed(1)+' '+Y(x).toFixed(1)}P.forEach(p=>p.setAttribute('d',d));
  const o=L.x<(lo<0?lo*.62:-1)?1:0;if(o!==on){on=o;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===o))}});
}

/* ---------- the billboard: slats turn to the artwork you tap ---------- */
{const slats=$('#slats'),quad=$('#quad'),bill=$('#bill'),keys=Object.keys(BD),size={b_esc:3};let S=[],face=[keys[0],keys[0],keys[0]],at=0,n=0;
 const paint=(f,b,s)=>{const z=size[b]||16/9,W=640,H=360,h=Math.max(H,W/z),w=h*z;f.style.backgroundImage=`url(assets/${b}.webp)`;f.style.backgroundSize=`${w}px ${h}px`;f.style.backgroundPosition=`${-s.i*s.w-(w-W)/2}px ${-(h-H)/2}px`};
 const N=16;S=Array.from({length:N},(_,i)=>{const w=640/N,e=make('div','slat','<div></div><div></div><div></div>'),z=w*.2887;e.style.left=i*w+'px';e.style.width=w+.7+'px';slats.append(e);const s={e,i,w,z,p:0,f:[...e.children]};s.f.forEach((q,j)=>{q.style.transform=`rotateY(${j*120}deg) translateZ(${z}px)`;paint(q,keys[0],s)});return s});
 /* map the flat face onto the photographed screen */
 const fit=()=>{const k=bill.clientWidth/1221,[a,b,c,d]=[[244,230],[1004,102],[1010,618],[232,652]].map(p=>p.map(v=>v*k)),w=640,h=360;
  const dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],D=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/D,i=(dx1*dy3-dx3*dy1)/D;
  quad.style.transform=`matrix3d(${[(b[0]-a[0]+g*b[0])/w,(b[1]-a[1]+g*b[1])/w,0,g/w,(d[0]-a[0]+i*d[0])/h,(d[1]-a[1]+i*d[1])/h,0,i/h,0,0,1,0,a[0],a[1],0,1].join(',')})`;
  $$('#lamps button').forEach((e,j)=>{const p=[[322,166],[470,138],[638,108],[810,70]][j];e.style.left=p[0]*k+'px';e.style.top=p[1]*k+'px'})};
 let now=keys[0];const name=()=>$('#bName').textContent='On the billboard: '+BD[now];
 showBoard=(b,d=1)=>{if(b===now)return;now=b;at+=d;const j=mod(at,3);S.forEach(s=>paint(s.f[j],b,s));name()};name();
 const step=d=>showBoard(keys[mod(keys.indexOf(now)+d,keys.length)],d);
 let qd=0;drag(quad,{move:m=>qd=m.dx,end:()=>step(qd<0?1:-1),tap:()=>step(1)});
 loop(quad,k=>{while(k--)S.forEach((s,i)=>{const g=i?S[i-1].p:at;s.p+=(g-s.p)*(calm?1:i?.6:.18)});for(const s of S)s.e.style.transform=`translateZ(${-s.z}px) rotateY(${(-s.p*120).toFixed(2)}deg)`});
 const lit=[1,1,1,1],dark=$('#dark');dark.innerHTML=lit.map((_,i)=>`<i style="background:radial-gradient(ellipse 34% 90% at ${12+i*25}% 20%,#0d0204e6,#0d020499 60%,#0000)"></i>`).join('');
 $('#lamps').innerHTML=lit.map((_,i)=>`<button type="button" aria-label="Lamp ${i+1}" aria-pressed="true"></button>`).join('');
 $$('#lamps button').forEach((b,i)=>b.onclick=()=>{lit[i]^=1;b.setAttribute('aria-pressed',!!lit[i]);dark.children[i].style.opacity=lit[i]?0:1});
 fit();$('#bill')._fit=fit;
}

$('#copy').onclick=async e=>{const b=e.currentTarget,r=b.getBoundingClientRect();try{await navigator.clipboard.writeText('mhmdfadhli.one@gmail.com');b.textContent='Email copied';burst(r.left+r.width/2,r.top,12)}catch{getSelection().selectAllChildren($('.mail'));b.textContent='Selected, press Ctrl+C'}setTimeout(()=>b.textContent='Copy email',2200)};

/* ---------- start, and start again when the window changes ---------- */
/* quiet moments after opening are used to get later pages ready, so scrolling only has to move things */
const calmly=()=>{const idle=window.requestIdleCallback||(f=>setTimeout(f,120)),q=[];walls.forEach((w,i)=>{q.push(()=>{if(!w.ready)w.load()});if(i<2)q.push(()=>$$('.tear')[i]._load())});
  const next=()=>{const f=q.shift();if(f){f();setTimeout(()=>idle(next,{timeout:1500}),260)}};setTimeout(()=>idle(next,{timeout:1500}),900)};
const setup=()=>{measure();layout();place();setPins();sheets.forEach(s=>{s.sig='';const q=s.q;s.q=.5;edge(s);s.q=q;edge(s)})};
setup();requestAnimationFrame(tick);
Promise.race([document.fonts?Promise.all([document.fonts.load('900 100px "Londrina Solid"','PORTFLIHANKYU'),document.fonts.load('40px "Architects Daughter"'),document.fonts.ready]):0,new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{setup();boot();calmly();pegs.forEach(p=>p.home());if(location.hash.length>1)go(location.hash.slice(1))});
addEventListener('load',setup);
let rw=innerWidth,rt;addEventListener('resize',()=>{const a=VH,b=U,c=T0;measure();if(innerWidth===rw&&a===VH&&b===U&&c===T0)return;const at=sheets.reduce((a,s,i)=>s.at<=scrollY+4?i:a,0);rw=innerWidth;clearTimeout(rt);rt=setTimeout(()=>{setup();stages.forEach(s=>{s.reset(false);s.label?.()});pegs.forEach(p=>p.home());walls.forEach(w=>w.build());$$('.tear').forEach(c=>c._reset());lineSet();$('#bill')._fit();scrollTo({top:sheets[at].at,behavior:'instant'});if(box.open)show(cur)},160)});
}
