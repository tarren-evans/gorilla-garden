import { CROP_DEFINITIONS } from './crops.js';
import { BERRY_CROP_DEFINITIONS } from './berry-crops.js';
import { ORCHARD_CROP_DEFINITIONS } from './orchard-crops.js';
import { PUMPKIN_CROP_DEFINITIONS } from './pumpkin-crops.js';
import { createCollectionCatalog } from './collections.js';
export const PUMPKIN_COLLECTION_CATALOG=createCollectionCatalog({...CROP_DEFINITIONS,...BERRY_CROP_DEFINITIONS,...ORCHARD_CROP_DEFINITIONS,...PUMPKIN_CROP_DEFINITIONS});
