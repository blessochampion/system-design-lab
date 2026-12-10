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
