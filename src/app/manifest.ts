import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lince",
    short_name: "Lince",
    description: "App detector de traicao, gaslighting e validacao de alibis.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fbf7ff",
    theme_color: "#7c3aed",
    icons: [
      {
        src: "/lince-normal.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
