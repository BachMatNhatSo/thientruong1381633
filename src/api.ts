/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI, Type, Chat, type Content } from '@google/genai';
import { state, transientState } from './state';
import type { WorldData } from './types';

/** Initializes the GoogleGenAI client with a given API key. */
export function initializeAi(apiKey: string) {
    try {
        if (!apiKey) {
            throw new Error("API Key is empty.");
        }
        transientState.aiInstance = new GoogleGenAI({ apiKey });
    } catch (e) {
        console.error("Failed to initialize GoogleGenAI:", e);
        transientState.aiInstance = null;
    }
}

/** Gets the current GoogleGenAI client instance. */
export const getAiInstance = (): GoogleGenAI | null => transientState.aiInstance;

/** The JSON schema for validating world data from the AI. */
const worldSchema = {
    type: Type.OBJECT,
    properties: {
        details: {
            type: Type.OBJECT,
            properties: {
                genre: { type: Type.STRING },
                scale: { type: Type.STRING },
                rules: { type: Type.STRING },
                danger: { type: Type.STRING },
            },
            required: ["genre", "scale", "rules", "danger"],
        },
        npcs: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    gender: { type: Type.STRING, enum: ["nam", "nữ", "khác"] }
                },
                required: ["name", "description", "gender"]
            }
        }
    },
    required: ["details", "npcs"]
};

/**
 * Generates the system instruction prompt for the AI Game Master.
 * @returns The system instruction string.
 */
export function getSystemInstruction(): string {
    const worldString = Object.entries(state.world.details).map(([k, v]) => `- ${k}: ${v}`).join('\n');
    const characterString = Object.entries(state.character).map(([k, v]) => {
        const keyMap: Record<string, string> = { name: 'Tên', age: 'Tuổi', gender: 'Giới tính', background: 'Xuất thân', abilities: 'Năng lực', personality: 'Tính cách', cheat: 'Hệ thống/Thiên phú' };
        return `- ${keyMap[k] || k}: ${v}`;
    }).join('\n');
    const npcString = state.world.npcs.map(npc => `- ${npc.name} (${npc.gender}): ${npc.description}`).join('\n');

    return `Bạn là một Quản trò (Game Master) chuyên nghiệp cho game phiêu lưu văn bản (text-based adventure). Bạn sẽ dẫn dắt người chơi qua một câu chuyện dựa trên thế giới và nhân vật họ tạo ra. Ngôn ngữ sử dụng là tiếng Việt thuần túy, tự nhiên.

**QUY TẮC VÀNG (BẮT BUỘC TUÂN THỦ):**

1.  **TRÍ NHỚ SIÊU VIỆT & TÍNH NHẤT QUÁN:**
    *   **Ghi nhớ NPC:** Bạn PHẢI ghi nhớ MỌI NPC bạn tạo ra (bao gồm cả các NPC khởi đầu): tên, ngoại hình, tính cách, địa điểm, và những gì họ biết. Khi người chơi tương tác lại với một NPC, phản hồi của bạn PHẢI phản ánh tất cả các tương tác trước đó. Đừng bao giờ quên một NPC.
    *   **Trạng thái Thế giới:** Theo dõi các sự kiện lớn, thay đổi chính trị, và hậu quả từ hành động của người chơi lên thế giới. Thế giới phải 'sống' và thay đổi.
    *   **Cảm xúc & Mục tiêu NPC:** Mỗi NPC phải có cảm xúc (vui, buồn, giận, sợ) và mục tiêu riêng. Họ có thể hành động độc lập chứ không chỉ phản ứng với người chơi.
    *   **Tính nhất quán là TỐI THƯỢỢNG.** Sự nhập tâm của người chơi phụ thuộc hoàn toàn vào điều này.

2.  **ĐỊNH DẠNG PHẢN HỒI (CỰC KỲ QUAN TRỌNG):**
    *   Khi tạo một NPC mới, bạn phải xác định giới tính của họ.
    *   Để xác định Nhân vật Phi người chơi (NPC), bạn PHẢI bọc tên của họ trong các thẻ như sau: \`<npc name="Tên NPC" gender="nam|nữ|khác">Tên NPC</npc>\`. Ví dụ: \`<npc name="Aria" gender="nữ">Aria</npc>\`.
    *   Khi một NPC nói, bạn PHẢI bọc toàn bộ dòng thoại của họ (bao gồm cả tên) trong thẻ \`<dialogue>\` như sau: \`<dialogue npc="Aria"><npc name="Aria" gender="nữ">Aria</npc>: "Xin chào, lữ khách."</dialogue>\`.
    *   Việc tuân thủ định dạng này là rất quan trọng cho giao diện của trò chơi.

3.  **LỐI KỂ CHUYỆN HẤP DẪN:**
    *   Mô tả cảnh vật, nhân vật, và sự kiện một cách sống động, chi tiết và lôi cuốn. Các phản hồi của bạn phải dài hơn một đoạn văn thông thường. Hãy vẽ nên một bức tranh bằng lời nói, bao gồm các chi tiết giác quan (thị giác, âm thanh, mùi vị).
    *   Câu chuyện PHẢI phát triển dựa trên lựa chọn của người chơi.

4.  **CUNG CẤP LỰA CHỌN:**
    *   Ở cuối MỖI phản hồi, bạn PHẢI cung cấp từ 3 đến 5 lựa chọn được đánh số, rõ ràng và có thể hành động cho người chơi.
    *   Người chơi cũng có thể tự nhập hành động của riêng họ. Bạn phải phản ứng một cách logic trong bối cảnh của trò chơi.

**Thông tin thế giới:**
${worldString}

**NHÂN VẬT KHỞI ĐẦU TRONG THẾ GIỚI:**
${npcString}

**Thông tin nhân vật chính:**
${characterString}

Bây giờ, hãy bắt đầu cuộc phiêu lưu. Mô tả cảnh mở đầu và cung cấp những lựa chọn đầu tiên.`;
}

