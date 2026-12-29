// Original permanent residents, with distinct coat, ear and body proportions.
const profiles=[
 ['clover','Clover',0xb98755,0xe6d2b4,0xd4a27c,1,1,false],
 ['cotton','Cotton',0xf1ede2,0xfff8ed,0xe8a9b0,1.08,.92,false],
 ['pepper','Pepper',0x44454a,0xa8a8aa,0xa77e88,.92,1.12,false],
 ['mocha','Mocha',0x73513d,0xc4a68a,0xc68d89,1.12,.92,true],
 ['biscuit','Biscuit',0xd6b181,0xf4e1bb,0xd79b83,.96,1.06,true],
 ['patches','Patches',0xe7e0d4,0x634e43,0xd9a0a0,1.02,1.02,false]
];
export const RABBIT_RESIDENTS=Object.freeze(profiles.map(([id,name,coat,accent,inner,body,ear,lop])=>
 Object.freeze({id,name,permanent:true,appearance:Object.freeze({coat,accent,inner,body,ear,lop})})));
export const getRabbitResident=id=>RABBIT_RESIDENTS.find(r=>r.id===id)??null;
// Each completed care cycle yields one bag of garden compost, never an animal sale.
export const RABBIT_CARE=Object.freeze({carrotsPerCycle:1,waterPerCycle:1,cycleSeconds:60,compostPerCycle:1,compostSaleValue:24});
