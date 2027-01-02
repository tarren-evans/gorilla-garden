// One local observation per farm plus a rotating set of nature facts.
const local=[
 'The crunchy part of a carrot is its root. It grows underground!',
 'We eat lettuce leaves, but the tomato is a fruit. Look inside for its seeds!',
 'Water your berry bushes again after picking. They can grow another batch!',
 'Apple and pear trees bloom before they grow fruit.',
 'Every kernel on an ear of corn is a seed.',
 'Chickens take dust baths to clean their feathers.',
 'A duck’s webbed feet work like paddles.',
 'Rabbit teeth keep growing. Chewing hay helps wear them down.',
 'A sheep’s woolly coat is called a fleece.',
 'Pigs cool off by rolling in mud.',
 'Cows chew their food again after swallowing. That’s called chewing cud!',
 'The long hair on a horse’s neck is called a mane.',
 'A banana plant is a giant herb. Those big leaves curl together to form its trunk!',
 'Each new gorilla clue earns coins. Check your Bag to read the clues again!',
 'The Golden Carrot takes two friends to pull. Even a gorilla needs a hand!'
];
const nature=[
 'A sunflower’s center is made of lots of tiny flowers.',
 'Roots soak up water from the soil. Stems carry it up to the leaves.',
 'Bees carry pollen between flowers as they gather food.',
 'A seed uses stored food to start growing before it has leaves.',
 'Watch the bridge for salmon. They can jump upstream against the current!',
 'The tall plants with brown fuzzy tops by the river are called cattails.',
 'Water flows from the lake, over the waterfall and under our bridge.',
 'The tiny plants inside seeds need water to start growing.',
 'A pumpkin grows from a flower. Look for its seeds inside!'
];

export function createJefeFacts(random=Math.random){
 let last='',farm=0,deck=[];
 return id=>{
  if(id!==farm||!deck.length){
   const here=local[id-1];
   deck=here?[here,...nature]:[...nature];
   if(id!==farm&&here){
    farm=id;
    return last=deck.shift();
   }
   farm=id;
  }
  let i=Math.floor(random()*deck.length);
  if(deck[i]===last)i=(i+1)%deck.length;
  last=deck.splice(i,1)[0];
  return last;
 };
}
