// @ts-check
// página de teste: ?p=0.6&mode=dark
import { mount } from './scene-agua.js';
const Q = new URLSearchParams(location.search);
const api = await mount(/** @type {HTMLCanvasElement} */ (document.getElementById('view')), { p: +(Q.get('p') ?? 0.6), mode: Q.get('mode') || 'light' });
/** @type {any} */ (globalThis).MG_SCENE_API = api;
