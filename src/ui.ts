/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { state } from './state';
import { 
    handleStartNewGame, handleLoadGame, handleShowUpdateInfo, 
    handleBackToStart, handleGetWorldSuggestions, handleCreateWorldFromIdea,
    handleBackToWorldCreation, handleSelectWorld, handleGetCharacterSuggestions,
    handleGoToCharacterForm, handleBackToWorld, handleSelectCharacter,
    handleBackToCharacterCreation, handleSubmitCharacterForm, handlePlayerAction,
    handleSaveGame, handleToggleTTS, handleNpcInfoClick, handleShowSettings,
    handleSaveSettings, handleUseDefaultKey
} from './handlers';
import { getNpcColor } from './utils';
import { getAiInstance } from './api';

let rootElement: HTMLElement;
/** Sets the root element for rendering. */
export function setRoot(root: HTMLElement) {
    rootElement = root;
}

/** Main render function that routes to the correct screen based on game phase. */
export function renderUI() {
    if (!rootElement) return;
    rootElement.innerHTML = '';

    if (!getAiInstance()) {
        renderApiError();
        return;
    }

    if (state.loadingMessage) {
        renderLoading(state.loadingMessage);
        return;
    }

    const header = document.createElement('h1');
    header.textContent = 'Mô Phỏng Vạn Giới Plus';
    rootElement.appendChild(header);

    switch (state.phase) {
        case 'START_SCREEN': renderStartScreen(); break;
        case 'WORLD_CREATION_METHOD': renderWorldCreationMethod(); break;
        case 'WORLD_SUGGESTIONS': renderWorldSuggestions(); break;
        case 'CHARACTER_CREATION_METHOD': renderCharacterCreationMethod(); break;
        case 'CHARACTER_FORM': renderCharacterForm(); break;
        case 'CHARACTER_SUGGESTIONS': renderCharacterSuggestions(); break;
        case 'GAMEPLAY': renderGameplay(); break;
    }
}

function renderApiError() {
    rootElement.innerHTML = `
        <h1>Mô Phỏng Vạn Giới Plus</h1>
        <div class="form-wrapper" style="text-align: center;">
            <h2 class="form-title" style="color: var(--primary-variant-color);">Lỗi Cấu Hình</h2>
            <p>Không tìm thấy API Key hợp lệ. Vui lòng thiết lập API Key để tiếp tục.</p>
            <button id="show-settings-on-error" class="button-secondary" style="margin-top: 1.5rem; width: auto; align-self: center;">Thiết lập API Key</button>
        </div>
    `;
    rootElement.querySelector('#show-settings-on-error')?.addEventListener('click', handleShowSettings);
}

function renderLoading(message: string) {
    const loadingContainer = document.createElement('div');
    loadingContainer.className = 'loading-overlay';
    loadingContainer.innerHTML = `
        <div class="spinner"></div>
        <p>${message}</p>
    `;
    rootElement.appendChild(loadingContainer);
}

function renderStartScreen() {
    const intro = document.createElement('p');
    intro.className = 'intro';
    intro.textContent = 'Định hình thế giới, tạo nên huyền thoại của riêng bạn.';
    rootElement.appendChild(intro);

    const menu = document.createElement('div');
    menu.className = 'start-menu';
    menu.innerHTML = `
        <button id="start-new-game">Cuộc Phiêu Lưu Mới</button>
        <button id="load-game" class="button-secondary">Tải Lại Cuộc Chơi</button>
        <button id="show-settings" class="button-secondary">Thiết lập API Key</button>
        <button id="show-updates" class="update-check-button">Kiểm tra cập nhật</button>
    `;
    rootElement.appendChild(menu);

    menu.querySelector('#start-new-game')?.addEventListener('click', handleStartNewGame);
    menu.querySelector('#load-game')?.addEventListener('click', handleLoadGame);
    menu.querySelector('#show-settings')?.addEventListener('click', handleShowSettings);
    menu.querySelector('#show-updates')?.addEventListener('click', handleShowUpdateInfo);
}

function renderWorldCreationMethod() {
    const container = document.createElement('div');
    container.className = 'form-wrapper';
    container.innerHTML = `
        <h2 class="form-title">Chọn Cách Tạo Thế Giới</h2>
        <button id="get-suggestions">Để AI Gợi Ý</button>
        <p class="divider">HOẶC</p>
        <form class="idea-form" id="idea-form">
            <label for="world-idea">Nhập ý tưởng chính của bạn:</label>
            <textarea id="world-idea" placeholder="Ví dụ: một vương quốc steampunk nơi phép thuật được khai thác từ các tinh thể bay lơ lửng..."></textarea>
            <button type="submit">AI Phát Triển Thế Giới</button>
        </form>
        <button id="back-to-start" class="button-secondary" style="margin-top: 1rem;">Quay lại</button>
    `;
    rootElement.appendChild(container);

    container.querySelector('#get-suggestions')?.addEventListener('click', handleGetWorldSuggestions);
    container.querySelector('#idea-form')?.addEventListener('submit', handleCreateWorldFromIdea);
    container.querySelector('#back-to-start')?.addEventListener('click', handleBackToStart);
}

