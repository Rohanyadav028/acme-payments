// Thin client for the payment gateway.
export class GatewayTimeoutError extends Error {
  constructor(message = "Gateway timed out") {
    super(message);
    this.name = "GatewayTimeoutError";
  }
}

export class Gateway {
  constructor({ fetchImpl = globalThis.fetch, baseUrl = "https://api.gateway.example" } = {}) {
    this.fetch = fetchImpl;
    this.baseUrl = baseUrl;
  }

  /**
   * Issue a refund against a captured charge.
   * Pass `idempotencyKey` so a retried request is never applied twice.
   */
  async refund({ chargeId, amount, idempotencyKey }) {
    const headers = { "Content-Type": "application/json" };
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

    const res = await this.fetch(`${this.baseUrl}/charges/${chargeId}/refunds`, {
      method: "POST",
      headers,
      body: JSON.stringify({ amount }),
    });
    if (res.status === 504) throw new GatewayTimeoutError();
    if (!res.ok) throw new Error(`Refund failed: ${res.status}`);
    return res.json();
  }
}
