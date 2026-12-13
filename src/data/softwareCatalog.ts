export const platforms = [
  { id: 'windows', label: 'Windows', empty: 'Nenhum instalador oficial para Windows disponibilizado no momento.' },
  { id: 'android', label: 'Android / APK', empty: 'Nenhum APK oficial disponibilizado no momento.' },
  { id: 'google-play', label: 'Google Play', empty: 'Nenhum link oficial da Google Play disponibilizado no momento.' },
  { id: 'web', label: 'Web', empty: 'Nenhum acesso web disponibilizado no momento.' },
] as const;
export type Platform = typeof platforms[number]['id'];
type BaseDistribution = { url: string; officialSource: string; version?: string };
export type Distribution = BaseDistribution & (
  | { platform: 'web' | 'google-play'; sha256?: never }
  | { platform: 'windows' | 'android'; version: string; sha256: string }
);
export type Software = {
  id: string;
  name: string;
  description: string;
  icon: 'cart' | 'clock' | 'wallet';
  iconUrl?: string;
  distributions: Distribution[];
};

// Only links already confirmed in the approved reference. No release files supplied.
export const softwareCatalog: Software[] = [
  { id: 'pdv-acs', name: 'PDV ACS', description: 'Vendas, caixa e estoque em um só sistema.', icon: 'cart', distributions: [{ platform: 'web', url: 'https://pdvacs.acstech.dev.br/', officialSource: 'https://pdvacs.acstech.dev.br/' }] },
  { id: 'ta-no-ponto', name: 'Tá no Ponto', description: 'Registro de jornada e gestão da equipe.', icon: 'clock', distributions: [{ platform: 'web', url: 'https://ponto.acstech.dev.br/', officialSource: 'https://ponto.acstech.dev.br/' }] },
  { id: 'no-bolso', name: 'No Bolso', description: 'Controle de finanças pessoais.', icon: 'wallet', distributions: [{ platform: 'web', url: 'https://nobolso.acstech.dev.br/', officialSource: 'https://nobolso.acstech.dev.br/' }] },
];

const https = (value: string) => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
};
export function isDistributionAvailable(distribution: Distribution): boolean {
  if (!https(distribution.url) || !https(distribution.officialSource)) return false;
  if (distribution.platform === 'google-play' && new URL(distribution.url).hostname !== 'play.google.com') return false;
  if (distribution.platform === 'windows' || distribution.platform === 'android') {
    return !!distribution.version?.trim() && /^[a-f0-9]{64}$/i.test(distribution.sha256 || '');
  }
  return true;
}
export const promotionSlides = softwareCatalog.map(software => ({
  id: software.id, title: software.name, description: software.description,
  url: software.distributions.find(distribution => distribution.platform === 'web')!.url,
}));
