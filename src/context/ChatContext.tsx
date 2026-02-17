'use client'
import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import chatService from '@/services/chat.service';
import { Chat, ChatWithMessages, Message } from '@/types/chat.types';
import { handleApiError } from '@/utils/error.utils';

interface ChatContextType {
    chats: Chat[];
    currentChat: ChatWithMessages | null;
    isLoading: boolean;
    isSending: boolean;
    error: string | null;
    createNewChat: (title: string) => Promise<Chat | null>;
    loadChats: () => Promise<void>;
    selectChat: (chatId: number) => Promise<void>;
    deleteChat: (chatId: number) => Promise<void>;
    sendMessage: (content: string, files?: File[], chatId?: number) => Promise<void>;
    regenerateAiResponse: () => Promise<void>;
    parsePdf: (file: File) => Promise<string | null>;
    setCurrentChat: (chat: ChatWithMessages | null) => void;
    clearError: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
    const [chats, setChats] = useState<Chat[]>([]);
    const [currentChat, setCurrentChat] = useState<ChatWithMessages | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Загрузить список чатов
    const loadChats = useCallback(async () => {
        try {
            setIsLoading(true);
            const chatsList = await chatService.getChats();
            setChats(chatsList);
        } catch (err) {
            const errorMessage = handleApiError(err);
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Создать новый чат (локально, без запроса к API)
    const createNewChat = async (title: string): Promise<Chat | null> => {
        // Сбрасываем текущий чат, подготавливая интерфейс для нового диалога
        setCurrentChat(null);
        return null;
    };

    // Выбрать чат
    const selectChat = async (chatId: number) => {
        try {
            setIsLoading(true);
            const chat = await chatService.getChat(chatId);
            setCurrentChat(chat);
        } catch (err) {
            const errorMessage = handleApiError(err);
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    // Удалить чат
    const deleteChat = async (chatId: number) => {
        try {
            setIsLoading(true);
            await chatService.deleteChat(chatId);
            setChats(prev => prev.filter(chat => chat.id !== chatId));
            
            // Если удалили текущий чат, сбрасываем его
            if (currentChat?.id === chatId) {
                setCurrentChat(null);
            }
        } catch (err) {
            const errorMessage = handleApiError(err);
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    // Отправить сообщение
    const sendMessage = async (content: string, files?: File[], chatId?: number) => {
        let targetChatId = chatId || currentChat?.id;

        try {
            setIsSending(true);
            setError(null);

            // Если нет активного чата, создаем его
            if (!targetChatId) {
                // Генерируем название чата из первых слов сообщения (до 30 символов)
                let title = content.trim();
                if (title) {
                    title = title.split(' ').slice(0, 5).join(' ').substring(0, 30) + (title.length > 30 ? '...' : '');
                } else {
                    title = 'Новый чат';
                }
                
                if (process.env.NODE_ENV === 'development') {
                    console.log('Создаем новый чат автоматически с названием:', title);
                }

                const createdChat = await chatService.createChat(title);
                
                // Получаем ID созданного чата. 
                // Внимание: createChat возвращает { title: string }, поэтому нам нужно перезапросить список чатов
                // или изменить chatService.createChat чтобы он возвращал полный объект чата.
                // Сейчас chatService.createChat возвращает { title: string }, но API скорее всего возвращает объект чата.
                // Предположим, что нам нужно получить ID из списка чатов или ответа.
                
                // Перезагружаем список чатов чтобы найти новый чат
                const chatsList = await chatService.getChats();
                setChats(chatsList);
                
                // Берем первый чат (самый новый)
                const newChat = chatsList[0];
                
                if (!newChat) {
                    throw new Error('Не удалось создать чат');
                }
                
                targetChatId = newChat.id;
                
                // Загружаем этот чат как текущий
                const fullChat = await chatService.getChat(targetChatId);
                setCurrentChat(fullChat);
            }

            // Добавляем оптимистичное сообщение пользователя
            const tempUserMessage: Message = {
                id: Date.now(),
                content,
                role: 'user',
                sender: 0,
                sender_name: 'Вы',
                created_at: new Date().toISOString(),
                attachments: files ? files.map((f, index) => ({
                    id: Date.now() + index,
                    file_name: f.name,
                    file_path: '',
                    file_url: '',
                    file_size: f.size,
                    file_size_display: `${(f.size / 1024).toFixed(2)} KB`,
                    mime_type: f.type,
                    uploaded_at: new Date().toISOString(),
                    has_extracted_text: false
                })) : [],
            };
            
            setCurrentChat(prev => {
                if (!prev || prev.id !== targetChatId) return prev;
                return {
                    ...prev,
                    messages: [...(prev.messages || []), tempUserMessage]
                };
            });
            
            // Отправляем сообщение на сервер
            const sentMessage = await chatService.sendMessage(targetChatId, content, files);

            // Обновляем сообщение реальными данными от сервера (включая ID и URL файлов)
            setCurrentChat(prev => {
                if (!prev || prev.id !== targetChatId) return prev;
                return {
                    ...prev,
                    messages: prev.messages.map(m => m.id === tempUserMessage.id ? sentMessage : m)
                };
            });

            // Генерируем ответ ИИ
            try {
                await chatService.generateAiResponse(targetChatId);
            } catch (aiErr) {
                console.warn('Ошибка при генерации ответа ИИ:', aiErr);
                
                // Перезагружаем чат чтобы показать сообщение пользователя
                const updatedChat = await chatService.getChat(targetChatId);
                setCurrentChat(updatedChat);
                loadChats();
                return; // Выходим, чтобы не загружать чат повторно
            }

            // Перезагружаем текущий чат чтобы получить настоящие сообщения с сервера
            const updatedChat = await chatService.getChat(targetChatId);
            setCurrentChat(updatedChat);

            // Обновляем список чатов (для обновления last_message_at)
            loadChats();

        } catch (err) {
            const errorMessage = handleApiError(err);
            setError(errorMessage);
            
            // Удаляем оптимистичное сообщение при ошибке отправки
            // (только если чат уже существовал, если мы его только создали - он останется пустым)
            if (targetChatId) {
                 setCurrentChat(prev => {
                    if (!prev || prev.id !== targetChatId) return prev;
                    // Если это было первое сообщение в новом чате, возможно стоит удалить и сам чат?
                    // Пока просто удаляем сообщение из UI
                    return {
                        ...prev,
                        messages: prev.messages?.filter(m => m.content !== content) || []
                    };
                });
            }
        } finally {
            setIsSending(false);
        }
    };

    // Регенерация ответа ИИ
    const regenerateAiResponse = async () => {
        if (!currentChat?.id) {
            return;
        }

        try {
            setIsSending(true);
            setError(null);

            // Генерируем новый ответ ИИ
            await chatService.generateAiResponse(currentChat.id);

            // Перезагружаем чат чтобы получить новый ответ
            const updatedChat = await chatService.getChat(currentChat.id);
            setCurrentChat(updatedChat);

            // Обновляем список чатов
            loadChats();

        } catch (err) {
            console.warn('Ошибка при регенерации ответа ИИ:', err);
        } finally {
            setIsSending(false);
        }
    };

    // Парсинг PDF
    const parsePdf = async (file: File): Promise<string | null> => {
        try {
            setIsLoading(true);
            const result = await chatService.parsePdf(file);
            return result.text || null;
        } catch (err) {
            const errorMessage = handleApiError(err);
            setError(errorMessage);
            return null;
        } finally {
            setIsLoading(false);
        }
    };

    const clearError = () => setError(null);

    const value: ChatContextType = {
        chats,
        currentChat,
        isLoading,
        isSending,
        error,
        createNewChat,
        loadChats,
        selectChat,
        deleteChat,
        sendMessage,
        regenerateAiResponse,
        parsePdf,
        setCurrentChat,
        clearError,
    };

    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};

