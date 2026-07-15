const API_BASE = import.meta.env.VITE_API_BASE || "https://socially-approved-carousel12.onrender.com/";

export async function fetchVideos() {
    try {
        const res = await fetch(`${API_BASE}/videos`);
        const data = await res.json();
        if (data && data.success) return data.videos;
    } catch (e) {
        console.error("fetchVideos error", e);
    }
    return [];
}
