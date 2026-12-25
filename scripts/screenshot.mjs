/**
 * Regenerates the images in docs/ from a running build.
 *
 *   npm run preview            # in one shell
 *   npm run screenshots        # in another
 *
 * Set CHROME_PATH if Chrome is not at the default location.
 */
import puppeteer from 'puppeteer-core'

const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
const url = process.argv[2] ?? 'http://localhost:4173'

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
})

async function capture(name, width, height, dark = false) {
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 2 })
  await page.goto(url, { waitUntil: 'networkidle0' })
  if (dark) {
    await page.click('.icon-button')
  }
  await new Promise((resolve) => setTimeout(resolve, 1000))
  await page.screenshot({ path: `docs/${name}.png`, fullPage: true })
  await page.close()
}

await capture('desktop-light', 1440, 900)
await capture('desktop-dark', 1440, 900, true)
await capture('mobile', 390, 844)

await browser.close()
console.log('docs screenshots updated')
