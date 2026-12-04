# Interactive System Architecture Simulator

> Watch load balancers, rate limiters, B-Trees, consistent hashing rings and caches work — step by step, in your browser.

[Türkçe](./README.tr.md)

![Demo](./docs/demo.gif)

An interactive playground for the building blocks of backend systems. Every module is a small, deterministic
simulation you can poke at: change the traffic, break a server, switch the algorithm, then watch what happens on
a Canvas stage with live metrics and an event log next to it. The UI is available in **English and Turkish**.

Built with React 19, TypeScript, Tailwind CSS v4, Zustand, Vite and Vitest. No animation or charting library:
the simulation logic is plain TypeScript and the scene is drawn directly on a 2D canvas.

## Modules

| Module | What you can explore |
|---|---|
| **Load Balancer** | Round Robin, Least Connections, IP Hash and smooth Weighted Round Robin; server crashes, weights, queues and drops. |
| **Rate Limiter** | Token Bucket, Leaky Bucket, Fixed Window and Sliding Window; bursts, the fixed-window boundary problem, DDoS-like load. |
| **B-Tree Index** | Insert, delete and search with a **step-by-step trace** (play, pause, step back and forth): splits, borrows, merges, root growth and shrinkage. |
| **Consistent Hashing** | A 0–359° hash ring with virtual nodes; adding or removing a server moves only neighbouring keys. Shows how many keys plain `hash mod N` would have moved. |
| **Cache (LRU / LFU)** | Cache-aside flow with hits and misses, eviction order and access counters, hit ratio and latency; Zipf-skewed traffic and a scan that exposes LRU's weakness. |
| **Circuit Breaker** | Closed → Open → Half-Open transitions over a sliding window of calls; fast-fail while open, probe requests, and recovery once the backend heals. |
| **Raft Consensus** | Leader election with randomised timeouts, heartbeats, term changes, crashes and packet loss, plus log replication with majority commit. |
| **Bloom Filter** | A bit array with `k` hash functions; false positives, saturation, observed vs theoretical false-positive rate and the optimal `k`. |
| **Message Queue** | Kafka-style partitions and a consumer group: lag, backpressure, hot keys, idle consumers and rebalances when a consumer crashes. |
| **DB Replication** | Async, semi-sync and sync replication: replication lag, stale reads from replicas, failover and the data loss it can cause. |
| **Quorum & CAP** | Tunable `W`/`R` over `N=5` nodes with a network partition: the `R + W > N` rule, CP (reject) vs AP (split-brain) behaviour and convergence after healing. |
| **LSM-Tree** | Memtable → SSTable flushes and leveled vs tiered compaction: write, read and space amplification, bloom filters and write stalls when compaction falls behind. |
| **Skip List** | Probabilistic towers and the search path: measured comparisons vs the expected `log₁/ₚ(n)`, and the speed/memory trade-off of the promotion probability `p`. |
| **Trie** | A prefix tree: shared prefixes, autocomplete by prefix, deletion with branch pruning and how much memory prefix sharing saves. |

Across modules: **preset scenarios**, a **live event log**, **auto-fit camera** with pan/zoom and a dot grid, and a
synchronized **split-view comparison** (two algorithms, same traffic, one virtual clock) for the Load Balancer and
Rate Limiter. Every view has a **Share** button: the module, scenario and compare mode live in the URL hash, so a link
reopens exactly that setup. A **Setup file** section exports the commands sent to a module (settings, scenarios, actions)
as JSON and replays them later.

## Architecture

The code is split into layers with one-way dependencies. The rule is enforced by ESLint
(`no-restricted-imports`), not just by convention.

