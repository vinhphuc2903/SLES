using SLES.Application.UserManagement;
namespace SLES.Application.Classrooms;

public sealed record YearInput(string Name, DateOnly StartDate, DateOnly EndDate);
public sealed record StatusInput(string Status);
public sealed record ClassroomInput(Guid AcademicYearId, Guid GradeId, string Name, string? Description);
public sealed record ClassroomQuery(int Page = 1, int PageSize = 20, string? Search = null, Guid? AcademicYearId = null, Guid? GradeId = null, string? Status = null);
public sealed record ClassroomView(Guid Id, Guid TeacherId, Guid AcademicYearId, string AcademicYearName, Guid GradeId, string GradeName, string Name, string? Description, string Status, int StudentCount);
public sealed record EnrollmentView(Guid StudentId, string Username, string FullName, Guid? GradeId, DateTimeOffset? EnrolledAt, DateTimeOffset? RemovedAt);
public sealed record StudentBatch(IReadOnlyList<Guid> StudentIds, Guid? TargetClassroomId = null);
public sealed record ClassroomBatch(IReadOnlyList<Guid> Ids);
public sealed record ClassroomExamBatch(IReadOnlyList<Guid> ClassroomIds);
public sealed record BatchItem(Guid Id, bool Success, string? Code = null, string? Message = null);
public sealed record BatchResult(int RequestedCount, int SuccessCount, int FailedCount, IReadOnlyList<BatchItem> Results)
{
    public int SkippedCount => Results.Count(x => x.Code == "skipped");
    public int ErrorCount => FailedCount - SkippedCount;
    public static BatchResult From(IReadOnlyList<BatchItem> items) => new(items.Count, items.Count(x => x.Success), items.Count(x => !x.Success), items);
}
public sealed class ClassroomException(int status, string message) : Exception(message)
{
    public int Status { get; } = status;
}
