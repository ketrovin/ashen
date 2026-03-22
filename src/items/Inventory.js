/**
 * ASHEN SCUMM ENGINE
 * Inventory — Player's item collection. Add, remove, query, and notify.
 */
export class Inventory {
  constructor(bus) {
    this._bus   = bus;
    this._items = new Map(); // id -> Item
  }

  get items() { return [...this._items.values()]; }
  get size()  { return this._items.size; }

  has(id)  { return this._items.has(id); }
  get(id)  { return this._items.get(id) ?? null; }

  add(item) {
    if (this._items.has(item.id) && item.stackable) {
      this._items.get(item.id).quantity += item.quantity;
    } else {
      this._items.set(item.id, item);
    }
    this._bus?.emit('item:picked_up', { item });
  }

  remove(id, quantity = Infinity) {
    const item = this._items.get(id);
    if (!item) return false;
    if (item.stackable && item.quantity > quantity) {
      item.quantity -= quantity;
    } else {
      this._items.delete(id);
    }
    return true;
  }

  clear() { this._items.clear(); }

  /** Check if USE itemA WITH itemB should be allowed. */
  canUse(idA, idB) {
    const a = this.get(idA);
    return a ? a.canUseWith(idB) : false;
  }
}
