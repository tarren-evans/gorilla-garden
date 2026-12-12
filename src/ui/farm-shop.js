import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getCarrotSaleValue,
    getProduceSaleValue
} from '../gameplay/economy.js';

export function createFarmShopUI({
    app,
    state,
    getExpansion,
    onExpand = () => false,
    getVegetables = () => null,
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
                    <p>Grow more delicious carrots!</p>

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
                    <p>Earn ${ECONOMY_SETTINGS.carrotSalePrice} coins per carrot.</p>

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

    const vegetableCards = document.createElement('section');
    vegetableCards.className='farm-shop-card';
    vegetableCards.innerHTML='<h3>Vegetable Seeds and Produce</h3>'+['lettuce','tomato'].map(c=>'<p data-stock="'+c+'"></p><button type="button" data-shop-action="buy-'+c+'">Buy '+c+' seed</button><button type="button" data-shop-action="sell-'+c+'">Sell '+c+'</button>').join('');
    overlay.querySelector('.farm-shop-grid').appendChild(vegetableCards);
    for(const b of vegetableCards.querySelectorAll('button')) buttons[b.dataset.shopAction]=b;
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
        const veg=getVegetables();
        vegetableCards.hidden=!veg;
        for(const [crop,cost,value] of [['lettuce',4,18],['tomato',5,25]]) {
            const v=veg?.[crop];
            const buy=buttons['buy-'+crop], sell=buttons['sell-'+crop];
            buy.disabled=!v||inventory.coins<cost||v.seeds>=seedCapacity;
            sell.disabled=!v||v.produce<1;
            buy.textContent='Buy '+crop+' seed - '+cost+' Coins';
            sell.textContent='Sell '+crop+' - '+value+' Coins';
            vegetableCards.querySelector('[data-stock="'+crop+'"]').textContent=v?crop+': '+v.seeds+' seeds / '+v.produce+' produce':'';
        }

        setText(elements.coins, `${inventory.coins} Coins`);
        elements.coins.style.display='inline-flex'; elements.coins.style.alignItems='center';
        if(!elements.coins.previousElementSibling?.classList.contains('camcam-coin')) {
            const coin=document.createElement('span'); coin.className='camcam-coin'; coin.textContent='C\u00b3';
            coin.style.cssText='display:inline-grid;place-items:center;width:2em;height:2em;border:3px solid #bd791e;border-radius:50%;background:linear-gradient(135deg,#fff0a0,#e5a42b);color:#75420c;font-weight:900;box-shadow:inset 0 0 0 2px #ffe19a';
            elements.coins.before(coin);
        }
        setText(elements.seeds, `Seeds: ${inventory.seeds}`);
        setText(elements.carrots, `Carrots: ${inventory.carrots}`);

        setText(
            elements['golden-carrots'],
            `Golden: ${inventory.goldenCarrots}`
        );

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

        buttons['sell-golden'].disabled =
            inventory.goldenCarrots < 1;

        buttons['sell-all'].disabled =
            inventory.carrots + inventory.goldenCarrots < 1;

        setText(
            buttons['sell-all'],
            inventory.carrots + inventory.goldenCarrots > 0
                ? `Sell All - ${getProduceSaleValue(
                    inventory.carrots,
                    inventory.goldenCarrots
                )} Coins`
                : 'Sell All Produce'
        );

        const objective = expansion.objectives[0];

        setText(
            elements.objective,
            `Harvest carrots: ${Math.min(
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
                ? 'Vegetable Patch is open!'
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

    function open() {
        if (opened) return false;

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
        if (!opened || document.hidden) return false;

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
            )];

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