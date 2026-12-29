using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.AssessmentSpecifications;

// The measurement of one assessment. An assessment in the recycle bin takes its measurement out of reach with it.
public class ReadinessMeasurementWithSpecs : BaseSpecification<ReadinessMeasurement>
{
    public ReadinessMeasurementWithSpecs(Guid assessmentId)
        : base(x => x.AssessmentId == assessmentId && x.Assessment!.DeletedAt == null)
    {
        AddInclude("Assessment.Facility.Holding");
        AddInclude(x => x.Answers);
        ApplySplitQuery();
    }
}
