import {revealAction} from './record-actions'
import { test, expect, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { mockStudent } from './fixture'
async function login(page:Page){await page.goto('/login');await page.getByLabel('Tên đăng nhập').fill('mobile_student');await page.getByLabel('Mật khẩu',{exact:true}).fill('Mobile-fixture-123!');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect(page).toHaveURL('/student')}
async function fits(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true)}

test('capture representative screens',async({page},info)=>{
 test.skip(info.project.name!=='390x844')
 await mockStudent(page);await login(page)
 for(const [name,path] of [['dashboard','/student'],['lesson','/student/chapters/chapter'],['exam','/student/exam-attempts/exam-attempt']]){
  await page.goto(path);await expect(page.getByRole('heading',{level:1}).first()).toBeVisible();await page.locator('main section').first().waitFor()
  const destination=process.env.CAPTURE_BEFORE||process.env.UPDATE_MOBILE_SCREENSHOTS
   ? fileURLToPath(new URL(`../../../docs/screenshots/student-mobile/${process.env.CAPTURE_BEFORE?'before':'after'}-${name}-390.png`,import.meta.url))
   : info.outputPath(`${name}-390.png`)
  await page.screenshot({path:destination,fullPage:false})
 }
})

test('learning, menu, rich content and profile',async({page})=>{
 await mockStudent(page);await login(page);await fits(page)
 if(page.viewportSize()!.width<1024){await page.getByRole('button',{name:'Mở điều hướng'}).tap();await expect(page.getByRole('dialog')).toBeVisible();await fits(page);await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toBeHidden()}
 await page.getByRole('link',{name:'Học tập theo môn',exact:true}).tap();await page.getByRole('link',{name:/^Học Toán học/}).tap();await fits(page)
 await page.getByRole('link',{name:'Đọc lý thuyết'}).tap();const article=page.getByRole('article',{name:'Nội dung lý thuyết'});await expect(article).toBeVisible();await expect(article.locator('img')).toBeVisible();await fits(page)
 expect(await article.locator('pre').evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true)
 await page.goto('/profile');await expect(page.getByRole('heading',{name:'Hồ sơ cá nhân'})).toBeVisible();await fits(page)
})
for(const kind of ['practice','exam'] as const){
 test(`${kind}: touch, resize, saved answers, submit and history`,async({page})=>{
  const state=await mockStudent(page);await login(page)
  if(kind==='practice'){await page.goto('/student/chapters/chapter/practice');await fits(page);await page.getByRole('button',{name:'Bắt đầu bài mới'}).tap()}
  else{await page.goto('/student/exams');await page.getByRole('link',{name:'Xem chi tiết',exact:true}).tap();await fits(page);await page.getByRole('button',{name:'Bắt đầu thi'}).tap()}
  if(kind==='exam')await expect(page.getByRole('timer')).toBeInViewport()
  const radio=page.getByRole('radio').first();await expect(radio).toBeVisible();await fits(page);await radio.locator('..').tap();await expect(radio).toBeChecked();await expect(page.getByText('Đã đồng bộ với máy chủ',{exact:true})).toBeVisible()
  const size=page.viewportSize()!;await page.setViewportSize({width:size.width===390?414:390,height:844});await expect(radio).toBeChecked();await page.setViewportSize(size)
  await page.getByRole('button',{name:'Câu tiếp',exact:true}).tap();await page.getByRole('button',{name:'Câu trước',exact:true}).tap();await expect(radio).toBeChecked()
  const details=page.locator('details');if(!await details.evaluate(el=>(el as HTMLDetailsElement).open))await details.locator('summary').tap()
  const nav=page.getByRole('navigation',{name:'Điều hướng câu hỏi'});expect((await nav.boundingBox())!.height).toBeLessThanOrEqual(size.width>=1280?size.height*.6+1:257)
  await nav.getByRole('button',{name:/^Câu 2 —/}).tap();await page.getByRole('button',{name:'Câu trước',exact:true}).tap();await expect(radio).toBeChecked()
  if(kind==='exam')await expect(page.getByRole('timer')).toBeInViewport()
  await page.getByRole('button',{name:'Nộp bài',exact:true}).tap();const dialog=page.getByRole('dialog',{name:'Xác nhận nộp bài'});await expect(dialog).toBeVisible();await fits(page);expect(state.submissions).toBe(0)
  await dialog.getByRole('button',{name:'Hủy',exact:true}).tap();await expect(radio).toBeChecked();await page.getByRole('button',{name:'Nộp bài',exact:true}).tap();await dialog.getByRole('button',{name:'Xác nhận nộp',exact:true}).tap()
  await expect(page).toHaveURL(/\/result$/);expect(state.submissions).toBe(1);await fits(page)
  await page.getByRole('link',{name:kind==='exam'?'Lịch sử thi':'Lịch sử luyện tập',exact:true}).last().tap();await expect(page.locator('[data-records]')).toBeVisible();await fits(page)
  await revealAction(page,page.getByRole('link',{name:kind==='exam'?'Xem kết quả thi':'Xem kết quả',exact:true}));await page.getByRole('link',{name:kind==='exam'?'Xem kết quả thi':'Xem kết quả',exact:true}).tap();await expect(page).toHaveURL(/\/result$/);await fits(page)
 })
}
test('loading, empty, error and retry',async({page})=>{
 const state=await mockStudent(page);await login(page);state.loading=true;await page.goto('/student/subjects');await expect(page.getByRole('status').first()).toBeVisible();await fits(page);await expect(page.getByRole('link',{name:/^Học Toán học/})).toBeVisible();state.loading=false
 state.empty=true;await page.reload();await expect(page.getByText('Chưa có môn học',{exact:true})).toBeVisible();await fits(page)
 state.empty=false;state.error=true;await page.reload();await expect(page.getByRole('alert')).toBeVisible();await fits(page)
 state.error=false;await page.getByRole('button',{name:'Thử lại'}).tap();await expect(page.getByRole('link',{name:/^Học Toán học/})).toBeVisible()
})
test('password validation, reduced height and confirmed logout',async({page})=>{
 const state=await mockStudent(page);state.user.mustChangePassword=true;await page.goto('/login');await page.getByRole('button',{name:'Đăng nhập',exact:true}).tap();await expect(page.getByRole('alert').first()).toBeVisible();await fits(page)
 await page.getByLabel('Tên đăng nhập').fill('mobile_student');await page.getByLabel('Mật khẩu',{exact:true}).fill('Mobile-fixture-123!');await page.getByRole('button',{name:'Đăng nhập',exact:true}).tap();await expect(page).toHaveURL('/change-password')
 const size=page.viewportSize()!;await page.setViewportSize({width:size.width,height:Math.min(360,size.height)});await page.getByRole('button',{name:'Cập nhật mật khẩu'}).tap();await expect(page.getByRole('alert').first()).toBeVisible()
 for(const label of ['Mật khẩu hiện tại','Mật khẩu mới','Xác nhận mật khẩu mới'])await page.getByLabel(label,{exact:true}).fill(label==='Mật khẩu hiện tại'?'Mobile-fixture-123!':'Updated-fixture-456!')
 await fits(page);await page.getByRole('button',{name:'Cập nhật mật khẩu'}).tap();await expect(page).toHaveURL('/login');expect(state.passwordChanges).toBe(1)
 state.user.mustChangePassword=false;await page.setViewportSize(size);await login(page)
 await page.getByRole('button',{name:/^Menu tài khoản/}).tap();await page.getByRole('button',{name:'Đăng xuất',exact:true}).tap();await page.getByRole('dialog').getByRole('button',{name:'Hủy',exact:true}).tap();expect(state.logouts).toBe(0)
 await page.getByRole('button',{name:/^Menu tài khoản/}).tap();await page.getByRole('button',{name:'Đăng xuất',exact:true}).tap();await page.getByRole('dialog').getByRole('button',{name:'Đăng xuất',exact:true}).tap();await expect(page).toHaveURL('/login');expect(state.logouts).toBe(1)
})
