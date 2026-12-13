import { sectionIds, type SiteContent } from '../../../src/types/siteContent';
export class SiteError extends Error { constructor(public status: number, message: string) { super(message); } }
export function fail(message: string, status = 400): never { throw new SiteError(status, message); }
export function object(value: unknown, allowed: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail('Objeto inválido.');
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some(key => !allowed.includes(key))) fail('Campo não permitido.');
  return result;
}
export function text(value: unknown, max = 500, required = false): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || value.length > max || /[<>]/.test(value) || [...value].some(char => char.charCodeAt(0)<32 && ![9,10,13].includes(char.charCodeAt(0))) || (required && !value.trim())) return fail('Texto inválido.');
  return value.trim();
}
export function identifier(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value)) return fail('Identificador inválido.');
  return value;
}
export function mediaIdentifier(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)) return fail('Identificador de mídia inválido.');
  return value;
}
function integer(value: unknown, min: number, max: number): number {
  if (!Number.isInteger(value) || Number(value) < min || Number(value) > max) return fail('Número fora do limite.');
  return Number(value);
}
function bool(value: unknown): boolean { if (typeof value !== 'boolean') return fail('Valor booleano obrigatório.'); return value; }
function choice<T extends string>(value: unknown, values: readonly T[]): T {
  if (!values.includes(value as T)) return fail('Opção inválida.'); return value as T;
}
export function externalUrl(value: unknown, required = false): string | undefined {
  if (value === undefined && !required) return undefined;
  const raw = text(value, 2048, true)!;
  let url: URL; try { url = new URL(raw); } catch { return fail('URL inválida.'); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') || !host.includes('.') || host.endsWith('.local') || host.endsWith('.localhost') || host === 'localhost' || /^[\d.]+$/.test(host) || host.includes(':')) return fail('Somente links HTTPS externos válidos.');
  return url.href;
}
function schedule(value: Record<string, unknown>) {
  const date = (raw: unknown) => {
    if (raw === undefined) return undefined;
    if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(raw) || !Number.isFinite(Date.parse(raw))) return fail('Data UTC inválida.');
    const parsed = new Date(raw); if (parsed.toISOString().slice(0, 19) !== raw.slice(0, 19)) return fail('Data inexistente.');
    return parsed.toISOString();
  };
  const startsAt = date(value.startsAt), endsAt = date(value.endsAt);
  if (startsAt && endsAt && startsAt >= endsAt) fail('Fim deve ser posterior ao início.');
  return { enabled: bool(value.enabled), order: integer(value.order, 0, 10000), startsAt, endsAt };
}
function list(value: unknown, max: number): unknown[] { if (!Array.isArray(value) || value.length > max) return fail('Lista inválida ou muito grande.'); return value; }
function unique(items: { id: string }[]) { if (new Set(items.map(item => item.id)).size !== items.length) fail('Identificadores duplicados.'); }
export const emptyContent = (): SiteContent => ({ schemaVersion: 1, banners: [], products: [], sections: sectionIds.map((id, order) => ({ id, order, visible: true })), settings: { defaultDurationMs: 6500, defaultTransition: 'fade' } });
export function validateContent(raw: unknown): SiteContent {
  const root = object(raw, ['schemaVersion', 'banners', 'products', 'sections', 'settings']);
  if (root.schemaVersion !== 1) fail('Versão de schema não suportada.');
  const media = (value: unknown) => value === undefined ? undefined : mediaIdentifier(value);
  const common = ['id', 'enabled', 'order', 'startsAt', 'endsAt'];
  const banners = list(root.banners, 30).map(raw => {
    const b = object(raw, [...common, 'kind', 'title', 'subtitle', 'description', 'desktopMediaId', 'mobileMediaId', 'posterMediaId', 'alt', 'buttonLabel', 'destination', 'durationMs', 'transition', 'alignment', 'fit']);
    const kind = choice(b.kind, ['structured', 'art']);
    const desktopMediaId = media(b.desktopMediaId);
    if (kind === 'art' && !desktopMediaId) fail('Arte desktop obrigatória.');
    const buttonLabel = text(b.buttonLabel, 40), destination = externalUrl(b.destination);
    if (buttonLabel && !destination) fail('Botão exige destino válido.');
    return { id: identifier(b.id), ...schedule(b), kind, title: text(b.title, 100, true)!, subtitle: text(b.subtitle, 160), description: text(b.description, 600), desktopMediaId, mobileMediaId: media(b.mobileMediaId), posterMediaId: media(b.posterMediaId), alt: text(b.alt, 240, true)!, buttonLabel, destination, durationMs: integer(b.durationMs, 3000, 30000), transition: choice(b.transition, ['fade', 'slide', 'none']), alignment: choice(b.alignment, ['left', 'center', 'right']), fit: choice(b.fit, ['cover', 'contain']) };
  });
  const products = list(root.products, 100).map(raw => {
    const p = object(raw, [...common, 'projectRef', 'name', 'description', 'logoMediaId', 'promoMediaId', 'commercialUrl', 'buttonLabel', 'distributions']);
    const projectRef = p.projectRef === undefined ? undefined : identifier(p.projectRef);
    const name = text(p.name, 100), description = text(p.description, 600);
    if (!name && !projectRef) fail('Produto exige nome ou referência ao portfólio.');
    const distributions = list(p.distributions, 12).map(raw => {
      const d = object(raw, ['id', 'platform', 'url', 'officialSource', 'version', 'sha256']);
      const platform = choice(d.platform, ['windows', 'android', 'google-play', 'web']);
      const url = externalUrl(d.url, true)!, officialSource = externalUrl(d.officialSource, true)!;
      const version = text(d.version, 60), sha256 = text(d.sha256, 64);
      if ((platform === 'windows' || platform === 'android') && (!version || !/^[0-9a-f]{64}$/i.test(sha256 || ''))) fail('Binário exige versão e SHA-256 válidos.');
      if (platform === 'google-play' && new URL(url).hostname !== 'play.google.com') fail('Link Google Play inválido.');
      return { id: identifier(d.id), platform, url, officialSource, version, sha256 };
    });
    unique(distributions);
    return { id: identifier(p.id), ...schedule(p), projectRef, name, description, logoMediaId: media(p.logoMediaId), promoMediaId: media(p.promoMediaId), commercialUrl: externalUrl(p.commercialUrl), buttonLabel: text(p.buttonLabel,40), distributions };
  });
  const sections = list(root.sections, sectionIds.length).map(raw => {
    const s = object(raw, ['id', 'visible', 'order']);
    return { id: choice(s.id, sectionIds), visible: bool(s.visible), order: integer(s.order, 0, 100) };
  });
  unique(banners); unique(products); unique(sections);
  if (sections.length !== sectionIds.length || new Set(sections.map(s => s.order)).size !== sections.length) fail('Todas as seções devem existir e ter posições distintas.');
  const sorted = [...sections].sort((a,b) => a.order-b.order);
  if (sorted[0].id !== 'institutional' || sorted.at(-1)!.id !== 'contact' || !sorted[0].visible || !sorted.at(-1)!.visible) fail('Apresentação e contato são estruturais.');
  const settings = object(root.settings, ['defaultDurationMs', 'defaultTransition']);
  return { schemaVersion: 1, banners, products, sections, settings: { defaultDurationMs: integer(settings.defaultDurationMs, 3000, 30000), defaultTransition: choice(settings.defaultTransition, ['fade', 'slide', 'none']) } };
}
export function mediaReferences(content: SiteContent): string[] {
  return [...new Set([...content.banners.flatMap(b => [b.desktopMediaId, b.mobileMediaId, b.posterMediaId]), ...content.products.flatMap(p => [p.logoMediaId, p.promoMediaId])].filter((id): id is string => !!id))];
}
export function eligible(item: { enabled: boolean; startsAt?: string; endsAt?: string }, now = Date.now()): boolean {
  return item.enabled && (!item.startsAt || Date.parse(item.startsAt) <= now) && (!item.endsAt || now < Date.parse(item.endsAt));
}
