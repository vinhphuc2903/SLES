using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using SLES.Infrastructure.Classrooms;
namespace SLES.UnitTests.Classrooms;
public sealed class StudentExcelTests
{
    public static byte[] Workbook(params string[][] values)
    {
        var reader = new StudentExcelReader(); using var stream = new MemoryStream(); stream.Write(reader.Template());
        using (var book = SpreadsheetDocument.Open(stream, true)) {
            var data = book.WorkbookPart!.WorksheetParts.Single().Worksheet!.GetFirstChild<SheetData>()!;
            for (var i = 0; i < values.Length; i++) { var row = new Row { RowIndex = (uint)i + 2 }; for (var j = 0; j < values[i].Length; j++) row.Append(new Cell { CellReference = $"{(char)('A' + j)}{i + 2}", DataType = CellValues.InlineString, InlineString = new InlineString(new Text(values[i][j])) }); data.Append(row); }
        } return stream.ToArray();
    }
    [Fact] public void Valid_workbook_preserves_rows_and_does_not_contain_password_column() { var reader = new StudentExcelReader(); var rows = reader.Read(Workbook(["Học sinh", "student001", "10", "", "10A"])); Assert.Single(rows); Assert.Equal("student001", rows[0].Username); Assert.DoesNotContain("Password", StudentExcelReader.Headers); }
    [Fact] public void Empty_template_cannot_be_imported() => Assert.Throws<InvalidDataException>(() => new StudentExcelReader().Read(new StudentExcelReader().Template()));
    [Theory] [InlineData(0)] [InlineData(1)] [InlineData(20)] public void Corrupt_packages_are_rejected(int size) => Assert.ThrowsAny<Exception>(() => new StudentExcelReader().Read(new byte[size]));
    [Fact] public void Too_many_students_rejected() => Assert.Throws<InvalidDataException>(() => new StudentExcelReader().Read(Workbook(Enumerable.Range(0,501).Select(i=>new[]{"Name","user"+i,"10","",""}).ToArray())));
    [Fact] public void Formula_rejected_even_with_cached_value() {
        using var stream = new MemoryStream(); stream.Write(Workbook(["Name","student001","10","",""]));
        using(var doc=SpreadsheetDocument.Open(stream,true)) doc.WorkbookPart!.WorksheetParts.Single().Worksheet!.Descendants<Cell>().First(c=>c.CellReference=="B2").CellFormula=new CellFormula("1+1");
        Assert.Throws<InvalidDataException>(()=>new StudentExcelReader().Read(stream.ToArray()));
    }
    [Fact] public void Unexpected_column_rejected() => Assert.Throws<InvalidDataException>(()=>new StudentExcelReader().Read(Workbook(["Name","student001","10","","","Password"])));
}
