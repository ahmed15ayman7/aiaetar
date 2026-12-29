using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Services.Authorization;

namespace Aiaetar.Services.Services.PortalService;

// The signed-in person of a facility, read from the account on every request. Every portal query takes its facility
// (and a head's department) from here, never from the request.
public sealed record PortalMember(Guid UserId, string Name, string? NameAr, string Email, Guid FacilityId, FacilityRole Role, Guid? DepartmentId, IReadOnlyList<string> Sections)
{
    public bool Manages => Role is FacilityRole.GeneralManager or FacilityRole.QualityManager;

    public bool Can(string section) => Sections.Contains(section);

    // Everyone but the managers sees their own department's findings only, whichever sections they were given. An empty
    // id (no department set) matches nothing.
    public Guid? OnlyDepartment => Manages ? null : DepartmentId ?? Guid.Empty;

    // An employee's training is their own: the trainee registered with the same email as the account.
    public string? OnlyTrainee => Role == FacilityRole.Employee ? Email.ToLowerInvariant() : null;
    public Guid? OnlyTraineesOf => OnlyTrainee is null ? OnlyDepartment : null;

    public FacilityActivity Did(string type, string? subject, DateTime at) => new()
    {
        FacilityId = FacilityId,
        ActorName = Name,
        ActorNameAr = NameAr,
        ActorRole = Role,
        Type = type,
        Subject = subject is { Length: > 200 } ? subject[..200] : subject,
        At = at,
    };
}

public interface IPortalAccess
{
    // Null unless the account belongs to an active facility and is itself active.
    Task<PortalMember?> FindAsync(Guid userId);
    Task<bool> IsFacilityAccountAsync(Guid userId);
}

public class PortalAccess([FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork) : IPortalAccess
{
    public async Task<PortalMember?> FindAsync(Guid userId) =>
        await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.PortalMember(userId)) is [var user]
            ? new PortalMember(user.Id, user.FullName, user.FullNameAr, user.Email!, user.FacilityId!.Value, user.FacilityRole!.Value, user.DepartmentId, PortalSections.Of(user))
            : null;

    public async Task<bool> IsFacilityAccountAsync(Guid userId) =>
        await unitOfWork.Repository<User, Guid>().CountWithSpecAsync(UserWithSpecs.Staff(userId)) == 0;
}
