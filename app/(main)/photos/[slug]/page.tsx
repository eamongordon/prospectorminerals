import MineralTags from '@/components/minerals/mineral-tags';
import PhotoSlugImage from '@/components/photos/photo-slug-image';
import { fetchPhotos } from '@/lib/fetchers';
import { MineralListItem } from '@/types/types';
import { notFound } from 'next/navigation';
import type { Metadata, ResolvingMetadata } from 'next'
import prisma from '@/lib/prisma';
import { cacheLife, cacheTag } from 'next/cache';
import { absoluteUrl, baseUrl, shortLocalityName } from '@/lib/utils';

type Props = {
    params: Promise<{ slug: string }>
}

// Every photo is prerendered at build time; ones added later are rendered on their first visit.
export async function generateStaticParams() {
    const photos = await prisma.photo.findMany({ select: { id: true } });
    return photos.map(({ id }) => ({ slug: id }));
}

async function getPhotoMetadata(id: string) {
    "use cache";
    cacheLife("content");
    cacheTag("photos");
    return prisma.photo.findUnique({
        where: {
            id
        },
        select: {
            name: true,
            description: true,
            image: true,
            imageBlurhash: true,
            locality_fallback: true,
            locality: {
                select: {
                    name: true
                }
            }
        }
    });
}

export async function generateMetadata(props: Props, parent: ResolvingMetadata): Promise<Metadata> {
    const params = await props.params;
    const result = await getPhotoMetadata(params.slug);

    const parentData = await parent;
    const previousImages = parentData.openGraph?.images || [];
    const locality = result?.locality?.name || result?.locality_fallback;
    const title = result?.name
        ? (locality ? `${result.name} from ${shortLocalityName(locality)}` : result.name)
        : undefined;
    return {
        // Absolute: no "| Prospector Minerals" suffix on photo pages.
        title: title ? { absolute: title } : undefined,
        description: result?.description,
        openGraph: {
            ...parentData.openGraph,
            images: result?.image ? [result.image] : previousImages,
            url: `/photos/${params.slug}`
        },
    }
}

export default async function Page(props: Props) {
    const { slug } = await props.params;
    return <PhotoPage id={slug} />;
}

async function PhotoPage({ id }: { id: string }) {
    "use cache";
    cacheLife("content");
    cacheTag("photos", "minerals", "localities");

    const photoResult = await fetchPhotos({ filterObj: { id }, cursor: undefined, limit: 1, fieldset: 'full' });
    let photo;
    if (photoResult.results.length === 0) {
        return notFound();
    } else {
        photo = photoResult.results[0];
    }
    const locality = photo.locality?.name || photo.locality_fallback;
    const caption = photo.name
        ? (locality && locality !== "Unknown" ? `${photo.name} from ${shortLocalityName(locality)}` : photo.name)
        : undefined;
    // tells search engines what the photo shows and who to credit
    const jsonLd = photo.image ? {
        "@context": "https://schema.org",
        "@type": "ImageObject",
        contentUrl: absoluteUrl(photo.image),
        name: caption,
        description: photo.description || undefined,
        mainEntityOfPage: `${baseUrl}/photos/${id}`,
        creditText: "Prospector Minerals",
        creator: { "@type": "Organization", name: "Prospector Minerals", url: baseUrl },
    } : null;
    return (
        <main>
            {jsonLd && <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />}
            <div className='flex-col space-y-5 max-w-(--breakpoint-md) mx-auto py-5'>
                <div className='mx-auto px-8'>
                    <PhotoSlugImage
                        src={photo.image || undefined}
                        alt={caption}
                        blurDataURL={photo.imageBlurhash || undefined}
                    />
                </div>
                <div className='flex-col items-center justify-start px-8 text-left space-y-3'>
                    <h1 className='text-4xl font-semibold'>{photo.name ? photo.name : ""}</h1>
                    <p className='text-lg font-semibold'>{photo.locality ? photo.locality.name : photo.locality_fallback}</p>
                    {photo.specimen_height && photo.specimen_length && photo.specimen_width ?
                        <p className='text-base'>{`${photo.specimen_length} x ${photo.specimen_width} x ${photo.specimen_height} cm`}</p>
                        : null}
                    <p className='text-base'>{photo.description ? photo.description : ""}</p>
                    {photo.minerals.length ?
                        <>
                            <h2 className='text-2xl font-semibold'>Minerals In this Photo</h2>
                            <MineralTags tags={photo.minerals.map((obj) => { return { name: obj.mineral.name, image: obj.mineral.photos[0].photo.image, slug: obj.mineral.slug, imageBlurhash: obj.mineral.photos[0].photo.imageBlurhash} as MineralListItem })} />
                        </> : null}
                </div>
            </div>
        </main>
    )
}