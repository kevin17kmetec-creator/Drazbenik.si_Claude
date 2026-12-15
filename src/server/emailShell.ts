// Deutscher Kommentar: Einheitlicher Rahmen (Farben und Aufbau der Plattform) fuer alle E-Mails, die nicht ueber eine React-Vorlage erzeugt werden

const SITE = (process.env.APP_URL || process.env.VITE_APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://drazbe.eu').replace(/\/+$/, '');
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const BASE_STYLES: Record<string, string> = {
  p: 'margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#CBD5E1',
  h1: 'margin:0 0 16px 0;font-size:22px;line-height:1.3;font-weight:800;color:#FFFFFF',
  h2: 'margin:0 0 16px 0;font-size:20px;line-height:1.3;font-weight:800;color:#FFFFFF',
  h3: 'margin:0 0 14px 0;font-size:17px;line-height:1.35;font-weight:800;color:#FFFFFF',
  h4: 'margin:0 0 12px 0;font-size:15px;line-height:1.4;font-weight:800;color:#FFFFFF',
  ul: 'margin:0 0 14px 0;padding:0 0 0 20px;color:#CBD5E1',
  ol: 'margin:0 0 14px 0;padding:0 0 0 20px;color:#CBD5E1',
  li: 'margin:0 0 6px 0;font-size:15px;line-height:1.6;color:#CBD5E1',
  strong: 'color:#FFFFFF',
  b: 'color:#FFFFFF',
  a: 'color:#FEBA4F;font-weight:700;text-decoration:underline',
  td: 'font-size:14px;line-height:1.5;color:#CBD5E1',
  th: 'font-size:12px;line-height:1.5;color:#94A3B8;text-align:left',
  blockquote: 'margin:0 0 16px 0;padding:14px 16px;background-color:#111C3D;border-left:3px solid #FEBA4F;border-radius:10px;font-size:15px;line-height:1.6;color:#FFFFFF',
  hr: 'border:none;border-top:1px solid #1E2A4A;margin:20px 0'
};

const BUTTON_STYLE = 'display:inline-block;background-color:#FEBA4F;color:#0A1128;font-size:14px;font-weight:800;text-decoration:none;padding:14px 28px;border-radius:12px';

function luminance(hex: string): number {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.substring(0, 2), 16) || 0;
  const g = parseInt(h.substring(2, 4), 16) || 0;
  const b = parseInt(h.substring(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// Deutscher Kommentar: Dunkle Schriftfarben und helle Hintergruende passen nicht zur dunklen Karte und werden entfernt bzw. angepasst
function adaptInlineStyle(style: string): string {
  return style
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((decl) => {
      const idx = decl.indexOf(':');
      if (idx < 0) return decl;
      const prop = decl.substring(0, idx).trim().toLowerCase();
      const val = decl.substring(idx + 1).trim();
      const hex = val.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (prop === 'font-family') return '';
      if (prop === 'color' && hex && luminance(val) < 0.55) return '';
      if ((prop === 'background' || prop === 'background-color') && hex && luminance(val) > 0.7) return 'background-color:#111C3D';
      if (prop.startsWith('border') && /#(e2e8f0|cbd5e1|f1f5f9|e5e7eb|ddd|eee|ccc)/i.test(val)) return `${prop}:${val.replace(/#[0-9a-f]{3,6}/i, '#1E2A4A')}`;
      return `${prop}:${val}`;
    })
    .filter(Boolean)
    .join(';');
}

function styleContent(html: string): string {
  // Deutscher Kommentar: Zuerst vorhandene Inline-Styles anpassen
  let out = html.replace(/style\s*=\s*"([^"]*)"/gi, (_m, st: string) => `style="${adaptInlineStyle(st)}"`);
  // Deutscher Kommentar: Danach jedem bekannten Element die Grundgestaltung geben (eigene Angaben haben Vorrang)
  out = out.replace(/<(p|h1|h2|h3|h4|ul|ol|li|strong|b|a|td|th|blockquote|hr)(\s[^<>]*?)?(\/?)>/gi, (_m, tag: string, attrs: string = '', close: string) => {
    const t = tag.toLowerCase();
    let a = attrs || '';
    const isButton = t === 'a' && /data-btn/i.test(a);
    const base = isButton ? BUTTON_STYLE : BASE_STYLES[t];
    if (/style\s*=\s*"/i.test(a)) {
      a = a.replace(/style\s*=\s*"([^"]*)"/i, (_s, st: string) => `style="${base}${st && !isButton ? ';' + st : ''}"`);
    } else {
      a = `${a} style="${base}"`;
    }
    if (t === 'a' && !/target\s*=/.test(a)) a += ' target="_blank"';
    return `<${tag}${a}${close}>`;
  });
  return out;
}

const escapeHtml = (s: string) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);

export function isFullEmailDocument(html: string): boolean {
  return /<!doctype|<html[\s>]/i.test(html || '');
}

// Deutscher Kommentar: Verpackt einfachen HTML-Inhalt in den Rahmen der Plattform (Logo, dunkle Karte, Fusszeile)
export function wrapInBrandShell(innerHtml: string, subject?: string): string {
  if (!innerHtml || isFullEmailDocument(innerHtml)) return innerHtml;
  const content = styleContent(innerHtml.trim());
  const hasHeading = /<h[1-4][\s>]/i.test(content);
  const cleanSubject = String(subject || '').replace(/\s*[-–|]\s*(dražbenik\.si|drazbenik\.si|drazbe\.si|drazbe\.eu)\s*$/i, '').trim();
  const heading = !hasHeading && cleanSubject ? `<h1 style="${BASE_STYLES.h1}">${escapeHtml(cleanSubject)}</h1>` : '';
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="sl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>${escapeHtml(cleanSubject || 'dražbenik.si')}</title>
</head>
<body style="margin:0;padding:0;background-color:#050914;font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(cleanSubject)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#050914;">
<tr><td align="center" style="padding:40px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;">
<tr><td align="center" style="padding:0 0 24px 0;">
<div style="font-size:28px;font-weight:900;color:#FFFFFF;letter-spacing:-0.5px;line-height:1.2;">dražbenik<span style="color:#FEBA4F;">.si</span></div>
<div style="font-size:11px;font-weight:700;color:#94A3B8;letter-spacing:1px;text-transform:uppercase;margin-top:4px;">Slovenska dražbena platforma</div>
</td></tr>
<tr><td style="background-color:#0A1128;border:1px solid #1E2A4A;border-radius:24px;padding:32px 28px 22px 28px;font-family:${FONT};font-size:15px;line-height:1.65;color:#CBD5E1;">
<div style="height:4px;width:44px;background-color:#FEBA4F;border-radius:4px;margin:0 0 20px 0;font-size:0;line-height:0;">&nbsp;</div>
${heading}
${content}
</td></tr>
<tr><td align="center" style="padding:24px 16px 0 16px;font-family:${FONT};">
<div style="font-size:12px;line-height:1.6;color:#64748B;">To je samodejno sistemsko obvestilo spletne platforme <a href="${SITE}" target="_blank" style="color:#FEBA4F;text-decoration:none;font-weight:700;">dražbenik.si</a>.</div>
<div style="font-size:12px;line-height:1.6;color:#64748B;margin-top:6px;">Nastavitve prejemanja e-poštnih obvestil lahko kadar koli uredite v svojem <a href="${SITE}/nastavitve" target="_blank" style="color:#FEBA4F;text-decoration:none;font-weight:700;">uporabniškem profilu</a>.</div>
<div style="font-size:11px;line-height:1.6;color:#475569;margin-top:14px;">© ${year} dražbenik.si. Vse pravice pridržane.</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
