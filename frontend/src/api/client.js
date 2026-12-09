const API_BASE_URL = (
    import.meta.env.VITE_API_URL ||
    "https://geography-capstone.onrender.com"
)
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

export async function request(path, options = {}) {
    const response = await fetch(
        `${API_BASE_URL}/api${path}`,
        {
            ...options,
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        }
    );

    const raw = await response.text();

    let data;

    try {
        data = raw ? JSON.parse(raw) : null;
    } catch {
        throw new Error(
            `Invalid API response (HTTP ${response.status})`
        );
    }

    if (!response.ok) {
        throw new Error(
            data?.error ||
            data?.message ||
            `Request failed (HTTP ${response.status})`
        );
    }

    return data;
}