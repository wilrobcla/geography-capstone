import { request } from "./client";

export function register(username, email, password) {
    return request("/auth/register", {
        method: "POST",
        body: JSON.stringify({
            username,
            email,
            password
        })
    });
}

export function login(email, password) {
    return request("/auth/login", {
        method: "POST",
        body: JSON.stringify({
            email,
            password
        })
    });
}

export function logout() {
    return request("/auth/logout", {
        method: "POST"
    });
}

export function getCurrentUser() {
    return request("/auth/me");
}

export function startGuest() {
    return request("/auth/guest", {
        method: "POST"
    });
}