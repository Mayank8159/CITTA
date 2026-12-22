import {test,expect} from "@playwright/test";

test("Hybrid recognizes casual greetings and does not carry support replies into new topics",async({page})=>{
  await page.goto("/research");
  const lab=page.locator(".v2");
  await lab.getByText("Hybrid Assistant",{exact:true}).click();
  for(const [message,source] of [["how r u","greeting"],["I'm happy!","support"],["Who was Ashoka?","clarification"]]){
    const prompt=lab.locator("textarea");
    await prompt.fill(message);
    await prompt.press("Enter");
    const turn=lab.locator("article").last();
    await expect(turn.locator(".user-message")).toHaveText(message);
    await expect(turn.locator(".assistant-message")).toContainText("Hybrid · "+source);
  }
  await expect(lab.getByText("Ask Medium instead")).toBeVisible();
});

test("Large V2 live checkpoint, modes, mobile switching and simulation",async({page})=>{
  test.setTimeout(300000);
  await page.setViewportSize({width:360,height:760});
  await page.goto("/chat");
  const picker=page.getByRole("combobox",{name:"AI model"});
  await expect(picker).toHaveValue("medium");
  await page.getByLabel("Message",{exact:true}).fill("Medium draft");
  await picker.selectOption("v2");
  const lab=page.locator(".chat-main");
  await lab.getByText("Online").or(lab.getByText("Retry")).waitFor({timeout:60000});
  if(await lab.getByText("Retry").isVisible()) await lab.getByText("Retry").click();
  await expect(lab.getByText("Online")).toBeVisible();
  const insights=lab.getByRole("button",{name:"Cognitive Insights"});
  const drawer=page.getByRole("dialog");
  await insights.click();
  await drawer.getByText("Model information & training").click();
  await expect(drawer).toContainText("4102755636e217d3");
  await expect(drawer).toContainText("2.96583");
  await page.keyboard.press("Escape");
  const prompt=lab.locator("textarea");
  await prompt.fill("Once upon a time");
  for(const name of ["Continue text","Regenerate"]){
    const response=page.waitForResponse(r=>r.url().endsWith("/api/citta")&&r.request().postDataJSON().op==="v2Complete");
    await lab.getByRole("button",{name}).click();
    const data=await (await response).json();
    expect(data).toMatchObject({version:"4102755636e217d3",experimental:true});
    expect(data.text.length).toBeGreaterThan(0);
    await expect(lab.locator(".assistant-message")).toHaveText(/Neural/);
    await expect(lab.locator(".assistant-message p")).toHaveText(data.text);
  }
  await lab.getByText("Hybrid Assistant",{exact:true}).click();
  await prompt.fill("2 + 3 * 4");
  await prompt.press("Enter");
  await expect(lab.locator("article")).toContainText("calculator");
  await expect(lab.locator("article")).toContainText("14");
  await prompt.fill("What did we discuss?");
  await prompt.press("Enter");
  await expect(lab.locator("article").last()).toContainText("2 + 3 * 4");
  await insights.click();
  await drawer.getByText("Cognitive simulation").click();
  await drawer.getByText("Advance state").click();
  await expect(drawer.locator("details").last()).toContainText("citta");
  await page.keyboard.press("Escape");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await picker.selectOption("medium");
  await expect(page.getByLabel("Message",{exact:true})).toHaveValue("Medium draft");
  await picker.selectOption("v2");
  await lab.getByText("Neural Generation").click();
  await expect(lab.locator("article")).toHaveCount(1);
  await lab.getByLabel("Clear conversation").click();
  await page.getByRole("button",{name:"Confirm",exact:true}).click();
  await expect(lab.locator("article")).toHaveCount(0);
  await page.reload();
  await expect(picker).toHaveValue("v2");
});
