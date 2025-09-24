using EventReservation.Domain.Entities;

namespace EventReservation.Domain.Interfaces;

public interface IReservationRepository
{
    Task<Reservation> AddAsync(Reservation reservation, CancellationToken cancellationToken = default);
    Task<List<Reservation>> GetByEventIdAsync(int eventId, CancellationToken cancellationToken = default);
}
