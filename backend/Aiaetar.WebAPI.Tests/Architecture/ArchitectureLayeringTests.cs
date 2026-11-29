using NetArchTest.Rules;

using Aiaetar.Data.Contexts;
using Aiaetar.Repository.Repositories;
using Aiaetar.Services.Helper;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Architecture;

// Whole-solution checks for CLAUDE.md Architecture rules 1 and 4. Every feature is checked automatically.
public class ArchitectureLayeringTests
{
    private static readonly System.Reflection.Assembly DataAssembly = typeof(AiaetarDbContext).Assembly;
    private static readonly System.Reflection.Assembly RepositoryAssembly = typeof(UnitOfWork).Assembly;
    private static readonly System.Reflection.Assembly ServicesAssembly = typeof(ServiceResult).Assembly;
    private static readonly System.Reflection.Assembly WebApiAssembly = typeof(ResultActionResult).Assembly;

    [Fact]
    public void Data_does_not_depend_on_any_higher_layer()
    {
        var result = Types.InAssembly(DataAssembly)
            .ShouldNot()
            .HaveDependencyOnAny("Aiaetar.Repository", "Aiaetar.Services", "Aiaetar.WebAPI")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(Describe(result));
    }

    [Fact]
    public void Repository_does_not_depend_on_Services_or_WebAPI()
    {
        var result = Types.InAssembly(RepositoryAssembly)
            .ShouldNot()
            .HaveDependencyOnAny("Aiaetar.Services", "Aiaetar.WebAPI")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(Describe(result));
    }

    [Fact]
    public void Services_does_not_depend_on_WebAPI()
    {
        var result = Types.InAssembly(ServicesAssembly)
            .ShouldNot()
            .HaveDependencyOn("Aiaetar.WebAPI")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(Describe(result));
    }

    [Fact]
    public void Controllers_do_not_use_the_DbContext()
    {
        var result = Types.InAssembly(WebApiAssembly)
            .That()
            .ResideInNamespace("Aiaetar.WebAPI.Controllers")
            .ShouldNot()
            .HaveDependencyOn("Aiaetar.Data.Contexts")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(Describe(result));
    }

    [Fact]
    public void Dtos_do_not_reference_EF_Core_or_entities()
    {
        var result = Types.InAssembly(ServicesAssembly)
            .That()
            .ResideInNamespaceContaining(".Dtos")
            .ShouldNot()
            .HaveDependencyOnAny("Microsoft.EntityFrameworkCore", "Aiaetar.Data.Entities")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(Describe(result));
    }

    private static string Describe(NetArchTest.Rules.TestResult result) =>
        "these types break the layer rule: " + string.Join(", ", result.FailingTypeNames ?? []);
}
