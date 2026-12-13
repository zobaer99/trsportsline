// Shown only when the API is unreachable. The live gallery is edited in Admin -> Gallery.
import type { GalleryItem } from "@/lib/catalog";

export const fallbackGallery: GalleryItem[] = [
  { type: "jersey", title: "Rave · Black & Gold", front_image: "/gallery/rave-black-front.webp", sport: "Football", back_image: "/gallery/rave-black-back.webp", color: "#16161a", accent: "#e8cf9a" },
  { type: "jersey", title: "Rave · Match Red", front_image: "/gallery/rave-red-front.webp", sport: "Football", back_image: "/gallery/rave-red-back.webp", color: "#d6123c", accent: "#f4e4cf" },
  { type: "jersey", title: "Falcons · City Blue", front_image: "/gallery/falcons-blue-front.webp", sport: "Football", back_image: "/gallery/falcons-blue-back.webp", color: "#12508a", accent: "#f0a32c" },
  { type: "jersey", title: "Grand Prairie CC · White", front_image: "/gallery/gpcc-white-front.webp", sport: "Cricket", color: "#f4f4f2", accent: "#f0641e" },
  { type: "jersey", title: "Grand Prairie CC · Sunset", front_image: "/gallery/gpcc-red-front.webp", sport: "Cricket", color: "#e8231f", accent: "#141414" },
  { type: "jersey", title: "Heritage Cross", front_image: "/gallery/heritage-white-front.webp", sport: "Football", color: "#f2f0ec", accent: "#b3123f" },
  { type: "jersey", title: "Sky Heritage", front_image: "/gallery/sky-heritage-front.webp", sport: "Football", color: "#56c2ee", accent: "#14245a" },
  { type: "jersey", title: "Teal Player Edition", front_image: "/gallery/teal-player-front.webp", sport: "Football", color: "#10393f", accent: "#f2f2f2" },
  { type: "team", title: "Match night in red", front_image: "/gallery/team-red-night.webp" },
  { type: "team", title: "Grand Prairie Cricket Club", front_image: "/gallery/team-cricket-squad.webp" },
  { type: "team", title: "Names and numbers, printed to order", front_image: "/gallery/team-smith-kits.webp" },
  { type: "team", title: "Squad in blue", front_image: "/gallery/team-blue-sunset.webp" },
  { type: "team", title: "One team, one kit", front_image: "/gallery/team-red-squad.webp" },
  { type: "team", title: "Name and number on the field", front_image: "/gallery/team-cricket-back.webp" },
  { type: "banner", title: "Player edition club jerseys by TR Sports Line", front_image: "/gallery/banner-player-edition.webp" },
];
