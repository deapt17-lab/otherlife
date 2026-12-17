import path from "node:path";
import { config, isProduction } from "../env";
import { MemoryRepository } from "./memory";
import { SupabaseRepository } from "./supabase";
import type { Repository } from "./types";

const g = globalThis as unknown as { __otherlifeRepo?: Repository };

export function getRepository(): Repository {
  if (g.__otherlifeRepo) return g.__otherlifeRepo;
  if (config.dataStore() === "supabase") {
    g.__otherlifeRepo = new SupabaseRepository(config.supabaseUrl(), config.supabaseServiceRoleKey());
  } else {
    if (isProduction && process.env.ALLOW_MEMORY_STORE !== "true") {
      throw new Error("DATA_STORE=memory is for development only. Set DATA_STORE=supabase in production.");
    }
    g.__otherlifeRepo = new MemoryRepository(
      process.env.VITEST ? undefined : path.join(process.cwd(), ".data", "db.json"),
    );
  }
  return g.__otherlifeRepo;
}

/** Test hook. */
export function setRepository(repo: Repository | undefined) { g.__otherlifeRepo = repo; }
export type { Repository };
