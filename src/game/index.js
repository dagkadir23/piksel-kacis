// Oynanış motoru sahneleri (Ajan A). Sözleşme: docs/SOZLESME.md §2.
import { Boot } from './Boot.js';
import { Preload } from './Preload.js';
import { Game } from './Game.js';
import { Hud } from './Hud.js';

export const gameScenes = [Boot, Preload, Game, Hud];
