// Permanent family residents. Only appearance is derived from the labeled photos.
// Palette and proportions are stylized for the game's existing low-poly aesthetic.
const profiles = [
    ['becki','Becki','Becki.webp','mahogany',0x612d21,0x874b34,0x43251e,0x6c3426,0xcf544c,0xe7ba82,0xdca244,'broad',1.00,'Deep mahogany plumage, tall broad comb and pale beak'],
    ['barb','Barb','Barb.webp','light-barred',0x73736d,0xe0d9c9,0x484844,0xa9a496,0xe44f42,0xe7ce85,0xf19527,'upright',1.00,'Lighter cream-gray barring, narrow upright red comb and orange eyes'],
    ['pecker','Pecker','Pecker.webp','dark-barred',0x34383a,0xb6b7af,0x232628,0x55595a,0xc74c43,0x8d8171,0xf09f24,'folded-tall',1.03,'Dark charcoal barring, tall folded comb, prominent wattles and darker beak'],
    ['ryder','Ryder','Ryder.webp','gold-laced',0x52463d,0xb5844a,0x494643,0x635137,0xb94c4a,0xb6a079,0xb88962,'low-folded',1.06,'Bronze laced feathers, gold neck streaks, gray tail and low folded comb'],
    ['heihei','HeiHei','HeiHei.webp','copper',0x924d29,0xba753d,0x382923,0x4c2c22,0xd43b37,0xb99864,0xd5a444,'serrated',.97,'Copper-brown body, very dark breast, black tail accents and serrated red comb'],
    ['wynonna','Wynonna','Wynonna.webp','gold-hackle',0x44352a,0xc58c42,0x272723,0xbd8540,0xcb5352,0xb4a080,0xf39a27,'swept',1.00,'Black-and-gold neck feathers, swept low comb, bright amber eye and pale cheek']
];

export const CHICKEN_RESIDENTS = Object.freeze(profiles.map(
    ([id,name,reference,pattern,body,accent,tail,neck,comb,beak,eye,combShape,scale,description]) =>
        Object.freeze({id,name,reference,permanent:true,description,appearance:Object.freeze({
            pattern,body,accent,tail,neck,comb,beak,eye,combShape,scale
        })})
));

export function getChickenResident(id) {
    return CHICKEN_RESIDENTS.find(chicken => chicken.id === id) ?? null;
}

// Staged common game balance, not a statement about the actual chickens.
export const CHICKEN_CARE = Object.freeze({
    feedCost:5, waterPerCycle:1, feedPerCycle:1, cycleSeconds:60,
    yieldPerCycle:1, eggSaleValue:12, feedCapacity:99
});
