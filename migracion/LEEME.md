# Datos de la migración de noticias (rama temporal)

Esta rama guarda el trabajo intermedio de la migración de noticias de WordPress a Sanity. **No se une a `main`.**
Cuando la migración termine se puede borrar.

- `noticias/`: noticias ya convertidas (salida de `node scripts/migrar-noticias.ts --preparar migracion`).
- `textos/`: fragmentos en inglés que hay que traducir.
- `traducciones/<id>.<es|ru|zh>.json`: traducciones hechas por Claude en la sesión.
- `check_tr.py`: revisa las traducciones (`python3 migracion/check_tr.py migracion <ids>`).
- `lotes-2026.json`: los grupos de 2026 (ya traducidos).
- `notas-revision.md`: puntos que debe revisar alguien que hable el idioma.

Para subir: `node scripts/migrar-noticias.ts --subir migracion [--solo 15121,14798]` (necesita la llave de Sanity, ver `docs/migracion.md`).
No vuelvas a correr `--preparar` sobre esta carpeta: `post-wp-10347` se arregló a mano (la noticia bilingüe de Uruguay quedó separada por idioma).
