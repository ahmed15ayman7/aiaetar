using Aiaetar.Data.Entities;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.PermissionService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class PermissionCalculatorTests
{
    [Fact]
    public void Role_template_alone_gives_its_permissions()
    {
        var result = PermissionCalculator.Compute([RoleTemplates.Editor], []);

        result.Should().BeEquivalentTo([Permissions.MagazineEdit, Permissions.ContentManage]);
    }

    [Fact]
    public void A_grant_adds_and_a_denial_removes()
    {
        UserPermission[] exceptions =
        [
            new() { Permission = Permissions.ReportsExport, IsGranted = true },
            new() { Permission = Permissions.PeopleViewSensitive, IsGranted = false },
        ];

        var result = PermissionCalculator.Compute([RoleTemplates.CertificatesOfficer], exceptions);

        result.Should().Contain(Permissions.ReportsExport);
        result.Should().NotContain(Permissions.PeopleViewSensitive);
    }

    [Fact]
    public void Unknown_codes_are_dropped()
    {
        var result = PermissionCalculator.Compute([], [new UserPermission { Permission = "made.up", IsGranted = true }]);

        result.Should().BeEmpty();
    }

    [Fact]
    public void Ceo_cannot_prepare_drafts_so_preparing_and_approving_stay_separate()
    {
        var ceo = RoleTemplates.PermissionsOf(RoleTemplates.Ceo);

        ceo.Should().Contain(Permissions.CertificatesApprove);
        ceo.Should().NotContain(Permissions.CertificatesDraft);
    }

    [Theory]
    [InlineData(RoleTemplates.Ceo, true)]
    [InlineData(RoleTemplates.CertificatesOfficer, true)]
    [InlineData(RoleTemplates.ItAdmin, true)]
    [InlineData(RoleTemplates.EducationManager, false)]
    [InlineData(RoleTemplates.Editor, false)]
    public void Two_factor_is_mandatory_for_the_roles_the_scope_names(string role, bool required)
    {
        PermissionCalculator.RequiresTwoFactor(RoleTemplates.PermissionsOf(role)).Should().Be(required);
    }

    [Fact]
    public void Every_template_permission_is_in_the_catalog()
    {
        RoleTemplates.All.SelectMany(r => r.Permissions).Should().OnlyContain(p => Permissions.Exists(p));
    }
}
