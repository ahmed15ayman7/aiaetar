using Aiaetar.Services.Services.NotificationService;

namespace Aiaetar.WebAPI.Tests.Common;

// Stands in for the mail server: keeps every message it was handed, or refuses while FailWith is set.
public sealed class FakeEmailSender : IEmailSender
{
    private readonly List<OutgoingEmail> _sent = [];

    public string? FailWith { get; set; }

    public IReadOnlyList<OutgoingEmail> Sent
    {
        get
        {
            lock (_sent)
                return _sent.ToList();
        }
    }

    public Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default)
    {
        if (FailWith is not null)
            throw new InvalidOperationException(FailWith);
        lock (_sent)
            _sent.Add(email);
        return Task.CompletedTask;
    }

    public OutgoingEmail Last(string toAddress) => Sent.Last(e => e.ToAddress == toAddress);
}
