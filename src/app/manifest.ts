import type { MetadataRoute } from "next";

/** Lets people keep the app on their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Scam Vaccine",
    short_name: "Scam Vaccine",
    description: "Practise telling real calls from scams, in Hindi or English.",
    start_url: "/",
    display: "standalone",
    background_color: "#fdf7ec",
    theme_color: "#fdf7ec",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
