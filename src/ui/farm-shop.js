import {tropicalShopMarkup,jungleUnlockMarkup} from './tropical-shop.js';
import {dairyShopMarkup} from './dairy-shop.js';
import {horseShopMarkup} from './horse-shop.js';
import {pigShopMarkup} from './pig-shop.js';
import {sheepShopMarkup} from './sheep-shop.js';
import { rabbitShopMarkup } from './rabbit-shop.js';
import { duckShopMarkup } from './duck-shop.js';
import { chickenShopMarkup } from './chicken-shop.js';
import { orchardShopMarkup } from './orchard-shop.js';
import { pumpkinShopMarkup } from './pumpkin-shop.js';
import { berryShopMarkup } from "./berry-shop.js";
import { getCropSeedCost, getCropSaleValue } from '../data/crops.js';
import { itemIconMarkup } from './item-icons.js';
import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getCarrotSaleValue,
    getProduceSaleValue
} from '../gameplay/economy.js';

// Shops show ownership and the next milestone.
export function renewableExpansionMarkup(status,orchardMode=false,pumpkinMode=false,chickenMode=false,duckMode=false) {
    const objective=status.objectives[0];
    const title=duckMode?'Next Farm: Rabbit Garden':chickenMode?'Next Farm: Duck Pond':pumpkinMode?'Next Farm: Chicken Farm':orchardMode?'Next Farm: Pumpkin Patch':'Next Farm: Fruit Orchard';
    const complete=status.alreadyUnlocked;
    const message=complete?(duckMode?'Rabbit Garden is open!':chickenMode?'Duck Pond is open!':pumpkinMode?'Chicken Farm is open!':orchardMode?'Pumpkin Patch is open!':'Fruit Orchard is open!'):status.eligible?'Ready to unlock!':'Keep growing and selling!';
    const button=`<button type="button" ${duckMode?'data-rabbit-unlock':chickenMode?'data-duck-unlock':pumpkinMode?'data-chicken-unlock':orchardMode?'data-pumpkin-unlock':'data-orchard-unlock'} ${status.eligible&&!complete?'':'disabled'}>${complete?'Already Unlocked':`Unlock for ${status.cost} Coins`}</button>`;
    return `<section class="farm-shop-card farm-shop-expansion"><h3>${title}</h3><div class="farm-shop-requirement"><span>${objective.label}: ${Math.min(objective.current,objective.target)}/${objective.target}</span><progress max="${objective.target}" value="${Math.min(objective.current,objective.target)}"></progress></div><div class="farm-shop-requirement"><span>Expansion coins: ${status.coins}/${status.cost}</span><progress max="${status.cost}" value="${Math.min(status.coins,status.cost)}"></progress></div><strong>${message}</strong>${button}</section>`;
}

