import { test, expect, type Page } from "@playwright/test";
import { cellsOf, forestCells, introScript, label } from "../src/engine";

const taskSteps: Record<number, number[]> = {
  1: [2,6,7],
  2: [4,6],
  3: [3,7],
  4: [6],
  5: [1,5],
};
const hit = async (page: Page, ...cells: number[]) => {
  for (const c of cells) await page.locator(`button[data-cell="${c}"]`).click();
};

test("five complete tutorials: interactive tasks, next gating, and record", async ({ page }) => {
  await page.setViewportSize({ width:320, height:568 });
  const errors:string[]=[];
  page.on("pageerror", e=>errors.push(e.message));
  page.on("console", m=>{if(m.type()==="error"||m.type()==="warning")errors.push(m.text());});
  await page.goto("/?open=5&sound=off");
  await page.getByRole("button",{name:label("L-01"),exact:true}).click();
  for(let unit=1;unit<=5;unit++){
    await page.getByRole("button",{name:label("L-06"),exact:true}).nth(unit-1).click();
    const script=introScript(unit);
    for(let step=0;step<script.steps.length;step++){
      await expect(page.getByText(script.steps[step]!.line,{exact:true})).toBeVisible();
      const next=page.getByRole("button",{name:label("L-08"),exact:true});
      if(taskSteps[unit]?.includes(step)) await expect(next).toBeDisabled();
      if(unit===1&&step===2)await hit(page,5,11);
      if(unit===1&&step===6)await hit(page,0,2,4,7);
      if(unit===1&&step===7){await page.waitForTimeout(2500);await hit(page,7,4,7);}
      if(unit===2&&step===4)await hit(page,0,2,4,7);
      if(unit===2&&step===6){await hit(page,...cellsOf("D:M").filter(c=>c!==0));await page.getByRole("button",{name:label("L-11"),exact:true}).click();}
      if(unit===3&&(step===3||step===7))await hit(page,forestCells("A1").라);
      if(unit===4&&step===6)await page.getByRole("button",{name:"F 메이저 펜타토닉",exact:true}).click();
      if(unit===5&&step===1)await hit(page,6);
      if(unit===5&&step===5)await hit(page,0,3,5,6,7,10);
      await expect(next).toBeEnabled();
      await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth)).toBeLessThanOrEqual(1);
      await next.click();
    }
    await expect(page.getByRole("button",{name:label("L-06"),exact:true}).nth(unit-1)).toBeVisible();
  }
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("penta-panda-v1")||"{}"));
  expect(saved.seen.intro).toEqual({"1":true,"2":true,"3":true,"4":true,"5":true});
  expect(errors).toEqual([]);
});
