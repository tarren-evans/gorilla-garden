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
    audio,
    display,lighting,onMix = () => {},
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

    const gear = document.createElement('button');
    gear.type = 'button';
    gear.id = 'game-audio-button';
    gear.className = 'game-home-button game-audio-button';
    gear.title = 'Farm settings (M)';
    gear.setAttribute('aria-label','Farm settings');
    gear.setAttribute('aria-haspopup','dialog');
    gear.innerHTML = '<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M10 2h4l.7 2.7 2 .9 2.5-1.3 2 3.5-2 2 .2 2.2 2.2 1.8-1.6 3.7-2.9-.6-1.7 1.6-.6 3H10l-.8-2.9-2-1.1-2.6.7-2-3.5 2.1-2.1V10L2.6 8l2-3.5 2.8 1.1 1.9-.9Z"/><circle cx="12" cy="12" r="3.4"/></svg>';
    const mix = document.createElement('dialog');
    mix.className = 'quick-audio';
    mix.setAttribute('aria-labelledby','audio-title');
    app.querySelector('.level-badge').before(gear);
    const controller=document.createElement('dialog');
    controller.className='controller-settings';
    controller.setAttribute('aria-labelledby','controller-title');
    app.append(controller,mix);
    const controllerButton='<button type="button" class="garden-menu-button secondary" data-controller-settings>Controller Settings</button>';
    app.addEventListener('click',event=>{
        const opener=event.target.closest('[data-controller-settings]');
        if(!opener||controller.open)return;
        controller.innerHTML=controllerPanel();
        controller.showModal();
        controller.scrollTop=0;
    });
    controller.addEventListener('close',()=>{
        if(!controller.open)controller.replaceChildren();
    });
    function setControllerSpeed(percent){
        const speed=preferences.setControllerSensitivity(percent/100);
        const value=Math.round(speed*100);
        const slider=controller.querySelector('#pad-speed');
        slider.value=String(value);
        slider.setAttribute('aria-valuetext',value+'%');
        controller.querySelector('output').textContent=value+'%';
        controller.querySelector('[data-pad-save]').textContent=preferences.isPersistent()?'':'Saved for this session only';
    }
    controller.addEventListener('input',event=>{
        if(event.target.id==='pad-speed')setControllerSpeed(Number(event.target.value));
    });
    controller.addEventListener('click',event=>{
        if(event.target.closest('[data-pad-reset]'))setControllerSpeed(100);
        if(event.target.closest('[data-pad-close]'))controller.close();
    });
    gear.onclick = () => {
        if (!state.isPlaying() || app.querySelector('dialog[open]') || app.classList.contains('farm-shop-open')) return;
        mix.innerHTML = '<h2 id="audio-title">Paused · Farm settings</h2>'+(display?.settings()??'')+audio.settings(true)+lighting.settings()+
            controllerButton+
            '<button class="garden-menu-button" type="button" data-resume>Back to game</button>';
        mix.querySelector('[data-resume]').onclick = closeMix;
        onMix(true);
        mix.showModal();
    };
    function closeMix(){
        if (mix.open) mix.close();
        if (!mix.childElementCount) return;
        mix.replaceChildren();
        onMix(false);
    }
    mix.onclose = () => { if(!mix.open) closeMix(); };
    window.addEventListener('keydown',event=>{
        if (event.code!=='KeyM'||event.repeat||event.ctrlKey||event.metaKey||event.altKey) return;
        if (controller.open) controller.close();
        else if (mix.open) closeMix();
        else if (!gear.hidden) gear.click();
    });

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
                        v0.0.17 // WOODLAND WONDER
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

    function controllerPanel() {
        const percent=Math.round(preferences.getControllerSensitivity()*100);
        return `
            <h2 id="controller-title">Controller Settings</h2>
            <small data-pad-status>Press a controller button to connect.</small>
            <div class="stick-speed">
                <label for="pad-speed">Right-stick look sensitivity</label>
                <output for="pad-speed">${percent}%</output>
                <input type="range" id="pad-speed" min="${LOOK_SETTINGS.minimum*100}"
                    max="${LOOK_SETTINGS.maximum*100}" step="${LOOK_SETTINGS.step*100}"
                    value="${percent}" aria-valuetext="${percent}%" autofocus>
                <small>First-person view only</small>
                <button type="button" data-pad-reset>Reset to 100%</button>
            </div>
            <small data-pad-save role="status"></small>
            <button type="button" class="garden-menu-button secondary" id="layout-pad">Layout · Auto</button>
            <button type="button" class="garden-menu-button secondary" id="swap-pad">Swap confirm and back</button>
            <button type="button" class="garden-menu-button secondary" id="invert-pad">Invert look</button>
            <details><summary>Button guide</summary><p data-pad-guide></p></details>
            <button type="button" class="garden-menu-button" data-pad-close>Back</button>
        `;
    }

    function renderSettings() {
        return panel(
            'Settings',
            'Make your garden feel just right.',
            `
                ${display?.settings()??''}
                ${lighting?.settings()??''}
                ${audio?.settings()??''}
                ${controllerButton}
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
                            <strong>Touch and Mouse Sensitivity</strong>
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
                        aria-label="Touch and mouse look sensitivity"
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
                        This erases the farms, friends and coins in this garden only.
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
        homeButton.hidden = gear.hidden = !playing;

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
                if (farmerPicker) overlay.querySelector('.farmer-picker-button').textContent = 'Farmers · ' + farmerPicker.name;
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
        mixing: () => mix.open,
        closeMix,
        getScreen: state.getScreen,
        hasStarted: state.hasStarted
    });
}
