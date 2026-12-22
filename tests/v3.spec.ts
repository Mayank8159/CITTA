import {test,expect} from "@playwright/test";
for(const width of [360,1280]){
 test("V3 preview and dashboard at "+width,async({page})=>{
   await page.setViewportSize({width,height:820});
   await page.route("**/api/citta",r=>r.fulfill({status:503,json:{}}));
   await page.route("**/api/v3",r=>{
     const {op}=r.request().postDataJSON();
     const data:Record<string,unknown>={ready:{ready:false,status:"in development",modes:["hybrid"]},sessions:[],create:{id:"session"},chat:{response_id:"reply",response:"**Fixture text**",source:"retrieval",latency_ms:12,citations:[{title:"Fixture evidence"}]}};
     return r.fulfill({json:data[op]??{}});
   });
   await page.goto("/chat");
   const selector=page.getByRole("combobox",{name:"AI model"});
   await selector.selectOption("v3");
   const box=page.getByRole("region",{name:"Large V3 conversation"});
   await expect(box.getByText(/retrieval preview/)).toBeVisible();
   await expect(box.getByRole("button",{name:"Neural Chat"})).toBeDisabled();
   await box.getByLabel("Message").fill("what is imperamance");
   await box.getByRole("button",{name:"Send"}).click();
   await expect(box.getByText("Fixture text")).toBeVisible();
   await expect(box.getByText(/Fixture evidence/)).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
   await selector.selectOption("medium");
   await selector.selectOption("v3");
   await expect(box.getByText("Fixture text")).toBeVisible();
   await page.goto("/research");
   await expect(page.getByRole("region",{name:"Large V3 training"})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
