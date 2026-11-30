# Warehouse Regression Tests

Run the deterministic physics, movement and persistence tests:

```sh
node scripts/test-warehouse.mjs
```

The browser suites use the production bundle and require Playwright with Chromium installed in the test environment:

```sh
npm run build
node tests/warehouse-ui.mjs
node tests/warehouse-flows.mjs
```

If Playwright is installed outside the project, set `PLAYWRIGHT_MODULE` to its ESM entry point. Screenshots are written to `.verification/`.

Coverage includes push/pull, loaded and locked cargo, jumping, automatic delivery, head collisions, row collapse, overflow, pause, exact resume after reload, independent crane saves, touch controls, emulated gamepad controls, completion and victory. The 40-level stress test validates physics invariants; it does not certify that every level has been solved by a human. Physical gamepad hardware is not covered by the browser emulator.