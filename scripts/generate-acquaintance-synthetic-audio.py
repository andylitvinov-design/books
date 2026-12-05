"""Regenerate the bundled test speaker with offline eSpeak and FFmpeg."""
import base64
import gzip
import json
import os
from pathlib import Path
import subprocess

PHRASES = {
    "en": ["Call me Amber.", "I grow tomatoes.", "Learning matters to me.",
           "I want to draw.", "Short questions help.", "What did I say I grow?"],
    "ru": ["Зовите меня Янтарь.", "Я выращиваю помидоры.", "Мне важна учёба.",
           "Я хочу рисовать.", "Мне помогают короткие вопросы.", "Что я выращиваю?"],
    "es": ["Puedes llamarme Ámbar.", "Cultivo tomates.", "Aprender es importante para mí.",
           "Quiero dibujar.", "Me ayudan las preguntas cortas.", "¿Qué dije que cultivo?"],
}
STAGES = ["contact", "continuity", "priorities", "direction", "support", "review"]
output = Path(__file__).resolve().parents[1] / "lib/coaching/fixtures/acquaintance-speech.json"
speaker = os.environ.get("ESPEAK_BIN", "espeak-ng")
data = os.environ.get("ESPEAK_DATA_PARENT")
fixtures = {}
for locale, phrases in PHRASES.items():
    fixtures[locale] = {}
    for stage, phrase in zip(STAGES, phrases, strict=True):
        command = [speaker, *([f"--path={data}"] if data else []), "-v", locale,
                   "-s", "150", "--stdout", phrase]
        wav = subprocess.check_output(command)
        pcm = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", "pipe:0",
                                       "-ac", "1", "-ar", "16000", "-f", "s16le", "pipe:1"], input=wav)
        packed = base64.b64encode(gzip.compress(pcm, mtime=0)).decode("ascii")
        fixtures[locale][stage] = {"phrase": phrase, "pcmGzip": packed}
output.write_text(json.dumps(fixtures, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
