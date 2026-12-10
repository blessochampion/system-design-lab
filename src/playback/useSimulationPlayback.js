import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { createPlaybackController } from './controller.mjs';

/** Mount one instance per scenario. Change its component key to replace the run. */
export function useSimulationPlayback(createSimulation) {
  const [controls] = useState(() => createPlaybackController(createSimulation()));
  const view = useSyncExternalStore(controls.subscribe, controls.getSnapshot, controls.getSnapshot);

  // Pause on unmount and when StrictMode rehearses cleanup. The same controller
  // can be subscribed to again on effect setup, without restarting playback.
  useLayoutEffect(() => controls.pause, [controls]);
  return { view, controls };
}
