// Refund logic.
export class RefundService {
  constructor({ gateway, store }) {
    this.gateway = gateway;
    this.store = store;
  }

  /** Refund an order in full. */
  async refundOrder(orderId) {
    const order = await this.store.get(orderId);
    if (order.status === "refunded") {
      throw new Error(`Order ${orderId} is already refunded`);
    }

    const refund = await this.gateway.refund({
      chargeId: order.chargeId,
      amount: order.amount,
      idempotencyKey: `refund-${order.id}`,
    });

    order.status = "refunded";
    order.refunds = [refund];
    await this.store.save(order);
    return refund;
  }
}
