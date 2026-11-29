using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SLES.Application.Classrooms;
using SLES.Domain.Entities;
using SLES.Infrastructure.Classrooms;
using SLES.Infrastructure.ExamManagement;
using SLES.Infrastructure.ChapterManagement;
using SLES.Domain.Enums;
using SLES.Infrastructure.Persistence;
using SLES.Infrastructure.UserManagement;
using SLES.UnitTests.Classrooms;
namespace SLES.UnitTests.Integration;
public sealed class ClassroomPostgresTests
{
    [PostgresFact]
    public async Task Classroom_migration_enrollment_concurrency_import_and_rollback_preserve_history()
    {
        var connectionString=Environment.GetEnvironmentVariable("SLES_TEST_POSTGRES_ADMIN")!;
        var name="sles_classroom_test_"+Guid.NewGuid().ToString("N");
        await using var admin=new NpgsqlConnection(connectionString);await admin.OpenAsync();await new NpgsqlCommand($"CREATE DATABASE {name}",admin).ExecuteNonQueryAsync();
        try {
            var local=new NpgsqlConnectionStringBuilder(connectionString){Database=name,Pooling=false}.ConnectionString;
            await using var connection=new NpgsqlConnection(local);await connection.OpenAsync();
            var root=new DirectoryInfo(AppContext.BaseDirectory);while(root!=null&&!File.Exists(Path.Combine(root.FullName,"SLES.slnx")))root=root.Parent;
            async Task Run(string file)=>await new NpgsqlCommand(await File.ReadAllTextAsync(Path.Combine(root!.FullName,"database",file)),connection).ExecuteNonQueryAsync();
            await Run("SLES_Database_v1_2.sql");await Run("001_question_difficulty_up.sql");
            SlesDbContext Db()=>new(new DbContextOptionsBuilder<SlesDbContext>().UseNpgsql(local).Options);
            await using var db=Db();var roles=await db.Roles.ToDictionaryAsync(x=>x.Code,x=>x.Id);var grade=await db.Grades.SingleAsync(x=>x.Code=="GRADE_10");var wrongGrade=await db.Grades.SingleAsync(x=>x.Code=="GRADE_11");
            User U(string username,string role,Guid? owner=null,Guid? g=null)=>new(){Username=username,FullName=username,PasswordHash="fixture",RoleId=roles[role],CreatedByTeacherId=owner,GradeId=g,CreatedAt=DateTimeOffset.UtcNow,UpdatedAt=DateTimeOffset.UtcNow};
            var teacher=U("owner","TEACHER");var other=U("other","TEACHER");var student=U("student","STUDENT",teacher.Id,grade.Id);var foreign=U("foreign","STUDENT",other.Id,grade.Id);var wrong=U("wrong","STUDENT",teacher.Id,wrongGrade.Id);
            var chapter=new Chapter{TeacherId=teacher.Id,GradeId=grade.Id,SubjectId=(await db.Subjects.FirstAsync()).Id,Name="Existing chapter",CreatedAt=DateTimeOffset.UtcNow,UpdatedAt=DateTimeOffset.UtcNow};var exam=new Exam{TeacherId=teacher.Id,ChapterId=chapter.Id,Name="Existing exam",DurationMinutes=30,CreatedAt=DateTimeOffset.UtcNow,UpdatedAt=DateTimeOffset.UtcNow};
            db.AddRange(teacher,other,student,foreign,wrong,chapter,exam);await db.SaveChangesAsync();
            await Run("002_classrooms_up.sql");Assert.Equal(5,await db.Users.CountAsync());Assert.True(await db.Exams.AnyAsync(x=>x.Id==exam.Id));
            var service=new ClassroomService(db);var ct=CancellationToken.None;
            var year=await service.SaveYear(null,new("2026–2027",new(2026,9,1),new(2027,6,1)),ct);
            await Assert.ThrowsAsync<ClassroomException>(()=>service.SaveYear(null,new("2026–2027",new(2026,9,1),new(2027,6,1)),ct));
            await Assert.ThrowsAsync<ClassroomException>(()=>service.SaveYear(null,new("Bad",new(2027,9,1),new(2026,6,1)),ct));
            var a=await service.Save(teacher.Id,null,new(year.Id,grade.Id,"10A",null),ct);var b=await service.Save(teacher.Id,null,new(year.Id,grade.Id,"10B",null),ct);
            await Assert.ThrowsAsync<ClassroomException>(()=>service.Save(teacher.Id,null,new(year.Id,grade.Id,"10a",null),ct));
            await Assert.ThrowsAsync<ClassroomException>(()=>service.Detail(other.Id,a.Id,ct));
            Assert.Equal(1,(await service.List(teacher.Id,new(Search:"10A"),ct)).TotalCount);
            Assert.Equal(student.Id, Assert.Single((await service.Students(teacher.Id,a.Id,new(Search:"student"),true,false,ct)).Items).StudentId);
            var invalid=await service.Enroll(teacher.Id,a.Id,new([foreign.Id,wrong.Id]),"add",ct);Assert.Equal(2,invalid.FailedCount);
            async Task<BatchResult> Race(Guid room){await using var concurrent=Db();return await new ClassroomService(concurrent).Enroll(teacher.Id,room,new([student.Id]),"add",ct);}
            var race=await Task.WhenAll(Race(a.Id),Race(b.Id));Assert.Equal(1,race.Sum(x=>x.SuccessCount));
            db.ChangeTracker.Clear();var enrollment=await db.ClassroomStudents.SingleAsync(x=>x.StudentId==student.Id&&x.RemovedAt==null);var source=enrollment.ClassroomId;var target=source==a.Id?b.Id:a.Id;
            await Assert.ThrowsAsync<ClassroomException>(()=>service.Enroll(teacher.Id,source,new([student.Id,foreign.Id],target),"transfer",ct));db.ChangeTracker.Clear();Assert.Equal(source,(await db.ClassroomStudents.SingleAsync(x=>x.StudentId==student.Id&&x.RemovedAt==null)).ClassroomId);
            Assert.Equal(1,(await service.Enroll(teacher.Id,source,new([student.Id],target),"transfer",ct)).SuccessCount);Assert.Equal(2,await db.ClassroomStudents.CountAsync(x=>x.StudentId==student.Id));
            Assert.Equal(student.Id,Assert.Single((await service.Students(teacher.Id,target,new(Search:"student"),false,false,ct)).Items).StudentId);
            Assert.Single(await service.Mine(student.Id,ct));
            Assert.Single((await service.Students(teacher.Id,source,new(),false,true,ct)).Items);
            // DB protection independently of service validation.
            await using(var raw=Db()){raw.ClassroomStudents.Add(new(){ClassroomId=source,TeacherId=teacher.Id,AcademicYearId=year.Id,StudentId=student.Id});await Assert.ThrowsAsync<DbUpdateException>(()=>raw.SaveChangesAsync());}
            await using(var raw=Db()){var u=await raw.Users.SingleAsync(x=>x.Id==student.Id);u.GradeId=wrongGrade.Id;await Assert.ThrowsAsync<DbUpdateException>(()=>raw.SaveChangesAsync());}
            await using(var raw=Db()){raw.AcademicYears.Remove(await raw.AcademicYears.SingleAsync(x=>x.Id==year.Id));await Assert.ThrowsAsync<DbUpdateException>(()=>raw.SaveChangesAsync());}
            await service.Enroll(teacher.Id,target,new([student.Id]),"remove",ct);Assert.True((await db.Users.SingleAsync(x=>x.Id==student.Id)).IsActive);Assert.Equal(2,await db.ClassroomStudents.CountAsync(x=>x.StudentId==student.Id));
            var hasher=new PasswordHasher<User>();var importer=new StudentImportService(db,service,new UserManagementService(db,hasher),new StudentExcelReader(),new StudentImportStore());
            var preview=await importer.Preview(teacher.Id,a.Id,StudentExcelTests.Workbook(["Imported","imported","10","","10A"],["Bad","student","11","bad","10B"]),ct);Assert.Equal(1,preview.ValidRows);Assert.Equal(1,preview.InvalidRows);
            await Assert.ThrowsAsync<ClassroomException>(()=>importer.Confirm(other.Id,new(preview.Token,true),ct));
            await Assert.ThrowsAsync<ClassroomException>(()=>importer.Confirm(teacher.Id,new(preview.Token,false),ct));
            var result=await importer.Confirm(teacher.Id,new(preview.Token,true),ct);Assert.Equal(1,result.CreatedCount);Assert.Equal(1,result.FailedCount);var account=await db.Users.SingleAsync(x=>x.Username=="imported");Assert.True(account.MustChangePassword);Assert.NotEqual(result.Rows[0].TemporaryPassword,account.PasswordHash);Assert.NotEqual(PasswordVerificationResult.Failed,hasher.VerifyHashedPassword(account,account.PasswordHash,result.Rows[0].TemporaryPassword!));
            await Assert.ThrowsAsync<ClassroomException>(()=>importer.Confirm(teacher.Id,new(preview.Token,true),ct));
            var stale=await importer.Preview(teacher.Id,null,StudentExcelTests.Workbook(["Stale","later","10","",""]),ct);db.Users.Add(U("later","STUDENT",teacher.Id,grade.Id));await db.SaveChangesAsync();Assert.Equal(0,(await importer.Confirm(teacher.Id,new(stale.Token,true),ct)).CreatedCount);
            var sharedStore=new StudentImportStore();
            var concurrentImport=new StudentImportService(db,service,new UserManagementService(db,hasher),new StudentExcelReader(),sharedStore);
            var once=await concurrentImport.Preview(teacher.Id,null,StudentExcelTests.Workbook(["Once","once","10","",""]),ct);
            async Task<bool> ConfirmOnce(){await using var context=Db();var instance=new StudentImportService(context,new ClassroomService(context),new UserManagementService(context,hasher),new StudentExcelReader(),sharedStore);try{await instance.Confirm(teacher.Id,new(once.Token,true),ct);return true;}catch(ClassroomException){return false;}}
            Assert.Single(await Task.WhenAll(ConfirmOnce(),ConfirmOnce()),x=>x);Assert.Equal(1,await db.Users.CountAsync(x=>x.Username=="once"));
            var exams=new ClassroomExamService(db,service,new ExamManagementService(db,new ChapterPublicationValidator(db)));
            Assert.Equal(1,(await exams.Preview(teacher.Id,exam.Id,new([a.Id,b.Id,a.Id]),ct)).TotalCount);
            Assert.Equal(1,(await exams.Apply(teacher.Id,exam.Id,new([a.Id,b.Id,a.Id]),false,ct)).SuccessCount);
            Assert.Equal(1,(await exams.Apply(teacher.Id,exam.Id,new([a.Id]),false,ct)).SkippedCount);
            await service.Enroll(teacher.Id,b.Id,new([student.Id]),"add",ct);
            Assert.False(await db.ExamPermissions.AnyAsync(x=>x.StudentId==student.Id&&x.ExamId==exam.Id)); // Later enrollment is not an automatic grant.
            await service.Enroll(teacher.Id,b.Id,new([student.Id]),"remove",ct);
            Assert.Equal(1,(await exams.Apply(teacher.Id,exam.Id,new([a.Id]),true,ct)).SuccessCount);
            await Assert.ThrowsAsync<ClassroomException>(()=>exams.Preview(other.Id,exam.Id,new([a.Id]),ct));
            var invalidRoom=await service.Save(teacher.Id,null,new(year.Id,wrongGrade.Id,"11A",null),ct);
            await Assert.ThrowsAsync<ClassroomException>(()=>exams.Preview(teacher.Id,exam.Id,new([invalidRoom.Id]),ct));
            await Assert.ThrowsAsync<ClassroomException>(()=>service.Save(teacher.Id,null,new(year.Id,Guid.Empty,"Bad grade",null),ct));
            Assert.Equal("Renamed",(await service.Save(teacher.Id,b.Id,new(year.Id,grade.Id,"Renamed","Updated"),ct)).Name);
            var trackedExam=await db.Exams.SingleAsync(x=>x.Id==exam.Id);trackedExam.Status=ExamStatus.Closed;await db.SaveChangesAsync();
            await Assert.ThrowsAsync<ClassroomException>(()=>exams.Apply(teacher.Id,exam.Id,new([a.Id]),false,ct));trackedExam.Status=ExamStatus.Draft;await db.SaveChangesAsync();
            await service.Archive(teacher.Id,[a.Id],ct);await Assert.ThrowsAsync<ClassroomException>(()=>exams.Preview(teacher.Id,exam.Id,new([a.Id]),ct));await Assert.ThrowsAsync<ClassroomException>(()=>service.Enroll(teacher.Id,a.Id,new([student.Id]),"add",ct));
            var count=await db.ClassroomStudents.CountAsync();await Run("002_classrooms_down.sql");Assert.True(await db.Exams.AnyAsync(x=>x.Id==exam.Id));await Run("002_classrooms_restore.sql");Assert.Equal(count,await db.ClassroomStudents.CountAsync());Assert.Equal(3,await db.Classrooms.CountAsync());
        } finally {await new NpgsqlCommand($"DROP DATABASE IF EXISTS {name} WITH (FORCE)",admin).ExecuteNonQueryAsync();}
    }
}
