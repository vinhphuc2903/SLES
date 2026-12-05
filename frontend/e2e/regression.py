"""Fail-fast local regression; requires an explicitly configured isolated PG server."""
import os
from pathlib import Path
import subprocess
import time

root = Path(__file__).resolve().parents[2]
frontend = root / 'frontend'
if not os.environ.get('SLES_TEST_POSTGRES_ADMIN'):
    raise SystemExit('Set SLES_TEST_POSTGRES_ADMIN to a disposable PostgreSQL 18 server; integration tests must not skip.')
if not os.environ.get('SLES_E2E_PGHOST') or not os.environ.get('SLES_E2E_PGUSER'):
    raise SystemExit('Set SLES_E2E_PGHOST and SLES_E2E_PGUSER to the same disposable server.')
steps = [
    ('Restore', ['dotnet', 'restore', 'SLES.slnx'], root),
    ('Backend build', ['dotnet', 'build', 'SLES.slnx', '-c', 'Release', '--no-restore'], root),
    ('Backend tests', ['dotnet', 'test', 'SLES.slnx', '-c', 'Release', '--no-build', '--no-restore', '--logger', 'trx;LogFileName=backend.trx', '--results-directory', 'test-results/backend'], root),
    ('Required integration tests', ['python3', '.github/scripts/verify-backend-results.py'], root),
    ('Lint', ['npm', 'run', 'lint'], frontend),
    ('Frontend build', ['npm', 'run', 'build'], frontend),
    ('Vitest', ['npm', 'test', '--', '--run'], frontend),
    ('Functional E2E and golden journey', ['npm', 'run', 'test:e2e'], frontend),
    ('Responsive', ['npm', 'run', 'test:responsive'], frontend),
    ('Workflow lint', ['actionlint'], root),
    ('Whitespace', ['git', 'diff', '--check'], root),
]
# Reject stale TRX evidence before starting.
for path in (root / 'test-results/backend').glob('*.trx'):
    path.unlink()
started = time.monotonic()
for label, command, cwd in steps:
    print(f'== {label} ==', flush=True)
    step = time.monotonic()
    result = subprocess.run(command, cwd=cwd)
    print(f'{label}: exit {result.returncode}, {time.monotonic()-step:.1f}s', flush=True)
    if result.returncode:
        raise SystemExit(result.returncode)
print(f'Regression passed in {time.monotonic()-started:.1f}s', flush=True)
