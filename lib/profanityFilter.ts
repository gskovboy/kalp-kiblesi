/**
 * Turkish & English profanity / slang / hate-speech filter for Dua Kardeşliği.
 * Designed to catch obfuscations (leetspeak, inserted punctuation, repeated letters)
 * while avoiding false positives on everyday Turkish and Islamic words
 * (e.g., amin, eksik, zikir, fikir, sıkıntı, samimi, ikram, selam, imam).
 */

export interface ProfanityCheckResult {
  hasProfanity: boolean;
  reason?: string;
}

const TURKISH_LOWER_MAP: Record<string, string> = {
  '\u0130': 'i', // İ
  'I': '\u0131', // I -> ı
  '\u015e': '\u015f', // Ş -> ş
  '\u011e': '\u011f', // Ğ -> ğ
  '\u00dc': '\u00fc', // Ü -> ü
  '\u00d6': '\u00f6', // Ö -> ö
  '\u00c7': '\u00e7', // Ç -> ç
};

function toTurkishLower(input: string): string {
  return input
    .replace(/[\u0130I\u015e\u011e\u00dc\u00d6\u00c7]/g, (ch) => TURKISH_LOWER_MAP[ch] ?? ch)
    .toLowerCase();
}

function normalizeTurkishPreservingDotlessI(input: string): string {
  return toTurkishLower(input)
    .normalize('NFKC')
    .replace(/[\u0307]/g, '') // strip combining dot above
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/\u015f/g, 's')
    .replace(/\u011f/g, 'g')
    .replace(/\u00fc/g, 'u')
    .replace(/\u00f6/g, 'o')
    .replace(/\u00e7/g, 'c');
}

function collapseRepeats(word: string): string {
  return word.replace(/([a-z\u0131])\1{2,}/g, '$1$1').replace(/([a-z\u0131])\1+/g, '$1');
}

// High-confidence whole words or root+suffix patterns (with Turkish 'ı' preserved separately from 'i')
const WORD_PATTERNS: RegExp[] = [
  // Profanity & insults (TR)
  /^amk+$/,
  /^aq+$/,
  /^mk+$/,
  /^o+c+$/,
  /^amc[i\u0131]k/,
  /^am\u0131n(a|da|dan|i|\u0131)?$/,
  /^am[i\u0131]n[a\u0131]?(koy|kod|s[i\u0131]k|sok)/,
  /^am[u\u00fc]n[a\u0131]/,
  /^orosp[u\u0131]/,
  /^orosb[u\u0131]/,
  /^kahpe/,
  /^kaltak/,
  /^surtuk/,
  /^pezevenk/,
  /^pezeveng/,
  /^gavat/,
  /^yavsak/,
  /^yarr?ak/,
  /^yarr?ag/,
  /^tass?ak/,
  /^tasak/,
  /^got(u|un|um|e|ler|veren|lek)?$/,
  /^gotveren/,
  /^pic(in|im|ler|i|e)?$/,
  /^sik(im|in|ik|ti|tir|er|eyim|em|is|iyor|mis|ecek|me|le|eyd)?$/,
  /^siktir/,
  /^sikerim/,
  /^sikeyim/,
  /^sikis/,
  /^sikik/,
  /^ibne/,
  /^pust/,
  /^fahise/,
  /^escort$/,
  /^eskort$/,
  /^dalyarak/,
  /^dangalak/,
  /^gerizekal/,
  /^salak(lar|ca|lik|sin|s[i\u0131]n)?$/,
  /^aptal(lar|ca|lik|sin|s[i\u0131]n)?$/,
  /^ahmak(lar|ca|lik|sin|s[i\u0131]n)?$/,
  /^serefsiz/,
  /^namussuz/,
  /^haysiyetsiz/,
  /^alcak(lar|s[i\u0131]n)?$/,
  /^bok(tan|lu|um|un|a|u)?$/,
  /^s[i\u0131]c(ayim|im|arim|ti|mak)?$/,
  /^osuru/,
  /^z[i\u0131]kk[i\u0131]m/,
  /^lan$/,
  /^ulan$/,
  /^amcik/,
  /^yarak/,
  /^dallama/,
  /^zibidi/,
  /^denyo/,
  /^lavuk/,
  /^kekol?$/,
  /^manyak(lar|s[i\u0131]n)?$/,

  // English profanity
  /^fuck/,
  /^shit/,
  /^bitch/,
  /^asshole/,
  /^bastard/,
  /^whore/,
  /^slut/,
  /^cunt/,
  /^dick(head)?$/,
  /^pussy/,
  /^nigg(er|a)/,
  /^fagg?ot/,
  /^motherfucker/,
];

