const definitions = [
    {
        id: 1,
        name: 'My First Garden',
        theme: 'garden',
        terrain: 'grass',
        crops: ['carrot'],
        animals: [],
        structures: ['farm-shop', 'seed-crate', 'watering-station', 'harvest-basket'],
        features: ['planting-beds', 'trees', 'flowers'],
        gameplay: 'planting'
    },
    {
        id: 2,
        name: 'Vegetable Patch',
        theme: 'vegetables',
        terrain: 'grass',
        crops: ['lettuce', 'tomato'],
        animals: [],
        structures: ['tool-shed', 'watering-station'],
        features: ['planting-beds', 'trellises'],
        gameplay: 'crop-variety'
    },
    {
        id: 3,
        name: 'Berry Garden',
        theme: 'berries',
        terrain: 'grass',
        crops: ['strawberry', 'blueberry'],
        animals: [],
        structures: ['harvest-basket'],
        features: ['berry-bushes', 'flowers'],
        gameplay: 'berry-harvesting'
    },
    {
        id: 4,
        name: 'Fruit Orchard',
        theme: 'orchard',
        terrain: 'grass',
        crops: ['apple', 'pear'],
        animals: [],
        structures: ['fruit-stand'],
        features: ['fruit-trees', 'orchard-paths'],
        gameplay: 'tree-harvesting'
    },
    {
        id: 5,
        name: 'Pumpkin Patch',
        theme: 'pumpkins',
        terrain: 'soil',
        crops: ['pumpkin', 'corn'],
        animals: [],
        structures: ['storage-shed'],
        features: ['large-planting-beds', 'winding-paths'],
        gameplay: 'large-crops'
    },
    {
        id: 6,
        name: 'Chicken Farm',
        theme: 'poultry',
        terrain: 'grass',
        crops: [],
        animals: ['chicken'],
        structures: ['chicken-coop', 'feeder'],
        features: ['animal-enclosure', 'nests'],
        gameplay: 'egg-collection'
    },
    {
        id: 7,
        name: 'Duck Pond',
        theme: 'pond',
        terrain: 'grass',
        crops: [],
        animals: ['duck'],
        structures: ['duck-shelter', 'feeder'],
        features: ['pond', 'reeds'],
        gameplay: 'waterfowl-care'
    },
    {
        id: 8,
        name: 'Rabbit Garden',
        theme: 'rabbits',
        terrain: 'grass',
        crops: ['carrot'],
        animals: ['rabbit'],
        structures: ['rabbit-hutch', 'feeder'],
        features: ['planting-beds', 'animal-enclosure'],
        gameplay: 'crop-and-animal-care'
    },
    {
        id: 9,
        name: 'Sheep Meadow',
        theme: 'meadow',
        terrain: 'grass',
        crops: [],
        animals: ['sheep'],
        structures: ['sheep-shelter'],
        features: ['pasture', 'wildflowers'],
        gameplay: 'sheep-care'
    },
    {
        id: 10,
        name: 'Pig Farm',
        theme: 'pigs',
        terrain: 'grass',
        crops: [],
        animals: ['pig'],
        structures: ['pig-shelter', 'feeding-trough'],
        features: ['mud-patch', 'animal-enclosure'],
        gameplay: 'pig-care'
    },
    {
        id: 11,
        name: 'Dairy Farm',
        theme: 'dairy',
        terrain: 'grass',
        crops: [],
        animals: ['cow'],
        structures: ['barn', 'milking-station'],
        features: ['pasture', 'feeding-trough'],
        gameplay: 'milk-collection'
    },
    {
        id: 12,
        name: 'Horse Ranch',
        theme: 'ranch',
        terrain: 'grass',
        crops: [],
        animals: ['horse'],
        structures: ['stable', 'feeding-trough'],
        features: ['paddock', 'ranch-paths'],
        gameplay: 'horse-care'
    },
    {
        id: 13,
        name: 'Tropical Garden',
        theme: 'tropical',
        terrain: 'tropical-grass',
        crops: ['banana', 'pineapple'],
        animals: [],
        structures: ['tropical-shelter'],
        features: ['palm-trees', 'tropical-flowers'],
        gameplay: 'tropical-harvesting'
    },
    {
        id: 14,
        name: 'Jungle Outskirts',
        theme: 'jungle-edge',
        terrain: 'jungle-grass',
        crops: [],
        animals: [],
        structures: [],
        features: ['dense-vegetation', 'jungle-path', 'gorilla-clues'],
        gameplay: 'exploration'
    },
    {
        id: 15,
        name: "Gorilla's Garden",
        theme: 'jungle-finale',
        terrain: 'jungle-grass',
        crops: [],
        animals: [],
        structures: [],
        features: ['jungle-clearing', 'golden-carrot'],
        gameplay: 'gorilla-finale'
    }
];

function freezeDefinition(definition) {
    return Object.freeze({
        ...definition,
        crops: Object.freeze([...definition.crops]),
        animals: Object.freeze([...definition.animals]),
        structures: Object.freeze([...definition.structures]),
        features: Object.freeze([...definition.features])
    });
}

export const FARM_DEFINITIONS = Object.freeze(
    definitions.map(freezeDefinition)
);

export function getFarmDefinition(id) {
    if (!Number.isInteger(id) ||
        id < 1 ||
        id > FARM_DEFINITIONS.length) {
        throw new RangeError(`Invalid farm definition: ${id}`);
    }

    return FARM_DEFINITIONS[id - 1];
}