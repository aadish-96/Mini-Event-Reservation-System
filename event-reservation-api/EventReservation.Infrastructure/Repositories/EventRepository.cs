using EventReservation.Domain.Entities;
using EventReservation.Domain.Interfaces;
using EventReservation.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace EventReservation.Infrastructure.Repositories;

public class EventRepository(EventReservationDbContext context) : IEventRepository
{
    public async Task<List<Event>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            return await context.Events
                .AsNoTracking()
                .OrderBy(e => e.StartDate)
                .ToListAsync(cancellationToken);
        }
        catch (OperationCanceledException)
        {
            // Return empty list instead of throwing
            return [];
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException($"Error retrieving all events: {ex.Message}", ex);
        }
    }

    public async Task<(List<Event> Events, int TotalCount)> GetEventsAsync(int page, int pageSize, string? searchTerm, CancellationToken cancellationToken = default)
    {
        try
        {
            IQueryable<Event> query = context.Events.AsNoTracking();

            // Apply search filter
            if (!string.IsNullOrWhiteSpace(searchTerm))
                query = query.Where(e => EF.Functions.ILike(e.Title, $"%{searchTerm}%"));

            // Get total count with timeout handling
            int totalCount = await query.CountAsync(cancellationToken);

            // Apply pagination and ordering
            List<Event> events = await query.OrderBy(e => e.StartDate).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);

            return (events, totalCount);
        }
        catch (OperationCanceledException)
        {
            // Log the cancellation (you can add logging here if needed)
            // Return empty result instead of throwing
            return (new List<Event>(), 0);
        }
        catch (Exception ex)
        {
            // Log the exception (you can add logging here if needed)
            // Re-throw with more context
            throw new InvalidOperationException($"Error retrieving events: {ex.Message}", ex);
        }
    }

    public async Task<Event?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        try
        {
            return await context.Events.FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            // Return null instead of throwing
            return null;
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException($"Error retrieving event with ID {id}: {ex.Message}", ex);
        }
    }

    public async Task<Event> AddAsync(Event eventEntity, CancellationToken cancellationToken = default)
    {
        context.Events.Add(eventEntity);
        await context.SaveChangesAsync(cancellationToken);
        return eventEntity;
    }

    public async Task UpdateAsync(Event eventEntity, CancellationToken cancellationToken = default)
    {
        context.Events.Update(eventEntity);
        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        // FindAsync takes an object[] for key values; pass the id correctly
        Event? eventEntity = await context.Events.FindAsync([id], cancellationToken);

        if (eventEntity is not null)
        {
            context.Events.Remove(eventEntity);
            await context.SaveChangesAsync(cancellationToken);
        }
    }
}
