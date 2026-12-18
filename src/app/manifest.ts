import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FreshPol Laundry",
    short_name: "FreshPol",
    description: "Kasir dan pembukuan FreshPol Laundry",
    start_url: "/",
    display: "standalone",
    background_color: "#f2fbff",
    theme_color: "#0384b4",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
