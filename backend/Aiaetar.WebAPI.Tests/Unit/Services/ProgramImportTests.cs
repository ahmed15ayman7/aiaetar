using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.ProgramService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// The website's programme catalogue, as a file. The client gave hours for some programs and not for others, and these
// tests are mostly about the "not for others" part: a blank cell must stay blank all the way into the record, because
// weeks cannot be turned into hours and a made-up figure is worse than no figure.
public class ProgramImportTests
{
    private const string Header =
        "code,catalogue_category,site_category,title_en,title_ar,description_en,description_ar,hours,delivery,level,image";

    private static string Row(string hours = "", string level = "", string image = "", string code = "PRG-TST-001",
        string category = "Diploma", string siteCategory = "Diploma", string delivery = "Onsite") =>
        $"{code},{category},{siteCategory},A programme,برنامج,An English description.,وصف عربي.,{hours},{delivery},{level},{image}";

    private static string Csv(params string[] rows) => string.Join('\n', [Header, .. rows]);

    [Fact]
    public void The_catalogue_file_reads_whole()
    {
        var import = ProgramImport.Parse(File.ReadAllText(CatalogueFile()));

        import.Errors.Should().BeEmpty();
        import.Rows.Should().HaveCount(58, "the website's list has 58 programs");
        import.Rows.Select(r => r.Code).Should().OnlyHaveUniqueItems();

        // The eight the prototype and the seed both give hours for, and nobody else.
        import.WithHours.Should().Be(8);
        import.WithoutHours.Should().Be(50);
        import.Rows.Where(r => r.Hours is not null).Select(r => r.Code)
            .Should().BeEquivalentTo("PRG-DIP-001", "PRG-DIP-004", "PRG-DIP-014", "PRG-DIP-009",
                "PRG-CRS-019", "PRG-CRS-027", "PRG-CRS-025", "PRG-ONL-002");

        // Every program keeps its place on the site's five buckets.
        import.Rows.Select(r => r.SiteCategory).Distinct().Should().HaveCount(5);
        import.Rows.Should().OnlyContain(r => r.Title.Length > 0 && r.TitleAr != null && r.Description != null);
    }

    [Fact]
    public void A_blank_hours_cell_stays_null_all_the_way_into_the_record()
    {
        var import = ProgramImport.Parse(Csv(Row(hours: "", level: "", image: "")));

        import.Errors.Should().BeEmpty();
        import.Rows[0].Hours.Should().BeNull();
        import.Rows[0].Level.Should().BeNull();
        import.Rows[0].ImagePath.Should().BeNull();

        var program = ProgramImport.ToProgram(import.Rows[0], DateTime.UtcNow);
        program.Hours.Should().BeNull("nothing converts a duration in weeks into hours");
        program.Level.Should().BeNull();
        program.ImagePath.Should().BeNull();
        program.Status.Should().Be(ProgramStatus.Published);
        program.Fee.Should().Be(0, "the catalogue has no prices for these programs");
    }

    [Fact]
    public void Hours_that_are_given_are_kept_exactly()
    {
        var import = ProgramImport.Parse(Csv(Row(hours: "120", level: "Intermediate", image: "/images/hotel.png")));

        import.Errors.Should().BeEmpty();
        var program = ProgramImport.ToProgram(import.Rows[0], DateTime.UtcNow);
        program.Hours.Should().Be(120);
        program.Level.Should().Be(ProgramLevel.Intermediate);
        program.ImagePath.Should().Be("/images/hotel.png");
        program.Delivery.Should().Be(ProgramDelivery.Onsite);
    }

    [Fact]
    public void A_description_with_commas_and_quotes_survives_the_file()
    {
        var quoted = "code,catalogue_category,site_category,title_en,title_ar,description_en,description_ar,hours,delivery,level,image\n" +
                     "PRG-TST-002,Diploma,Diploma,\"A programme, with a comma\",برنامج,\"He said \"\"hello\"\", then left.\",وصف,,Onsite,,";

        var import = ProgramImport.Parse(quoted);

        import.Errors.Should().BeEmpty();
        import.Rows[0].Title.Should().Be("A programme, with a comma");
        import.Rows[0].Description.Should().Be("He said \"hello\", then left.");
        import.Rows[0].Hours.Should().BeNull("the hours cell is empty");
    }

    [Fact]
    public void A_placeholder_image_is_refused_rather_than_stored()
    {
        var import = ProgramImport.Parse(Csv(Row(image: "https://picsum.photos/seed/x/800/600")));

        import.Rows.Should().BeEmpty();
        import.Errors.Should().ContainSingle().Which.Should().Contain("the site does not serve");
    }

