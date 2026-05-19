import "server-only";

import { chromium } from "playwright";

// Renders a self-contained HTML document to a full-page PNG using a local
// headless Chromium. No external screenshot service / API key needed.
export async function renderHtmlToPng(
  html: string,
  opts: { width?: number } = {}
): Promise<{ png: Buffer; width: number; height: number }> {
  const width = opts.width ?? 1200;
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      deviceScaleFactor: 2,
    });
    // Generated HTML is self-contained, so the network goes idle immediately.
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
