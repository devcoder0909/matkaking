import fs from 'node:fs';
import path from 'node:path';

const SITE_HOST = 'sattamatkaresult.online';
const SITE_URL = `https://${SITE_HOST}`;
const INDEXNOW_KEY = 'e4f8c9a12b3d4e5f90123456789abcde';
const SITEMAP_PATH = path.resolve(process.cwd(), 'dist', 'sitemap-0.xml');

async function main() {
  if (!fs.existsSync(SITEMAP_PATH)) {
    console.error(`Sitemap not found at ${SITEMAP_PATH}. Run npm run build first.`);
    process.exit(1);
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(Boolean);

  if (urlList.length === 0) {
    console.error('No URLs found inside dist/sitemap-0.xml');
    process.exit(1);
  }

  const payload = {
    host: SITE_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: urlList.slice(0, 10000),
  };

  console.log(`Submitting ${payload.urlList.length} URLs to IndexNow...`);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
  if (!res.ok) {
    const text = await res.text();
    console.error(text);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
