export const PUBLIC_CACHE_CONTROL = "private, max-age=0, must-revalidate";

export const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "Kevin Von Erich Peredo" },
    { property: "og:url", content: "https://www.kevinperedo.com/" },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Kevin Von Erich Peredo" },
    {
        property: "og:description",
        content: "A software engineer's corner of the web: projects, personal tools, and more.",
    },
    { property: "og:image", content: "/og-image.png" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "twitter:domain", content: "kevinperedo.com" },
    { property: "twitter:url", content: "https://www.kevinperedo.com/" },
    { name: "twitter:title", content: "Kevin Von Erich Peredo" },
    {
        name: "twitter:description",
        content: "A software engineer's corner of the web: projects, personal tools, and more.",
    },
    { name: "twitter:image", content: "/og-image.png" },
];
