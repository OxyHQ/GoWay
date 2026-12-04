/**
 * ci.yml's `deploy-frontend` condition, which replaces the implicit `success()`
 * (the note above the job says why), so nothing but this list keeps a failed
 * job from deploying.
 */
import { expect, test } from 'bun:test';

const workflow = new URL('../../../../.github/workflows/ci.yml', import.meta.url);

test('the web deploy requires every job it needs to have succeeded', async () => {
  const job = Bun.YAML.parse(await Bun.file(workflow).text()).jobs['deploy-frontend'];
  expect(job.if).toContain('!cancelled()');
  // In a job's `if` this holds skipped ancestors too, so it never passes on a push.
  expect(job.if).not.toContain('needs.*');
  const required = [...job.if.matchAll(/needs\.([\w-]+)\.result == 'success'/g)].map(
    (match) => match[1],
  );
  expect(required.sort()).toEqual([...job.needs].sort());
  expect(job.if).not.toContain('||');
});
