import { expect, test } from "@playwright/test";

test.afterEach(async ({ page }) => {
  if (page.isClosed() || page.url()==="about:blank") return;
  const failed = await page.evaluate(async () => {
    const sessions = JSON.parse(localStorage.getItem("citta-small-v1") ?? "{}").state?.sessions ?? [];
    const errors = [];
    for(const {id} of sessions){
      const response=await fetch("/api/citta",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({op:"delete",id})});
      if(!response.ok && response.status!==404) errors.push(response.status);
    }
    return errors;
  });
  expect(failed).toEqual([]);
});

test("live mobile chat, isolation, regeneration, feedback and restore",async({page,browser})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/chat");
  await expect(page.getByRole("heading",{name:"CITTA Medium v15"})).toBeVisible();
  const box=page.getByRole("textbox",{name:"Message"});
  await box.fill("What is 7 + 5?");
  await box.press("Enter");
  await expect(page.locator(".assistant-message")).toContainText("12");
  await expect(box).toBeEditable();
  const id=await page.evaluate(()=>JSON.parse(localStorage.getItem("citta-small-v1")!).state.activeId);
  const other=await browser.newPage();
  await other.goto(new URL("/chat",page.url()).href);
  for(const op of ["sessions","get","state","trace","delete","chat","feedback","regenerate"]){
    expect(await other.evaluate(async body=>(await fetch("/api/citta",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)})).status,{op,id})).toBe(403);
  }
  await other.close();
  await box.fill("And plus 3?");
  await box.press("Enter");
  await expect(page.locator(".assistant-message")).toHaveCount(2);
  const regeneration=page.waitForResponse(r=>r.url().endsWith("/api/citta") && r.request().postDataJSON()?.op==="regenerate");
  await page.getByLabel("Regenerate reply").click();
  const replaced=await regeneration;
  expect(replaced.ok()).toBeTruthy();
  expect(replaced.request().postDataJSON()).toMatchObject({step:1,variant:1,message:"And plus 3?"});
  await expect(page.locator(".assistant-message")).toHaveCount(2);
  await expect(box).toBeEditable();
  await expect(page.locator(".composer").getByRole("alert")).toHaveCount(0,{timeout:2000});
  await page.getByLabel("Helpful",{exact:true}).last().click();
  await expect(page.getByLabel("Helpful",{exact:true}).last()).toHaveAttribute("aria-pressed","true");
  await page.reload();
  await expect(page.locator(".assistant-message")).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByLabel("Clear conversation").click();
  await page.getByRole("button",{name:"Confirm",exact:true}).click();
  await expect(page.locator(".assistant-message")).toHaveCount(0);
});

