import assert from 'node:assert/strict';
import { resolveDeveloperMode, createMemoryStorage } from '../src/data/developer-mode.js';
import { createPreferences, PREFERENCES_KEY } from '../src/data/preferences.js';
import { createAdventureStore, SAVE_SETTINGS } from '../src/data/adventure-save.js';
for (const host of ['localhost','127.0.0.1','[::1]']) {
  assert.equal(resolveDeveloperMode({hostname:host,search:'?dev=1'},true),true);
  assert.equal(resolveDeveloperMode({hostname:host,search:'?dev=1'},false),false);
  assert.equal(resolveDeveloperMode({hostname:host,search:''},true),false);
}
assert.equal(resolveDeveloperMode({hostname:'example.com',search:'?dev=1'},true),false);
const normal=createMemoryStorage(), sandbox=createMemoryStorage();
for(const key of [SAVE_SETTINGS.primaryKey,SAVE_SETTINGS.recoveryKey,PREFERENCES_KEY]) normal.setItem(key,'sentinel');
createPreferences(sandbox);
const store=createAdventureStore({storage:sandbox});
assert.equal(store.load(),null);
assert.equal(store.clear(),true);
for(const key of [SAVE_SETTINGS.primaryKey,SAVE_SETTINGS.recoveryKey,PREFERENCES_KEY]) {
  sandbox.setItem(key,'sandbox');
  assert.equal(normal.getItem(key),'sentinel');
  assert.equal(createMemoryStorage().getItem(key),null);
}
console.log('Developer mode gating and storage isolation: PASS');
