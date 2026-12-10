# Deterministic simulation engine

The engine is dependency-free ESM in `src/engine/`. A scenario defines the initial model state and the effect of one event. The runtime owns virtual time, event ordering, random state and the external input recording. A consumer can drive it with Node or a browser without changing the model.

## Runtime API

| Operation | Contract |
| --- | --- |
| `createSimulation({ model, scenarioId, config, seed, initialEvents })` | Initialise at time zero. Include the model revision in `scenarioId`. Defaults are null config, seed zero and an empty initial event list. Events use `{ at, payload }`. |
| `simulation.schedule(at, payload)` | Copy and enqueue an external input. Return its insertion sequence. |
| `simulation.step()` | Process one event. Return `{ event, virtualTime, step, state }` or null when empty. The event includes its insertion sequence. |
| `simulation.runUntil(until, eventBudget)` | Process eligible events up to the required budget. Return `{ status, trace, snapshot }`. A failed batch also returns `failedEvent` and `error`. |
| `simulation.snapshot()` | Return `{ virtualTime, step, state, pendingEvents }`, with a count of pending events. |
| `simulation.getPendingEvents()` | Return an isolated copy of queued events in execution order. |
| `simulation.reset()` | Restore the initial state, queue, seed, sequence and time. Clear the external input recording. Initialisation runs once per created simulation. |
| `simulation.exportReplay()` | Return a serialisable recording of the current run, including external inputs still pending. |
| `replaySimulation({ model, scenarioId, recording, eventBudget })` | Reconstruct the run within the required event budget. Return `{ simulation, trace }`, with a simulation that can continue from the recorded endpoint. |
| `RANDOM_VERSION` | Identify the fixed seeded algorithm used by this runtime. |

Models expose synchronous `initialise(config)` and `transition(state, payload, { virtualTime, random })` functions. The transition receives the event timestamp, including when virtual time jumps over a gap. Return `{ state }` with an optional `followUps` array of `{ at, payload }` records. The context exposes no runtime or scheduling handle. Calls through a captured runtime handle throw during a transition. The random function expires at the end of its own transition.

### Data ownership

State, configuration and event payloads support null, booleans, strings, finite numbers other than negative zero, dense arrays and ordinary plain objects with enumerable string-keyed data properties. Cycles, accessors, custom instances, undefined, functions, symbols and bigints are rejected. Shared references are copied by value. Models should depend on values and use synchronous, deterministic code free of external side effects.

Snapshots, trace entries and recordings are mutable, isolated copies. The runtime also copies data on entry and copies model results before committing them. Mutating a model argument or a returned value cannot change already committed data.

## Ordering and virtual time

Timestamps are non-negative safe integers. The scenario defines the unit. Scheduling in the past throws. Each insertion gets a monotonically increasing sequence starting at zero, including initial events in list order and follow-ups in return order. The sorted array orders by timestamp, then sequence. A follow-up at the current event time runs after all equal-time events already in the queue. The runtime rejects further insertions when its next sequence reaches `Number.MAX_SAFE_INTEGER`.

The batch boundary is inclusive. With `runUntil(10, 100)`, all events at time 10 are eligible, including follow-ups, until the budget runs out. When there is a gap at time 10, virtual time stays at the most recently committed event. A boundary earlier than the current time throws. Zero is a valid budget.

- `empty` means the queue has no events remaining.
- `boundary` means the next event is later than the requested timestamp.
- `budget-exhausted` means an eligible event remains. The caller can resume with another budget.
- `failed` means a transition threw or produced an invalid result. The trace contains the events committed earlier in the batch.

## Failure behaviour

The runtime validates the entire transition result and every follow-up before committing state, virtual time, the queue, counters or the random stream. A failed `step()` throws the original error. `runUntil()` returns a `failed` result containing the original thrown value, an isolated copy of the failed event, the committed trace, and the current snapshot. Invalid batch arguments still throw before execution. The failed event remains at the head of the queue with its original sequence. The next step retries it with the same runtime inputs and random state. A deterministic model failure will recur until reset to a viable initial run or until the scenario is corrected. There is no skip or cancel operation. Atomicity applies to runtime data. Model side effects are outside its control.

## Seeded randomness and replay

Mulberry32 v1 uses an unsigned 32-bit seed and yields numbers in `[0, 1)`. The runtime stages draws locally to a transition and commits the generator state only if that transition succeeds. Use the context for simulated random inputs. This generator is for simulation.

