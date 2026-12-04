import { commitPattern, repoPattern } from './model';

export interface GitHubEvidence {
  repository: string;
  repositoryID: string;
  number: number;
  title: string;
  author: string;
  state: string;
  commit?: string;
}

export function parseGitHubLink(input: string, kind: 'issues' | 'pull') {
  const url = new URL(input.trim());
  const [, owner, repo, type, item, ...extra] = url.pathname.replace(/\/$/, '').split('/');
  if (
    url.origin !== 'https://github.com' ||
    url.username ||
    url.password ||
    type !== kind ||
    extra.length ||
    !repoPattern.test(`${owner}/${repo}`) ||
    !/^[1-9]\d{0,9}$/.test(item ?? '')
  ) {
    throw new Error(`Enter a public GitHub ${kind === 'issues' ? 'issue' : 'pull request'} URL.`);
  }
  return { repository: `${owner}/${repo}`, number: Number(item) };
}

const cache = new Map<string, { until: number; value: GitHubEvidence }>();

async function getPublicRecord(path: string, signal: AbortSignal, fresh = false) {
  const r = await fetch(path, {
    headers: { Accept: 'application/vnd.github+json' },
    redirect: 'error',
    signal,
    cache: fresh ? 'no-store' : 'default',
  });
  if (r.status === 403 || r.status === 429)
    throw new Error('GitHub’s public API limit is reached. Try again later.');
  if (!r.ok) throw new Error('Could not read that public GitHub record.');
  return r.json();
}

export async function listOpenIssues(input: string, signal?: AbortSignal) {
  const repo = input
    .trim()
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\/$/, '');
  if (!repoPattern.test(repo) || repo.split('/').some((part) => part === '.' || part === '..'))
    throw new Error('Enter a public GitHub repository as owner/repo or a GitHub repository URL.');
  const timeout = AbortSignal.timeout(12000);
  const data: unknown = await getPublicRecord(
    `https://api.github.com/repos/${repo}/issues?state=open&sort=updated&per_page=50`,
    signal ? AbortSignal.any([signal, timeout]) : timeout,
  );
  if (!Array.isArray(data)) throw new Error('GitHub returned an unexpected issue list.');
  return data
    .filter(
      (issue) =>
        issue?.state === 'open' &&
        !issue.pull_request &&
        Number.isSafeInteger(issue.number) &&
        issue.number > 0 &&
        issue.number <= 9_999_999_999 &&
        typeof issue.title === 'string',
    )
    .slice(0, 10)
    .map((issue): { number: number; title: string; url: string } => ({
      number: issue.number,
      title: issue.title,
      url: `https://github.com/${repo}/issues/${issue.number}`,
    }));
}

export async function fetchEvidence(
  input: string,
  kind: 'issues' | 'pull',
  fresh = false,
): Promise<GitHubEvidence> {
  const link = parseGitHubLink(input, kind);
  const endpoint = `https://api.github.com/repos/${link.repository}/${kind === 'pull' ? 'pulls' : 'issues'}/${link.number}`;
  const cached = cache.get(endpoint);
  if (!fresh && cached && cached.until > Date.now()) return cached.value;
  const get = (path: string) => getPublicRecord(path, AbortSignal.timeout(12000), fresh);
  const data = await get(endpoint);
  if (kind === 'issues' && data.pull_request)
    throw new Error('Choose an issue rather than a pull request.');
  const repo =
    kind === 'pull'
      ? data.base?.repo
      : await get(`https://api.github.com/repos/${link.repository}`);
  const commit = kind === 'pull' ? data.head?.sha : undefined;
  if (
    data.number !== link.number ||
    !Number.isSafeInteger(repo?.id) ||
    repo.id <= 0 ||
    repo.full_name?.toLowerCase() !== link.repository.toLowerCase() ||
    typeof data.title !== 'string' ||
    typeof data.user?.login !== 'string' ||
    (kind === 'pull' && !commitPattern.test(commit ?? ''))
  ) {
    throw new Error('GitHub returned an incomplete or unexpected record.');
  }
  const value = {
    repository: repo.full_name,
    repositoryID: String(repo.id),
    number: data.number,
    title: data.title,
    author: data.user.login,
    state: data.merged ? 'merged' : data.state,
    commit,
  };
  if (cache.size >= 50) cache.delete(cache.keys().next().value!);
  cache.set(endpoint, { until: Date.now() + 120000, value });
  return value;
}
