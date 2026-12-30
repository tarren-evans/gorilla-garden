// Permanent original residents. Wool, face and markings are individual visual traits.
const profiles=[
 ['cloud','Cloud',0xf3efe4,0xd7c5a7,0xfffbef,1.04],
 ['misty','Misty',0xbfc2c9,0x55515a,0xe2e1e5,.96],
 ['oreo','Oreo',0xf4f0e6,0x34343b,0xd1d1ce,1.02],
 ['maple','Maple',0xd4ad7a,0x966844,0xe8c89d,.98],
 ['midnight','Midnight',0x494751,0x29292f,0x77747e,1.07],
 ['pearl','Pearl',0xffe6bf,0xb9a38c,0xfff3df,.92]
];
export const SHEEP_RESIDENTS=Object.freeze(profiles.map(([id,name,wool,face,accent,size])=>
 Object.freeze({id,name,permanent:true,appearance:Object.freeze({wool,face,accent,size})})));
export const getSheepResident=id=>SHEEP_RESIDENTS.find(r=>r.id===id)??null;
// The shared animal engine calls its generic product sale price eggSaleValue for legacy reasons.
export const SHEEP_CARE=Object.freeze({feedCost:9,feedPerCycle:1,waterPerCycle:1,cycleSeconds:120,yieldPerCycle:2,eggSaleValue:16,feedCapacity:99});
export const SHEEP_PRODUCT=Object.freeze({id:'wool',name:'Wool',saleValue:SHEEP_CARE.eggSaleValue});
