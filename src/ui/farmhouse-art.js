// A compact cutaway room keeps the three activities visible on small screens.
export function room(n,earned){
 const dark=n.time>=190&&n.time<343;
 const gold=n.fish.every(f=>f.count),paw=n.hearts.every(h=>h===5);
 return `<svg class="cutaway" viewBox="0 0 540 188" role="img" aria-label="Bedroom, trophy shelf and kitchen">
 <defs>
  <pattern id="pine" width="24" height="120" patternUnits="userSpaceOnUse"><rect width="24" height="120" fill="#edbe83"/><path d="M0 0V120M3 10v51m15 12v40" stroke="#d7a068" stroke-width="2"/></pattern>
  <pattern id="quilt" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#33858b"/><path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#62bdb4"/></pattern>
  <path id="star" d="M0-8 2-3 8-2 4 2 5 8 0 5-5 8-4 2-8-2-2-3Z" fill="#ffde68" stroke="#bb632e"/>
 </defs>
 <rect width="540" height="140" fill="url(#pine)"/>
 <path d="M0 124h540v64H0Z" fill="#b47447"/><path d="M0 145h540M0 171h540M185 124l-34 64M347 124l40 64M0 124h540" fill="none" stroke="#955537" stroke-width="3"/>
 <rect x="41" y="19" width="111" height="67" fill="${dark?"#344273":"#97d9eb"}" stroke="#fff2ca" stroke-width="7"/>
 <circle cx="121" cy="39" r="14" fill="#ffe277"/>${dark?'<circle cx="127" cy="34" r="13" fill="#344273"/>':""}<path d="M42 76Q70 40 112 67L151 56V85H42Z" fill="#82b652"/>
 <path d="M96 20v66M42 51h110" stroke="#fff5d6" stroke-width="4"/>
 <path d="M27 11h42L45 63 57 87H27Zm138 0h-42l24 52-12 24h30Z" fill="#bb4938"/>
 ${n.decor[1]?[62,83,104,124].map((x,i)=>'<path d="M'+x+' 88v-19" stroke="#45772c" stroke-width="4"/><circle cx="'+x+'" cy="69" r="8" fill="'+(i%2?'#ff8266':'#fff0ae')+'"/>').join('')+'<rect x="51" y="79" width="85" height="12" fill="#995134"/>':''}
 <ellipse cx="104" cy="159" rx="92" ry="12" fill="#754632" opacity=".45"/>
 <path d="M18 161V91q18-14 31 0v42h117v-26h17v54h-12v-12H32v12Z" fill="#803f26"/>
 <rect x="30" y="107" width="141" height="30" rx="9" fill="#fff6dc"/><rect x="29" y="96" width="48" height="18" rx="8" fill="white"/>
 <rect x="69" y="104" width="94" height="36" rx="6" fill="url(#quilt)"/><rect x="65" y="103" width="16" height="38" rx="3" fill="#f8da83"/>
 <path d="M203 76h136v9H203zm12 8h12v13zm100 0h12l-12 13Z" fill="#834e31"/>
 ${earned?'<path d="M253 38h34q-1 22-14 24v7h8v6h-22v-6h8v-7q-13-2-14-24" fill="#ffd22e" stroke="#c78415" stroke-width="3"/><path d="M268 37l-6-11m11 11 5-13" stroke="#419341" stroke-width="6"/>':''}
 ${gold?'<ellipse cx="232" cy="63" rx="14" ry="9" fill="#4795a0"/><path d="M241 63l12-9v18Z" fill="#277089"/><circle cx="225" cy="61" r="2"/>':''}
 ${paw?'<g fill="#724325"><ellipse cx="311" cy="67" rx="12" ry="8"/><circle cx="300" cy="56" r="4"/><circle cx="311" cy="52" r="4"/><circle cx="322" cy="56" r="4"/></g>':''}
 <path d="M370 79h149v70H370Z" fill="#266559"/><path d="M377 93h60v46h-60zm68 0h66v46h-66Z" fill="#408674"/><circle cx="427" cy="102" r="4" fill="#ffdc78"/><circle cx="456" cy="102" r="4" fill="#ffdc78"/>
 <path d="M363 76h163v11H363Z" fill="#995431"/><path d="M370 76v-9h52v9" fill="#413f3a"/>
 <rect x="374" y="49" width="44" height="21" rx="6" fill="#c44632"/><path d="M368 49h55m-31-5h8" stroke="#622b22" stroke-width="5"/>
 <path d="M385 38q-9-6 0-15m15 16q-8-7 0-18" stroke="#ffefd1" stroke-width="4" fill="none"/>
 <path d="M463 75q-16-6-15-19h58q-3 15-15 19" fill="#fff2ca"/>
 ${[461,476,491].map((x,i)=>'<circle cx="'+x+'" cy="54" r="9" fill="'+(i===1?'#96bc42':'#f86038')+'"/>').join('')}
 ${n.decor[0]?'<ellipse cx="269" cy="156" rx="92" ry="24" fill="#ad4538" stroke="#ffe1a6" stroke-width="4"/><ellipse cx="269" cy="156" rx="70" ry="16" stroke="#f7955d" stroke-width="4" fill="none"/>':''}
 ${n.decor[2]?'<path d="M161 0Q272 42 378 0" fill="none" stroke="#714430"/>'+[180,210,240,270,300,330,360].map(x=>'<use href="#star" x="'+x+'" y="'+(22-(x-270)**2*.0018)+'"/>').join(''):''}
 ${n.bouquets?'<path d="M336 142h22l-5-26h-12Z" fill="#67bec0"/><circle cx="342" cy="110" r="9" fill="#ff845e"/><circle cx="355" cy="111" r="9" fill="#fff6d4"/><circle cx="349" cy="102" r="9" fill="#9166ae"/>':''}
 <rect data-book="rest" x="13" y="89" width="172" height="79" fill="transparent" cursor="pointer"/>
 <rect data-book="bake" x="360" y="41" width="172" height="116" fill="transparent" cursor="pointer"/>
 </svg>`;
}
