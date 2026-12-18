# Revisa traducciones: todos los ids presentes, etiquetas <x i="n"> iguales al original, sin vacíos.
import json, re, sys, glob, os
base = sys.argv[1]; ids = sys.argv[2:] or [os.path.basename(f)[:-5] for f in glob.glob(f"{base}/textos/*.json")]
tags = lambda t: sorted(re.findall(r'<x i="(\d+)">', t))
bad = 0; ok = 0
for pid in ids:
    src = {s["id"]: s for s in json.load(open(f"{base}/textos/{pid}.json"))}
    for lang in ("es", "ru", "zh"):
        f = f"{base}/traducciones/{pid}.{lang}.json"
        if not os.path.exists(f): print("FALTA", pid, lang); bad += 1; continue
        try: tr = json.load(open(f))
        except Exception as e: print("JSON MAL", pid, lang, e); bad += 1; continue
        miss = [i for i in src if not str(tr.get(i, "")).strip()]
        tagbad = [i for i, s in src.items() if s.get("xml") and i in tr and tags(tr[i]) != tags(s["text"])]
        if miss or tagbad: print("PROBLEMA", pid, lang, "faltan:", miss[:5], "etiquetas:", tagbad[:5]); bad += 1
        else: ok += 1
print(f"OK {ok} · con problemas {bad}")
