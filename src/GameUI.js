export class GameUI {
    constructor() {
        this.healthBar = document.getElementById("healthBar");
        this.staminaBar = document.getElementById("staminaBar");
        this.inventorySlots = document.getElementById("inventorySlots");
        this.objective = document.getElementById("objectiveText");
        this.message = document.getElementById("interactionMessage");
    }

    setHealth(value) {
        if (this.healthBar) {
            this.healthBar.style.width =
                `${Math.max(0, Math.min(100, value))}%`;
        }
    }

    setStamina(value) {
        if (this.staminaBar) {
            this.staminaBar.style.width =
                `${Math.max(0, Math.min(100, value))}%`;
        }
    }

    setObjective(text) {
        if (this.objective) this.objective.textContent = text;
    }

    showMessage(text) {
        if (!this.message) return;

        this.message.textContent = text;
        this.message.classList.remove("hidden");

        clearTimeout(this.messageTimer);

        this.messageTimer = setTimeout(() => {
            this.message.classList.add("hidden");
        }, 2000);
    }

    hideMessage() {
        this.message?.classList.add("hidden");
    }

    renderInventory(items = []) {
        if (!this.inventorySlots) return;

        this.inventorySlots.innerHTML = "";

        for (let i = 0; i < 4; i++) {
            const slot = document.createElement("div");
            slot.className = "inventory-slot";
            slot.textContent = items[i]?.name || String(i + 1);
            this.inventorySlots.appendChild(slot);
        }
    }

    bindInventory(inventory) {
        return inventory.subscribe(items => this.renderInventory(items));
    }

    bindMobileControls(player, actions) {
        const controls = document.getElementById("mobileControls");

        if (!matchMedia("(pointer: coarse)").matches) return;

        controls?.classList.remove("hidden");
        player.mobileControlEnabled = true;

        const keyMap = {
            forward: "KeyW",
            backward: "KeyS",
            left: "KeyA",
            right: "KeyD"
        };

        controls?.querySelectorAll("[data-control]").forEach(button => {
            const key = keyMap[button.dataset.control];
            if (!key) return;

            const start = event => {
                event.preventDefault();
                player.keys[key] = true;
            };

            const stop = event => {
                event.preventDefault();
                player.keys[key] = false;
            };

            button.addEventListener("pointerdown", start);
            button.addEventListener("pointerup", stop);
            button.addEventListener("pointercancel", stop);
            button.addEventListener("pointerleave", stop);
        });

        const sprint = document.getElementById("mobileSprint");

        sprint?.addEventListener("pointerdown", () => {
            player.sprinting = true;
        });

        ["pointerup", "pointercancel", "pointerleave"].forEach(type => {
            sprint?.addEventListener(type, () => {
                player.sprinting = false;
            });
        });

        document.getElementById("mobileInteract")
            ?.addEventListener("click", actions.interact);

        document.getElementById("mobileFlashlight")
            ?.addEventListener("click", actions.flashlight);

        let lastX = 0;
        let lastY = 0;
        let touching = false;

        const canvas = document.querySelector("#gameContainer canvas");

        canvas?.addEventListener("pointerdown", event => {
            if (event.pointerType !== "touch") return;
            if (event.clientX < innerWidth * 0.4) return;

            touching = true;
            lastX = event.clientX;
            lastY = event.clientY;
        });

        canvas?.addEventListener("pointermove", event => {
            if (!touching) return;

            player.rotate(
                event.clientX - lastX,
                event.clientY - lastY
            );

            lastX = event.clientX;
            lastY = event.clientY;
        });

        ["pointerup", "pointercancel"].forEach(type => {
            canvas?.addEventListener(type, () => {
                touching = false;
            });
        });
    }
}
