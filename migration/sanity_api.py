"""Minimal Sanity HTTP client for the migration (assets + mutations).

The write token is never stored here. Set SANITY_WRITE_TOKEN, or run where a proxy injects the
Authorization header for <project>.api.sanity.io (the placeholder bearer is then replaced).
"""
import hashlib
import json
import mimetypes
import os
import pathlib

import requests

PROJECT = os.environ.get('NEXT_PUBLIC_SANITY_PROJECT_ID', '3wnr044z')
DATASET = os.environ.get('NEXT_PUBLIC_SANITY_DATASET', 'production')
API = f'https://{PROJECT}.api.sanity.io/v2025-01-01'
TOKEN = os.environ.get('SANITY_WRITE_TOKEN', 'proxy-injected')
CA = os.environ.get('REQUESTS_CA_BUNDLE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else True)

OUT = pathlib.Path(__file__).parent / 'out'
OUT.mkdir(exist_ok=True)
CACHE_FILE = OUT / 'assets.json'
_cache = json.loads(CACHE_FILE.read_text()) if CACHE_FILE.exists() else {}

session = requests.Session()
session.headers['Authorization'] = f'Bearer {TOKEN}'
session.verify = CA


def query(groq, params=None):
    p = {'query': groq}
    for k, v in (params or {}).items():
        p[f'${k}'] = json.dumps(v)
    r = session.get(f'{API}/data/query/{DATASET}', params=p, timeout=60)
    r.raise_for_status()
    return r.json()['result']


def mutate(mutations, dry_run=False):
    if not mutations:
        return None
    out = []
    for i in range(0, len(mutations), 100):
        r = session.post(f'{API}/data/mutate/{DATASET}', params={'dryRun': str(dry_run).lower(), 'returnIds': 'true'},
                         json={'mutations': mutations[i:i + 100]}, timeout=120)
        if r.status_code >= 400:
            raise RuntimeError(f'mutate failed {r.status_code}: {r.text[:2000]}')
        out.append(r.json())
    return out


def upload(path, kind='images'):
    """Upload a file once (cached by content hash) and return the asset document id."""
    path = pathlib.Path(path)
    data = path.read_bytes()
    key = f'{kind}:{hashlib.sha1(data).hexdigest()}'
    if key in _cache:
        return _cache[key]
    ctype = mimetypes.guess_type(path.name)[0] or ('image/webp' if path.suffix == '.webp' else 'application/octet-stream')
    r = session.post(f'{API}/assets/{kind}/{DATASET}', params={'filename': path.name}, data=data,
                     headers={'Content-Type': ctype}, timeout=300)
    if r.status_code >= 400:
        raise RuntimeError(f'upload {path} failed {r.status_code}: {r.text[:500]}')
    asset_id = r.json()['document']['_id']
    _cache[key] = asset_id
    CACHE_FILE.write_text(json.dumps(_cache, indent=1))
    return asset_id
