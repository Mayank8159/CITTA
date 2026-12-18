import { expect, test } from "@playwright/test";

test("chat, regeneration, ratings, and session data persist locally", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Explore the Mind" }).click();
  await page.getByRole("textbox", { name: "Message" }).fill("I failed my test");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("That sounds difficult.", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Cognitive state" }).getByText("#1", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Regenerate reply" }).click();
  await expect(page.getByText("We can slow down", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Copy reply" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Helpful", exact: true }).click();
  await page.getByRole("link", { name: "Learning", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Learning Lab", exact: true })).toBeVisible();
  await expect(page.getByText("Helpful", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Run simulation" }).click();
  await expect(page.getByRole("group", { name: "Simulated reward history" })).toBeVisible();
  await page.goto("/chat");
  await expect(page.getByText("I failed my test", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Clear conversation" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What’s on your mind?" })).toBeVisible();
});

test("mind and emotion controls update the shared simulation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/mind");
  await page.getByRole("combobox", { name: "Stimulus", exact: true }).selectOption("praise");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(page.getByText("praise · Presence")).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByText("praise · Dissolution")).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("link", { name: "Emotions", exact: true }).click();
  await expect(page.getByRole("group", { name: "Simulated affect history" })).toBeVisible();
  await page.getByRole("slider", { name: /joy/i }).focus();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Apply step" }).click();
  await page.getByRole("link", { name: "Mind Lab", exact: true }).click();
  await expect(page.getByText("Custom affect input")).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByText("Step or play to create the first transition.")).toBeVisible();
});

