import { test } from "node:test";
import assert from "node:assert/strict";
import { RefundService } from "../src/refunds.js";
import { OrderStore } from "../src/store.js";
import { GatewayTimeoutError } from "../src/gateway.js";

function fakeGateway({ timeouts = 0 } = {}) {
  const calls = [];
  return {
    calls,
    async refund(args) {
      calls.push(args);
      if (timeouts-- > 0) throw new GatewayTimeoutError();
      return { id: `re_${calls.length}`, amount: args.amount };
    },
  };
}

async function setup(order, gatewayOpts) {
  const store = new OrderStore();
  await store.save(order);
  const gateway = fakeGateway(gatewayOpts);
  return { store, gateway, service: new RefundService({ gateway, store }) };
}

test("refunds an order in full", async () => {
  const { store, gateway, service } = await setup({ id: "ord_1", chargeId: "ch_1", amount: 4999, status: "captured" });

  await service.refundOrder("ord_1");

  assert.equal(gateway.calls.length, 1);
  assert.equal((await store.get("ord_1")).status, "refunded");
});

test("refuses to refund twice", async () => {
  const { service } = await setup({
    id: "ord_2", chargeId: "ch_2", amount: 1200, status: "refunded",
    refunds: [{ id: "re_0", amount: 1200 }],
  });

  await assert.rejects(() => service.refundPartial("ord_2", 100), /already refunded/);
});

test("rejects a second refund on an order already marked refunded", async () => {
  const { gateway, service } = await setup({ id: "ord_5", chargeId: "ch_5", amount: 2500, status: "refunded" });

  await assert.rejects(() => service.refundOrder("ord_5"), /Order ord_5 is already refunded/);
  assert.equal(gateway.calls.length, 0);
});

test("supports partial refunds", async () => {
  const { store, service } = await setup({ id: "ord_3", chargeId: "ch_3", amount: 3000, status: "captured" });

  await service.refundPartial("ord_3", 1000);
  assert.equal((await store.get("ord_3")).status, "partially_refunded");

  await service.refundPartial("ord_3", 2000);
  assert.equal((await store.get("ord_3")).status, "refunded");
});

test("retries when the gateway times out", async () => {
  const { gateway, service } = await setup(
    { id: "ord_4", chargeId: "ch_4", amount: 500, status: "captured" },
    { timeouts: 1 },
  );

  const refund = await service.refundPartial("ord_4", 500);

  assert.equal(gateway.calls.length, 2);
  assert.equal(refund.amount, 500);
});
