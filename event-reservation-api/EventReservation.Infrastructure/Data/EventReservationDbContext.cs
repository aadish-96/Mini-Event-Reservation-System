using EventReservation.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EventReservation.Infrastructure.Data;

public class EventReservationDbContext(DbContextOptions<EventReservationDbContext> options) : DbContext(options)
{
    public DbSet<Event> Events { get; set; }
    public DbSet<Reservation> Reservations { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Event configuration
        modelBuilder.Entity<Event>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Title).IsRequired().HasMaxLength(200);
            entity.Property(e => e.StartDate).IsRequired().HasColumnType("date");
            entity.Property(e => e.Price).HasColumnType("decimal(18,2)");
            entity.Property(e => e.SeatsAvailable).IsRequired();
        });

        // Reservation configuration
        modelBuilder.Entity<Reservation>(entity =>
        {
            entity.HasKey(r => r.Id);
            entity.Property(r => r.UserName).IsRequired().HasMaxLength(100);
            entity.Property(r => r.ReservedOn).IsRequired();

            entity.HasOne(r => r.Event)
                  .WithMany(e => e.Reservations)
                  .HasForeignKey(r => r.EventId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
