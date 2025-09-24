using EventReservation.Application.DTOs;
using EventReservation.Application.Interfaces;
using EventReservation.API.Attributes;
using Microsoft.AspNetCore.Mvc;

namespace EventReservation.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController(IEventService eventService) : ControllerBase
{
    [HttpGet]
    [RouteAccess("/events")]
    public async Task<ActionResult<PagedResultDto<EventDto>>> GetAll([FromQuery] EventQueryDto query, CancellationToken cancellationToken = default)
    {
        PagedResultDto<EventDto> result = await eventService.GetEventsAsync(query, cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [RouteAccess("/add-event")]
    public async Task<ActionResult<EventDto>> Create([FromBody] CreateEventDto createEventDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        EventDto createdEvent = await eventService.CreateEventAsync(createEventDto, cancellationToken);
        return CreatedAtAction(nameof(GetAll), new { id = createdEvent.Id }, createdEvent);
    }
}
