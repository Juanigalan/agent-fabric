from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import sys

ROOT = Path(__file__).resolve().parent
# Browser path: prefer a local Playwright install; fallback to system Chromium.
if sys.platform == 'linux':
    BROWSER = '/opt/pw-browsers/chromium-1228/chrome-linux64/chrome'
elif sys.platform == 'darwin':
    BROWSER = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
else:
    BROWSER = None  # Let Playwright resolve on Windows

with sync_playwright() as p:
    browser_kwargs = {'headless': True, 'args': ['--no-sandbox']}
    if BROWSER:
        browser_kwargs['executable_path'] = BROWSER
    browser = p.chromium.launch(**browser_kwargs)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
    errors = []
    page.on('console', lambda m: errors.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

    page.goto('http://127.0.0.1:8080', wait_until='networkidle')
    page.evaluate('localStorage.clear()')
    page.reload(wait_until='networkidle')
    assert page.locator('.role-card').count() == 4
    assert 'listas para desarrollar' in page.locator('h1').inner_text()

    page.locator('[data-role="business"]').click()
    assert page.locator('.page-title h2').inner_text() == 'Análisis inteligente de reclamos'
    # Business role now sees: Overview, Discovery, Business Model, Requirements, Validation.
    assert page.locator('.nav-btn').count() == 5
    page.screenshot(path=ROOT / 'overview.png', full_page=True)

    page.locator('.nav-btn[data-page="discoveryCall"]').click()
    assert page.locator('h2').first.inner_text() == 'Discovery'
    assert page.locator('.detected-item').count() == 11
    page.screenshot(path=ROOT / 'discovery.png', full_page=True)

    page.locator('[data-action="change-role"]').click()
    page.locator('[data-role="reviewer"]').click()
    page.locator('.nav-btn[data-page="validation"]').click()
    assert page.locator('[data-action="resolve-decision"]').count() == 3
    # Resolve the two blockers and the documented assumption for a clean final package.
    while page.locator('[data-action="resolve-decision"]').count():
        page.locator('[data-action="resolve-decision"]').first.click()
    page.locator('.nav-btn[data-page="ready"]').click()
    score = page.locator('.readiness-score-inner strong').inner_text()
    assert score == '18/18', f'score inesperado: {score}'
    assert 'READY TO BUILD' in page.locator('.gate-banner').inner_text()
    page.screenshot(path=ROOT / 'ready.png', full_page=True)

    with page.expect_download() as download_info:
        page.locator('[data-action="export-package"]').first.click()
    download = download_info.value
    zip_path = ROOT / download.suggested_filename
    download.save_as(zip_path)
    assert zip_path.exists() and zip_path.stat().st_size > 2000
    with ZipFile(zip_path) as zf:
        names = zf.namelist()
        assert any(name.endswith('README.md') for name in names)
        assert any(name.endswith('canonical-spec.json') for name in names)
        assert any(name.endswith('decisions.md') for name in names)
        assert any(name.endswith('traceability.json') for name in names)
        assert any(name.endswith('genesis-design.json') for name in names)
        assert any(name.endswith('business-model-canvas.md') for name in names)
        readme_name = next(name for name in names if name.endswith('README.md'))
        assert 'AI Development Package' in zf.read(readme_name).decode()

    assert not errors, errors
    print('PASS: role navigation, discovery, readiness gate and package export')
    print(f'Package: {zip_path.name} ({zip_path.stat().st_size} bytes, {len(names)} files)')
    browser.close()
