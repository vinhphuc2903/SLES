using System.Security.Cryptography;
using SLES.Application.Classrooms;
namespace SLES.Infrastructure.Classrooms;
public sealed class StudentImportStore
{
    internal sealed record Entry(Guid Teacher, Guid? Classroom, StudentImportRow[] Rows, DateTimeOffset ExpiresAt);
    private readonly Dictionary<string, Entry> entries = new();
    private readonly object gate = new();
    internal string Add(Guid teacher, Guid? classroom, StudentImportRow[] rows)
    {
        lock (gate) {
            foreach (var key in entries.Where(x => x.Value.ExpiresAt < DateTimeOffset.UtcNow).Select(x => x.Key).ToArray()) entries.Remove(key);
            ClassroomService.Require(entries.Count < 16 && entries.Values.Count(x => x.Teacher == teacher) < 3, "Quá nhiều preview; thử lại sau 15 phút.", 429);
            var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)); entries.Add(token, new(teacher, classroom, rows, DateTimeOffset.UtcNow.AddMinutes(15))); return token;
        }
    }
    internal Entry Take(Guid teacher, string token)
    {
        lock (gate) {
            ClassroomService.Require(token is {Length:64}, "Token không hợp lệ.");
            ClassroomService.Require(entries.TryGetValue(token, out var value) && value.Teacher == teacher && value.ExpiresAt > DateTimeOffset.UtcNow, "Preview hết hạn hoặc đã được xác nhận. Không gửi lại; kiểm tra danh sách học sinh.", 409);
            entries.Remove(token); return value!;
        }
    }
}
