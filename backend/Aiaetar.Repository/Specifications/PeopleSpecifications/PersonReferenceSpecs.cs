using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.PeopleSpecifications;

// The references to a person that have no database key, checked before the person is deleted.
public class DocumentsHeldBySpec(Guid personId) : BaseSpecification<Document>(d => d.HolderPersonId == personId);

public class UsersOfPersonSpec(Guid personId) : BaseSpecification<User>(u => u.PersonId == personId);
