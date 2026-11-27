using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SLES.Application.Classrooms;
using SLES.Application.UserManagement;
using SLES.Domain.Entities;
using SLES.Infrastructure.Persistence;
namespace SLES.Infrastructure.Classrooms;

public sealed class ClassroomService(SlesDbContext db)
{
    public static void Require(bool value, string message, int status = 400) { if (!value) throw new ClassroomException(status, message); }
    public static Guid[] Ids(IReadOnlyList<Guid>? ids) { Require(ids is { Count: > 0 and <= 100 }, "Chọn từ 1 đến 100 bản ghi."); Require(ids!.All(x => x != Guid.Empty), "ID không hợp lệ."); return ids!.Distinct().Order().ToArray(); }
    public async Task<IDbContextTransaction> LockTeacher(Guid teacher, CancellationToken ct)
    {
        var tx = await db.Database.BeginTransactionAsync(ct);
        try {
            if (db.Database.IsNpgsql()) await db.Database.ExecuteSqlInterpolatedAsync($"SELECT id FROM users WHERE id={teacher} FOR UPDATE", ct);
            Require(await db.Users.AnyAsync(x => x.Id == teacher && x.IsActive && x.DeletedAt == null && x.Role.Code == "TEACHER", ct), "Giáo viên không khả dụng.", 403);
            return tx;
        } catch { await tx.DisposeAsync(); throw; }
    }
    public async Task<object> Grades(CancellationToken ct) => await db.Grades.Where(x => x.IsActive).Select(x => new { x.Id, x.Name, x.Code }).ToListAsync(ct);
    public async Task<PagedResult<AcademicYear>> Years(ClassroomQuery q, CancellationToken ct) => await Page(db.AcademicYears.AsNoTracking().Where(x => q.Status == null || x.Status == q.Status).OrderByDescending(x => x.StartDate).ThenBy(x => x.Id), q, ct);
    public async Task<AcademicYear> Year(Guid id, CancellationToken ct) => await db.AcademicYears.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new ClassroomException(404, "Không tìm thấy năm học.");
    public async Task<AcademicYear> SaveYear(Guid? id, YearInput input, CancellationToken ct)
    {
        Require(!string.IsNullOrWhiteSpace(input.Name) && input.Name.Trim().Length <= 100 && input.StartDate < input.EndDate, "Tên hoặc ngày năm học không hợp lệ.");
        var name = input.Name.Trim(); Require(!await db.AcademicYears.AnyAsync(x => x.Id != id && x.Name.ToLower() == name.ToLower(), ct), "Tên năm học đã tồn tại.", 409);
        var row = id.HasValue ? await Year(id.Value, ct) : new AcademicYear();
        row.Name = name; row.StartDate = input.StartDate; row.EndDate = input.EndDate; row.UpdatedAt = DateTimeOffset.UtcNow;
        if (!id.HasValue) db.AcademicYears.Add(row); await db.SaveChangesAsync(ct); return row;
    }
    public async Task<AcademicYear> YearStatus(Guid id, string status, CancellationToken ct)
    { Require(status is "Active" or "Archived", "Trạng thái không hợp lệ."); var y = await Year(id, ct); y.Status = status; y.UpdatedAt = DateTimeOffset.UtcNow; await db.SaveChangesAsync(ct); return y; }
    private IQueryable<ClassroomView> Views(IQueryable<Classroom> rows) => rows.Select(x => new ClassroomView(x.Id, x.TeacherId, x.AcademicYearId, x.AcademicYear.Name, x.GradeId, x.Grade.Name, x.Name, x.Description, x.Status, x.Enrollments.Count(e => e.RemovedAt == null)));
    private IQueryable<Classroom> Filter(Guid? teacher, ClassroomQuery q)
    {
        var rows = db.Classrooms.AsNoTracking().Where(x => teacher == null || x.TeacherId == teacher);
        if (q.AcademicYearId.HasValue) rows = rows.Where(x => x.AcademicYearId == q.AcademicYearId);
        if (q.GradeId.HasValue) rows = rows.Where(x => x.GradeId == q.GradeId);
        if (q.Status != null) rows = rows.Where(x => x.Status == q.Status);
        if (!string.IsNullOrWhiteSpace(q.Search)) rows = rows.Where(x => x.Name.ToLower().Contains(q.Search.ToLower()));
        return rows;
    }
    public Task<PagedResult<ClassroomView>> List(Guid? teacher, ClassroomQuery q, CancellationToken ct) => Page(Views(Filter(teacher, q).OrderBy(x => x.Name).ThenBy(x => x.Id)), q, ct);
    public async Task<object> Statistics(CancellationToken ct) => new { total = await db.Classrooms.CountAsync(ct), active = await db.Classrooms.CountAsync(x => x.Status == "Active", ct), enrollments = await db.ClassroomStudents.CountAsync(x => x.RemovedAt == null, ct) };
    public async Task<ClassroomView> Detail(Guid? teacher, Guid id, CancellationToken ct) => await Views(db.Classrooms.Where(x => x.Id == id && (teacher == null || x.TeacherId == teacher))).SingleOrDefaultAsync(ct) ?? throw new ClassroomException(404, "Không tìm thấy lớp học.");
    public async Task<Classroom> Owned(Guid teacher, Guid id, bool active, CancellationToken ct)
    {
        var row = await db.Classrooms.Include(x => x.AcademicYear).SingleOrDefaultAsync(x => x.Id == id && x.TeacherId == teacher, ct) ?? throw new ClassroomException(404, "Không tìm thấy lớp học.");
        if (active) Require(row.Status == "Active" && row.AcademicYear.Status == "Active", "Lớp hoặc năm học đã lưu trữ.", 409); return row;
    }
    public async Task<ClassroomView> Save(Guid teacher, Guid? id, ClassroomInput input, CancellationToken ct)
    {
        await using var tx = await LockTeacher(teacher, ct);
        Require(!string.IsNullOrWhiteSpace(input.Name) && input.Name.Trim().Length <= 100 && (input.Description?.Length ?? 0) <= 2000, "Tên hoặc mô tả không hợp lệ.");
        Require((await Year(input.AcademicYearId, ct)).Status == "Active", "Năm học đã lưu trữ.", 409);
        Require(await db.Grades.AnyAsync(x => x.Id == input.GradeId && x.IsActive && (x.Code == "GRADE_10" || x.Code == "GRADE_11" || x.Code == "GRADE_12"), ct), "Khối phải là 10, 11 hoặc 12.");
        var row = id.HasValue ? await Owned(teacher, id.Value, true, ct) : new Classroom { TeacherId = teacher };
        if (id.HasValue && (row.GradeId != input.GradeId || row.AcademicYearId != input.AcademicYearId)) Require(!await db.ClassroomStudents.AnyAsync(x => x.ClassroomId == id, ct), "Lớp có lịch sử: không đổi khối/năm học.", 409);
        var name = input.Name.Trim(); Require(!await db.Classrooms.AnyAsync(x => x.TeacherId == teacher && x.Id != id && x.AcademicYearId == input.AcademicYearId && x.GradeId == input.GradeId && x.Name.ToLower() == name.ToLower(), ct), "Tên lớp đã tồn tại trong khối/năm học.", 409);
        row.AcademicYearId = input.AcademicYearId; row.GradeId = input.GradeId; row.Name = name; row.Description = input.Description?.Trim(); row.UpdatedAt = DateTimeOffset.UtcNow;
        if (!id.HasValue) db.Classrooms.Add(row); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return await Detail(teacher, row.Id, ct);
    }
    public async Task<BatchResult> Archive(Guid teacher, IReadOnlyList<Guid> ids, CancellationToken ct)
    {
        var selected = Ids(ids); await using var tx = await LockTeacher(teacher, ct);
        var rows = await db.Classrooms.Where(x => selected.Contains(x.Id) && x.TeacherId == teacher).ToListAsync(ct);
        var result = selected.Select(id => { var c = rows.Find(x => x.Id == id); if (c == null) return new BatchItem(id, false, "not_found", "Không tìm thấy lớp."); c.Status = "Archived"; c.UpdatedAt = DateTimeOffset.UtcNow; return new BatchItem(id, true); }).ToArray();
        await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return BatchResult.From(result);
    }
    public async Task<PagedResult<EnrollmentView>> Students(Guid teacher, Guid id, ClassroomQuery q, bool eligible, bool history, CancellationToken ct)
    {
        var room = await Owned(teacher, id, false, ct);
        if (eligible)
        {
            var users = db.Users.Where(x => x.CreatedByTeacherId == teacher && x.Role.Code == "STUDENT" && x.IsActive && x.DeletedAt == null && x.GradeId == room.GradeId && !db.ClassroomStudents.Any(e => e.StudentId == x.Id && e.AcademicYearId == room.AcademicYearId && e.RemovedAt == null));
            if (!string.IsNullOrWhiteSpace(q.Search)) users = users.Where(x => x.Username.Contains(q.Search) || x.FullName.Contains(q.Search));
            return await Page(users.OrderBy(x => x.Username).ThenBy(x => x.Id).Select(x => new EnrollmentView(x.Id, x.Username, x.FullName, x.GradeId, null, null)), q, ct);
        }
        var enrollments = db.ClassroomStudents.Where(x => x.ClassroomId == id && (history || x.RemovedAt == null));
        if (!string.IsNullOrWhiteSpace(q.Search)) enrollments = enrollments.Where(x => x.Student.Username.Contains(q.Search) || x.Student.FullName.Contains(q.Search));
        return await Page(enrollments.OrderBy(x => x.Student.Username).ThenBy(x => x.EnrolledAt).ThenBy(x => x.Id).Select(x => new EnrollmentView(x.StudentId, x.Student.Username, x.Student.FullName, x.Student.GradeId, x.EnrolledAt, x.RemovedAt)), q, ct);
    }

