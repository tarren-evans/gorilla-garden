// Original permanent residents. Names and colors can be changed after preview.
const profiles=[
 ['poppy','Poppy',0xf2a9ad,0xf9c4c1,1],
 ['peaches','Peaches',0xedb397,0xfbd6bb,.96],
 ['truffle','Truffle',0x8e6659,0xc29680,1.04],
 ['spot','Spot',0xf3c4b9,0x775954,1.02],
 ['hazel','Hazel',0xc9977f,0xf0bc9e,.94],
 ['penny','Penny',0xd98b91,0xf2b6b4,1.06]
];
export const PIG_RESIDENTS=Object.freeze(profiles.map(([id,name,coat,accent,size])=>Object.freeze({id,name,permanent:true,appearance:Object.freeze({coat,accent,size})})));
export const getPigResident=id=>PIG_RESIDENTS.find(r=>r.id===id)??null;

// Provisional sandbox balance. The existing shared animal engine names its sale field eggSaleValue.
export const PIG_CARE=Object.freeze({feedCost:10,feedPerCycle:1,waterPerCycle:1,cycleSeconds:90,yieldPerCycle:1,eggSaleValue:20,feedCapacity:99});
