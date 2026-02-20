import type { CreateEvidenceBody, EvidenceItem, EvidenceKind, EvidenceListResponse } from "@/lib/types";

const CACHE_KEY = "lince_evidence_cache_v1";
const OUTBOX_KEY = "lince_evidence_outbox_v1";

function nowIso() {
  return new Date().toISOString();
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function readEvidenceCache(): EvidenceItem[] {
  try {
    const data = safeParseJson<{ items?: unknown }>(localStorage.getItem(CACHE_KEY));
    const items = (data?.items as unknown) ?? [];
    return Array.isArray(items) ? (items as EvidenceItem[]) : [];
  } catch {
    return [];
  }
}

export function writeEvidenceCache(items: EvidenceItem[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ items, updatedAt: nowIso() }));
  } catch {
    // ignore
  }
}

export function upsertEvidenceCache(item: EvidenceItem) {
  const items = readEvidenceCache();
  const idx = items.findIndex((it) => it.id === item.id);
  if (idx >= 0) items[idx] = item;
  else items.unshift(item);
  writeEvidenceCache(items);
}

export function removeFromEvidenceCache(id: string) {
  const items = readEvidenceCache().filter((it) => it.id !== id);
  writeEvidenceCache(items);
}

function normalizeBody(body: CreateEvidenceBody): CreateEvidenceBody {
  const kind: EvidenceKind = body.kind === "image" || body.kind === "audio" ? body.kind : "note";
  return {
    kind,
    title: (body.title || "").trim() || "Sem titulo",
    content: typeof body.content === "string" ? body.content.trim() : undefined,
  };
}

export function createLocalEvidence(body: CreateEvidenceBody): EvidenceItem {
  const b = normalizeBody(body);
  return {
    id: `local-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    kind: b.kind,
    title: b.title,
    content: b.content,
    createdAt: nowIso(),
  };
}

export function queueEvidence(body: CreateEvidenceBody) {
  try {
    const current = safeParseJson<CreateEvidenceBody[]>(localStorage.getItem(OUTBOX_KEY)) ?? [];
    current.push(normalizeBody(body));
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export async function flushEvidenceOutbox(): Promise<{ sent: number; failed: number }> {
  let outbox: CreateEvidenceBody[] = [];
  try {
    outbox = safeParseJson<CreateEvidenceBody[]>(localStorage.getItem(OUTBOX_KEY)) ?? [];
  } catch {
    outbox = [];
  }

  if (!outbox.length) return { sent: 0, failed: 0 };

  const remaining: CreateEvidenceBody[] = [];
  let sent = 0;
  let failed = 0;

  for (const body of outbox) {
    try {
      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("not-ok");
      const json = (await res.json()) as unknown;
      const item = (json as { item?: EvidenceItem })?.item;
      if (item && typeof item.id === "string") upsertEvidenceCache(item);
      sent++;
    } catch {
      remaining.push(body);
      failed++;
    }
  }

  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }

  return { sent, failed };
}

export function cacheEvidenceListFromApi(json: EvidenceListResponse) {
  const items = Array.isArray(json.items) ? json.items : [];
  writeEvidenceCache(items);
}
