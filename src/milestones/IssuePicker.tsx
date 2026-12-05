import { useEffect, useState } from 'react';
import { listOpenIssues } from './github';

export function IssuePicker({
  repositories,
  initialRepository,
  busy,
  onChoose,
}: {
  repositories: string[];
  initialRepository: string;
  busy: boolean;
  onChoose: (url: string) => void;
}) {
  const [repository, setRepository] = useState(initialRepository);
  const [request, setRequest] = useState({ repository: initialRepository });
  const [result, setResult] = useState<{
    request: typeof request;
    issues?: Awaited<ReturnType<typeof listOpenIssues>>;
    error?: string;
  }>();
  const current = result?.request === request ? result : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void listOpenIssues(request.repository, controller.signal)
      .then((issues) => {
        if (!controller.signal.aborted) setResult({ request, issues });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            request,
            error: error instanceof Error ? error.message : 'Could not load GitHub issues.',
          });
      });
    return () => controller.abort();
  }, [request]);

  function browse() {
    setRequest({ repository: repository.trim() });
  }

  return (
    <section className="mile-form mile-issue-picker" aria-label="Live GitHub issue discovery">
      <label>
        Public GitHub repository
        <input
          list="milestone-repositories"
          placeholder="owner/repo"
          value={repository}
          onChange={(event) => setRepository(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              browse();
            }
          }}
          disabled={busy}
          required
        />
      </label>
      <datalist id="milestone-repositories">
        {repositories.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <button className="mile-button outline" type="button" onClick={browse} disabled={busy}>
        Browse open issues
      </button>
      <div role="status">
        {!current && <p>Loading open issues from {request.repository}…</p>}
        {current?.error && <p>{current.error}</p>}
        {current?.issues?.length === 0 && <p>No open issues in GitHub’s recent results.</p>}
      </div>
      {!!current?.issues?.length && (
        <label>
          Recent open issues in {request.repository}
          <select value="" disabled={busy} onChange={(event) => onChoose(event.target.value)}>
            <option value="" disabled>
              Choose an issue to import
            </option>
            {current.issues.map((issue) => (
              <option key={issue.number} value={issue.url}>
                #{issue.number} · {issue.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}
