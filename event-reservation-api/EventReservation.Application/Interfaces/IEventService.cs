using EventReservation.Application.DTOs;

namespace EventReservation.Application.Interfaces;

public interface IEventService
{
    Task<List<EventDto>> GetAllEventsAsync(CancellationToken cancellationToken = default);
    Task<PagedResultDto<EventDto>> GetEventsAsync(EventQueryDto query, CancellationToken cancellationToken = default);
    Task<EventDto> CreateEventAsync(CreateEventDto createEventDto, CancellationToken cancellationToken = default);
}
