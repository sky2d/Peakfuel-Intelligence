import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { answerBrandQuestion } from "@/server/ai/assistant";

const ChatRequestSchema = z.object({
  question: z.string().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .optional(),
  filters: z
    .object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      city: z.string().min(1).optional(),
      storeId: z.string().min(1).optional(),
      keyword: z.string().min(1).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await answerBrandQuestion(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI assistant failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
