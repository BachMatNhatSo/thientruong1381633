/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { state } from './state';
import { NPC_COLORS } from './config';

/**
 * Generates a consistent color for an NPC based on their name.
 * @param name The name of the NPC.
 * @returns A hex color code as a string.
 */
export function getNpcColor(name: string): string {
    if (!state.npcColors[name]) {
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        const index = Math.abs(hash % NPC_COLORS.length);
        state.npcColors[name] = NPC_COLORS[index];
    }
    return state.npcColors[name];
}
