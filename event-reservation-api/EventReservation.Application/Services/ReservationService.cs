using EventReservation.Application.DTOs;
using EventReservation.Application.Interfaces;
using EventReservation.Domain.Entities;
using EventReservation.Domain.Interfaces;

namespace EventReservation.Application.Services;

public class ReservationService(IReservationRepository reservationRepository, IEventRepository eventRepository) : IReservationService
{
    public async Task<ReservationDto> CreateReservationAsync(CreateReservationDto createReservationDto, CancellationToken cancellationToken = default)
    {
        Event? eventEntity = await eventRepository.GetByIdAsync(createReservationDto.EventId, cancellationToken) ?? throw new InvalidOperationException("Event not found");
        
        if (eventEntity.SeatsAvailable <= 0)
        {
            throw new InvalidOperationException("No seats available for this event");
        }

        Reservation reservation = new()
        {
            EventId = createReservationDto.EventId,
            UserName = createReservationDto.UserName,
            ReservedOn = DateTime.UtcNow
        };

        Reservation createdReservation = await reservationRepository.AddAsync(reservation, cancellationToken);
        
        // Update available seats
        eventEntity.SeatsAvailable--;
        await eventRepository.UpdateAsync(eventEntity, cancellationToken);

        return new(
            createdReservation.Id,
            createdReservation.EventId,
            createdReservation.UserName,
            createdReservation.ReservedOn
        );
    }
}
