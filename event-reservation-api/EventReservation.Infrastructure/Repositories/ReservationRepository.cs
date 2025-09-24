using EventReservation.Domain.Entities;
using EventReservation.Domain.Interfaces;
using EventReservation.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace EventReservation.Infrastructure.Repositories;

public class ReservationRepository(EventReservationDbContext context) : IReservationRepository
{
    public async Task<Reservation> AddAsync(Reservation reservation, CancellationToken cancellationToken = default)
    {
        context.Reservations.Add(reservation);
        await context.SaveChangesAsync(cancellationToken);
        return reservation;
    }

    public async Task<List<Reservation>> GetByEventIdAsync(int eventId, CancellationToken cancellationToken = default) => await context.Reservations
            .Where(r => r.EventId == eventId)
            .AsNoTracking()
            .ToListAsync(cancellationToken);
}
