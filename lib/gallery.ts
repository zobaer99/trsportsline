// Photos of real work, optimised from the "TR Sportsline" folder into public/gallery.
export type GalleryKit = { title: string; sport: "Football" | "Cricket"; front: string; back?: string; color: string; accent: string };
export type GalleryPhoto = { src: string; caption: string };

const image = (name: string) => `/gallery/${name}.webp`;

// Kits without a back photo get a drawn back design in the same colours.
export const galleryKits: GalleryKit[] = [
  { title: "Rave · Black & Gold", sport: "Football", front: image("rave-black-front"), back: image("rave-black-back"), color: "#16161a", accent: "#e8cf9a" },
  { title: "Rave · Match Red", sport: "Football", front: image("rave-red-front"), back: image("rave-red-back"), color: "#d6123c", accent: "#f4e4cf" },
  { title: "Falcons · City Blue", sport: "Football", front: image("falcons-blue-front"), back: image("falcons-blue-back"), color: "#12508a", accent: "#f0a32c" },
  { title: "Grand Prairie CC · White", sport: "Cricket", front: image("gpcc-white-front"), color: "#f4f4f2", accent: "#f0641e" },
  { title: "Grand Prairie CC · Sunset", sport: "Cricket", front: image("gpcc-red-front"), color: "#e8231f", accent: "#141414" },
  { title: "Heritage Cross", sport: "Football", front: image("heritage-white-front"), color: "#f2f0ec", accent: "#b3123f" },
  { title: "Sky Heritage", sport: "Football", front: image("sky-heritage-front"), color: "#56c2ee", accent: "#14245a" },
  { title: "Teal Player Edition", sport: "Football", front: image("teal-player-front"), color: "#10393f", accent: "#f2f2f2" },
];

export const galleryPhotos: GalleryPhoto[] = [
  { src: image("team-red-night"), caption: "Match night in red" },
  { src: image("team-cricket-squad"), caption: "Grand Prairie Cricket Club" },
  { src: image("team-smith-kits"), caption: "Names and numbers, printed to order" },
  { src: image("team-blue-sunset"), caption: "Squad in blue" },
  { src: image("team-red-squad"), caption: "One team, one kit" },
  { src: image("team-cricket-back"), caption: "Name and number on the field" },
];

export const galleryBanner = image("banner-player-edition");
