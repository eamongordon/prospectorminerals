import { cacheLife, cacheTag } from 'next/cache';
import prisma from '@/lib/prisma';
import { baseUrl } from '@/lib/utils';
import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Rebuilt at most once a day so pages added to the database appear without a deploy.
    'use cache';
    cacheLife('days');
    cacheTag('photos');

    const pages = await prisma.photo.findMany({
        select: {
            id: true
        }
    });

    return [
        {
            url: `${baseUrl}/photos`
        },
        ...pages.map((page) => ({
            url: `${baseUrl}/photos/${page.id}`
        })),
    ]
}