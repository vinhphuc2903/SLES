import {test,expect,type Page} from '@playwright/test'
import {classroomFixture} from './classroom-fixture'
import {revealAction} from './record-actions'
async function login(page:Page){await classroomFixture(page,'TEACHER',true);await page.goto('/login');await page.getByLabel('Tên đăng nhập').fill('actor');await page.getByLabel('Mật khẩu',{exact:true}).fill('Synthetic-password-123!');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect(page).toHaveURL('/teacher')}
async function fits(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)}
test('Redesign: adaptive records keep selection on resize and hide idle destructive controls',async({page})=>{
 await login(page);await page.goto('/teacher/students');const records=page.locator('[data-records]');await expect(records).toBeVisible();const mobile=page.viewportSize()!.width<1024
 await expect(records).toHaveAttribute('data-records',mobile?'cards':'table');await expect(page.getByRole('button',{name:'Ngừng hoạt động đã chọn',exact:true})).toHaveCount(0)
 await records.getByRole('checkbox').first().check();await expect(page.getByRole('toolbar')).toContainText('Đã chọn: 2');const size=page.viewportSize()!;await page.setViewportSize({width:mobile?1280:440,height:956});await expect(records.getByRole('checkbox').first()).toBeChecked();await expect(page.getByRole('toolbar')).toContainText('Đã chọn: 2');await fits(page);await page.setViewportSize(size)
 await page.getByRole('button',{name:'Bỏ chọn',exact:true}).click();await expect(page.getByRole('toolbar')).toHaveCount(0);await expect(page.getByRole('button',{name:'Ngừng hoạt động đã chọn',exact:true})).toHaveCount(0)
 const reset=page.getByRole('button',{name:'Đặt lại mật khẩu',exact:true}).first();await revealAction(page,reset);await reset.click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(reset).toBeFocused()
})
test('Redesign: advanced filters apply, clear individually and survive resizing',async({page})=>{
 await login(page);await page.goto('/teacher/students');await expect(page.locator('[data-records]')).toBeVisible();const mobile=page.viewportSize()!.width<768
 if(mobile){await expect(page.getByRole('combobox',{name:'Lọc khối lớp'})).toBeHidden();await page.getByRole('button',{name:/^Bộ lọc/}).click();await expect(page.getByRole('dialog',{name:'Bộ lọc nâng cao'})).toBeVisible()}
 await page.getByRole('combobox',{name:'Lọc khối lớp'}).selectOption('grade');await page.getByRole('button',{name:mobile?'Áp dụng bộ lọc':'Áp dụng',exact:true}).click();await expect(page).toHaveURL(/gradeId=grade/);await expect(page.getByRole('button',{name:/Bỏ lọc Khối/})).toBeVisible();await fits(page)
 const size=page.viewportSize()!;await page.setViewportSize({width:mobile?1280:440,height:956});await expect(page).toHaveURL(/gradeId=grade/);await page.setViewportSize(size);await page.getByRole('button',{name:/Bỏ lọc Khối/}).click();await expect(page).not.toHaveURL(/gradeId=/)
 if(mobile){const trigger=page.getByRole('button',{name:/^Bộ lọc/});await trigger.click();await page.keyboard.press('Escape');await expect(trigger).toBeFocused()}
})
test('Redesign: header never overlaps title, navigation and reduced-height dialogs remain reachable',async({page})=>{
 await login(page);await page.goto('/teacher/students');const header=page.locator('header').first(),title=page.locator('main h1');await expect(title).toBeVisible();expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual((await header.boundingBox())!.y+(await header.boundingBox())!.height);await fits(page)
 if(page.viewportSize()!.width>=1024){await page.getByRole('button',{name:'Thu gọn thanh bên'}).click();await expect(page.getByRole('button',{name:'Mở rộng thanh bên'})).toBeVisible();await fits(page)}else{await page.getByRole('button',{name:'Mở điều hướng'}).click();await page.getByRole('dialog').getByRole('link',{name:'Quản lý lớp học'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page).toHaveURL('/teacher/classrooms')}
 await page.goto('/teacher/students');await page.locator('[data-records]').getByRole('checkbox').first().check();await page.getByRole('button',{name:'Ngừng hoạt động đã chọn',exact:true}).click();const size=page.viewportSize()!;await page.setViewportSize({width:size.width,height:360});const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Xác nhận thao tác'}).scrollIntoViewIfNeeded();await expect(dialog.getByRole('button',{name:'Xác nhận thao tác'})).toBeInViewport();await dialog.getByRole('button',{name:'Hủy',exact:true}).click();await expect(page.getByRole('toolbar')).toContainText('Đã chọn: 2')
})
