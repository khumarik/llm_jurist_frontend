// Типы для чата

// Вложение к сообщению
export interface Attachment {
    id: number;
    file_name: string;
    file_path: string;
    file_url: string;
    file_size: number;
    file_size_display: string;
    mime_type: string;
    uploaded_at: string;
    has_extracted_text: boolean;
}

// Сообщение в чате
export interface Message {
    id: number;
    content: string;
    role: 'user' | 'assistant';
    sender: number;
    sender_name: string;
    created_at: string;
    attachments: Attachment[];
}

// Чат (список)
export interface Chat {
    id: number;
    title: string;
    owner: number;
    owner_name: string;
    created_at: string;
    updated_at: string;
    last_message_at: string | null;
    messages_count: number;
}

// Чат с сообщениями (детальный)
export interface ChatWithMessages extends Chat {
    messages: Message[];
}

// Запрос на создание чата
export interface CreateChatRequest {
    title: string;
}

// Запрос на отправку сообщения
export interface SendMessageRequest {
    content: string;
    files?: File[];
}

// Ответ после отправки сообщения (теперь возвращает полный объект сообщения)
export type SendMessageResponse = Message;

// Запрос на создание сообщения через /messages/
export interface CreateMessageRequest {
    content: string;
    role: 'user' | 'assistant';
}

export interface ParsePdfResponse {
    text?: string;
    metadata?: {
        pages?: number;
        size?: number;
        parse_duration?: number;
    };
}

