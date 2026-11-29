using SLES.Domain.Common;
namespace SLES.Domain.Entities;

public sealed class AcademicYear : Entity
{
    public string Name { get; set; } = "";
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "Active";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
public sealed class Classroom : Entity
{
    public Guid TeacherId { get; set; }
    public Guid AcademicYearId { get; set; }
    public Guid GradeId { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public string Status { get; set; } = "Active";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public AcademicYear AcademicYear { get; set; } = null!;
    public Grade Grade { get; set; } = null!;
    public ICollection<ClassroomStudent> Enrollments { get; set; } = new List<ClassroomStudent>();
}
public sealed class ClassroomStudent : Entity
{
    public Guid ClassroomId { get; set; }
    public Guid StudentId { get; set; }
    public Guid TeacherId { get; set; }
    public Guid AcademicYearId { get; set; }
    public DateTimeOffset EnrolledAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? RemovedAt { get; set; }
    public Classroom Classroom { get; set; } = null!;
    public User Student { get; set; } = null!;
}
