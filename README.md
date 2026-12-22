# Ficha de personaje D&D 2024

PWA offline-first para fichas de personaje **D&D 5e (PHB 2024 / SRD 5.2.1)**. Independiente de [suiteDM](https://github.com/dmastergestion/suiteDM) (mesa de roleo) y de trackerDM (combate). Uso personal si posees el libro.

## Uso sin instalar nada (jugadores / mesa)

1. Abre la app publicada: **https://dmastergestion.github.io/ficha-personaje/** (se despliega automáticamente en cada push a `master`)
2. En Chrome/Edge: menú → **Instalar aplicación** / **Añadir a pantalla de inicio**
3. Listo: funciona **offline** con tus personajes guardados en el dispositivo

Incluye el **catálogo PHB 2024 en español** (conjuros, clases, subclases, especies, trasfondos, dotes) embebido en la app. No hace falta importar ningún archivo ni instalar Node en el dispositivo donde juegas.

## Desarrollo (solo mantenedores)

Requiere Node.js ≥ 20 (CI y Pages usan **Node 22**; recomendado) para modificar código o regenerar datos SRD.

```powershell
cd ficha-personaje
npm install
npm run dev
```

**Atajo Windows:** `Abrir ficha.bat` (doble clic) instala dependencias la primera vez y abre `npm run dev`. Requiere Node.js instalado; no sirve para jugar sin Node (para eso, la app publicada).

Regenerar catálogo SRD con `npm run build:data` (requiere clones en `vendor/`):

```powershell
git clone --depth 1 --filter=blob:none --sparse https://github.com/5etools-mirror-3/5etools-src.git vendor/5etools-src
git -C vendor/5etools-src sparse-checkout set data   # o: npm run fetch:5etools
git clone --depth 1 --filter=blob:none --sparse https://github.com/foundryvtt/dnd5e.git vendor/dnd5e
git clone --depth 1 https://github.com/foundryvtt-sinregistrar/translate-dnd5e-sdr2-es.git vendor/translate-dnd5e-sdr2-es
npm run build:content-pack   # vendor/content-pack/xphb-pack.json (lo necesitan build-phb-i18n y build-phb-catalog)
npm run build:data
```

`vendor/dnd-5e-srd-markdown` solo hace falta para `build:wild-shape-combat` (`animals.md`).

Traducciones PHB completas en español (conjuros, dotes, trasfondos, rasgos de subclase; requiere pack local):

```powershell
npm run fetch:5etools
npm run build:content-pack
npm run build:phb-i18n
```

Los JSON en `src/data/i18n/` y `src/data/srd/subclass-feature-meta.json` se versionan: GitHub Pages incluye el español PHB sin importar el pack.

**Contenido PHB 2024 en deploy:** `.github/workflows/pages.yml` clona `5etools-src` y `translate-dnd5e-sdr2-es` y ejecuta `build:content-pack` y `build:phb-i18n` antes de `npm run build`, así que el deploy **regenera** parte de los datos (no publica exactamente lo versionado). El pack se borra antes de compilar y **no se publica**: la app no lo carga en runtime, el catálogo sale de `src/data/`. Para regenerarlo en tu máquina:

```powershell
npm run fetch:5etools
npm run build:pack   # content-pack + traducciones ES + public/content-pack/
```

Los JSON generados en `src/data/` se versionan para que CI y usuarios no dependan de `vendor/`.

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Copia el content pack (si existe) y arranca Vite |
| `npm run prepare:pdf-template` | Generar `public/pdf/pj2024-template.pdf` desde el editable oficial (Python) |
| `npm run build` | `tsc -b` + build de producción |
| `prebuild` | Automático antes de `build`: comprueba la plantilla PDF y copia el content pack |
| `npm run preview` | Servir `dist/` localmente |
| `npm test` | Vitest (una pasada) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run build:data` | Pipeline completo: SRD + i18n ES + conjuros + extras + rasgos + catálogo PHB (requiere `vendor/`) |
| `npm run build:srd` | Solo catálogo Foundry (`classes.json`, `spells.json`, …) desde `vendor/dnd5e` |
| `npm run build:phb-i18n` | Textos PHB en español + `subclass-feature-meta.json` |
| `npm run build:spell-components-es` | Componentes de conjuro en español |
| `npm run build:spell-i18n-es` | Nombres/descripciones de conjuros en español |
| `npm run build:spell-meta` | `spell-meta.json` (alcances, etc.) desde 5etools |
| `npm run build:spell-lists` | Listas de conjuros por clase |
| `npm run build:subclass-spell-grants` | Conjuros concedidos por subclase |
| `npm run build:srd-extras` | Dotes y metadatos de especie/trasfondo/arma |
| `npm run build:phb-catalog` | Fusionar IDs PHB 2024 en `src/data/srd/` (requiere pack local) |
| `npm run build:origin-i18n` | Textos de origen (especies/trasfondos) en español |
| `npm run build:class-features` | `class-feature-meta.json` (rasgos de clase) |
| `npm run build:wild-shape-combat` | Combate de forma salvaje: `npm run build:wild-shape-combat -- <animals.md>` (dnd-5e-srd-markdown) |
| `npm run fetch:5etools` | Descargar JSON 5etools (solo `data/`) a `vendor/5etools-src` |
| `npm run build:content-pack` | Generar `vendor/content-pack/xphb-pack.json` desde 5etools |
| `npm run copy:content-pack` | Parchear en ES y copiar el pack a `public/content-pack/` |
| `npm run build:pack` | `build:content-pack` + `build:phb-i18n` + `copy:content-pack` |
| `npm run patch:content-pack-es` | Parchear un pack con traducciones ES (lo usa `copy:content-pack`) |
| `npm run normalize:manual-i18n` | Pulido editorial en JSON manuales y catálogos generados |
| `npm run generate:subclass-features-manual` | Regenerar borrador de rasgos de subclase PHB (ver abajo) |

### Traducciones PHB (mantenimiento)

Flujo habitual al editar textos en español:

1. Edita los JSON en `src/data/i18n/` (p. ej. `phb-es-manual.json`) o deja que `build:phb-i18n` fusione Foundry.
2. `npm run normalize:manual-i18n` — unifica términos (descanso largo, ventaja, metros, etc.).
3. `npm run build:phb-i18n` — escribe en `src/data/i18n/` y `src/data/srd/subclass-feature-meta.json`.
4. `npm test` y commit de los JSON en `src/data/`.

**Rasgos de subclase PHB:** el runtime usa `src/data/srd/subclass-feature-meta.json`. El script `generate:subclass-features-manual` solo reconstruye un borrador (no CI).

**Alcances y metadatos de conjuro:** `npm run build:spell-meta` (requiere `vendor/5etools-src`) regenera `src/data/srd/spell-meta.json` con alcances en formato **pies (m)**.

### Export PDF

La plantilla oficial (`public/pdf/pj2024-template.pdf`) se incluye en el build y funciona en **local y GitHub Pages**.

Si falta la plantilla (clon nuevo sin el PDF), genera una desde el editable de WoTC:

```powershell
npm run prepare:pdf-template -- "C:\ruta\a\Pj2024Editable.pdf"
# o: $env:PDF_TEMPLATE_SOURCE="C:\ruta\..." ; npm run prepare:pdf-template
```

## Funcionalidades (v2)

- Asistente de creación por pasos, multiclase SRD, condiciones con reglas automáticas
- Inventario con peso y carga (STR × 15 lb)
- Export JSON, tracker y **PDF** (ficha oficial 2024 rellenable)
  - El export **tracker** (`tracker-<nombre>-<fecha>.json`) lo importa trackerDM. Contrato: [`schemas/tracker-export-v1.json`](schemas/tracker-export-v1.json) (fuente única; antes vivía en `dnd-data-es`), con ejemplos en `schemas/ejemplos/` y test en `src/db/tracker-export.test.ts`.
- PWA offline con aviso de actualización

## Documentación

- [`SPEC.md`](SPEC.md) — contrato del proyecto (cualquier IA)
- [`CLAUDE.md`](CLAUDE.md) — instrucciones para Claude

## Licencia SRD

Contenido de reglas derivado del SRD 5.2.1 © Wizards of the Coast — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Traducción ES: comunidad Foundry (`translate-dnd5e-sdr2-es`).

Texto de atribución completo: [`public/NOTICE.md`](public/NOTICE.md) (se publica junto a la web).
