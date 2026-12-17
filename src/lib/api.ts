import { clearAuthSession } from "./auth";

export interface ContributionPayload {
  type: string;
  title: string;
  creator: string;
  place: string;
  description: string;
  fileName: string;
  rightsChoice: string;
  consent: string;
}

export interface ContributionResponse {
  id: string;
  reference: string;
  state: string;
}

export interface ReportResponse {
  id: string;
  reference: string;
  state: string;
}

export interface AuthUser {
  id: string;
  displayName: string;
  roles: string[];
  locale?: string;
}

export interface ContributionRecord {
  id: string;
  reference: string;
  type: string;
  title: string;
  creator: string;
  place: string;
  description: string;
  file_name: string;
  file_path?: string | null;
  file_size?: number;
  file_sha256?: string | null;
  file_mime?: string | null;
  rights_choice: string;
  consent: string;
  state: string;
  decision_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportRecord {
  id: string;
  reference: string;
  work_code: string;
  reason: string;
  note: string;
  state: string;
  created_at: string;
  updated_at: string;
}

export interface AuditEntry {
  id: number;
  actor: string;
  action: string;
  entity: string;
  detail: string | null;
  created_at: string;
}

export interface MyContribution {
  id: string;
  reference: string;
  type: string;
  title: string;
  state: string;
  file_name: string;
  file_size: number;
  decision_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReadingProgressEntry {
  code: string;
  page: number;
}

export interface FulltextHit {
  code: string;
  page: number;
  pageLabel: string;
  snippet: string;
  matches: number;
  title?: string;
  typeName?: string;
  provider?: string;
  thumbnailUrl?: string;
}

export interface FulltextResponse {
  query: string;
  totalMatches: number;
  totalItems: number;
  results: FulltextHit[];
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<ApiResult<T>> {
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (init.body) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
    if (response.status === 401 && token) clearAuthSession();
    let data: T | null = null;
    try {
      data = (await response.json()) as T;
    } catch {
      data = null;
    }
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export async function submitContribution(payload: ContributionPayload, token?: string): Promise<ContributionResponse | null> {
  const result = await request<ContributionResponse>(
    "/api/contributions",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  );
  return result.ok && result.data ? result.data : null;
}

export interface UploadedFile {
  name: string;
  size: number;
  sha256: string;
  mime: string;
}

/** Upload the original file for a contribution as a raw binary body. */
export async function uploadContributionFile(id: string, file: File): Promise<UploadedFile | null> {
  try {
    const response = await fetch(`/api/contributions/${encodeURIComponent(id)}/file?name=${encodeURIComponent(file.name)}`, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { file?: UploadedFile };
    return data.file ?? null;
  } catch {
    return null;
  }
}

/** Download a deposited original (staff only). Returns null when unavailable. */
export async function downloadContributionFile(token: string, id: string): Promise<Blob | null> {
  try {
    const response = await fetch(`/api/contributions/${encodeURIComponent(id)}/file`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

export async function submitReport(code: string, reason: string, note: string): Promise<ReportResponse | null> {
  const result = await request<ReportResponse>(`/api/items/${encodeURIComponent(code)}/report`, {
    method: "POST",
    body: JSON.stringify({ reason, note }),
  });
  return result.ok && result.data ? result.data : null;
}

export async function fetchMe(token: string) {
  return request<{ user: AuthUser; error?: string }>("/api/me", {}, token);
}

export async function fetchContributions(token: string, state?: string) {
  const query = state ? `?state=${encodeURIComponent(state)}` : "";
  return request<{ contributions: ContributionRecord[]; error?: string }>(`/api/contributions${query}`, {}, token);
}

export async function moderateContribution(token: string, id: string, state: string, notes: string) {
  return request<{ contribution: ContributionRecord; error?: string }>(
    `/api/contributions/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify({ state, notes }) },
    token,
  );
}

export async function fetchReports(token: string, state?: string) {
  const query = state ? `?state=${encodeURIComponent(state)}` : "";
  return request<{ reports: ReportRecord[]; error?: string }>(`/api/reports${query}`, {}, token);
}

export async function updateReport(token: string, id: string, state: string) {
  return request<{ report: ReportRecord; error?: string }>(
    `/api/reports/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify({ state }) },
    token,
  );
}

export async function fetchAudit(token: string) {
  return request<{ entries: AuditEntry[]; error?: string }>("/api/audit", {}, token);
}

export async function fetchHealth() {
  return request<{ ok: boolean; service: string; version: string; works: number }>("/api/health");
}

export async function fetchSavedCodes(token: string): Promise<string[] | null> {
  const result = await request<{ codes: string[] }>("/api/me/saved", {}, token);
  return result.ok && result.data ? result.data.codes : null;
}

export async function putSavedCode(token: string, code: string): Promise<string[] | null> {
  const result = await request<{ codes: string[] }>(`/api/me/saved/${encodeURIComponent(code)}`, { method: "PUT" }, token);
  return result.ok && result.data ? result.data.codes : null;
}

export async function deleteSavedCode(token: string, code: string): Promise<string[] | null> {
  const result = await request<{ codes: string[] }>(`/api/me/saved/${encodeURIComponent(code)}`, { method: "DELETE" }, token);
  return result.ok && result.data ? result.data.codes : null;
}

export async function searchFulltext(query: string, limit = 24): Promise<FulltextResponse | null> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const result = await request<FulltextResponse>(`/api/search/text?${params}`);
  return result.ok && result.data ? result.data : null;
}

export async function fetchReadingProgress(token: string): Promise<ReadingProgressEntry[] | null> {
  const result = await request<{ progress: ReadingProgressEntry[] }>("/api/me/progress", {}, token);
  return result.ok && result.data ? result.data.progress : null;
}

export async function putReadingProgress(token: string, code: string, page: number): Promise<boolean> {
  const result = await request(`/api/me/progress/${encodeURIComponent(code)}`, { method: "PUT", body: JSON.stringify({ page }) }, token);
  return result.ok;
}

export async function fetchMyContributions(token: string): Promise<MyContribution[] | null> {
  const result = await request<{ contributions: MyContribution[] }>("/api/me/contributions", {}, token);
  return result.ok && result.data ? result.data.contributions : null;
}
