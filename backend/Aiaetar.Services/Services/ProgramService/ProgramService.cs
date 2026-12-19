using System.Text.Json;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.ProgramService;

public class ProgramService(
    IUnitOfWork unitOfWork,
    [FromKeyedServices(DataEnvironment.DataCache)] IDistributedCache cache,
    IFileService files,
    IOptions<UrlSettings> urls,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<ProgramService> logger) : IProgramService
{
    // The public catalog is read on every site visit and changes when staff edit a program or cohort.
    private static readonly DistributedCacheEntryOptions PublicCacheOptions = new()
    {
        AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15),
    };

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    // A picture for the catalogue: JPEG or PNG only (the shared upload also takes PDFs). Its public URL is what the
    // programme's ImagePath holds, so the website shows it like any other image.
    public async Task<ServiceResult<ProgramImageDto>> UploadImageAsync(Stream content, string? originalName, Guid uploadedById)
    {
        logger.LogInformation("User {UserId} uploading a programme image", uploadedById);
        var staged = await files.StageUploadAsync(FileBucket.Programs, content, originalName, uploadedById);
        if (!staged.Success)
            return staged.AsFailure<ProgramImageDto>();
        if (!staged.Data!.ContentType.StartsWith("image/", StringComparison.Ordinal))
        {
            logger.LogWarning("Programme image refused: {ContentType} is not a picture", staged.Data.ContentType);
            return ServiceResult<ProgramImageDto>.Fail(localizer["Programs.ImageNotPicture"], "Programs.ImageNotPicture", 415);
        }

        await unitOfWork.SaveChangesAsync();
        var id = staged.Data.Id;
        return ServiceResult<ProgramImageDto>.Created(
            new ProgramImageDto { Id = id, Url = $"{urls.Value.Api.TrimEnd('/')}/api/v1/public/programs/images/{id}" },
            localizer["Files.Uploaded"]);
    }

    // Public only once a published programme shows it, and only from the programmes' bucket: a draft's picture is seen
    // in the dashboard through the signed-in file route, and every other bucket keeps its own read rule.
    public async Task<FileDownload?> OpenPublicImageAsync(Guid fileId)
    {
        if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is not { Bucket: FileBucket.Programs }
            || await unitOfWork.Repository<TrainingProgram, Guid>().CountWithSpecAsync(ProgramWithSpecs.PublishedWithImage($"/public/programs/images/{fileId}")) == 0)
        {
            logger.LogWarning("Refused a public read of programme image {FileId}", fileId);
            return null;
        }
        return await files.OpenTrustedAsync(fileId);
    }

    // One key per language, because the cached DTOs are already resolved to it.
    public static string PublicCatalogKey(string language) => $"aiaetar:programs:public-catalog:{language}";

    public static async Task InvalidatePublicCatalogAsync(IDistributedCache cache)
    {
        await cache.RemoveAsync(PublicCatalogKey("ar"));
        await cache.RemoveAsync(PublicCatalogKey("en"));
    }

    public async Task<ServiceResult<PaginatedResultDto<ProgramProfileDto>>> GetAllAsync(ProgramQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new ProgramWithSpecs(
            query.Search,
            query.Category is null ? null : Enum.Parse<ProgramCategory>(query.Category, true),
            query.Status is null ? null : Enum.Parse<ProgramStatus>(query.Status, true),
            paging);
        var repo = unitOfWork.Repository<TrainingProgram, Guid>();
        var items = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);

        return ServiceResult<PaginatedResultDto<ProgramProfileDto>>.Ok(new PaginatedResultDto<ProgramProfileDto>(
            items.Select(p => p.ToProfileDto()).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<ProgramDetailsDto>> GetDetailsAsync(Guid id)
    {
        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(id));
        return program is null ? NotFound(id) : ServiceResult<ProgramDetailsDto>.Ok(program.ToDetailsDto());
    }

    public async Task<ServiceResult<ProgramDetailsDto>> CreateAsync(CreateProgramDto dto)
    {
        logger.LogInformation("Creating program {Code}", dto.Code);
        var code = dto.Code.Trim().ToUpperInvariant();
        if (await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(ProgramWithSpecs.ByCode(code)) is not null)
            return CodeTaken(code);

        var program = new TrainingProgram { Code = code, Title = string.Empty, CreatedAt = Now };
        Apply(program, dto);
        await unitOfWork.Repository<TrainingProgram, Guid>().AddAsync(program);
        await unitOfWork.SaveChangesAsync();
        await InvalidatePublicCatalogAsync(cache);

        return ServiceResult<ProgramDetailsDto>.Created(program.ToDetailsDto(), localizer["Programs.Created"]);
    }

    public async Task<ServiceResult<ProgramDetailsDto>> UpdateAsync(Guid id, UpdateProgramDto dto)
    {
        logger.LogInformation("Updating program {ProgramId}", id);
        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(id));
        if (program is null)
            return NotFound(id);

        var code = dto.Code.Trim().ToUpperInvariant();
        if (code != program.Code)
        {
            // Cohort codes are built from the program code, so it's fixed once a cohort exists.
            var cohorts = await unitOfWork.Repository<Cohort, Guid>().CountWithSpecAsync(CohortWithSpecs.ForProgram(id));
            if (cohorts > 0)
                return ServiceResult<ProgramDetailsDto>.Conflict(localizer["Programs.CodeLocked"], "Programs.CodeLocked");
            if (await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(ProgramWithSpecs.ByCode(code)) is not null)
                return CodeTaken(code);
            program.Code = code;
        }

        Apply(program, dto);
        await unitOfWork.SaveChangesAsync();
        await InvalidatePublicCatalogAsync(cache);
        return ServiceResult<ProgramDetailsDto>.Ok(program.ToDetailsDto(), localizer["Programs.Updated"]);
    }

    public async Task<ServiceResult<ProgramDetailsDto>> ReplaceModulesAsync(Guid id, UpdateProgramModulesDto dto)
    {
        logger.LogInformation("Replacing the modules of program {ProgramId}", id);
        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(id));
        if (program is null)
            return NotFound(id);

        var now = Now;
        var repo = unitOfWork.Repository<ProgramModule, Guid>();
        foreach (var existing in program.Modules.ToList())
            repo.Delete(existing);

        // Delete and insert in one SaveChanges would trip the unique (ProgramId, Order) index mid-batch,
        // so the two steps run in one transaction (Architecture rule 7).
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            await unitOfWork.SaveChangesAsync();
            await repo.AddRangeAsync(dto.Modules.Select((m, i) => new ProgramModule
            {
                ProgramId = id,
                Order = i + 1,
                Title = m.Title.Trim(),
                TitleAr = m.TitleAr?.Trim(),
                Hours = m.Hours,
                Objectives = m.Objectives?.Trim(),
                ObjectivesAr = m.ObjectivesAr?.Trim(),
                CreatedAt = now,
                UpdatedAt = now,
            }).ToList());
            program.UpdatedAt = now;
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        await InvalidatePublicCatalogAsync(cache);
        var reloaded = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(id));
        return ServiceResult<ProgramDetailsDto>.Ok(reloaded!.ToDetailsDto(), localizer["Programs.Updated"]);
    }

    public async Task<ServiceResult<IReadOnlyList<PublicProgramDto>>> GetPublishedAsync()
    {
        var key = PublicCatalogKey(LocalizedText.IsArabic ? "ar" : "en");
        var cached = await cache.GetStringAsync(key);
        if (cached is not null)
            return ServiceResult<IReadOnlyList<PublicProgramDto>>.Ok(JsonSerializer.Deserialize<List<PublicProgramDto>>(cached)!);

        // Three queries for the whole catalog, whatever its size: programs, their open cohorts, seat counts.
        var programs = await unitOfWork.Repository<TrainingProgram, Guid>().ListAllWithSpecAsync(ProgramWithSpecs.PublishedWithModules());
        var catalog = await ToPublicAsync(programs);

        await cache.SetStringAsync(key, JsonSerializer.Serialize(catalog), PublicCacheOptions);
        return ServiceResult<IReadOnlyList<PublicProgramDto>>.Ok(catalog);
    }

    public async Task<ServiceResult<PublicProgramDto>> GetPublishedByCodeAsync(string code)
    {
        var program = await unitOfWork.Repository<TrainingProgram, Guid>()
            .GetByIdWithSpecAsync(ProgramWithSpecs.PublishedByCode(code.Trim().ToUpperInvariant()));
        return program is null
            ? ServiceResult<PublicProgramDto>.NotFound(localizer["Programs.NotFound"], "Programs.NotFound")
            : ServiceResult<PublicProgramDto>.Ok((await ToPublicAsync([program]))[0]);
    }

    private async Task<List<PublicProgramDto>> ToPublicAsync(IReadOnlyList<TrainingProgram> programs)
    {
        if (programs.Count == 0)
            return [];

        var today = DateOnly.FromDateTime(Now);
        var cohorts = await unitOfWork.Repository<Cohort, Guid>()
            .ListAllWithSpecAsync(CohortWithSpecs.OpenForRegistration(programs.Select(p => p.Id).ToList(), today));
        var counts = await EnrollmentCountsAsync(cohorts.Select(c => c.Id).ToList());
        var cohortsByProgram = cohorts.ToLookup(c => c.ProgramId);

        return programs.Select(program => new PublicProgramDto
        {
            Code = program.Code,
            Title = LocalizedText.Pick(program.Title, program.TitleAr),
            Description = program.Description is null ? null : LocalizedText.Pick(program.Description, program.DescriptionAr),
            Category = program.Category.ToString(),
            Hours = program.Hours,
            ValidityMonths = program.ValidityMonths,
            Fee = program.Fee,
            SiteCategory = program.SiteCategoryForSite().ToString(),
            Delivery = (program.Delivery ?? ProgramDelivery.Onsite).ToString(),
            Level = program.Level?.ToString(),
            ImagePath = program.ImagePath,
            Modules = program.Modules.OrderBy(m => m.Order).Select(m => new PublicModuleDto
            {
                Title = LocalizedText.Pick(m.Title, m.TitleAr),
                Hours = m.Hours,
                Objectives = m.Objectives is null ? null : LocalizedText.Pick(m.Objectives, m.ObjectivesAr),
            }).ToList(),
            OpenCohorts = cohortsByProgram[program.Id].Select(c => new PublicCohortDto
            {
                Code = c.Code,
                StartDate = c.StartDate,
                EndDate = c.EndDate,
                Location = c.Location is null ? null : LocalizedText.Pick(c.Location, c.LocationAr),
                Fee = c.Fee ?? program.Fee,
                SeatsLeft = c.Capacity is { } capacity ? Math.Max(0, capacity - counts.GetValueOrDefault(c.Id)) : null,
            }).ToList(),
        }).ToList();
    }

    private async Task<Dictionary<Guid, int>> EnrollmentCountsAsync(IReadOnlyCollection<Guid> cohortIds) =>
        cohortIds.Count == 0
            ? []
            : (await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ForCohorts(cohortIds)))
                .GroupBy(e => e.CohortId).ToDictionary(g => g.Key, g => g.Count());

    private void Apply(TrainingProgram program, ProgramFieldsDto dto)
    {
        program.Title = dto.Title.Trim();
        program.TitleAr = dto.TitleAr?.Trim();
        program.Description = dto.Description?.Trim();
        program.DescriptionAr = dto.DescriptionAr?.Trim();
        program.Category = Enum.Parse<ProgramCategory>(dto.Category, true);
        program.Status = Enum.Parse<ProgramStatus>(dto.Status, true);
        program.Hours = dto.Hours;
        program.ValidityMonths = dto.ValidityMonths;
        program.Fee = dto.Fee;
        program.Delivery = dto.Delivery is null ? null : Enum.Parse<ProgramDelivery>(dto.Delivery, true);
        program.Level = dto.Level is null ? null : Enum.Parse<ProgramLevel>(dto.Level, true);
        program.SiteCategory = dto.SiteCategory is null ? null : Enum.Parse<ProgramSiteCategory>(dto.SiteCategory, true);
        program.ImagePath = dto.ImagePath?.Trim();
        program.UpdatedAt = Now;
    }

    private ServiceResult<ProgramDetailsDto> CodeTaken(string code)
    {
        logger.LogWarning("Program code {Code} already exists", code);
        return ServiceResult<ProgramDetailsDto>.Conflict(localizer["Programs.CodeExists"], "Programs.CodeExists");
    }

    private ServiceResult<ProgramDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Program {ProgramId} not found", id);
        return ServiceResult<ProgramDetailsDto>.NotFound(localizer["Programs.NotFound"], "Programs.NotFound");
    }

    // A program with cohorts is refused by their Restrict key; its modules go with it.
    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var result = await unitOfWork.DeleteAsync(await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdAsync(id), "Programs.NotFound", localizer);
        if (result.Success)
            await InvalidatePublicCatalogAsync(cache);
        return result;
    }
}
