export const STORAGE_KEY='system-design-lab.preferences.v1';
export function decodePreferences(raw){try{const value=JSON.parse(raw);return {theme:['system','light','dark'].includes(value?.theme)?value.theme:'system',lesson:typeof value?.lesson==='string'?value.lesson:'00.01'}}catch{return {theme:'system',lesson:'00.01'}}}
export function loadPreferences(storage){try{return decodePreferences(storage.getItem(STORAGE_KEY))}catch{return decodePreferences(null)}}
export function savePreferences(storage,prefs){try{storage.setItem(STORAGE_KEY,JSON.stringify(prefs));return true}catch{return false}}
