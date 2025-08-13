/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { state, transientState } from './state';
import { fetchWorldSuggestions, createWorldFromIdea, fetchCharacterSuggestions, startNewChat, rebuildChatSession, fetchNpcInfo, initializeAi } from './api';
import { speak, speakWelcome, toggleTTS } from './media';
import { renderUI, addToLog, setLoading, rebuildStoryLog, updateTTSButton, renderModal, closeModal, showSettingsModal } from './ui';
import { getNpcColor } from './utils';

// --- Navigation and Screen Flow Handlers ---

export function handleStartNewGame() {
    state.phase = 'WORLD_CREATION_METHOD';
    renderUI();
}

export function handleBackToStart() {
    state.phase = 'START_SCREEN';
    renderUI();
}

export function handleBackToWorldCreation() {
    state.phase = 'WORLD_CREATION_METHOD';
    state.suggestions = [];
    renderUI();
}

export function handleBackToWorld() {
    state.phase = 'WORLD_CREATION_METHOD';
    state.character = {};
    state.world = { details: {}, npcs: [] };
    renderUI();
}

export function handleBackToCharacterCreation() {
    state.phase = 'CHARACTER_CREATION_METHOD';
    state.characterSuggestions = [];
    renderUI();
}

export function handleGoToCharacterForm() {
    state.phase = 'CHARACTER_FORM';
    renderUI();
}

// --- Data Fetching and Selection Handlers ---

export async function handleGetWorldSuggestions() {
    state.loadingMessage = 'AI đang sáng tạo vài thế giới cho bạn...';
    renderUI();
    try {
        const suggestions = await fetchWorldSuggestions();
        state.suggestions = suggestions;
        state.phase = 'WORLD_SUGGESTIONS';
    } catch (error) {
        console.error("Lỗi khi lấy gợi ý thế giới:", error);
        alert("Đã có lỗi xảy ra khi lấy gợi ý. Vui lòng thử lại.");
        state.phase = 'WORLD_CREATION_METHOD';
    } finally {
        state.loadingMessage = '';
        renderUI();
    }
}

export async function handleCreateWorldFromIdea(e: Event) {
    e.preventDefault();
    const ideaTextarea = (e.target as HTMLFormElement).querySelector('#world-idea') as HTMLTextAreaElement;
    const idea = ideaTextarea.value.trim();
    if (!idea) {
        alert('Vui lòng nhập ý tưởng của bạn.');
        return;
    }
    state.loadingMessage = 'AI đang phát triển thế giới từ ý tưởng của bạn...';
    renderUI();
    try {
        const worldData = await createWorldFromIdea(idea);
        state.world = worldData;
        state.world.npcs.forEach(npc => getNpcColor(npc.name));
        state.phase = 'CHARACTER_CREATION_METHOD';
    } catch (error) {
        console.error("Lỗi khi tạo thế giới từ ý tưởng:", error);
        alert("Đã có lỗi xảy ra khi tạo thế giới. Vui lòng thử lại.");
        state.phase = 'WORLD_CREATION_METHOD';
    } finally {
        state.loadingMessage = '';
        renderUI();
    }
}

export function handleSelectWorld(e: Event) {
    const button = e.target as HTMLButtonElement;
    const index = parseInt(button.dataset.index || '0', 10);
    state.world = state.suggestions[index];
    state.world.npcs.forEach(npc => getNpcColor(npc.name));
    state.phase = 'CHARACTER_CREATION_METHOD';
    state.suggestions = [];
    renderUI();
}

export async function handleGetCharacterSuggestions() {
    state.loadingMessage = 'AI đang tạo một vài anh hùng cho bạn...';
    renderUI();
    try {
        const suggestions = await fetchCharacterSuggestions();
        state.characterSuggestions = suggestions;
        state.phase = 'CHARACTER_SUGGESTIONS';
    } catch (error) {
        console.error("Lỗi khi lấy gợi ý nhân vật:", error);
        alert("Đã có lỗi xảy ra khi lấy gợi ý nhân vật. Vui lòng thử lại.");
        state.phase = 'CHARACTER_CREATION_METHOD';
    } finally {
        state.loadingMessage = '';
        renderUI();
    }
}

export function handleSelectCharacter(e: Event) {
    const button = e.target as HTMLButtonElement;
    const index = parseInt(button.dataset.index || '0', 10);
    state.character = state.characterSuggestions[index];
    state.phase = 'GAMEPLAY';
    state.characterSuggestions = [];
    renderUI();
    startGame();
}

export function handleSubmitCharacterForm(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const data: Record<string, string> = {};
    let isValid = true;
    for (const [key, value] of formData.entries()) {
        if (!value) isValid = false;
        data[key] = value as string;
    }

    if (isValid) {
        state.character = data;
        state.phase = 'GAMEPLAY';
        renderUI();
        startGame();
    } else {
        alert('Vui lòng điền đầy đủ tất cả các trường.');
    }
}

// --- Gameplay Handlers ---

async function startGame() {
    transientState.chat = startNewChat();
    speakWelcome();
    addToLog('AI đang khởi tạo thế giới của bạn...', 'system');
    setLoading(true);

    try {
        const response = await transientState.chat.sendMessageStream({ message: "Bắt đầu." });
        let fullResponse = '';
        let firstChunk = true;
        for await (const chunk of response) {
            if (firstChunk) {
                document.querySelector('.log-entry.system')?.remove();
                firstChunk = false;
            }
            addToLog(chunk.text, 'ai', true);
            fullResponse += chunk.text;
        }
        state.history.push({ role: 'model', parts: [{text: fullResponse}] });
        speak(fullResponse);
    } catch (error) {
        console.error(error);
        addToLog('Đã có lỗi xảy ra khi bắt đầu game. Vui lòng thử lại.', 'system');
    } finally {
        setLoading(false);
    }
}

