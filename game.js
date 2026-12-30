import * as THREE from "three";

import { WorldEngine } from "./src/WorldEngine.js";
import { PlayerController } from "./src/PlayerController.js";
import { EnemyAI } from "./src/EnemyAI.js";
import { SoundManager } from "./src/SoundManager.js";
import { InventorySystem } from "./src/InventorySystem.js";
import { PuzzleManager } from "./src/PuzzleManager.js";
import { LightingSystem } from "./src/LightingSystem.js";
import { HouseGenerator } from "./src/HouseGenerator.js";
import { SaveManager } from "./src/SaveManager.js";
import { GameUI } from "./src/GameUI.js";

const $ = id => document.getElementById(id);

const container = $("gameContainer");

if (!container) {
    throw new Error("gameContainer element is missing from index.html");
}

// Core systems
const world = new WorldEngine(container);
const scene = world.scene;
const camera = world.camera;

const house = new HouseGenerator(scene);
const colliders = house.getColliders();

const player = new PlayerController(camera, container, colliders);
const inventory = new InventorySystem(4);
const puzzles = new PuzzleManager(inventory);
const sound = new SoundManager();
const lighting = new LightingSystem(camera);
const save = new SaveManager();
const ui = new GameUI();

ui.bindInventory(inventory);

// Game state
let gameStarted = false;
let gamePaused = false;
let gameEnded = false;

let health = 100;
let stamina = 100;
let hasKey = false;
let hasBattery = false;
let difficulty = "easy";
let currentTarget = null;
let lastFootstep = 0;

const difficultySpeeds = {
    easy: 1.1,
    normal: 1.5,
    hard: 2
};

// Game objects
const interactables = [];
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

function makeMaterial(color, extra = {}) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        ...extra
    });
}

function addInteractable(object, data) {
    object.userData.interactionData = data;
    interactables.push(object);
    return object;
}

function createPickup(x, y, z, color, name, id) {
    const object = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.2, 0.4),
        makeMaterial(color, {
            emissive: color,
            emissiveIntensity: 0.12
        })
    );

    object.position.set(x, y, z);
    object.castShadow = true;
    scene.add(object);

    addInteractable(object, {
        type: "pickup",
        name,
        action: () => collectItem(id)
    });

    return object;
}

// Key and battery
const keyObject = createPickup(
    8, 1, 8,
    0xffc400,
    "House Key",
    "house-key"
);

const batteryObject = createPickup(
    -8, 1.2, 8,
    0x55bb55,
    "Battery",
    "battery"
);

// Exit door
const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 4, 0.3),
    makeMaterial(0x4c2819)
);

exitDoor.position.set(0, 2, -11.65);
exitDoor.castShadow = true;
scene.add(exitDoor);
colliders.push(exitDoor);

addInteractable(exitDoor, {
    type: "door",
    name: "Exit Door",
    action: openExit
});

// Enemy
const enemy = new EnemyAI(scene, player, {
    speed: difficultySpeeds.easy,
    detectionRange: 10,
    attackRange: 1.3,
    colliders
});

enemy.onCaught(() => endGame(false));

// Puzzle example
puzzles.registerPuzzle("exit-lock", {
    requiredItems: ["house-key"],
    onSolve: () => {
        ui.setObjective("The exit is unlocked!");
    }
});

// Collect items
function collectItem(id) {
    if (id === "house-key" && hasKey) return;
    if (id === "battery" && hasBattery) return;

    const name = id === "house-key" ? "🔑" : "🔋";

    const added = inventory.addItem({
        id,
        name,
        type: "item"
    });

    if (!added) {
        ui.showMessage("Inventory is full!");
        return;
    }

    if (id === "house-key") {
        hasKey = true;
        keyObject.visible = false;
        ui.setObjective("Find the exit door");
    }

    if (id === "battery") {
        hasBattery = true;
        ui.setObjective("Find the house key");
    }

    sound.pickup();
    ui.showMessage(`${id === "house-key" ? "House key" : "Battery"} collected!`);
}

