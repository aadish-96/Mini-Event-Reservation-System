using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EventReservation.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SafeUpdateEventDateToDateOnly : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Step 1: Add a new temporary column with DateOnly type
            migrationBuilder.AddColumn<DateOnly>(
                name: "StartDateNew",
                table: "Events",
                type: "date",
                nullable: true);

            // Step 2: Copy data from old column to new column, converting DateTime to DateOnly
            migrationBuilder.Sql(@"
                UPDATE ""Events"" 
                SET ""StartDateNew"" = ""StartDate""::date
                WHERE ""StartDate"" IS NOT NULL
            ");

            // Step 3: Drop the old column
            migrationBuilder.DropColumn(
                name: "StartDate",
                table: "Events");

            // Step 4: Rename the new column to the original name
            migrationBuilder.RenameColumn(
                name: "StartDateNew",
                table: "Events",
                newName: "StartDate");

            // Step 5: Make the column non-nullable
            migrationBuilder.AlterColumn<DateOnly>(
                name: "StartDate",
                table: "Events",
                type: "date",
                nullable: false,
                oldClrType: typeof(DateOnly),
                oldType: "date",
                oldNullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Step 1: Add a temporary DateTime column
            migrationBuilder.AddColumn<DateTime>(
                name: "StartDateOld",
                table: "Events",
                type: "timestamp with time zone",
                nullable: true);

            // Step 2: Copy data from DateOnly to DateTime (setting time to midnight)
            migrationBuilder.Sql(@"
                UPDATE ""Events"" 
                SET ""StartDateOld"" = ""StartDate""::timestamp with time zone
                WHERE ""StartDate"" IS NOT NULL
            ");

            // Step 3: Drop the DateOnly column
            migrationBuilder.DropColumn(
                name: "StartDate",
                table: "Events");

            // Step 4: Rename the temporary column back
            migrationBuilder.RenameColumn(
                name: "StartDateOld",
                table: "Events",
                newName: "StartDate");

            // Step 5: Make the column non-nullable
            migrationBuilder.AlterColumn<DateTime>(
                name: "StartDate",
                table: "Events",
                type: "timestamp with time zone",
                nullable: false,
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone",
                oldNullable: true);
        }
    }
}
