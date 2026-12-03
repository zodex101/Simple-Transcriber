const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

// ---- Configuration (override with environment variables) ----
const PORT = process.env.PORT || 3000;
const PYTHON = process.env.PYTHON_PATH || "python";
const FFMPEG_DIR = process.env.FFMPEG_DIR || ""; // folder containing ffmpeg, if not on PATH
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 100;
const TIMEOUT_MS = Number(process.env.TRANSCRIBE_TIMEOUT_MS) || 10 * 60 * 1000;
const ALLOWED_EXT = new Set([
    ".wav", ".mp3", ".m4a", ".mp4", ".ogg", ".flac", ".webm", ".aac"
]);

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
    dest: uploadDir,
    limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXT.has(ext)) {
            return cb(new Error(`Unsupported file type: ${ext || "unknown"}`));
        }
        cb(null, true);
    }
});

// Build a child-process env with ffmpeg added to PATH (handles "Path" vs "PATH" on Windows)
function buildEnv() {
    const env = { ...process.env, PYTHONIOENCODING: "utf-8" };
    if (FFMPEG_DIR) {
        const key = Object.keys(env).find((k) => k.toLowerCase() === "path") || "PATH";
        env[key] = `${env[key] || ""}${path.delimiter}${FFMPEG_DIR}`;
    }
    return env;
}

function removeFile(filePath) {
    fs.unlink(filePath, () => {});
}

app.get("/api/test", (req, res) => {
    res.json({ message: "Backend connected successfully!" });
});

app.post("/transcribe", upload.single("audio"), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No audio file uploaded (field name: 'audio')." });
    }

    const audioPath = req.file.path;
    const args = [path.join(__dirname, "transcribe.py"), audioPath];
    if (req.query.language) args.push("--language", String(req.query.language));

    const python = spawn(PYTHON, args, {
        env: buildEnv(),
        timeout: TIMEOUT_MS
    });

    let transcript = "";
    let errorOutput = "";
    let finished = false;

    const finish = (status, body) => {
        if (finished) return;
        finished = true;
        removeFile(audioPath);
        res.status(status).json(body);
    };

    python.stdout.setEncoding("utf8");
    python.stderr.setEncoding("utf8");
    python.stdout.on("data", (data) => (transcript += data));
    python.stderr.on("data", (data) => (errorOutput += data));

    // e.g. python executable not found
    python.on("error", (err) => {
        finish(500, { error: `Could not start Python (${PYTHON}): ${err.message}` });
    });

    python.on("close", (code, signal) => {
        if (code === 0) {
            finish(200, { transcript: transcript.trim() });
        } else if (signal) {
            finish(504, { error: "Transcription timed out." });
        } else {
            console.error(errorOutput);
            finish(500, { error: errorOutput.trim() || `Transcription failed (exit code ${code}).` });
        }
    });

    // Clean up if the client disconnects mid-transcription
    res.on("close", () => {
        if (!finished) python.kill();
    });
});

// Error handler (upload errors such as wrong file type or file too large)
app.use((err, req, res, next) => {
    if (req.file) removeFile(req.file.path);
    const status = err instanceof multer.MulterError ? 400 : 500;
    res.status(status).json({ error: err.message });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
