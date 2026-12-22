import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/citta", route => {
    const { op, message } = route.request().postDataJSON();
    if (op === "chat" && message === "Keep this draft") {
      return route.fulfill({ status: 429, json: {} });
    }
    const fixtures: Record<string, unknown> = {
      ready: { ready: true, version: "baa38725e7dc197c" },
      sessions: Array.from({ length: 6 }, (_, i) => ({ id: String(i), title: "Lesson " + i })),
      create: { id: "local", title: "New conversation", turns: [] },
      chat: {
        response_id: "example",
        response: "## First paragraph\n\n" + "A line of text.\n\n".repeat(24) + "Last paragraph",
        transition: { current: { step: 1 } },
        response_emotion: { joy: 0.75 },
      },
    };
    return route.fulfill({ json: fixtures[op] ?? {} });
  });
  await page.goto("/chat");
  await expect(page.locator(".connection")).toHaveText("Online");
});

test("history search, panel controls, and keyboard composition", async ({ page }) => {
  await page.getByLabel("Refresh sessions").click();
  await page.getByLabel("Search history").fill("lesson 3");
  await expect(page.locator(".session-list button")).toHaveText(["Lesson 3"]);

  for (const name of ["Session history", "Cognitive Insights"]) {
    const toggle = page.getByRole("button", { name });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }

  const field = page.getByRole("textbox", { name: "Message" });
  await page.getByRole("button", { name: "How does चित्त work?" }).click();
  await expect(field).toBeFocused();
  await field.press("End");
  await field.press("Shift+Enter");
  await expect(field).toHaveValue("How does चित्त work?\n");
  await field.press("Enter");
  await expect(page.getByText("First paragraph")).toBeInViewport();
  await page.getByRole("button", { name: "Jump to latest message" }).click();
  await expect(page.getByText("Last paragraph")).toBeInViewport();
  await expect(field).toHaveValue("");
});

test("short mobile viewport keeps the composer reachable and restores a rejected draft", async ({ page }) => {
  const field = page.getByRole("textbox", { name: "Message" });
  const send = page.getByRole("button", { name: "Send message" });
  await page.setViewportSize({ width: 320, height: 640 });
  const prompts = page.locator(".chat-prompts button");
  await expect(prompts).toHaveCount(4);
  for (const prompt of await prompts.all()) await expect(prompt).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Session history" }).click();
  await expect(page.getByRole("dialog", { name: "Sessions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await field.fill("A long draft ".repeat(150));
  await expect(page.getByText("1950 / 2000")).toBeVisible();
  await expect(send).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 320, height: 360 });
  await expect(send).toBeInViewport({ ratio: 1 });
  await field.fill("Keep this draft");
  await send.click();
  await expect(page.locator(".composer").getByRole("alert")).toContainText("Rate limit");
  await expect(field).toHaveValue("Keep this draft");
  await expect(send).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
