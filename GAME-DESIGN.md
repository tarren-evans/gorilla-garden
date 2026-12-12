# GORILLA GARDEN

Version: 0.0.1
Codename: FIRST HARVEST

## Creative Direction

A colorful, accessible farming adventure designed
for young players.

Original block-style characters and environments.

Primary platforms:
- iPad
- iPhone
- Desktop browser for development

## Confirmed Requirements

- Fifteen campaign levels.
- Plant seeds and care for growing crops.
- Water and harvest crops.
- Introduce farm animals during progression.
- Shop for purchasing seeds and animals.
- Expand available farmland with every level.
- Overhead gameplay perspective.
- First-person POV gameplay perspective.
- Touchscreen movement and interaction controls.
- Final gorilla encounter for the Golden Carrot.

## Camera Architecture

Both camera modes share the same world and gameplay
state.

Switching camera modes must preserve:
- Player position.
- Inventory.
- Currency.
- Crop growth.
- Mission progress.
- Animal state.

## World Architecture

World dimensions must be configurable.

Farm expansion should preserve existing farm progress
and provide additional usable farming space.

New areas, crops, animals and objectives should be
configured through level data where practical.

## Accessibility

Simple controls and recognizable objects.

Proposed initial design:
- Context-sensitive interaction button.
- Forgiving plant and animal care.
- No mandatory time limit in Level 1.
- Large touchscreen controls.
- Clear visual feedback.
- Earned in-game currency.

## Initial Mission

Proposed objective:
Grow, harvest and sell three carrots.

Proposed starting balance: 25 coins.

Shop prices, individual level themes, world dimensions,
character customization and economy balancing remain
subject to creative approval and playtesting.

## Technical Requirements

- Three.js rendering.
- Vite development and production builds.
- Independent project and dependencies.
- Dedicated development port 5175.
- Responsive mobile interface.
- Mobile-conscious rendering performance.
- Offline PWA support planned.
- Persistent campaign progress planned.

## Accepted Baseline

Step 02.2:
- Nine garden plots.
- Wooden perimeter fencing.
- Three farming stations.
- Four trees.
- Six flower clusters.
- Temporary block-style gardener.
- Overhead orthographic camera.
- Static 3D rendering.