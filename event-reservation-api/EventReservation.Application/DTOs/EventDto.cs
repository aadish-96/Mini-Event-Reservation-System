namespace EventReservation.Application.DTOs;

public record EventDto(
    int Id,
    string Title,
    DateOnly StartDate,
    decimal Price,
    int SeatsAvailable
);
