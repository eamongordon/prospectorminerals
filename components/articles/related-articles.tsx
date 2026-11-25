import Link from "next/link";
import BlurImage from "@/components/blur-image";
import { placeholderBlurhash, toArticleCardDateString } from "@/lib/utils";

export type RelatedArticle = {
    title: string | null;
    slug: string;
    description: string | null;
    image: string | null;
    imageBlurhash: string | null;
    publishedAt: Date | null;
    createdAt: Date;
    revisedAt: Date | null;
}

// a compact version of the rows on the /articles page
export default function RelatedArticles({ title, articles }: { title: string, articles: RelatedArticle[] }) {
    if (articles.length === 0) {
        return null;
    }
    return (
        <div className="space-y-2 my-6">
            <h2 className="font-semibold text-3xl sm:text-4xl mb-4">{title}</h2>
            <ul role="list" className="flex w-full flex-col gap-6">
                {articles.map((article) => (
                    <li key={article.slug}>
                        <Link href={`/articles/${article.slug}`} className="flex w-full flex-row items-center gap-4 sm:gap-6 hover:opacity-65">
                            <div className="h-24 w-32 shrink-0 sm:h-32 sm:w-48">
                                <BlurImage
                                    alt={article.title ?? "Article Image"}
                                    src={article.image ?? "/Fluorite-164_horiz-Optimized.jpg"}
                                    width={400}
                                    height={280}
                                    className="h-full w-full rounded-xl object-cover"
                                    placeholder="blur"
                                    blurDataURL={article.imageBlurhash ?? placeholderBlurhash}
                                />
                            </div>
                            <div className="flex min-w-0 flex-col justify-center gap-1">
                                <p className="text-sm opacity-70">
                                    {toArticleCardDateString(article)}
                                </p>
                                <h3 className="text-xl font-bold sm:text-2xl">{article.title}</h3>
                                {article.description ? <p className="line-clamp-2">{article.description}</p> : null}
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
