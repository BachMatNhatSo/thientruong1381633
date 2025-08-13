/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { renderUI, setRoot } from './ui';
import { initializeVoices } from './media';
import { initializeAi } from './api';
import { state } from './state';

let appRootElement: HTMLElement;

/**
 * The main render function for the application.
 * It simply calls the UI rendering logic.
 */
export function render() {
    renderUI();
}

/**
 * Initializes the entire application.
 * @param root The root HTML element to render the app into.
 */
export function initializeApp(root: HTMLElement) {
    appRootElement = root;
    setRoot(root);

    // Load custom key from storage and initialize AI
    const customKey = localStorage.getItem('customApiKey');
    const apiKey = customKey || process.env.API_KEY;
    
    if (apiKey) {
        initializeAi(apiKey);
        if (customKey) {
            state.customApiKey = customKey;
        }
    }

    // Initialize media subsystems
    initializeVoices();
    
    // Perform the initial render
    render();
}