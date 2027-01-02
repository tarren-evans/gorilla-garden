import { itemIconMarkup } from './item-icons.js';
import { FARM_DEFINITIONS } from '../data/farms.js';
import { LOOK_SETTINGS } from '../data/preferences.js';

export const SCREENS = Object.freeze({
    HOME: 'home',
    GAME: 'game',
    FARMS: 'farms',
    COLLECTION: 'collection',
    SETTINGS: 'settings',
    NEW_ADVENTURE: 'new-adventure'
});

export function createNavigationState(hasSavedAdventure = false) {
    let screen = SCREENS.HOME;
    let started = hasSavedAdventure === true;

    function navigate(next) {
        if (!Object.values(SCREENS).includes(next)) {
            return false;
        }

        if (next === SCREENS.GAME) {
            started = true;
        }

        screen = next;
        return true;
    }

    return Object.freeze({
        navigate,
        getScreen: () => screen,
        hasStarted: () => started,
        isPlaying: () => screen === SCREENS.GAME,
        getPlayLabel: () => started ? 'Continue' : 'Play'
    });
}

export function getCollectionCatalog() {
    const crops = new Set();
    const animals = new Set();

    for (const farm of FARM_DEFINITIONS) {
        farm.crops.forEach(item => crops.add(item));
        farm.animals.forEach(item => animals.add(item));
    }

    return Object.freeze({
        crops: Object.freeze([...crops]),
        animals: Object.freeze([...animals])
    });
}

export function getFarmCards(world) {
    return world.tiles.map(tile => {
        const status = world.getFarmStatus(tile.id);

        return {
            id: tile.id,
            row: tile.row,
            column: tile.column,
            name: status.definition.name,
            unlocked: status.unlocked
        };
    });
}

