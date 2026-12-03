import argparse
import os
import sys

import whisper

# Make sure non-ASCII transcripts don't crash on Windows consoles/pipes
sys.stdout.reconfigure(encoding="utf-8")

parser = argparse.ArgumentParser(description="Transcribe an audio file with Whisper.")
parser.add_argument("audio", help="Path to the audio file")
parser.add_argument("--model", default=os.environ.get("WHISPER_MODEL", "base"),
                    help="Whisper model: tiny, base, small, medium, large (default: base)")
parser.add_argument("--language", default=None,
                    help="Language code, e.g. en. Auto-detected if omitted.")
args = parser.parse_args()

if not os.path.isfile(args.audio):
    sys.exit(f"Audio file not found: {args.audio}")

model = whisper.load_model(args.model)
result = model.transcribe(args.audio, language=args.language)

print(result["text"].strip())
