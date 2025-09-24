namespace EventReservation.Application.DTOs;

public record ReservationDto(
    int Id,
    int EventId,
    string UserName,
    DateTime ReservedOn
);
