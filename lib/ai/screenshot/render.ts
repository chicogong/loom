import "server-only";

// Renders a self-contained HTML document to a full-page PNG.
// Locally: bundled Playwright chromium. On Vercel/serverless: a Lambda-ready
// Chromium from @sparticuz/chromium driven by playwright-core.
const isServerless = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

async function launchBrowser() {
  if (isServerless) {
    const sparticuz = (await import("@sparticuz/chromium")).default;
    const { chromium } = await import("playwright-core");
    return chromium.launch({
      args: sparticuz.args,
      executablePath: await sparticuz.executablePath(),
      headless: true,
    });
  }
  const { chromium } = await import("playwright");
  return chromium.launch({ headless: true });
}

export async function renderHtmlToPng(
  html: string,
  opts: { width?: number } = {}
): Promise<{ png: Buffer; width: number; height: number }> {
  const width = opts.width ?? 1200;
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      deviceScaleFactor: 2,
    });
    // Generated HTML is self-contained (only Google Fonts hit the network).
    await page.setContent(html, { waitUntil: "networkidle", timeout: 15_000 });
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight
    );
    const png = await page.screenshot({ type: "png", fullPage: true });
    return { png: Buffer.from(png), width, height };
  } finally {
    await browser.close();
  }
}