function formatName(value) {
    return value
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

// Render only registered item art; future content stays a neutral locked tile.
export function renderCollectionCard(item) {
    const status = item.status === 'collected' ? 'collected' : item.status === 'available' ? 'available' : 'locked';
    const fresh = status === 'collected' && item.isNew;
    const name = (item.implemented ? item.name : formatName(item.id)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const art = itemIconMarkup(item.id) || '<span class="collection-unknown" aria-hidden="true">?</span>';
    return `<div class="garden-collection-card collection-${status}${item.rare ? ' collection-rare' : ''}${fresh ? ' collection-new' : ''}">
        ${fresh ? '<span class="collection-new-badge">NEW</span>' : ''}
        <span class="garden-collection-symbol">${art}${status === 'locked' ? '<span class="collection-lock" aria-hidden="true">&#128274;</span>' : ''}</span>
        <strong>${name}</strong>
        <small>${status === 'collected' ? `Collected (${item.count})` : status === 'available' ? 'Undiscovered' : 'Locked'}</small>
    </div>`;
}

export function collectionBadgeMarkup(entries) {
    const count = new Set(entries.filter(item => item.status === 'collected' && item.isNew).map(item => item.key)).size;
    return count ? `<span class="collection-home-badge" aria-label="${count} new discoveries">+${count}</span>` : '';
}

export function createGameNavigation({
    farmerPicker,
    app,
    world,
    preferences,
    hasSavedAdventure = false,
    getCollections,
    onCollectionViewed = () => {},
    onEnterGame,
    onLeaveGame,
    onNewAdventure
}) {
    const state = createNavigationState(hasSavedAdventure);


    const overlay = document.createElement('section');
    overlay.id = 'garden-menu';
    overlay.className = 'garden-menu';
    overlay.setAttribute('aria-label', 'Gorilla Garden menu');

    app.appendChild(overlay);

    const homeButton = document.createElement('button');

    homeButton.id = 'game-home-button';
    homeButton.className = 'game-home-button';
    homeButton.type = 'button';
    homeButton.textContent = 'Home';

    app.appendChild(homeButton);

    function button(label, action, className = '') {
        return `
            <button
                type="button"
                class="garden-menu-button ${className}"
                data-action="${action}"
            >${label}</button>
        `;
    }

    function backButton() {
        return button('Back to Home', 'home', 'secondary');
    }

    function panel(title, description, content) {
        return `
            <div class="garden-panel">
                <div class="garden-panel-heading">
                    <h2>${title}</h2>
                    <p>${description}</p>
                </div>

                ${content}

                <div class="garden-panel-footer">
                    ${backButton()}
                </div>
            </div>
        `;
    }

    function renderHome() {
        return `
            <div class="garden-home-layout">
                <div class="garden-title-area">
                    <div class="garden-studio">
                        INACTIVE STUDIOS
                    </div>

                    <img
                        class="garden-logo-art"
                        src="${import.meta.env.BASE_URL}icons/icon-512.png"
                        alt="Friendly gorilla holding a golden carrot"
                    >

                    <h1>
                        <span>GORILLA</span>
                        <span>GARDEN</span>
                    </h1>

                    <p>Grow a little adventure!</p>
                </div>

                <div class="garden-home-actions">
                    ${button(state.getPlayLabel(), 'game', 'primary')}
                    ${button('My Farmer', 'farmer', 'farmer-picker-button')}
                    ${button('My Farms', 'farms')}
                    ${button('My Collection' + collectionBadgeMarkup(getCollections()), 'collection', 'collection-home-button')}
                    ${button('Settings', 'settings')}
                    ${button('New Adventure', 'new-adventure', 'secondary')}

                    <div class="garden-menu-version">
                        v0.0.11 // HILLTOP ADVENTURES
                    </div>
                </div>
            </div>
        `;
    }

    function renderFarms() {
        const farms = getFarmCards(world);

        const cards = farms.map(farm => `
            <div
                class="garden-farm-card ${farm.unlocked ? 'unlocked' : 'locked'}"
                style="grid-row:${farm.row + 1};grid-column:${farm.column + 1}"
            >
                <span class="garden-farm-number">
                    FARM ${farm.id}
                </span>

                <strong>${farm.name}</strong>

                <span class="garden-farm-status">
                    ${farm.unlocked ? 'Open' : 'Locked'}
                </span>
            </div>
        `).join('');

        return panel(
            'My Farms',
            `${farms.filter(farm => farm.unlocked).length} of 15 farms open`,
            `<div class="garden-farm-grid">${cards}</div>`
        );
    }

    function renderCollection() {
        const entries = getCollections();
        const keepsakes = entries.filter(item => item.kind === 'trophy').map(renderCollectionCard).join('');
        const cropCards = entries.filter(item => item.kind === 'crop').map(renderCollectionCard).join('');
        const animalCards = entries.filter(item => item.kind === 'animal').map(renderCollectionCard).join('');

        return panel(
            'My Collection',
            'Discover new plants and animals as your adventure grows.',
            `
                <h3 class="garden-section-title">Keepsakes</h3>
                <div class="garden-collection-grid">${keepsakes}</div>
                <h3 class="garden-section-title">Plants</h3>
                <div class="garden-collection-grid">${cropCards}</div>

                <h3 class="garden-section-title">Animals</h3>
                <div class="garden-collection-grid">${animalCards}</div>
            `
        );
    }

    function renderSettings() {
        return panel(
            'Settings',
            'Make your garden feel just right.',
            `
                <div class="garden-setting-row">
                    <div>
                        <strong>Background Music</strong>
                        <small>Coming with the garden audio update</small>
                    </div>
                    <span class="garden-setting-status">Coming soon</span>
                </div>

                <div class="garden-setting-row">
                    <div>
                        <strong>Sound Effects</strong>
                        <small>Coming with planting and harvesting</small>
                    </div>
                    <span class="garden-setting-status">Coming soon</span>
                </div>

                <div class="garden-setting-row">
                    <div>
                        <strong>Camera</strong>
                        <small>Overhead and first-person views</small>
                    </div>
                    <span class="garden-setting-status">Available</span>
                </div>

                <div class="garden-setting-row">
                    <div>
                        <strong>Sprint</strong>
                        <small>Hold Shift while moving, or drag the joystick to the rim until it turns gold.</small>
                    </div>
                </div>
                <div class="garden-setting-row garden-sensitivity-row">
                    <div class="garden-sensitivity-heading">
                        <div>
                            <strong>Look Sensitivity</strong>
                            <small>How quickly you look around in first person</small>
                        </div>

                        <output
                            id="look-sensitivity-value"
                            for="look-sensitivity"
                        >${Math.round(
                            preferences.getLookSensitivity() * 100
                        )}%</output>
                    </div>

                    <input
                        id="look-sensitivity"
                        type="range"
                        min="${LOOK_SETTINGS.minimum * 100}"
                        max="${LOOK_SETTINGS.maximum * 100}"
                        step="${LOOK_SETTINGS.step * 100}"
                        value="${Math.round(
                            preferences.getLookSensitivity() * 100
                        )}"
                        aria-label="First-person look sensitivity"
                    >

                    <div class="garden-sensitivity-labels">
                        <span>Slower</span>
                        <span>Faster</span>
                    </div>

                    ${button(
                        'Reset to Default',
                        'reset-look',
                        'secondary'
                    )}

                    <small id="look-save-status" role="status"></small>
                </div>

                <div class="garden-setting-row">
                    <div>
                        <strong>Screen Orientation</strong>
                        <small>Landscape recommended</small>
                    </div>
                    <span class="garden-setting-status">Automatic</span>
                </div>
            `
        );
    }

    function renderNewAdventure() {
        return panel(
            'New Adventure',
            'Ready to start a fresh garden?',
            `
                <div class="garden-confirmation">
                    <p>
                        This will restart your current garden session.
                    </p>

                    <p>
                        Choose Continue instead if you want to keep playing
                        your current adventure.
                    </p>

                    ${button('Start New Adventure', 'confirm-new', 'primary')}
                </div>
            `
        );
    }

    function render() {
        const screen = state.getScreen();
        const playing = state.isPlaying();

        app.classList.toggle('garden-menu-open', !playing);

        overlay.hidden = playing;
        homeButton.hidden = !playing;

        if (playing) {
            overlay.innerHTML = '';
            return;
        }

        switch (screen) {
            case SCREENS.FARMS:
                overlay.innerHTML = renderFarms();
                break;

            case SCREENS.COLLECTION:
                overlay.innerHTML = renderCollection();
                onCollectionViewed();
                break;

            case SCREENS.SETTINGS:
                overlay.innerHTML = renderSettings();
                break;

            case SCREENS.NEW_ADVENTURE:
                overlay.innerHTML = renderNewAdventure();
                break;

            default:
                overlay.innerHTML = renderHome();
                if (farmerPicker) overlay.querySelector('.farmer-picker-button').textContent = 'My Farmer · ' + farmerPicker.name;
        }

        overlay.scrollTop = 0;
    }

    function navigate(next) {
        const wasPlaying = state.isPlaying();

        if (!state.navigate(next)) return false;

        const playing = state.isPlaying();

        if (wasPlaying && !playing) {
            onLeaveGame();
        }

        render();

        if (!wasPlaying && playing) {
            onEnterGame();
        }

        return true;
    }

    function refreshSensitivityControls(showStatus = false) {
        const slider = overlay.querySelector('#look-sensitivity');
        const output = overlay.querySelector('#look-sensitivity-value');
        const status = overlay.querySelector('#look-save-status');

        const percentage = Math.round(
            preferences.getLookSensitivity() * 100
        );

        if (slider) slider.value = String(percentage);
        if (output) output.textContent = `${percentage}%`;

        if (status && showStatus) {
            status.textContent = preferences.isPersistent()
                ? 'Preference saved!'
                : 'Applied for this session. Storage unavailable.';
        }
    }

    overlay.addEventListener('input', event => {
        if (
            state.getScreen() !== SCREENS.SETTINGS ||
            event.target.id !== 'look-sensitivity'
        ) {
            return;
        }

        preferences.setLookSensitivity(
            Number(event.target.value) / 100
        );

        refreshSensitivityControls(true);
    });

    overlay.addEventListener('click', event => {
        const target = event.target.closest('button[data-action]');

        if (!target || !overlay.contains(target)) return;

        const action = target.dataset.action;

        if (action === 'farmer') {
            farmerPicker.open(render);
            return;
        }

        if (action === 'reset-look') {
            if (state.getScreen() === SCREENS.SETTINGS) {
                preferences.resetLookSensitivity();
                refreshSensitivityControls(true);
            }

            return;
        }

        if (action === 'confirm-new') {
            onNewAdventure();
            return;
        }

        navigate(action);
    });

    homeButton.addEventListener('click', () => {
        navigate(SCREENS.HOME);
    });

    render();

    return Object.freeze({
        navigate,
        isPlaying: state.isPlaying,
        getScreen: state.getScreen,
        hasStarted: state.hasStarted
    });
}
