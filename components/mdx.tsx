import { MDXRemote } from "next-mdx-remote/rsc";
import { replaceImgs, replaceLinks } from "@/lib/remark-plugins";

const variants = {
  // full-width article body
  article: "prose-md prose prose-stone m-auto w-11/12 dark:prose-invert sm:prose-lg sm:w-3/4",
  // rich text dropped into an existing page layout (mineral/locality descriptions)
  inline: "prose prose-stone max-w-none dark:prose-invert",
};

export default function MDX({ source, variant = "article" }: { source: string; variant?: keyof typeof variants }) {
  const components = {
    a: replaceLinks,
    img: replaceImgs
  };

  return (
    <article className={variants[variant]}>
      <MDXRemote source={source} components={components} />
    </article>
  );
}
