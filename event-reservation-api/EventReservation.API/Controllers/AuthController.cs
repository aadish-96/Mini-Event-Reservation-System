using EventReservation.API.Configuration;
using EventReservation.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace EventReservation.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IOptionsMonitor<JwtSettings> jwtSettings, IOptionsMonitor<AuthSettings> authSettings) : ControllerBase
{
    private readonly IOptionsMonitor<JwtSettings> _jwtSettings = jwtSettings;
    private readonly IOptionsMonitor<AuthSettings> _authSettings = authSettings;

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        AuthSettings authSettings = _authSettings.CurrentValue;

        // Find matching demo user
        DemoUser? demoUser = authSettings.DemoUsers.FirstOrDefault(u =>
            u.IsActive &&
            u.UserName == request.UserName &&
            u.Password == request.Password);

        if (demoUser != null)
        {
            string accessToken = GenerateJwtToken(request.UserName, demoUser.Role, demoUser.AllowedRoutes, false);
            string refreshToken = GenerateJwtToken(request.UserName, demoUser.Role, demoUser.AllowedRoutes, true);
            // Return property names expected by the frontend: provide both `accessToken` and `token` aliases
            return Ok(new { accessToken, refreshToken, roles = new[] { demoUser.Role } });
        }

        return Unauthorized(new { message = "Invalid credentials" });
    }

    [HttpPost("refresh")]
    public IActionResult Refresh([FromBody] RefreshTokenRequest request)
    {
        try
        {
            JwtSettings jwtSettings = _jwtSettings.CurrentValue;

            // Check if token is blacklisted
            if (TokenCleanupService.IsTokenBlacklisted(request.RefreshToken))
            {
                return Unauthorized(new { message = "Token has been revoked" });
            }

            // Validate the refresh token
            JwtSecurityTokenHandler tokenHandler = new();
            byte[] key = Encoding.UTF8.GetBytes(jwtSettings.Key);

            TokenValidationParameters validationParameters = new()
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(key),
                ValidateIssuer = true,
                ValidIssuer = jwtSettings.Issuer,
                ValidateAudience = true,
                ValidAudience = jwtSettings.Audience,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromMinutes(jwtSettings.ClockSkewMinutes)
            };

            ClaimsPrincipal principal = tokenHandler.ValidateToken(request.RefreshToken, validationParameters, out SecurityToken validatedToken);

            // Check if it's a refresh token
            string? tokenTypeClaim = principal.FindFirst("token_type")?.Value;
            if (tokenTypeClaim != "refresh")
            {
                return Unauthorized(new { message = "Invalid token type" });
            }

            // Extract user information
            string? userName = principal.FindFirst(ClaimTypes.Name)?.Value;
            string? role = principal.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userName) || string.IsNullOrEmpty(role))
            {
                return Unauthorized(new { message = "Invalid token claims" });
            }

            // Get current demo user to retrieve AllowedRoutes
            AuthSettings authSettings = _authSettings.CurrentValue;
            DemoUser? demoUser = authSettings.DemoUsers.FirstOrDefault(u =>
                u.IsActive && u.UserName == userName && u.Role == role);

            if (demoUser == null)
            {
                return Unauthorized(new { message = "User not found" });
            }

            // Blacklist the old refresh token for proper rotation
            JwtSecurityTokenHandler tokenHandlerForBlacklist = new();
            JwtSecurityToken jwtToken = tokenHandlerForBlacklist.ReadJwtToken(request.RefreshToken);
            TokenCleanupService.AddToBlacklist(request.RefreshToken, jwtToken.ValidTo);

            // Generate new tokens (token rotation)
            string newAccessToken = GenerateJwtToken(userName, role, demoUser.AllowedRoutes, false);
            string newRefreshToken = GenerateJwtToken(userName, role, demoUser.AllowedRoutes, true);

            // Include `token` alias for backward compatibility with older frontend code
            return Ok(new { accessToken = newAccessToken, token = newAccessToken, refreshToken = newRefreshToken, roles = new[] { role } });
        }
        catch (SecurityTokenExpiredException)
        {
            return Unauthorized(new { message = "Refresh token expired" });
        }
        catch (SecurityTokenException)
        {
            return Unauthorized(new { message = "Invalid refresh token" });
        }
        catch (Exception)
        {
            return Unauthorized(new { message = "Token validation failed" });
        }
    }

    [HttpPost("logout")]
    public IActionResult Logout([FromBody] RefreshTokenRequest request)
    {
        // Blacklist the refresh token to prevent reuse
        if (!string.IsNullOrEmpty(request.RefreshToken))
        {
            try
            {
                JwtSecurityTokenHandler tokenHandler = new();
                JwtSecurityToken jwtToken = tokenHandler.ReadJwtToken(request.RefreshToken);
                TokenCleanupService.AddToBlacklist(request.RefreshToken, jwtToken.ValidTo);
            }
            catch
            {
                // If we can't parse the token, still blacklist it with a default expiry
                TokenCleanupService.AddToBlacklist(request.RefreshToken, DateTime.UtcNow.AddDays(1));
            }
        }

        return Ok(new { message = "Logged out successfully" });
    }

    [HttpGet("demo-users")]
    public IActionResult GetDemoUsers()
    {
        AuthSettings authSettings = _authSettings.CurrentValue;

        // Return only active demo users with their credentials for display
        var demoUsers = authSettings.DemoUsers
            .Where(u => u.IsActive)
            .Select(u => new
            {
                u.UserName,
                u.Password,
                u.Role,
                u.AllowedRoutes,
                DisplayName = u.Role == "Admin" ? "Administrator" : "Regular User"
            })
            .ToList();

        return Ok(new { demoUsers });
    }

    private string GenerateJwtToken(string userName, string role, List<string> allowedRoutes, bool isRefreshToken = false)
    {
        JwtSettings jwtSettings = _jwtSettings.CurrentValue;
        SymmetricSecurityKey key = new(Encoding.UTF8.GetBytes(jwtSettings.Key));
        SigningCredentials credentials = new(key, SecurityAlgorithms.HmacSha256);

        List<Claim> claims =
        [
            new Claim(ClaimTypes.Name, userName),
            new Claim(ClaimTypes.Role, role),
            new Claim(JwtRegisteredClaimNames.Sub, userName),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(JwtRegisteredClaimNames.Iat, new DateTimeOffset(DateTime.UtcNow).ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64),
            new Claim("token_type", isRefreshToken ? "refresh" : "access")
        ];

        // Only add allowed routes to access tokens, not refresh tokens
        if (!isRefreshToken)
        {
            foreach (string route in allowedRoutes)
            {
                claims.Add(new Claim("allowed_route", route));
            }
        }

        // Use configured expiry times
        DateTime expiry = isRefreshToken
            ? DateTime.UtcNow.AddDays(jwtSettings.RefreshTokenExpiryDays)
            : DateTime.UtcNow.AddMinutes(jwtSettings.AccessTokenExpiryMinutes);

        JwtSecurityToken token = new(
            issuer: jwtSettings.Issuer,
            audience: jwtSettings.Audience,
            claims: claims,
            expires: expiry,
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

}

public record LoginRequest(string UserName, string Password);
public record RefreshTokenRequest(string RefreshToken);
