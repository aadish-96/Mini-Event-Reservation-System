using EventReservation.Application.DTOs;
using EventReservation.Application.Interfaces;
using EventReservation.API.Attributes;
using Microsoft.AspNetCore.Mvc;

namespace EventReservation.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReservationsController(IReservationService reservationService) : ControllerBase
{
    [HttpPost]
    [RouteAccess("/reservations")]
    public async Task<ActionResult<ReservationDto>> Create([FromBody] CreateReservationDto createReservationDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            ReservationDto reservation = await reservationService.CreateReservationAsync(createReservationDto, cancellationToken);
            return Ok(reservation);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}
