import json, sys, base64, urllib.request, os
voice, model, out = sys.argv[1:4]
text = open(os.path.join(os.path.dirname(__file__), 'roteiro.txt')).read().strip()
body = {"text": text, "model_id": model, "language_code": "pt",
        "voice_settings": {"stability": 0.5 if model == 'eleven_v3' else 0.4, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True}}
if model != 'eleven_v3': body["voice_settings"]["speed"] = 1.08
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_192",
    data=json.dumps(body).encode(), headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
try:
    d = json.load(urllib.request.urlopen(req))
except urllib.error.HTTPError as e:
    sys.exit(f"HTTP {e.code} {e.read()[:300]}")
open(out + '.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
json.dump(d.get('normalized_alignment') or d['alignment'], open(out + '.json', 'w'), ensure_ascii=False)
print(out, 'ok')
