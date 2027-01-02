import {getFarmProgression} from '../data/progression.js';
import {itemIconMarkup} from './item-icons.js';
import {SHEEP_CARE} from '../data/sheep-residents.js';
export function sheepShopMarkup(stock,resources,status=null){
 const b=(action,q,text,enabled)=>'<button type="button" data-sheep-action="'+action+'" data-quantity="'+q+'" '+(enabled?'':'disabled')+'>'+text+'</button>';
 return '<section class="farm-shop-card"><h3>Sheep Feed</h3><p>'+itemIconMarkup('sheepFeed')+' Feed: '+stock.feed+'/'+SHEEP_CARE.feedCapacity+'</p>'+
 [1,5].map(q=>b('buyFeed',q,'Buy '+q+' feed · '+(q*SHEEP_CARE.feedCost)+' credits',resources.coins>=q*SHEEP_CARE.feedCost&&stock.feed+q<=SHEEP_CARE.feedCapacity)).join('')+
 '</section><section class="farm-shop-card"><h3>Wool</h3><p>'+itemIconMarkup('wool')+' Wool: '+stock.produce+'</p>'+
 [1,5].map(q=>b('sellProduce',q,'Sell '+q+' wool · '+(q*SHEEP_CARE.eggSaleValue)+' credits',stock.produce>=q)).join('')+
 '</section><section class="farm-shop-card farm-shop-expansion"><h3>Next: Pig Farm</h3>'+
 (status?'<p>Wool: '+Math.min(status.objectives[0].current,status.objectives[0].target)+'/'+status.objectives[0].target+' | Coins: '+status.coins+'/'+status.cost+'</p><button type="button" data-pig-unlock '+(status.eligible&&!status.alreadyUnlocked?'':'disabled')+'>'+(status.alreadyUnlocked?'Already Unlocked':'Unlock for '+status.cost+' Coins')+'</button>':'<p>Collect 25 wool and '+getFarmProgression(9).cost+' coins.</p>')+'</section>';
}
