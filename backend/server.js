/**
 * Socially Approved Carousel - Backend
 * Simple Express server with a dummy JSON "database" (data/videos.json)
 *
 * Endpoints:
 *   GET  /videos          -> list of all videos + metadata
 *   GET  /videos/:id      -> a single video
 *   POST /like            -> { videoId } -> increments/toggles like count for that IP
 *   POST /share           -> { videoId, platform } -> increments share count + logs platform
 *   POST /comment         -> { videoId, author, text } -> adds a comment (optional feature)
 */

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";
const DATA_FILE = path.join(__dirname, "data", "videos.json");

app.use(cors());
app.use(express.json());

function readVideos() {
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

function writeVideos(videos) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(videos, null, 2));
}

const likedBy = new Set();

function getClientId(req) {
  return req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
}

app.get("/videos", (req, res) => {
  try {
    const videos = readVideos();
    res.json({ success: true, count: videos.length, videos });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to load videos" });
  }
});

app.get("/videos/:id", (req, res) => {
  try {
    const videos = readVideos();
    const video = videos.find((v) => v.id === req.params.id);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });
    res.json({ success: true, video });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to load video" });
  }
});

app.post("/like", (req, res) => {
  try {
    const { videoId } = req.body;
    if (!videoId) return res.status(400).json({ success: false, message: "videoId is required" });

    const videos = readVideos();
    const video = videos.find((v) => v.id === videoId);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });

    const clientId = getClientId(req);
    const likeKey = `${clientId}_${videoId}`;
    let liked;

    if (likedBy.has(likeKey)) {
      likedBy.delete(likeKey);
      video.likes = Math.max(0, video.likes - 1);
      liked = false;
    } else {
      likedBy.add(likeKey);
      video.likes += 1;
      liked = true;
    }

    writeVideos(videos);
    res.json({ success: true, videoId, likes: video.likes, liked });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to update like" });
  }
});

app.post("/share", (req, res) => {
  try {
    const { videoId, platform } = req.body;
    if (!videoId) return res.status(400).json({ success: false, message: "videoId is required" });

    const videos = readVideos();
    const video = videos.find((v) => v.id === videoId);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });

    video.shares += 1;
    writeVideos(videos);
    console.log(`[share] video=${videoId} platform=${platform || "unknown"} at ${new Date().toISOString()}`);
    res.json({ success: true, videoId, shares: video.shares });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to update share" });
  }
});

app.post("/comment", (req, res) => {
  try {
    const { videoId, author, text } = req.body;
    if (!videoId || !text) return res.status(400).json({ success: false, message: "videoId and text are required" });

    const videos = readVideos();
    const video = videos.find((v) => v.id === videoId);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });

    const comment = { id: `c_${Date.now()}`, author: author || "Anonymous", text, createdAt: new Date().toISOString() };
    video.comments = video.comments || [];
    video.comments.push(comment);
    writeVideos(videos);
    res.json({ success: true, comment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to add comment" });
  }
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Socially Approved Carousel API is running",
    endpoints: ["GET /videos", "GET /videos/:id", "POST /like", "POST /share", "POST /comment"],
  });
});

// If a built frontend exists, serve it (production mode)
const CLIENT_DIST = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  // fallback to index.html for SPA routes
  app.get("/*", (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});
