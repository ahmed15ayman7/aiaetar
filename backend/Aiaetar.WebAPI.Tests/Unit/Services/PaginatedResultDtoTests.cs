using Aiaetar.Services.Helper;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class PaginatedResultDtoTests
{
    [Theory]
    [InlineData(0, 25, 0)]
    [InlineData(1, 25, 1)]
    [InlineData(25, 25, 1)]
    [InlineData(26, 25, 2)]
    [InlineData(200, 50, 4)]
    [InlineData(201, 50, 5)]
    public void Total_pages_follow_total_items_and_page_size(int totalItems, int pageSize, int expectedPages) =>
        new PaginatedResultDto<int>([], 1, pageSize, totalItems).TotalPages.Should().Be(expectedPages);
}
