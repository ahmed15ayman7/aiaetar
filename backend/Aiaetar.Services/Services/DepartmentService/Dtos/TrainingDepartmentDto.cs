namespace Aiaetar.Services.Services.DepartmentService.Dtos;

public class TrainingDepartmentDto
{
    // People registered in a cohort that is running today.
    public int ActiveTrainees { get; set; }
    public int RunningCohorts { get; set; }
    public int CertificatesThisYear { get; set; }

    // Of this year's finished cohorts: paid trainees, and those who completed. The rate is one over the other.
    public int FinishedTrainees { get; set; }
    public int CompletedTrainees { get; set; }

    public int PendingTransfers { get; set; }

    // Registrations per month (index 0 is January).
    public required int[] RegisteredThisYear { get; set; }
    public required int[] RegisteredLastYear { get; set; }

    // The last 90 days' registrations, followed step by step.
    public required TraineeJourneyDto Journey { get; set; }

    // Cohorts that are open or running and have a seat limit, nearest start first.
    public required IReadOnlyList<CohortSeatsDto> Cohorts { get; set; }

    public required IReadOnlyList<ProgramCertificatesDto> Programs { get; set; }
    public required IReadOnlyList<UpcomingDto> Upcoming { get; set; }
    public required IReadOnlyList<TrainingTaskDto> Tasks { get; set; }
}

public class TraineeJourneyDto
{
    public int Registered { get; set; }
    public int Paid { get; set; }
    public int Completed { get; set; }
    public int Certified { get; set; }
}

public class CohortSeatsDto
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Program { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public int Seats { get; set; }
    public int Capacity { get; set; }
}

public class ProgramCertificatesDto
{
    public Guid ProgramId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int Certificates { get; set; }
}

public class TrainingTaskDto
{
    // ConfirmTransfer or IssueCertificate.
    public string Kind { get; set; } = string.Empty;
    public string PersonName { get; set; } = string.Empty;
    public string Program { get; set; } = string.Empty;
    public Guid CohortId { get; set; }
    public Guid EnrollmentId { get; set; }
    public DateTime Since { get; set; }
}
