using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SLES.Api.Controllers;
namespace SLES.UnitTests.Classrooms;
public sealed class ClassroomAuthorizationTests
{
    [Theory]
    [InlineData("/api/admin/academic-years", "TEACHER")]
    [InlineData("/api/admin/academic-years", "STUDENT")]
    [InlineData("/api/teacher/classrooms", "STUDENT")]
    [InlineData("/api/teacher/classrooms", "ADMIN")]
    [InlineData("/api/teacher/students/import/confirm", "STUDENT")]
    [InlineData("/api/teacher/students/import/confirm", "ADMIN")]
    [InlineData("/api/teacher/exams/00000000-0000-0000-0000-000000000001/classrooms/grant", "STUDENT")]
    [InlineData("/api/teacher/classrooms/00000000-0000-0000-0000-000000000001/students/bulk-add", "ADMIN")]
    public async Task Classroom_routes_reject_anonymous_and_wrong_roles_before_services(string route, string wrongRole)
    {
        var builder=WebApplication.CreateBuilder();builder.WebHost.UseTestServer();builder.Services.AddControllers().AddApplicationPart(typeof(TeacherClassroomsController).Assembly);
        builder.Services.AddAuthentication("Test").AddScheme<AuthenticationSchemeOptions,Handler>("Test",_=>{});builder.Services.AddAuthorization();
        await using var app=builder.Build();app.UseAuthentication();app.UseAuthorization();app.MapControllers();await app.StartAsync();using var client=app.GetTestClient();
        Assert.Equal(HttpStatusCode.Unauthorized,(await client.PostAsJsonAsync(route,new{})).StatusCode);
        client.DefaultRequestHeaders.Add("X-Role",wrongRole);Assert.Equal(HttpStatusCode.Forbidden,(await client.PostAsJsonAsync(route,new{})).StatusCode);
    }
    private sealed class Handler(IOptionsMonitor<AuthenticationSchemeOptions> options,ILoggerFactory logger,UrlEncoder encoder):AuthenticationHandler<AuthenticationSchemeOptions>(options,logger,encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync(){if(!Request.Headers.TryGetValue("X-Role",out var role))return Task.FromResult(AuthenticateResult.NoResult());return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role,role.ToString())],Scheme.Name)),Scheme.Name)));}
    }
}
