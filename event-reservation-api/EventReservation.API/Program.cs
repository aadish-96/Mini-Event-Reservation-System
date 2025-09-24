using EventReservation.API.Configuration;
using EventReservation.API.Services;
using EventReservation.Application.Interfaces;
using EventReservation.Application.Services;
using EventReservation.Domain.Entities;
using EventReservation.Domain.Interfaces;
using EventReservation.Infrastructure.Data;
using EventReservation.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

// Configure options
builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection(JwtSettings.SectionName));
builder.Services.Configure<CorsSettings>(builder.Configuration.GetSection(CorsSettings.SectionName));
builder.Services.Configure<AuthSettings>(builder.Configuration.GetSection(AuthSettings.SectionName));
builder.Services.Configure<SeedDataSettings>(builder.Configuration.GetSection(SeedDataSettings.SectionName));
builder.Services.Configure<SwaggerSettings>(builder.Configuration.GetSection(SwaggerSettings.SectionName));

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Configure request timeout
builder.Services.Configure<KestrelServerOptions>(options =>
{
    options.Limits.KeepAliveTimeout = TimeSpan.FromMinutes(2);
    options.Limits.RequestHeadersTimeout = TimeSpan.FromMinutes(1);
});

// JWT Authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        JwtSettings jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>() ?? new();
        
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key)),
            ClockSkew = TimeSpan.FromMinutes(jwtSettings.ClockSkewMinutes)
        };
    });

builder.Services.AddAuthorization();

// Database
builder.Services.AddDbContext<EventReservationDbContext>(optionsAction: options => options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Repositories
builder.Services.AddScoped<IEventRepository, EventRepository>();
builder.Services.AddScoped<IReservationRepository, ReservationRepository>();

// Services
builder.Services.AddScoped<IEventService, EventService>();
builder.Services.AddScoped<IReservationService, ReservationService>();

// Background services
builder.Services.AddHostedService<TokenCleanupService>();

// CORS
builder.Services.AddCors(options =>
{
    CorsSettings corsSettings = builder.Configuration.GetSection(CorsSettings.SectionName).Get<CorsSettings>() ?? new CorsSettings();
    
    options.AddPolicy("AllowAngularApp", policy =>
    {
        if (corsSettings.AllowedOrigins.Length > 0)
        {
            policy.WithOrigins(corsSettings.AllowedOrigins);
        }
        else
        {
            policy.AllowAnyOrigin();
        }
        
        if (corsSettings.AllowedMethods.Length > 0)
        {
            policy.WithMethods(corsSettings.AllowedMethods);
        }
        else
        {
            policy.AllowAnyMethod();
        }
        
        if (corsSettings.AllowedHeaders.Length > 0)
        {
            policy.WithHeaders(corsSettings.AllowedHeaders);
        }
        else
        {
            policy.AllowAnyHeader();
        }
        
        if (corsSettings.AllowCredentials)
        {
            policy.AllowCredentials();
        }
    });
});

WebApplication app = builder.Build();

// Configure the HTTP request pipeline.
SwaggerSettings swaggerSettings = app.Configuration.GetSection(SwaggerSettings.SectionName).Get<SwaggerSettings>() ?? new SwaggerSettings();

if (app.Environment.IsDevelopment() && swaggerSettings.EnableSwagger)
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint(swaggerSettings.Endpoint, $"{swaggerSettings.Title} {swaggerSettings.Version}");
        c.RoutePrefix = swaggerSettings.RoutePrefix;
        c.DocumentTitle = swaggerSettings.Title;
    });
}

app.UseCors("AllowAngularApp");

// Only use HTTPS redirection in production
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Apply migrations and seed data
using (IServiceScope scope = app.Services.CreateScope())
{
    EventReservationDbContext context = scope.ServiceProvider.GetRequiredService<EventReservationDbContext>();
    await context.Database.MigrateAsync();

    // Seed data
    SeedDataSettings seedDataSettings = app.Configuration.GetSection(SeedDataSettings.SectionName).Get<SeedDataSettings>() ?? new SeedDataSettings();
    
    if (seedDataSettings.EnableSeedData && !await context.Events.AnyAsync())
    {
        Event[] seedEvents = [.. seedDataSettings.Events.Select(selector: seedEvent => new Event()
        {
            Title = seedEvent.Title,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(seedEvent.DaysFromNow)),
            Price = seedEvent.Price,
            SeatsAvailable = seedEvent.SeatsAvailable
        })];

        context.Events.AddRange(seedEvents);
        await context.SaveChangesAsync();
    }
}

app.Run();
