import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getCarrotSaleValue
} from '../gameplay/economy.js';

export function createFarmShopUI({
    app,
    state,
    getExpansion,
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

                    <button type="button" data-shop-action="sell-all">
                        Sell All Carrots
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

        setText(elements.coins, `${inventory.coins} Coins`);
        setText(elements.seeds, `Seeds: ${inventory.seeds}`);
        setText(elements.carrots, `Carrots: ${inventory.carrots}`);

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

        buttons['sell-all'].disabled =
            inventory.carrots < 1;

        setText(
            buttons['sell-all'],
            inventory.carrots > 0
                ? `Sell All - ${getCarrotSaleValue(inventory.carrots)} Coins`
                : 'Sell All Carrots'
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
                    ? 'Ready - Expansion Coming Soon'
                    : `Unlock for ${expansion.cost} Coins`
        );

        // Purchases remain disabled until saving and
        // actual world unlocking are integrated.
        buttons.expand.disabled = true;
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
            case 'sell-all': {
                const earned = action === 'sell-one'
                    ? state.sellCarrots(1)
                    : state.sellAllCarrots();

                changed = earned > 0;

                message = changed
                    ? `Great job! +${earned} coins`
                    : 'No carrots to sell yet.';

                break;
            }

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