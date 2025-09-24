namespace EventReservation.Application.DTOs;

public record CreateEventDto(
    string Title,
    DateOnly StartDate,
    decimal Price,
    int SeatsAvailable
);
