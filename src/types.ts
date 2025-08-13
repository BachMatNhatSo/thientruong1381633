/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import type { Content } from '@google/genai';

/** Defines the structure for a Non-Player Character (NPC). */
export type NPC = { name: string; description: string; gender: 'nam' | 'nữ' | 'khác' };

/** Defines the structure for the game world's data. */
export type WorldData = {
    details: Record<string, string>;
    npcs: NPC[];
};

/** Defines the main game state structure. */
export type GameState = {
  phase: 'START_SCREEN' | 'WORLD_CREATION_METHOD' | 'WORLD_SUGGESTIONS' | 'CHARACTER_CREATION_METHOD' | 'CHARACTER_FORM' | 'CHARACTER_SUGGESTIONS' | 'GAMEPLAY';
  world: WorldData;
  character: Record<string, string>;
  history: Content[];
  ttsEnabled: boolean;
  suggestions: WorldData[];
  characterSuggestions: Record<string, string>[];
  loadingMessage: string;
  npcColors: Record<string, string>;
  savedAt?: string;
  customApiKey: string | null;
};