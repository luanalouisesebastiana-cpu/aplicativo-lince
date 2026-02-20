import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import type { EvidenceItem, EvidenceKind } from "@/lib/types";

type AppData = {
  evidence: EvidenceItem[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "lince.json");

const defaultData = (): AppData => ({
  evidence: [],
});

let opQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = opQueue.then(fn, fn);
  opQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(defaultData(), null, 2), "utf8");
  }
}

async function readData(): Promise<AppData> {
  await ensureDataFile();
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.evidence)) return defaultData();
    return parsed;
  } catch {
    const data = defaultData();
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
    return data;
  }
}

async function writeData(data: AppData): Promise<void> {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function newId(): string {
  return typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now());
}

export async function listEvidence(): Promise<EvidenceItem[]> {
  return enqueue(async () => {
    const data = await readData();
    return [...data.evidence].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  });
}

export async function createEvidence(input: {
  kind: EvidenceKind;
  title: string;
  content?: string;
}): Promise<EvidenceItem> {
  return enqueue(async () => {
    const data = await readData();
    const item: EvidenceItem = {
      id: newId(),
      kind: input.kind,
      title: input.title,
      content: input.content,
      createdAt: new Date().toISOString(),
    };
    data.evidence.unshift(item);
    await writeData(data);
    return item;
  });
}

export async function getEvidence(id: string): Promise<EvidenceItem | null> {
  return enqueue(async () => {
    const data = await readData();
    return data.evidence.find((e) => e.id === id) ?? null;
  });
}

export async function deleteEvidence(id: string): Promise<boolean> {
  return enqueue(async () => {
    const data = await readData();
    const before = data.evidence.length;
    data.evidence = data.evidence.filter((e) => e.id !== id);
    const removed = data.evidence.length !== before;
    if (removed) await writeData(data);
    return removed;
  });
}
