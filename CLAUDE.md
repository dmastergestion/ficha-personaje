# ficha-personaje — instrucciones para Claude

PWA **React + TypeScript**, offline-first, en **español**, para fichas de D&D **2024 (PHB / SRD 5.2.1)**. Proyecto personal del usuario para cuando juegue como jugador (sus jugadores no la usan). Contrato completo: **`SPEC.md`** (léelo antes de cambios de alcance).

## Reglas

- **React sin lógica de reglas**: todo cálculo D&D en `src/rules/` (funciones puras + `*.test.ts` al lado).
- **Zod** = forma persistida; **Dexie** = IndexedDB; **no persistir derivados** (mods, CA calculada, bono de competencia, espacios máx.).
- Sin APIs en runtime (salvo la plantilla PDF), sin imports de otros repos, sin dependencias nuevas ni reglas D&D no documentadas en SPEC sin OK (propón en 3 líneas).
- Fase activa **v2**. Fuera de alcance: tracker de iniciativa, multijugador, backend, reglas 2014, VTT, campañas.
- Cambio mínimo por iteración; castellano en código y comentarios; commits solo si el usuario lo pide.
- UX de mesa: acento sage `#8fbfa8`, crítico `#ffd54f`; tirada d20 ≤ 1 clic; daño/curación ≤ 2 clics.

## Por capa

| Capa | Reglas |
|------|--------|
| `src/rules/` | Puras: sin React, Dexie, `fetch` ni DOM. Catálogo vía `catalog.ts` / `src/data/srd/`. Tras cambio: `npm test`. Skill: `/dm-rules`. |
| `src/schemas/`, `src/db/` | `CharacterSchema` en `src/schemas/character.ts`. Subir `SCHEMA_VERSION` (`src/lib/constants.ts`) ⇒ `migrate.ts` + tests. |
| `src/components/`, `src/pages/`, `src/hooks/` | Solo presentación; importar cálculos de `src/rules/`. Zustand solo para estado de UI. |
| `scripts/`, `src/data/` | Datos generados por `npm run build:data` desde `vendor/`; no editar JSON generado a mano (sí los `*-meta` manuales listados en README). IDs `snake_case` inglés; texto visible vía i18n ES (`src/data/i18n/`). |

## Flujo de cambio

1. Hecho nuevo → `src/schemas/character.ts` (+ `migrate.ts` si sube la versión).
2. Regla → `src/rules/<dominio>.ts` + test.
3. UI → importar desde `rules/`.
4. `npm test` (y `npm run build` si tocas tipos o config).

## Mapa

| Qué | Dónde |
|-----|-------|
| Pantallas | `src/pages/CharacterListPage.tsx`, `CharacterNewPage.tsx`, `character-sheet/CharacterSheetPage.tsx` (pestañas `TabResumen`, `TabCombate`, `TabHechizos`, `TabEquipo`, `TabInformacion` = Catálogo, `TabNotas`) |
| Dominios de reglas | `src/rules/` — core (`character`, `ability`, `level-up`, `multiclass`), origen, combate, hechizos, equipo, recursos, texto/catálogo |
| Persistencia | `src/schemas/character.ts`, `src/schemas/migrate.ts`, `src/db/index.ts` |
| Export / PDF | `src/db/repository.ts`, `src/pdf/` |
| Contrato con trackerDM | `schemas/tracker-export-v1.json` + `schemas/ejemplos/`. Si cambias `TrackerExportSchema` o `exportarTracker`, actualiza esquema y ejemplos y copia el esquema a `../trackerDM/shared/contrato_pwa/` (su test avisa si difiere). |
| Arranque local | `Abrir ficha.bat` (requiere Node) o `npm run dev` |

## Comandos

`npm test` · `npm run build` · `npm run build:data` (necesita `vendor/`, ver README)
