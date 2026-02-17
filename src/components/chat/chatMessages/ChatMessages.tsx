'use client'
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Message } from '@/types/chat.types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatMessagesProps {
    messages: Message[];
    isLoading?: boolean;
    isEditorOpen?: boolean;
    onRegenerateMessage?: (messageId: number) => void;
    onOpenFile?: (url: string, name: string) => void;
}

const ChatMessages = ({ messages, isLoading = false, isEditorOpen = false, onRegenerateMessage, onOpenFile }: ChatMessagesProps) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const copyToClipboard = async (text: string, messageId: number) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(messageId);
            setTimeout(() => setCopiedId(null), 2000);
        } catch (err) {
            console.error('Ошибка при копировании:', err);
        }
    };

    const handleRegenerate = (messageId: number) => {
        if (onRegenerateMessage) {
            onRegenerateMessage(messageId);
        }
    };


    const isUserMessage = (message: Message) => message.role === 'user';

    return (
        <div className='w-full py-4 md:py-[2.5vw] space-y-2 md:space-y-4 relative z-20'>
            <div className={`mx-auto ${isEditorOpen ? 'max-w-3xl lg:w-[44vw]' : 'max-w-3xl lg:w-[42vw]'}`}>
                {messages.map((message) => (
                    <div 
                        key={message.id}
                        className={`flex ${isUserMessage(message) ? 'justify-end' : 'justify-start'} mb-2 md:mb-4`}
                    >
                        <div 
                            className={`max-w-[90%] p-2 md:p-[0.7vw] rounded-[16px] ${
                                isUserMessage(message) 
                                    ? 'bg-[#353535] text-[#FFFFFF99]' 
                                    : 'bg-transparent text-white'
                            }`}
                            style={{
                                boxShadow: isUserMessage(message) 
                                    ? '0px 0px 40px 0px rgba(255, 255, 255, 0.1)' 
                                    : 'none'
                            }}
                        >
                            <div className='text-sm md:text-base lg:text-[0.95vw] leading-relaxed'>
                                {isUserMessage(message) ? (
                                    <div className="whitespace-pre-wrap">{message.content}</div>
                                ) : (
                                    <ReactMarkdown 
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            p: ({node, ...props}) => <p className="my-1" {...props} />,
                                            h1: ({node, ...props}) => <h1 className="text-2xl font-bold my-2" {...props} />,
                                            h2: ({node, ...props}) => <h2 className="text-xl font-bold my-2" {...props} />,
                                            h3: ({node, ...props}) => <h3 className="text-lg font-bold my-2" {...props} />,
                                            ul: ({node, ...props}) => <ul className="list-disc list-inside my-1" {...props} />,
                                            ol: ({node, ...props}) => <ol className="list-decimal list-inside my-1" {...props} />,
                                            li: ({node, ...props}) => <li className="my-0.5" {...props} />,
                                            a: ({node, ...props}) => <a className="text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
                                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                            code: ({node, className, children, ...props}: any) => {
                                                const match = /language-(\w+)/.exec(className || '')
                                                return match ? (
                                                    <div className="bg-gray-800 rounded p-2 my-2 overflow-x-auto">
                                                        <code className={className} {...props}>
                                                            {children}
                                                        </code>
                                                    </div>
                                                ) : (
                                                    <code className="bg-gray-800 rounded px-1 py-0.5" {...props}>
                                                        {children}
                                                    </code>
                                                )
                                            }
                                        }}
                                    >
                                        {message.content}
                                    </ReactMarkdown>
                                )}
                                
                                {message.attachments && message.attachments.length > 0 && (
                                    <div className="mt-2 space-y-1">
                                        {message.attachments.map((att) => (
                                            <div 
                                                key={att.id} 
                                                className="flex items-center gap-2 p-2 bg-black/20 rounded text-sm cursor-pointer hover:bg-black/30 transition-colors"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    if (onOpenFile && (att.file_name.toLowerCase().endsWith('.doc') || att.file_name.toLowerCase().endsWith('.docx'))) {
                                                        onOpenFile(att.file_url, att.file_name);
                                                    } else {
                                                        window.open(att.file_url, '_blank');
                                                    }
                                                }}
                                            >
                                                <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                                </svg>
                                                <span className="hover:underline truncate max-w-[200px]">
                                                    {att.file_name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {!isUserMessage(message) && (
                                    <div className='flex flex-row gap-2 md:gap-3 lg:gap-[0.7vw] mt-2 md:mt-3 lg:mt-[0.7vw]'>
                                        <button 
                                            onClick={() => copyToClipboard(message.content, message.id)}
                                            className="hover:opacity-70 transition-opacity"
                                            title={copiedId === message.id ? 'Скопировано!' : 'Копировать'}
                                        >
                                            {copiedId === message.id ? (
                                                <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                            ) : (
                                                <Image src='/chatImages/copy.png' alt='copy' width={20} height={20} className="w-4 md:w-5 h-auto" />
                                            )}
                                        </button>
                                        <button 
                                            onClick={() => handleRegenerate(message.id)}
                                            className="hover:opacity-70 transition-opacity"
                                            title="Регенерировать"
                                        >
                                            <Image src='/chatImages/update&image.png' alt='regenerate' width={20} height={20} className="w-4 md:w-5 h-auto" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                
                {isLoading && (
                    <motion.div
                        className="flex justify-start mb-4 md:mb-6 lg:mb-[1.5vw]"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                    >
                        <div className="max-w-[90%]">
                            <div className="px-4 py-2 rounded-[15px] bg-transparent text-white flex items-center gap-2">
                                <div className="flex space-x-1">
                                    <motion.span className="w-2 h-2 bg-white rounded-full inline-block" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.7, ease: 'easeInOut' }} />
                                    <motion.span className="w-2 h-2 bg-white rounded-full inline-block" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.7, ease: 'easeInOut', delay: 0.1 }} />
                                    <motion.span className="w-2 h-2 bg-white rounded-full inline-block" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.7, ease: 'easeInOut', delay: 0.2 }} />
                                </div>
                                <span className="text-base text-white">Думаю...</span>
                            </div>
                        </div>
                    </motion.div>
                )}
                
                <div ref={messagesEndRef} />
            </div>
        </div>
    );
};

export default ChatMessages;

