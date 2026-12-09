const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /(?<!\d)(?:\+\s?|\b00\s?)?(?:\d[\s().-]*){7,}\d(?!\d)/g;
const DATE_PATTERN =
  /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;

const URL_PATTERN =
  /\b(?:https?:\/\/[^\s<>"')\]}]+(?<![.,;:!?])|www\.(?:[^\s<>"')\]}]+(?<![.,;:!?]))?|(?:wa\.me|t\.me|linktr\.ee)(?:\/[^\s<>"')\]}]+(?<![.,;:!?]))?)/gi;

const DOMAIN_TLD_PATTERN =
  /(?:\b[A-Z0-9-]+(?:\.[A-Z0-9-]+)*)?(?<![A-Za-z0-9])\.(?:com|fr|net|org|tr|dz)(?:\/[^\s<>"')\]}]+(?<![.,;:!?]))?(?![A-Za-z0-9])/gi;

const BLOCKED_KEYWORDS = [
  // Email providers
  "gmail", "yahoo", "hotmail", "outlook", "live", "msn", "icloud",
  "protonmail", "proton", "aol", "zoho", "yandex", "gmx", "wanadoo",
  "laposte", "arobase", "email", "e-mail", "courriel", "mail",

  // Messaging apps
  "whatsapp", "whats app", "watsapp", "wsp",
  "telegram", "viber", "signal", "wechat", "imo", "botim",
  "skype", "facetime", "discord", "sms", "texto", "numero", "numéro",
  "telephone", "téléphone", "portable",

  // Social media platforms
  "instagram", "insta", "facebook", "messenger", "tiktok", "tik tok",
  "snapchat", "snap", "linkedin", "twitter", "linktree",

  // Links and domains
  "http", "https", "point com", "point fr",
];

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");

// Sort longest first
const KEYWORD_PATTERN = new RegExp(
  `(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9])(?:${[...BLOCKED_KEYWORDS]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|")})(?![A-Za-zÀ-ÖØ-öø-ÿ0-9])`,
  "gi"
);

export function maskContactInformation(text: string) {
  return text
    .replace(EMAIL_PATTERN, "*****")
    .replace(URL_PATTERN, "*****")
    .replace(DOMAIN_TLD_PATTERN, "*****")
    .replace(PHONE_PATTERN, (match) =>
      DATE_PATTERN.test(match.trim()) ? match : "########"
    )
    .replace(KEYWORD_PATTERN, "*****");
}
