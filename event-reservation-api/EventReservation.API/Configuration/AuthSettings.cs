namespace EventReservation.API.Configuration;

public class AuthSettings
{
    public const string SectionName = "Auth";
    
    public List<DemoUser> DemoUsers { get; set; } = [];
}

public class DemoUser
{
    public string UserName { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public List<string> AllowedRoutes { get; set; } = [];
}
