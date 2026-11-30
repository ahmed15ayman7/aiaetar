using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdatePersonDtoValidator(IStringLocalizer<SharedResource> localizer, TimeProvider timeProvider)
    : PersonFieldsValidator<UpdatePersonDto>(localizer, timeProvider);
