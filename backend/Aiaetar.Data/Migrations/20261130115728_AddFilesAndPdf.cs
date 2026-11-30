using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddFilesAndPdf : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ReceiptLinkExpiresAt",
                table: "Enrollments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReceiptLinkTokenHash",
                table: "Enrollments",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PdfAttempts",
                table: "CertificateVersions",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "PdfError",
                table: "CertificateVersions",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PdfRenderedAt",
                table: "CertificateVersions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PdfStatus",
                table: "CertificateVersions",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "None");

            // Certificates approved before this migration have no PDF yet: queue them for CertificatePdfJob.
            migrationBuilder.Sql(
                """UPDATE "CertificateVersions" SET "PdfStatus" = 'Pending' WHERE "State" IN ('Approved', 'Superseded') AND "PdfFileId" IS NULL;""");

            migrationBuilder.AddColumn<Guid>(
                name: "SupportingDocumentFileId",
                table: "CertificateVersions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Files",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Bucket = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Key = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ContentType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Size = table.Column<long>(type: "bigint", nullable: false),
                    Sha256 = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    OriginalName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    UploadedById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Files", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Enrollments_ReceiptLinkTokenHash",
                table: "Enrollments",
                column: "ReceiptLinkTokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CertificateVersions_PdfSha256",
                table: "CertificateVersions",
                column: "PdfSha256");

            migrationBuilder.CreateIndex(
                name: "IX_CertificateVersions_PdfStatus_DecidedAt",
                table: "CertificateVersions",
                columns: new[] { "PdfStatus", "DecidedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Files_Bucket_Key",
                table: "Files",
                columns: new[] { "Bucket", "Key" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Files_Sha256",
                table: "Files",
                column: "Sha256");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Files");

            migrationBuilder.DropIndex(
                name: "IX_Enrollments_ReceiptLinkTokenHash",
                table: "Enrollments");

            migrationBuilder.DropIndex(
                name: "IX_CertificateVersions_PdfSha256",
                table: "CertificateVersions");

            migrationBuilder.DropIndex(
                name: "IX_CertificateVersions_PdfStatus_DecidedAt",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "ReceiptLinkExpiresAt",
                table: "Enrollments");

            migrationBuilder.DropColumn(
                name: "ReceiptLinkTokenHash",
                table: "Enrollments");

            migrationBuilder.DropColumn(
                name: "PdfAttempts",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "PdfError",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "PdfRenderedAt",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "PdfStatus",
                table: "CertificateVersions");

            migrationBuilder.DropColumn(
                name: "SupportingDocumentFileId",
                table: "CertificateVersions");
        }
    }
}
