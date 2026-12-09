import { request } from "./client";

// Submit a quiz attempt
export async function submitAttempt(regionId, quality) {
    return request("/quiz/attempt", {
        method: "POST",
        body: JSON.stringify({
            regionId,
            quality
        })
    });
}

// Retrieve current user's progress
export async function getUserProgress() {
    return request(`/user/progress?_t=${Date.now()}`, {
        method: "GET"
    });
}