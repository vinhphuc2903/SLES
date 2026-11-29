using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SLES.Application.Classrooms;
using SLES.Infrastructure.Classrooms;
namespace SLES.Api.Controllers;
[ApiController, ClassroomErrors, Authorize(Roles = "TEACHER"), Route("api/teacher/students/import")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class StudentImportsController(StudentImportService service, StudentExcelReader reader) : SlesControllerBase
{
    [HttpGet("template")] public IActionResult Template() => File(reader.Template(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "SLES_Student_Import_Template.xlsx");
    [HttpPost("preview"), RequestSizeLimit(StudentExcelReader.MaxBytes + 65536), RequestFormLimits(MultipartBodyLengthLimit = StudentExcelReader.MaxBytes + 65536)]
    public async Task<IActionResult> Preview(IFormFile file, [FromQuery] Guid? classroomId, CancellationToken ct)
    {
        if (CurrentUserId() is not {} teacher) return InvalidToken();
        ClassroomService.Require(file.Length is > 0 and <= StudentExcelReader.MaxBytes && Path.GetExtension(file.FileName).Equals(".xlsx", StringComparison.OrdinalIgnoreCase), "Cần file .xlsx từ 1 byte đến 5 MiB.");
        using var stream = new MemoryStream(); await file.CopyToAsync(stream, ct); return Ok(await service.Preview(teacher, classroomId, stream.ToArray(), ct));
    }
    [HttpPost("confirm")] public async Task<IActionResult> Confirm(StudentImportConfirmation input, CancellationToken ct) => CurrentUserId() is {} teacher ? Ok(await service.Confirm(teacher, input, ct)) : InvalidToken();
}
