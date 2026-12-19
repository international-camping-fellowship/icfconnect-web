# Translating ICF website pages (en → es, ru, zh)

You translate the pages of the old website of the International Camping Fellowship (ICF, worldwide community of camp professionals,
founded 1987) for its new multilingual website. The site owner asked for these translations.

FILES (base: /tmp/claude-0/s/186962643908/scratchpad/migp):
- Input: textos/<ID>.json — JSON list of fragments [{"id": "...", "text": "...", "xml": true?}] in English.
- Output: traducciones/<ID>.es.json, traducciones/<ID>.ru.json, traducciones/<ID>.zh.json — each a JSON OBJECT
  {fragment id: translated text} with exactly the same ids.
- Work folder for YOUR helper scripts: the one given in your task (create it). Never write scripts anywhere else:
  other translators work in parallel and would overwrite them.

LANGUAGES: es = neutral Latin American Spanish, "tú" to the reader ("ustedes" only when addressing a group);
ru = Russian; zh = Simplified Chinese.

RULES
1. Translate EVERY fragment. Do not add, drop, summarize or explain anything.
2. "xml": true fragments wrap formatted pieces in <x i="n">…</x> with &amp; &lt; &gt; escaped. Keep every tag with the
   same i, around the words that correspond (order may change). Keep escaping. No other tags. Keep spaces so words don't
   stick together (not needed in Chinese). A tag may end up empty if a word has no equivalent.
3. Keep as-is: names of people, camps, organizations, publications, programs and acronyms (ICF, ICDC, ICC, ACA, CCA,
   Camp Caucus, ...). People's names stay in Latin letters in ru and zh, unless the original name is Russian or Chinese
   and you are sure of its spelling. Countries and cities: standard name in the target language.
4. Glossary: camp = campamento / лагерь / 营地; camp director = director(a) de campamento / директор лагеря / 营地主任;
   camper = campista / участник лагеря / 营员; staff = personal / персонал (вожатые for counselors) / 工作人员;
   counselor = monitor(a) / вожатый / 辅导员; Board (ICF Board) = "Board" in es / Совет директоров / 理事会;
   Torchbearer = Portador(es) de la Antorcha / факелоносец / 火炬手;
   International Camping Congress = Congreso Internacional de Campamentos / Международный конгресс лагерей / 国际营地大会;
   International Camp Directors Course = Curso Internacional para Directores de Campamento / Международный курс для
   директоров лагерей / 国际营地主任课程 (keep the acronym ICDC).
5. Keep URLs, emails, numbers, dates, hashtags, emoji exactly. "▶ Video" → "▶ Video" / "▶ Видео" / "▶ 视频".
   Do not swap brands (TikTok stays TikTok, Instagram stays Instagram).
6. Warm, clear, professional tone, natural for native readers.

HOW TO WORK
- One page at a time: read textos/<ID>.json, write the three files with a small Python script in your work folder using
  json.dump(obj, open(path, "w"), ensure_ascii=False).
- Then run: python3 /tmp/claude-0/s/186962643908/scratchpad/check_tr.py /tmp/claude-0/s/186962643908/scratchpad/migp <ID>
  It must print "con problemas 0". Fix anything it reports before moving on.
- Touch nothing else (no git, no other files).
- If a fragment is clearly not English (already Spanish, etc.), still give each target language its proper version
  (for es keep the Spanish original as is).

REPORT (short): the checker's final line for all your IDs, and at most 5 lines of doubts worth a native reviewer's look
(official names you guessed, odd source text).

PAGES NOTES
- These are institutional pages (awards, congresses, governance, membership, legal terms). Many fragments are table rows
  like "2025 · Name · Country": translate only the words that need it (country names, titles), keep names as-is.
- Legal pages (terms, privacy): translate faithfully and precisely, without adding anything.
- A page can have many fragments: write the three output files progressively if useful, but the final files must contain
  every id.