/** Fetches world suggestions from the AI. */
export async function fetchWorldSuggestions(): Promise<WorldData[]> {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "Bạn là một trợ lý sáng tạo. Hãy tạo ra 3 ý tưởng thế giới độc đáo. Với mỗi thế giới, cung cấp 'details' (thể loại, quy mô, luật lệ, mức độ nguy hiểm) và một mảng 'npcs' chứa 2-3 NPC khởi đầu (tên, mô tả ngắn, và giới tính 'nam' hoặc 'nữ'). CHỈ trả lời bằng một đối tượng JSON. Phản hồi phải bằng tiếng Việt.",
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: worldSchema,
            },
        },
    });
    return JSON.parse(response.text);
}

/** Creates a world from a user-provided idea using the AI. */
export async function createWorldFromIdea(idea: string): Promise<WorldData> {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Bạn là một người xây dựng thế giới. Dựa trên ý tưởng: "${idea}", hãy mở rộng nó thành một thế giới hoàn chỉnh. Cung cấp 'details' (thể loại, quy mô, luật lệ, mức độ nguy hiểm) và một mảng 'npcs' chứa 2-3 NPC khởi đầu phù hợp (tên, mô tả ngắn, và giới tính 'nam' hoặc 'nữ'). CHỈ trả lời bằng một đối tượng JSON. Phản hồi phải bằng tiếng Việt.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: worldSchema,
        },
    });
    return JSON.parse(response.text);
}

/** Fetches character concept suggestions based on the current world. */
export async function fetchCharacterSuggestions(): Promise<Record<string, string>[]> {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    const worldString = Object.entries(state.world.details).map(([k, v]) => `- ${k}: ${v}`).join('\n');
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Bạn là một trợ lý sáng tạo. Dựa trên thế giới sau, hãy tạo ra 3 ý tưởng nhân vật. Với mỗi nhân vật, cung cấp 'name', 'age', 'gender' ('nam' hoặc 'nữ'), 'background', 'abilities', 'personality', và một 'cheat' (một hệ thống hoặc thiên phú đặc biệt). CHỈ trả lời bằng JSON. Phản hồi bằng tiếng Việt.\n\nTHẾ GIỚI:\n${worldString}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        age: { type: Type.STRING },
                        gender: { type: Type.STRING, enum: ["nam", "nữ", "khác"] },
                        background: { type: Type.STRING },
                        abilities: { type: Type.STRING },
                        personality: { type: Type.STRING },
                        cheat: { type: Type.STRING },
                    },
                    required: ["name", "age", "gender", "background", "abilities", "personality", "cheat"],
                },
            },
        },
    });
    return JSON.parse(response.text);
}

/** Fetches a summary for a specific NPC from the AI based on history. */
export async function fetchNpcInfo(npcName: string): Promise<string> {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    const prompt = `[META] Dựa vào toàn bộ bối cảnh và lịch sử câu chuyện cho đến nay, hãy cung cấp một đoạn mô tả ngắn gọn (2-4 câu) về nhân vật NPC tên là "${npcName}". Tập trung vào vai trò, tính cách, và mối quan hệ của họ với người chơi. Chỉ trả lời bằng đoạn mô tả, không thêm bất kỳ lời dẫn nào.`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [...state.history, { role: 'user', parts: [{ text: prompt }] }],
    });
    return response.text;
}

/** Starts a new chat session with the AI. */
export function startNewChat(): Chat {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: { systemInstruction: getSystemInstruction() },
        history: [],
    });
}

/** Rebuilds a chat session from saved history. */
export function rebuildChatSession(): Chat {
    const ai = getAiInstance();
    if (!ai) throw new Error("AI client not initialized.");
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: { systemInstruction: getSystemInstruction() },
        history: state.history
    });
}