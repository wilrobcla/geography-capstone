import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import * as authApi from "../api/auth";

const AuthContext = createContext(null);

// Prevent duplicate initialization requests in React StrictMode
let initializationRequest = null;

function initializeSession() {
    if (!initializationRequest) {
        initializationRequest = authApi.startGuest()
            .finally(() => {
                initializationRequest = null;
            });
    }

    return initializationRequest;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Restore existing session or create guest session
    useEffect(() => {
        let active = true;

        initializeSession()
            .then(data => {
                if (active) {
                    setUser(data.user);
                }
            })
            .catch(err => {
                if (active) {
                    console.error("Session initialization failed:", err);
                    setError(err.message);
                    setUser(null);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    async function signIn(email, password) {
        const data = await authApi.login(email, password);
        setUser(data.user);
        return data.user;
    }

    async function signUp(username, email, password) {
        const data = await authApi.register(
            username,
            email,
            password
        );

        setUser(data.user);
        return data.user;
    }

    async function signOut() {
        await authApi.logout();
        setUser(null);

        // Create a new guest session after logging out
        const data = await authApi.startGuest();
        setUser(data.user);
    }

    const hasSession = user !== null;
    const isGuest = user?.isGuest === true;
    const isRegistered = user?.isGuest === false;

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                error,
                hasSession,
                isGuest,
                isRegistered,
                signIn,
                signUp,
                signOut
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}