    public async Task<BatchResult> Enroll(Guid teacher, Guid id, StudentBatch input, string action, CancellationToken ct)
    {
        var ids = Ids(input.StudentIds); await using var tx = await LockTeacher(teacher, ct);
        var source = await Owned(teacher, id, action == "add", ct);
        var target = action == "transfer" ? await Owned(teacher, input.TargetClassroomId ?? Guid.Empty, true, ct) : source;
        Require(action != "transfer" || (source.Id != target.Id && source.AcademicYearId == target.AcademicYearId && source.GradeId == target.GradeId), "Chuyển lớp cần cùng khối/năm học và lớp khác.");
        var students = await db.Users.Where(x => ids.Contains(x.Id) && x.CreatedByTeacherId == teacher && x.Role.Code == "STUDENT" && x.DeletedAt == null).ToListAsync(ct);
        var current = await db.ClassroomStudents.Where(x => ids.Contains(x.StudentId) && x.TeacherId == teacher && x.AcademicYearId == source.AcademicYearId && x.RemovedAt == null).ToListAsync(ct);
        var results = new List<BatchItem>(); var additions = new List<ClassroomStudent>();
        foreach (var studentId in ids) {
            var student = students.Find(x => x.Id == studentId); var old = current.Find(x => x.StudentId == studentId);
            string? error = student == null ? "Không tìm thấy học sinh." : action != "remove" && (!student.IsActive || student.GradeId != target.GradeId) ? "Học sinh không hoạt động hoặc sai khối." : action == "add" && old != null ? "Đã có lớp trong năm học." : action != "add" && old?.ClassroomId != source.Id ? "Không thuộc lớp nguồn." : null;
            results.Add(new(studentId, error == null, error == null ? null : "invalid_enrollment", error));
            if (error != null) continue;
            if (old != null) old.RemovedAt = DateTimeOffset.UtcNow;
            if (action != "remove") additions.Add(new() { ClassroomId = target.Id, StudentId = studentId, TeacherId = teacher, AcademicYearId = target.AcademicYearId });
        }
        // Transfers are all-or-nothing; add/remove may report per-row validation failures.
        if (action == "transfer") Require(results.All(x => x.Success), "Không chuyển học sinh nào: có bản ghi không hợp lệ.", 409);
        await db.SaveChangesAsync(ct); db.ClassroomStudents.AddRange(additions); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return BatchResult.From(results);
    }
    public async Task<IReadOnlyList<ClassroomView>> Mine(Guid student, CancellationToken ct) => await Views(db.Classrooms.Where(c => c.Enrollments.Any(e => e.StudentId == student && e.RemovedAt == null)).OrderByDescending(x => x.AcademicYear.Name)).ToListAsync(ct);
    public static async Task<PagedResult<T>> Page<T>(IQueryable<T> rows, ClassroomQuery q, CancellationToken ct)
    { Require(q.Page > 0 && q.PageSize is > 0 and <= 100, "Phân trang không hợp lệ."); var total = await rows.CountAsync(ct); return new(await rows.Skip((q.Page - 1) * q.PageSize).Take(q.PageSize).ToListAsync(ct), q.Page, q.PageSize, total); }
}
