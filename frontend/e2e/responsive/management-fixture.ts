import type { Page } from '@playwright/test';
export const managementLong = 'TenKhongKhoangTrang'.repeat(12);
type Row = {
    id: string;
    [key: string]: unknown;
};
export async function mockManagement(page: Page, role: 'TEACHER' | 'ADMIN', readable=false) {
    const managementLong = readable ? 'Nguyễn Minh Anh' : 'TenKhongKhoangTrang'.repeat(12);
    const date = '2026-11-19T08:00:00Z';
    const person = (id: string): Row => ({ id, username: id, fullName: 'Họ tên ' + managementLong, email: 'test@example.invalid', phone: null, gradeId: 'grade', role: id.startsWith('teacher') ? 'TEACHER' : 'STUDENT', isActive: true, mustChangePassword: false, createdAt: date });
    const subject: Row = { id: 'subject', code: 'MATH', name: 'Toán ' + managementLong, description: 'Mô tả ' + managementLong, isActive: true, createdAt: date, updatedAt: date };
    const chapter = (id: string): Row => ({ id, name: 'Chương ' + managementLong, description: 'Lý thuyết', gradeId: 'grade', gradeName: 'Khối 10', subjectId: 'subject', subjectName: subject.name, teacherId: 'actor', teacherName: 'Teacher', displayOrder: 1, status: 'Draft', publishedAt: null, createdAt: date, updatedAt: date, hasContent: true });
    const question = (id: string): Row => ({ id, chapterId: 'chapter-1', content: 'Câu hỏi ' + managementLong, status: 'Draft', difficulty: 'RECOGNITION', createdAt: date, updatedAt: date });
    const exam = (id: string): Row => ({ id, chapterId: 'chapter-1', name: 'Bài thi ' + managementLong, description: 'Lịch thi', durationMinutes: 30, startAt: null, endAt: null, status: 'Draft', questionCount: 10, openedAt: null, closedAt: null, createdAt: date, updatedAt: date, permissionCount: 0, attemptCount: 0 });
    const rows: Record<string, Row[]> = { students: [person('student-1'), person('student-2')], teachers: [person('teacher-1'), person('teacher-2')], subjects: [subject], chapters: [chapter('chapter-1'), chapter('chapter-2')], questions: [question('question-1'), question('question-2')], exams: [exam('exam-1'), exam('exam-2')] };
    const options = ['A', 'B', 'C', 'D'].map((label, i) => ({ id: 'option-' + i, label, content: 'Phương án ' + label, isCorrect: i === 0, displayOrder: i + 1 }));
    const permissions: Row[] = [];
    const state = { role, authenticated: false, forced: false, passwordChanges: 0, logins: 0, logouts: 0, reauthFail: false, passwordChanged: false, error: false, empty: false, loading: false, rows, requests: [] as {
            path: string;
            method: string;
            body: Record<string, unknown>;
            search: string;
        }[], bulkCalls: 0, content: '# Lý thuyết\n\n' + managementLong };
    const user = () => ({ id: 'actor', username: 'actor', fullName: role + ' ' + managementLong, role, gradeId: null, mustChangePassword: state.forced });
    const detail = (c: Row) => ({ chapter: c, content: state.content, contentFormat: 'Markdown', version: 1 });
    await page.route(url => url.pathname.startsWith('/api/'), async (route) => {
        const req = route.request(), url = new URL(req.url()), path = url.pathname, method = req.method();
        const body = req.headers()['content-type']?.includes('application/json') ? (req.postDataJSON() ?? {}) : {};
        const ok = (json: unknown, status = 200) => route.fulfill({ status, json });
        const fail = (status: number) => ok({ error: { code: 'invalid_request', message: 'Thông báo ' + managementLong } }, status);
        if (path.startsWith('/api/auth/')) {
            if (path.endsWith('/login')) {
                state.logins++;
                if (state.passwordChanged && state.reauthFail)
                    return fail(503);
                state.authenticated = true;
                return ok({ accessToken: 'synthetic-token', user: user(), accessTokenExpiresAt: new Date(Date.now() + 3600000).toISOString() });
            }
            if (path.endsWith('/refresh'))
                return state.authenticated ? ok({ accessToken: 'synthetic-token', user: user() }) : fail(401);
            if (path.endsWith('/me'))
                return state.authenticated ? ok(user()) : fail(401);
            if (path.endsWith('/change-password')) {
                state.passwordChanges++;
                state.forced = false;
                state.authenticated = false;
                state.passwordChanged = true;
                return ok({});
            }
            if (path.endsWith('/logout')) {
                state.logouts++;
                state.authenticated = false;
                return ok({});
            }
            throw new Error('Unexpected auth route');
        }
        state.requests.push({ path, method, body, search: url.search });
        if (state.loading)
            await new Promise(resolve => setTimeout(resolve, 1000));
        if (state.error)
            return fail(503);
        const paginate = (items: Row[], extraPages = false) => { const pageNum = Number(url.searchParams.get('page') ?? 1), pageSize = Number(url.searchParams.get('pageSize') ?? 20); const keyword = url.searchParams.get('keyword') ?? url.searchParams.get('search') ?? ''; const filtered = items.filter(x => !keyword || JSON.stringify(x).includes(keyword)); return ok({ items: state.empty ? [] : pageNum === 1 ? filtered : filtered.map(r => ({ ...r, id: r.id + '-page2' })), page: pageNum, pageSize, totalCount: state.empty ? 0 : filtered.length + (extraPages && !keyword ? pageSize : 0) }); };
        if (path === '/api/teacher/grades')
            return ok([{ id: 'grade', name: 'Khối 10', code: 'GRADE_10', displayOrder: 1 }]);
        if (path === '/api/subjects')
            return paginate(rows.subjects!);
        if (path === '/api/chapters')
            return paginate(rows.chapters!.map(c => url.searchParams.get('status') === 'Published' ? { ...c, status: 'Published' } : c), true);
        if (path.startsWith('/api/chapters/'))
            return ok(detail(rows.chapters!.find(c => c.id === path.split('/').at(-1)) ?? rows.chapters![0]!));
        if (path.endsWith('/questions/import/preview'))
            return ok({ token: 'preview', expiresAt: date, totalRows: 1, validRows: 1, invalidRows: 0, rows: [{ rowNumber: 2, questionText: managementLong, optionA: 'A', optionB: 'B', optionC: 'C', optionD: 'D', correctAnswer: 'A', difficulty: 'RECOGNITION', explanation: managementLong, errors: [] }] });
        if (path.endsWith('/questions/import/confirm'))
            return ok({ state: 'Completed', importedCount: 1, message: null });
        if (path.endsWith('/questions/import/template'))
            return route.fulfill({ body: 'synthetic workbook', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        if (path.endsWith('/questions/progress'))
            return ok({ draft: 2, published: 200, archived: 0, validPublished: 200, difficulties: [] });
        if (path.endsWith('/exam-blueprint'))
            return ok({ ready: true, validPublished: 200, levels: ['RECOGNITION', 'COMPREHENSION', 'LOW_APPLICATION', 'HIGH_APPLICATION'].map((difficulty, i) => ({ difficulty, required: i < 2 ? 3 : 2, available: 50 })) });
        if (path.endsWith('/bulk-delete') || path.endsWith('/bulk-deactivate') || path.endsWith('/bulk-close')) {
            state.bulkCalls++;
            const ids = body.ids as string[];
            return ok({ requestedCount: ids.length, successCount: 1, failedCount: ids.length - 1, results: ids.map((id, i) => ({ id, success: i === 0, code: i ? 'protected' : undefined, message: i ? 'Bản ghi được giữ: ' + managementLong : undefined })) });
        }
        if (path.includes('/permissions')) {
            if (method === 'GET')
                return paginate(permissions.filter(p => !url.searchParams.get('status') || p.status === url.searchParams.get('status')));
            if (method === 'DELETE') {
                permissions.find(p => p.studentId === path.split('/').at(-1))!.status = 'Revoked';
                return ok({});
            }
            const ids = path.endsWith('/bulk') ? body.studentIds as string[] : [body.studentId as string];
            for (const id of ids) {
                const s = rows.students!.find(s => s.id === id)!;
                permissions.push({ ...s, id, studentId: id, status: 'Granted', grantedAt: date, hasAttempt: false, gradeName: 'Khối 10' });
            }
            return ok(path.endsWith('/bulk') ? ids.map(studentId => ({ studentId, granted: true, detail: null })) : permissions.at(-1));
        }
        if (path.endsWith('/results'))
            return paginate([{ ...rows.students![0]!, studentId: 'student-1', permissionStatus: 'Granted', attemptId: 'attempt', attemptStatus: 'Submitted', score: 8, percentage: 80, submittedAt: date }]);
        if (path.includes('/attempts/'))
            return ok({ studentId: 'student-1', studentUsername: 'student-1', studentFullName: managementLong, startedAt: date, attemptId: 'attempt', examId: 'exam-1', status: 'Submitted', score: 8, percentage: 80, submittedAt: date, totalQuestions: 10, correctAnswers: 8, incorrectAnswers: 2, unansweredAnswers: 0, questions: [{ id: 'snapshot', number: 1, content: managementLong, selectedOptionId: 'option-0', isCorrect: true, options }] });
        if (path.includes('/chapters/') && path.endsWith('/questions')) {
            if (method === 'GET')
                return paginate(rows.questions!, true);
            const q = { ...question('question-new'), ...body };
            rows.questions!.push(q);
            return ok({ question: q, options: body.options });
        }
        const segments = path.split('/'), resource = segments[3]!, id = segments[4], action = segments[5];
        if (!(resource in rows))
            throw new Error('Unexpected management route: ' + path);
        const records = rows[resource]!;
        if (!id) {
            if (method === 'GET')
                return paginate(records, resource !== 'subjects');
            const created = { ...records[0]!, ...body, id: resource + '-new' };
            records.push(created);
            return ok(resource === 'students' || resource === 'teachers' ? { user: created, temporaryPassword: 'Synthetic-password-123!' } : created);
        }
        const row = records.find(r => r.id === id);
        if (!row)
            return fail(404);
        if (action === 'reset-password')
            return ok({ temporaryPassword: 'Synthetic-password-123!' });
        if (action === 'status') {
            row.isActive = body.isActive;
            return ok(row);
        }
        if (action === 'content') {
            state.content = String(body.content);
            return ok(detail(row));
        }
        if (action === 'publish')
            row.status = resource === 'exams' ? 'Active' : 'Published';
        if (action === 'archive')
            row.status = 'Archived';
        if (action === 'close')
            row.status = 'Closed';
        if (method === 'DELETE') {
            records.splice(records.indexOf(row), 1);
            return ok({});
        }
        if (method === 'PUT' || method === 'PATCH')
            Object.assign(row, body);
        if (resource === 'questions')
            return ok({ question: row, options: body.options ? (body.options as object[]).map((o, i) => ({ ...options[i], ...o })) : options });
        return ok(row);
    });
    return state;
}
