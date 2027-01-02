import Gallery from "@/components/minerals/mineral-gallery";
import MDX from "@/components/mdx";
import MineralTags from "@/components/minerals/mineral-tags";
import PropertyTable from "@/components/property-table";
import RelatedArticles from "@/components/articles/related-articles";
import { fetchMineralRelated, fetchMinerals } from "@/lib/fetchers";
import { MineralListItem } from "@/types/types";
import { notFound } from "next/navigation";
import type { Metadata, ResolvingMetadata } from 'next'
import prisma from '@/lib/prisma';
import { cacheLife, cacheTag } from 'next/cache';
import { metaDescription } from '@/lib/utils';

type Props = {
    params: Promise<{ slug: string }>
}

// Every mineral is prerendered at build time; ones added later are rendered on their first visit.
export async function generateStaticParams() {
    const minerals = await prisma.mineral.findMany({ select: { slug: true } });
    return minerals.map(({ slug }) => ({ slug }));
}

async function getMineralMetadata(slug: string) {
    "use cache";
    cacheLife("content");
    cacheTag("minerals", "photos");
    return prisma.mineral.findUnique({
        where: {
            slug
        },
        select: {
            name: true,
            number: true,
            description: true,
            photos: {
                select: {
                    photo: {
                        select: {
                            image: true
                        }
                    }
                }
            }
        }
    });
}

export async function generateMetadata(props: Props, parent: ResolvingMetadata): Promise<Metadata> {
    const params = await props.params;
    const result = await getMineralMetadata(params.slug);

    const parentData = await parent;
    const previousImages = parentData.openGraph?.images || [];
    // Title test: minerals with an even database number get the long title with no
    // "| Prospector Minerals" suffix; odd-numbered ones keep the old title as a comparison group.
    const title = result && result.number % 2 === 0
        ? { absolute: `${result.name} Mineral: Photos, Properties and Localities` }
        : result?.name;
    return {
        title,
        description: metaDescription(result?.description),
        openGraph: {
            ...parentData.openGraph,
            images: result?.photos[0]?.photo.image ? [result?.photos[0].photo.image] : previousImages,
            url: `/minerals/${params.slug}`
        },
    }
}

export default async function Page(props: { params: Promise<{ slug: string }> }) {
    const { slug } = await props.params;
    return <MineralPage slug={slug} />;
}

async function MineralPage({ slug }: { slug: string }) {
    "use cache";
    cacheLife("content");
    cacheTag("minerals", "localities", "photos", "posts");

    const mineralResult = await fetchMinerals({ filterObj: { slug }, cursor: undefined, limit: 1, fieldset: 'full' });
    let mineral;
    if (mineralResult.results.length === 0) {
        return notFound();
    } else {
        mineral = mineralResult.results[0];
    }
    const related = await fetchMineralRelated({ slug: mineral.slug, name: mineral.name, mineralClass: mineral.mineral_class });
    let descriptionFields = [];
    if (mineral.identification) {
        descriptionFields.push({ property: "Identification", value: mineral.identification });
    }
    if (mineral.formation) {
        descriptionFields.push({ property: "Formation", value: mineral.formation });
    }
    if (mineral.uses) {
        descriptionFields.push({ property: "Uses", value: mineral.uses });
    }
    if (mineral.localities_description) {
        descriptionFields.push({ property: "Notable Localities", value: mineral.localities_description });
    }
    let tableData = [];
    if (mineral.chemical_formula) {
        tableData.push({ property: "Chemical Formula", value: mineral.chemical_formula });
    }
    if (mineral.hardness_min && mineral.hardness_max) {
        tableData.push({ property: "Hardness", value: mineral.hardness_min === mineral.hardness_max ? mineral.hardness_min.toString() : mineral.hardness_min.toString() + '-' + mineral.hardness_max.toString() });
    }
    if (mineral.crystal_system) {
        tableData.push({ property: "Crystal System", value: mineral.crystal_system });
    }
    if (mineral.mineral_class) {
        tableData.push({ property: "Mineral Class", value: mineral.mineral_class });
    }
    if (mineral.lusters) {
        tableData.push({ property: "Luster", value: mineral.lusters.join(', ') });
    }
    const mineralAssociatesArray = mineral.associates.concat(mineral.associatedWith).map((associate) => {
        return {
            name: associate.name,
            image: associate.photos.length > 0 && associate.photos[0].photo.image ? associate.photos[0].photo.image : undefined,
            slug: associate.slug
        } as MineralListItem
    })
    return (
        <main className="px-6 max-w-(--breakpoint-xl) mx-auto">
            <h1 className='font-semibold text-4xl sm:text-6xl py-4'>{mineral.name}</h1>
            {mineral.photos && <Gallery data={mineral.photos.map((obj) => { return { id: obj.photo.id, title: obj.photo.name ? obj.photo.name : undefined, caption: obj.photo.locality ? obj.photo.locality.name : obj.photo.locality_fallback || undefined, image: obj.photo.image ? obj.photo.image : undefined } })}/> }
            <div className="flex w-full flex-col sm:flex-row my-5 sm:my-10">
                <div className="w-full sm:pr-12">
                    {mineral.description && <MDX source={mineral.description} variant="inline" />}
                    {descriptionFields.map((obj, index) =>
                    (
                        <div className="space-y-2 my-6" key={index}>
                            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">{obj.property}</h2>
                            <MDX source={obj.value} variant="inline" />
                        </div>
                    )
                    )}
                    {mineralAssociatesArray.length > 0 ?
                        <div className="space-y-2">
                            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">Associates</h2>
                            <MineralTags tags={mineralAssociatesArray} />
                        </div> : null}
                    {related.localities.length > 0 ?
                        <div className="space-y-2 my-6">
                            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">Found At</h2>
                            <MineralTags basePath="/localities" tags={related.localities.map((locality) => {
                                return {
                                    // chips show the short name; the full name stays available on hover
                                    name: locality.name.split(",")[0],
                                    title: locality.name,
                                    slug: locality.slug,
                                    image: locality.photos[0]?.image ?? undefined,
                                    imageBlurhash: locality.photos[0]?.imageBlurhash ?? undefined
                                } as MineralListItem
                            })} />
                        </div> : null}
                    <RelatedArticles title="Related Articles" articles={related.articles} />
                    {mineral.references && (
                        <div className="space-y-2 my-6">
                            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">References</h2>
                            <MDX source={mineral.references} variant="inline" />
                        </div>
                    )}
                </div>
                <div className="w-full my-4 sm:my-0 sm:w-[40%] sm:min-w-80">
                    <PropertyTable data={tableData} />
                </div>
            </div>
        </main >
    )
}