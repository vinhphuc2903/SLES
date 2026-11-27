using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SLES.Application.Classrooms;
using SLES.Infrastructure.Classrooms;
namespace SLES.Api.Controllers;
[ApiController, ClassroomErrors, Authorize(Roles = "TEACHER"), Route("api/teacher/exams/{examId:guid}/classrooms")]
public sealed class ClassroomExamPermissionsController(ClassroomExamService service) : SlesControllerBase
{
    private Guid Teacher => CurrentUserId() ?? throw new ClassroomException(401, "Phiên không hợp lệ.");
    [HttpPost("preview")] public async Task<IActionResult> Preview(Guid examId, ClassroomExamBatch input, CancellationToken ct) => Ok(await service.Preview(Teacher, examId, input, ct));
    [HttpPost("grant")] public async Task<IActionResult> Grant(Guid examId, ClassroomExamBatch input, CancellationToken ct) => Ok(await service.Apply(Teacher, examId, input, false, ct));
    [HttpPost("revoke")] public async Task<IActionResult> Revoke(Guid examId, ClassroomExamBatch input, CancellationToken ct) => Ok(await service.Apply(Teacher, examId, input, true, ct));
}
