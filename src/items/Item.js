/**
 * ASHEN SCUMM ENGINE
 * Item — An inventory item definition and instance.
 */
export class Item {
  /**
   * @param {object} def
   * {
   *   id, name, shortName,
   *   description,
   *   spriteKey: 'key',   // inventory icon sprite
   *   sprite: null,       // set by World after asset load
   *   quantity: 1,
   *   stackable: false,
   *   usableWith: ['item_id', ...],  // valid USE … WITH targets
   *   combinable: ['item_id', ...],  // valid COMBINE targets
   *   state: 'default',  // item can have states (e.g. 'lit', 'open')
   *   actions: {
   *     'Look at': (ctx) => {},
   *     'Use':     (ctx) => {},
   *   }
   * }
   */
  constructor(def) {
    this.id          = def.id;
    this.name        = def.name      ?? def.id;
    this.shortName   = def.shortName ?? def.name ?? def.id;
    this.description = def.description ?? '';
    this.spriteKey   = def.spriteKey ?? null;
    this.sprite      = def.sprite    ?? null;  // HTMLImageElement, set after loading
    this.quantity    = def.quantity  ?? 1;
    this.stackable   = def.stackable ?? false;
    this.usableWith  = new Set(def.usableWith  ?? []);
    this.combinable  = new Set(def.combinable  ?? []);
    this.state       = def.state     ?? 'default';
    this.actions     = def.actions   ?? {};
    this.vars        = def.vars      ?? {};    // custom per-item data
  }

  canUseWith(otherId)  { return this.usableWith.has(otherId);  }
  canCombineWith(otherId) { return this.combinable.has(otherId); }

  trigger(verb, ctx) {
    const handler = this.actions[verb];
    if (typeof handler === 'function') { handler(ctx); return true; }
    return false;
  }

  getSaveData() {
    return { id: this.id, state: this.state, quantity: this.quantity, vars: { ...this.vars } };
  }

  applySaveData(data) {
    if (!data) return;
    this.state    = data.state    ?? this.state;
    this.quantity = data.quantity ?? this.quantity;
    this.vars     = { ...this.vars, ...(data.vars ?? {}) };
  }
}
