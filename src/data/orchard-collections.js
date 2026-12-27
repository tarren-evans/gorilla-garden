import { CROP_DEFINITIONS } from './crops.js';
import { BERRY_CROP_DEFINITIONS } from './berry-crops.js';
import { ORCHARD_CROP_DEFINITIONS } from './orchard-crops.js';
import { createCollectionCatalog } from './collections.js';
export const ORCHARD_COLLECTION_CATALOG = createCollectionCatalog({...CROP_DEFINITIONS,...BERRY_CROP_DEFINITIONS,...ORCHARD_CROP_DEFINITIONS});
