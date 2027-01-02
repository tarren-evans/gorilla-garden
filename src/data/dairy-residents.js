// Original permanent residents. Names and colors can be changed after preview.
const profiles=[
 ['clover','Clover',0xfff9ed,0x302a30,1],
 ['maple','Maple',0xe1aa70,0x86472e,.94],
 ['dottie','Dottie',0xfff4d9,0xa95332,1.06],
 ['pepper','Pepper',0x393137,0xfff9ee,.97],
 ['buttercup','Buttercup',0xffe2a1,0xd49851,.91],
 ['bluebell','Bluebell',0xe2dcd5,0x666478,1.03]
];
export const DAIRY_RESIDENTS=Object.freeze(profiles.map(([id,name,coat,accent,size])=>Object.freeze({id,name,permanent:true,appearance:Object.freeze({coat,accent,size})})));
export const getDairyResident=id=>DAIRY_RESIDENTS.find(r=>r.id===id)??null;

// Provisional sandbox balance. The existing shared animal engine names its sale field eggSaleValue.
export const DAIRY_CARE=Object.freeze({feedCost:10,feedPerCycle:1,waterPerCycle:1,cycleSeconds:120,yieldPerCycle:1,eggSaleValue:30,feedCapacity:99});
