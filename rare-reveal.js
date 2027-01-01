// The ceremony is presentation only. It never draws a sword, awards an item,
// changes localStorage, or takes ownership of the result timer.
// The existing app keeps its own selected/current arrays and skip/result action.
export const rareDuration = [1350,1350,1350,2050,3300,4200,5200,6800];
const colors = {
 4:['#ffd29a','#ffad45','#e76a26','#7f240e'],
 5:['#f0dfff','#ca9eff','#8a57eb','#45237d'],
 6:['#fff0b4','#ffab47','#fc5426','#571916'],
 7:['#f5fff7','#b7fff1','#47bfc9','#d9aa66'],
};
const r = (n) => ((Math.sin(n*78.231+19.224)*98731.21)%1+1)%1;
const f = (n) => n.toFixed(2);
const phWing="M595 352 Q488 245 313 186 Q150 164 84 42 Q140 205 252 255 Q163 242 123 215 Q219 324 366 330 Q286 341 241 335 Q400 426 537 390 L595 352Z";
function phoenix(){
  return `<g class="rr-crest rr-phoenix" fill="url(#rrVeil)" stroke="url(#rrInk)" stroke-width="1.8" stroke-linejoin="round">
  <path d="${phWing}"/><path d="${phWing}" transform="translate(1200 0) scale(-1 1)"/>
  <g fill="none" stroke-width="2">${Array.from({length:10},(_,j)=>{
    let x=105+j*29,y=104+j*20,ex=494+j*8,ey=362-j*3;
    let d=`M${x} ${y} Q${x+64} ${y+120} ${ex} ${ey}`;
    return `<path d="${d}"/><path d="${d}" transform="translate(1200 0) scale(-1 1)"/>`;
  }).join("")}</g>
  <path d="M603 281 C575 304 589 340 598 354 Q575 392 533 420 Q559 430 585 413 Q551 496 478 551 Q538 535 594 472 Q571 582 535 617 Q603 577 604 493 Q635 548 648 604 Q659 523 628 460 Q691 492 720 551 Q713 475 645 411 Q674 418 685 394 Q631 386 620 348 L631 309 612 316 Q623 296 603 281Z"/>
  <path d="M602 288 Q579 266 570 248 Q591 251 609 278 M611 286 Q636 266 641 249 Q650 270 623 299" fill="none"/>
  <path d="M66 430 Q250 610 596 609 Q944 610 1134 430" fill="none" stroke-dasharray="6 15" opacity=".7"/>
  </g>`;
}
function moon(){
  return `<g class="rr-crest rr-moon">
   <g fill="none" stroke="url(#rrInk)">
    <ellipse cx="600" cy="325" rx="245" ry="245" stroke-width="1.6" stroke-dasharray="2 9"/>
    <ellipse cx="600" cy="325" rx="263" ry="263" stroke-width=".8"/>
    <circle cx="600" cy="325" r="206" stroke-width="5" opacity=".65"/>
    <path d="M600 116 A209 209 0 1 0 777 436 A209 209 0 0 1 600 116" fill="url(#rrInk)" fill-rule="evenodd" stroke-width=".6"/>
    <ellipse cx="600" cy="327" rx="400" ry="108" transform="rotate(-18 600 327)" stroke-width="1.5" stroke-dasharray="150 20 110 15"/>
    <ellipse cx="600" cy="327" rx="420" ry="142" transform="rotate(18 600 327)" stroke-width="1.1"/>
    ${Array.from({length:24},(_,i)=>`<path d="M600 46v${i%3===0?17:7}" transform="rotate(${i*15} 600 325)" stroke-width="${i%3===0?2:1}"/>`).join("")}
    <path d="M544 42l56-29 56 29-56 25Z M544 608l56-25 56 25-56 29Z M313 325l28-18 23 18-23 18Z M836 325l23-18 28 18-28 18Z" fill="url(#rrVeil)" stroke-width="1.5"/>
   </g></g>`;
}
function magma(){
 const cracks=Array.from({length:13},(_,i)=>{
   const a=-Math.PI+i*Math.PI/12,rad=200+r(i)*130;
   let pts=[[600+Math.cos(a)*48,520+Math.sin(a)*18]];
   for(let j=1;j<=5;j++){
     const d=rad*j/5;
     pts.push([600+Math.cos(a)*d+(r(i*21+j)-.5)*55,520+Math.sin(a)*d*.38+(r(i*37+j)-.5)*20])
   }
   return `<path d="M${pts.map(p=>p.map(f).join(' ')).join(' L')}" vector-effect="non-scaling-stroke"/>`;
 }).join('');
 return `<g class="rr-crest rr-magma" stroke="url(#rrInk)" fill="none" stroke-linejoin="round">
 <path d="M282 470 V310 L318 272 318 138 L390 91 390 61 810 61 810 91 882 138 882 272 918 310 V470" stroke-width="3"/>
 <path d="M326 467 V310L354 269V169L420 120H780L846 169V269L874 310V467 M410 100H790 M360 205H840 M398 165V258M802 165V258" stroke-width="1.3" opacity=".76"/>
 <path d="M288 470 Q600 395 912 470 M180 509 Q600 432 1020 509 Q600 624 180 509Z M267 518Q600 466 933 518 Q600 590 267 518Z" stroke-width="1.8"/>
 <g class="rr-crack" stroke="#ff6430" stroke-width="2.5">${cracks}</g><g stroke="#fff1b2" stroke-width=".9">${cracks}</g>
 <path d="M470 162L600 120 730 162 600 204Z M520 162L600 142 680 162 600 182Z" stroke-width="2"/>
 </g>`;
}
const dragonBody="M286 177C170 229 127 354 214 471C305 589 505 580 710 538C948 489 1030 344 927 250C829 160 675 226 697 317C713 382 846 392 890 342C930 290 865 267 826 300";
// A hand-drawn cubic spine is sampled into a tapered, scaled body. The
// outline is not a stock icon; the engraved belly twists around the blade.
function dragonTexture(){
 const chain=[
 [[286,177],[170,229],[127,354],[214,471]],
 [[214,471],[305,589],[505,580],[710,538]],
 [[710,538],[948,489],[1030,344],[927,250]],
 [[927,250],[829,160],[675,226],[697,317]],
 [[697,317],[713,382],[846,392],[890,342]],
 [[890,342],[930,290],[865,267],[826,300]],
 ];
 const spine=[];
 for(const [a,b,c,d] of chain){
   for(let j=0;j<54;j++){
     let t=j/54,q=1-t;
     spine.push([q*q*q*a[0]+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a[1]+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]])
   }
 }
 spine.push(chain.at(-1).at(-1));
 const vector=spine.map((p,i)=>{
    const a=spine[Math.max(0,i-1)],b=spine[Math.min(spine.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
    const t=i/(spine.length-1);
    return {p,tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l,w:Math.max(.7,16*Math.pow(1-t,.82))};
 });
 const point=(v,x,y)=>[f(v.p[0]+v.tx*x+v.nx*y),f(v.p[1]+v.ty*x+v.ny*y)].join(' ');
 const edge=(ss,k)=>ss.map(v=>point(v,0,v.w*k)).join(' L');
 const ribbon='M'+edge(vector,1)+' L'+edge(vector.slice().reverse(),-1)+'Z';
 const ventral='M'+edge(vector,-.3)+' L'+edge(vector.slice().reverse(),-.94)+'Z';
 let scales=[],spines=[];
 for(let i=4;i<vector.length-8;i+=3){
   const v=vector[i],w=v.w;
   if(i%6===4&&i<175)spines.push(`<path d="M${point(v,-5,.78*w)} Q${point(v,-7,w*1.65)} ${point(v,9,w*1.58)} Q${point(v,13,w)} ${point(v,9,.8*w)}Z" fill="#d8f7d8" opacity=".65"/>`);
   for(let j=-1;j<=1;j++) {
     const a=w*(j*.51),l=Math.min(6,w*.47);
     scales.push(`M${point(v,-l,a-w*.25)} Q${point(v,l*.54,a)} ${point(v,-l,a+w*.25)}`);
   }
 }
 return `<g class="rr-dragon-texture">
 <path d="${ribbon}" fill="url(#rrInk)" stroke="#f0ffe1" stroke-width=".75"/>
 <path d="${ventral}" fill="#f9dda1" opacity=".65"/>
 <path d="${scales.join(' ')}" fill="none" stroke="#174b53" stroke-width=".9" opacity=".72"/>
 ${spines.join('')}
 </g>`;
}
function dragon(){
 return `<g class="rr-crest rr-dragon" stroke-linecap="round" stroke-linejoin="round">
  <g fill="none" stroke="url(#rrInk)">
   <path d="${dragonBody}" stroke="#91ffe3" opacity=".08" stroke-width="24"/>
   <path d="${dragonBody}" stroke="#142e38" opacity=".48" stroke-width="15"/>
   <path class="rr-serpent rr-dragon-trace" d="${dragonBody}" pathLength="100" stroke-width="3"/>
   <path class="rr-serpent" d="${dragonBody}" pathLength="100" stroke="#f6fff9" opacity=".85" stroke-width="3"/>
   <path d="M286 177C170 229 127 354 214 471C305 589 505 580 710 538C948 489 1030 344 927 250C829 160 675 226 697 317" stroke="#477778" stroke-width="6" stroke-dasharray="3 11" opacity=".88"/>
  </g>
  ${dragonTexture()}
  <g transform="translate(286 177)" fill="#e4f3e7" stroke="#7fae9e" stroke-width="1">
   <path d="M-43 4 Q-42-17 -21-28 Q-34-40-34-54 L-16-44 -11-61 4-34 Q14-39 30-31 L47-49 36-24 Q53-27 68-10 Q77-4 96-2 Q106 0 105 7 Q105 14 94 16 L72 17 Q80 28 89 32 Q74 36 62 29 L39 17 Q27 35 20 39 L2 24 -23 43 -19 21 -48 40 -29 12Z" fill="url(#rrInk)" stroke="#cdfce6" stroke-width="1.3"/>
   <path d="M-27-16 Q-6-65 19-76 L1-47 23-43 33-62 44-61 35-40 44-19 M2-27 Q39-73 52-75 L39-54 69-55 49-43" fill="none" stroke="#e7cf94" stroke-width="4"/>
   <path d="M10-27 Q29-13 46-9 Q31 8 23-1 Q13-7 10-27Z" fill="#153533"/>
   <path d="M26-17l12 4-8 6Z" fill="#fff4bd" stroke="#fff" stroke-width="1.4"/>
   <path d="M55 3q9-4 21 0 M49 11q18 1 29 7 M26 16q9 6 18 1 M45-16q15 3 24 9 M16-10q1 16 10 26 M-12-19Q-24-8-20 6" fill="none" stroke="#365d59" stroke-width="1.8"/>
   <path d="M51 18l7 6 3-4 6 8 4-4 5 4" fill="none" stroke="#1e423e" stroke-width="1.8"/>
   <path d="M-11-18 Q0-11-2 7 M-17-6Q-2 1-7 19 M46-16l-3-9 M52-12l4-3" fill="none" stroke="#f6f1c9" stroke-width="2"/>
   <path d="M86 10Q136-24 186 1Q126-9 106 29 M68 22Q152 57 200 26 M13 33Q53 81 4 109 M-9 22Q-32 48-12 74" fill="none" stroke="#f4fbe0" stroke-width="2.5"/>
   ${Array.from({length:6},(_,i)=>`<path d="M-20 ${i*8-8} q-40 ${i*9-21} -60 ${i*13-44} q30 27 60 ${i*6-3}Z" opacity="${.2+i*.1}"/>`).join("")}
  </g>
  <g stroke="#e0f0ca" stroke-width="1.8" fill="url(#rrInk)" opacity=".86">
   <path d="M166 292 Q188 302 212 285 Q228 274 231 247 L237 247 Q244 271 227 291 L222 303 L243 309 241 313 214 310 L232 324 226 326 200 314 Q173 327 161 308Z"/>
   <path d="M714 526 Q741 531 755 556 Q767 574 791 578 L801 576 811 579 795 587 819 597 814 602 791 590 796 608 790 608 778 590 Q751 590 733 565 L713 551Z"/>
  </g>
  <g fill="none" stroke="url(#rrInk)" stroke-width="1.6" opacity=".85">
   <path d="M197 450 q-62-11-89-44q5 40 57 57M225 480q-50 51-116 38q62 40 117-5M656 547q-5 47-49 69q50-5 81-59M942 391q37 5 83-27q-13 41-63 54"/>
   <path d="M58 575Q212 531 312 592T600 585T890 579T1142 551 M115 601 Q260 573 362 614T687 611T1085 595" opacity=".72"/>
  </g>
  <g fill="#e8d8a1" transform="translate(600 325)">
   <path d="M0 -194l8 17 18 9-18 9-8 17-8-17-18-9 18-9Z M0 142l8 17 18 9-18 9-8 17-8-17-18-9 18-9Z"/>
   <circle r="212" fill="none" stroke="#edd1a0" stroke-width="1.1" opacity=".55" stroke-dasharray="10 7 2 7"/>
  </g>
 </g>`;
}
function atmosphere(i){
 const p=colors[i];
 let shape=i===4?phoenix():i===5?moon():i===6?magma():dragon();
 return `<svg class="rr-filigree" viewBox="0 0 1200 720" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="rrInk" x1=".07" y1="1" x2=".9" y2="0"><stop stop-color="${p[3]}"/><stop offset=".29" stop-color="${p[2]}"/><stop offset=".65" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient>
 <linearGradient id="rrVeil" x2="0" y2="1"><stop stop-color="${p[1]}" stop-opacity=".24"/><stop offset="1" stop-color="${p[3]}" stop-opacity=".04"/></linearGradient></defs>
 ${shape}</svg>`;
}
export function rareRitual(i, sword, skip, w) {
 if(!colors[i])throw Error('Rare ceremony requires S+ or higher');
 const count=[0,0,0,0,22,29,36,52][i];
 const motes=Array.from({length:count},(_,j)=>{
   const x=r(j+5)*100,y=r(j+80)*100,dx=(r(j+190)-.5)*170,dy=-(50+r(j+550)*200),size=1+r(j+225)*2.7;
   return `<i style="--x:${f(x)}%;--y:${f(y)}%;--dx:${f(dx)}px;--dy:${f(dy)}px;--a:${f(.3+r(j+225)*.7)};--sz:${f(size)}px;--delay:${f(r(j+490)*-5)}s;--life:${f(2.3+r(j+450)*3.4)}s"></i>`;
 }).join('');
 // w is the trusted frozen in-game catalog, not user-entered HTML.
 return `<div class="ritual rr-ritual rr-tier-${i}" style="--rr-ms:${rareDuration[i]}ms;--rr-art:url(rare-banner-${i}.webp)" role="dialog" aria-modal="true" aria-label="Xuất kiếm ${w.name}">
 <div class="rr-art" aria-hidden="true"></div>
 <div class="rr-vignette" aria-hidden="true"></div>
 <div class="rr-frame" aria-hidden="true"></div>
 <div class="rr-wave rr-wave-a"></div><div class="rr-wave rr-wave-b"></div>
 ${atmosphere(i)}
 <div class="rr-motes" aria-hidden="true">${motes}</div>
 <div class="rr-sword">${sword}</div>
 <div class="rr-slash" aria-hidden="true"></div>
 <div class="rr-burst" aria-hidden="true"></div>
 <div class="rr-heading"><span class="rr-grade">${w.rank}</span><h2>${w.name}</h2><div class="rr-technique">${w.skill}</div></div>
 ${skip}</div>`;
}
