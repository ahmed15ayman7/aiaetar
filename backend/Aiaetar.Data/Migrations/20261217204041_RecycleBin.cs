using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class RecycleBin : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Programs_Code",
                table: "Programs");

            migrationBuilder.DropIndex(
                name: "IX_People_IdNumberHash",
                table: "People");

            migrationBuilder.DropIndex(
                name: "IX_MagazineIssues_Number",
                table: "MagazineIssues");

            migrationBuilder.DropIndex(
                name: "IX_MagazineIssues_Year_Month",
                table: "MagazineIssues");

            migrationBuilder.DropIndex(
                name: "IX_MagazineCategories_Slug",
                table: "MagazineCategories");

            migrationBuilder.DropIndex(
                name: "IX_MagazineArticles_Slug",
                table: "MagazineArticles");

            migrationBuilder.DropIndex(
                name: "IX_Facilities_CommercialRegister",
                table: "Facilities");

            migrationBuilder.DropIndex(
                name: "IX_Cohorts_Code",
                table: "Cohorts");

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Programs",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "MagazineIssues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "MagazineCategories",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "MagazineArticles",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "LibraryItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Expenses",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Documents",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Cohorts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Certificates",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Badges",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Programs_Code",
                table: "Programs",
                column: "Code",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_People_IdNumberHash",
                table: "People",
                column: "IdNumberHash",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Number",
                table: "MagazineIssues",
                column: "Number",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Year_Month",
                table: "MagazineIssues",
                columns: new[] { "Year", "Month" },
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineCategories_Slug",
                table: "MagazineCategories",
                column: "Slug",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_Slug",
                table: "MagazineArticles",
                column: "Slug",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Facilities_CommercialRegister",
                table: "Facilities",
                column: "CommercialRegister",
                unique: true,
                filter: "\"CommercialRegister\" IS NOT NULL AND \"DeletedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Cohorts_Code",
                table: "Cohorts",
                column: "Code",
                unique: true,
                filter: "\"DeletedAt\" IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Programs_Code",
                table: "Programs");

            migrationBuilder.DropIndex(
                name: "IX_People_IdNumberHash",
                table: "People");

            migrationBuilder.DropIndex(
                name: "IX_MagazineIssues_Number",
                table: "MagazineIssues");

            migrationBuilder.DropIndex(
                name: "IX_MagazineIssues_Year_Month",
                table: "MagazineIssues");

            migrationBuilder.DropIndex(
                name: "IX_MagazineCategories_Slug",
                table: "MagazineCategories");

            migrationBuilder.DropIndex(
                name: "IX_MagazineArticles_Slug",
                table: "MagazineArticles");

            migrationBuilder.DropIndex(
                name: "IX_Facilities_CommercialRegister",
                table: "Facilities");

            migrationBuilder.DropIndex(
                name: "IX_Cohorts_Code",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Programs");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "MagazineIssues");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "MagazineCategories");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "MagazineArticles");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "LibraryItems");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Certificates");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Badges");

            migrationBuilder.CreateIndex(
                name: "IX_Programs_Code",
                table: "Programs",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_People_IdNumberHash",
                table: "People",
                column: "IdNumberHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Number",
                table: "MagazineIssues",
                column: "Number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Year_Month",
                table: "MagazineIssues",
                columns: new[] { "Year", "Month" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineCategories_Slug",
                table: "MagazineCategories",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_Slug",
                table: "MagazineArticles",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Facilities_CommercialRegister",
                table: "Facilities",
                column: "CommercialRegister",
                unique: true,
                filter: "\"CommercialRegister\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Cohorts_Code",
                table: "Cohorts",
                column: "Code",
                unique: true);
        }
    }
}
