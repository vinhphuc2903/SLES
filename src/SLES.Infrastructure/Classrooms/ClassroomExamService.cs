using Microsoft.EntityFrameworkCore;
using SLES.Application.Classrooms;
using SLES.Application.ExamManagement;
using SLES.Domain.Enums;
using SLES.Infrastructure.Persistence;
using static SLES.Infrastructure.Classrooms.ClassroomService;
namespace SLES.Infrastructure.Classrooms;
public sealed record ClassroomExamStudent(Guid Id, string Username, string FullName, bool Eligible, bool HasPermission, bool HasAttempt);
public sealed record ClassroomExamPreview(int TotalCount, int EligibleCount, IReadOnlyList<ClassroomExamStudent> Students);
public sealed class ClassroomExamService(SlesDbContext db, ClassroomService classrooms, IExamManagementService exams)
{
    public async Task<ClassroomExamPreview> Preview(Guid teacher, Guid examId, ClassroomExamBatch input, CancellationToken ct)
    {
        var ids = Ids(input.ClassroomIds);
        var exam = await db.Exams.SingleOrDefaultAsync(x => x.Id == examId && x.TeacherId == teacher, ct) ?? throw new ClassroomException(404, "Không tìm thấy bài thi.");
        Require(exam.Status is not (ExamStatus.Closed or ExamStatus.Cancelled), "Bài thi đã đóng hoặc hủy.", 409);
        var rooms = await db.Classrooms.Where(x => ids.Contains(x.Id) && x.TeacherId == teacher).Select(x => new { x.Id, x.Status, YearStatus = x.AcademicYear.Status, x.GradeId }).ToListAsync(ct);
        Require(rooms.Count == ids.Length, "Không tìm thấy lớp học.", 404);
        Require(rooms.All(x => x.Status == "Active" && x.YearStatus == "Active"), "Không phân quyền bằng lớp/năm học lưu trữ.", 409);
        var grade = await db.Chapters.Where(x => x.Id == exam.ChapterId).Select(x => x.GradeId).SingleAsync(ct);
        Require(rooms.All(x => x.GradeId == grade), "Khối lớp không phù hợp bài thi.");
        var students = await db.ClassroomStudents.Where(x => ids.Contains(x.ClassroomId) && x.RemovedAt == null).Select(x => x.Student).Distinct()
            .OrderBy(x => x.Username).Select(s => new ClassroomExamStudent(s.Id, s.Username, s.FullName,
                s.CreatedByTeacherId == teacher && s.GradeId == grade && s.IsActive && s.DeletedAt == null,
                db.ExamPermissions.Any(p => p.ExamId == examId && p.StudentId == s.Id && p.Status == PermissionStatus.Granted),
                db.ExamAttempts.Any(a => a.ExamId == examId && a.StudentId == s.Id))).Take(501).ToListAsync(ct);
        Require(students.Count <= 500, "Mỗi lần phân quyền tối đa 500 học sinh; chọn ít lớp hơn.");
        return new(students.Count, students.Count(x => x.Eligible && !x.HasPermission), students);
    }
    public async Task<BatchResult> Apply(Guid teacher, Guid examId, ClassroomExamBatch input, bool revoke, CancellationToken ct)
    {
        await using var tx = await classrooms.LockTeacher(teacher, ct);
        var preview = await Preview(teacher, examId, input, ct); var results = new List<BatchItem>();
        foreach (var s in preview.Students) {
            if (!s.Eligible || (revoke ? !s.HasPermission || s.HasAttempt : s.HasPermission)) { results.Add(new(s.Id, false, "skipped", "Đã có quyền, không đủ điều kiện hoặc đã bắt đầu thi.")); continue; }
            if (revoke) { var r = await exams.RevokePermissionAsync(teacher, examId, s.Id, ct); results.Add(new(s.Id, r.Failure == null, r.Failure?.ToString(), r.Detail)); }
            else { var r = await exams.GrantPermissionAsync(teacher, examId, new(s.Id), ct); results.Add(new(s.Id, r.Failure == null, r.Failure?.ToString(), r.Detail)); }
        }
        await tx.CommitAsync(ct); return BatchResult.From(results);
    }
}
