import { describe, expect, it, vi } from "vitest";
import { executeAnalyticsTool } from "@/server/ai/tools";
import { answerBrandQuestion } from "@/server/ai/assistant";
import type OpenAI from "openai";

describe("AI Assistant Tool Validation & Grounded Execution", () => {
  it("rejects invalid date format in tool arguments", async () => {
    const res = await executeAnalyticsTool("get_visibility_summary", {
      startDate: "invalid-date",
    });
    expect(res.ok).toBe(false);
  });

  it("rejects unknown tool names", async () => {
    const res = await executeAnalyticsTool("drop_database_sql", {});
    expect(res.ok).toBe(false);
  });

  it("handles mocked OpenAI tool-calling roundtrip cleanly", async () => {
    const createMock = vi
      .fn()
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              role: "assistant",
              content: null,
              tool_calls: [
                {
                  id: "call_1",
                  type: "function",
                  function: {
                    name: "get_data_coverage",
                    arguments: "{}",
                  },
                },
              ],
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              role: "assistant",
              content: "Verified data coverage is reported from deterministic analytics.",
            },
          },
        ],
      });

    const mockClient = {
      chat: { completions: { create: createMock } },
    } as unknown as OpenAI;

    const result = await answerBrandQuestion(
      { question: "Can I trust the data?" },
      mockClient,
    );

    expect(result.configured).toBe(true);
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0]?.tool).toBe("get_data_coverage");
    expect(result.answer).toContain("Verified data coverage");
  });
});
