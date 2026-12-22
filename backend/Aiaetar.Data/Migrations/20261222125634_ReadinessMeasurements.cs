using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class ReadinessMeasurements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ReadinessMeasurements",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AssessmentId = table.Column<Guid>(type: "uuid", nullable: false),
                    Number = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Revision = table.Column<int>(type: "integer", nullable: false),
                    ClosedById = table.Column<Guid>(type: "uuid", nullable: true),
                    ClosedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    OwnerCopyFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    OperatorCopyFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    FacilitiesCopyFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReadinessMeasurements", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ReadinessMeasurements_FacilityAssessments_AssessmentId",
                        column: x => x.AssessmentId,
                        principalTable: "FacilityAssessments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ReadinessMeasurements_Files_FacilitiesCopyFileId",
                        column: x => x.FacilitiesCopyFileId,
                        principalTable: "Files",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ReadinessMeasurements_Files_OperatorCopyFileId",
                        column: x => x.OperatorCopyFileId,
                        principalTable: "Files",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ReadinessMeasurements_Files_OwnerCopyFileId",
                        column: x => x.OwnerCopyFileId,
                        principalTable: "Files",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "MeasurementAnswers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MeasurementId = table.Column<Guid>(type: "uuid", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    EvidenceReference = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    EvidenceFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    Result = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    Note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Responsible = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    DueOn = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MeasurementAnswers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MeasurementAnswers_Files_EvidenceFileId",
                        column: x => x.EvidenceFileId,
                        principalTable: "Files",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MeasurementAnswers_ReadinessMeasurements_MeasurementId",
                        column: x => x.MeasurementId,
                        principalTable: "ReadinessMeasurements",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MeasurementAnswers_EvidenceFileId",
                table: "MeasurementAnswers",
                column: "EvidenceFileId");

            migrationBuilder.CreateIndex(
                name: "IX_MeasurementAnswers_MeasurementId_Position",
                table: "MeasurementAnswers",
                columns: new[] { "MeasurementId", "Position" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReadinessMeasurements_AssessmentId",
                table: "ReadinessMeasurements",
                column: "AssessmentId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReadinessMeasurements_FacilitiesCopyFileId",
                table: "ReadinessMeasurements",
                column: "FacilitiesCopyFileId");

            migrationBuilder.CreateIndex(
                name: "IX_ReadinessMeasurements_Number",
                table: "ReadinessMeasurements",
                column: "Number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReadinessMeasurements_OperatorCopyFileId",
                table: "ReadinessMeasurements",
                column: "OperatorCopyFileId");

            migrationBuilder.CreateIndex(
                name: "IX_ReadinessMeasurements_OwnerCopyFileId",
                table: "ReadinessMeasurements",
                column: "OwnerCopyFileId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MeasurementAnswers");

            migrationBuilder.DropTable(
                name: "ReadinessMeasurements");
        }
    }
}
