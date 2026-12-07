import { MetadataRoute } from 'next';

// Privatni dijelovi (nalog, admin, API) ne treba da budu u pretrazi.
const PRIVATE_PATHS = ['/admin', '/api/', '/portal', '/profil', '/izdavanje', '/prihvati-uslove', '/recovery', '/reset-lozinke'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      // Eksplicitno dozvoli vodeće AI botove
      {
        userAgent: ['GPTBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'],
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: 'https://diploma.ba/sitemap.xml',
  };
}
