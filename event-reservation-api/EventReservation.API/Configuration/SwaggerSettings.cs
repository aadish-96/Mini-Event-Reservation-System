namespace EventReservation.API.Configuration;

public class SwaggerSettings
{
    public const string SectionName = "Swagger";
    
    public bool EnableSwagger { get; set; } = true;
    public string Title { get; set; } = "Event Reservation API";
    public string Version { get; set; } = "v1";
    public string Description { get; set; } = "API for Event Reservation System";
    public string RoutePrefix { get; set; } = string.Empty;
    public string Endpoint { get; set; } = "/swagger/v1/swagger.json";
}
