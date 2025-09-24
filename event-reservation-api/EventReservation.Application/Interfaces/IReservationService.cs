using EventReservation.Application.DTOs;

namespace EventReservation.Application.Interfaces;

public interface IReservationService
{
    Task<ReservationDto> CreateReservationAsync(CreateReservationDto createReservationDto, CancellationToken cancellationToken = default);
}
