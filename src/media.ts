/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { state, transientState } from './state';
import type { NPC } from './types';

/** Initializes TTS by caching available Vietnamese voices. */
export function initializeVoices() {
    if ('speechSynthesis' in window) {
        const setVoices = () => {
            transientState.voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('vi'));
        };
        setVoices();
        window.speechSynthesis.onvoiceschanged = setVoices;
    }
}

/** Toggles the TTS feature on or off. */
export function toggleTTS() {
    state.ttsEnabled = !state.ttsEnabled;
    if (!state.ttsEnabled) {
        window.speechSynthesis.cancel();
    }
}

/** Speaks a welcome message using TTS. */
export function speakWelcome() {
    if (!state.ttsEnabled || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance("Chào mừng đến với thế giới mới");
    const vietnameseVoices = transientState.voices.length > 0 ? transientState.voices : window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('vi'));
    if (vietnameseVoices.length > 0) {
        utterance.voice = vietnameseVoices[0];
    }
    utterance.lang = 'vi-VN';
    utterance.rate = 0.9;
    utterance.pitch = 0.8;
    window.speechSynthesis.speak(utterance);
}

/**
 * Speaks a given text, differentiating between narrator and character dialogue.
 * @param fullText The complete text to be spoken.
 */
export function speak(fullText: string) {
    if (!state.ttsEnabled || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    type VoiceType = 'narrator' | 'male' | 'female' | 'other';
    const segments: {text: string, voiceType: VoiceType}[] = [];
    
    const dialogueRegex = /<dialogue npc="([^"]+)">([\s\S]*?)<\/dialogue>/g;
    let lastIndex = 0;
    let match;

    while ((match = dialogueRegex.exec(fullText)) !== null) {
        if (match.index > lastIndex) {
            segments.push({ text: fullText.substring(lastIndex, match.index), voiceType: 'narrator' });
        }

        const npcName = match[1];
        const dialogueText = match[2];
        const npc = state.world.npcs.find(n => n.name === npcName);
        let voiceType: VoiceType = 'other';
        if (npc?.gender === 'nam') voiceType = 'male';
        else if (npc?.gender === 'nữ') voiceType = 'female';
        
        segments.push({ text: dialogueText, voiceType });
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < fullText.length) {
        segments.push({ text: fullText.substring(lastIndex), voiceType: 'narrator' });
    }

    const utterances = segments
        .map(segment => {
            const cleanText = segment.text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            if (!cleanText) return null;

            const utterance = new SpeechSynthesisUtterance(cleanText);
            const vietnameseVoices = transientState.voices.length > 0 ? transientState.voices : window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('vi'));

            if (vietnameseVoices.length > 0) {
                if (segment.voiceType === 'male') {
                    utterance.voice = vietnameseVoices.find(v => v.name.includes('Male')) || vietnameseVoices[0];
                    utterance.rate = 1.1;
                    utterance.pitch = 0.9;
                } else if (segment.voiceType === 'female') {
                     utterance.voice = vietnameseVoices.find(v => v.name.includes('Female')) || (vietnameseVoices.length > 1 ? vietnameseVoices[1] : vietnameseVoices[0]);
                     utterance.rate = 1.15;
                     utterance.pitch = 1.1;
                } else {
                    utterance.voice = vietnameseVoices[0];
                    utterance.rate = 0.9;
                    utterance.pitch = 0.8;
                }
            }
            utterance.lang = 'vi-VN';
            return utterance;
        })
        .filter(u => u !== null) as SpeechSynthesisUtterance[];
    
    let utteranceIndex = 0;
    function speakNext() {
        if (utteranceIndex >= utterances.length) return;
        const currentUtterance = utterances[utteranceIndex];
        currentUtterance.onend = () => {
            utteranceIndex++;
            speakNext();
        };
        window.speechSynthesis.speak(currentUtterance);
    }
    speakNext();
}