function renderWorldSuggestions() {
    const container = document.createElement('div');
    container.className = 'suggestions-container';
    const title = document.createElement('h2');
    title.textContent = 'Gợi Ý Thế Giới Từ AI';
    title.className = 'form-title';
    container.appendChild(title);
    
    state.suggestions.forEach((suggestion, index) => {
        const card = document.createElement('div');
        card.className = 'suggestion-card';
        card.innerHTML = `
            <h3>${suggestion.details.genre}</h3>
            <p><strong>Quy mô:</strong> ${suggestion.details.scale}</p>
            <p><strong>Luật lệ:</strong> ${suggestion.details.rules}</p>
            <p><strong>Mức độ nguy hiểm:</strong> ${suggestion.details.danger}</p>
            <p><strong>NPC khởi đầu:</strong> ${suggestion.npcs.map(n => n.name).join(', ')}</p>
            <button class="select-world-btn" data-index="${index}">Chọn Thế Giới Này</button>
        `;
        container.appendChild(card);
    });

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'suggestion-controls';
    buttonGroup.innerHTML = `
        <button id="retry-suggestions">Tạo Gợi Ý Khác</button>
        <button id="back-to-world-creation" class="button-secondary">Quay Lại</button>
    `;
    container.appendChild(buttonGroup);
    rootElement.appendChild(container);
    
    container.querySelectorAll('.select-world-btn').forEach(b => b.addEventListener('click', (e) => handleSelectWorld(e)));
    container.querySelector('#retry-suggestions')?.addEventListener('click', handleGetWorldSuggestions);
    container.querySelector('#back-to-world-creation')?.addEventListener('click', handleBackToWorldCreation);
}

function renderCharacterCreationMethod() {
    const container = document.createElement('div');
    container.className = 'form-wrapper';
    container.innerHTML = `
        <h2 class="form-title">Tạo Nhân Vật Chính</h2>
        <button id="get-char-suggestions">Để AI Gợi Ý Nhân Vật</button>
        <p class="divider">HOẶC</p>
        <button id="go-to-char-form" class="button-secondary">Tự Tạo Nhân Vật</button>
        <button id="back-to-world" class="button-secondary" style="margin-top: 1rem;">Quay lại</button>
    `;
    rootElement.appendChild(container);
    
    container.querySelector('#get-char-suggestions')?.addEventListener('click', handleGetCharacterSuggestions);
    container.querySelector('#go-to-char-form')?.addEventListener('click', handleGoToCharacterForm);
    container.querySelector('#back-to-world')?.addEventListener('click', handleBackToWorld);
}

function renderCharacterSuggestions() {
    const container = document.createElement('div');
    container.className = 'suggestions-container';
    const title = document.createElement('h2');
    title.textContent = 'Gợi Ý Nhân Vật Từ AI';
    title.className = 'form-title';
    container.appendChild(title);
    
    state.characterSuggestions.forEach((suggestion, index) => {
        const card = document.createElement('div');
        card.className = 'suggestion-card character-card';
        card.innerHTML = `
            <h3>${suggestion.name}, ${suggestion.age} tuổi</h3>
            <p><strong>Giới tính:</strong> ${suggestion.gender}</p>
            <p><strong>Xuất thân:</strong> ${suggestion.background}</p>
            <p><strong>Năng lực:</strong> ${suggestion.abilities}</p>
            <p><strong>Tính cách:</strong> ${suggestion.personality}</p>
            <p><strong>Thiên phú:</strong> ${suggestion.cheat}</p>
            <button class="select-char-btn" data-index="${index}">Chọn Nhân Vật Này</button>
        `;
        container.appendChild(card);
    });

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'suggestion-controls';
    buttonGroup.innerHTML = `
        <button id="retry-char-suggestions">Tạo Gợi Ý Khác</button>
        <button id="back-to-char-creation" class="button-secondary">Quay Lại</button>
    `;
    container.appendChild(buttonGroup);
    rootElement.appendChild(container);

    container.querySelectorAll('.select-char-btn').forEach(b => b.addEventListener('click', (e) => handleSelectCharacter(e)));
    container.querySelector('#retry-char-suggestions')?.addEventListener('click', handleGetCharacterSuggestions);
    container.querySelector('#back-to-char-creation')?.addEventListener('click', handleBackToCharacterCreation);
}

