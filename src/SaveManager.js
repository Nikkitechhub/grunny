export class SaveManager {
    constructor(key = "granny3d_save") {
        this.key = key;
    }

    saveGame(player, inventory, puzzles, extra = {}) {
        const data = {
            player: {
                x: player.position.x,
                y: player.position.y,
                z: player.position.z,
                yaw: player.yaw,
                pitch: player.pitch
            },
            inventory: inventory.save(),
            puzzles: puzzles.save(),
            extra
        };

        try {
            localStorage.setItem(this.key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Save error:", error);
            return false;
        }
    }

    loadGame() {
        try {
            const data = localStorage.getItem(this.key);
            return data ? JSON.parse(data) : null;
        } catch {
            return null;
        }
    }

    applySave(data, player, inventory, puzzles) {
        if (!data) return false;

        if (data.player) {
            player.position.set(
                data.player.x,
                data.player.y,
                data.player.z
            );

            player.yaw = data.player.yaw || 0;
            player.pitch = data.player.pitch || 0;
            player.updateCameraRotation();
        }

        inventory.load(data.inventory || []);
        puzzles.load(data.puzzles || []);

        return true;
    }

    hasSave() {
        return Boolean(localStorage.getItem(this.key));
    }

    deleteSave() {
        localStorage.removeItem(this.key);
    }
}
