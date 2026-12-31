import { cacheLife, cacheTag } from 'next/cache';
import prisma from '@/lib/prisma';
import { baseUrl } from '@/lib/utils';
import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Rebuilt at most once a day so pages added to the database appear without a deploy.
    'use cache';
    cacheLife('days');
    cacheTag('minerals');

    const pages = await prisma.mineral.findMany({
        select: {
            slug: true
        }
    });

    return [
        {
            url: `${baseUrl}/minerals`
        },
        ...pages.map((page) => ({
            url: `${baseUrl}/minerals/${page.slug}`
        })),
    ]
}