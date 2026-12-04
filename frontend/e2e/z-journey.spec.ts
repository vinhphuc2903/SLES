import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { actor, call, login, sql, workbook } from './helpers'
import { confirm, forcedChange, mutation, timestamp } from './journey-helpers'

// No seed(), business API writes, route mocks or database writes in this journey.
test('Golden business journey @journey @smoke', async ({ browser }, testInfo) => {
  test.setTimeout(240_000)
  const videoDir = testInfo.outputPath('role-videos')
  const contexts = await Promise.all(['admin', 'teacher', 'student'].map(() => browser.newContext({ recordVideo: { dir: videoDir } })))
  const [admin, teacher, student] = await Promise.all(contexts.map(c => c.newPage()))
  const dir = mkdtempSync(join(tmpdir(), 'sles-journey-'))
  const questions = workbook()
  let year = '', subject = '', teacherId = '', temporary = '', classroom = '', chapter = '', exam = '', studentId = '', studentTemporary = ''
  let attemptId = '', expectedScore = 0
  try {
    await test.step('Admin: authenticate and create year, subject and teacher through UI', async () => {
      // Supports isolated --grep execution and the full suite, which has already activated Admin.
      const forced = sql("SELECT must_change_password FROM users WHERE username='e2e_admin'") === 't'
      if (forced) await forcedChange(admin, 'e2e_admin', process.env.SLES_E2E_PASSWORD!)
      else await login(admin, 'e2e_admin')
      await admin.goto('/admin/academic-years')
      await admin.getByRole('button', { name: 'Tạo năm học', exact: true }).click()
      await admin.getByLabel('Tên năm học', { exact: true }).fill('Journey 2026–2027')
      await admin.getByLabel('Ngày bắt đầu').fill('2026-09-01')
      await admin.getByLabel('Ngày kết thúc').fill('2027-06-01')
      year = (await mutation(admin, '/admin/academic-years', () => admin.getByRole('button', { name: 'Lưu năm học' }).click())).id
      await admin.goto('/admin/subjects/new')
      await admin.getByLabel('Mã môn học').fill('JOURNEY_CHEM')
      await admin.getByLabel('Tên môn học').fill('Journey Chemistry')
      subject = (await mutation(admin, '/admin/subjects', () => admin.getByRole('button', { name: 'Tạo môn học', exact: true }).click())).id
      await admin.goto('/admin/teachers/new')
      await admin.getByLabel('Tên đăng nhập').fill('journey_teacher')
      await admin.getByLabel('Họ và tên').fill('Journey Teacher')
      const created = await mutation(admin, '/admin/teachers', () => admin.getByRole('button', { name: 'Tạo giáo viên', exact: true }).click())
      teacherId = created.user.id; temporary = created.temporaryPassword
    })
    await test.step('Teacher: forced password change, classroom and real student XLSX import', async () => {
      await forcedChange(teacher, 'journey_teacher', temporary); temporary = ''
      await teacher.goto('/teacher/classrooms/new')
      await teacher.getByLabel('Tên lớp', { exact: true }).fill('Journey 10A')
      await teacher.getByLabel('Năm học', { exact: true }).selectOption(year)
      await teacher.getByLabel('Khối', { exact: true }).selectOption({ label: 'Lớp 10' })
      classroom = (await mutation(teacher, '/teacher/classrooms', () => teacher.getByRole('button', { name: 'Lưu lớp học' }).click())).id
      await teacher.goto('/teacher/classrooms/' + classroom)
      const file = join(dir, 'students.xlsx')
      execFileSync('python3', ['e2e/student-workbook.py', file, '--journey'])
      await teacher.getByRole('button', { name: 'Import học sinh Excel' }).click()
      await teacher.getByLabel('File học sinh').setInputFiles(file)
      await teacher.getByRole('button', { name: 'Preview học sinh', exact: true }).click()
      await expect(teacher.getByRole('region', { name: 'Preview học sinh' })).toContainText('Hợp lệ: 1 · Lỗi: 0')
      await teacher.getByRole('checkbox', { name: /Tôi nhận mật khẩu/ }).check()
      await teacher.getByRole('button', { name: 'Xác nhận nhập học sinh' }).click()
      const imported = await mutation(teacher, '/teacher/students/import/confirm', () => teacher.getByRole('button', { name: 'Tạo các dòng hợp lệ' }).click())
      expect(imported.createdCount).toBe(1); expect(imported.failedCount).toBe(0)
      studentId = imported.rows[0].studentId; studentTemporary = imported.rows[0].temporaryPassword
      await teacher.getByRole('button', { name: 'Đã lưu an toàn, đóng kết quả' }).click()
      expect(sql(`SELECT count(*) FROM classroom_students WHERE classroom_id='${classroom}' AND student_id='${studentId}' AND removed_at IS NULL`)).toBe('1')
    })
    await test.step('Teacher: create lesson, import 200 known questions and publish content', async () => {
      await teacher.goto('/teacher/chapters/new')
      await teacher.getByLabel('Tên chương').fill('Journey Atomic Theory')
      await teacher.getByLabel('Khối lớp').selectOption({ label: 'Lớp 10' })
      await teacher.getByLabel('Môn học').selectOption(subject)
      chapter = (await mutation(teacher, '/teacher/chapters', () => teacher.getByRole('button', { name: 'Tạo chương học', exact: true }).click())).id
      await teacher.goto(`/teacher/chapters/${chapter}/content`)
      await teacher.getByLabel('Nội dung Markdown').fill('# Journey Atomic Theory\n\nAtoms contain electrons.')
      await teacher.getByRole('button', { name: 'Lưu nội dung', exact: true }).click()
      await expect(teacher.getByText('Đã lưu ·', { exact: false })).toBeVisible()
      await teacher.goto(`/teacher/chapters/${chapter}/questions`)
      await teacher.getByRole('button', { name: 'Import Excel', exact: true }).click()
      await teacher.getByLabel('File Excel').setInputFiles(questions.file)
      await teacher.getByRole('button', { name: 'Kiểm tra file' }).click()
      await expect(teacher.getByText('Tổng dòng: 200 · Hợp lệ: 200 · Không hợp lệ: 0')).toBeVisible()
      await teacher.getByRole('button', { name: 'Xác nhận import' }).click()
      await teacher.getByRole('button', { name: 'Nhập tất cả', exact: true }).click()
      await expect(teacher.getByText('Đã nhập 200 câu hỏi bản nháp.')).toBeVisible()
      await teacher.getByRole('button', { name: 'Xuất bản mọi bản nháp hợp lệ trong chương' }).click()
      const published = await mutation(teacher, `/teacher/chapters/${chapter}/questions/bulk-publish`, () => teacher.getByRole('button', { name: 'Xác nhận xuất bản', exact: true }).click())
      expect(published.publishedCount).toBe(200)
      await teacher.goto('/teacher/chapters/' + chapter)
      await confirm(teacher, 'Xuất bản')
      await expect(teacher.getByText('Đã xuất bản', { exact: true })).toBeVisible()
    })
    await test.step('Teacher: create and publish exam; preview and grant classroom access', async () => {
      await teacher.goto('/teacher/exams/new')
      await teacher.getByRole('radio', { name: /Journey Atomic Theory/ }).check()
      await teacher.getByLabel('Tên bài kiểm tra').fill('Journey Final Exam')
      exam = (await mutation(teacher, '/teacher/exams', () => teacher.getByRole('button', { name: 'Tạo bài kiểm tra', exact: true }).click())).id
      await teacher.goto('/teacher/exams/' + exam)
      await confirm(teacher, 'Xuất bản bài kiểm tra')
      await expect(teacher.getByRole('button', { name: 'Xuất bản bài kiểm tra', exact: true })).toBeHidden()
      await teacher.goto(`/teacher/exams/${exam}/permissions`)
      await teacher.getByRole('button', { name: 'Chọn lớp tham gia' }).click()
      await teacher.getByRole('checkbox', { name: 'Chọn lớp thi Journey 10A', exact: true }).check()
      await teacher.getByRole('button', { name: 'Preview quyền theo lớp' }).click()
      await expect(teacher.getByText('Tổng học sinh: 1 · Có thể cấp mới: 1')).toBeVisible()
      await teacher.getByRole('button', { name: 'Cấp quyền theo lớp', exact: true }).click()
      await teacher.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click()
      await expect(teacher.getByRole('status').filter({ hasText: 'Thành công: 1' })).toBeVisible()
      expect(sql(`SELECT count(*) FROM exam_permissions WHERE exam_id='${exam}' AND student_id='${studentId}'`)).toBe('1')
    })
    await test.step('Student: onboarding, classroom, lesson, practice persistence and score/history', async () => {
      await forcedChange(student, 'journey_student', studentTemporary); studentTemporary = ''
      await student.goto('/profile')
      await student.getByRole('button', { name: 'Xem lớp và năm học' }).click()
      await expect(student.getByText(/Journey 10A ·/)).toBeVisible()
      await student.goto('/student/chapters/' + chapter)
      await expect(student.getByRole('article', { name: 'Nội dung lý thuyết' })).toContainText('Atoms contain electrons.')
      await student.getByRole('link', { name: 'Luyện tập chương này' }).click()
      const attempt = await mutation(student, `/student/chapters/${chapter}/practice`, () => student.getByRole('button', { name: 'Bắt đầu bài mới', exact: true }).click())
      expect(attempt.questions).toHaveLength(200)
      await student.getByRole('radio', { name: /Đúng/ }).check()
      await expect(student.getByText('Đã đồng bộ với máy chủ')).toBeVisible()
      await student.reload()
      await expect(student.getByRole('radio', { name: /Đúng/ })).toBeChecked()
      await student.getByRole('button', { name: 'Nộp bài', exact: true }).click()
      await student.getByRole('dialog').getByRole('button', { name: 'Xác nhận nộp', exact: true }).click()
      await expect(student).toHaveURL(/\/result$/)
      const read = await actor('journey_student')
      try {
        const result = await call(read, 'GET', `/student/practice/${attempt.attemptId}/result`)
        expect(result.correctAnswers).toBe(1); expect(result.score).toBe(10 / attempt.questions.length)
      } finally { await read.dispose() }
      await student.goto('/student/practice/history')
      await expect(student.getByRole('link', { name: 'Xem kết quả', exact: true })).toHaveAttribute('href', `/student/practice/${attempt.attemptId}/result`)
    })
    await test.step('Student: randomized exam answers, persisted timer, cancel then submit, no retake', async () => {
      await student.goto('/student/exams/' + exam)
      const attempt = await mutation(student, `/student/exams/${exam}/start`, () => student.getByRole('button', { name: 'Bắt đầu thi', exact: true }).click())
      attemptId = attempt.attemptId
      expect(attempt.questions).toHaveLength(10)
      expect(JSON.stringify(attempt)).not.toMatch(/isCorrect|questionSnapshot|difficulty/)
      // Known workbook answer text, independent of shuffled option labels or question order.
      const correctCount = 7
      for (let i = 0; i < attempt.questions.length; i++) {
        await expect(student.getByRole('heading', { name: `Câu ${i + 1} / 10`, exact: true })).toBeVisible()
        const q = attempt.questions[i]
        const number = /^Hoá học câu (\d+)$/.exec(q.content)?.[1]
        expect(number).toBeTruthy()
        const answer = i < correctCount ? new RegExp(`Đúng ${number}$`) : /Sai B$/
        await mutation(student, `/student/exam-attempts/${attemptId}/questions/${q.id}/answer`, () => student.getByRole('radio', { name: answer }).check(), 'PUT')
        await expect(student.getByText('Đã đồng bộ với máy chủ')).toBeVisible()
        if (i < attempt.questions.length - 1) await student.getByRole('button', { name: 'Câu tiếp', exact: true }).click()
      }
      expectedScore = 10 * correctCount / attempt.questions.length
      await student.reload()
      await expect(student.getByRole('timer', { name: 'Thời gian còn lại' })).toHaveText(/^\d{2}:\d{2}$/)
      const read = await actor('journey_student')
      try {
        const restored = await call(read, 'GET', `/student/exam-attempts/${attemptId}`)
        expect(timestamp(restored.expiresAt)).toBe(timestamp(attempt.expiresAt))
        expect(restored.remainingSeconds).toBeLessThanOrEqual(attempt.remainingSeconds)
        expect(restored.remainingSeconds).toBeGreaterThan(0)
        expect(restored.questions.every((q: { selectedOptionId: string | null }) => q.selectedOptionId !== null)).toBe(true)
        await student.getByRole('button', { name: /^Câu 1 —/ }).click()
        await expect(student.getByRole('radio', { name: /Đúng/ })).toBeChecked()
        await student.getByRole('button', { name: 'Nộp bài', exact: true }).click()
        await student.getByRole('dialog').getByRole('button', { name: 'Hủy', exact: true }).click()
        expect((await call(read, 'GET', `/student/exam-attempts/${attemptId}`)).status).toBe('InProgress')
        await student.getByRole('button', { name: 'Nộp bài', exact: true }).click()
        await student.getByRole('dialog').getByRole('button', { name: 'Xác nhận nộp', exact: true }).click()
        await expect(student).toHaveURL(/\/result$/)
        const result = await call(read, 'GET', `/student/exam-attempts/${attemptId}/result`)
        expect(result.score).toBe(expectedScore); expect(result.correctAnswers).toBe(correctCount)
        expect(result.incorrectAnswers).toBe(3); expect(result.unansweredAnswers).toBe(0)
        await expect(student.getByText('7 / 10 · 70%', { exact: true })).toBeVisible()
      } finally { await read.dispose() }
      await student.goto('/student/exams/history')
      await expect(student.getByRole('link', { name: 'Xem kết quả thi' })).toHaveAttribute('href', `/student/exam-attempts/${attemptId}/result`)
      await student.goto('/student/exams/' + exam)
      await expect(student.getByRole('link', { name: 'Xem kết quả thi', exact: true })).toBeVisible()
      await expect(student.getByRole('button', { name: 'Bắt đầu thi', exact: true })).toBeHidden()
      expect(sql(`SELECT count(*) FROM exam_attempts WHERE exam_id='${exam}' AND student_id='${studentId}'`)).toBe('1')
    })
    await test.step('Teacher: official result, answers and completion; close exam', async () => {
      await teacher.goto(`/teacher/exams/${exam}/results`)
      await expect(teacher.getByText(`${expectedScore} / 10`, { exact: true })).toBeVisible()
      await teacher.getByRole('link', { name: 'Xem bài làm' }).click()
      await expect(teacher.getByText('Trả lời đúng', { exact: true })).toHaveCount(7)
      await expect(teacher.getByText('Trả lời sai', { exact: true })).toHaveCount(3)
      await teacher.goto('/teacher/exams/' + exam)
      await confirm(teacher, 'Đóng bài kiểm tra')
      await expect(teacher.getByRole('button', { name: 'Đóng bài kiểm tra', exact: true })).toBeHidden()
      expect(sql(`SELECT status FROM exams WHERE id='${exam}'`)).toBe('CLOSED')
    })
    await test.step('Admin: verify created records and supported dashboard totals', async () => {
      await admin.goto('/admin/teachers/' + teacherId)
      await expect(admin.getByRole('heading', { name: 'Journey Teacher', exact: true })).toBeVisible()
      await admin.goto('/admin/classrooms')
      await expect(admin.getByText('Journey 10A', { exact: true })).toBeVisible()
      await admin.goto('/admin/academic-years')
      await expect(admin.getByText('Journey 2026–2027', { exact: true })).toBeVisible()
      await admin.goto('/admin')
      for (const [name, table, predicate] of [['Giáo viên', 'users', "deleted_at IS NULL AND role_id=(SELECT id FROM roles WHERE code='TEACHER')"], ['Môn học', 'subjects', 'true']]) {
        const total = Number(sql(`SELECT count(*) FROM ${table} WHERE ${predicate}`))
        await expect(admin.getByRole('region', { name, exact: true }).locator('dd').first()).toHaveText(new Intl.NumberFormat('vi-VN').format(total))
      }
    })
  } finally {
    questions.dispose(); rmSync(dir, { recursive: true, force: true })
    await Promise.all(contexts.map(c => c.close()))
    if (testInfo.status !== testInfo.expectedStatus) {
      for (const [index, page] of [admin, teacher, student].entries()) {
        const video = page.video()
        if (video) await testInfo.attach(`role-${index}-video`, { path: await video.path(), contentType: 'video/webm' })
      }
    } else rmSync(videoDir, { recursive: true, force: true })
  }
})
