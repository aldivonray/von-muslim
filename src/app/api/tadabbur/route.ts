import { NextResponse } from "next/server";
import { getRandomTadabburBatch } from "@/services/tadabbur.service";
import { tadabburQuerySchema } from "@/validators/tadabbur";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = tadabburQuerySchema.safeParse({
    mode: searchParams.get("mode") ?? undefined,
    count: searchParams.get("count") ?? undefined,
    exclude: searchParams.get("exclude") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter permintaan tidak valid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const items = await getRandomTadabburBatch(parsed.data);
    return NextResponse.json(
      { items },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Ayat belum bisa dimuat. Periksa koneksi lalu coba lagi." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
