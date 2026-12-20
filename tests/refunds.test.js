import { test } from "node:test";
import assert from "node:assert/strict";
import { RefundService } from "../src/refunds.js";
import { OrderStore } from "../src/store.js";

function fakeGateway() {
  const calls = [];
  return {
    calls,
    async refund(args) {
      calls.push(args);
      return { id: `re_${calls.length}`, amount: args.amount };
    },
  };
}

test("refunds an order in full", async () => {
  const store = new OrderStore();
  await store.save({ id: "ord_1", chargeId: "ch_1", amount: 4999, status: "captured" });
  const gateway = fakeGateway();
  const service = new RefundService({ gateway, store });

  await service.refundOrder("ord_1");

  assert.equal(gateway.calls.length, 1);
  assert.equal((await store.get("ord_1")).status, "refunded");
});

test("refuses to refund twice", async () => {
  const store = new OrderStore();
  await store.save({ id: "ord_2", chargeId: "ch_2", amount: 1200, status: "refunded" });
  const service = new RefundService({ gateway: fakeGateway(), store });

  await assert.rejects(() => service.refundOrder("ord_2"), /already refunded/);
});
