import { describe, expect, it, vi } from 'vitest';
import fixture from '../../docs/evidence/milestone-dev-demo.json';
import onyx from '../../docs/evidence/milestone-onyx-1-demo.json';
import { listOpenIssues, parseGitHubLink } from './github';
import { projectFrom, stage, verifyMilestone } from './model';

describe('signed milestone evidence', () => {
  const project = projectFrom(fixture.project);
  it('verifies the actual Gno node output', async () => {
    await expect(verifyMilestone(fixture.milestone, project, 'dev')).resolves.toMatchObject({
      Receipt: 1,
    });
  });
  it('verifies the recorded public Onyx settlement', async () => {
    await expect(verifyMilestone(onyx.milestone, projectFrom(onyx.project))).resolves.toMatchObject(
      {
        ReceiptHeight: 1616133,
        Review: 'accepted',
      },
    );
  });
  it('rejects forged terms and a substituted commit', async () => {
    await expect(
      verifyMilestone({ ...fixture.milestone, Amount: '900000' }, project, 'dev'),
    ).rejects.toThrow('terms');
    await expect(
      verifyMilestone({ ...fixture.milestone, Commit: 'a'.repeat(40) }, project, 'dev'),
    ).rejects.toThrow('evidence');
  });
  it('keeps approved settlement funded until the settlement deadline', async () => {
    const m = await verifyMilestone(fixture.milestone, project, 'dev');
    const pending = { ...m, Receipt: 0 };
    expect(stage(pending, m.ReviewBy + 1)).toBe('Ready to settle');
    expect(stage(pending, m.SettleBy)).toBe('Refundable');
  });
});

describe('public GitHub links', () => {
  it('builds canonical issue links and filters pull requests out of open results', async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json([
        { number: 1, title: 'An issue', state: 'open', html_url: 'https://example.invalid/' },
        { number: 2, title: 'A pull request', state: 'open', pull_request: {} },
        { number: 3, title: 'A closed issue', state: 'closed' },
      ]),
    );
    vi.stubGlobal('fetch', fetch);
    try {
      await expect(listOpenIssues('https://github.com/gnolang/gno/')).resolves.toEqual([
        { number: 1, title: 'An issue', url: 'https://github.com/gnolang/gno/issues/1' },
      ]);
      await expect(listOpenIssues('owner/..')).rejects.toThrow('public GitHub repository');
      expect(fetch).toHaveBeenCalledExactlyOnceWith(
        'https://api.github.com/repos/gnolang/gno/issues?state=open&sort=updated&per_page=50',
        expect.objectContaining({ redirect: 'error' }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('accepts a canonical pull request and extracts its number', () => {
    expect(parseGitHubLink('https://github.com/gnolang/gno/pull/6569', 'pull')).toEqual({
      repository: 'gnolang/gno',
      number: 6569,
    });
  });
  it.each([
    'https://github.com.attacker.example/gnolang/gno/pull/1',
    'https://someone@github.com/gnolang/gno/pull/1',
    'https://github.com/gnolang/gno/pull/1/files',
    'https://github.com/gnolang/gno/issues/1',
  ])('rejects unsupported link %s', (value) => {
    expect(() => parseGitHubLink(value, 'pull')).toThrow('public GitHub');
  });
});
