import React, { useEffect, useState } from "react";
import Carousel from "./Carousel";
import { fetchVideos } from "./api";

export default function App() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchVideos()
            .then((v) => {
                setVideos(v);
                if (!v.length) setError("No videos returned from API. Is the backend running on port 5000?");
            })
            .catch(() => setError("Failed to load videos from API."))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="app-root">
            <header className="page-header">
                <h1>Socially Approved</h1>
                <p>Real videos from real customers</p>
            </header>
            <main>
                {loading && <p className="loading-row">Loading videos…</p>}
                {error && <p className="loading-row error-row">{error}</p>}
                {!loading && !error && <Carousel videos={videos} />}
            </main>
        </div>
    );
}
