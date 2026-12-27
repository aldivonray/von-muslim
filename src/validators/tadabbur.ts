import { z } from "zod";

export const tadabburModes = ["semua", "pendek", "juz30"] as const;
export type TadabburMode = (typeof tadabburModes)[number];

const verseRefPattern = /^\d{1,3}:\d{1,3}$/;

export const tadabburQuerySchema = z.object({
  mode: z.enum(tadabburModes).default("semua"),
  count: z.coerce.number().int().min(1).max(12).default(8),
  exclude: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw) return [];
      return raw
        .split(",")
        .map((item) => item.trim())
        .filter((item) => verseRefPattern.test(item))
        .slice(0, 60);
    }),
});

export type TadabburQuery = z.infer<typeof tadabburQuerySchema>;
