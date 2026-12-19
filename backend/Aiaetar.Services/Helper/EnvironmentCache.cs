using Microsoft.Extensions.Caching.Distributed;

using Aiaetar.Data.Contexts;

namespace Aiaetar.Services.Helper;

// The cache the data services use: in the test environment every key gets a "test:" prefix, so a test programme
// never lands in (or is served from) the live entry of the same id, and a test write never clears a live one.
public sealed class EnvironmentCache(IDistributedCache inner, DataEnvironment environment) : IDistributedCache
{
    private string Key(string key) => environment.IsTest ? "test:" + key : key;

    public byte[]? Get(string key) => inner.Get(Key(key));
    public Task<byte[]?> GetAsync(string key, CancellationToken token = default) => inner.GetAsync(Key(key), token);
    public void Set(string key, byte[] value, DistributedCacheEntryOptions options) => inner.Set(Key(key), value, options);
    public Task SetAsync(string key, byte[] value, DistributedCacheEntryOptions options, CancellationToken token = default) =>
        inner.SetAsync(Key(key), value, options, token);
    public void Refresh(string key) => inner.Refresh(Key(key));
    public Task RefreshAsync(string key, CancellationToken token = default) => inner.RefreshAsync(Key(key), token);
    public void Remove(string key) => inner.Remove(Key(key));
    public Task RemoveAsync(string key, CancellationToken token = default) => inner.RemoveAsync(Key(key), token);
}
