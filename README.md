# acme-payments

Payments service for the Acme storefront. Handles charges, captures and refunds
against our payment gateway.

```
npm test
```

## Layout

- `src/gateway.js` – thin client for the payment gateway
- `src/store.js` – order storage
- `src/refunds.js` – refund logic
