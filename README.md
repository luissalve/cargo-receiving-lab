<img src="https://raw.githubusercontent.com/luissalve/luissalve/main/assets/miami.jpg" width="100%" alt="A sound wave merges into the Miami skyline, reflected in the water at night.">

<h1 align="center">Cargo Receiving Lab</h1>

<p align="center">
  <strong>Investigate receiving discrepancies without altering accepted inventory.</strong><br>
  <a href="https://luissalve.github.io/cargo-receiving-lab/">Try the live demo</a> &nbsp;·&nbsp;
  <a href="./receiving.js">Receiving logic</a> &nbsp;·&nbsp;
  <a href="./tests/receiving.test.js">Tests</a>
</p>

This warehouse receiving model separates the inventory register from the event log. The register holds the accepted quantities and storage assignments. The log preserves conflicting reports so a reviewer can reconstruct a discrepancy without changing inventory.

[![The receiving desk shows two pallets, one waiting for a storage bin, and an activity log.](./assets/preview.png)](https://luissalve.github.io/cargo-receiving-lab/)

## Try a receiving shift

Download and extract this repository, then open [`index.html`](./index.html) in a browser. Everything runs locally, including the sample scans.

1. Choose **Record scan** with the prefilled pallet. The load increases from **40 to 60 pieces** and from **311.25 to 456.75 kg**.
2. Choose **Repeat**. The activity log records the second scan and the totals stay put.
3. Choose **Conflict**. The attempted count is 21. The register keeps the accepted 20 pieces and the log shows both counts.
4. Assign a bin to `PLT-1043` in the register, then repeat the scan. The bin stays assigned.
5. Try **New pallet** or enter your own values. **Reset demo** restores the original two pallets.

## Why the totals hold

[The receiving logic](./receiving.js) trims and uppercases each pallet ID and uses it as a key within a single load. Leading zeros remain significant. The register holds one accepted record per ID. The activity log keeps each valid scan attempt and bin change in sequence.

The [browser view](./desk.js) reads totals from the register. It never sums the activity log. Weight is stored in whole grams so adding 0.1 kg and 0.2 kg produces exactly 300 g.

## Run the tests

Use Node.js 20 or later. No package installation is needed.

```sh
node --test tests/receiving.test.js
```

## Scope

This is a single-tab simulation with synthetic data. Reloading clears the session. Bins may hold multiple pallets. The demo flags discrepancies for review and leaves corrections to a separate workflow. A shared warehouse system would need durable records and a database uniqueness constraint on the load and pallet ID together.

---

[**Luis Monsalve**](https://github.com/luissalve) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/luissalve/) &nbsp;·&nbsp; [NovAIFlow](https://novaiflow.com/)
