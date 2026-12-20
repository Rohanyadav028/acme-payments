// In-memory order store. Swapped for Postgres in production.
export class OrderStore {
  constructor() {
    this.orders = new Map();
  }

  async get(orderId) {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    return order;
  }

  async save(order) {
    this.orders.set(order.id, order);
    return order;
  }
}
