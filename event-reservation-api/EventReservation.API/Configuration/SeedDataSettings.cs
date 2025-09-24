namespace EventReservation.API.Configuration;

public class SeedDataSettings
{
    public const string SectionName = "SeedData";
    
    public bool EnableSeedData { get; set; } = true;
    public List<SeedEvent> Events { get; set; } = [];
}

public class SeedEvent
{
    public string Title { get; set; } = string.Empty;
    public int DaysFromNow { get; set; } = 7;
    public decimal Price { get; set; } = 0;
    public int SeatsAvailable { get; set; } = 0;
}
