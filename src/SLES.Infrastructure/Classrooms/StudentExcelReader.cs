using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using SLES.Infrastructure.QuestionImport;
namespace SLES.Infrastructure.Classrooms;

public sealed record StudentImportRow(int Row, string FullName, string Username, string Grade, string Email, string Classroom, string[] Errors);
public sealed class StudentExcelReader
{
    public const int MaxBytes = 5 * 1024 * 1024;
    public static readonly string[] Headers = ["FullName", "Username", "Grade", "Email", "Classroom"];
    public byte[] Template()
    {
        using var stream = new MemoryStream();
        using (var document = SpreadsheetDocument.Create(stream, SpreadsheetDocumentType.Workbook)) {
            var book = document.AddWorkbookPart(); book.Workbook = new Workbook(); var part = book.AddNewPart<WorksheetPart>();
            var data = new SheetData(); part.Worksheet = new Worksheet(data); var row = new Row { RowIndex = 1 };
            for (var i = 0; i < Headers.Length; i++) row.Append(new Cell { CellReference = $"{(char)('A' + i)}1", DataType = CellValues.InlineString, InlineString = new InlineString(new Text(Headers[i])) });
            data.Append(row); book.Workbook.Append(new Sheets(new Sheet { Id = book.GetIdOfPart(part), SheetId = 1, Name = "Students" })); book.Workbook.Save();
        } return stream.ToArray();
    }
    public StudentImportRow[] Read(byte[] bytes)
    {
        ExcelQuestionReader.CheckPackage(bytes, MaxBytes);
        using var stream = new MemoryStream(bytes); using var document = SpreadsheetDocument.Open(stream, false, new OpenSettings { MaxCharactersInPart = 20 * 1024 * 1024 });
        if (document.DocumentType != SpreadsheetDocumentType.Workbook) throw new InvalidDataException("Chỉ nhận XLSX không macro.");
        var book = document.WorkbookPart ?? throw new InvalidDataException("Thiếu workbook.");
        var sheet = (book.Workbook ?? throw new InvalidDataException("Thiếu workbook root.")).Sheets?.Elements<Sheet>().SingleOrDefault(s => s.Name == "Students") ?? throw new InvalidDataException("Thiếu worksheet Students.");
        var part = book.GetPartById(sheet.Id!) as WorksheetPart ?? throw new InvalidDataException("Worksheet không hợp lệ.");
        var strings = book.SharedStringTablePart?.SharedStringTable?.Elements<SharedStringItem>().Select(x => x.InnerText).ToArray() ?? [];
        var source = (part.Worksheet ?? throw new InvalidDataException("Thiếu worksheet root.")).GetFirstChild<SheetData>()?.Elements<Row>().ToArray() ?? [];
        if (source.Length > 501) throw new InvalidDataException("Tối đa 500 hàng học sinh.");
        var rows = new List<StudentImportRow>(); var seen = new HashSet<uint>();
        foreach (var row in source) {
            var number = row.RowIndex?.Value ?? 0; if (number is < 1 or > 501 || !seen.Add(number)) throw new InvalidDataException("Số hàng không hợp lệ.");
            var values = new string[5]; Array.Fill(values, ""); var columns = new HashSet<int>();
            foreach (var cell in row.Elements<Cell>()) {
                var reference = cell.CellReference?.Value ?? "";
                if (reference.Length < 2 || reference[0] is < 'A' or > 'E' || !uint.TryParse(reference[1..], out var n) || n != number || !columns.Add(reference[0] - 'A')) throw new InvalidDataException("Chỉ nhận cột A–E, không nhận ô trùng.");
                var value = cell.CellValue?.Text ?? cell.InlineString?.InnerText ?? "";
                if (cell.DataType?.Value == CellValues.SharedString) { if (!int.TryParse(value, out var index) || index < 0 || index >= strings.Length) throw new InvalidDataException("Shared string không hợp lệ."); value = strings[index]; }
                if (value.Length > 255 || cell.CellFormula != null || cell.DataType?.Value == CellValues.Error) throw new InvalidDataException("Ô quá dài, công thức hoặc lỗi không được hỗ trợ.");
                values[reference[0] - 'A'] = value.Trim();
            }
            if (number == 1) { if (!values.SequenceEqual(Headers)) throw new InvalidDataException("Header phải là: " + string.Join(", ", Headers)); continue; }
            if (values.All(string.IsNullOrWhiteSpace)) continue;
            rows.Add(new((int)number, values[0], values[1], values[2], values[3], values[4], []));
        }
        if (!seen.Contains(1) || rows.Count == 0) throw new InvalidDataException("Thiếu header hoặc dữ liệu.");
        return rows.ToArray();
    }
}
