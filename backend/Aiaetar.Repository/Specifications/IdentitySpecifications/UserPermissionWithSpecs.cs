using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.IdentitySpecifications;

public class UserPermissionWithSpecs : BaseSpecification<UserPermission>
{
    public UserPermissionWithSpecs(Guid userId)
        : base(x => x.UserId == userId)
    {
    }
}
