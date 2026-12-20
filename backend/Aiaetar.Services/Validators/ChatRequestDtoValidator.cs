using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Validators;

// A public endpoint that spends money per call: the conversation is short, each message is short, and only the
// visitor and the assistant speak in it (a "system" turn from the browser would rewrite the rules).
public class ChatRequestDtoValidator : AbstractValidator<ChatRequestDto>
{
    public const int MaxMessages = 12;
    public const int MaxLength = 1000;

    public ChatRequestDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Messages).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(m => m.Count <= MaxMessages).WithMessage(localizer["Validation.MaxLength", MaxMessages])
            .Must(m => m.Count == 0 || m[^1].Role == "user").WithMessage(localizer["Validation.UnknownValue"]);
        RuleForEach(x => x.Messages).ChildRules(m =>
        {
            m.RuleFor(x => x.Role).Must(r => r is "user" or "assistant").WithMessage(localizer["Validation.UnknownValue"]);
            m.RuleFor(x => x.Content).NotEmpty().WithMessage(localizer["Validation.Required"])
                .MaximumLength(MaxLength).WithMessage(localizer["Validation.MaxLength", MaxLength]);
        });
    }
}
