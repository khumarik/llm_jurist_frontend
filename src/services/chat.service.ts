import apiRequest from "@/lib/api/client";
import { Chat, ChatWithMessages, Message, ParsePdfResponse, SendMessageResponse } from "@/types/chat.types";
import { getToken } from "@/utils/token.utils";

const chatService = {
    // Получить список всех чатов
    getChats: async (): Promise<Chat[]> => {
        const response = await apiRequest<Chat[]>('/api/chat/', {
            method: 'GET',
        });
        return response;
    },

    // Создать новый чат
    createChat: async (title: string): Promise<{ title: string }> => {
        if (process.env.NODE_ENV === 'development') {
            console.log('chatService.createChat вызван с title:', title);
            console.log('Отправляем на сервер:', JSON.stringify({ title }));
        }
        
        const response = await apiRequest<{ title: string }>('/api/chat/', {
            method: 'POST',
            body: JSON.stringify({ title }),
        });
        
        if (process.env.NODE_ENV === 'development') {
            console.log('chatService.createChat получил ответ:', response);
        }
        
        return response;
    },

    // Получить конкретный чат с сообщениями
    getChat: async (chatId: number): Promise<ChatWithMessages> => {
        const response = await apiRequest<ChatWithMessages>(`/api/chat/${chatId}/`, {
            method: 'GET',
        });
        return response;
    },

    // Удалить чат
    deleteChat: async (chatId: number): Promise<void> => {
        const token = getToken();
        const response = await fetch(`/api/chat/${chatId}/`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
            },
        });

        if (!response.ok && response.status !== 204) {
            const errorData = await response.json().catch(() => ({
                detail: 'Ошибка удаления чата'
            }));
            throw {
                status_code: response.status,
                detail: errorData.detail || `Ошибка ${response.status}`,
            };
        }
        // 204 No Content - успешное удаление
    },

    // Обновить название чата
    updateChat: async (chatId: number, title: string): Promise<Chat> => {
        const response = await apiRequest<Chat>(`/api/chat/${chatId}/`, {
            method: 'PATCH',
            body: JSON.stringify({ title }),
        });
        return response;
    },

    // Получить сообщения чата
    getChatMessages: async (chatId: number): Promise<Message[]> => {
        const response = await apiRequest<Message[]>(`/api/chat/${chatId}/messages/`, {
            method: 'GET',
        });
        return response;
    },

    // Отправить сообщение в чат (с возможностью прикрепления файлов)
    sendMessage: async (chatId: number, content: string, files?: File[]): Promise<SendMessageResponse> => {
        const token = getToken();
        const hasFiles = files && files.length > 0;
        
        let response: Response;
        
        if (hasFiles) {
            // Если есть файлы - используем FormData
            const formData = new FormData();
            formData.append('content', content);
            files.forEach(file => {
                formData.append('files', file);
            });

            response = await fetch(`/api/chat/${chatId}/send_message/`, {
                method: 'POST',
                headers: {
                    ...(token && { 'Authorization': `Bearer ${token}` }),
                },
                body: formData,
            });
        } else {
            // Если нет файлов - используем JSON
            response = await fetch(`/api/chat/${chatId}/send_message/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` }),
                },
                body: JSON.stringify({ content }),
            });
        }

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { detail: errorText || 'Ошибка отправки сообщения' };
            }
            throw {
                status_code: response.status,
                detail: errorData.detail || `Ошибка ${response.status}`,
            };
        }

        return await response.json();
    },

    // Генерировать ответ ИИ
    generateAiResponse: async (chatId: number): Promise<Message> => {
        const response = await apiRequest<Message>(`/api/chat/${chatId}/messages/ai-response/`, {
            method: 'POST',
            body: JSON.stringify({}),
        });
        
        return response;
    },

    // Парсинг PDF файла
    parsePdf: async (file: File, lang?: string): Promise<ParsePdfResponse> => {
        const token = getToken();
        const formData = new FormData();
        formData.append('file', file);
        if (lang) {
            formData.append('lang', lang);
        }

        const response = await fetch('/api/parse/pdf/', {
            method: 'POST',
            headers: {
                ...(token && { 'Authorization': `Bearer ${token}` }),
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({
                detail: 'Ошибка парсинга PDF'
            }));
            throw {
                status_code: response.status,
                detail: errorData.detail || `Ошибка ${response.status}`,
            };
        }

        return await response.json();
    },
};

export default chatService;