test("mobile drawers, architecture details, memory filters and settings work", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/chat");
  await page.getByRole("button", { name: "Session history" }).click();
  await expect(page.getByRole("dialog", { name: "Sessions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Session history" })).toBeFocused();
  await page.getByRole("button", { name: "State inspector" }).click();
  await expect(page.getByRole("dialog", { name: "State inspector" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Architecture", exact: true }).click();
  await page.getByRole("button", { name: /Transformer decoder/ }).click();
  await expect(page.getByText("Proposed, untrained.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/memory");
  await page.getByLabel("Memory type").selectOption("semantic");
  await page.getByRole("searchbox", { name: "Search memory" }).fill("origination");
  await expect(page.getByRole("heading", { name: "Dependent origination" })).toBeVisible();
  await page.getByRole("button", { name: "Delete Dependent origination" }).click();
  await expect(page.getByRole("heading", { name: "No matching records" })).toBeVisible();
  await page.getByRole("button", { name: "Restore examples" }).click();
  await expect(page.getByRole("heading", { name: "Dependent origination" })).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Warm ivory" }).click();
  await page.getByRole("switch", { name: /Reduce motion/ }).check();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await page.getByRole("button", { name: "Reset mock data" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

for (const [name, width, height] of [["desktop", 1440, 970], ["landscape tablet", 1024, 768], ["tablet", 820, 1060], ["portrait tablet", 768, 1024], ["mobile", 390, 844], ["small mobile", 320, 620]] as const) {
  test(`layout fits ${name}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const path of ["/", "/chat", "/mind", "/architecture", "/emotions", "/memory", "/learning", "/research", "/settings"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await page.evaluate(() => document.fonts.ready);
      const overflows = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflows, path).toBe(false);
      if (path === "/" && width <= 1120) {
        const lineFits = await page.locator("#hero-title em").evaluate((line) => {
          const text = line.getBoundingClientRect();
          const column = line.closest(".hero-content")?.getBoundingClientRect();
          return !!column && text.left >= column.left - 1 && text.right <= column.right + 1;
        });
        expect(lineFits, "hero headline fits its column").toBe(true);
      }
      if (["/", "/chat", "/mind"].includes(path) && width !== 320) {
        await page.screenshot({ path: info.outputPath(path === "/" ? "landing.png" : `${path.slice(1)}.png`), fullPage: true, caret: "initial" });
      }
    }
    expect(errors).toEqual([]);
  });
}


test("Mind Lab renders a particle field and honors reduced motion", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/mind");
  const field = page.getByRole("region", { name: "Cognitive field" });
  const supportsWebGL = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));
  if (supportsWebGL) {
    await expect(field.locator("canvas[data-engine]")).toBeVisible();
    await field.locator("canvas[data-engine]").hover();
    await field.screenshot({ path: info.outputPath("particle-field.png"), caret: "initial" });
  } else {
    await expect(field.locator(".lab-enso canvas")).toBeVisible();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(field.locator(".lab-enso canvas")).toBeVisible();
});

test("the landing Enso flows and becomes still with reduced motion", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const enso = page.getByRole("img", { name: /golden Enso/ }).locator("canvas");
  await enso.scrollIntoViewIfNeeded();
  const changesBetweenFrames = () => enso.evaluate(async (canvas: HTMLCanvasElement) => {
    const before = canvas.toDataURL();
    for (let frame = 0; frame < 8; frame++) await new Promise(requestAnimationFrame);
    return canvas.toDataURL() !== before;
  });
  await expect.poll(changesBetweenFrames).toBe(true);
  await enso.screenshot({ path: info.outputPath("golden-sweep.png"), caret: "initial" });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(changesBetweenFrames).toBe(false);
});

test("tablet chat keeps its inspector visible and phone chat keeps sending in reach", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  const artwork = await page.locator(".hero-art").boundingBox();
  expect(title).not.toBeNull();
  expect(artwork).not.toBeNull();
  expect(title!.x + title!.width).toBeLessThan(artwork!.x);

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Chat", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Cognitive state" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Session history" })).toBeVisible();

  await page.setViewportSize({ width: 360, height: 540 });
  await expect(page.getByRole("button", { name: "State inspector" })).toBeVisible();
  const message = page.getByRole("textbox", { name: "Message" });
  const send = page.getByRole("button", { name: "Send message" });
  await expect(send).toBeInViewport({ ratio: 1 });
  await message.fill("I felt uncertain about the outcome. ".repeat(20));
  await send.click();
  await expect(page.getByRole("log").getByText("There may be a few ways", { exact: false }).first()).toBeVisible();
  await expect(send).toBeInViewport({ ratio: 1 });
});

test("the Devanagari name appears in navigation, metadata, and chat", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("चित्त | Intelligence in Impermanence");
  await expect(page.getByRole("banner").getByRole("link", { name: "चित्त home" })).toBeVisible();
  await expect(page.locator("footer").getByRole("link", { name: "चित्त home" })).toBeVisible();
  await expect(page.locator('.hero-name[lang="sa-Deva"]')).toHaveText("चित्त");
  const loaded = await page.evaluate(async () => {
    const normal = '400 28px "Tiro Devanagari Sanskrit"';
    const italic = 'italic 400 28px "Tiro Devanagari Sanskrit"';
    return Promise.all([
      document.fonts.load(normal, "Rūpa Saññā Saṅkhāra Viññāṇa"),
      document.fonts.load(normal, "चित्त"),
      document.fonts.load(italic, "Impermanence."),
    ]).then((groups) => groups.map((group) => group.filter((font) => font.status === "loaded").length));
  });
  expect(loaded[0]).toBeGreaterThanOrEqual(2);
  expect(loaded[1]).toBeGreaterThanOrEqual(1);
  expect(loaded[2]).toBeGreaterThanOrEqual(1);

  await page.getByRole("link", { name: "Explore the Mind" }).click();
  await expect(page).toHaveTitle("Conversation | चित्त");
  await page.getByRole("button", { name: "How does चित्त work?" }).click();
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("How does चित्त work?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".assistant-brand[lang='sa-Deva']")).toHaveText("चित्त");
  await expect(page.getByRole("log").getByText("चित्त models a mind-moment", { exact: false }).first()).toBeVisible();
});