// Target detection
function getTarget() {
    raycaster.setFromCamera(center, camera);
    raycaster.far = 3.5;

    const hits = raycaster.intersectObjects(
        [...colliders, ...interactables],
        true
    );

    for (const hit of hits) {
        let object = hit.object;

        while (object) {
            if (object.userData.interactionData) {
                return {
                    object,
                    data: object.userData.interactionData
                };
            }
            object = object.parent;
        }

        // A wall or furniture blocks interaction with objects behind it.
        if (colliders.includes(hit.object)) {
            return null;
        }
    }

    return null;
}

function updateTarget() {
    currentTarget = getTarget();

    if (!gameStarted || gamePaused || gameEnded) {
        ui.hideMessage();
        return;
    }

    if (!currentTarget) {
        ui.hideMessage();
        return;
    }

    const data = currentTarget.data;

    if (data.type === "pickup") {
        ui.showMessage(`Press E to collect ${data.name}`);
    } else if (data.type === "door") {
        ui.showMessage(
            hasKey ? "Press E to escape" : "Exit locked - find the key"
        );
    }
}

function interact() {
    if (!gameStarted || gamePaused || gameEnded) return;

    const target = getTarget();

    if (!target) {
        ui.showMessage("Look at an object to interact");
        return;
    }

    target.data.action();
}

// Exit
function openExit() {
    if (!hasKey) {
        ui.showMessage("You need the house key!");
        return;
    }

    if (!puzzles.isSolved("exit-lock")) {
        puzzles.solve("exit-lock");
    }

    sound.unlock();

    exitDoor.visible = false;

    const index = colliders.indexOf(exitDoor);
    if (index !== -1) colliders.splice(index, 1);

    endGame(true);
}

// Game screens
function showScreen(id) {
    [
        "mainMenu",
        "pauseScreen",
        "settingsScreen",
        "creditsScreen",
        "gameOverScreen",
        "winScreen"
    ].forEach(screen => $(screen)?.classList.add("hidden"));

    if (id) $(id)?.classList.remove("hidden");
}

function startGame() {
    showScreen(null);

    $("gameScreen").classList.remove("hidden");

    gameStarted = true;
    gamePaused = false;
    gameEnded = false;

    health = 100;
    stamina = 100;

    player.position.set(0, 1.7, 8);
    player.yaw = 0;
    player.pitch = 0;
    player.keys = {};
    player.updateCameraRotation();

    enemy.speed = difficultySpeeds[difficulty];
    enemy.reset();
    enemy.setActive(true);

    ui.setHealth(health);
    ui.setStamina(stamina);
    ui.setObjective("Find the house key");

    sound.initialize();
    world.start();

    player.lockPointer();
}

function resetGame() {
    inventory.clear();
    puzzles.reset();

    hasKey = false;
    hasBattery = false;

    keyObject.visible = true;
    batteryObject.visible = true;
    exitDoor.visible = true;

    if (!colliders.includes(exitDoor)) {
        colliders.push(exitDoor);
    }

    lighting.setFlashlight(false);
    startGame();
}

// Pause and resume
function pauseGame() {
    if (!gameStarted || gameEnded) return;

    gamePaused = true;

    $("gameScreen").classList.add("hidden");
    showScreen("pauseScreen");

    player.unlockPointer();

    save.saveGame(player, inventory, puzzles, {
        health,
        stamina
    });
}

function resumeGame() {
    if (!gameStarted || gameEnded) return;

    $("pauseScreen").classList.add("hidden");
    $("gameScreen").classList.remove("hidden");

    gamePaused = false;
    player.lockPointer();
}

function endGame(won) {
    if (gameEnded) return;

    gameEnded = true;
    gameStarted = false;

    world.stop();
    enemy.setActive(false);
    player.unlockPointer();

    $("gameScreen").classList.add("hidden");

    if (won) {
        showScreen("winScreen");
    } else {
        sound.scare();
        showScreen("gameOverScreen");
    }
}

// Continue saved game
function continueGame() {
    const data = save.loadGame();

    if (!data) {
        ui.showMessage("No saved game found!");
        return;
    }

    resetGame();

    save.applySave(data, player, inventory, puzzles);

    health = data.extra?.health ?? 100;
    stamina = data.extra?.stamina ?? 100;

    hasKey = inventory.hasItem("house-key");
    hasBattery = inventory.hasItem("battery");

    keyObject.visible = !hasKey;
    batteryObject.visible = !hasBattery;

    ui.setHealth(health);
    ui.setStamina(stamina);
}

