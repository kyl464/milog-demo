import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MiLog - AI-Powered Nutrition',
    short_name: 'MiLog',
    description: 'Track your meals with AI-powered nutrition detection. Log food, analyze macros, and reach your student health goals.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#11131e',
    theme_color: '#FF8FCD',
    orientation: 'portrait',
    icons: [
      {
        src: '/pwa-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/pwa-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/pwa-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