```mermaid
flowchart TB
  subgraph shell["React shell"]
    ui["ui/ — panels, settings, toolbar"]
    modules["modules/ — registry, module views, shortcuts"]
    state["state/ — Zustand stores (metrics, event log, language)"]
  end
  runtime["runtime/ — SimulationRunner: rAF loop → virtual clock → fixed-step ticks"]
  renderer["renderer/ — Canvas 2D scene, camera, per-module drawers"]
  core["core/ — pure TypeScript simulations. No React, DOM, timers or Math.random"]
  i18n["i18n/ — typed TR/EN dictionaries"]

  ui --> modules
  modules --> runtime
  modules --> renderer
  runtime --> core
  renderer -. reads snapshots .-> core
  ui --> state
  ui --> i18n
  renderer --> i18n
  core --> i18n
```

| Layer | Responsibility |
|---|---|
| `core/` | Simulations and data structures (`LoadBalancerSim`, `BTree`, `HashRing`, `Cache`...). Deterministic (seeded RNG, virtual time), unit-tested without a browser. Emits language-neutral `{key, params}` messages. |
| `runtime/` | Turns real frames into simulation time: a rAF loop, a virtual `Clock` (speed, pause) and a `FixedStepper` so results do not depend on frame rate. Publishes metrics to React at about 4 Hz instead of 60. |
| `renderer/` | Draws a snapshot onto a canvas. Handles DPI scaling, the camera (pan, zoom, auto-fit) and one drawer per module. Knows nothing about React or about how a simulation works internally. |
| `ui/`, `modules/`, `state/` | The React shell: layout, settings panels, scenarios, charts and the event log. A module is one `ModuleView` registered in a single list. |

### Why `tick(dt)` and Canvas 2D

**`tick(dt)` over virtual time.** Every module implements the same contract: `tick(dt)`, `reset()`, `getSnapshot()`,
`getMetrics()`, `dispatch(command)`. Time is an input, not something the simulation reads. That makes pause, 0.25×–4×
speed, reset and split-view comparison almost free (two simulations step on one clock), and it makes every
behaviour testable: a test advances the clock by a fixed step and asserts on the result.

**Canvas 2D over SVG or a motion library.** A busy load balancer shows over a thousand moving packets. Drawing them is
a few hundred microseconds per frame on a canvas, while a retained-mode SVG/DOM tree would mean thousands of live
nodes and React reconciliation on every frame. Measured at 1000 req/s: about 0.03 ms per tick, 0.03 ms per
snapshot and 0.16 ms per draw, so no particle pool or offscreen canvas was needed.
The `?perf` query string shows a live FPS and draw-time overlay.

## Getting started

Requires Node.js 20.19+ or 22.12+ (Vite 8).

```bash
git clone https://github.com/lurushu/interactive-system-simulator.git
cd interactive-system-simulator
npm install
npm run dev        # http://localhost:5173
```

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint, including the layer-boundary rules |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the production build locally |

Keyboard: `Space` pause/resume · `R` reset · `+` / `-` speed · `←` / `→` step through a B-Tree trace.

## Deployment

The production build is a static site and uses a relative base path (`base: './'` in `vite.config.ts`), so the same
output works at a domain root and under a sub-path.

- **Vercel:** import the repository. The Vite preset is detected automatically (build `npm run build`, output `dist`).
- **GitHub Pages:** in the repository go to *Settings → Pages → Source* and choose **GitHub Actions**. The
  workflow in `.github/workflows/deploy.yml` then tests, builds and publishes on every push to `main`.
- **Anywhere else:** upload the contents of `dist/` to any static host.

`.github/workflows/ci.yml` runs lint, tests and the build on every push and pull request.

## Adding a module

1. Write the simulation in `src/core/modules/<name>/` implementing `Simulation` (pure TypeScript, with tests).
2. Write a `SceneDrawer` in `src/renderer/drawers/` (a fixed world layout plus `getBounds`).
3. Add a settings panel and a `ModuleView` in `src/modules/`, then add it to `modules/registry.ts`.
4. Add its strings to `src/i18n/tr/` and `src/i18n/en/`. A missing English key is a compile error.

## Project status

Learning-oriented simulations, not production benchmarks: service times, latencies and traffic are
synthetic and chosen to make behaviour readable, not to model real hardware.

## License

No license has been chosen yet. Add a `LICENSE` file before accepting contributions.
