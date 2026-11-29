namespace Aiaetar.Services.Services.UserService.Dtos;

// The full set of per-user exceptions; it replaces what was there.
public class UpdateUserPermissionsDto
{
    public List<string> Grants { get; set; } = [];
    public List<string> Denials { get; set; } = [];
}
