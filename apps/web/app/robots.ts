import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/in-admin', '/dashboard/', '/api/', '/checkout'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
