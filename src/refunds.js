// Refund logic.
import { GatewayTimeoutError } from "./gateway.js";

const MAX_ATTEMPTS = 3;

export class RefundService {
  constructor({ gateway, store }) {
    this.gateway = gateway;
    this.store = store;
  }

  /** Refund an order in full. */
  async refundOrder(orderId) {
    const order = await this.store.get(orderId);
    return this.refundPartial(orderId, order.amount - refundedTotal(order));
  }

  /**
   * Refund part of an order. Can be called several times until the
   * full captured amount has been returned to the customer.
   * Retries automatically if the gateway times out.
   */
  async refundPartial(orderId, amount) {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new Error("Refund amount must be a positive integer (in cents)");
    }

    const order = await this.store.get(orderId);
    if (order.status === "refunded") {
      throw new Error(`Order ${orderId} is already refunded`);
    }

    const remaining = order.amount - refundedTotal(order);
    if (amount > remaining) {
      throw new Error(`Cannot refund ${amount}: only ${remaining} left on order ${orderId}`);
    }

    let refund;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        refund = await this.gateway.refund({
          chargeId: order.chargeId,
          amount,
          idempotencyKey: `refund-${order.id}-${Date.now()}`,
        });
        break;
      } catch (err) {
        if (err instanceof GatewayTimeoutError && attempt < MAX_ATTEMPTS) {
          await sleep(200 * attempt);
          continue;
        }
        throw err;
      }
    }

    order.refunds = [...(order.refunds ?? []), refund];
    order.status = refundedTotal(order) >= order.amount ? "refunded" : "partially_refunded";
    await this.store.save(order);
    return refund;
  }
}

function refundedTotal(order) {
  return (order.refunds ?? []).reduce((sum, r) => sum + r.amount, 0);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
