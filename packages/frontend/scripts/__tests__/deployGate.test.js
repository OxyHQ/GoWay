/**
 * ci.yml's deploy conditions, which replace the implicit `success()` (the note
 * above `deploy-frontend` says why), so nothing but these lists keeps a failed
 * job from deploying.
 */
import { expect, test } from 'bun:test';

const workflow = new URL('../../../../.github/workflows/ci.yml', import.meta.url);

test.each(['deploy', 'deploy-frontend'])(
  '%s requires every job it needs to have succeeded',
  async (name) => {
    const job = Bun.YAML.parse(await Bun.file(workflow).text()).jobs[name];
    expect(job.if).toContain('!cancelled()');
    // In a job's `if` this holds skipped ancestors too, so it never passes on a push.
    expect(job.if).not.toContain('needs.*');
    const required = [...job.if.matchAll(/needs\.([\w-]+)\.result == 'success'/g)].map(
      (match) => match[1],
    );
    expect(required.sort()).toEqual([...job.needs].sort());
    expect(job.if).not.toContain('||');
  },
);
