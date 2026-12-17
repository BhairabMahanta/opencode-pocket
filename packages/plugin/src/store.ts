import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { PocketState } from "./types.js";

export function stateDir(): string {
  return process.env.OPENCODE_POCKET_HOME || path.join(os.homedir(), ".opencode-pocket");
}

export function stateFile(): string {
  return path.join(stateDir(), "state.json");
}

function emptyState(): PocketState {
  return { version: 1, deliverables: {}, changes: [], subscriptions: [] };
}

function normalize(raw: unknown): PocketState {
  const s = (raw ?? {}) as Partial<PocketState>;
  const previews: NonNullable<PocketState["previews"]> = {};
  if (s.previews && typeof s.previews === "object") {
    for (const [sessionID, entry] of Object.entries(s.previews)) {
      if (entry && typeof entry.url === "string" && entry.url) {
        previews[sessionID] = {
          url: entry.url,
          title: typeof entry.title === "string" && entry.title ? entry.title : undefined,
          at: typeof entry.at === "number" ? entry.at : 0,
        };
      }
    }
  }
  return {
    version: 1,
    deliverables: s.deliverables && typeof s.deliverables === "object" ? s.deliverables : {},
    changes: Array.isArray(s.changes) ? s.changes : [],
    subscriptions: Array.isArray(s.subscriptions) ? s.subscriptions : [],
    vapid: s.vapid && typeof s.vapid.publicKey === "string" && typeof s.vapid.privateKey === "string" ? s.vapid : undefined,
    previews,
  };
}

export async function readState(): Promise<PocketState> {
  try {
    const text = await fs.readFile(stateFile(), "utf8");
    return normalize(JSON.parse(text));
  } catch {
    return emptyState();
  }
}

export async function writeState(state: PocketState): Promise<void> {
  const dir = stateDir();
  await fs.mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `state.${process.pid}.${Date.now()}.tmp`);
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmp, stateFile());
}

let queue: Promise<unknown> = Promise.resolve();

/** Serialized read-modify-write of the shared Pocket state file. */
export function mutateState<T>(fn: (state: PocketState) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const state = await readState();
    const result = await fn(state);
    await writeState(state);
    return result;
  };
  const next = queue.then(run, run);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function trimState(state: PocketState, maxDeliverables: number, maxChanges: number): void {
  const deliverables = Object.values(state.deliverables);
  if (deliverables.length > maxDeliverables) {
    deliverables
      .sort((a, b) => a.updatedAt - b.updatedAt)
      .slice(0, deliverables.length - maxDeliverables)
      .forEach((d) => delete state.deliverables[d.id]);
  }
  if (state.changes.length > maxChanges) {
    state.changes = state.changes.slice(state.changes.length - maxChanges);
  }
  const previews = Object.entries(state.previews ?? {});
  if (previews.length > 120) {
    previews
      .sort((a, b) => a[1].at - b[1].at)
      .slice(0, previews.length - 120)
      .forEach(([sessionID]) => delete state.previews![sessionID]);
  }
}
