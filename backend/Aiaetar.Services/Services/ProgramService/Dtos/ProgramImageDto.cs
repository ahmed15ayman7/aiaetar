namespace Aiaetar.Services.Services.ProgramService.Dtos;

// An uploaded programme picture: the URL goes into the programme's ImagePath.
public class ProgramImageDto
{
    public Guid Id { get; set; }
    public required string Url { get; set; }
}
