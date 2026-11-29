using System.Net.Mail;
using Microsoft.EntityFrameworkCore;
using SLES.Application.Classrooms;
using SLES.Application.UserManagement;
using SLES.Infrastructure.Persistence;
using static SLES.Infrastructure.Classrooms.ClassroomService;
namespace SLES.Infrastructure.Classrooms;
public sealed record StudentImportPreview(string Token, int TotalRows, int ValidRows, int InvalidRows, StudentImportRow[] Rows);
public sealed record StudentImportConfirmation(string Token, bool RevealTemporaryPasswords);
public sealed record StudentImportResultRow(int Row, string Username, bool Success, string[] Errors, Guid? StudentId = null, string? TemporaryPassword = null);
public sealed record StudentImportResult(int CreatedCount, int FailedCount, StudentImportResultRow[] Rows);
public sealed class StudentImportService(SlesDbContext db, ClassroomService classrooms, IUserManagementService users, StudentExcelReader reader, StudentImportStore store)
{
    private async Task<StudentImportRow[]> Validate(Guid teacher, Guid? classroom, StudentImportRow[] rows, CancellationToken ct)
    {
        var target = classroom.HasValue ? await classrooms.Owned(teacher, classroom.Value, true, ct) : null;
        var gradeCodes = await db.Grades.Where(x => x.IsActive).ToDictionaryAsync(x => x.Code, x => x.Id, ct);
        var usernames = rows.Select(x => x.Username).ToArray(); var existing = await db.Users.Where(x => usernames.Contains(x.Username)).Select(x => x.Username).ToListAsync(ct);
        var duplicates = rows.GroupBy(x => x.Username).Where(x => x.Count() > 1).Select(x => x.Key).ToHashSet();
        return rows.Select(row => {
            var errors = new List<string>();
            if (row.FullName.Length is < 1 or > 255) errors.Add("FullName bắt buộc, tối đa 255 ký tự.");
            if (row.Username.Length is < 3 or > 100) errors.Add("Username cần 3–100 ký tự.");
            if (duplicates.Contains(row.Username) || existing.Contains(row.Username)) errors.Add("Username trùng lặp hoặc không khả dụng.");
            if (row.Grade is not ("10" or "11" or "12") || !gradeCodes.TryGetValue("GRADE_" + row.Grade, out var grade)) errors.Add("Grade phải là 10, 11 hoặc 12.");
            else if (target != null && target.GradeId != grade) errors.Add("Khối không khớp lớp đã chọn.");
            if (row.Email.Length > 0 && (!MailAddress.TryCreate(row.Email, out var email) || email.Address != row.Email)) errors.Add("Email không hợp lệ.");
            if (row.Classroom.Length > 0 && (target == null || !string.Equals(row.Classroom, target.Name, StringComparison.OrdinalIgnoreCase))) errors.Add("Classroom phải khớp lớp đã chọn; chọn lớp trước khi upload.");
            return row with { Errors = errors.ToArray() };
        }).ToArray();
    }
    public async Task<StudentImportPreview> Preview(Guid teacher, Guid? classroom, byte[] bytes, CancellationToken ct)
    {
        StudentImportRow[] parsed;
        try { parsed = reader.Read(bytes); }
        catch (Exception e) when (e is not OperationCanceledException) { throw new ClassroomException(400, "Workbook không hợp lệ. Dùng đúng mẫu Students, tối đa 500 hàng/5 MiB; không công thức hoặc macro."); }
        var rows = await Validate(teacher, classroom, parsed, ct); var token = store.Add(teacher, classroom, rows);
        return new(token, rows.Length, rows.Count(x => x.Errors.Length == 0), rows.Count(x => x.Errors.Length > 0), rows);
    }
    public async Task<StudentImportResult> Confirm(Guid teacher, StudentImportConfirmation input, CancellationToken ct)
    {
        Require(input.RevealTemporaryPasswords, "Cần xác nhận nhận mật khẩu tạm một lần.");
        var entry = store.Take(teacher, input.Token); // Never retain passwords or repeat a confirmation.
        await using var tx = await classrooms.LockTeacher(teacher, ct);
        var rows = await Validate(teacher, entry.Classroom, entry.Rows, ct); var grades = await db.Grades.ToDictionaryAsync(x => x.Code, x => x.Id, ct);
        var target = entry.Classroom.HasValue ? await classrooms.Owned(teacher, entry.Classroom.Value, true, ct) : null;
        var results = new List<StudentImportResultRow>();
        foreach (var row in rows) {
            if (row.Errors.Length > 0) { results.Add(new(row.Row, row.Username, false, row.Errors)); continue; }
            var created = await users.CreateStudentAsync(teacher, new(row.Username, row.FullName, grades["GRADE_" + row.Grade], row.Email.Length == 0 ? null : row.Email, null), ct);
            Require(created.Failure == null, "Dữ liệu thay đổi khi nhập. Giao dịch bị hủy; kiểm tra danh sách trước khi tạo preview mới.", 409);
            var student = created.Value!;
            if (target != null) db.ClassroomStudents.Add(new() { ClassroomId = target.Id, StudentId = student.User.Id, TeacherId = teacher, AcademicYearId = target.AcademicYearId });
            results.Add(new(row.Row, row.Username, true, [], student.User.Id, student.TemporaryPassword));
        }
        await db.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        return new(results.Count(x => x.Success), results.Count(x => !x.Success), results.ToArray());
    }
}
