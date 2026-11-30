const express = require("express");
const cors = require("cors");
const { Readable } = require("stream");

const app = express();

app.use(cors());
app.use(express.json());

const API_KEY = process.env.KNIGHTVISION_API_KEY;

const API_BASE = "https://knightvision.ai/api/v1/partner";

async function apiRequest(path, options = {}) {
    return fetch(API_BASE + path, {
        ...options,
        headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Content-Type": "application/json",
            "User-Agent": "Vediodownloder/1.0",
            ...options.headers
        }
    });
}

app.get("/", (req, res) => {
    res.json({
        status: "Online",
        website: "Vediodownloder",
        message: "API is working successfully!"
    });
});

// Start Download
app.post("/api/check", async (req, res) => {
    try {
        if (!API_KEY) {
            return res.status(500).json({
                success: false,
                message: "API key is missing"
            });
        }

        const { url } = req.body;

        if (!url) {
            return res.status(400).json({
                success: false,
                message: "Please enter a video URL"
            });
        }

        const videoURL = new URL(url);

        const allowed = [
            "tiktok.com",
            "instagram.com"
        ];

        const host = videoURL.hostname.toLowerCase();

        if (
            !["http:", "https:"].includes(videoURL.protocol) ||
            !allowed.some(domain =>
                host === domain || host.endsWith("." + domain)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Only TikTok and Instagram links are supported"
            });
        }

        const response = await apiRequest(
            "/social-download",
            {
                method: "POST",
                body: JSON.stringify({ url: videoURL.href })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                success: false,
                message: data.error || "Download request failed"
            });
        }

        res.json({
            success: true,
            downloadId: data.download_id,
            status: data.status,
            message: "Video processing started"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Check Download Status
app.get("/api/status/:id", async (req, res) => {
    try {
        const id = req.params.id;

        if (!/^kv-[a-zA-Z0-9-]+$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid download ID"
            });
        }

        const response = await apiRequest(
            "/social-download/" + encodeURIComponent(id)
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                success: false,
                message: data.error || "Status check failed"
            });
        }

        if (data.status === "failed") {
            return res.json({
                success: false,
                status: "failed",
                message: data.error || "Download failed"
            });
        }

        if (data.status !== "complete") {
            return res.json({
                success: true,
                status: data.status,
                message: "Processing video..."
            });
        }

        const file = data.files?.find(
            item => item.kind === "video" && item.available
        );

        if (!file) {
            return res.json({
                success: false,
                message: "Video file not found"
            });
        }

        res.json({
            success: true,
            status: "complete",
            downloadURL: `/api/download/${id}/${file.idx}`,
            title: data.title || "Video"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Download Video Securely
app.get("/api/download/:id/:idx", async (req, res) => {
    try {
        const { id, idx } = req.params;

        if (
            !API_KEY ||
            !/^kv-[a-zA-Z0-9-]+$/.test(id) ||
            !/^\d+$/.test(idx)
        ) {
            return res.status(400).send("Invalid request");
        }

        const response = await apiRequest(
            `/social-download/${id}/file/${idx}?download=1`,
            { headers: {} }
        );

        if (!response.ok) {
            return res.status(response.status).send(
                "Unable to download video"
            );
        }

        res.setHeader(
            "Content-Type",
            response.headers.get("content-type") || "video/mp4"
        );

        const length = response.headers.get("content-length");

        if (length) {
            res.setHeader("Content-Length", length);
        }

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="vediodownloder.mp4"'
        );

        Readable.fromWeb(response.body).pipe(res);

    } catch (error) {
        res.status(500).send("Download error");
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Vediodownloder API running on port " + PORT);
});
