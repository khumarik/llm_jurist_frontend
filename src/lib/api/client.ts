import { API_BASE_URL } from "./endpoints";
import { getToken, saveToken, removeToken, getRefreshToken } from "@/utils/token.utils";

let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

// Функция обновления токена
async function refreshAccessToken(): Promise<string> {
    const refreshToken = getRefreshToken();
    
    if (!refreshToken) {
        removeToken();
        if (process.env.NODE_ENV === 'development') {
            console.warn('Refresh токен отсутствует, требуется повторная авторизация');
        }
        // Редирект на страницу логина
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
        throw {
            status_code: 401,
            detail: 'Сессия истекла. Пожалуйста, войдите снова.',
        };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: refreshToken }),
    });

    if (!response.ok) {
        removeToken();
        if (process.env.NODE_ENV === 'development') {
            console.warn('Не удалось обновить токен, требуется повторная авторизация');
        }
        // Редирект на страницу логина
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
        throw {
            status_code: response.status,
            detail: 'Сессия истекла. Пожалуйста, войдите снова.',
        };
    }

    const data = await response.json();
    
    if (data.access_token) {
        saveToken(data.access_token);
        return data.access_token;
    }

    removeToken();
    if (process.env.NODE_ENV === 'development') {
        console.error('Access токен отсутствует в ответе сервера');
    }
    if (typeof window !== 'undefined') {
        window.location.href = '/login';
    }
    throw {
        status_code: 500,
        detail: 'Ошибка обновления сессии. Пожалуйста, войдите снова.',
    };
}

async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getToken();
    
    const config: RequestInit = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...options.headers,
        },
    };

    try {
        
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        // Если получили 401 (Unauthorized) - пробуем обновить токен
        // Но только если это не запрос на логин или обновление токена
        if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
            // Если уже идет процесс refresh - ждем его завершения
            if (isRefreshing && refreshPromise) {
                const newToken = await refreshPromise;
                const retryConfig = {
                    ...config,
                    headers: {
                        ...config.headers,
                        'Authorization': `Bearer ${newToken}`,
                    },
                };
                const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, retryConfig);
                
                if (!retryResponse.ok) {
                    const errorData = await retryResponse.json().catch(() => ({
                        detail: 'Произошла ошибка при выполнении запроса'
                    }));
                    
                    // Если errorData это объект с ошибками полей, оборачиваем в detail
                    if (errorData && typeof errorData === 'object' && !('detail' in errorData) && !('message' in errorData)) {
                        throw {
                            status_code: retryResponse.status,
                            detail: errorData,
                        };
                    }
                    
                    throw {
                        status_code: retryResponse.status,
                        detail: errorData.detail || `Ошибка ${retryResponse.status}`,
                    };
                }
                
                return await retryResponse.json();
            }

            isRefreshing = true;
            refreshPromise = refreshAccessToken();

            try {
                const newToken = await refreshPromise;
                
                const retryConfig = {
                    ...config,
                    headers: {
                        ...config.headers,
                        'Authorization': `Bearer ${newToken}`,
                    },
                };
                const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, retryConfig);
                
                if (!retryResponse.ok) {
                    const errorData = await retryResponse.json().catch(() => ({
                        detail: 'Произошла ошибка при выполнении запроса'
                    }));
                    
                    // Если errorData это объект с ошибками полей, оборачиваем в detail
                    if (errorData && typeof errorData === 'object' && !('detail' in errorData) && !('message' in errorData)) {
                        throw {
                            status_code: retryResponse.status,
                            detail: errorData,
                        };
                    }
                    
                    throw {
                        status_code: retryResponse.status,
                        detail: errorData.detail || `Ошибка ${retryResponse.status}`,
                    };
                }
                
                return await retryResponse.json();
            } finally {
                isRefreshing = false;
                refreshPromise = null;
            }
        }
        
        if (!response.ok) {
            const responseText = await response.text();
            let errorData;
            
            try {
                // Пытаемся распарсить как JSON
                errorData = JSON.parse(responseText);
            } catch {
                // Если не JSON, то используем текст как есть
                errorData = { detail: responseText || 'Произошла ошибка при выполнении запроса' };
            }
            
            
            // Если errorData это объект с ошибками полей (например, {email: ["error"]}),
            // оборачиваем его в detail
            if (errorData && typeof errorData === 'object' && !('detail' in errorData) && !('message' in errorData)) {
                throw {
                    status_code: response.status,
                    detail: errorData,
                };
            }
            
            // Иначе используем стандартную структуру
            throw {
                status_code: response.status,
                detail: errorData.detail || errorData.message || errorData || `Ошибка ${response.status}`,
            };
        }

        return await response.json();
    } catch (error) {
        // Обработка ошибок сети (network errors)
        if (error instanceof TypeError) {
            throw {
                status_code: 0,
                detail: 'Ошибка подключения к серверу. Проверьте интернет-соединение.',
            };
        }
        
        // Пробрасываем другие ошибки как есть
        throw error;
    }
}

export default apiRequest;