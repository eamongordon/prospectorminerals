const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
    cacheComponents: true,
    // Off so a URL that doesn't exist still answers with a real 404; with it on, the
    // shared page shell is sent first and the status is already 200 by then.
    partialPrefetching: false,
    experimental: {
        // caps the build's worker processes, which each open their own database connections
        cpus: 4,
    },
    cacheLife: {
        // database content: served from cache, refreshed in the background every 15 minutes
        content: { stale: 300, revalidate: 900, expire: 86400 },
    },
    images: {
        remotePatterns: [
            { hostname: "lh3.googleusercontent.com", pathname: '/a/**' },
        ],
        qualities: [25, 50, 75]
    },
    webpack: (config) => {
        config.resolve.alias['@tiptap/pm/view$'] = path.join(__dirname, 'lib/prosemirror-view-compat.mjs');
        return config;
    },
    async redirects() {
        return [
            // the bare domain always lands on www
            {
                source: '/:path*',
                has: [{ type: 'host', value: 'prospectorminerals.com' }],
                destination: 'https://www.prospectorminerals.com/:path*',
                permanent: true,
            },
            // old addresses Google still visits
            { source: '/home', destination: '/', permanent: true },
            { source: '/mineral-database/sal-ammoniac', destination: '/minerals/salammoniac', permanent: true },
            { source: '/minerals/sal-ammoniac', destination: '/minerals/salammoniac', permanent: true },
            { source: '/articles/native-elements-minerals', destination: '/articles/native-elements-mineral-classes', permanent: true },
            { source: '/articles/halide-minerals', destination: '/articles/halides-mineral-classes', permanent: true },
            { source: '/articles/oxide-minerals', destination: '/articles/oxides-mineral-classes', permanent: true },
            { source: '/articles/phosphate-minerals', destination: '/articles/phosphates-mineral-classes', permanent: true },
            {
                source: '/post/:path*',
                destination: '/articles/:path*',
                permanent: true,
            },
            {
                source: '/learn',
                destination: '/#explore',
                permanent: false,
            },
            {
                source: '/about-minerals',
                destination: '/minerals',
                permanent: true,
            },
            {
                source: '/mineral-database',
                destination: '/minerals',
                permanent: true,
            },
            {
                source: '/mineral-database/:path*',
                destination: '/minerals/:path*',
                permanent: true,
            },
            {
                source: '/about-localities',
                destination: '/localities',
                permanent: true,
            },
            {
                source: '/locality-database',
                destination: '/localities',
                permanent: true,
            },
            {
                source: '/locality-database/:path*',
                destination: '/localities/:path*',
                permanent: true,
            },
            {
                source: '/locality-map',
                destination: '/localities',
                permanent: true,
            },
            {
                source: '/galleries/:path*',
                destination: '/photos?search=:path*',
                permanent: false,
            }
        ]
    },
}

const withBundleAnalyzer = require('@next/bundle-analyzer')({
    enabled: process.env.ANALYZE === 'true',
})

module.exports = withBundleAnalyzer(nextConfig);