function createForm(id: string, fields: {id: string; label: string; type: 'text' | 'textarea'}[], buttonText: string, initialData?: Record<string, string>): HTMLFormElement {
    const form = document.createElement('form');
    form.className = 'form-wrapper';
    form.id = id;

    const formSection = document.createElement('div');
    formSection.className = 'form-section';

    fields.forEach(field => {
        const group = document.createElement('div');
        group.className = 'form-group';
        
        const label = document.createElement('label');
        label.setAttribute('for', field.id);
        label.textContent = field.label;
        
        const input = document.createElement(field.type === 'textarea' ? 'textarea' : 'input');
        if (input instanceof HTMLInputElement) input.type = 'text';
        input.id = field.id;
        input.name = field.id;
        input.required = true;
        if (initialData && initialData[field.id]) input.value = initialData[field.id];

        group.appendChild(label);
        group.appendChild(input);
        formSection.appendChild(group);
    });

    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = buttonText;

    form.appendChild(formSection);
    form.appendChild(button);
    return form;
}

function renderCharacterForm() {
    const fields = [
        { id: 'name', label: 'Tên nhân vật', type: 'text' as const },
        { id: 'age', label: 'Tuổi', type: 'text' as const },
        { id: 'gender', label: 'Giới tính (nam/nữ/khác)', type: 'text' as const },
        { id: 'background', label: 'Ngoại hình & Xuất thân', type: 'textarea' as const },
        { id: 'abilities', label: 'Năng lực ban đầu', type: 'textarea' as const },
        { id: 'personality', label: 'Tính cách', type: 'textarea' as const },
        { id: 'cheat', label: 'Hệ thống / Thiên phú', type: 'textarea' as const },
    ];

    const title = document.createElement('h2');
    title.textContent = 'Tạo Nhân Vật Của Bạn';
    title.className = 'form-title';

    const form = createForm('character-form', fields, 'Bắt Đầu Phiêu Lưu');
    form.addEventListener('submit', (e) => handleSubmitCharacterForm(e));
    
    rootElement.appendChild(title);
    rootElement.appendChild(form);
}

function renderGameplay() {
    const gameView = document.createElement('div');
    gameView.id = 'game-view';
    gameView.innerHTML = `
        <div class="game-controls">
            <button id="save-game" class="button-secondary">Lưu Game</button>
            <button id="tts-toggle" class="button-secondary"></button>
        </div>
        <div id="story-log"></div>
        <form id="game-input-form">
            <input type="text" id="game-input" placeholder="Hành động của bạn là gì?" autocomplete="off" />
            <button type="submit" id="submit-action">Gửi</button>
        </form>
    `;
    rootElement.appendChild(gameView);
    
    rebuildStoryLog();
    updateTTSButton();

    gameView.querySelector('#save-game')?.addEventListener('click', handleSaveGame);
    gameView.querySelector('#tts-toggle')?.addEventListener('click', handleToggleTTS);
    gameView.querySelector('#game-input-form')?.addEventListener('submit', handlePlayerAction);
    gameView.querySelector('#story-log')?.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const npcSpan = target.closest<HTMLElement>('.npc-name');
        if (npcSpan && npcSpan.dataset.npcName) {
            e.preventDefault();
            handleNpcInfoClick(npcSpan.dataset.npcName);
        }
    });
}

// --- UI Update Functions ---
function processNpcTags(text: string): string {
    return text.replace(/<npc name="([^"]+)" gender="(nam|nữ|khác)">([^<]+)<\/npc>/g, (match, npcName, gender, displayName) => {
        const color = getNpcColor(npcName);
        if (!state.world.npcs.some(n => n.name === npcName)) {
            state.world.npcs.push({ name: npcName, description: 'Chưa rõ', gender: gender as 'nam' | 'nữ' | 'khác' });
        }
        return `<span class="npc-name" style="color: ${color}" data-npc-name="${npcName}">${displayName}</span>`;
    });
}

function processResponseText(text: string): string {
    let processedText = text;
    processedText = processedText.replace(/<dialogue npc="([^"]+)">([\s\S]*?)<\/dialogue>/g, (match, npcName, content) => {
        const color = getNpcColor(npcName);
        const processedContent = processNpcTags(content);
        return `<div class="dialogue" style="border-left-color: ${color};"><div class="dialogue-content" style="color: ${color};">${processedContent}</div></div>`;
    });
    processedText = processNpcTags(processedText);
    return processedText.replace(/\n/g, '<br>');
}

