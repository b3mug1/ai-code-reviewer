// ─── API Types ──────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_superuser: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

// ─── Projects ───────────────────────────────────────────────────────────

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  repository_count: number;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  size: number;
}

// ─── Repositories ───────────────────────────────────────────────────────

export type SourceType = "zip" | "github" | "local";

export interface Repository {
  id: string;
  project_id: string;
  name: string;
  source_type: SourceType;
  github_url: string | null;
  github_branch: string | null;
  language_stats: Record<string, number> | null;
  total_files: number;
  total_size_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface FileTreeNode {
  id: string;
  name: string;
  path: string;
  type: "file" | "folder";
  language?: string;
  size_bytes?: number;
  line_count?: number;
  children?: FileTreeNode[];
}

export interface FileContent {
  id: string;
  path: string;
  name: string;
  language: string | null;
  content: string;
  line_count: number;
  size_bytes: number;
}

// ─── Reviews ────────────────────────────────────────────────────────────

export type ReviewStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
export type ReviewScope = "full" | "folder" | "file";

export interface Review {
  id: string;
  repository_id: string;
  model_used: string;
  scope: ReviewScope;
  target_path: string | null;
  status: ReviewStatus;
  progress: number;
  progress_message: string | null;
  overall_score: number | null;
  security_score: number | null;
  performance_score: number | null;
  architecture_score: number | null;
  maintainability_score: number | null;
  complexity_score: number | null;
  documentation_score: number | null;
  summary: string | null;
  files_analyzed: number;
  total_findings: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ReviewProgress {
  review_id: string;
  status: ReviewStatus;
  progress: number;
  progress_message: string | null;
  files_analyzed: number;
  total_findings: number;
}

// ─── Findings ───────────────────────────────────────────────────────────

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type FindingCategory =
  | "bug" | "performance" | "security" | "architecture" | "readability"
  | "testing" | "documentation" | "refactoring" | "code_smell" | "duplicate"
  | "naming" | "solid" | "complexity" | "best_practice";

export interface Finding {
  id: string;
  review_id: string;
  file_id: string | null;
  severity: Severity;
  category: FindingCategory;
  title: string;
  description: string;
  why_problem: string | null;
  suggestion: string | null;
  code_example: string | null;
  line_start: number | null;
  line_end: number | null;
  confidence: number;
  file_path: string | null;
  created_at: string;
}

export interface FindingStats {
  total: number;
  by_severity: Record<string, number>;
  by_category: Record<string, number>;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface FindingListResponse {
  items: Finding[];
  total: number;
  page: number;
  size: number;
  stats: FindingStats | null;
}

// ─── Ollama ─────────────────────────────────────────────────────────────

export interface OllamaModel {
  name: string;
  size: number | null;
  modified_at: string | null;
  digest: string | null;
}

export interface OllamaStatus {
  available: boolean;
  base_url: string;
  models: OllamaModel[];
  error: string | null;
}

// ─── Settings ───────────────────────────────────────────────────────────

export interface UserSettings {
  theme: "light" | "dark" | "system";
  ollama_url: string;
  default_model: string | null;
  language: string;
}

// ─── Search ─────────────────────────────────────────────────────────────

export interface SearchResult {
  type: "repository" | "finding" | "file";
  id: string;
  title: string;
  description: string | null;
  meta: Record<string, unknown> | null;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  total: number;
}

// ─── Pagination ─────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

// ─── API Error ──────────────────────────────────────────────────────────

export interface ApiError {
  error: string;
  detail?: string | null;
  status_code: number;
}
