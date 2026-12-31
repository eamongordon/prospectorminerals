import { fetchClassArticleMinerals, getPostData } from "@/lib/fetchers";
import MineralTags from "@/components/minerals/mineral-tags";
import type { MineralListItem } from "@/types/types";
import { notFound } from "next/navigation";
import BlurImage from "@/components/blur-image";
import MDX from "@/components/mdx";
import prisma from "@/lib/prisma";
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata, ResolvingMetadata } from 'next'
import { absoluteUrl, baseUrl, placeholderBlurhash, toArticleDateString } from "@/lib/utils";

type Props = {
  params: Promise<{ slug: string }>
}

// Every published article is prerendered at build time; ones published later are rendered on their first visit.
export async function generateStaticParams() {
  const posts = await prisma.post.findMany({ where: { published: true }, select: { slug: true } });
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const params = await props.params;

  const slug = decodeURIComponent(params.slug);

  const data = await getPostData(slug);

  const parentData = await parent;
  const previousImages = parentData.openGraph?.images || [];
  return {
    title: data?.title,
    description: data?.description,
    openGraph: {
      ...parentData.openGraph,
      type: "article",
      publishedTime: data ? new Date(data.publishedAt || data.createdAt).toISOString() : undefined,
      modifiedTime: data ? new Date(data.revisedAt || data.publishedAt || data.createdAt).toISOString() : undefined,
      images: data?.image ? [data?.image] : previousImages,
      url: `/articles/${params.slug}`
    },
  }
}

export default async function SitePostPage(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  return <ArticlePage slug={decodeURIComponent(params.slug)} />;
}

async function ArticlePage({ slug }: { slug: string }) {
  "use cache";
  cacheLife("content");
  cacheTag("posts", `post-${slug}`, "minerals", "photos");

  const data = await getPostData(slug);

  if (!data) {
    notFound();
  }

  const classMinerals = await fetchClassArticleMinerals({ slug: data.slug, title: data.title });

  // tells search engines when the article was published and last revised
  const published = new Date(data.publishedAt || data.createdAt).toISOString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    description: data.description,
    image: data.image ? [absoluteUrl(data.image)] : undefined,
    datePublished: published,
    dateModified: data.revisedAt ? new Date(data.revisedAt).toISOString() : published,
    mainEntityOfPage: `${baseUrl}/articles/${data.slug}`,
    publisher: { "@type": "Organization", name: "Prospector Minerals", url: baseUrl },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main className="my-5">
        <div className="m-auto mb-10 gap-5 sm:gap-7 flex flex-col items-center justify-center md:w-7/12 text-center">
          <p className="m-auto w-10/12 text-sm text-stone-500 dark:text-stone-400 md:text-base">
            {toArticleDateString(data)}
          </p>
          <h1 className="font-title text-3xl font-bold text-stone-800 dark:text-white md:text-6xl">
            {data.title}
          </h1>
          <p className="text-base m-auto w-10/12 text-stone-600 dark:text-stone-400 md:text-lg">
            {data.description}
          </p>
        </div>
        <div className="relative m-auto mb-10 h-80 w-full max-w-(--breakpoint-lg) overflow-hidden md:h-150 md:w-5/6 md:rounded-2xl lg:w-2/3">
          <BlurImage
            alt={data.title ?? "Article Image"}
            width={1200}
            height={630}
            className="h-full w-full object-cover"
            placeholder="blur"
            blurDataURL={data.imageBlurhash ?? placeholderBlurhash}
            src={data.image ?? "/Fluorite-164_horiz-Optimized.jpg"}
          />
        </div>
        <MDX source={data.transformedContent} />
        {classMinerals.length > 0 ? (
          <div className="m-auto mt-10 w-11/12 max-w-prose space-y-2 sm:w-3/4 sm:text-lg">
            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">Minerals in this Class</h2>
            <MineralTags tags={classMinerals.map((mineral) => { return { slug: mineral.slug, name: mineral.name, image: mineral.photos.length > 0 && mineral.photos[0].photo.image ? mineral.photos[0].photo.image : undefined, imageBlurhash: mineral.photos.length > 0 && mineral.photos[0].photo.imageBlurhash ? mineral.photos[0].photo.imageBlurhash : undefined } as MineralListItem })} />
          </div>
        ) : null}
      </main>
    </>
  );
}