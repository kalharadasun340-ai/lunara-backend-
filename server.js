const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "lunara-backend",
    yt_enabled: Boolean(process.env.YT_API_KEY)
  });
});

app.get("/search", async (req, res) => {
  const q = (req.query.q || "sinhala").trim();
  try {
    const url = `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=LunaraMusicApp`;
    const r = await fetch(url);
    const data = await r.json();

    const results = (data.data || []).slice(0, 20).map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.user?.name || "Audius",
      artwork: t.artwork?.["480x480"] || "",
      duration: t.duration || 0,
      url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=LunaraMusicApp`
    }));

    res.json({ results });
  } catch {
    res.status(500).json({ error: "Search failed", results: [] });
  }
});

app.get("/yt-search", async (req, res) => {
  const q = (req.query.q || "sinhala songs").trim();
  const key = process.env.YT_API_KEY;

  if (!key) {
    return res.status(200).json({
      error: "YT_API_KEY not set on Render",
      results: []
    });
  }

  try {
    const url =
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=15` +
      `&q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}`;
    const r = await fetch(url);
    const data = await r.json();

    if (!r.ok) {
      return res.status(r.status).json({
        error: data.error?.message || "YouTube API error",
        results: []
      });
    }

    const results = (data.items || []).map((item) => ({
      id: item.id?.videoId,
      title: item.snippet?.title || "YouTube",
      channel: item.snippet?.channelTitle || "YouTube",
      artwork:
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.medium?.url ||
        ""
    }));

    res.json({ results });
  } catch {
    res.status(500).json({ error: "YT search failed", results: [] });
  }
});

app.get(["/audio-stream", "/stream"], (req, res) => {
  res.status(404).json({ error: "Direct audio stream not configured" });
});

app.listen(PORT, () => {
  console.log(`Lunara backend listening on port ${PORT}`);
});
