import {
    submitAttempt,
    getUserProgress
} from "./api/progress";

export async function loadUserProgress() {
    try {
        const data = await getUserProgress();

        if (Array.isArray(data)) {
            return data.reduce((acc, row) => {
                acc[row.region_id] = row;
                return acc;
            }, {});
        }

        return data;

    } catch (error) {
        console.error("Failed to load progress:", error);
        return null;
    }
}

export async function saveQuizAttempt(userId, regionId, quality) {
    try {
        // userId is retained for compatibility with older callers.
        // The backend now identifies the user through their session.
        return await submitAttempt(regionId, quality);

    } catch (error) {
        console.error("Error submitting quiz attempt:", error);
        return null;
    }
}