// Severe phrases checked on space-stripped text to catch obfuscation like "o r o s p u", "s.i.k.t.i.r"
const SEVERE_COMPACT_SUBSTRINGS: string[] = [
  'orospu',
  'orosbu',
  'pezevenk',
  'yavsak',
  'amcik',
  'aminakoy',
  'siktir',
  'sikeyim',
  'sikerim',
  'gotveren',
  'dalyarak',
  'yarrak',
  'tassak',
  'gerizekali',
  'motherfucker',
  'asshole',
];

export function containsProfanity(text: string): boolean {
  if (!text || !text.trim()) return false;

  const normalized = normalizeTurkishPreservingDotlessI(text);

  // 1. Token-based check (handles normal words + punctuation separated variants)
  const rawTokens = normalized.split(/[^a-z\u0131]+/).filter(Boolean);
  for (const token of rawTokens) {
    const collapsed = collapseRepeats(token);
    if (WORD_PATTERNS.some((re) => re.test(token) || re.test(collapsed))) {
      return true;
    }
  }

  // 1b. Catch 2-letter separated insults like "o.ç" / "o ç" / "a.q"
  if (/(?:^|[^a-z\u0131])(o[\s._*-]+c|a[\s._*-]+q)(?=$|[^a-z\u0131])/.test(normalized)) {
    return true;
  }

  // 2. Check consecutive single-character separated obfuscation (e.g. "s i k t i r", "a.m.k")
  const obfuscatedRuns = normalized.match(/(?:^|[^a-z\u0131])(?:[a-z\u0131][\s._*-]+){2,}[a-z\u0131](?=$|[^a-z\u0131])/g);
  if (obfuscatedRuns) {
    for (const run of obfuscatedRuns) {
      const joined = run.replace(/[^a-z\u0131]/g, '');
      const joinedCollapsed = collapseRepeats(joined);
      if (
        WORD_PATTERNS.some((re) => re.test(joined) || re.test(joinedCollapsed)) ||
        SEVERE_COMPACT_SUBSTRINGS.some((s) => joined.includes(s) || joinedCollapsed.includes(s))
      ) {
        return true;
      }
    }
  }

  // 3. Compact check for severe multi-letter insults hidden with punctuation (e.g. "s.i.k.t.i.r")
  const compact = normalized.replace(/[^a-z\u0131]/g, '');
  const compactCollapsed = collapseRepeats(compact);
  if (
    SEVERE_COMPACT_SUBSTRINGS.some(
      (bad) => compact.includes(bad) || compactCollapsed.includes(bad)
    )
  ) {
    return true;
  }

  return false;
}

export function validateDuaText(
  content: string,
  authorName?: string
): ProfanityCheckResult {
  if (containsProfanity(content)) {
    return {
      hasProfanity: true,
      reason:
        'Paylaşımınız uygunsuz veya argo ifadeler içerdiği için gönderilemedi. Lütfen düzenleyip tekrar deneyin.',
    };
  }

  if (authorName && containsProfanity(authorName)) {
    return {
      hasProfanity: true,
      reason:
        'Kullanıcı adı uygunsuz veya argo ifadeler içeremez. Lütfen düzenleyip tekrar deneyin.',
    };
  }

  return { hasProfanity: false };
}
