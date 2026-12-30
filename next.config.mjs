import nextConstants from 'next/constants.js'
import { withPayload } from '@payloadcms/next/withPayload'

const { PHASE_DEVELOPMENT_SERVER } = nextConstants

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER

  return withPayload(
    {
      distDir: isDev ? '.next-dev' : '.next',
      // Resolve metadata before sending HTML to avoid hydration differences in the metadata outlet.
      htmlLimitedBots: /.*/,
      images: {
        unoptimized: true,
      },
      experimental: {
        reactCompiler: false,
      },
    },
    { devBundleServerPackages: false },
  )
}
