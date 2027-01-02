import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Work_Sans } from 'next/font/google'

const workSans = Work_Sans({ subsets: ['latin'] });
export const workSansClassName = workSans.className;

// SITE_URL is the canonical origin (e.g. https://www.prospectorminerals.com);
// without it, fall back to the domain the host platform assigned.
export const baseUrl: string = process.env.NODE_ENV === "production"
  ? (process.env.SITE_URL?.replace(/\/$/, "")
    ?? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.RAILWAY_PUBLIC_DOMAIN}`)
  : `http://localhost:${process.env.PORT ?? 3000}`;

/** Uploaded images are stored as site-relative paths; this makes them absolute for metadata and third parties. */
export const absoluteUrl = (url: string) => url.startsWith("/") ? `${baseUrl}${url}` : url;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export async function fetcher<JSON = any>(
  input: RequestInfo,
  init?: RequestInit,
): Promise<JSON> {
  const response = await fetch(input, { ...init, cache: "no-store" });

  return response.json();
}

export const capitalize = (s: string) => {
  if (typeof s !== "string") return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const truncate = (str: string, num: number) => {
  if (!str) return "";
  if (str.length <= num) {
    return str;
  }
  return str.slice(0, num) + "...";
};

export const getBlurDataURL = async (url: string | null) => {
  if (!url) {
    return "data:image/webp;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
  }
  try {
    const response = await fetch(
      `https://wsrv.nl/?url=${url}&w=50&h=50&blur=5`,
    );
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");

    return `data:image/png;base64,${base64}`;
  } catch (error) {
    return "data:image/webp;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
  }
};

export const placeholderBlurhash =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAoJJREFUWEfFl4lu4zAMRO3cx/9/au6reMaOdkxTTl0grQFCRoqaT+SQotq2bV9N8rRt28xms87m83l553eZ/9vr9Wpkz+ezkT0ej+6dv1X81AFw7M4FBACPVn2c1Z3zLgDeJwHgeLFYdAARYioAEAKJEG2WAjl3gCwNYymQQ9b7/V4spmIAwO6Wy2VnAMikBWlDURBELf8CuN1uHQSrPwMAHK5WqwFELQ01AIXdAa7XawfAb3p6AOwK5+v1ugAoEq4FRSFLgavfQ49jAGQpAE5wjgGCeRrGdBArwHOPcwFcLpcGU1X0IsBuN5tNgYhaiFFwHTiAwq8I+O5xfj6fOz38K+X/fYAdb7fbAgFAjIJ6Aav3AYlQ6nfnDoDz0+lUxNiLALvf7XaDNGQ6GANQBKR85V27B4D3QQRw7hGIYlQKWGM79hSweyCUe1blXhEAogfABwHAXAcqSYkxCtHLUK3XBajSc4Dj8dilAeiSAgD2+30BAEKV4GKcAuDqB4TdYwBgPQByCgApUBoE4EJUGvxUjF3Q69/zLw3g/HA45ABKgdIQu+JPIyDnisCfAxAFNFM0EFNQ64gfS0EUoQP8ighrZSjn3oziZEQpauyKbfjbZchHUL/3AS/Dd30gAkxuRACgfO+EWQW8qwI1o+wseNuKcQiESjALvwNoMI0TcRzD4lFcPYwIM+JTF5x6HOs8yI7jeB5oKhpMRFH9UwaSCDB2Jmg4rc6E2TT0biIaG0rQhNqyhpHBcayTTSXH6vcDL7/sdqRK8LkwTsU499E8vRcAojHcZ4AxABdilgrp4lsXk8oVqgwh7+6H3phqd8J0Kk4vbx/+sZqCD/vNLya/5dT9fAH8g1WdNGgwbQAAAABJRU5ErkJggg==";

export const toDateString = (date: Date) => {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// "Aug 16, 2020", or "Aug 16, 2020 · Updated Nov 25, 2026" once an article has been revised
export const toArticleDateString = ({ publishedAt, createdAt, revisedAt }: { publishedAt?: Date | null, createdAt: Date, revisedAt?: Date | null }) => {
  const published = toDateString(publishedAt || createdAt);
  if (!revisedAt) {
    return published;
  }
  const revised = toDateString(revisedAt);
  return revised === published ? published : `${published} · Updated ${revised}`;
};

// one short date for lists and cards: "Updated Nov 25, 2026" if revised, otherwise the publish date
export const toArticleCardDateString = ({ publishedAt, createdAt, revisedAt }: { publishedAt?: Date | null, createdAt: Date, revisedAt?: Date | null }) => {
  const published = toDateString(publishedAt || createdAt);
  if (!revisedAt) {
    return published;
  }
  const revised = toDateString(revisedAt);
  return revised === published ? published : `Updated ${revised}`;
};

export const random = (min: number, max: number) => {
  return Math.floor(Math.random() * (max - min + 1) + min);
};

export async function resizeImage(file: File, maxWidth: number, maxHeight: number, quality: number): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height *= maxWidth / width));
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width *= maxHeight / height));
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(new File([blob], file.name, { type: file.type }));
            } else {
              reject(new Error("Canvas is empty"));
            }
          },
          file.type,
          quality / 100
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}
/**
 * Shortens a locality name for page titles: when the name has more than three
 * comma-separated parts, keeps the first part and the last two.
 * "Smoky Hawk Mine, Crystal Peak, Teller Co., Colorado, USA" -> "Smoky Hawk Mine, Colorado, USA"
 */
export function shortLocalityName(name: string): string {
  const parts = name.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 3) return parts.join(", ");
  return [parts[0], ...parts.slice(-2)].join(", ");
}

/**
 * Plain text for a page's search description: the opening paragraph only,
 * with Markdown links and emphasis reduced to their words.
 */
export function metaDescription(text?: string | null): string | undefined {
  if (!text) return undefined;
  return text
    .trim()
    .split(/\n\s*\n/)[0]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*+([^*]+)\*+/g, "$1")
    .replace(/\s+/g, " ");
}
