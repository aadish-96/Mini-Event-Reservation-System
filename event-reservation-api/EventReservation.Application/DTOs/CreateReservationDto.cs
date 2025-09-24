namespace EventReservation.Application.DTOs;

public record CreateReservationDto(
    int EventId,
    string UserName
);
