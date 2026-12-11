import { db } from "@/db";
import {
  CharacterSchema,
  TrackerExportSchema,
  TRACKER_EXPORT_SCHEMA_VERSION,
  type Character,
  type TrackerExport,
} from "@/schemas/character";
import { normalizarPersonaje } from "@/schemas/migrate";
import { iniciativa } from "@/rules/character";
import { sincronizarIdentidadMulticlase } from "@/rules/multiclass";
import { sanitizarRecursos, recursosCompletos } from "@/rules/resources";
import { prepararPersonajeConjuro } from "@/rules/spell-cast";

function normalizarAntesDeGuardar(character: Character): Character {
  const identitySync = sincronizarIdentidadMulticlase(character.identity.classes);
  return prepararPersonajeConjuro(
    sanitizarRecursos({
      ...character,
      identity: {
        ...character.identity,
        classId: identitySync.classId,
        subclassId: identitySync.subclassId,
        level: identitySync.level,
        classes: identitySync.classes,
      },
    }),
  );
}

function normalizarFichaDesdeRaw(raw: unknown): Character | undefined {
  const parsed = CharacterSchema.safeParse(raw);
  if (parsed.success) {
    return normalizarAntesDeGuardar(parsed.data);
  }

  try {
    return normalizarAntesDeGuardar(normalizarPersonaje(raw));
  } catch {
    return undefined;
  }
}

export async function listarPersonajes(): Promise<{
  characters: Character[];
  invalidos: number;
}> {
  const filas = await db.characters.orderBy("meta.updatedAt").reverse().toArray();
  const characters: Character[] = [];
  let invalidos = 0;
  for (const raw of filas) {
    const normalized = normalizarFichaDesdeRaw(raw);
    if (normalized) {
      characters.push(normalized);
      continue;
    }

    invalidos += 1;
    const id = typeof raw === "object" && raw && "id" in raw ? String(raw.id) : "?";
    console.warn("Ficha omitida en listado (schema inválido):", id);
  }
  return { characters, invalidos };
}

export async function obtenerPersonaje(id: string): Promise<Character | undefined> {
  const raw = await db.characters.get(id);
  if (!raw) return undefined;
  return normalizarFichaDesdeRaw(raw);
}

export async function guardarPersonaje(character: Character): Promise<void> {
  const parsed = CharacterSchema.parse({
    ...normalizarAntesDeGuardar(character),
    meta: { ...character.meta, updatedAt: new Date().toISOString() },
  });
  await db.characters.put(parsed);
}

export async function eliminarPersonaje(id: string): Promise<void> {
  await db.characters.delete(id);
}

export function exportarBackup(character: Character): string {
  return JSON.stringify(CharacterSchema.parse(character), null, 2);
}

function clampEntero(valor: number, min: number, max: number): number {
  const n = Number.isFinite(valor) ? Math.trunc(valor) : min;
  return Math.min(max, Math.max(min, n));
}

function textoExport(valor: string, porDefecto: string): string {
  const limpio = valor.trim();
  return (limpio || porDefecto).slice(0, 100);
}

/** Export mínimo para trackerDM; cumple `tracker-export-v1.json` (cotas aplicadas con clamp). */
export function exportarTracker(character: Character, armorClass: number): string {
  const payload: TrackerExport = {
    schema_version: TRACKER_EXPORT_SCHEMA_VERSION,
    nombre: textoExport(character.identity.name, "Sin nombre"),
    jugador: textoExport(character.identity.playerName, "Sin jugador"),
    nivel: clampEntero(character.identity.level, 1, 20),
    hp_max: clampEntero(character.combat.hpMax, 1, Number.MAX_SAFE_INTEGER),
    hp_actual: clampEntero(character.combat.hpCurrent, -999, Number.MAX_SAFE_INTEGER),
    ca: clampEntero(armorClass, 0, 30),
    iniciativa: clampEntero(iniciativa(character), -10, 30),
  };

  return JSON.stringify(TrackerExportSchema.parse(payload), null, 2);
}

export function importarPersonaje(json: string): Character {
  const raw: unknown = JSON.parse(json);
  return normalizarPersonaje(raw);
}

export function descargarJson(filename: string, content: string): void {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function nombreArchivoExport(prefix: string, name: string): string {
  const fecha = new Date().toISOString().slice(0, 10);
  const safe = name.replace(/[^\w\s-]/g, "").trim() || "personaje";
  return `${prefix}-${safe}-${fecha}.json`;
}

export async function duplicarPersonaje(id: string): Promise<Character | undefined> {
  const original = await obtenerPersonaje(id);
  if (!original) return undefined;

  const now = new Date().toISOString();
  const copia: Character = {
    ...structuredClone(original),
    id: crypto.randomUUID(),
    meta: { createdAt: now, updatedAt: now },
    identity: { ...original.identity, name: `${original.identity.name} (copia)` },
  };

  await guardarPersonaje(recursosCompletos(copia));
  return recursosCompletos(copia);
}
