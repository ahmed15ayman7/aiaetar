using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.RegistrationSpecifications;

// Another program's page at this address, deleted programs included.
public class RegistrationSlugTaken(string slug, Guid programId)
    : BaseSpecification<RegistrationPage>(x => x.Slug == slug && x.ProgramId != programId);
