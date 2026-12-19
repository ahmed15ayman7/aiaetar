namespace Aiaetar.Services.Services.PromotionService.Dtos;

// How many records were written to the live database: the one asked for, plus what it needed (a cohort's programme
// and trainers when live didn't have them yet).
public class PromotionResultDto
{
    public int Records { get; set; }
}