test("mind and emotion controls update the shared simulation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/mind");
  await page.getByRole("combobox", { name: "Stimulus", exact: true }).selectOption("praise");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(page.locator(".mind-history li").first()).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".mind-history li").nth(1)).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("link", { name: "Emotions", exact: true }).click();
  await expect(page.getByRole("group", { name: "Simulated affect history" })).toBeVisible();
  await page.getByRole("slider", { name: /joy/i }).focus();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Apply step" }).click();
  await page.getByRole("link", { name: "Mind Lab", exact: true }).click();
  await expect(page.locator(".mind-history li").first()).toBeVisible();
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
  await page.getByRole("button", { name: "Cognitive Insights" }).click();
  await expect(page.getByRole("dialog", { name: "Cognitive Insights" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Architecture", exact: true }).click();
  await page.getByRole("button", { name: /Transformer decoder/ }).click();
  await expect(page.getByText("Conceptual description", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/memory");
  await expect(page.getByLabel("Search messages")).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Warm ivory" }).click();
  await page.getByRole("switch", { name: /Reduce motion/ }).check();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await page.getByRole("button", { name: "Reset preferences" }).click();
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
  await expect(page.getByRole("complementary", { name: "Cognitive Insights" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Session history" })).toBeVisible();

  await page.setViewportSize({ width: 360, height: 540 });
  await expect(page.getByRole("button", { name: "Cognitive Insights" })).toBeVisible();
  const message = page.getByRole("textbox", { name: "Message" });
  const send = page.getByRole("button", { name: "Send message" });
  await expect(send).toBeInViewport({ ratio: 1 });
  await message.fill("I felt uncertain about the outcome. ".repeat(20));
  await send.click();
  await expect(page.locator(".assistant-message")).toBeVisible();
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
  await expect(page.locator(".assistant-message")).toBeVisible();
});

test("Medium model, live estimates, practice, timeline and conflict recovery",async({page},info)=>{
  await page.setViewportSize({width:1360,height:900});
  await page.goto("/chat");
  await expect(page.getByRole("heading",{name:"CITTA Medium v15"})).toBeVisible();
  await expect(page.locator(".connection")).toContainText("Online");
  const box=page.getByRole("textbox",{name:"Message"});
  const ask=async(message:string)=>{
    await box.fill(message);
    const sent=page.waitForResponse(r=>r.url().endsWith("/api/citta") && r.request().postDataJSON().op==="chat");
    await box.press("Enter");
    const response=await sent;
    expect(response.request().headers().authorization).toBeUndefined();
    expect(response.status()).toBe(200);
    await expect(box).toHaveValue("");
    return response.json();
  };
  const first=await ask("I'm worried. Help me plan my day.");
  await expect(page.getByText("Gentle response")).toBeVisible();
  const orb=page.locator(".tone-orb");
  const previous=await orb.getAttribute("style");
  const lesson=await ask("नालंदा");
  await expect(orb).not.toHaveAttribute("style",previous!);
  await expect(page.locator(".assistant-message").last()).toContainText(lesson.response);
  const analysis=page.locator(".analysis").last();
  await analysis.locator("button").first().click();
  await expect(analysis.getByRole("meter")).toHaveCount(6);
  for(const [key,value] of Object.entries<number>(lesson.response_emotion)){
    await expect(analysis.getByRole("meter",{name:key,exact:true})).toHaveAttribute("aria-valuenow",String(Number((100*value).toFixed(2))));
  }
  const inspector=page.locator(".chat-inspector");
  await inspector.getByRole("combobox").selectOption("0");
  await inspector.getByRole("tab",{name:"Your Emotional Tone"}).click();
  await expect(inspector.getByRole("meter",{name:"joy"})).toHaveAttribute("aria-valuenow",String(Number((first.user_emotion.joy*100).toFixed(2))));
  await inspector.getByRole("tab",{name:"Cognitive State"}).click();
  await expect(inspector.getByRole("meter",{name:"Valence"})).toBeVisible();
  await inspector.getByText("Session trace").click();
  await expect(inspector.locator("pre")).toContainText("step");
  await inspector.getByText("Session trace").click();
  await inspector.getByText("Emotional timeline").click();
  await inspector.getByRole("checkbox").check();
  await inspector.locator(".tone-legend button").first().click();
  await expect(inspector.locator(".recharts-surface").first()).toBeVisible();
  await page.screenshot({path:info.outputPath("insights.png")});
  await page.getByLabel("Refresh sessions").click();
  await expect(box).toBeEditable();
  await expect(page.locator(".composer [role=alert]")).toHaveCount(0);
  await ask("Quiz me");
  await expect(page.getByText("Enter a short answer")).toBeVisible();
  await ask("Bihar");
  await expect(page.locator(".assistant-message").last()).toContainText("बिहार");
  await page.reload();
  await expect(page.locator(".analysis")).toHaveCount(4);
  await page.setViewportSize({width:320,height:640});
  await page.getByRole("button",{name:"Cognitive Insights"}).click();
  const drawer=page.getByRole("dialog");
  await expect(drawer.getByRole("meter")).toHaveCount(6);
  expect(await drawer.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");

  // Make exactly one stale request and check that the client reads back the saved session.
  const operations:string[]=[];
  await page.route("**/api/citta",async route=>{
    const data=route.request().postDataJSON();
    operations.push(data.op);
    if(data.op==="chat") await route.continue({postData:JSON.stringify({...data,step:0})});
    else await route.continue();
  });
  await box.fill("Hello");
  await box.press("Enter");
  await expect(page.locator(".composer").getByRole("alert")).toContainText("Conversation changed");
  expect(operations.filter(op=>["chat","state","get"].includes(op))).toEqual(["chat","state","get"]);
  await expect(page.locator(".assistant-message")).toHaveCount(4);
  await page.unrouteAll();

  // Lose a successful response after the real write, leaving cookies and history intact.
  const requests:string[]=[];
  page.on("request",r=>{
    if(r.url().endsWith("/api/citta")) requests.push(r.postDataJSON().op);
  });
  await page.evaluate(()=>{
    const original=window.fetch;
    window.fetch=async (input,init)=>{
      const result=await original(input,init);
      if(input==="/api/citta" && typeof init?.body==="string" && JSON.parse(init.body).op==="chat" && result.ok){
        await result.text();
        throw new TypeError("Lost connection");
      }
      return result;
    };
  });
  await box.fill("Tell me more");
  await box.press("Enter");
  await expect(page.locator(".assistant-message")).toHaveCount(5);
  expect(requests.filter(op=>["chat","get"].includes(op))).toEqual(["chat","get"]);
});
