namespace EventReservation.Domain.Entities;

public class Reservation
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime ReservedOn { get; set; }
    
    // Navigation property
    public Event Event { get; set; } = null!;
}
