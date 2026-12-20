// Capture and cancel payments for an order.
export class PaymentService {
  constructor({ gateway, store }) {
    this.gateway = gateway;
    this.store = store;
  }

  /** Capture an authorized payment. */
  async captureOrder(orderId) {
    const order = await this.store.get(orderId);
    if (order.status !== "authorized") {
      throw new Error(`Order ${orderId} cannot be captured (status: ${order.status})`);
    }

    await this.gateway.capture({ chargeId: order.chargeId, amount: order.amount });
    order.status = "captured";
    await this.store.save(order);
    return order;
  }

  /** Cancel an order before its payment is captured. */
  async cancelOrder(orderId) {
    const order = await this.store.get(orderId);
    if (order.status !== "authorized") {
      throw new Error(`Order ${orderId} cannot be cancelled (status: ${order.status})`);
    }

    await this.gateway.void({ chargeId: order.chargeId });
    order.status = "cancelled";
    await this.store.save(order);
    return order;
  }
}
