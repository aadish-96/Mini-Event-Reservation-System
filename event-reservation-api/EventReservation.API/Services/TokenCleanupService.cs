using System.Collections.Concurrent;

namespace EventReservation.API.Services;

public class TokenCleanupService(ILogger<TokenCleanupService> logger) : BackgroundService
{
    private static readonly ConcurrentDictionary<string, DateTime> _blacklistedTokens = new();
    private readonly TimeSpan _cleanupInterval = TimeSpan.FromHours(1); // Cleanup every hour

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                CleanupExpiredTokens();
                await Task.Delay(_cleanupInterval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                // Expected when cancellation is requested
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error occurred during token cleanup");
                await Task.Delay(TimeSpan.FromMinutes(5), stoppingToken); // Wait 5 minutes before retrying
            }
        }
    }

    private void CleanupExpiredTokens()
    {
        List<string> expiredTokens = [.. _blacklistedTokens
            .Where(kvp => DateTime.UtcNow > kvp.Value)
            .Select(kvp => kvp.Key)];

        foreach (string? token in expiredTokens)
        {
            _blacklistedTokens.TryRemove(token, out _);
        }

        if (expiredTokens.Count > 0)
        {
            logger.LogInformation("Cleaned up {Count} expired tokens from blacklist", expiredTokens.Count);
        }
    }

    public static void AddToBlacklist(string token, DateTime expiryTime) => _blacklistedTokens.TryAdd(token, expiryTime);

    public static bool IsTokenBlacklisted(string token)
    {
        if (_blacklistedTokens.TryGetValue(token, out DateTime expiryTime))
        {
            // Remove expired tokens from blacklist
            if (DateTime.UtcNow > expiryTime)
            {
                _blacklistedTokens.TryRemove(token, out _);
                return false;
            }
            return true;
        }
        return false;
    }
}
