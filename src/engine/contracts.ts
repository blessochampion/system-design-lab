/** Pure lesson model; no browser, timers or React dependencies. */
export interface SimulationModel<State, Event, Config> {
  initialise(config: Readonly<Config>): State;
  transition(state: Readonly<State>, event: Readonly<Event>): State;
}
export interface ScheduledEvent<Event> { readonly at: number; readonly sequence: number; readonly payload: Event }
export interface SimulationSnapshot<State> { readonly virtualTime: number; readonly state: Readonly<State>; readonly step: number }
export type LessonStatus = 'planned' | 'draft' | 'ready';
export interface LessonDefinition { readonly id: string; readonly title: string; readonly status: LessonStatus; readonly objectives?: readonly string[]; readonly sources?: readonly string[] }
