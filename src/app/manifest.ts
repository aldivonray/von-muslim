import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${siteConfig.name} — Mengenal Islam`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    lang: "id",
    dir: "ltr",
    background_color: "#f8f5ee",
    theme_color: "#0b6b4f",
    categories: ["books", "education", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Al-Qur'an",
        short_name: "Al-Qur'an",
        description: "Baca 114 surat dengan terjemahan dan audio murottal.",
        url: "/quran",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Tadabbur (Ayat Acak)",
        short_name: "Tadabbur",
        description: "Swipe ayat Al-Qur'an acak dengan audio murottal.",
        url: "/tadabbur",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Jadwal Shalat",
        short_name: "Shalat",
        description: "Waktu shalat sesuai lokasi Anda.",
        url: "/jadwal-shalat",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Doa Harian",
        short_name: "Doa",
        description: "Kumpulan doa sehari-hari dengan latin dan arti.",
        url: "/doa",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Tasbih Digital",
        short_name: "Tasbih",
        description: "Penghitung dzikir digital.",
        url: "/tasbih",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
