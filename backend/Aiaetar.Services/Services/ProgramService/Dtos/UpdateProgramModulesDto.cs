namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The full ordered list; it replaces the program's modules.
public class UpdateProgramModulesDto
{
    public List<ProgramModuleDto> Modules { get; set; } = [];
}
