"""
توليد ملفات النطق لصفحة اللهجة بصوت Microsoft Edge (edge-tts)، ببلاش ومن غير API key.

لكل كلمة في js/data.js بيطلع ملفين:
  audio/<id>-eg.mp3  الكلمة والمثال المصري بصوت سلمى (ar-EG-SalmaNeural)
  audio/<id>-sa.mp3  الكلمة والمثال السعودي بصوت حامد (ar-SA-HamedNeural)

الملف بيتولد بس لو النص بتاعه اتغير (بيتسجل في audio/manifest.json).
التشغيل:  pip install edge-tts  ثم  python tools/make-audio.py
محتاج Node علشان يقرا js/data.js.
"""
import asyncio
import json
import pathlib
import subprocess

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "audio"
MANIFEST = OUT / "manifest.json"
VOICES = {"eg": "ar-EG-SalmaNeural", "sa": "ar-SA-HamedNeural"}


def load_words():
    js = "globalThis.window = globalThis; require(process.argv[1]); process.stdout.write(JSON.stringify(window.DATA.words));"
    raw = subprocess.check_output(["node", "-e", js, str(ROOT / "js" / "data.js")])
    return json.loads(raw)


def texts(word):
    return {
        "eg": f"{word['eg']}. {word['egEx']}",
        "sa": f"{word['sa'].split('/')[0].strip()}. {word['saEx']}",
    }


async def main():
    OUT.mkdir(exist_ok=True)
    manifest = json.loads(MANIFEST.read_text("utf-8")) if MANIFEST.exists() else {}
    made = 0
    for word in load_words():
        for kind, text in texts(word).items():
            name = f"{word['id']}-{kind}.mp3"
            entry = {"voice": VOICES[kind], "text": text}
            if manifest.get(name) == entry and (OUT / name).exists():
                continue
            await edge_tts.Communicate(text, VOICES[kind], rate="-10%").save(str(OUT / name))
            manifest[name] = entry
            made += 1
            print("made", name, "<-", text)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), "utf-8")
    print(f"done: {made} new file(s)")


if __name__ == "__main__":
    asyncio.run(main())