    [Theory]
    [InlineData("0")]
    [InlineData("-4")]
    [InlineData("two weeks")]
    [InlineData("2001")]
    public void Hours_that_are_not_hours_are_reported_not_guessed(string hours)
    {
        var import = ProgramImport.Parse(Csv(Row(hours: hours)));

        import.Rows.Should().BeEmpty();
        import.Errors.Should().ContainSingle().Which.Should().Contain("is not a number from 1 to 2000");
    }

    [Fact]
    public void A_row_the_catalogue_cannot_hold_is_reported_with_its_line()
    {
        var import = ProgramImport.Parse(Csv(
            Row(code: "PRG-TST-001"),
            Row(code: "PRG-TST-002", category: "Masterclass"),
            Row(code: "PRG-TST-003", siteCategory: "Masterclass"),
            Row(code: "PRG-TST-004", delivery: "By post"),
            Row(code: "PRG-TST-001")));

        import.Rows.Should().ContainSingle().Which.Code.Should().Be("PRG-TST-001");
        import.Errors.Should().HaveCount(4);
        import.Errors.Should().Contain(e => e.StartsWith("Line 3:") && e.Contains("catalogue category"));
        import.Errors.Should().Contain(e => e.StartsWith("Line 4:") && e.Contains("site category"));
        import.Errors.Should().Contain(e => e.StartsWith("Line 5:") && e.Contains("delivery"));
        import.Errors.Should().Contain(e => e.StartsWith("Line 6:") && e.Contains("appears twice"));
    }

    [Fact]
    public void A_file_without_the_columns_it_needs_is_refused_before_anything_is_read()
    {
        var import = ProgramImport.Parse("code,title_en\nPRG-TST-001,A programme");

        import.Rows.Should().BeEmpty();
        import.Errors.Should().NotBeEmpty();
        import.Errors[0].Should().Contain("Expected:");
    }

    [Fact]
    public void An_existing_program_keeps_what_the_file_does_not_carry()
    {
        var program = new TrainingProgram
        {
            Code = "PRG-DIP-001",
            Title = "Old title",
            Hours = 96,
            Fee = 9500,
            CoverFileId = Guid.NewGuid(),
            CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        var import = ProgramImport.Parse(Csv(Row(code: "PRG-DIP-001", hours: "120")));

        ProgramImport.Apply(program, import.Rows[0], new DateTime(2026, 12, 7, 0, 0, 0, DateTimeKind.Utc));

        program.Title.Should().Be("A programme");
        program.Hours.Should().Be(120);
        program.Fee.Should().Be(9500, "the fee is the catalogue's, not the file's");
        program.CoverFileId.Should().NotBeNull("the uploaded cover is not the file's business");
        program.CreatedAt.Should().Be(new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc));
        program.UpdatedAt.Should().Be(new DateTime(2026, 12, 7, 0, 0, 0, DateTimeKind.Utc));
    }

    [Fact]
    public void The_site_bucket_falls_back_to_the_catalogue_category_and_is_never_missing()
    {
        var cases = new (ProgramCategory Category, ProgramSiteCategory Site)[]
        {
            (ProgramCategory.Diploma, ProgramSiteCategory.Diploma),
            (ProgramCategory.Online, ProgramSiteCategory.Elearning),
            (ProgramCategory.Course, ProgramSiteCategory.Short),
            (ProgramCategory.Workshop, ProgramSiteCategory.Short),
        };

        foreach (var (category, site) in cases)
        {
            ProgramSiteCategories.For(category).Should().Be(site);

            // What was set by hand wins over the default.
            var program = new TrainingProgram { Code = "PRG-TST-009", Title = "x", Category = category, SiteCategory = ProgramSiteCategory.Leadership };
            program.SiteCategoryForSite().Should().Be(ProgramSiteCategory.Leadership);

            var unset = new TrainingProgram { Code = "PRG-TST-010", Title = "x", Category = category };
            unset.SiteCategoryForSite().Should().Be(site);
        }
    }

    // The file as it ships with the tool, found from the test's own output directory.
    private static string CatalogueFile()
    {
        DirectoryInfo? directory = new(AppContext.BaseDirectory);
        while (directory is not null)
        {
            var candidate = Path.Combine(directory.FullName, "Aiaetar.Tools", "data", "programs-58.csv");
            if (File.Exists(candidate))
                return candidate;
            directory = directory.Parent;
        }
        throw new FileNotFoundException("Aiaetar.Tools/data/programs-58.csv was not found above the test output directory.");
    }
}
