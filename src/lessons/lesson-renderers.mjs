// Use explicit imports so the application build also verifies the renderer paths.
export const lessonRenderers = {
  '00.01': () => import('./what-is-a-system/WhatIsASystem.jsx'),
};
