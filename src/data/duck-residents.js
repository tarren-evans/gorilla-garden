// Original game ducks, not representations of real animals. All are permanent laying hens.
const profiles=[
    ['puddle','Puddle','white',0xf8f5e8,0xe5dfce,0xf0d5a2,0xeaa447],
    ['splash','Splash','brown',0x986d44,0x634730,0xcbb78b,0xb68b48],
    ['pebble','Pebble','slate',0x8495a0,0x53616c,0xb9c4c8,0xd6a55c],
    ['sunny','Sunny','buff',0xd7ab6f,0xb2844a,0xf3d49d,0xe0a550],
    ['ripple','Ripple','pied',0xf3eddf,0x525966,0x747c85,0xe5a54d],
    ['waddles','Waddles','dark',0x4d554d,0x303b35,0x718077,0xc19c58]
];
export const DUCK_RESIDENTS=Object.freeze(profiles.map(([id,name,pattern,body,wing,neck,bill])=>
    Object.freeze({id,name,permanent:true,appearance:Object.freeze({pattern,body,wing,neck,bill})})));
export const getDuckResident=id=>DUCK_RESIDENTS.find(d=>d.id===id)??null;
// Provisional game balance, consistent with the shared animal-care engine.
export const DUCK_CARE=Object.freeze({feedCost:7,feedPerCycle:1,waterPerCycle:1,cycleSeconds:90,yieldPerCycle:1,eggSaleValue:18,feedCapacity:99});