export function createFarmShopUI({
    app,
    state,
    getExpansion,
    onExpand = () => false,
    getVegetables = () => null,
    getBerryOffers = () => [], berryNearby = () => false, berryTransact = () => 0,
    getOrchardOffers = () => [], orchardNearby = () => false, orchardTransact = () => 0,
    getPumpkinOffers=()=>[],pumpkinNearby=()=>false,pumpkinTransact=()=>0,
    getChickenOffers=()=>[], chickenNearby=()=>false, chickenTransact=()=>0,
    getDuckOffers=()=>[], duckNearby=()=>false, duckTransact=()=>0,
    rabbitNearby=()=>false, rabbitTransact=()=>0,
    sheepNearby=()=>false, sheepTransact=()=>0,
    dairyNearby=()=>false, dairyTransact=()=>0,
    getTropicalOffers=()=>[], tropicalNearby=()=>false, tropicalTransact=()=>0,
    horseNearby=()=>false, horseTransact=()=>0,
    pigNearby=()=>false, pigTransact=()=>0,
    seedCapacity,
    onChange,
    onTransaction
}) {
    const overlay = document.createElement('section');

    overlay.className = 'farm-shop-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Farm Shop');

    overlay.innerHTML = `
        <div class="farm-shop-panel">
            <header class="farm-shop-heading">
                <div>
                    <small>MY FIRST GARDEN</small>
                    <h2>Farm Shop</h2>
                </div>
                <button type="button"
                    data-shop-action="close"
                    class="farm-shop-close"
                    aria-label="Close shop">Close</button>
            </header>

            <div class="farm-shop-balances">
                <strong id="shop-coins"></strong>
                <span id="shop-seeds"></span>
                <span id="shop-carrots"></span>
                <span id="shop-golden-carrots"></span>
            </div>

            <div class="farm-shop-grid">
                <section class="farm-shop-card">
                    <h3>Buy Seeds</h3>


                    <button type="button" data-shop-action="buy-one">
                        1 Seed - ${ECONOMY_SETTINGS.singleSeedPrice} Coins
                    </button>

                    <button type="button" data-shop-action="buy-five">
                        5 Seeds - ${ECONOMY_SETTINGS.seedBundlePrice} Coins
                    </button>

                    <button type="button"
                        data-shop-action="free-seeds"
                        class="farm-shop-secondary">
                        Free Emergency Seeds
                    </button>
                </section>

                <section class="farm-shop-card">
                    <h3>Sell Carrots</h3>


                    <button type="button" data-shop-action="sell-one">
                        Sell 1 Carrot
                    </button>

                    <button type="button"
                        class="farm-shop-golden"
                        data-shop-action="sell-golden">
                        Sell Golden Carrot - 100 Coins
                    </button>

                    <button type="button" data-shop-action="sell-all">
                        Sell All Produce
                    </button>
                </section>

                <section class="farm-shop-card farm-shop-expansion">
                    <h3>Next Farm: Vegetable Patch</h3>

                    <div class="farm-shop-requirement">
                        <span id="shop-objective"></span>
                        <progress id="shop-objective-bar"
                            max="3" value="0"></progress>
                    </div>

                    <div class="farm-shop-requirement">
                        <span id="shop-funds"></span>
                        <progress id="shop-funds-bar"
                            max="50" value="25"></progress>
                    </div>

                    <strong id="shop-expansion-status"></strong>

                    <button type="button" disabled
                        data-shop-action="expand">
                        Expansion Coming Soon
                    </button>
                </section>
            </div>

            <div class="farm-shop-feedback"
                id="shop-feedback"
                role="status"
                aria-live="polite"></div>
        </div>
    `;

    // Keep existing balance text and transaction controls intact.
    for (const [elementId, iconId] of [
        ['shop-coins', 'credits'], ['shop-seeds', 'carrotSeed'], ['shop-carrots', 'carrot'],
        ['shop-golden-carrots', 'goldenCarrot']
    ]) {
        const element = overlay.querySelector(`#${elementId}`);
        const icon = document.createElement('span');
        icon.className = 'item-icon-slot';
        icon.innerHTML = itemIconMarkup(iconId);
        element.before(icon);
        icon.appendChild(element);
    }
    app.appendChild(overlay);

    const elements = {};

    for (const id of [
        'coins',
        'seeds',
        'carrots',
        'golden-carrots',
        'objective',
        'objective-bar',
        'funds',
        'funds-bar',
        'expansion-status',
        'feedback'
    ]) {
        elements[id] = overlay.querySelector(`#shop-${id}`);
    }

    const buttons = {};

    for (const button of overlay.querySelectorAll(
        'button[data-shop-action]'
    )) {
        buttons[button.dataset.shopAction] = button;
    }

    function actionArt(button, verb, icon, quantity, price) {
        const label = `${verb} ${quantity} ${icon === 'carrotSeed' ? 'carrot seeds' : icon} ${price === null ? 'free' : `for ${price} CamCamCredits`}`;
        if (button.getAttribute('aria-label') === label) return;
        button.setAttribute('aria-label', label);
        button.classList.add('shop-visual-action');
        button.innerHTML = `<span>${verb}</span>${itemIconMarkup(icon)}<span>${quantity}</span><span class="shop-action-price">${price === null ? 'Free' : `${itemIconMarkup('credits')}${price}`}</span>`;
    }
    actionArt(buttons['buy-one'], 'Buy', 'carrotSeed', 1, getSeedOffer(1).cost);
    actionArt(buttons['buy-five'], 'Buy', 'carrotSeed', 5, getSeedOffer(5).cost);
    actionArt(buttons['free-seeds'], 'Get', 'carrotSeed', ECONOMY_SETTINGS.emergencySeeds, null);
    actionArt(buttons['sell-one'], 'Sell', 'carrot', 1, ECONOMY_SETTINGS.carrotSalePrice);
    actionArt(buttons['sell-golden'], 'Sell', 'goldenCarrot', 1, ECONOMY_SETTINGS.goldenCarrotSalePrice);
    const vegetableCards = document.createElement('section');
    vegetableCards.className = 'farm-shop-card';
    vegetableCards.innerHTML = '<h3>Vegetables</h3>' + ['lettuce', 'tomato'].map(c => `<div class="shop-vegetable-stock" data-stock="${c}">${itemIconMarkup(c+'Seed')}<span data-seeds></span>${itemIconMarkup(c)}<span data-produce></span></div><button type="button" data-shop-action="buy-${c}"></button><button type="button" data-shop-action="sell-${c}"></button>`).join('');
    overlay.querySelector('.farm-shop-grid').appendChild(vegetableCards);
    for (const button of vegetableCards.querySelectorAll('button')) buttons[button.dataset.shopAction] = button;
    for (const crop of ['lettuce', 'tomato']) {
        actionArt(buttons['buy-'+crop], 'Buy', crop+'Seed', 1, getCropSeedCost(crop));
        actionArt(buttons['sell-'+crop], 'Sell', crop, 1, getCropSaleValue(crop));
    }
    const berryCards=document.createElement('div');
    berryCards.className='farm-shop-grid'; berryCards.hidden=true;
    overlay.querySelector('.farm-shop-grid').after(berryCards);
    const annualGrid=overlay.querySelector('.farm-shop-grid');
    let berryMode=false, orchardMode=false, pumpkinMode=false, chickenMode=false, duckMode=false, rabbitMode=false, sheepMode=false, tropicalMode=false, horseMode=false, dairyMode=false, pigMode=false, berrySignature='';
    let opened = false;
    let previousFocus = null;

    function setText(element, value) {
        if (element.textContent !== value) {
            element.textContent = value;
        }
    }

    function refresh() {
        if (!opened) return;

        const inventory = state.snapshot();
        const expansion = getExpansion();
        const annualExpansion=annualGrid.querySelector('.farm-shop-expansion');
        annualExpansion.hidden=expansion.farmId>2;
        setText(annualExpansion.querySelector('h3'), expansion.nextFarmId===3?'Next Farm: Berry Garden':'Next Farm: Vegetable Patch');
        if(tropicalMode){
            setText(elements.coins,String(inventory.coins));
            const offers=getTropicalOffers(),next=getExpansion(13),signature=JSON.stringify([inventory.coins,offers,next]);
            if(signature!==berrySignature){berryCards.innerHTML=tropicalShopMarkup(offers)+jungleUnlockMarkup(next);berrySignature=signature;}
            return;
        }
        if (horseMode) {
            setText(elements.coins,String(inventory.coins));
            const stock=state.horseStock(),next=getExpansion(12),signature=JSON.stringify([inventory.coins,stock,next]);
            if(signature!==berrySignature){berryCards.innerHTML=horseShopMarkup(stock,inventory,next);berrySignature=signature;}
            return;
        }
        if (dairyMode) {
            setText(elements.coins,String(inventory.coins));
            const stock=state.dairyStock(),next=getExpansion(11),signature=JSON.stringify([inventory.coins,stock,next]);
            if(signature!==berrySignature){berryCards.innerHTML=dairyShopMarkup(stock,inventory,next);berrySignature=signature;}
            return;
        }
        if (pigMode) {
            setText(elements.coins,String(inventory.coins));
            const stock=state.pigStock(),next=getExpansion(10),signature=JSON.stringify([inventory.coins,stock,next]);
            if(signature!==berrySignature){berryCards.innerHTML=pigShopMarkup(stock,inventory,next);berrySignature=signature;}
            return;
        }
        if (sheepMode) {
            setText(elements.coins,String(inventory.coins));
            const stock=state.sheepStock(),next=getExpansion(9),signature=JSON.stringify([inventory.coins,stock,next]);
            if(signature!==berrySignature){berryCards.innerHTML=sheepShopMarkup(stock,inventory,next);berrySignature=signature;}
            return;
        }
        if (rabbitMode) {
            setText(elements.coins,String(inventory.coins));
            const stock=state.rabbitGameplay.stock(),next=getExpansion(8),signature=JSON.stringify([inventory.seeds,inventory.carrots,inventory.coins,stock,next]);
            if(signature!==berrySignature){berryCards.innerHTML=rabbitShopMarkup(inventory,stock,next,seedCapacity);berrySignature=signature;}
            return;
        }
        if (duckMode) {
            setText(elements.coins,String(inventory.coins));
            const offers=getDuckOffers(),stock=state.duckStock(),next=getExpansion(7),signature=JSON.stringify([offers,stock,next]);
            if(signature!==berrySignature){
                berryCards.innerHTML=duckShopMarkup(offers,stock)+renewableExpansionMarkup(next,false,false,false,true);
                berrySignature=signature;
            }
            return;
        }
        if (chickenMode) {
            setText(elements.coins,String(inventory.coins));
            const offers=getChickenOffers(),stock=state.chickenStock(),next=getExpansion(6);
            const signature=JSON.stringify([offers,stock,next]);
            if(signature!==berrySignature){
                berryCards.innerHTML=chickenShopMarkup(offers,stock)+renewableExpansionMarkup(next,false,false,true);
                berrySignature=signature;
            }
            return;
        }
        if (berryMode) {
            setText(elements.coins,String(inventory.coins));
            const offers=pumpkinMode?getPumpkinOffers():orchardMode?getOrchardOffers():getBerryOffers();
            const next=getExpansion(pumpkinMode?5:orchardMode?4:3);
            const signature=JSON.stringify([offers,next]);
            if(signature!==berrySignature){
                berryCards.innerHTML=(pumpkinMode?pumpkinShopMarkup(offers):orchardMode?orchardShopMarkup(offers):berryShopMarkup(offers))+renewableExpansionMarkup(next,orchardMode,pumpkinMode);
                berrySignature=signature;
            }
            return;
        }
        const veg=getVegetables();
        vegetableCards.hidden=!veg;
        for(const crop of ['lettuce','tomato']) {
            const cost = getCropSeedCost(crop);
            const v=veg?.[crop];
            const buy=buttons['buy-'+crop], sell=buttons['sell-'+crop];
            buy.disabled=!v||inventory.coins<cost||v.seeds>=seedCapacity;
            sell.disabled=!v||v.produce<1;
            const stock = vegetableCards.querySelector(`[data-stock="${crop}"]`);
            setText(stock.querySelector('[data-seeds]'), String(v?.seeds ?? 0));
            setText(stock.querySelector('[data-produce]'), String(v?.produce ?? 0));
            stock.setAttribute('aria-label', `${crop}: ${v?.seeds ?? 0} seeds, ${v?.produce ?? 0} produce`);
        }

        setText(elements.coins, String(inventory.coins));
        elements.coins.setAttribute('aria-label', `${inventory.coins} CamCamCredits`);
        setText(elements.seeds, String(inventory.seeds));
        setText(elements.carrots, String(inventory.carrots));

        setText(
            elements['golden-carrots'],
            String(inventory.goldenCarrots)
        );

        elements.seeds.setAttribute('aria-label', `${inventory.seeds} carrot seeds`);
        elements.carrots.setAttribute('aria-label', `${inventory.carrots} carrots`);
        elements['golden-carrots'].setAttribute('aria-label', `${inventory.goldenCarrots} golden carrots`);
        const single = getSeedOffer(1);
        const bundle = getSeedOffer(5);

        buttons['buy-one'].disabled =
            inventory.coins < single.cost ||
            inventory.seeds + single.quantity > seedCapacity;

        buttons['buy-five'].disabled =
            inventory.coins < bundle.cost ||
            inventory.seeds + bundle.quantity > seedCapacity;

        buttons['free-seeds'].disabled =
            inventory.seeds !== 0;

        buttons['sell-one'].disabled =
            inventory.carrots < 1;

        buttons['sell-golden'].hidden=elements['golden-carrots'].parentElement.hidden=!inventory.goldenCarrots;
        buttons['sell-golden'].disabled =
            inventory.goldenCarrots < 1;

        buttons['sell-all'].disabled =
            inventory.carrots + inventory.goldenCarrots < 1;

        const total = getProduceSaleValue(inventory.carrots, inventory.goldenCarrots);
        const sellAll = buttons['sell-all'];
        const allLabel = `Sell all carrots for ${total} CamCamCredits`;
        if (sellAll.getAttribute('aria-label') !== allLabel) {
            sellAll.setAttribute('aria-label', allLabel);
            sellAll.classList.add('shop-visual-action');
            sellAll.innerHTML = `<span>Sell All</span>${itemIconMarkup('carrot')}${inventory.goldenCarrots?itemIconMarkup('goldenCarrot'):''}<span class="shop-action-price">${itemIconMarkup('credits')}${total}</span>`;
        }

        const objective = expansion.objectives[0];

        setText(
            elements.objective,
            `${objective.label}: ${Math.min(
                objective.current,
                objective.target
            )}/${objective.target}`
        );

        elements['objective-bar'].max = objective.target;
        elements['objective-bar'].value = Math.min(
            objective.current,
            objective.target
        );

        setText(
            elements.funds,
            `Expansion coins: ${inventory.coins}/${expansion.cost}`
        );

        elements['funds-bar'].max = expansion.cost;
        elements['funds-bar'].value = Math.min(
            inventory.coins,
            expansion.cost
        );

        setText(
            elements['expansion-status'],
            expansion.alreadyUnlocked
                ? 'Berry Garden is open!'
                : expansion.eligible
                    ? 'Requirements complete! Ready to expand.'
                    : 'Keep growing and selling!'
        );

        setText(
            buttons.expand,
            expansion.alreadyUnlocked
                ? 'Already Unlocked'
                : expansion.eligible
                    ? `Unlock for ${expansion.cost} Coins`
                    : `Unlock for ${expansion.cost} Coins`
        );

        buttons.expand.disabled = !expansion.eligible;
    }

    function open(mode) {
        if (opened || (mode==='berry' && !berryNearby()) || (mode==='orchard' && !orchardNearby()) || (mode==='pumpkin' && !pumpkinNearby()) || (mode==='chicken' && !chickenNearby()) || (mode==='duck' && !duckNearby()) || (mode==='rabbit' && !rabbitNearby()) || (mode==='sheep' && !sheepNearby()) || (mode==='tropical' && !tropicalNearby()) || (mode==='horse' && !horseNearby()) || (mode==='dairy' && !dairyNearby()) || (mode==='pig' && !pigNearby())) return false;
        tropicalMode=mode==='tropical'; horseMode=mode==='horse'; dairyMode=mode==='dairy'; pigMode=mode==='pig'; sheepMode=mode==='sheep'; rabbitMode=mode==='rabbit'; duckMode=mode==='duck'; chickenMode=mode==='chicken'; pumpkinMode=mode==='pumpkin'; orchardMode=mode==='orchard'; berryMode=mode==='berry'||orchardMode||pumpkinMode||chickenMode||duckMode||rabbitMode||sheepMode||pigMode||dairyMode||horseMode||tropicalMode; berryCards.hidden=!berryMode; annualGrid.hidden=berryMode;
        overlay.querySelector('.farm-shop-heading h2').textContent=tropicalMode?'Fruit Shop':horseMode?'Ranch Shop':dairyMode?'Dairy Shop':pigMode?'Pig Shop':sheepMode?'Sheep Shop':rabbitMode?'Rabbit Shop':duckMode?'Duck Shop':chickenMode?'Chicken Shop':pumpkinMode?'Pumpkin Shop':orchardMode?'Fruit Stand':berryMode?'Berry Shop':'Farm Shop';
        overlay.querySelector('.farm-shop-heading small').textContent=tropicalMode?'TROPICAL GARDEN':horseMode?'HORSE RANCH':dairyMode?'DAIRY FARM':pigMode?'PIG FARM':sheepMode?'SHEEP MEADOW':rabbitMode?'RABBIT GARDEN':duckMode?'DUCK POND':chickenMode?'CHICKEN FARM':pumpkinMode?'PUMPKIN PATCH':orchardMode?'FRUIT ORCHARD':berryMode?'BERRY GARDEN':'MY FIRST GARDEN';
        for(const id of ['seeds','carrots','golden-carrots']) elements[id].parentElement.hidden=berryMode;
        berrySignature='';

        previousFocus = document.activeElement;
        opened = true;

        overlay.hidden = false;
        app.classList.add('farm-shop-open');

        setText(elements.feedback, 'Welcome to the farm shop!');

        refresh();
        onChange(true);

        buttons.close.focus({ preventScroll: true });

        return true;
    }

    function close() {
        if (!opened) return false;

        opened = false;
        overlay.hidden = true;

        app.classList.remove('farm-shop-open');

        onChange(false);

        if (previousFocus?.isConnected) {
            previousFocus.focus({ preventScroll: true });
        }

        previousFocus = null;

        return true;
    }

    function transact(action) {
        if (!opened || document.hidden || berryMode) return false;

        let message = '';
        let changed = false;

        if (/^(buy|sell)-(lettuce|tomato)$/.test(action)) {
            if (!getVegetables()) return false;
            const [verb,crop]=action.split('-');
            const result=verb==='buy'?state.buyVegetableSeeds(crop,1):state.sellVegetables(crop,1);
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh(); if(result)onTransaction(); return Boolean(result);
        }
        switch (action) {
            case 'buy-one':
            case 'buy-five': {
                const quantity = action === 'buy-one' ? 1 : 5;

                changed = state.buySeeds(quantity);

                message = changed
                    ? `Purchased ${quantity} seed${quantity === 1 ? '' : 's'}!`
                    : 'Not enough coins or inventory space.';

                break;
            }

            case 'free-seeds': {
                const amount = state.collectSeeds();

                changed = amount > 0;

                message = changed
                    ? `Received ${amount} free seeds!`
                    : 'Free seeds are available when you run out.';

                break;
            }

            case 'sell-one':
            case 'sell-golden':
            case 'sell-all': {
                const earned = action === 'sell-one'
                    ? state.sellCarrots(1)
                    : action === 'sell-golden'
                        ? state.sellGoldenCarrots(1)
                        : state.sellAllCarrots();

                changed = earned > 0;

                message = changed
                    ? `Great job! +${earned} coins`
                    : 'No carrots to sell yet.';

                break;
            }

            case 'expand':
                if (getExpansion().farmId>2) return false;
                changed = onExpand();
                message = changed ? 'New Farm Unlocked!' : 'Purchase could not be saved. Try again.';
                break;
            default:
                return false;
        }

        setText(elements.feedback, message);

        refresh();

        if (changed) {
            onTransaction();
        }

        return changed;
    }

    berryCards.addEventListener('click',event=>{
        if(tropicalMode){
            const unlock=event.target.closest('button[data-jungle-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!tropicalNearby()||!getExpansion(13).eligible)return;
                const changed=onExpand(13);
                if(!changed)setText(elements.feedback,'Purchase could not be saved. Try again.');
                refresh();return;
            }
        }
        if(horseMode){
            const unlock=event.target.closest('button[data-tropical-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!horseNearby()||!getExpansion(12).eligible)return;
                const changed=onExpand(12);
                setText(elements.feedback,changed?'Tropical Garden unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-horse-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!horseNearby())return;
            const result=horseTransact(button.dataset.horseAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();return;
        }
        if(dairyMode){
            const unlock=event.target.closest('button[data-horse-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!dairyNearby()||!getExpansion(11).eligible)return;
                const changed=onExpand(11);
                setText(elements.feedback,changed?'Horse Ranch unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-dairy-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!dairyNearby())return;
            const result=dairyTransact(button.dataset.dairyAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();return;
        }
        if(pigMode){
            const unlock=event.target.closest('button[data-dairy-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!pigNearby()||!getExpansion(10).eligible)return;
                const changed=onExpand(10);
                setText(elements.feedback,changed?'Dairy Farm unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-pig-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!pigNearby())return;
            const result=pigTransact(button.dataset.pigAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();if(result)onTransaction();return;
        }
        if(sheepMode){
            const unlock=event.target.closest('button[data-pig-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!sheepNearby()||!getExpansion(9).eligible)return;
                const changed=onExpand(9);
                setText(elements.feedback,changed?'Pig Farm unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-sheep-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!sheepNearby())return;
            const result=sheepTransact(button.dataset.sheepAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();if(result)onTransaction();return;
        }
        if(rabbitMode){
            const unlock=event.target.closest('button[data-sheep-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!rabbitNearby()||!getExpansion(8).eligible)return;
                const changed=onExpand(8);
                setText(elements.feedback,changed?'Sheep Meadow unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-rabbit-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!rabbitNearby())return;
            const result=rabbitTransact(button.dataset.rabbitAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();if(result)onTransaction();return;
        }
        if(duckMode){
            const unlock=event.target.closest('button[data-rabbit-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!duckNearby()||!getExpansion(7).eligible)return;
                const changed=onExpand(7);
                setText(elements.feedback,changed?'Rabbit Garden unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-duck-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!duckNearby())return;
            const result=duckTransact(button.dataset.duckAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();if(result)onTransaction();return;
        }
        if(chickenMode){
            const unlock=event.target.closest('button[data-duck-unlock]');
            if(unlock){
                if(!opened||document.hidden||unlock.disabled||!chickenNearby()||!getExpansion(6).eligible)return;
                const changed=onExpand(6);
                setText(elements.feedback,changed?'Duck Pond unlocked!':'Purchase could not be saved. Try again.');
                refresh();if(changed)onTransaction();return;
            }
            const button=event.target.closest('button[data-chicken-action][data-quantity]');
            if(!opened||document.hidden||!button||button.disabled||!chickenNearby())return;
            const result=chickenTransact(button.dataset.chickenAction,Number(button.dataset.quantity));
            setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
            refresh();if(result)onTransaction();return;
        }
        const expand=event.target.closest('button[data-orchard-unlock],button[data-pumpkin-unlock],button[data-chicken-unlock]');
        if (expand) {
            const toChicken=expand.hasAttribute('data-chicken-unlock'),toPumpkin=expand.hasAttribute('data-pumpkin-unlock'),from=toChicken?5:toPumpkin?4:3;
            if (!opened || !berryMode || toChicken!==pumpkinMode || toPumpkin!==orchardMode || document.hidden || expand.disabled || !(toChicken?pumpkinNearby():toPumpkin?orchardNearby():berryNearby()) || !getExpansion(from).eligible) return;
            const changed=onExpand(from);
            setText(elements.feedback,changed?(toChicken?'Chicken Farm unlocked!':toPumpkin?'Pumpkin Patch unlocked!':'Fruit Orchard unlocked!'):'Purchase could not be saved. Try again.');
            refresh(); if(changed)onTransaction();
            return;
        }
        const button=event.target.closest('button[data-action][data-crop]');
        if(!opened||!berryMode||document.hidden||!button||button.disabled)return;
        const result=(tropicalMode?tropicalTransact:pumpkinMode?pumpkinTransact:orchardMode?orchardTransact:berryTransact)(button.dataset.action,button.dataset.crop);
        setText(elements.feedback,result?'Transaction complete!':'Transaction unavailable.');
        refresh(); if(result)onTransaction();
    });
    overlay.addEventListener('click', event => {
        const button = event.target.closest(
            'button[data-shop-action]'
        );

        if (
            !opened ||
            !button ||
            !overlay.contains(button) ||
            button.disabled
        ) {
            return;
        }

        const action = button.dataset.shopAction;

        if (action === 'close') {
            close();
            return;
        }

        transact(action);
    });

    window.addEventListener('keydown', event => {
        if (!opened) return;

        if (event.code === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
            return;
        }

        if (event.code === 'Tab') {
            const available = [...overlay.querySelectorAll(
                'button:not(:disabled)'
            )].filter(button=>!button.closest('[hidden]'));

            const first = available[0];
            const last = available[available.length - 1];

            if (
                event.shiftKey &&
                document.activeElement === first
            ) {
                event.preventDefault();
                last?.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();
                first?.focus();
            }

            return;
        }

        if ([
            'KeyW', 'KeyA', 'KeyS', 'KeyD',
            'ArrowUp', 'ArrowDown',
            'ArrowLeft', 'ArrowRight', 'KeyE'
        ].includes(event.code)) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    return Object.freeze({
        open,
        close,
        refresh,
        isOpen: () => opened
    });
}
