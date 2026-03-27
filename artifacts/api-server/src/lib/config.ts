import { db } from "@workspace/db";
import { platformSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

const CONFIG_KEYS = [
  "ADSWEDMEDIA_API_KEY",
  "ADSWEDMEDIA_SECRET_KEY",
  "ADTOWALL_API_KEY",
  "ADTOWALL_WALL_ID",
  "GROQ_API_KEY",
  "LLAMA_API_KEY",
  "OFFERY_APP_ID",
  "PIXYLABS_APP_ID",
  "PLAYTIME_APP_ID",
  "PLAYTIME_SECRET_KEY",
  "SCAMALYTICS_API_KEY",
  "SCAMALYTICS_USER_ID",
  "ZADFLY_API_KEY",
  "ZADFLY_SECRET_KEY",
  "FLEXWALL_API_KEY",
  "TASKWALL_APP_ID",
  "POSTBACK_SECRET",
] as const;

type ConfigKey = (typeof CONFIG_KEYS)[number];

const CONFIG_KEY_SET = new Set<string>(CONFIG_KEYS);

const store: Record<string, string> = {};

const changeListeners: Array<(key: string) => void> = [];

export function onConfigChange(listener: (key: string) => void): void {
  changeListeners.push(listener);
}

export async function loadConfig(): Promise<void> {
  try {
    const rows = await db.select().from(platformSettingsTable);
    const dbMap = new Map(rows.map(r => [r.key, r.value]));

    let seeded = 0;

    for (const key of CONFIG_KEYS) {
      const dbVal = dbMap.get(key);
      if (dbVal && typeof dbVal === "string" && dbVal.length > 0) {
        store[key] = dbVal;
      } else {
        const envVal = process.env[key];
        if (envVal && envVal.length > 0) {
          store[key] = envVal;
          await db.insert(platformSettingsTable)
            .values({ key, value: envVal })
            .onConflictDoUpdate({ target: platformSettingsTable.key, set: { value: envVal } });
          seeded++;
        }
      }
    }

    if (seeded > 0) {
      logger.info({ seeded }, "Seeded config keys from env vars into database");
    }

    logger.info({ loaded: Object.keys(store).length, total: CONFIG_KEYS.length }, "Platform config loaded from Neon");
  } catch (err) {
    logger.warn({ err }, "Failed to load config from DB — falling back to env vars");
    for (const key of CONFIG_KEYS) {
      const envVal = process.env[key];
      if (envVal) store[key] = envVal;
    }
  }
}

export function cfg(key: ConfigKey): string {
  return store[key] ?? "";
}

export async function setCfg(key: string, value: string): Promise<void> {
  if (!CONFIG_KEY_SET.has(key)) {
    throw new Error(`Invalid config key: ${key}`);
  }
  await db.insert(platformSettingsTable)
    .values({ key, value })
    .onConflictDoUpdate({ target: platformSettingsTable.key, set: { value } });
  store[key] = value;
  for (const listener of changeListeners) {
    try { listener(key); } catch {}
  }
}

export function getAllConfig(): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key of CONFIG_KEYS) {
    const val = store[key] ?? "";
    result[key] = val ? `${val.slice(0, 4)}${"*".repeat(Math.max(0, val.length - 4))}` : "(not set)";
  }
  return result;
}

export function getConfigKeys(): readonly string[] {
  return CONFIG_KEYS;
}
