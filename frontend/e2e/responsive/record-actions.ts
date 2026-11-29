import type {Page,Locator} from '@playwright/test'
/** Open mobile contextual menus as a user would; keep the business assertion unchanged. */
export async function revealAction(page:Page,target:Locator){
 if(page.viewportSize()!.width>=1024)return
 await page.locator('[data-records]').first().waitFor()
 const closed=page.locator('details.record-actions:not([open]) > summary')
 while(!await target.isVisible()&&await closed.count())await closed.first().click()
}
