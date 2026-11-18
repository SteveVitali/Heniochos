// Gemini CLI restore leg (OBS-P4r1-003): drives the shipped GitService of
// @google/gemini-cli-core 0.64.0 (gitService.ts, checkpointUtils.ts, tool-names.ts and restore.ts are
// byte-identical at v0.64.0, v0.65.0 and the A2 pin) through the checkpoint-and-restore sequence.
// No model is involved: the snapshot is taken exactly as processRestorableToolCalls does for an
// edit awaiting approval, and restore is what /restore runs.
import { GitService } from '@google/gemini-cli-core/dist/src/services/gitService.js';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('..', import.meta.url).pathname;

export async function restoreProbe() {
  const root = mkdtempSync(join(here, 'out', 'gemini-'));
  const project = join(root, 'project'); const history = join(root, 'history');
  mkdirSync(project); mkdirSync(history);
  writeFileSync(join(project, 'src.txt'), 'v0\n');
  writeFileSync(join(project, 'README.md'), 'readme v0\n');
  writeFileSync(join(project, 'pre-existing-untracked.txt'), 'made by the user before the snapshot\n');
  writeFileSync(join(project, '.gitignore'), 'ignored.log\n');
  const storage = { getHistoryDir: () => history, initialize: async () => {} };
  const gs = new GitService(project, storage);
  const t0 = performance.now();
  await gs.initialize();
  const t1 = performance.now();
  const snap = await gs.createFileSnapshot('Snapshot for replace'); // checkpoint for an edit awaiting approval
  const t2 = performance.now();
  // After the snapshot: the approved edit, a shell command's output (never checkpointed), and user changes.
  writeFileSync(join(project, 'src.txt'), 'v1 (agent edit)\n');
  mkdirSync(join(project, 'build')); writeFileSync(join(project, 'build', 'out.txt'), 'shell output\n');
  writeFileSync(join(project, 'notes.txt'), 'user notes written by hand after the snapshot\n');
  writeFileSync(join(project, 'README.md'), 'readme v1 (user edit)\n');
  writeFileSync(join(project, 'ignored.log'), 'gitignored file created after the snapshot\n');
  const t3 = performance.now();
  await gs.restoreProjectFromSnapshot(snap); // what /restore runs
  const t4 = performance.now();
  const read = (p) => (existsSync(join(project, p)) ? readFileSync(join(project, p), 'utf8').trim() : null);
  const res = {
    snapshotCommit: snap.slice(0, 12),
    agentEditReverted: read('src.txt') === 'v0',
    shellOutputDeleted: read('build/out.txt') === null,
    userUntrackedAfterSnapshotDeleted: read('notes.txt') === null,
    userEditToTrackedFileReverted: read('README.md') === 'readme v0',
    gitignoredFileSurvived: read('ignored.log') !== null,
    preExistingUntrackedSurvived: read('pre-existing-untracked.txt') !== null,
    ms: { initialize: +(t1 - t0).toFixed(1), snapshot: +(t2 - t1).toFixed(1), restore: +(t4 - t3).toFixed(1) },
  };
  rmSync(root, { recursive: true, force: true });
  return res;
}
