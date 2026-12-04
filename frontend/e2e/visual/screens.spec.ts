import {test,expect} from '@playwright/test'
import {fileURLToPath} from 'node:url'
import {classroomFixture} from '../responsive/classroom-fixture'
import {mockStudent} from '../responsive/fixture'
const screens={ADMIN:[['admin-dashboard','/admin']],TEACHER:[['teacher-dashboard','/teacher'],['students','/teacher/students'],['classrooms','/teacher/classrooms'],['classroom-detail','/teacher/classrooms/room'],['student-import','/teacher/students'],['chapter-editor','/teacher/chapters/chapter-1/content'],['question-bank','/teacher/questions'],['question-editor','/teacher/questions/question-1'],['exams','/teacher/exams'],['exam-permissions','/teacher/exams/exam-1/permissions'],['exam-results','/teacher/exams/exam-1/results']],STUDENT:[['student-dashboard','/student'],['lesson','/student/chapters/chapter'],['practice','/student/practice/practice'],['exam-workspace','/student/exam-attempts/exam-attempt'],['profile','/profile']]}
for(const role of ['ADMIN','TEACHER','STUDENT'] as const)test(`visual inventory ${role}`,async({page},info)=>{
 if(role==='STUDENT')await mockStudent(page,true);else await classroomFixture(page,role,true)
 const stage=process.env.UI_CAPTURE==='before'?'before':'after'
 async function capture(name:string){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:fileURLToPath(new URL(`../../../docs/screenshots/${process.env.UI_SCREENSHOT_SET??"ui-redesign"}/${stage}/${name}-${info.project.name}.png`,import.meta.url))})}
 await page.goto('/login');await expect(page.getByRole('button',{name:'Đăng nhập',exact:true})).toBeVisible();if(role==='ADMIN')await capture('login')
 await page.getByLabel('Tên đăng nhập').fill('actor');await page.getByLabel('Mật khẩu',{exact:true}).fill('Synthetic-password-123!');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect(page).toHaveURL('/'+role.toLowerCase())
 for(const [name,path] of screens[role]){
  await page.goto(path);await expect(page.locator('main h1').first()).toBeVisible();await expect(page.locator('main').getByText('Đang tải dữ liệu…',{exact:true})).toHaveCount(0)
  if(name==='student-import'){await page.getByRole('button',{name:'Import học sinh Excel'}).click();await page.getByLabel('File học sinh').setInputFiles({name:'students.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('synthetic preview')});await page.getByRole('button',{name:'Preview học sinh',exact:true}).click();await expect(page.getByRole('region',{name:'Preview học sinh'})).toBeVisible()}
  await capture(name)
 }
})
