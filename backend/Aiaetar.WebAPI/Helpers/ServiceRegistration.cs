using System.Text.Json;

using Microsoft.AspNetCore.Authorization;

using Asp.Versioning;
using FluentValidation;

using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Repositories;
using Aiaetar.Services.BackgroundJobs;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuditService;
using Aiaetar.Services.Services.AuthService;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.GroupIssueService;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.DepartmentService;
using Aiaetar.Services.Services.DocumentService;
using Aiaetar.Services.Services.ContactMessageService;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.Services.Services.FacilityService;
using Aiaetar.Services.Services.IntegrationService;
using Aiaetar.Services.Services.IntegrationService.Webhooks;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Services.PeopleService;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.PromotionService;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.TokenService;
using Aiaetar.Services.Services.ExpenseService;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.LibraryService;
using Aiaetar.Services.Services.TeamService;
using Aiaetar.Services.Services.TrainerService;
using Aiaetar.Services.Services.PasskeyService;
using Aiaetar.Services.Services.RecycleBinService;
using Aiaetar.Services.Services.RegistrationService;
using Aiaetar.Services.Services.ReportService;
using Aiaetar.Services.Services.UserService;

namespace Aiaetar.WebAPI.Helpers;

public static class ServiceRegistration
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        // Data access
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped(typeof(IGenericRepository<,>), typeof(GenericRepository<,>));

        services.AddSingleton(TimeProvider.System);

        // Identity and access
        services.AddSingleton<ITokenService, TokenService>();
        services.AddScoped<IPermissionService, PermissionService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();

        services.AddScoped<IStepUpService, StepUpService>();

        // People registry
        services.AddScoped<IPeopleService, PeopleService>();
        services.AddScoped<IFacilityService, FacilityService>();
        services.AddScoped<IReportLogos, ReportLogos>();
        services.AddScoped<IPortalAccess, PortalAccess>();
        services.AddScoped<IFacilityAccountService, FacilityAccountService>();
        services.AddScoped<IFacilityRequestService, FacilityRequestService>();
        services.AddScoped<IPortalOverviewService, PortalOverviewService>();
        services.AddScoped<IPortalFindingService, PortalFindingService>();
        services.AddScoped<IPortalWorkService, PortalWorkService>();
        services.AddScoped<IBadgeService, BadgeService>();
        services.AddScoped<IAssessmentService, AssessmentService>();
        services.AddScoped<IFindingService, FindingService>();
        services.AddScoped<IMeasurementService, MeasurementService>();
        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<IDocumentService, DocumentService>();
        services.AddScoped<IMagazineService, MagazineService>();
        services.AddScoped<IMagazineSubmissionService, MagazineSubmissionService>();
        services.AddScoped<IContactMessageService, ContactMessageService>();
        services.AddScoped<IRegistrationService, RegistrationService>();

        // Programs, cohorts, enrollments and payments
        services.AddScoped<IProgramService, ProgramService>();
        services.AddScoped<ICohortService, CohortService>();
        services.AddScoped<IEnrollmentService, EnrollmentService>();

        // The test environment's "activate in real data"
        services.AddScoped<IPromotionService, PromotionService>();

        // Certificates
        services.AddScoped<ICertificateService, CertificateService>();
        services.AddScoped<IDelegationService, DelegationService>();
        services.AddScoped<IBulkIssueService, BulkIssueService>();
        services.AddScoped<IGroupIssueService, GroupIssueService>();
        services.AddHostedService<BulkIssueProcessingJob>();
        services.AddHostedService<WebhookDispatchJob>();

        // The institute's own settings (one row) and the environment values it falls back to
        services.AddScoped<ISystemSettingsService, SystemSettingsService>();
        services.AddScoped<IntegrationService>();
        services.AddScoped<IIntegrationService>(sp => sp.GetRequiredService<IntegrationService>());
        // The key authenticator is the same object as the service, so a key's LastUsedAt write happens once per request.
        services.AddScoped<IApiKeyAuthenticator>(sp => sp.GetRequiredService<IntegrationService>());
        services.AddScoped<IWebhookOutbox, WebhookOutbox>();
        services.AddScoped<IIntegrationAdapter, HttpWebhookAdapter>();
        services.AddScoped<IWebhookDispatchService, WebhookDispatchService>();
        // One long-lived client for every delivery: a partner endpoint that hangs must not hold the dispatch pass, so
        // fifteen seconds and it is a failed attempt.
        services.AddSingleton(_ => new HttpClient { Timeout = TimeSpan.FromSeconds(15) });

        // Expenses and the library (R1b): new tables, merged behind the demo flag until the migration is applied
        services.AddScoped<IExpenseService, ExpenseService>();
        services.AddScoped<ILibraryService, LibraryService>();
        services.AddScoped<ITrainerService, TrainerService>();
        services.AddScoped<ITeamService, TeamService>();
        services.AddScoped<IKnowledgeService, KnowledgeService>();

        // The assistants and their language model (OpenAI, plain HTTP). OpenAiChatModel sets a limit per kind of call.
        services.AddHttpClient<IChatModel, OpenAiChatModel>(c => c.Timeout = Timeout.InfiniteTimeSpan);
        services.AddScoped<ChatRunner>();
        services.AddScoped<AssistantToolbox>();
        services.AddScoped<StaffToolbox>();
        services.AddScoped<IAssistantService, AssistantService>();

        // Facilities' operating manuals: read in the background, then answered from
        services.AddSingleton<IManualPdfReader, PopplerPdfReader>();
        services.AddScoped<IManualService, ManualService>();
        services.AddScoped<IManualReadingService, ManualReadingService>();
        services.AddHostedService<ManualReadingJob>();
        services.AddScoped<IRecycleBinService, RecycleBinService>();
        services.AddScoped<IPasskeyService, PasskeyService>();

        // Reports: figures counted from the registers
        services.AddScoped<IReportService, ReportService>();

        // Audit trail (reading; writing is AuditInterceptor)
        services.AddScoped<IAuditService, AuditService>();

        // Validation: every validator in Aiaetar.Services, run by FluentValidationFilter on each action.
        // Mapping is explicit in each service (no AutoMapper — see docs/backend/scaffold-plan.md).
        // Error keys match the JSON field names clients send (camelCase), e.g. "email", "grants[0]".
        ValidatorOptions.Global.PropertyNameResolver = (_, member, _) =>
            member is null ? null : JsonNamingPolicy.CamelCase.ConvertName(member.Name);
        services.AddValidatorsFromAssemblyContaining<SharedResource>();
        services.AddScoped<FluentValidationFilter>();
        services.Configure<Microsoft.AspNetCore.Mvc.MvcOptions>(o => o.Filters.AddService<FluentValidationFilter>());

        // API versioning: /api/v1/...
        services
            .AddApiVersioning(options =>
            {
                options.DefaultApiVersion = new ApiVersion(1, 0);
                options.AssumeDefaultVersionWhenUnspecified = false;
                options.ReportApiVersions = true;
                options.ApiVersionReader = new UrlSegmentApiVersionReader();
            })
            .AddMvc()
            .AddApiExplorer(options =>
            {
                options.GroupNameFormat = "'v'VVV";
                options.SubstituteApiVersionInUrl = true;
            });

        // Authorization: secure by default. Every endpoint needs an authenticated caller unless it is
        // explicitly marked [AllowAnonymous] with a comment saying why it is public (feature prompt Rule 6).
        // One policy per permission (certificates.approve, payments.confirm, ...) is added in AddIdentityService.
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }
}
