import { findLesson } from './curriculum.mjs';

export const STORAGE_KEY = 'system-design-lab.preferences.v1';
const defaults = { theme: 'system', lesson: '00.01' };

export function decodePreferences(raw) {
  try {
    const value = JSON.parse(raw);
    return {
      theme: ['system', 'light', 'dark'].includes(value?.theme) ? value.theme : defaults.theme,
      lesson: findLesson(value?.lesson)?.id ?? defaults.lesson,
    };
  } catch {
    return { ...defaults };
  }
}

export function loadPreferences(storage) {
  try {
    return decodePreferences(storage.getItem(STORAGE_KEY));
  } catch {
    return { ...defaults };
  }
}

export function savePreferences(storage, prefs) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
