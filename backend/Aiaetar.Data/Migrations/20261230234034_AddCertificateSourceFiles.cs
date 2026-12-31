using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCertificateSourceFiles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "PdfEnFileId",
                table: "CertificateVersions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PdfEnSha256",
                table: "CertificateVersions",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SourceFileArId",
                table: "CertificateVersions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SourceFileId",
                table: "CertificateVersions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_CertificateVersions_PdfEnSha256",
                table: "CertificateVersions",
                column: "PdfEnSha256");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_CertificateVersions_PdfEnSha256",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "PdfEnFileId",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "PdfEnSha256",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "SourceFileArId",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "SourceFileId",
                table: "CertificateVersions");
        }
    }
}
