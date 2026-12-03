# Simple-Transcriber
 
A small Node/Express server that transcribes uploaded audio using [OpenAI Whisper](https://github.com/openai/whisper).
 
## Requirements
 
- Node.js 18+
- Python 3.9+ with `openai-whisper` (`pip install -r requirements.txt`)
- [ffmpeg](https://ffmpeg.org/) available on your PATH
 
## Setup
 
```bash
npm install
pip install -r requirements.txt
npm start
```
 
The server runs on http://localhost:3000 and serves any static files from `public/`.
 
## Configuration
 
Set these as environment variables (all optional):
 
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port |
| `PYTHON_PATH` | `python` | Python executable to use |
| `FFMPEG_DIR` | _(none)_ | Folder containing ffmpeg, if it isn't on PATH |
| `WHISPER_MODEL` | `base` | `tiny`, `base`, `small`, `medium`, `large` |
| `MAX_UPLOAD_MB` | `100` | Maximum upload size |
| `TRANSCRIBE_TIMEOUT_MS` | `600000` | Kill transcription after this long |
 
Windows example:
 
```powershell
$env:PYTHON_PATH = "C:\path\to\python.exe"
$env:FFMPEG_DIR = "C:\path\to\ffmpeg\bin"
npm start
```
 
## API
 
- `GET /api/test` - health check
- `POST /transcribe` - multipart form upload, file field named `audio`. Optional `?language=en` query parameter.
  Returns `{ "transcript": "..." }` or `{ "error": "..." }`.
 
```bash
curl -F "audio=@sample.wav" http://localhost:3000/transcribe
```
 
