using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using SLES.Application.Classrooms;
using SLES.Infrastructure.Classrooms;
namespace SLES.Api.Controllers;

public sealed class ClassroomErrorsAttribute : ExceptionFilterAttribute
{
    public override void OnException(ExceptionContext context)
    {
        var error = context.Exception;
        if (error is not ClassroomException && error is not DbUpdateException) return;
        var status = error is ClassroomException c ? c.Status : 409;
        context.Result = new ObjectResult(new { error = new { code = status == 404 ? "not_found" : status == 409 ? "conflict" : "invalid_request", message = error is ClassroomException ? error.Message : "Dữ liệu đã thay đổi hoặc bị trùng. Tải lại và thử lại." } }) { StatusCode = status };
        context.ExceptionHandled = true;
    }
}
[ApiController, ClassroomErrors, Authorize(Roles = "ADMIN,TEACHER"), Route("api/academic-years")]
public sealed class AcademicYearsController(ClassroomService service) : SlesControllerBase
{
    [HttpGet("grades")] public async Task<IActionResult> Grades(CancellationToken ct) => Ok(await service.Grades(ct));
    [HttpGet] public async Task<IActionResult> List([FromQuery] ClassroomQuery q, CancellationToken ct) => Ok(await service.Years(q, ct));
    [HttpGet("{id:guid}")] public async Task<IActionResult> Get(Guid id, CancellationToken ct) => Ok(await service.Year(id, ct));
    [HttpPost("/api/admin/academic-years"), Authorize(Roles = "ADMIN")] public async Task<IActionResult> Create(YearInput input, CancellationToken ct) => Ok(await service.SaveYear(null, input, ct));
    [HttpPut("/api/admin/academic-years/{id:guid}"), Authorize(Roles = "ADMIN")] public async Task<IActionResult> Update(Guid id, YearInput input, CancellationToken ct) => Ok(await service.SaveYear(id, input, ct));
    [HttpPatch("/api/admin/academic-years/{id:guid}/status"), Authorize(Roles = "ADMIN")] public async Task<IActionResult> Status(Guid id, StatusInput input, CancellationToken ct) => Ok(await service.YearStatus(id, input.Status, ct));
}
[ApiController, ClassroomErrors, Authorize(Roles = "TEACHER"), Route("api/teacher/classrooms")]
public sealed class TeacherClassroomsController(ClassroomService service) : SlesControllerBase
{
    private Guid Teacher => CurrentUserId() ?? throw new ClassroomException(401, "Phiên không hợp lệ.");
    [HttpGet] public async Task<IActionResult> List([FromQuery] ClassroomQuery q, CancellationToken ct) => Ok(await service.List(Teacher, q, ct));
    [HttpGet("{id:guid}")] public async Task<IActionResult> Get(Guid id, CancellationToken ct) => Ok(await service.Detail(Teacher, id, ct));
    [HttpPost] public async Task<IActionResult> Create(ClassroomInput input, CancellationToken ct) => Ok(await service.Save(Teacher, null, input, ct));
    [HttpPut("{id:guid}")] public async Task<IActionResult> Update(Guid id, ClassroomInput input, CancellationToken ct) => Ok(await service.Save(Teacher, id, input, ct));
    [HttpPost("{id:guid}/archive")] public async Task<IActionResult> Archive(Guid id, CancellationToken ct) => Ok(await service.Archive(Teacher, [id], ct));
    [HttpPost("bulk-archive")] public async Task<IActionResult> Bulk(ClassroomBatch input, CancellationToken ct) => Ok(await service.Archive(Teacher, input.Ids, ct));
    [HttpGet("{id:guid}/students")] public async Task<IActionResult> Students(Guid id, [FromQuery] ClassroomQuery q, [FromQuery] bool history, CancellationToken ct) => Ok(await service.Students(Teacher, id, q, false, history, ct));
    [HttpGet("{id:guid}/eligible-students")] public async Task<IActionResult> Eligible(Guid id, [FromQuery] ClassroomQuery q, CancellationToken ct) => Ok(await service.Students(Teacher, id, q, true, false, ct));
    [HttpPost("{id:guid}/students/bulk-add")] public async Task<IActionResult> Add(Guid id, StudentBatch input, CancellationToken ct) => Ok(await service.Enroll(Teacher, id, input, "add", ct));
    [HttpPost("{id:guid}/students/bulk-remove")] public async Task<IActionResult> Remove(Guid id, StudentBatch input, CancellationToken ct) => Ok(await service.Enroll(Teacher, id, input, "remove", ct));
    [HttpPost("{id:guid}/students/bulk-transfer")] public async Task<IActionResult> Transfer(Guid id, StudentBatch input, CancellationToken ct) => Ok(await service.Enroll(Teacher, id, input, "transfer", ct));
}
[ApiController, ClassroomErrors, Authorize(Roles = "ADMIN"), Route("api/admin/classrooms")]
public sealed class AdminClassroomsController(ClassroomService service) : ControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] ClassroomQuery q, CancellationToken ct) => Ok(await service.List(null, q, ct));
    [HttpGet("statistics")] public async Task<IActionResult> Statistics(CancellationToken ct) => Ok(await service.Statistics(ct));
    [HttpGet("{id:guid}")] public async Task<IActionResult> Get(Guid id, CancellationToken ct) => Ok(await service.Detail(null, id, ct));
}
[ApiController, ClassroomErrors, Authorize(Roles = "STUDENT"), Route("api/student/classrooms")]
public sealed class StudentClassroomsController(ClassroomService service) : SlesControllerBase
{
    [HttpGet] public async Task<IActionResult> Mine(CancellationToken ct) => CurrentUserId() is {} id ? Ok((await service.Mine(id, ct)).Select(x => new { x.Id, x.Name, x.AcademicYearName, x.GradeName, x.Status })) : InvalidToken();
}
