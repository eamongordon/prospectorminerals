import type { Metadata } from 'next'
import Image, { type StaticImageData } from 'next/image'
import { Link } from "@heroui/react"
import v1Home from '@/public/about/v1-home-2019.jpg'
import v2MineralDatabase from '@/public/about/v2-mineral-database.jpg'
import v2Favorites from '@/public/about/v2-favorites.jpg'
import v3MineralDatabase from '@/public/about/v3-mineral-database-2024.jpg'

export const metadata: Metadata = {
    title: 'About',
    description: 'About Prospector Minerals: a free mineral database, locality map, and specimen photo collection, and how the site has grown since 2019.',
    openGraph: {
        images: ['/Fluorite-164_horiz-Optimized.jpg'],
        siteName: 'Prospector Minerals',
        url: '/about'
    }
}

const linkClass = "font-medium text-cyan-500"

const Screenshot = ({ src, alt, caption }: { src: StaticImageData, alt: string, caption: string }) => (
    <figure className='py-2'>
        <Image src={src} alt={alt} placeholder='blur' sizes='(min-width: 768px) 720px, 100vw' className='w-full h-auto border border-gray-200 dark:border-zinc-700' />
        <figcaption className='pt-2 text-sm text-gray-600 dark:text-gray-400'>{caption}</figcaption>
    </figure>
)

const Page = () => {
    return (
        <main className='max-w-3xl mx-auto px-8 pb-16'>
            <section className='py-12'>
                <h1 className="text-center font-semibold text-3xl sm:text-4xl">About</h1>
            </section>

            <section className='space-y-4 pb-10'>
                <h2 className="text-2xl font-medium">About the site</h2>
                <p>Prospector Minerals is a website about minerals (not rocks!). It&apos;s a place to find information about minerals, their properties, and where they are found.</p>
                <p>There are four main parts to the site:</p>
                <ul className='list-disc pl-6 space-y-2'>
                    <li><Link className={linkClass} href="/minerals">Minerals</Link>: a database searchable by properties like hardness, luster, mineral class, crystal system, chemistry, and associates. You can also upload a photo of a specimen to find a match.</li>
                    <li><Link className={linkClass} href="/localities">Localities</Link>: a searchable map of mines and other places where minerals are found.</li>
                    <li><Link className={linkClass} href="/photos">Photos</Link>: pictures I have taken of specimens in my own collection.</li>
                    <li><Link className={linkClass} href="/articles">Articles</Link>: longer reads on mineralogy topics.</li>
                </ul>
                <p>The site is free to use. Signing up for a free account is optional.</p>
                <p>It is written, photographed, and built by me, Eamon Gordon. I started it in January 2019 as a way to showcase my collection, and have been adding to it ever since.</p>
            </section>

            <section className='space-y-4 pb-10'>
                <h2 className="text-2xl font-medium scroll-mt-16" id="history">History</h2>
                <p>The site has been rebuilt twice since it started. Here&apos;s how it&apos;s looked along the way.</p>

                <h3 className="text-xl font-medium pt-4">The first website</h3>
                <p>I made the first version of Prospector Minerals in 2019. It had information on a number of minerals and mines, a gallery of photos I had taken of my collection, and a sign up for a mailing list.</p>
                <Screenshot src={v1Home} alt='The original Prospector Minerals home page, with a native copper specimen behind the logo' caption='The first Prospector Minerals, 2019.' />
                <p>I made it with a simple drag-and-drop website builder, and it looked a bit like it was put together by a sixth-grader. (Look at that search icon!) It did the basics, but there was&apos;nt a way to implement more advanced features, like a database of minerals and localities.</p>

                <h3 className="text-xl font-medium pt-4">The second version</h3>
                <p>So I rebuilt the site from scratch. This time, each mineral got its own page, and you were able to filter a database of minerals, localities, and photos by detailed properties like hardness and luster.</p>
                <Screenshot src={v2MineralDatabase} alt='The second version of the Mineral Database, with hardness sliders and property filters' caption='The Mineral Database in the second version.' />
                <p>Next came accounts and Favorites, so that you could save the minerals, photos, articles, and localities you wanted to revisit. Over the following couple of years I kept adding to it, adding a way to cite an article.</p>
                <Screenshot src={v2Favorites} alt='The Favorites page in the second version, showing saved minerals' caption='The Favorites page.' />

                <h3 className="text-xl font-medium pt-4">The site today</h3>
                <p>Eventually the site outgrew the platform it was built on, so in December 2023 I started over once more, and moved all of the minerals, localities, photos, and articles across to the site you are using now.</p>
                <Screenshot src={v3MineralDatabase} alt='The current Mineral Database with a filter sidebar and a grid of mineral photos' caption='The Mineral Database today.' />
                <p>Along with the website, there are now apps for <Link className={linkClass} href="https://apps.apple.com/us/app/prospector-minerals/id6746457921" isExternal>iPhone</Link> and <Link className={linkClass} href="https://play.google.com/store/apps/details?id=com.eamongordon.pmnative" isExternal>Android</Link>.</p>
                <p>If you are curious about the programming side of the story, I wrote about it <Link className={linkClass} href="https://eamongordon.com/blog/about/" isExternal>on my blog</Link>.</p>
            </section>

            <section className='space-y-4'>
                <h2 className="text-2xl font-medium">Contact</h2>
                <p>If you spot an error or just have a question, don&apos;t hesitate to <Link className={linkClass} href="/policy#contact">reach out</Link>.</p>
            </section>
        </main>
    )
}

export default Page