export function addToLog(text: string, sender: 'ai' | 'player' | 'system', streaming = false) {
    const storyLog = document.getElementById('story-log');
    if (!storyLog) return;

    if (streaming && sender === 'ai') {
        let lastEntry = storyLog.querySelector('.log-entry.ai:last-child');
        if (!lastEntry) {
            lastEntry = document.createElement('div');
            lastEntry.className = 'log-entry ai';
            lastEntry.innerHTML = `<div class="content"></div><div data-raw-text="" style="display: none;"></div>`;
            storyLog.appendChild(lastEntry);
        }
        const contentElement = lastEntry.querySelector('.content')!;
        const rawTextContainer = lastEntry.querySelector('[data-raw-text]') as HTMLElement;
        rawTextContainer.dataset.rawText! += text;
        contentElement.innerHTML = processResponseText(rawTextContainer.dataset.rawText || '');
    } else {
        const entry = document.createElement('div');
        entry.className = `log-entry ${sender}`;
        const content = document.createElement('div');
        content.className = 'content';
        content.innerHTML = sender === 'ai' ? processResponseText(text) : text.replace(/\n/g, '<br>');
        entry.appendChild(content);
        storyLog.appendChild(entry);
    }
    storyLog.scrollTop = storyLog.scrollHeight;
}

export function setLoading(isLoading: boolean) {
    const button = document.getElementById('submit-action') as HTMLButtonElement;
    const input = document.getElementById('game-input') as HTMLInputElement;
    const storyLog = document.getElementById('story-log');

    if (isLoading) {
        if (button) button.disabled = true;
        if (input) input.disabled = true;
        const loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'loading-indicator';
        loadingIndicator.innerHTML = '<div class="spinner"></div>';
        storyLog?.appendChild(loadingIndicator);
        if (storyLog) storyLog.scrollTop = storyLog.scrollHeight;
    } else {
        if (button) button.disabled = false;
        if (input) {
            input.disabled = false;
            input.focus();
        }
        storyLog?.querySelector('.loading-indicator')?.remove();
    }
}

export function rebuildStoryLog() {
    const storyLog = document.getElementById('story-log');
    if (!storyLog) return;
    storyLog.innerHTML = '';
    state.history.forEach(entry => {
        const text = entry.parts.map(p => 'text' in p ? p.text : '').join('');
        addToLog(text, entry.role === 'user' ? 'player' : 'ai');
    });
}

export function updateTTSButton() {
    const ttsButton = document.getElementById('tts-toggle') as HTMLButtonElement;
    if (ttsButton) {
        ttsButton.textContent = state.ttsEnabled ? 'Tắt Giọng Đọc' : 'Bật Giọng Đọc';
    }
}

// --- Modal Functions ---

export function showSettingsModal() {
    const currentKey = state.customApiKey || '';
    const modalContent = document.createElement('div');
    modalContent.innerHTML = `
        <h3>Thiết Lập API Key</h3>
        <p>Bạn có thể sử dụng API Key mặc định của trò chơi hoặc nhập Key của riêng bạn từ Google AI Studio. Key của bạn sẽ được lưu trong bộ nhớ cục bộ của trình duyệt.</p>
        <form id="settings-form" style="display: flex; flex-direction: column; gap: 1rem; margin-top: 1rem;">
            <div class="form-group">
                <label for="api-key-input">Google Gemini API Key:</label>
                <input type="password" id="api-key-input" name="apiKey" value="${currentKey}" placeholder="Nhập API Key của bạn tại đây">
            </div>
            <div class="settings-buttons">
                <button type="submit">Lưu & Kích Hoạt</button>
                <button type="button" id="use-default-key" class="button-secondary">Dùng Key Mặc Định</button>
            </div>
        </form>
    `;

    modalContent.querySelector('#settings-form')?.addEventListener('submit', handleSaveSettings);
    modalContent.querySelector('#use-default-key')?.addEventListener('click', () => handleUseDefaultKey(true));
            
    renderModal(modalContent);
}

export function renderModal(content: string | HTMLElement, showCloseButton = true) {
    closeModal();
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'modal-overlay';
    modalOverlay.onclick = (e) => {
        if (e.target === modalOverlay) closeModal();
    };

    const modalContent = document.createElement('div');
    modalContent.className = 'modal-content';

    if (typeof content === 'string') {
        modalContent.innerHTML = content;
    } else {
        modalContent.appendChild(content);
    }
    
    if (showCloseButton) {
        const closeButton = document.createElement('button');
        closeButton.textContent = 'Đóng';
        closeButton.className = 'modal-close-button';
        closeButton.onclick = closeModal;
        modalContent.appendChild(closeButton);
    }

    modalOverlay.appendChild(modalContent);
    document.body.appendChild(modalOverlay);
}

export function closeModal() {
    document.querySelector('.modal-overlay')?.remove();
}