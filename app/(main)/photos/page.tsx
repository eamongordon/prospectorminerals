import InfiniteScrollPhotos from '@/components/photos/infinite-scroll-photos';
import PhotosLayout from "@/components/photos/photos-layout";
import SortDropdown from '@/components/sort-dropdown';
import { fetchPhotos } from '@/lib/fetchers';
import type { Metadata } from 'next'
import { cacheLife, cacheTag } from 'next/cache';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Photos',
  description: 'A searchable photo gallery of minerals from worldwide localities.',
  openGraph: {
    images: ['/Fluorite-164_horiz-Optimized.jpg'],
    siteName: 'Prospector Minerals',
    url: '/photos'
  }
}

const Results = async (
    props: {
        searchParams: Promise<{ [key: string]: string | string[] | undefined }>
    }
) => {
    const searchParams = await props.searchParams;
    const search =
        typeof searchParams.search === 'string' ? searchParams.search : undefined
    const property =
        typeof searchParams.property === 'string' ? searchParams.property : undefined
    const order =
        typeof searchParams.order === 'string' ? searchParams.order : undefined
    return <PhotosList search={search} property={property} order={order} />;
};

// Cached per combination of search and sort order.
async function PhotosList({ search, property, order }: { search?: string, property?: string, order?: string }) {
    'use cache';
    cacheLife('content');
    cacheTag('photos', 'localities');

    const filterObj = { name: search };
    const photosQuery = await fetchPhotos({ filterObj: filterObj, cursor: undefined, limit: 10, ...(property && order ? { sortObj: { property: property, order: order } } : {}) });
    const serializedKey = JSON.stringify({ filterObj, property, order });
    return (
        <main>
            <div className="flex justify-center items-center">
                <section className='flex-col justify-center items-center py-4 px-6 w-full max-w-(--breakpoint-xl)'>
                    <PhotosLayout
                        infiniteScrollElem={
                            <InfiniteScrollPhotos
                                search={search}
                                initialPhotos={photosQuery.results}
                                initialCursor={photosQuery.next ? photosQuery.next : undefined} {...(property && order ? { sort: { property: property, order: order } } : {})}
                                key={serializedKey} />
                        }
                        search={search}
                        sortDropdownElem={
                            <SortDropdown {...(property && order ? { sort: `${property},${order}` } : {})} />
                        }
                    />
                </section>
            </div>
        </main >
    )
}

// The page shell is static; the results depend on the query string, so they stream in.
export default function Page(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
    return (
        <Suspense fallback={<main className="min-h-screen" />}>
            <Results searchParams={props.searchParams} />
        </Suspense>
    );
}