Replay preserves a schema version, algorithm version, scenario revision, seed, configuration, initial events, external inputs and final successful step count. The runtime records the completed step count at every external insertion and preserves call order for inputs recorded at the same count. Replay injects inputs at those positions to restore their ordering relative to generated events. Failed operations and playback pacing are absent from the recording. The caller must supply a non-negative safe-integer event budget. A recording whose final step exceeds that budget throws a `RangeError` before model initialisation or event execution. An exact budget is allowed, including zero for recordings with no committed events. The budget counts executed events. Initial queue size, payload size and external input count are independent of that limit. Keep scenario revisions stable for compatible runs. Supply the corresponding model when replaying.

## Reference scenario

Run this from the repository root with `node --input-type=module` and paste the example. The initial balance is 50 minor units. A withdrawal of 70 is rejected and schedules its outcome event at the same virtual time. An external deposit of 30 submitted after the withdrawal follows that outcome in the queue. If the deposit had been scheduled first at time 4, both operations would succeed and the balance would be 10.

```js
import { createSimulation, replaySimulation } from './src/engine/runtime.mjs';
import { bankAccount, BANK_ACCOUNT_SCENARIO } from './src/engine/bank-account.mjs';

const options = { model: bankAccount, scenarioId: BANK_ACCOUNT_SCENARIO };
const simulation = createSimulation({
  ...options,
  config: { openingBalance: 50 },
  initialEvents: [{ at: 4, payload: { type: 'withdraw', amount: 70 } }],
});
simulation.step();
simulation.schedule(4, { type: 'deposit', amount: 30 });
simulation.runUntil(4, 10);

const recording = JSON.parse(JSON.stringify(simulation.exportReplay()));
const replay = replaySimulation({ ...options, recording, eventBudget: 10 });
console.log(replay.simulation.snapshot().state);
// { balance: 80, accepted: 1, rejected: 1 }
```

## Playback and React

`createPlaybackController(simulation, { schedule, cancel })` takes exclusive ownership of a simulation. It exposes `play`, `pause`, `step`, `scheduleInput`, `reset`, `setSpeed`, `dispose`, `getSnapshot` and `subscribe`. The optional scheduler uses asynchronous one-shot callbacks and cancellable handles. The default uses standard timers. `subscribe` returns an unsubscribe function. The controller owns the cached view. It freezes the view, engine snapshot, trace entries, pending events and failure details, including nested data. `getSnapshot()` returns the same reference until the controller publishes an update or changes status during disposal. Older views retain their original values. The controller reports subscriber exceptions through `console.error` and continues notifying the other subscribers. When playing, it schedules the next callback before notifying subscribers.

Playback processes at most one event per callback, with intervals of 2,000, 1,000, 500 or 250 ms at 0.5×, 1×, 2× or 4× respectively. A speed change restarts the pending interval. The engine jumps virtual time across gaps when it commits the next event. Events at the same virtual tick are revealed separately in stable engine order. The bank demo highlights only newly committed history rows and disables the highlight under reduced motion.

The view reports ready, playing, paused, completed or failed. Manual stepping from ready or paused commits one event. Completion and failure stop the timer. Failure retains the trace, pending events and an immutable message derived from the engine error. The UI offers reset from either terminal state. Reset keeps the selected speed. `scheduleInput(at, payload)` delegates to the engine’s external event scheduler, records the insertion point through the runtime, and publishes the updated immutable queue. A completed controller returns to paused when new input arrives. Failed and disposed controllers reject scheduling. Disposal cancels playback and releases subscriptions.

`useSimulationPlayback(createSimulation)` connects the controller to React via `useSyncExternalStore` and returns the current view and stable controls. The factory runs on mount and should have no side effects. Use a new component key to apply a different scenario setup. Layout-effect cleanup pauses playback when leaving the experiment and allows StrictMode effect setup to reuse the controller.

## Limits and extension points

The sorted array and data copying favour simple semantics and isolation for small learning scenarios. Measure representative queue sizes and processing costs before considering a priority queue. Recordings keep all external inputs, and replay executes from the start while collecting the trace. Batch and replay budgets cap the number of transitions per call. Large scenarios may eventually need bounded history, streaming traces or versioned checkpoints. Recording persistence and future lessons can layer on the headless API.
