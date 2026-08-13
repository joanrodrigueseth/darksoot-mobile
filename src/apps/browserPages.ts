/** Story / curated pages for the in-app browser (.local and in-app). */

export type BrowserPage = {
  host: string;
  title: string;
  /** Absolute https URL, or null when served as embedded HTML */
  url: string | null;
  html?: string;
  hint?: string;
};

const FINDRUBY_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>findruby.local</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0; font-family: ui-monospace, Menlo, Consolas, monospace;
    background: #07080c; color: #c8d0dc; line-height: 1.5;
  }
  header {
    padding: 18px 16px; border-bottom: 1px solid #1e2430;
    background: linear-gradient(180deg, #10131a, #07080c);
  }
  h1 { margin: 0; font-size: 18px; color: #7dd3fc; letter-spacing: 0.04em; }
  .sub { color: #6b7280; font-size: 12px; margin-top: 6px; }
  main { padding: 16px; max-width: 720px; }
  .card {
    background: #12151c; border: 1px solid #232836; border-radius: 12px;
    padding: 14px; margin-bottom: 12px;
  }
  .tag {
    display: inline-block; font-size: 11px; color: #0a0a0c;
    background: #5ce1ff; border-radius: 999px; padding: 2px 8px; font-weight: 700;
  }
  a { color: #5ce1ff; }
  .muted { color: #8b919c; font-size: 13px; }
  code { color: #f9a8d4; }
</style>
</head>
<body>
  <header>
    <h1>findruby.local</h1>
    <div class="sub">índice · fórum · rastro</div>
  </header>
  <main>
    <div class="card">
      <span class="tag">AVISO</span>
      <p class="muted" style="margin:10px 0 0">
        Este espelho não é indexado. Tráfego pode ser observado.
      </p>
    </div>
    <div class="card">
      <strong>Últimas pistas</strong>
      <ul>
        <li>mencões a <code>carvão</code> e <code>fumaça</code></li>
        <li>arquivo criptografado: <code>ruby_pendrive.enc</code></li>
        <li>contato: Lowe</li>
      </ul>
    </div>
    <div class="card">
      <strong>Links</strong>
      <p class="muted">
        Tente também <code>soot.local</code> ou um site https normal na barra de endereço.
      </p>
    </div>
  </main>
</body>
</html>`;

const SOOT_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>soot.local</title>
<style>
  body { margin:0; font-family: system-ui, sans-serif; background:#0b0c10; color:#e5e7eb; }
  .wrap { padding: 24px 18px; }
  h1 { font-weight: 300; letter-spacing: 0.12em; color:#9ca3af; }
  p { color:#9ca3af; line-height:1.6; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>SOOT // LOCAL</h1>
    <p>Nó espelho offline. Sem conteúdo público.</p>
    <p>Se você chegou aqui, continue a história no chat.</p>
  </div>
</body>
</html>`;

export const CURATED_PAGES: BrowserPage[] = [
  {
    host: 'findruby.local',
    title: 'findruby.local',
    url: null,
    html: FINDRUBY_HTML,
    hint: 'Fórum da história',
  },
  {
    host: 'soot.local',
    title: 'soot.local',
    url: null,
    html: SOOT_HTML,
    hint: 'Espelho Darksoot',
  },
  {
    host: 'example.com',
    title: 'example.com',
    url: 'https://example.com',
    hint: 'Página de teste',
  },
  {
    host: 'duckduckgo.com',
    title: 'duckduckgo.com',
    url: 'https://duckduckgo.com',
    hint: 'Busca',
  },
];

export function resolveBrowserTarget(raw: string): {
  kind: 'remote' | 'local';
  uri: string;
  displayUrl: string;
  blocked?: boolean;
  reason?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      kind: 'local',
      uri: '',
      displayUrl: '',
      blocked: true,
      reason: 'Digite um endereço',
    };
  }

  let input = trimmed;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(input)) {
    input = `https://${input}`;
  }

  try {
    const u = new URL(input);
    const host = u.hostname.toLowerCase();

    const curated = CURATED_PAGES.find(
      (p) => p.host === host || host.endsWith(`.${p.host}`),
    );
    if (curated?.html) {
      return {
        kind: 'local',
        uri: `data:text/html;charset=utf-8,${encodeURIComponent(curated.html)}`,
        displayUrl: curated.host,
      };
    }

    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return {
        kind: 'remote',
        uri: '',
        displayUrl: trimmed,
        blocked: true,
        reason: 'Só http/https são suportados',
      };
    }

    // Allowlist: curated remotes OR any https for "simple browser"
    // User asked for specific pages via URL — allow https + known locals.
    return {
      kind: 'remote',
      uri: u.toString(),
      displayUrl: u.toString(),
    };
  } catch {
    return {
      kind: 'remote',
      uri: '',
      displayUrl: trimmed,
      blocked: true,
      reason: 'URL inválida',
    };
  }
}
