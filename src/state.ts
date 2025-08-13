/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import type { Chat, GoogleGenAI } from '@google/genai';
import type { GameState } from './types';

/** The single source of truth for the application state. */
export const state: GameState = {
  phase: 'START_SCREEN',
  world: { details: {}, npcs: [] },
  character: {},
  history: [],
  ttsEnabled: true,
  suggestions: [],
  characterSuggestions: [],
  loadingMessage: '',
  npcColors: {},
  customApiKey: null,
};

/** Manages transient state (not saved to localStorage). */
class TransientState {
    private _chat: Chat | null = null;
    private _voices: SpeechSynthesisVoice[] = [];
    private _aiInstance: GoogleGenAI | null = null;

    get chat() { return this._chat; }
    set chat(c: Chat | null) { this._chat = c; }

    get voices() { return this._voices; }
    set voices(v: SpeechSynthesisVoice[]) { this._voices = v; }

    get aiInstance() { return this._aiInstance; }
    set aiInstance(i: GoogleGenAI | null) { this._aiInstance = i; }
}

export const transientState = new TransientState();