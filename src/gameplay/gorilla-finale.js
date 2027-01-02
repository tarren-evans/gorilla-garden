export const BEDS=['sunrise','blossom','sunset'];
export const trophy={key:'trophy:goldenCarrot',id:'goldenCarrot',kind:'trophy',name:'Golden Carrot',farmIds:[15],implemented:true,rare:true};
export const TITLES=['Hangry Gorilla','Broken Garden','Make Repairs','Bring Back Color','Prepare the Soil','Grow Something Golden','Together!'];
export const SUPPLIES=[
 ['snack',13,3,-7,'banana','Pick 2 bananas'],
 ['coop',6,-3,5,'wood','Gather 2 boards'],
 ['shed',5,-5.5,7.6,'wood','Gather 2 boards'],
 ['orchard',4,5.7,6.6,'wood','Gather 2 boards'],
 ['mud',10,6.35,1,'mud','Scoop mud'],
 ['poppy',11,3,6.6,'flower','Get poppy seeds'],
 ['cosmos',12,-4,5.5,'flower','Get cosmos seeds'],
 ['marigold',13,6,7.1,'flower','Get marigold seeds'],
 ['manure',11,-6,-3.35,'manure','Collect cow manure']
].map(([id,farm,x,z,icon,label])=>({id,farm,x,z,icon,label}));
export const GROW_SECONDS=8;
const phases=[
 ['meet'],['feed'],['coop','shed','orchard'],['mud'],BEDS.map(id=>'fix-'+id),
 ['poppy','cosmos','marigold'],BEDS.map(id=>'plant-'+id),BEDS.map(id=>'water-'+id),
 ['manure'],['fertilize'],['seed'],['grow1'],['grow2'],['grow3'],['pull']
];
const stages=[1,1,2,3,3,4,4,4,5,5,6,6,6,6,7,7];
const all=phases.flat();
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
const phaseOf=set=>phases.findIndex(group=>group.some(id=>!set.has(id)));
function legacy(d){
 return plain(d)&&Object.keys(d).length===3&&typeof d.met==='boolean'&&typeof d.earned==='boolean'&&
  unique(d.watered)&&Array.from(d.watered).every(id=>d.met&&BEDS.includes(id))&&(!d.earned||d.watered.length===3);
}
export function validateFinale(d,open){
 if(!open)return d===undefined;
 if(legacy(d))return true;
 if(!plain(d)||d.version!==2||Object.keys(d).length!==4||!unique(d.done)||
    !Number.isFinite(d.wait)||d.wait<0||d.wait>GROW_SECONDS||typeof d.snack!=='boolean')return false;
 const set=new Set(d.done),phase=phaseOf(set);
 if(d.snack&&!set.has('meet'))return false;
 if(d.wait>0&&![12,13,14].includes(phase))return false;
 return Array.from(set).every(id=>all.includes(id)&&(phase===-1||phases.slice(0,phase+1).flat().includes(id)));
}
export function donationMatches(data){
 const d=data?.finale;
 const used=d?.version===2&&Array.isArray(d.done)&&d.done.includes('feed')&&!d.snack;
 return (data?.tropical?.inventory?.banana?.donated??0)===(used?2:0);
}
export function createFinale(open,resources,bananas){
 const done=new Set();
 let snack=false,wait=0;
 const has=id=>done.has(id);
 function pending(){
  if(!open()||wait>0)return [];
  if(has('meet')&&!has('feed')&&!snack&&bananas.produce<2)return ['snack'];
  return (phases[phaseOf(done)]??[]).filter(id=>!has(id));
 }
 function act(id){
  if(!pending().includes(id))return false;
  if(id==='snack'){snack=true;return true;}
  if(id==='feed'&&!snack){
   if(bananas.produce<2||bananas.donated)return false;
   bananas.produce-=2;bananas.donated=2;
  }
  if(id.startsWith('water-')||id.startsWith('grow')){
   if(resources.water<1)return false;
   resources.water--;
   if(id.startsWith('grow'))wait=GROW_SECONDS;
  }
  done.add(id);return true;
 }
 return Object.freeze({
  get met(){return has('meet')},get earned(){return has('pull')},
  get ready(){return has('grow3')&&!wait},get wait(){return wait},
  get growth(){return ['grow1','grow2','grow3'].filter(has).length},
  get count(){return BEDS.filter(id=>has('water-'+id)).length},
  get stage(){return stages[phaseOf(done)]??7},
  get snack(){return snack},has,pending,act,
  meet:()=>act('meet'),water:id=>act('water-'+id),harvest:()=>act('pull'),
  advance(dt){if(open()&&wait&&Number.isFinite(dt)&&dt>0)wait=Math.max(0,wait-dt);},
  snapshot:()=>({version:2,done:[...done],snack,wait}),
  restore(d){
   if(!validateFinale(d,open()))return false;
   done.clear();wait=0;snack=false;
   if(!d)return true;
   if(legacy(d)){
    // Credit previous flower care without charging for the earlier steps.
    if(d.met)done.add('meet');
    if(d.watered.length){
     snack=true;
     for(const id of phases.slice(0,7).flat())done.add(id);
     for(const id of d.watered)done.add('water-'+id);
    }
    if(d.earned)for(const id of all)done.add(id);
   }else{
    for(const id of d.done)done.add(id);
    snack=d.snack;wait=d.wait;
   }
   return true;
  }
 });
}
