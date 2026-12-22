using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.DepartmentService.Dtos;

namespace Aiaetar.Services.Services.DepartmentService;

public interface IDepartmentService
{
    Task<ServiceResult<QualityDepartmentDto>> GetQualityAsync();
    Task<ServiceResult<TrainingDepartmentDto>> GetTrainingAsync();
}
