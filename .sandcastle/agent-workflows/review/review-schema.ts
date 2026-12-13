import { z } from "zod";

export const reviewSchema = z
  .strictObject({
    comments: z
      .array(
        z.strictObject({
          path: z.string().min(1).describe("The file, relative to the repository root."),
          line: z
            .number()
            .int()
            .positive()
            .describe(
              "A line in the file as it is now, inside a hunk of the diff against the base. A comment outside the hunks is dropped.",
            ),
          body: z
            .string()
            .min(1)
            .describe(
              "The finding, in Markdown, in at most three sentences: the rule heading or spec line it breaks, then what to do instead. The verdict does not repeat it, so this is its only explanation.",
            ),
        }),
      )
      .describe("One entry per finding you left unfixed. Empty is fine."),
  })
  .describe("The review's inline comments.");
