import InfiniteScrollMinerals from '@/components/minerals/infinite-scroll-minerals';
import MineralPageLayout from "@/components/minerals/mineral-page-layout";
import SortDropdown from "@/components/sort-dropdown";
import { fetchMinerals } from '@/lib/fetchers';
import type { CrystalSystemsList, LustersList, MineralClassesList, MineralListItem, MineralsFilterObj } from '@/types/types';
import type { Metadata } from 'next'
import { cacheLife, cacheTag } from 'next/cache';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Minerals',
    description: 'A mineralogy database featuring comprehensive information, photos, localities, uses, and properties of mineral species.',
    openGraph: {
        images: ['/Fluorite-164_horiz-Optimized.jpg'],
        siteName: 'Prospector Minerals',
        url: '/minerals'
    }
}

const Results = async (
    props: {
        searchParams: Promise<{ [key: string]: string | string[] | undefined }>
    }
) => {
    const searchParams = await props.searchParams;
    const name =
        typeof searchParams.name === 'string' ? searchParams.name : undefined;
    const lusters =
        typeof searchParams.lusters === 'string' ? searchParams.lusters.split(',') as LustersList[] : undefined;
    const mineralClasses =
        typeof searchParams.mineralClasses === 'string' ? searchParams.mineralClasses?.split(',') as MineralClassesList[] : undefined;
    const crystalSystems =
        typeof searchParams.crystalSystems === 'string' ? searchParams.crystalSystems?.split(',') as CrystalSystemsList[] : undefined;
    const chemistry =
        typeof searchParams.chemistry === 'string' ? searchParams.chemistry : undefined;
    const minHardness =
        typeof searchParams.minHardness === 'string' ? Number(searchParams.minHardness) : undefined;
    const maxHardness =
        typeof searchParams.maxHardness === 'string' ? Number(searchParams.maxHardness) : undefined;
    const associates =
        typeof searchParams.associates === 'string' ? JSON.parse(searchParams.associates) : undefined;
    const ids =
        typeof searchParams.ids === 'string' ? JSON.parse(searchParams.ids) : undefined; // Parse the ids field
    const property =
        typeof searchParams.property === 'string' ? searchParams.property : undefined;
    const order =
        typeof searchParams.order === 'string' ? searchParams.order : undefined;

    const filterObj = { 
        name: name, 
        lusters: lusters, 
        mineralClasses: mineralClasses, 
        crystalSystems: crystalSystems, 
        chemistry: chemistry?.split(','), 
        minHardness: minHardness, 
        maxHardness: maxHardness, 
        associates: associates, 
        ids: ids
    };

    return <MineralsList filterObj={filterObj} property={property} order={order} />;
};

type ListFilter = Omit<MineralsFilterObj, 'associates' | 'ids'> & { associates?: any, ids?: any };

// Cached per combination of filters and sort order.
async function MineralsList({ filterObj, property, order }: { filterObj: ListFilter, property?: string, order?: string }) {
    'use cache';
    cacheLife('content');
    cacheTag('minerals', 'photos');

    const photosQuery = await fetchMinerals({ 
        filterObj: filterObj.associates ? { 
            ...filterObj, 
            associates: filterObj.associates?.map((associateObj: MineralListItem) => associateObj.name) 
        } : filterObj, 
        cursor: undefined, 
        limit: 10, 
        ...(property && order ? { sortObj: { property: property, order: order } } : {}), 
        fieldset: 'display' 
    });

    const serializedKey = JSON.stringify({ filterObj, property, order });

    return (
        <main>
            <div className="flex justify-center items-center">
                <section className='flex-col justify-center items-center py-4 px-6 w-full max-w-(--breakpoint-xl)'>
                    <div className='mb-4 sm:mb-12 flex-row sm:my-5 sm:flex sm:gap-x-10 justify-between'>
                        <MineralPageLayout
                            filterObj={filterObj}
                            infiniteScrollElem={
                                <InfiniteScrollMinerals
                                    filterObj={filterObj}
                                    initialPhotos={photosQuery.results}
                                    initialCursor={photosQuery.next ? photosQuery.next : undefined}
                                    {...(property && order ? { sort: { property: property, order: order } } : {})}
                                    key={serializedKey} />
                            }
                            sortDropdownElem={
                                <SortDropdown
                                    {...(property && order ? { sort: `${property},${order}` } : {})}
                                />
                            }
                        />
                    </div>
                </section>
            </div>
        </main >
    );
};

// The page shell is static; the results depend on the query string, so they stream in.
export default function Page(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
    return (
        <Suspense fallback={<main className="min-h-screen" />}>
            <Results searchParams={props.searchParams} />
        </Suspense>
    );
}