// Menu events
$("playButton").addEventListener("click", () => {
    sound.initialize();
    resetGame();
});

$("continueButton").addEventListener("click", continueGame);

$("pauseButton").addEventListener("click", pauseGame);
$("resumeButton").addEventListener("click", resumeGame);

$("restartButton").addEventListener("click", resetGame);
$("tryAgainButton").addEventListener("click", resetGame);

function returnToMenu() {
    world.stop();
    enemy.setActive(false);
    player.unlockPointer();

    gameStarted = false;
    gamePaused = false;
    gameEnded = false;

    $("gameScreen").classList.add("hidden");
    showScreen("mainMenu");
}

$("mainMenuButton").addEventListener("click", returnToMenu);
$("gameOverMenuButton").addEventListener("click", returnToMenu);
$("winMenuButton").addEventListener("click", returnToMenu);

// Settings
$("settingsButton").addEventListener("click", () => {
    showScreen("settingsScreen");
});

$("closeSettingsButton").addEventListener("click", () => {
    showScreen("mainMenu");
});

$("creditsButton").addEventListener("click", () => {
    showScreen("creditsScreen");
});

$("closeCreditsButton").addEventListener("click", () => {
    showScreen("mainMenu");
});

$("volumeSlider").addEventListener("input", event => {
    sound.setVolume(Number(event.target.value) / 100);
});

$("sensitivitySlider").addEventListener("input", event => {
    player.mouseSensitivity = Number(event.target.value) / 1000;
});

// Difficulty
document.querySelectorAll(".difficulty").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".difficulty").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");
        difficulty = button.dataset.difficulty;
    });
});

// Keyboard controls
window.addEventListener("keydown", event => {
    player.keys[event.code] = true;

    if (event.code === "KeyE") interact();

    if (event.code === "KeyF" && gameStarted && !gamePaused) {
        if (!hasBattery) {
            ui.showMessage("Find a battery first!");
        } else {
            lighting.toggleFlashlight();
        }
    }

    if (event.code === "Escape" && gameStarted && !gamePaused) {
        pauseGame();
    }
});

window.addEventListener("keyup", event => {
    player.keys[event.code] = false;
});

// Mobile controls
ui.bindMobileControls(player, {
    interact,
    flashlight: () => {
        if (!hasBattery) {
            ui.showMessage("Find a battery first!");
            return;
        }
        lighting.toggleFlashlight();
    }
});

// Continue button state
if (!save.hasSave()) {
    $("continueButton").style.opacity = "0.5";
}

// Main update loop
world.onUpdate(delta => {
    if (!gameStarted || gamePaused || gameEnded) return;

    const moving =
        player.keys.KeyW ||
        player.keys.KeyA ||
        player.keys.KeyS ||
        player.keys.KeyD;

    const sprinting =
        player.sprinting || player.keys.ShiftLeft;

    if (sprinting && moving && stamina > 0) {
        player.speed = player.sprintSpeed;
        stamina = Math.max(0, stamina - delta * 22);
    } else {
        player.speed = 3.5;
        stamina = Math.min(100, stamina + delta * 12);
    }

    if (stamina <= 0) {
        player.speed = 3.5;
    }

    player.update(delta);
    enemy.update(delta);
    updateTarget();

    const now = performance.now();

    if (moving && now - lastFootstep > 450) {
        sound.footstep();
        lastFootstep = now;
    }

    ui.setHealth(health);
    ui.setStamina(stamina);
});

// Loading screen
let progress = 0;

const loadingTimer = setInterval(() => {
    progress += 10;

    $("loadingProgress").style.width = `${progress}%`;
    $("loadingText").textContent = `Loading... ${progress}%`;

    if (progress >= 100) {
        clearInterval(loadingTimer);
        $("loadingScreen").classList.add("hidden");
        showScreen("mainMenu");
    }
}, 60);

// Initial UI
ui.setHealth(health);
ui.setStamina(stamina);
ui.setObjective("Find the house key");
ui.renderInventory([]);
