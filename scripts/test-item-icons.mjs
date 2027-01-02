import assert from 'node:assert/strict';
import { ITEM_ICON_IDS, getItemIcon, itemIconMarkup } from '../src/ui/item-icons.js';
import { CROP_DEFINITIONS } from '../src/data/crops.js';
for (const crop of Object.values(CROP_DEFINITIONS)) {
    assert.ok(getItemIcon(crop.id));
    assert.ok(getItemIcon(crop.seedId + 'Seed'));
}
assert.ok(getItemIcon('water'));
assert.equal(getItemIcon('credits').label, 'CamCamCredits');
assert.equal(ITEM_ICON_IDS.length, 38);
for(const id of ['pumpkin','corn','pumpkinSeed','cornSeed','chickenFeed','egg','duckFeed','duckEgg','rabbitCompost','sheepFeed','wool','pigFeed','pigCompost','dairyFeed','milk','horseFeed','horseHair','banana','bananaSeed','pineapple','pineappleSeed'])assert.ok(getItemIcon(id));
assert.equal(new Set(ITEM_ICON_IDS.map(itemIconMarkup)).size, ITEM_ICON_IDS.length);
for (const id of ITEM_ICON_IDS) {
    assert.ok(Object.isFrozen(getItemIcon(id)));
    assert.match(itemIconMarkup(id), /^<svg .*aria-hidden="true"/);
    assert.doesNotMatch(itemIconMarkup(id), /<script|https?:|onload=/i);
}
for (const id of ['unknown', '__proto__', 'constructor', '<script>']) {
    assert.equal(getItemIcon(id), null);
    assert.equal(itemIconMarkup(id), '');
}
console.log('Item icon registry: PASS (' + ITEM_ICON_IDS.length + ' unique illustrations)');
