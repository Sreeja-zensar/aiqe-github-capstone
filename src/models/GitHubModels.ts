/**
 * Response / request models for the subset of the GitHub REST API used by
 * this framework. Only fields that tests rely on are modelled.
 */

export interface GitHubOwner {
  login: string;
  id: number;
  type: 'User' | 'Organization' | string;
  html_url: string;
}

export interface GitHubUser extends GitHubOwner {
  node_id: string;
  name: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubRepository {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  owner: GitHubOwner;
  private: boolean;
  visibility: 'public' | 'private' | 'internal';
  html_url: string;
  url: string;
  description: string | null;
  default_branch: string;
  fork: boolean;
  created_at: string;
}

export interface GitHubError {
  message: string;
  documentation_url?: string;
  status?: string;
  errors?: Array<{ resource?: string; code?: string; field?: string; message?: string }>;
}

export interface CreateRepositoryRequest {
  name: string;
  description?: string;
  private?: boolean;
  auto_init?: boolean;
  has_issues?: boolean;
  has_wiki?: boolean;
}

export interface RateLimitResponse {
  resources: Record<string, { limit: number; remaining: number; reset: number; used: number }>;
  rate: { limit: number; remaining: number; reset: number; used: number };
}

/** Fields every repository payload must contain for our assertions. */
export const REQUIRED_REPOSITORY_FIELDS = [
  'id',
  'name',
  'full_name',
  'owner',
  'private',
  'visibility',
  'html_url',
  'default_branch',
] as const;

/** Fields the authenticated user payload must contain. */
export const REQUIRED_USER_FIELDS = ['login', 'id', 'node_id', 'html_url', 'type', 'public_repos', 'created_at'] as const;
