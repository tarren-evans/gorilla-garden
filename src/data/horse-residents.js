// Original permanent residents. Names and colors can be changed after preview.
const profiles=[
 ['copper','Copper',0xb75c35,0x552b24,1.02],
 ['sunny','Sunny',0xe3b15f,0xffedbb,.94],
 ['midnight','Midnight',0x393647,0x211e29,1.05],
 ['patches','Patches',0xfff1d7,0x84452a,.98],
 ['misty','Misty',0xc2c5cc,0x595367,1],
 ['biscuit','Biscuit',0xb68659,0x3e2920,.90]
];
export const HORSE_RESIDENTS=Object.freeze(profiles.map(([id,name,coat,accent,size])=>Object.freeze({id,name,permanent:true,appearance:Object.freeze({coat,accent,size})})));
export const getHorseResident=id=>HORSE_RESIDENTS.find(r=>r.id===id)??null;

// Provisional sandbox balance. The existing shared animal engine names its sale field eggSaleValue.
export const HORSE_CARE=Object.freeze({feedCost:12,feedPerCycle:1,waterPerCycle:1,cycleSeconds:120,yieldPerCycle:1,eggSaleValue:36,feedCapacity:99});
