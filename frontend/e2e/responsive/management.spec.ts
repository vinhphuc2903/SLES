import {revealAction} from './record-actions'
import { test, expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { mockManagement } from './management-fixture';
async function login(page: Page, role: string) { await page.goto('/login'); await page.getByLabel('Tên đăng nhập').fill('actor'); await page.getByLabel('Mật khẩu', { exact: true }).fill('Synthetic-password-123!'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).tap(); await expect(page).toHaveURL('/' + role.toLowerCase()); }
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true); }
for (const role of ['TEACHER', 'ADMIN'] as const) {
    test(`${role} visual evidence`, async ({ page }, info) => {
        test.skip(info.project.name !== '390x844');
        await mockManagement(page, role);
        await login(page, role);
        const paths = role === 'TEACHER' ? ['/teacher', '/teacher/students', '/teacher/questions', '/teacher/exams'] : ['/admin', '/admin/teachers', '/admin/subjects'];
        for (const path of paths) {
            await page.goto(path);
            await page.locator('main section, main [data-records]').first().waitFor();
            const name = path.slice(1).replaceAll('/', '-');
            const destination = process.env.MANAGEMENT_SCREENSHOTS ? fileURLToPath(new URL(`../../../docs/screenshots/teacher-admin-mobile/${process.env.MANAGEMENT_SCREENSHOTS}-${name}-390.png`, import.meta.url)) : info.outputPath(name + '.png');
            await page.screenshot({ path: destination });
        }
    });
}
async function dialogFits(page: Page) { const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible(); const box = await dialog.boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.y).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1); expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1); await fits(page); }
for (const role of ['TEACHER', 'ADMIN'] as const) {
    const base = role === 'TEACHER' ? '/teacher/students' : '/admin/teachers';
    test(`${role} account CRUD, filters, reset and logout`, async ({ page }) => {
        const state = await mockManagement(page, role);
        await login(page, role);
        await fits(page);
        if (page.viewportSize()!.width < 1024) {
            await page.getByRole('button', { name: 'Mở điều hướng' }).tap();
            await dialogFits(page);
            await page.keyboard.press('Escape');
        }
        await page.goto(base);
        await expect(page.locator('[data-records]')).toBeVisible();
        await fits(page);
        await page.getByRole(role === 'ADMIN' ? 'searchbox' : 'textbox', { name: 'Tìm kiếm', exact: true }).fill(role === 'TEACHER' ? 'student-1' : 'teacher-1');
        await page.getByRole('button', { name: role === 'TEACHER' ? 'Áp dụng' : 'Tìm kiếm', exact: true }).tap();
        await expect(page.locator('[data-records] [data-record-row]')).toHaveCount(1);
        await page.goto(base + '/new');
        await page.getByRole('button', { name: role === 'TEACHER' ? 'Tạo học sinh' : 'Tạo giáo viên', exact: true }).tap();
        await expect(page.getByRole('alert').first()).toBeVisible();
        await fits(page);
        await page.getByLabel('Tên đăng nhập', { exact: true }).fill('created_mobile');
        await page.getByLabel('Họ và tên', { exact: true }).fill('Mobile Account');
        if (role === 'TEACHER')
            await page.getByRole('combobox', { name: /^Khối lớp/ }).selectOption('grade');
        await page.getByRole('button', { name: role === 'TEACHER' ? 'Tạo học sinh' : 'Tạo giáo viên', exact: true }).tap();
        await dialogFits(page);
        await page.getByRole('button', { name: 'Đã lưu an toàn, đóng' }).tap();
        await page.getByLabel('Họ và tên', { exact: true }).fill('Updated Mobile Account');
        await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).tap();
        await expect(page.getByRole('heading', { level: 1 })).toContainText('Updated Mobile Account');
        await page.getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }).tap();
        await dialogFits(page);
        await page.getByRole('dialog').getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }).tap();
        await expect(page.getByRole('dialog')).toContainText('Mật khẩu tạm thời');
        await page.getByRole('button', { name: 'Đã lưu an toàn, đóng' }).tap();
        await page.getByRole('button', { name: 'Ngừng hoạt động', exact: true }).tap();
        await page.getByRole('dialog').getByRole('button', { name: 'Ngừng hoạt động', exact: true }).tap();
        await expect(page.getByRole('button', { name: 'Kích hoạt', exact: true })).toBeVisible();
        await fits(page);
        expect(state.requests.filter(r => r.path === '/api' + base && r.method === 'POST')).toHaveLength(1);
        await page.getByRole('button', { name: /^Menu tài khoản/ }).tap();
        await page.getByRole('button', { name: 'Đăng xuất', exact: true }).tap();
        await dialogFits(page);
        await page.getByRole('dialog').getByRole('button', { name: 'Đăng xuất', exact: true }).tap();
        await expect(page).toHaveURL('/login');
    });
    test(`${role} voluntary and forced password changes`, async ({ page }) => {
        const state = await mockManagement(page, role);
        await login(page, role);
        await page.goto('/profile');
        await page.getByRole('link', { name: 'Đổi mật khẩu' }).tap();
        await expect(page).toHaveURL('/change-password');
        async function submit() { for (const label of ['Mật khẩu hiện tại', 'Mật khẩu mới', 'Xác nhận mật khẩu mới'])
            await page.getByLabel(label, { exact: true }).fill(label === 'Mật khẩu hiện tại' ? 'Synthetic-password-123!' : 'New-synthetic-456!'); await fits(page); await page.getByRole('button', { name: 'Cập nhật mật khẩu' }).tap(); }
        await submit();
        await expect(page).toHaveURL('/profile');
        expect(state.passwordChanges).toBe(1);
        expect(state.logins).toBe(2);
        state.forced = true;
        await page.goto('/change-password');
        await submit();
        await expect(page).toHaveURL('/login');
        expect(state.passwordChanges).toBe(2);
        expect(state.logins).toBe(2);
    });
}
for (const [resource, path, role] of [
    ['students', '/teacher/students', 'TEACHER'], ['teachers', '/admin/teachers', 'ADMIN'], ['chapters', '/teacher/chapters', 'TEACHER'], ['questions', '/teacher/chapters/chapter-1/questions', 'TEACHER'], ['exams', '/teacher/exams', 'TEACHER'],
] as const) {
    test(`bulk ${resource}: selection, filter, confirmation and partial results`, async ({ page }) => {
        const state = await mockManagement(page, role);
        await login(page, role);
        await page.goto(path);
        const table = page.locator('[data-records]');
        await expect(table).toBeVisible();
        await fits(page);
        const all = table.getByRole('checkbox').first();
        await all.check();
        const target = await all.locator('..').boundingBox();
        expect(target!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width<1024?44:32);
        expect(target!.height).toBeGreaterThanOrEqual(page.viewportSize()!.width<1024?44:32);
        await expect(page.getByText('Đã chọn: 2 (chỉ trang hiện tại)', { exact: true })).toBeVisible();
        const size = page.viewportSize()!;
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(all).toBeChecked();
        await page.setViewportSize(size);
        await page.getByRole('button', { name: 'Sau', exact: true }).tap();
        await expect(page.getByRole('toolbar')).toHaveCount(0);await expect(page.locator('[data-records]').getByRole('checkbox').first()).not.toBeChecked();
        await page.getByRole('button', { name: 'Trước', exact: true }).tap();
        await all.check();
        const action = resource === 'exams' ? 'Đóng bài thi đã chọn' : resource === 'students' || resource === 'teachers' ? 'Ngừng hoạt động đã chọn' : 'Xóa đã chọn';
        await page.getByRole('button', { name: action, exact: true }).tap();
        await dialogFits(page);
        await page.getByRole('dialog').getByRole('button').last().focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('dialog').getByRole('button').first()).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: action, exact: true })).toBeFocused();
        expect(state.bulkCalls).toBe(0);
        await page.getByRole('button', { name: action, exact: true }).tap();
        await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận thao tác' }).tap();
        await expect(page.getByRole('region', { name: 'Kết quả xử lý hàng loạt' }).or(page.getByRole('status').filter({ hasText: 'Thành công: 1' }))).toBeVisible();
        expect(state.bulkCalls).toBe(1);
        await fits(page);
        await all.check();
        const search = page.getByRole(role === 'ADMIN' ? 'searchbox' : 'textbox', { name: 'Tìm kiếm', exact: true });
        await search.fill('không tồn tại');
        await page.getByRole('button', { name: role === 'ADMIN' ? 'Tìm kiếm' : 'Áp dụng', exact: true }).tap();
        await expect(table).toBeHidden();
        expect(state.bulkCalls).toBe(1);
        await fits(page);
    });
}
test('Teacher chapters, question editor and Excel import', async ({ page }) => {
    const state = await mockManagement(page, 'TEACHER');
    await login(page, 'TEACHER');
    await page.goto('/teacher/chapters/new');
    await page.getByRole('button', { name: 'Tạo chương học', exact: true }).tap();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await fits(page);
    await page.getByLabel('Tên chương', { exact: true }).fill('Chương Mobile');
    await page.getByRole('combobox', { name: /^Khối lớp/ }).selectOption('grade');
    await page.getByRole('combobox', { name: /^Môn học/ }).selectOption('subject');
    await page.getByRole('button', { name: 'Tạo chương học', exact: true }).tap();
    await expect(page).toHaveURL(/chapters-new$/);
    await page.goto('/teacher/chapters/chapter-1/content');
    await page.getByLabel('Nội dung Markdown').fill('# Nội dung Mobile\n\nĐã sửa');
    await page.getByRole('button', { name: 'Xem trước' }).tap();
    await expect(page.getByRole('article')).toContainText('Đã sửa');
    await fits(page);
    await page.getByRole('button', { name: 'Lưu nội dung' }).tap();
    await expect.poll(() => state.content).toContain('Đã sửa');
    await page.goto('/teacher/questions');
    await page.getByRole('link', { name: 'Quản lý câu hỏi', exact: true }).first().tap();
    await fits(page);
    await page.getByLabel('Lọc mức độ').selectOption('RECOGNITION');
    await expect(page).toHaveURL(/difficulty=RECOGNITION/);
    await page.goto('/teacher/questions/question-1');
    await page.getByLabel('Nội dung câu hỏi', { exact: true }).fill('Câu hỏi Mobile');
    await page.getByLabel('Mức độ', { exact: true }).selectOption('COMPREHENSION');
    await page.getByLabel('Phương án B', { exact: true }).fill('Đáp án B Mobile');
    await page.getByLabel('Đáp án đúng B', { exact: true }).check();
    await fits(page);
    await page.getByRole('button', { name: 'Lưu câu hỏi' }).tap();
    await expect.poll(() => state.rows.questions![0]!.content).toBe('Câu hỏi Mobile');
    await page.goto('/teacher/chapters/chapter-1/questions');
    await page.getByRole('button', { name: 'Import Excel', exact: true }).tap();
    await fits(page);
    await page.getByLabel('File Excel').setInputFiles({ name: 'mobile.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('UI fixture; real workbook is covered by API E2E') });
    await page.getByRole('button', { name: 'Kiểm tra file' }).tap();
    await expect(page.getByRole('region', { name: 'Preview Excel' })).toBeVisible();
    await fits(page);
    await page.getByRole('button', { name: 'Xác nhận import' }).tap();
    await dialogFits(page);
    await page.getByRole('button', { name: 'Nhập tất cả', exact: true }).tap();
    await expect(page.getByText('Đã nhập 1 câu hỏi bản nháp.', { exact: true })).toBeVisible();
});
test('Teacher exam schedule, edit, grant/revoke and historical result', async ({ page }) => {
    const state = await mockManagement(page, 'TEACHER');
    await login(page, 'TEACHER');
    await page.goto('/teacher/exams/new');
    await page.getByRole('button', { name: 'Tạo bài kiểm tra', exact: true }).tap();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await fits(page);
    await page.getByRole('radio').first().check();
    await page.getByLabel('Tên bài kiểm tra', { exact: true }).fill('Mobile exam');
    await page.getByLabel('Bắt đầu', { exact: true }).fill('2027-01-01T08:00:00');
    await page.getByLabel('Kết thúc', { exact: true }).fill('2027-01-01T09:00:00');
    await fits(page);
    await page.getByRole('button', { name: 'Tạo bài kiểm tra', exact: true }).tap();
    await expect(page).toHaveURL(/exams-new$/);
    await expect(page.getByRole('button', { name: 'Lưu bài kiểm tra', exact: true })).toBeVisible();
    await page.getByLabel('Tên bài kiểm tra', { exact: true }).fill('Edited exam');
    await page.getByRole('button', { name: 'Lưu bài kiểm tra' }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Edited exam');
    await page.goto('/teacher/exams/exam-1/permissions');
    await revealAction(page,page.getByRole('button', { name: 'Cấp quyền cho student-1', exact: true }));await page.getByRole('button', { name: 'Cấp quyền cho student-1', exact: true }).tap();
    await dialogFits(page);
    await page.getByRole('dialog').getByRole('button', { name: 'Cấp quyền cho student-1', exact: true }).tap();
    await revealAction(page,page.getByRole('button', { name: 'Thu hồi quyền', exact: true }));await expect(page.getByRole('button', { name: 'Thu hồi quyền', exact: true })).toBeVisible();
    await fits(page);
    await page.getByRole('button', { name: 'Thu hồi quyền', exact: true }).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Thu hồi quyền', exact: true }).tap();
    await expect(page.getByText('Đã thu hồi', { exact: true })).toBeVisible();
    await page.goto('/teacher/exams/exam-1/results');
    await revealAction(page,page.getByRole('link', { name: 'Xem bài làm' }));await page.getByRole('link', { name: 'Xem bài làm' }).tap();
    await expect(page.getByText(/Điểm: 8/)).toBeVisible();
    await fits(page);
    expect(state.requests.filter(r => r.path === '/api/teacher/exams' && r.method === 'POST')).toHaveLength(1);
});
test('Admin subject creation, edit and status confirmation', async ({ page }) => {
    await mockManagement(page, 'ADMIN');
    await login(page, 'ADMIN');
    await page.goto('/admin/subjects/new');
    await page.getByRole('button', { name: 'Tạo môn học', exact: true }).tap();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await page.getByLabel('Mã môn học', { exact: true }).fill('MOBILE');
    await page.getByLabel('Tên môn học', { exact: true }).fill('Mobile Subject');
    await fits(page);
    await page.getByRole('button', { name: 'Tạo môn học', exact: true }).tap();
    await expect(page).toHaveURL(/subjects-new$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mobile Subject');
    await page.getByLabel('Tên môn học', { exact: true }).fill('Edited Subject');
    await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Edited Subject');
    await page.getByRole('button', { name: 'Ngừng hoạt động', exact: true }).tap();
    await dialogFits(page);
    await page.getByRole('dialog').getByRole('button', { name: 'Ngừng hoạt động', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Kích hoạt', exact: true })).toBeVisible();
    await fits(page);
});
for (const role of ['TEACHER', 'ADMIN'] as const)
    test(`${role} loading empty error recovery`, async ({ page }) => {
        const state = await mockManagement(page, role);
        await login(page, role);
        state.loading = true;
        await page.goto(role === 'TEACHER' ? '/teacher/students' : '/admin/teachers');
        await expect(page.getByRole('status').first()).toBeVisible();
        await fits(page);
        await expect(page.locator('[data-records]')).toBeVisible();
        state.loading = false;
        state.empty = true;
        await page.reload();
        await expect(page.getByRole('heading', { name: role === 'ADMIN' ? 'Không tìm thấy giáo viên' : 'Chưa có dữ liệu', exact: true })).toBeVisible();
        await expect(page.locator('[data-records]')).toBeHidden();
        await fits(page);
        state.empty = false;
        state.error = true;
        await page.reload();
        await expect(page.getByRole('alert').first()).toBeVisible();
        await fits(page);
        state.error = false;
        await page.getByRole('button', { name: 'Thử lại' }).first().tap();
        await expect(page.locator('[data-records]')).toBeVisible();
    });
test('Voluntary password changed but session renewal unavailable', async ({ page }) => {
    const state = await mockManagement(page, 'TEACHER');
    await login(page, 'TEACHER');
    state.reauthFail = true;
    await page.goto('/change-password');
    for (const label of ['Mật khẩu hiện tại', 'Mật khẩu mới', 'Xác nhận mật khẩu mới'])
        await page.getByLabel(label, { exact: true }).fill('Synthetic-password-456!');
    await page.getByRole('button', { name: 'Cập nhật mật khẩu' }).tap();
    await expect(page).toHaveURL('/login');
    expect(state.passwordChanges).toBe(1);
    expect(state.logins).toBe(2);
    await fits(page);
});
