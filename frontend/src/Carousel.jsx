import React, { useCallback, useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || ((typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname)) ? window.location.origin : "http://localhost:5000");
const SLIDE_W = 300;
const FALLBACK_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export default function Carousel({ videos = [] }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [likes, setLikes] = useState({});
    const [likedByUser, setLikedByUser] = useState({});
    const [shares, setShares] = useState({});
    const [comments, setComments] = useState({});
    const [muted, setMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [showIcon, setShowIcon] = useState(false);
    const [loadingIndex, setLoadingIndex] = useState(null);
    const [commentOpen, setCommentOpen] = useState(false);
    const [commentDraft, setCommentDraft] = useState("");
    const [videoSrcMap, setVideoSrcMap] = useState({});
    const [loadedVideoIds, setLoadedVideoIds] = useState({});
    const [cartQty, setCartQty] = useState(1);

    const outerRef = useRef(null);
    const trackRef = useRef(null);
    const videoRefs = useRef(new Map());
    const scrollTimer = useRef(null);
    const iconTimerRef = useRef(null);
    const mutedRef = useRef(muted);

    mutedRef.current = muted;

    useEffect(() => {
        setLikes(videos.reduce((acc, v) => ({ ...acc, [v.id]: v.likes || 0 }), {}));
        setShares(videos.reduce((acc, v) => ({ ...acc, [v.id]: v.shares || 0 }), {}));
        setComments(videos.reduce((acc, v) => ({
            ...acc,
            [v.id]: Array.isArray(v.comments) ? v.comments : [],
        }), {}));
        setLikedByUser({});
        setVideoSrcMap({});
        setLoadedVideoIds({});
    }, [videos]);

    const scrollToIndex = useCallback((index, smooth = true) => {
        const track = trackRef.current;
        if (!track) return;
        const slide = track.querySelector(`.cc-slide[data-index="${index}"]`);
        if (!slide) return;
        const left = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
        track.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "instant" });
    }, []);

    const pauseAllVideos = useCallback(() => {
        videoRefs.current.forEach((video) => {
            try {
                video.pause();
            } catch (err) {
                console.warn("Unable to pause video", err);
            }
        });
        setIsPlaying(false);
    }, []);

    const detectCenterSlide = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        const center = track.scrollLeft + track.clientWidth / 2;
        const slides = track.querySelectorAll(".cc-slide");
        let closest = 0;
        let minDist = Infinity;
        slides.forEach((slide) => {
            const idx = Number(slide.dataset.index);
            const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
            const dist = Math.abs(center - slideCenter);
            if (dist < minDist) {
                minDist = dist;
                closest = idx;
            }
        });
        setActiveIndex((prev) => {
            if (prev !== closest) {
                pauseAllVideos();
                return closest;
            }
            return prev;
        });
    }, [pauseAllVideos]);

    const bindVideoRef = useCallback((idx, el) => {
        if (!el) {
            videoRefs.current.delete(idx);
            return;
        }
        videoRefs.current.set(idx, el);
        el.muted = mutedRef.current;
    }, []);

    const handleVideoError = useCallback((videoId) => {
        setVideoSrcMap((prev) => {
            if (prev[videoId] === FALLBACK_VIDEO) return prev;
            return { ...prev, [videoId]: FALLBACK_VIDEO };
        });
        const idx = videos.findIndex((video) => video.id === videoId);
        if (idx >= 0) {
            setTimeout(() => {
                const videoEl = videoRefs.current.get(idx);
                if (videoEl) {
                    videoEl.src = FALLBACK_VIDEO;
                    videoEl.load();
                    videoEl.play().catch((err) => console.warn("Fallback play failed", err));
                }
            }, 50);
        }
    }, [videos]);

    useEffect(() => {
        if (!modalOpen || !trackRef.current) return;
        const track = trackRef.current;
        const onScroll = () => {
            clearTimeout(scrollTimer.current);
            scrollTimer.current = setTimeout(detectCenterSlide, 80);
        };
        track.addEventListener("scroll", onScroll, { passive: true });

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const idx = Number(entry.target.dataset.index);
                    if (!Number.isFinite(idx)) return;
                    if (entry.isIntersecting && Math.abs(idx - activeIndex) <= 2) {
                        const video = videos[idx];
                        if (video) {
                            setLoadedVideoIds((prev) => ({ ...prev, [video.id]: true }));
                        }
                    }
                });
            },
            { root: track, threshold: 0.4 }
        );
        track.querySelectorAll(".cc-slide").forEach((slide) => observer.observe(slide));

        return () => {
            track.removeEventListener("scroll", onScroll);
            clearTimeout(scrollTimer.current);
            observer.disconnect();
        };
    }, [modalOpen, detectCenterSlide, videos, activeIndex]);

    useEffect(() => {
        setProgress(0);
        const activeId = videos[activeIndex]?.id;
        if (!activeId) return;
        setLoadedVideoIds((prev) => ({
            ...prev,
            [activeId]: true,
            [videos[activeIndex - 1]?.id]: true,
            [videos[activeIndex + 1]?.id]: true,
        }));
    }, [activeIndex, videos]);

    useEffect(() => {
        const activeVideo = videoRefs.current.get(activeIndex);
        if (activeVideo) {
            activeVideo.muted = muted;
        }
    }, [muted, activeIndex]);

    useEffect(() => {
        if (!modalOpen) return;
        pauseAllVideos();
        const activeVideo = videoRefs.current.get(activeIndex);
        if (activeVideo) {
            activeVideo.muted = muted;
            activeVideo.play()
                .then(() => setIsPlaying(true))
                .catch((err) => {
                    console.warn("Playback failed", err);
                    setIsPlaying(false);
                });
        }
    }, [modalOpen, activeIndex, muted, pauseAllVideos]);

    useEffect(() => {
        document.body.style.overflow = modalOpen ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [modalOpen]);

    function openModal(index) {
        pauseAllVideos();
        setActiveIndex(index);
        setModalOpen(true);
        setCommentOpen(false);
        setCartQty(1);
        setProgress(0);
        requestAnimationFrame(() => {
            scrollToIndex(index, false);
            requestAnimationFrame(() => scrollToIndex(index, false));
        });
    }

    function closeModal() {
        pauseAllVideos();
        setModalOpen(false);
        setCommentOpen(false);
    }

    function scrollOuter(direction) {
        outerRef.current?.scrollBy({ left: direction * 320, behavior: "smooth" });
    }

    function navigateInner(direction) {
        pauseAllVideos();
        const next = Math.max(0, Math.min(videos.length - 1, activeIndex + direction));
        setActiveIndex(next);
        scrollToIndex(next);
    }

    function handleLike(videoId) {
        fetch(`${API_BASE}/like`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ videoId }),
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    setLikes((prev) => ({ ...prev, [videoId]: data.likes }));
                    setLikedByUser((prev) => ({ ...prev, [videoId]: data.liked }));
                }
            })
            .catch((err) => console.error("Like error", err));
    }

    function handleShare(videoId) {
        const url = `${window.location.origin}${window.location.pathname}?video=${videoId}`;
        navigator.clipboard?.writeText(url).catch(() => { });
        fetch(`${API_BASE}/share`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ videoId, platform: "copy_link" }),
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.success) setShares((prev) => ({ ...prev, [videoId]: data.shares }));
            })
            .catch((err) => console.error("Share error", err));
    }

    function handleComment(videoId) {
        const text = commentDraft.trim();
        if (!text) return;
        fetch(`${API_BASE}/comment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ videoId, author: "You", text }),
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    setComments((prev) => ({
                        ...prev,
                        [videoId]: [...(prev[videoId] || []), data.comment],
                    }));
                    setCommentDraft("");
                }
            })
            .catch((err) => console.error("Comment error", err));
    }

    function toggleMute(e) {
        e.stopPropagation();
        setMuted((prev) => {
            const nextMuted = !prev;
            const activeVideo = videoRefs.current.get(activeIndex);
            if (activeVideo) activeVideo.muted = nextMuted;
            return nextMuted;
        });
    }

    function triggerPlaybackIcon() {
        setShowIcon(true);
        window.clearTimeout(iconTimerRef.current);
        iconTimerRef.current = window.setTimeout(() => setShowIcon(false), 1000);
    }

    function pauseOtherVideos(activeVideo) {
        videoRefs.current.forEach((video) => {
            if (video !== activeVideo) {
                try {
                    video.pause();
                } catch (err) {
                    console.warn("Unable to pause other video", err);
                }
            }
        });
    }

    function togglePlay() {
        const activeVideo = videoRefs.current.get(activeIndex);
        if (!activeVideo) return;
        triggerPlaybackIcon();
        if (activeVideo.paused || activeVideo.ended) {
            pauseOtherVideos(activeVideo);
            activeVideo.play()
                .then(() => setIsPlaying(true))
                .catch((err) => {
                    console.warn("Play failed", err);
                    setIsPlaying(false);
                });
        } else {
            activeVideo.pause();
            setIsPlaying(false);
        }
    }

    function slideClass(idx) {
        if (idx === activeIndex) return "cc-slide is-active";
        if (idx < activeIndex) return "cc-slide is-side is-left";
        return "cc-slide is-side is-right";
    }

    const shouldRenderVideo = (idx) => idx === activeIndex;

    function isActivePlaying(idx) {
        return idx === activeIndex && isPlaying;
    }

    return (
        <div className="carousel-root">
            <section className="outer-slider-wrap">
                <h2 className="section-heading">Socially Approved Videos</h2>
                <p className="section-meta">{videos.length} videos · tap any card to open the player</p>
                <button className="scroll-btn scroll-prev" onClick={() => scrollOuter(-1)} aria-label="Scroll left">&#10094;</button>
                <div className="outer-slider" ref={outerRef}>
                    {videos.map((video, index) => (
                        <button key={video.id} className="video-card outer-card" onClick={() => openModal(index)}>
                            <div className="outer-thumb">
                                <img src={video.thumbnail} alt={video.title} loading="lazy" decoding="async" />
                                <div className="play-badge">▶</div>
                                <div className="card-title">{video.title}</div>
                            </div>
                            <div className="outer-info">
                                <p className="outer-author">{video.author}</p>
                                <p className="outer-stats">❤ {likes[video.id] ?? video.likes ?? 0}</p>
                            </div>
                        </button>
                    ))}
                </div>
                <button className="scroll-btn scroll-next" onClick={() => scrollOuter(1)} aria-label="Scroll right">&#10095;</button>
            </section>

            {modalOpen && (
                <div className="cc-modal" role="dialog" aria-modal="true">
                    <div className="cc-backdrop" onClick={closeModal} />
                    <button className="cc-close" onClick={closeModal} aria-label="Close">✕</button>

                    <button className="cc-nav cc-prev" onClick={() => navigateInner(-1)} aria-label="Previous">&#10094;</button>

                    <div className="cc-track" ref={trackRef}>
                        {videos.map((video, idx) => {
                            const isActive = idx === activeIndex;
                            return (
                                <div
                                    key={video.id}
                                    className={slideClass(idx)}
                                    data-index={idx}
                                    style={{ "--slide-w": `${SLIDE_W}px` }}
                                    onClick={() => !isActive && scrollToIndex(idx)}
                                >
                                    <div className="cc-media">
                                        {shouldRenderVideo(idx) ? (
                                            <>
                                                <video
                                                    ref={(el) => bindVideoRef(idx, el)}
                                                    key={`${video.id}-${idx}`}
                                                    className="cc-video"
                                                    poster={video.thumbnail}
                                                    src={videoSrcMap[video.id] || video.url}
                                                    playsInline
                                                    autoPlay={isActive}
                                                    muted={muted}
                                                    loop
                                                    preload={isActive ? "auto" : "metadata"}
                                                    controls={false}
                                                    onClick={() => isActive && togglePlay()}
                                                    onError={() => handleVideoError(video.id)}
                                                    onTimeUpdate={() => {
                                                        if (!isActive) return;
                                                        const v = videoRefs.current.get(activeIndex);
                                                        if (v?.duration) setProgress((v.currentTime / v.duration) * 100);
                                                    }}
                                                    onWaiting={() => isActive && setLoadingIndex(idx)}
                                                    onPlaying={() => {
                                                        if (isActive) {
                                                            setLoadingIndex(null);
                                                            setIsPlaying(true);
                                                        }
                                                    }}
                                                    onPause={() => isActive && setIsPlaying(false)}
                                                    onPlay={() => isActive && setIsPlaying(true)}
                                                    onCanPlay={() => isActive && setLoadingIndex(null)}
                                                />
                                                {isActive && loadingIndex === idx && (
                                                    <div className="spinner"><div className="ring" /></div>
                                                )}
                                                {isActive && showIcon && (
                                                    <div className="cc-play-icon-overlay" aria-hidden="true">
                                                        {isPlaying ? "⏸" : "▶"}
                                                    </div>
                                                )}
                                                {/* {isActive && (
                                                    <button className="cc-play-toggle" onClick={(e) => { e.stopPropagation(); togglePlay(); }} aria-label="Play or pause">
                                                        {isPlaying ? "⏸" : "▶"}
                                                    </button>
                                                )} */}
                                                <div className="cc-progress">
                                                    <div className="cc-progress-fill" style={{ width: `${progress}%` }} />
                                                </div>
                                                <button className="cc-mute" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
                                                    {muted ? "🔇" : "🔊"}
                                                </button>

                                                <div className="cc-rail">
                                                    <button
                                                        className={`cc-rail-btn ${likedByUser[video.id] ? "liked" : ""}`}
                                                        onClick={() => handleLike(video.id)}
                                                    >
                                                        <span>♡</span>
                                                        <small>Like</small>
                                                    </button>
                                                    <button className="cc-rail-btn" onClick={() => handleShare(video.id)}>
                                                        <span>➤</span>
                                                        <small>Share</small>
                                                    </button>
                                                    <button className="cc-rail-btn" onClick={() => setCommentOpen(true)}>
                                                        <span>💬</span>
                                                        <small>Comment</small>
                                                    </button>
                                                    <button className="cc-rail-btn cart">
                                                        <span>🛒</span>
                                                        <small>{cartQty}</small>
                                                    </button>
                                                </div>

                                                <div className="cc-product">
                                                    <div className="cc-product-inner">
                                                        <div className="cc-product-thumb">
                                                            <img src={video.thumbnail} alt={video.title} />
                                                            <span className="cc-badge">44% OFF</span>
                                                        </div>
                                                        <div className="cc-product-info">
                                                            <div className="cc-product-title">{video.title}</div>
                                                            <div className="cc-product-price">
                                                                Rs. 2,199.00
                                                                <span>Rs. 3,990.00</span>
                                                            </div>
                                                        </div>
                                                        <button className="cc-view-more">View More ↗</button>
                                                        <div className="cc-qty">
                                                            <span>🛒</span>
                                                            <button onClick={(e) => { e.stopPropagation(); setCartQty((q) => Math.max(1, q - 1)); }}>−</button>
                                                            <span>{cartQty}</span>
                                                            <button onClick={(e) => { e.stopPropagation(); setCartQty((q) => q + 1); }}>+</button>
                                                        </div>
                                                    </div>
                                                    <button className="cc-checkout">Checkout Now →</button>
                                                </div>

                                                {commentOpen && (
                                                    <div className="cc-comments">
                                                        <div className="comment-header">
                                                            <span>Comments</span>
                                                            <button className="icon-btn" onClick={() => setCommentOpen(false)}>✕</button>
                                                        </div>
                                                        <div className="comment-list">
                                                            {(comments[video.id] || []).map((c) => (
                                                                <p key={c.id}><strong>{c.author}:</strong> {c.text}</p>
                                                            ))}
                                                        </div>
                                                        <div className="comment-input-row">
                                                            <input
                                                                type="text"
                                                                placeholder="Add a comment..."
                                                                value={commentDraft}
                                                                onChange={(e) => setCommentDraft(e.target.value)}
                                                                onKeyDown={(e) => e.key === "Enter" && handleComment(video.id)}
                                                            />
                                                            <button onClick={() => handleComment(video.id)}>Post</button>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <img className="cc-poster" src={video.thumbnail} alt={video.title} />
                                                <div className="cc-side-dim" />
                                                <div className="cc-side-play">▶</div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <button className="cc-nav cc-next" onClick={() => navigateInner(1)} aria-label="Next">&#10095;</button>
                </div>
            )}
        </div>
    );
}
