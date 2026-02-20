export type EvidenceKind = "image" | "audio" | "note";

export type EvidenceItem = {
  id: string;
  kind: EvidenceKind;
  title: string;
  content?: string;
  createdAt: string; // ISO
};

export type EvidenceListResponse = {
  items: EvidenceItem[];
};

export type CreateEvidenceBody = {
  kind: EvidenceKind;
  title: string;
  content?: string;
};

export type ApiErrorResponse = {
  error: string;
};
