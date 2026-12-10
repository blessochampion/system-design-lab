/** Runtime data is validated at the boundary. Numbers must be finite and
 * arrays must be dense. Plain objects and arrays must be acyclic. */
export type SimulationData =
  | null | boolean | number | string
  | readonly SimulationData[]
  | { readonly [key: string]: SimulationData };

export interface EventInput<Event> {
  readonly at: number;
  readonly payload: Event;
}

export interface TransitionContext {
  readonly virtualTime: number;
  random(): number;
}

/** Synchronous lesson model. Each call receives isolated data. */
export interface SimulationModel<State, Event, Config> {
  initialise(config: Config): State;
  transition(state: State, event: Event, context: TransitionContext): {
    state: State;
    followUps?: readonly EventInput<Event>[];
  };
}

export interface ScheduledEvent<Event> extends EventInput<Event> {
  readonly sequence: number;
}

export interface SimulationSnapshot<State> {
  readonly virtualTime: number;
  readonly state: State;
  readonly step: number;
  readonly pendingEvents: number;
}

export type LessonStatus = 'planned' | 'draft' | 'ready';
export interface LessonDefinition { readonly id: string; readonly title: string; readonly status: LessonStatus; readonly objectives?: readonly string[]; readonly sources?: readonly string[] }

export interface SimulationTraceEntry<State, Event> {
  event: ScheduledEvent<Event>;
  virtualTime: number;
  step: number;
  state: State;
}

interface BatchProgress<State, Event> {
  trace: SimulationTraceEntry<State, Event>[];
  snapshot: SimulationSnapshot<State>;
}

export type BatchResult<State, Event> = BatchProgress<State, Event> & (
  | { status: 'empty' | 'boundary' | 'budget-exhausted' }
  | { status: 'failed'; failedEvent: ScheduledEvent<Event>; error: unknown }
);

export interface ReplayInput<Event> extends EventInput<Event> {
  readonly afterStep: number;
}

export interface ReplayRecording<Event, Config> {
  readonly version: 1;
  readonly randomVersion: 'mulberry32-v1';
  readonly scenarioId: string;
  readonly config: Config;
  readonly seed: number;
  readonly initialEvents: readonly EventInput<Event>[];
  readonly inputs: readonly ReplayInput<Event>[];
  readonly finalStep: number;
}

export interface SimulationRuntime<State, Event, Config> {
  schedule(at: number, payload: Event): number;
  step(): SimulationTraceEntry<State, Event> | null;
  runUntil(until: number, eventBudget: number): BatchResult<State, Event>;
  snapshot(): SimulationSnapshot<State>;
  getPendingEvents(): ScheduledEvent<Event>[];
  reset(): void;
  exportReplay(): ReplayRecording<Event, Config>;
}

export interface ReplayOptions<State, Event, Config> {
  model: SimulationModel<State, Event, Config>;
  scenarioId: string;
  recording: ReplayRecording<Event, Config>;
  eventBudget: number;
}

export interface ReplayResult<State, Event, Config> {
  simulation: SimulationRuntime<State, Event, Config>;
  trace: SimulationTraceEntry<State, Event>[];
}
