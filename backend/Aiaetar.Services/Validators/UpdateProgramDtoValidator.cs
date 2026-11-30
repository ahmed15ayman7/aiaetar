using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateProgramDtoValidator(IStringLocalizer<SharedResource> localizer) : ProgramFieldsValidator<UpdateProgramDto>(localizer);
