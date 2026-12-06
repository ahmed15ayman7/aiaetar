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

    // The top role runs the institute and is closed out of nothing. It is computed from the catalog, so a permission
    // added later is in it without anyone editing this list.
    [Fact]
    public void The_top_role_holds_the_whole_permission_catalog()
    {
        RoleTemplates.PermissionsOf(RoleTemplates.Ceo)
            .Should().BeEquivalentTo(Permissions.All.Select(p => p.Code));
    }

    // Separation of duties still holds everywhere else: the role that prepares a record is never the role that
    // approves it, except at the top. This is the rule the CEO's exemption must not erode.
    [Fact]
    public void Only_the_top_role_may_both_prepare_and_approve()
    {
        (string Draft, string Approve)[] pairs =
        [
            (Permissions.CertificatesDraft, Permissions.CertificatesApprove),
            (Permissions.DocumentsDraft, Permissions.DocumentsApprove),
            (Permissions.BadgesDraft, Permissions.BadgesApprove),
        ];

        foreach (var role in RoleTemplates.All.Where(r => r.Name != RoleTemplates.Ceo))
        foreach (var (draft, approve) in pairs)
        {
            var permissions = RoleTemplates.PermissionsOf(role.Name);
            (permissions.Contains(draft) && permissions.Contains(approve))
                .Should().BeFalse($"{role.Name} must not both prepare and approve");
        }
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
