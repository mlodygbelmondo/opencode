import { expect, test } from "bun:test"

const { usageKey } = await import("../../../src/cli/cmd/tui/feature-plugins/sidebar/context")

test("usageKey includes message count", () => {
  expect(usageKey(null, 1)).toBeNull()
  expect(usageKey("github-copilot", 1)).toEqual({ id: "github-copilot", len: 1 })
  expect(usageKey("github-copilot", 2)).toEqual({ id: "github-copilot", len: 2 })
})
