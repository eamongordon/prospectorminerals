import { cacheLife, cacheTag } from 'next/cache';
import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma';
import { baseUrl } from '@/lib/utils';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Rebuilt at most once a day so pages added to the database appear without a deploy.
    'use cache';
    cacheLife('days');
    cacheTag('posts');

    const pages = await prisma.post.findMany({
        select: {
            slug: true,
            updatedAt: true
        }
    });
    return [
        {
            url: `${baseUrl}/articles`
        },
        ...pages.map((page) => ({
            url: `${baseUrl}/articles/${page.slug}`,
            lastModified: page.updatedAt
        })),
    ]
}