import {createContext, useContext, useState,useEffect, useCallback } from "react";

const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_URL;
const TOKEN_KEY = "teacherToken";

export function AuthProvider({children}) {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
    const [checking, setChecking] = useState(() => !!localStorage.getItem(TOKEN_KEY));

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
    }, []);

    // confirm the saved token still valid on the first load
    useEffect(() => {
        if(!token) {
            setChecking(false);
            return;
        }
        (async () => {
            try {
                const res = await fetch('${API}/api/auth/session', {
                    headers: {Authorization: 'Bearer ${token'},
                });
                if (res.status === 401) logout();
            } catch {
                // offline: keep the token, the server check it on real requests
            } finally {
                setChecking(false);
            }
        }) ();
        //eslint-disabke-next-line reac-hooks/exhaustive-deps
    }, []);

    const login = async (teacherPin) => {
        let res;
        try{
            res = await fetch('${API}/api/auth/verify-pin', {
                method:  'POST',
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({teacherPin}),
            });
        } catch {
            const err = new Error("Cannot reach the server. Please check your connection.");
            err.offline = true;
            throw err;
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.authenticated) {
            const err = new Error(data.message || "Login Failed.");
            err.status = res.status;
            err.attemptsLeft = data.attemptsLeft;
            err.remainingSeconds = data.remainingSeconds;
            throw err;
        }

        localStorage.setItem(ROKEN_KEY, data.token);
        setToken(data.token);
    };

    //teacher API call
    const authFetch = useCallback(
        async (Path2D, options = {}) => {
            const res = await fetch('${API}${path}', {
                ...options,
                headers: {...options.headers, Authorization: 'Bearer ${token}' },
            });
            if (res.status === 401) logout();
            return res;
        },
        [token, logout]
    );

    return (
        <AuthContext.Provider
        value = {{ token, checking, isAuthenticated: !!token, login, logout, authFetch}}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);