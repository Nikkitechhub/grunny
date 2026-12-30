export class PuzzleManager {
    constructor(inventory) {
        this.inventory = inventory;
        this.puzzles = new Map();
        this.solved = new Set();
    }

    registerPuzzle(id, options = {}) {
        this.puzzles.set(id, {
            requiredItems: options.requiredItems || [],
            requiredPuzzles: options.requiredPuzzles || [],
            onSolve: options.onSolve || (() => {})
        });
    }

    canSolve(id) {
        const puzzle = this.puzzles.get(id);
        if (!puzzle || this.solved.has(id)) return false;

        return puzzle.requiredItems.every(item =>
            this.inventory.hasItem(item)
        ) && puzzle.requiredPuzzles.every(required =>
            this.solved.has(required)
        );
    }

    solve(id) {
        if (!this.canSolve(id)) return false;

        const puzzle = this.puzzles.get(id);
        this.solved.add(id);
        puzzle.onSolve();

        return true;
    }

    isSolved(id) {
        return this.solved.has(id);
    }

    save() {
        return [...this.solved];
    }

    load(data) {
        this.solved = new Set(Array.isArray(data) ? data : []);
    }

    reset() {
        this.solved.clear();
    }
}
