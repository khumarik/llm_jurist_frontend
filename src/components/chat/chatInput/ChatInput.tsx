'use client'
import Image from 'next/image'
import { useState, KeyboardEvent } from 'react'

interface ChatInputProps {
    onSendMessage: (message: string, file?: File) => void;
    onFileAttach?: (file: File) => void;
    disabled?: boolean;
    attachedFiles?: File[];
    onRemoveFile?: (file: File) => void;
}

const ChatInput = ({ onSendMessage, onFileAttach, disabled = false, attachedFiles = [], onRemoveFile }: ChatInputProps) => {
    const [input, setInput] = useState('');

    const handleSend = () => {
        if (disabled) return;
        if (input.trim() || attachedFiles.length > 0) {
            onSendMessage(input.trim(), undefined);
            setInput('');
        }
    };

    const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div 
            className={`flex flex-col bg-[#353535] rounded-[30px] w-full h-fit p-3 md:p-4 lg:p-[1.2vw] gap-3 md:gap-4 lg:gap-[1.2vw] ${disabled ? 'opacity-70' : ''}`}
            style={{
                boxShadow: '0px 0px 35.4px 0px rgba(255, 255, 255, 0.2)'
            }}
        >
            <div className='flex flex-row gap-2 md:gap-3 lg:gap-[0.7vw] w-full h-fit items-center'>
                <label className={`${disabled ? 'cursor-not-allowed' : 'hover:cursor-pointer'}`}>
                    <Image
                        src='/chatImages/add file.svg'
                        alt='attach'
                        width={25}
                        height={25}
                        className="w-5 md:w-6 h-auto"
                    />

                    <input
                        type='file'
                        accept='.doc,.docx,.pdf'
                        className='hidden'
                        disabled={disabled}
                        onChange={(e) => {
                            const selectedFile = e.target.files?.[0];
                            if (selectedFile) {
                                if (onFileAttach) {
                                    onFileAttach(selectedFile);
                                }
                                // Reset input value to allow selecting the same file again
                                e.target.value = '';
                            }
                        }}
                    />
                </label>

                <input
                    type='text'
                    placeholder={disabled ? 'Отправка...' : 'Введите ваш запрос'}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={disabled}
                    className='flex-grow bg-transparent text-white outline-none text-xs md:text-sm lg:text-[14px] placeholder:text-gray-400 disabled:cursor-not-allowed'
                />

                <button
                    onClick={handleSend}
                    disabled={disabled || (!input.trim() && attachedFiles.length === 0)}
                    className={`transition-opacity ${disabled || (!input.trim() && attachedFiles.length === 0) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80 hover:cursor-pointer'}`}
                >
                    {disabled ? (
                        <div className="w-5 md:w-6 h-5 md:h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                    <Image
                        src='/chatImages/send.svg'
                        alt='send'
                        width={25}
                        height={25}
                            className="w-5 md:w-6 h-auto"
                    />
                    )}
                </button>
            </div>

            {attachedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {attachedFiles.map((file, index) => (
                        <div key={`${file.name}-${index}`} className='flex flex-row items-center gap-2 w-fit h-fit px-3 py-2 rounded-[8px] text-xs md:text-sm bg-[#444] text-white'>
                            <span className="truncate max-w-[200px]">{file.name}</span>
                            <button 
                                onClick={() => onRemoveFile && onRemoveFile(file)}
                                className="text-white ml-1 hover:text-red-400"
                                disabled={disabled}
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default ChatInput;