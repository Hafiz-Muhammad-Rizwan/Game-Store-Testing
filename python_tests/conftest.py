import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

import pytest
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env')


@pytest.fixture(scope='session', autouse=True)
def next_server():
    """Start Next.js once for the test session and stop only the process we started."""
    base_url = os.getenv('BASE_URL', 'http://127.0.0.1:3000').rstrip('/')
    try:
        urllib.request.urlopen(base_url, timeout=1)
        yield
        return
    except (urllib.error.URLError, TimeoutError, OSError):
        pass
    process = subprocess.Popen(
        ['node', 'node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1'],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT,
        env={**os.environ, 'PLAYWRIGHT_TEST': 'true'},
    )
    try:
        for _ in range(90):
            if process.poll() is not None:
                raise RuntimeError('Next.js test server stopped before becoming ready.')
            try:
                urllib.request.urlopen(base_url, timeout=1)
                break
            except (urllib.error.URLError, TimeoutError, OSError):
                time.sleep(1)
        else:
            raise RuntimeError(f'Next.js test server did not start at {base_url}.')
        yield
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()


@pytest.fixture(scope='session')
def browser_context_args(browser_context_args):
    return {**browser_context_args, 'base_url': os.getenv('BASE_URL', 'http://127.0.0.1:3000')}
