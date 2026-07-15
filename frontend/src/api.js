const API_BASE = (import.meta.env.VITE_API_BASE || (import.meta.env.PROD ? "https://socially-approved-carousel12.onrender.com" : "")).replace(/\/$/, "");

export async function fetchVideos() {
    try {
        const url = API_BASE ? `${API_BASE}/videos` : "/videos";
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.success) return data.videos;
    } catch (e) {
        console.error("fetchVideos error", e);
    }
    return [];
}
