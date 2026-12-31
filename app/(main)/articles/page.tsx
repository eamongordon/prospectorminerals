import InfiniteScrollArticles from '@/components/articles/infinite-scroll-articles';
import ArticlesLayout from "@/components/articles/articles-layout";
import SortDropdown from '@/components/sort-dropdown';
import { fetchPosts } from '@/lib/fetchers';
import type { Metadata } from 'next'
import { cacheLife, cacheTag } from 'next/cache';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Articles',
    description: 'Detailed, comprehensive mineralogy articles covering Minerals, Localities, Chemical Properties, News, and More.',
    openGraph: {
        images: ['/Fluorite-164_horiz-Optimized.jpg'],
        siteName: 'Prospector Minerals',
        url: '/articles'
    }
}

const selectOptions = [
    { label: "Default", value: "default" },
    { label: 'Recently Published', value: 'publishedAt,desc' },
    { label: 'Recently Updated', value: 'updatedAt,desc' },
    { label: "A - Z", value: "title,asc" },
    { label: "Z - A", value: "title,desc" },
]

const Results = async (
    props: {
        searchParams: Promise<{ [key: string]: string | string[] | undefined }>
    }
) => {
    const searchParams = await props.searchParams;
    const title =
        typeof searchParams.title === 'string' ? searchParams.title : undefined
    const property =
        typeof searchParams.property === 'string' ? searchParams.property : undefined
    const order =
        typeof searchParams.order === 'string' ? searchParams.order : undefined
    return <ArticlesList title={title} property={property} order={order} />;
};

// Cached per combination of search and sort order.
async function ArticlesList({ title, property, order }: { title?: string, property?: string, order?: string }) {
    'use cache';
    cacheLife('content');
    cacheTag('posts');

    const filterObj = { title: title };
    const photosQuery = await fetchPosts({ filterObj: filterObj, cursor: undefined, limit: 10, ...(property && order ? { sortObj: { property: property, order: order } } : {}) });
    const serializedKey = JSON.stringify({ filterObj, property, order });
    return (
        <main>
            <div className="flex justify-center items-center">
                <section className='flex-col justify-center items-center py-4 px-6 w-full max-w-(--breakpoint-xl)'>
                    <ArticlesLayout
                        infiniteScrollElem={
                            <InfiniteScrollArticles
                                filterObj={filterObj}
                                initialPhotos={photosQuery.results}
                                initialCursor={photosQuery.next ? photosQuery.next : undefined} {...(property && order ? { sort: { property: property, order: order } } : {})}
                                key={serializedKey} />
                        }
                        sortDropdownElem={
                            <SortDropdown sortOptions={selectOptions} {...(property && order ? { sort: `${property},${order}` } : {})} />
                        }
                        filterObj={filterObj}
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
