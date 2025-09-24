namespace EventReservation.Domain.Entities;

public class Event
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public decimal Price { get; set; }
    public int SeatsAvailable { get; set; }
    
    // Navigation property
    public ICollection<Reservation> Reservations { get; set; } = [];
}
