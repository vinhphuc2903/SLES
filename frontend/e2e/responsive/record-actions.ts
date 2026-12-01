import type {Page,Locator} from '@playwright/test'
/** Reveal the action by opening actual row disclosures, on desktop and mobile. */
export async function revealAction(page:Page,target:Locator){
 await page.locator('[data-records]').first().waitFor()
 if(await target.isVisible())return
 const triggers=page.locator('.row-action-trigger')
 for(let i=0;i<await triggers.count();i++){
  if(await target.isVisible())return
  await triggers.nth(i).click()
  if(await target.isVisible())return
  await page.keyboard.press('Escape')
 }
 await target.waitFor({state:'visible'})
}
