import fs from 'node:fs';
import path from 'node:path';

const indexPath = path.resolve(process.cwd(), 'dist', 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found — run expo export --platform web first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Ensure viewport-fit=cover so iPhone notch/Dynamic Island safe areas work in standalone mode
html = html.replace(
  /<meta name="viewport" content="[^"]*"\s*\/?>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no, viewport-fit=cover" />',
);

const pwaTags = `
  <link rel="manifest" href="/manifest.json" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="TillThen" />
  <meta name="theme-color" content="#FAF7F2" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)" />
`;

if (!html.includes('rel="apple-touch-icon"')) {
  html = html.replace('</head>', `${pwaTags}</head>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Injected iPhone PWA meta tags into dist/index.html');
