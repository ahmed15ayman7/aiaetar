using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCertificateFacilityHolder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "PersonId",
                table: "Certificates",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AddColumn<Guid>(
                name: "FacilityId",
                table: "Certificates",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Certificates_FacilityId",
                table: "Certificates",
                column: "FacilityId");

            migrationBuilder.AddForeignKey(
                name: "FK_Certificates_Facilities_FacilityId",
                table: "Certificates",
                column: "FacilityId",
                principalTable: "Facilities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Certificates_Facilities_FacilityId",
                table: "Certificates");

            migrationBuilder.DropIndex(
                name: "IX_Certificates_FacilityId",
                table: "Certificates");

            migrationBuilder.DropColumn(
                name: "FacilityId",
                table: "Certificates");

            migrationBuilder.AlterColumn<Guid>(
                name: "PersonId",
                table: "Certificates",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
