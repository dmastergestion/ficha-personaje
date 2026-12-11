import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { exportarTracker } from "@/db/repository";
import { crearPersonajeVacio } from "@/schemas/character";

const SCHEMA_PATH = resolve(process.cwd(), "schemas/tracker-export-v1.json");
const EJEMPLOS_DIR = resolve(process.cwd(), "schemas/ejemplos");

interface PropSchema {
  type?: string;
  const?: unknown;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}

interface ObjectSchema {
  required: string[];
  properties: Record<string, PropSchema>;
}

const schema = JSON.parse(readFileSync(SCHEMA_PATH, "utf-8")) as ObjectSchema;

/** Validación manual mínima (required/type/const/longitudes/rangos); sin ajv. */
function validar(data: Record<string, unknown>, s: ObjectSchema): string[] {
  const errores: string[] = [];
  for (const key of s.required) {
    if (!(key in data)) errores.push(`${key}: requerido`);
  }
  for (const [key, prop] of Object.entries(s.properties)) {
    if (!(key in data)) continue;
    const v = data[key];
    if (prop.type === "string" && typeof v !== "string") errores.push(`${key}: no es string`);
    if (prop.type === "integer" && !Number.isInteger(v)) errores.push(`${key}: no es entero`);
    if ("const" in prop && v !== prop.const) errores.push(`${key}: distinto de const`);
    if (typeof v === "string") {
      if (prop.minLength !== undefined && v.length < prop.minLength) errores.push(`${key}: minLength`);
      if (prop.maxLength !== undefined && v.length > prop.maxLength) errores.push(`${key}: maxLength`);
    }
    if (typeof v === "number") {
      if (prop.minimum !== undefined && v < prop.minimum) errores.push(`${key}: minimum`);
      if (prop.maximum !== undefined && v > prop.maximum) errores.push(`${key}: maximum`);
    }
  }
  return errores;
}

describe("exportarTracker cumple tracker-export-v1", () => {
  it("exporta un personaje normal válido con schema_version", () => {
    const character = crearPersonajeVacio({ name: "Aria", playerName: "Ana", classId: "fighter" });
    const data = JSON.parse(exportarTracker(character, 16)) as Record<string, unknown>;
    expect(data.schema_version).toBe("1");
    expect(validar(data, schema)).toEqual([]);
  });

  it("aplica valores por defecto y clamps en casos límite", () => {
    const character = crearPersonajeVacio({ name: "", playerName: "", classId: "fighter" });
    character.identity.name = "x".repeat(150);
    character.identity.playerName = "   ";
    character.combat.hpCurrent = -5000;
    character.abilities.dex = 30;
    const data = JSON.parse(exportarTracker(character, 99)) as Record<string, unknown>;
    expect(validar(data, schema)).toEqual([]);
    expect(data.jugador).toBe("Sin jugador");
    expect((data.nombre as string).length).toBe(100);
    expect(data.ca).toBe(30);
    expect(data.hp_actual).toBe(-999);
  });

  it("CA negativa se acota a 0", () => {
    const character = crearPersonajeVacio({ name: "B", playerName: "J", classId: "wizard" });
    const data = JSON.parse(exportarTracker(character, -3)) as Record<string, unknown>;
    expect(data.ca).toBe(0);
    expect(validar(data, schema)).toEqual([]);
  });

  describe("ejemplos del contrato (schemas/ejemplos)", () => {
    for (const archivo of readdirSync(EJEMPLOS_DIR).filter((f) => f.endsWith(".json"))) {
      const data = JSON.parse(readFileSync(resolve(EJEMPLOS_DIR, archivo), "utf-8")) as Record<string, unknown>;
      const esperaValido = archivo.startsWith("valid-");
      it(`${archivo} es ${esperaValido ? "válido" : "inválido"}`, () => {
        const errores = validar(data, schema);
        if (esperaValido) expect(errores).toEqual([]);
        else expect(errores.length).toBeGreaterThan(0);
      });
    }
  });
});
