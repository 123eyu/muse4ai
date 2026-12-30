import asyncio
import json
import sys
from playwright.async_api import async_playwright, expect

async def main():
    url, choice = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await (await browser.new_context(locale='en-US', viewport={'width':1280,'height':1800})).new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        try:
            await page.goto(url)
            read = page.get_by_role('radio', name='View only', exact=False)
            gen = page.get_by_role('radio', name='View and create', exact=False)
            await expect(read).to_be_visible()
            await expect(read).not_to_be_checked()
            await expect(gen).not_to_be_checked()
            await page.get_by_role('radio', name='View only' if choice == 'read' else 'View and create').check()
            await page.get_by_role('checkbox', name='Status only over MCP').check()
            await page.screenshot(path=str(__import__('pathlib').Path(__file__).parent / 'consent.png'))
            print('READY', flush=True)
            code = sys.stdin.readline().strip()
            await page.get_by_label('Confirmation code', exact=True).fill(code)
            await page.get_by_role('button', name='Allow connection', exact=True).click()
            await expect(page.get_by_text('connected', exact=True)).to_be_visible()
            assert not errors, errors
            print(json.dumps({'final':page.url, 'errors':errors}), flush=True)
        except Exception:
            print(await page.locator('body').aria_snapshot(), file=sys.stderr)
            raise
        finally:
            await browser.close()

asyncio.run(main())
