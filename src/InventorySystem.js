export class InventorySystem {
    constructor(maxSlots = 4) {
        this.maxSlots = maxSlots;
        this.items = [];
        this.listeners = new Set();
    }

    addItem(item) {
        if (!item?.id) return false;

        if (this.hasItem(item.id)) return true;
        if (this.items.length >= this.maxSlots) return false;

        this.items.push({
            id: item.id,
            name: item.name || item.id,
            type: item.type || "item",
            quantity: item.quantity || 1
        });

        this.notify();
        return true;
    }

    removeItem(id) {
        const index = this.items.findIndex(item => item.id === id);
        if (index < 0) return false;

        this.items.splice(index, 1);
        this.notify();
        return true;
    }

    hasItem(id) {
        return this.items.some(item => item.id === id);
    }

    getItems() {
        return this.items.map(item => ({ ...item }));
    }

    clear() {
        this.items = [];
        this.notify();
    }

    subscribe(callback) {
        this.listeners.add(callback);
        callback(this.getItems());
        return () => this.listeners.delete(callback);
    }

    notify() {
        const items = this.getItems();
        this.listeners.forEach(callback => callback(items));
    }

    save() {
        return this.getItems();
    }

    load(data) {
        this.items = Array.isArray(data)
            ? data.slice(0, this.maxSlots)
            : [];
        this.notify();
    }
}