export async function handlePlayerAction(e: Event) {
    e.preventDefault();
    const input = document.getElementById('game-input') as HTMLInputElement;
    const message = input.value.trim();
    const chat = transientState.chat;
    if (!message || !chat) return;

    addToLog(message, 'player');
    state.history.push({ role: 'user', parts: [{text: message}] });
    input.value = '';
    setLoading(true);

    try {
        const response = await chat.sendMessageStream({ message });
        let fullResponse = '';
        for await (const chunk of response) {
            addToLog(chunk.text, 'ai', true);
            fullResponse += chunk.text;
        }
        state.history.push({ role: 'model', parts: [{text: fullResponse}] });
        speak(fullResponse);
    } catch (error) {
        console.error(error);
        addToLog('Đã có lỗi xảy ra. Vui lòng thử lại.', 'system');
    } finally {
        setLoading(false);
    }
}

// --- Utility Handlers ---

export function handleSaveGame() {
    if (state.phase !== 'GAMEPLAY') return;
    try {
        const stateToSave = { ...state, savedAt: new Date().toISOString() };
        localStorage.setItem('textAdventureSave', JSON.stringify(stateToSave));
        alert('Đã lưu game thành công!');
    } catch (error) {
        console.error("Lỗi khi lưu game:", error);
        alert('Không thể lưu game.');
    }
}

export function handleLoadGame() {
    const savedData = localStorage.getItem('textAdventureSave');
    if (savedData) {
        try {
            const savedState = JSON.parse(savedData);
            const currentApiKey = state.customApiKey; // Preserve current API key

            savedState.loadingMessage = '';
            savedState.suggestions = [];
            savedState.characterSuggestions = [];
            
            Object.assign(state, savedState);
            state.customApiKey = currentApiKey; // Restore API key setting

            const savedTime = state.savedAt ? ` (Lưu lúc: ${new Date(state.savedAt).toLocaleString('vi-VN')})` : '';
            alert(`Game đã được tải!${savedTime}`);
            
            renderUI();
            
            if (state.phase === 'GAMEPLAY') {
                transientState.chat = rebuildChatSession();
            }
        } catch (error) {
            console.error("Lỗi khi tải game:", error);
            alert('Tệp lưu bị lỗi hoặc không hợp lệ.');
            localStorage.removeItem('textAdventureSave');
        }
    } else {
        alert('Không tìm thấy tệp lưu nào.');
    }
}

export function handleToggleTTS() {
    toggleTTS();
    updateTTSButton();
}

export async function handleNpcInfoClick(npcName: string) {
    closeModal();
    renderModal('<div class="spinner"></div><p style="text-align: center;">AI đang truy xuất thông tin...</p>', false);
    
    try {
        const info = await fetchNpcInfo(npcName);
        const modalContent = document.createElement('div');
        const color = getNpcColor(npcName);
        modalContent.innerHTML = `
            <h3 style="color: ${color}; text-align: center;">${npcName}</h3>
            <p style="text-align: left;">${info}</p>
        `;
        renderModal(modalContent);
    } catch(error) {
        console.error("Lỗi khi lấy thông tin NPC:", error);
        renderModal('<p>Không thể lấy thông tin cho nhân vật này.</p>');
    }
}

export function handleShowUpdateInfo() {
    const updateContent = document.createElement('div');
    updateContent.innerHTML = `
        <h3>Cập Nhật Âm Thanh & Tương Tác</h3>
        <p><strong>Ngày cập nhật:</strong> ${new Date().toLocaleDateString('vi-VN')}</p>
        <ul>
            <li><strong>Hiệu ứng âm thanh:</strong> Thêm âm thanh "bloop" khi nhấn nút để tăng cảm giác tương tác.</li>
            <li><strong>Hệ thống Giọng Đọc Nâng Cao:</strong>
                <ul>
                    <li>Giọng đọc giờ được bật sẵn.</li>
                    <li>Có lời chào "Chào mừng đến với thế giới mới" khi bắt đầu.</li>
                    <li>Người dẫn truyện có giọng trầm, chậm rãi.</li>
                    <li>NPC nam và nữ có giọng đọc riêng, nhanh và tự nhiên hơn.</li>
                </ul>
            </li>
            <li><strong>AI Thông Minh Hơn:</strong> AI giờ đây nhận diện và gán giới tính cho NPC để hệ thống giọng đọc hoạt động.</li>
        </ul>
    `;
    renderModal(updateContent);
}

// --- Settings Handlers ---

export function handleShowSettings() {
    showSettingsModal();
}

export function handleSaveSettings(e: Event) {
    e.preventDefault();
    const input = document.getElementById('api-key-input') as HTMLInputElement;
    const newKey = input.value.trim();

    if (newKey) {
        state.customApiKey = newKey;
        localStorage.setItem('customApiKey', newKey);
        initializeAi(newKey);
        alert('API Key đã được lưu và kích hoạt.');
    } else {
        handleUseDefaultKey(false);
        return;
    }
    closeModal();
    renderUI();
}

export function handleUseDefaultKey(showAlert = true) {
    state.customApiKey = null;
    localStorage.removeItem('customApiKey');
    
    const defaultKey = process.env.API_KEY;
    if (defaultKey) {
        initializeAi(defaultKey);
        if(showAlert) alert('Đã quay lại sử dụng API Key mặc định.');
    } else {
        initializeAi(''); // This will set instance to null
        if(showAlert) alert('Không có API Key mặc định. Vui lòng cung cấp một Key.');
    }
    
    closeModal();
    renderUI();
}