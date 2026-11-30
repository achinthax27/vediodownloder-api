const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        status: "Online",
        website: "Vediodownloder",
        message: "API is working successfully!"
    });
});

app.post("/api/check", (req, res) => {

    const { url } = req.body;

    if (!url) {
        return res.status(400).json({
            success: false,
            message: "Please enter a video URL"
        });
    }

    try {
        const videoURL = new URL(url);

        if (!["http:", "https:"].includes(videoURL.protocol)) {
            throw new Error("Invalid URL");
        }

        const supported = /\.(mp4|webm|mov|m4v)$/i.test(
            videoURL.pathname
        );

        if (!supported) {
            return res.json({
                success: false,
                message: "Social media links need an authorized downloader integration."
            });
        }

        res.json({
            success: true,
            message: "Direct video URL detected!",
            downloadURL: videoURL.href
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid video URL"
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Vediodownloder API running on port " + PORT);
});
