/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { initializeApp } from './src/app';

// Initialize the application once the DOM is fully loaded.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('root');
    if (root) {
        initializeApp(root);
    } else {
        console.error("Fatal Error: Root element not found.");
    }
});
