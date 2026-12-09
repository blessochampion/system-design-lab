// Discrete, one-second fluid approximation. No real network calls.
export const initial = () => ({tick:0,queued:0,arrived:0,completed:0,dropped:0,last:{arrived:0,completed:0,dropped:0},history:[]});
export function step(s,{arrival,capacity,workers,buffer}) {
  const incoming=arrival, available=s.queued+incoming;
  const completed=Math.min(available,capacity*workers);
  const waiting=available-completed, queued=Math.min(waiting,buffer), dropped=waiting-queued;
  const tick=s.tick+1;
  return {tick,queued,arrived:s.arrived+incoming,completed:s.completed+completed,dropped:s.dropped+dropped,last:{arrived:incoming,completed,dropped},history:[...s.history,{tick,queued,completed,dropped}].slice(-60)};
}
