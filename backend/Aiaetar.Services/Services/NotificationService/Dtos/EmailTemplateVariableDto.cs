namespace Aiaetar.Services.Services.NotificationService.Dtos;

// One {variable} the template may use, with a label for the editor.
public class EmailTemplateVariableDto
{
    public required string Name { get; set; }
    public required string Label { get; set; }
}
