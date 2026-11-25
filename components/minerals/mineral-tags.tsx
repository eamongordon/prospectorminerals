import type { MineralListItem } from "@/types/types";
import { Chip } from "@heroui/react";
import Link from "next/link";
import BlurImage from "../blur-image";

// basePath lets the same chips link to other page types, e.g. "/localities"
export default function MineralTags({ tags, basePath = "/minerals" }: { tags: MineralListItem[], basePath?: string }) {
    return (
        <div className="flex flex-row flex-wrap gap-2">
            {(tags?.map((obj: MineralListItem, index) => {
                return (
                    <Link href={`${basePath}/${obj.slug}`} key={index} title={obj.title}>
                        <Chip className="min-h-[28px]"
                            size="lg"
                            key={index}
                            variant="solid"
                            classNames={{ base: 'hover:opacity-80', avatar: 'rounded-full object-cover' }}
                            avatar={obj.image ?
                                <BlurImage
                                    width={24}
                                    height={24}
                                    quality={50}
                                    alt={obj.name}
                                    src={obj.image}
                                    blurDataURL={obj.imageBlurhash || undefined}
                                />
                                : undefined
                            }
                        >
                            {obj.name}
                        </Chip>
                    </Link>
                )
            }))}
        </div>
    )
}