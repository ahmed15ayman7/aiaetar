using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.DocumentService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.DocumentService;

public interface IDocumentService
{
    Task<ServiceResult<PaginatedResultDto<DocumentProfileDto>>> GetAllAsync(DocumentQueryDto query);
    Task<ServiceResult<DocumentDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<DocumentDetailsDto>> CreateAsync(Guid callerId, CreateDocumentDto dto);
    Task<ServiceResult<DocumentDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateDocumentDto dto);
    Task<ServiceResult<DocumentDetailsDto>> SubmitAsync(Guid callerId, Guid id);
    Task<ServiceResult<DocumentDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveDocumentDto dto);
    Task<ServiceResult<DocumentDetailsDto>> WithdrawAsync(Guid callerId, Guid id, WithdrawDocumentDto dto);
    Task<ServiceResult<PublicDocumentDto>> VerifyAsync(string code);
    Task<ServiceResult<FileDownload>> GetPublicFileAsync(string code, bool arabic);
    Task<ServiceResult> DeleteAsync(Guid id);
}
