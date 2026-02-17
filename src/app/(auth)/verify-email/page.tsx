'use client'
import VerifyCard from "@/components/auth/verifyCard/VerifyCard";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

const VerifyEmailPage = () => {
    const [code, setCode] = useState('');
    const [status, setStatus] = useState<'input' | 'success' | 'error'>('input');
    const { verifyCode, isLoading, error, userEmail } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!code.trim()) {
            return;
        }

        try {
            await verifyCode(code);
            setStatus('success');
        } catch (err) {
            setStatus('error');
        }
    };

    return (
        <>
            <VerifyCard 
                status={status}
                code={code}
                setCode={setCode}
                onSubmit={handleSubmit}
                isLoading={isLoading}
                error={error}
                userEmail={userEmail}
            />
        </>
    )
}

export default VerifyEmailPage;