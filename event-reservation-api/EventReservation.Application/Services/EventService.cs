using EventReservation.Application.DTOs;
using EventReservation.Application.Interfaces;
using EventReservation.Domain.Entities;
using EventReservation.Domain.Interfaces;

namespace EventReservation.Application.Services;

public class EventService(IEventRepository eventRepository) : IEventService
{
    public async Task<List<EventDto>> GetAllEventsAsync(CancellationToken cancellationToken = default)
    {
        List<Event> events = await eventRepository.GetAllAsync(cancellationToken);
        return [.. events.Select(e => new EventDto(
            e.Id,
            e.Title,
            e.StartDate,
            e.Price,
            e.SeatsAvailable
        ))];
    }

    public async Task<PagedResultDto<EventDto>> GetEventsAsync(EventQueryDto query, CancellationToken cancellationToken = default)
    {
        (List<Event> events, int totalCount) = await eventRepository.GetEventsAsync(
            query.Page,
            query.PageSize,
            query.SearchTerm,
            cancellationToken);

        List<EventDto> eventDtos = [.. events.Select(e => new EventDto(
            e.Id,
            e.Title,
            e.StartDate,
            e.Price,
            e.SeatsAvailable
        ))];

        return new()
        {
            Items = eventDtos,
            TotalCount = totalCount,
            Page = query.Page,
            PageSize = query.PageSize
        };
    }

    public async Task<EventDto> CreateEventAsync(CreateEventDto createEventDto, CancellationToken cancellationToken = default)
    {
        Event eventEntity = new()
        {
            Title = createEventDto.Title,
            StartDate = createEventDto.StartDate,
            Price = createEventDto.Price,
            SeatsAvailable = createEventDto.SeatsAvailable
        };

        Event createdEvent = await eventRepository.AddAsync(eventEntity, cancellationToken);

        return new(
            createdEvent.Id,
            createdEvent.Title,
            createdEvent.StartDate,
            createdEvent.Price,
            createdEvent.SeatsAvailable
        );
    }
}
