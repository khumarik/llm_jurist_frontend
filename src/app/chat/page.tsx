'use client'
import ChatInput from "@/components/chat/chatInput/ChatInput";
import ChatSidebar from "@/components/chat/chatSidebar/ChatSidebar";
import ChatMessages from "@/components/chat/chatMessages/ChatMessages";
import DocumentEditor from "@/components/chat/documentEditor/DocumentEditor";
import { useState } from "react";
import { useChat } from "@/hooks/useChat";
import { Editor } from "@/components/chat/documentEditor/DocumentEditor";
import fileService from "@/services/file.service";

const ChatPage = () => {
    const { currentChat, sendMessage, createNewChat, isSending, regenerateAiResponse, error, clearError } = useChat();
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    
    const chatWidth = isEditorOpen ? 44 : 42;
    const chatWidthStyle = { width: `${chatWidth}vw` };

    const messages = currentChat?.messages || [];

    // Обработка файла
    const handleFileAttach = async (file: File) => {
        const fileName = file.name.toLowerCase();
        
        // Если редактор уже открыт - заменяем файл, иначе добавляем
        if (isEditorOpen && (fileName.endsWith('.doc') || fileName.endsWith('.docx'))) {
            setAttachedFiles([file]); // Заменяем на новый файл
        } else {
            setAttachedFiles(prev => [...prev, file]); // Добавляем к существующим
        }

        if (fileName.endsWith('.doc') || fileName.endsWith('.docx')) {
            setIsEditorOpen(true);
        }
    };

    const handleRemoveFile = (fileToRemove: File) => {
        const newFiles = attachedFiles.filter(f => f !== fileToRemove);
        setAttachedFiles(newFiles);
        if (newFiles.length === 0 && isEditorOpen) {
            setIsEditorOpen(false);
        }
    };

    const handleOpenFile = async (fileUrl: string, fileName: string) => {
        try {
            const response = await fetch(fileUrl);
            const blob = await response.blob();
            const file = new File([blob], fileName, { type: blob.type });
            handleFileAttach(file);
        } catch (error) {
            console.error("Error opening file:", error);
        }
    };

    const handleSendMessage = async (text: string, file?: File) => {
        const messageText = text.trim();
        const filesToSend = file ? [file, ...attachedFiles] : attachedFiles;

        if (!messageText && filesToSend.length === 0) {
            return;
        }

        await sendMessage(messageText, filesToSend.length > 0 ? filesToSend : undefined);

        // Очищаем прикрепленные файлы после отправки
        setAttachedFiles([]);
    };

    return (
        <div className="relative flex h-full">
            <ChatSidebar 
                onEditorOpen={(flag: boolean) => setIsEditorOpen(flag)}
                isEditorOpen={isEditorOpen}
            />

            <div className="flex-1 flex flex-row h-full gap-0">
                {/* Область чата */}
                <div className={`flex flex-col h-full transition-all duration-300 ${isEditorOpen ? 'w-[calc(50%)]' : 'w-full'}`}>

                    {currentChat ? (
                        <>
                        
                        {/* Если нет сообщений - показываем инпут по центру */}
                        {messages.length === 0 ? (
                            <div className="flex-1 flex items-center pb-[4vw]">
                                <div className="w-full">
                                    <div className="mx-auto" style={chatWidthStyle}>
                                        {error && (
                                            <div className="mb-3 p-3 bg-yellow-900/30 border border-yellow-600/50 rounded-lg text-yellow-200 text-sm flex items-start gap-2">
                                                <span>{error}</span>
                                                <button 
                                                    onClick={clearError}
                                                    className="ml-auto text-yellow-400 hover:text-yellow-300"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        )}

                                        
                                        <ChatInput 
                                            onSendMessage={handleSendMessage}
                                            onFileAttach={handleFileAttach}
                                            disabled={isSending}
                                            attachedFiles={attachedFiles}
                                            onRemoveFile={handleRemoveFile}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Если есть сообщения - показываем переписку + инпут внизу */
                            <div className="flex-1 flex flex-col overflow-hidden relative">
                                {isEditorOpen && (
                                    <div className="absolute top-0 left-0 w-full h-24 md:h-32 lg:h-[8vw] bg-gradient-to-b from-black via-black/80 to-transparent z-30 pointer-events-none" />
                                )}
                                <div 
                                    className="flex-1 overflow-y-auto"
                                    style={{
                                        scrollbarWidth: 'none',
                                        msOverflowStyle: 'none',
                                    }}
                                >
                                    <style jsx>{`
                                        div::-webkit-scrollbar {
                                            display: none;
                                        }
                                    `}</style>
                                            <ChatMessages 
                                                messages={messages} 
                                                isLoading={isSending} 
                                                isEditorOpen={isEditorOpen}
                                                onRegenerateMessage={regenerateAiResponse}
                                                onOpenFile={handleOpenFile}
                                            />
                                </div>
                                <div className="flex-shrink-0 w-full pb-[1.5vw]">
                                    <div className="mx-auto" style={chatWidthStyle}>

                                        
                                        <ChatInput 
                                            onSendMessage={handleSendMessage}
                                            onFileAttach={handleFileAttach}
                                            disabled={isSending}
                                            attachedFiles={attachedFiles}
                                            onRemoveFile={handleRemoveFile}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex-1 flex w-full items-center justify-center">
                        <div style={chatWidthStyle}>
                            


                            <ChatInput
                                onSendMessage={handleSendMessage}
                                onFileAttach={handleFileAttach}
                                disabled={isSending}
                                attachedFiles={attachedFiles}
                                onRemoveFile={handleRemoveFile}
                            />
                        </div>
                    </div>
                )}
                </div>

                {/* Область редактора */}
                {isEditorOpen && (
                    <div className="flex flex-col gap-[1vw] bg-[#262626] w-[calc(50%)] h-full px-[1vw] pt-[2.5vw] pb-[1vw] animate-slideInRight">
                        <Editor />
                        <DocumentEditor 
                            key={attachedFiles[0]?.name + attachedFiles[0]?.lastModified}
                            file={attachedFiles[0] || null}
                            onClose={() => {
                                setIsEditorOpen(false);
                                setAttachedFiles([]);
                            }}
                            onFileSelect={handleFileAttach}
                        />
                    </div>
                )}
            </div>


        </div>
    )
}

export default ChatPage;