import { test, expect, request } from '@playwright/test'
import { actor, call, password, preview, sql } from './helpers'

test('Independent two-owner isolation, answer leakage and refresh revocation @smoke', async () => {
  test.setTimeout(90_000)
  const contexts = []
  const anonymous = await request.newContext({ baseURL: process.env.SLES_E2E_API })
  contexts.push(anonymous)
  try {
    expect((await anonymous.post('/api/auth/login', { data: { username: 'does_not_exist_qa', password: 'Incorrect!' } })).status()).toBe(401)
    expect((await anonymous.get('/api/teacher/exams')).status()).toBe(401)
    if (sql("SELECT must_change_password FROM users WHERE username='e2e_admin'") === 't') {
      const initial = await actor('e2e_admin', process.env.SLES_E2E_PASSWORD!)
      contexts.push(initial)
      await call(initial, 'PUT', '/auth/change-password', { currentPassword: process.env.SLES_E2E_PASSWORD!, newPassword: password })
    }
    const admin = await actor('e2e_admin'); contexts.push(admin)
    const owners = []
    for (const suffix of ['a', 'b']) {
      const created = await call(admin, 'POST', '/admin/teachers', { username: 'qa_owner_' + suffix, fullName: 'QA Owner ' + suffix })
      const initial = await actor(created.user.username, created.temporaryPassword); contexts.push(initial)
      await call(initial, 'PUT', '/auth/change-password', { currentPassword: created.temporaryPassword, newPassword: password })
      const teacher = await actor(created.user.username); contexts.push(teacher)
      const grade = (await call(teacher, 'GET', '/teacher/grades')).find((g: { code: string }) => g.code === 'GRADE_10')
      const account = await call(teacher, 'POST', '/teacher/students', { username: 'qa_student_' + suffix, fullName: 'QA Student ' + suffix, gradeId: grade.id })
      const temporary = await actor(account.user.username, account.temporaryPassword); contexts.push(temporary)
      await call(temporary, 'PUT', '/auth/change-password', { currentPassword: account.temporaryPassword, newPassword: password })
      const student = await actor(account.user.username); contexts.push(student)
      owners.push({ teacher, student, grade, account })
    }
    const [a, b] = owners
    const subject = await call(admin, 'POST', '/admin/subjects', { code: 'QA_ISOLATION', name: 'QA Isolation' })
    const chapter = await call(a.teacher, 'POST', '/teacher/chapters', { gradeId: a.grade.id, subjectId: subject.id, name: 'QA Isolation', displayOrder: 1 })
    await call(a.teacher, 'PUT', `/teacher/chapters/${chapter.id}/content`, { content: '# QA isolation' })
    const imported = await preview(a.teacher, chapter.id)
    await call(a.teacher, 'POST', `/teacher/chapters/${chapter.id}/questions/import/confirm`, { token: imported.token })
    await call(a.teacher, 'POST', `/teacher/chapters/${chapter.id}/questions/bulk-publish`, { requestId: crypto.randomUUID(), allEligible: true })
    await call(a.teacher, 'POST', `/teacher/chapters/${chapter.id}/publish`)
    const exam = await call(a.teacher, 'POST', '/teacher/exams', { chapterId: chapter.id, name: 'QA Isolation', durationMinutes: 30 })
    await call(a.teacher, 'POST', `/teacher/exams/${exam.id}/publish`)
    await call(a.teacher, 'POST', `/teacher/exams/${exam.id}/permissions`, { studentId: a.account.user.id })
    const attempt = await call(a.student, 'POST', `/student/exams/${exam.id}/start`)
    expect(JSON.stringify(attempt)).not.toMatch(/isCorrect|questionSnapshot|difficulty/)
    expect((await a.student.get(`/api/student/exam-attempts/${attempt.attemptId}/result`)).status()).toBe(409)
    for (const path of [`/chapters/${chapter.id}`, `/teacher/exams/${exam.id}`, `/teacher/exams/${exam.id}/permissions`]) {
      expect((await b.teacher.get('/api' + path)).status(), path).toBe(404)
    }
    for (const path of [`/student/exam-attempts/${attempt.attemptId}`, `/student/exam-attempts/${attempt.attemptId}/result`]) {
      expect((await b.student.get('/api' + path)).status()).toBe(404)
    }
    expect((await b.student.post(`/api/student/exam-attempts/${attempt.attemptId}/submit`)).status()).toBe(404)
    const q = attempt.questions[0]
    expect((await b.student.put(`/api/student/exam-attempts/${attempt.attemptId}/questions/${q.id}/answer`, { data: { selectedOptionId: q.options[0].id } })).status()).toBe(404)
    expect((await b.teacher.post(`/api/teacher/exams/${exam.id}/permissions`, { data: { studentId: b.account.user.id } })).status()).toBe(404)
    expect((await a.student.get('/api/admin/teachers')).status()).toBe(403)
    // Fresh cookie-bearing session exercises rotation, logout and revoked refresh.
    await call(anonymous, 'POST', '/auth/login', { username: a.account.user.username, password })
    expect((await anonymous.post('/api/auth/refresh')).status()).toBe(200)
    const revokedState = await anonymous.storageState()
    expect((await anonymous.post('/api/auth/logout')).status()).toBe(204)
    expect((await anonymous.post('/api/auth/refresh')).status()).toBe(401)
    // Replay the retained cookie: a missing browser cookie alone does not prove revocation.
    const replay = await request.newContext({ baseURL: process.env.SLES_E2E_API, storageState: revokedState })
    contexts.push(replay)
    expect((await replay.post('/api/auth/refresh')).status()).toBe(401)
    expect(sql(`SELECT count(*) FROM exam_attempts WHERE id='${attempt.attemptId}' AND status='IN_PROGRESS'`)).toBe('1')
  } finally { await Promise.all(contexts.map(c => c.dispose())) }
})
