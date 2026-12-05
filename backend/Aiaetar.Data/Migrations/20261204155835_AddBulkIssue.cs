using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddBulkIssue : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BulkIssueJobs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CohortId = table.Column<Guid>(type: "uuid", nullable: false),
                    TemplateId = table.Column<Guid>(type: "uuid", nullable: false),
                    Fields = table.Column<string>(type: "jsonb", nullable: false),
                    FileId = table.Column<Guid>(type: "uuid", nullable: false),
                    Language = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    TotalRows = table.Column<int>(type: "integer", nullable: false),
                    ProcessedRows = table.Column<int>(type: "integer", nullable: false),
                    SucceededRows = table.Column<int>(type: "integer", nullable: false),
                    FailedRows = table.Column<int>(type: "integer", nullable: false),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: false),
                    ConfirmedById = table.Column<Guid>(type: "uuid", nullable: true),
                    ConfirmedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BulkIssueJobs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BulkIssueJobs_AspNetUsers_ConfirmedById",
                        column: x => x.ConfirmedById,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BulkIssueJobs_AspNetUsers_CreatedById",
                        column: x => x.CreatedById,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BulkIssueJobs_CertificateTemplates_TemplateId",
                        column: x => x.TemplateId,
                        principalTable: "CertificateTemplates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BulkIssueJobs_Cohorts_CohortId",
                        column: x => x.CohortId,
                        principalTable: "Cohorts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BulkIssueJobs_Files_FileId",
                        column: x => x.FileId,
                        principalTable: "Files",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "BulkIssueRows",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    JobId = table.Column<Guid>(type: "uuid", nullable: false),
                    RowNumber = table.Column<int>(type: "integer", nullable: false),
                    FullName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    FullNameAr = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    IdNumberMasked = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Problems = table.Column<string>(type: "jsonb", nullable: false),
                    PersonId = table.Column<Guid>(type: "uuid", nullable: true),
                    CertificateId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BulkIssueRows", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BulkIssueRows_BulkIssueJobs_JobId",
                        column: x => x.JobId,
                        principalTable: "BulkIssueJobs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BulkIssueRows_Certificates_CertificateId",
                        column: x => x.CertificateId,
                        principalTable: "Certificates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BulkIssueRows_People_PersonId",
                        column: x => x.PersonId,
                        principalTable: "People",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_CohortId",
                table: "BulkIssueJobs",
                column: "CohortId");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_ConfirmedById",
                table: "BulkIssueJobs",
                column: "ConfirmedById");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_CreatedAt",
                table: "BulkIssueJobs",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_CreatedById",
                table: "BulkIssueJobs",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_FileId",
                table: "BulkIssueJobs",
                column: "FileId");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_Status_ConfirmedAt",
                table: "BulkIssueJobs",
                columns: new[] { "Status", "ConfirmedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueJobs_TemplateId",
                table: "BulkIssueJobs",
                column: "TemplateId");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueRows_CertificateId",
                table: "BulkIssueRows",
                column: "CertificateId");

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueRows_JobId_RowNumber",
                table: "BulkIssueRows",
                columns: new[] { "JobId", "RowNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BulkIssueRows_PersonId",
                table: "BulkIssueRows",
                column: "PersonId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BulkIssueRows");

            migrationBuilder.DropTable(
                name: "BulkIssueJobs");
        }
    }
}
