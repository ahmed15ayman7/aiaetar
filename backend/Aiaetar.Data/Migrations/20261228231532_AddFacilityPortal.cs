using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddFacilityPortal : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_QualityFindings_FacilityId",
                table: "QualityFindings");

            migrationBuilder.AlterColumn<string>(
                name: "Key",
                table: "UnansweredQuestions",
                type: "character varying(340)",
                maxLength: 340,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(300)",
                oldMaxLength: 300);

            migrationBuilder.AddColumn<Guid>(
                name: "FacilityId",
                table: "UnansweredQuestions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DepartmentId",
                table: "QualityFindings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DepartmentNote",
                table: "QualityFindings",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "ContractEndsOn",
                table: "Facilities",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContractNumber",
                table: "Facilities",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "ContractStartsOn",
                table: "Facilities",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "HoldingId",
                table: "Facilities",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DepartmentId",
                table: "Enrollments",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ContractReceiptAt",
                table: "Cohorts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ContractReceiptFileId",
                table: "Cohorts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContractReceiptRef",
                table: "Cohorts",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContractReceiptRejection",
                table: "Cohorts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "FacilityId",
                table: "Cohorts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SubmittedAt",
                table: "BadgeConditions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SubmittedFileId",
                table: "BadgeConditions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DepartmentId",
                table: "AspNetUsers",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "FacilityId",
                table: "AspNetUsers",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FacilityRole",
                table: "AspNetUsers",
                type: "character varying(24)",
                maxLength: 24,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "JobTitle",
                table: "AspNetUsers",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "FacilityActivities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FacilityId = table.Column<Guid>(type: "uuid", nullable: false),
                    ActorName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ActorNameAr = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    ActorRole = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    Type = table.Column<string>(type: "character varying(48)", maxLength: 48, nullable: false),
                    Subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FacilityActivities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FacilityActivities_Facilities_FacilityId",
                        column: x => x.FacilityId,
                        principalTable: "Facilities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FacilityDepartments",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FacilityId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    NameAr = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FacilityDepartments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FacilityDepartments_Facilities_FacilityId",
                        column: x => x.FacilityId,
                        principalTable: "Facilities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FacilityRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FacilityId = table.Column<Guid>(type: "uuid", nullable: false),
                    Number = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Kind = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Details = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    Reply = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: false),
                    HandledById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FacilityRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FacilityRequests_Facilities_FacilityId",
                        column: x => x.FacilityId,
                        principalTable: "Facilities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Holdings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    NameAr = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Holdings", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UnansweredQuestions_FacilityId",
                table: "UnansweredQuestions",
                column: "FacilityId");

            migrationBuilder.CreateIndex(
                name: "IX_QualityFindings_DepartmentId",
                table: "QualityFindings",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_QualityFindings_FacilityId_CreatedAt",
                table: "QualityFindings",
                columns: new[] { "FacilityId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Facilities_HoldingId",
                table: "Facilities",
                column: "HoldingId");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollments_DepartmentId",
                table: "Enrollments",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Cohorts_FacilityId",
                table: "Cohorts",
                column: "FacilityId");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_DepartmentId",
                table: "AspNetUsers",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_FacilityId",
                table: "AspNetUsers",
                column: "FacilityId");

            migrationBuilder.CreateIndex(
                name: "IX_FacilityActivities_FacilityId_At",
                table: "FacilityActivities",
                columns: new[] { "FacilityId", "At" });

            migrationBuilder.CreateIndex(
                name: "IX_FacilityDepartments_FacilityId_Name",
                table: "FacilityDepartments",
                columns: new[] { "FacilityId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FacilityRequests_FacilityId_CreatedAt",
                table: "FacilityRequests",
                columns: new[] { "FacilityId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_FacilityRequests_Number",
                table: "FacilityRequests",
                column: "Number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FacilityRequests_Status_CreatedAt",
                table: "FacilityRequests",
                columns: new[] { "Status", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Holdings_Name",
                table: "Holdings",
                column: "Name");

            migrationBuilder.AddForeignKey(
                name: "FK_AspNetUsers_Facilities_FacilityId",
                table: "AspNetUsers",
                column: "FacilityId",
                principalTable: "Facilities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AspNetUsers_FacilityDepartments_DepartmentId",
                table: "AspNetUsers",
                column: "DepartmentId",
                principalTable: "FacilityDepartments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Cohorts_Facilities_FacilityId",
                table: "Cohorts",
                column: "FacilityId",
                principalTable: "Facilities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Enrollments_FacilityDepartments_DepartmentId",
                table: "Enrollments",
                column: "DepartmentId",
                principalTable: "FacilityDepartments",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Facilities_Holdings_HoldingId",
                table: "Facilities",
                column: "HoldingId",
                principalTable: "Holdings",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_QualityFindings_FacilityDepartments_DepartmentId",
                table: "QualityFindings",
                column: "DepartmentId",
                principalTable: "FacilityDepartments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_UnansweredQuestions_Facilities_FacilityId",
                table: "UnansweredQuestions",
                column: "FacilityId",
                principalTable: "Facilities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AspNetUsers_Facilities_FacilityId",
                table: "AspNetUsers");

            migrationBuilder.DropForeignKey(
                name: "FK_AspNetUsers_FacilityDepartments_DepartmentId",
                table: "AspNetUsers");

            migrationBuilder.DropForeignKey(
                name: "FK_Cohorts_Facilities_FacilityId",
                table: "Cohorts");

            migrationBuilder.DropForeignKey(
                name: "FK_Enrollments_FacilityDepartments_DepartmentId",
                table: "Enrollments");

            migrationBuilder.DropForeignKey(
                name: "FK_Facilities_Holdings_HoldingId",
                table: "Facilities");

            migrationBuilder.DropForeignKey(
                name: "FK_QualityFindings_FacilityDepartments_DepartmentId",
                table: "QualityFindings");

            migrationBuilder.DropForeignKey(
                name: "FK_UnansweredQuestions_Facilities_FacilityId",
                table: "UnansweredQuestions");

            migrationBuilder.DropTable(
                name: "FacilityActivities");

            migrationBuilder.DropTable(
                name: "FacilityDepartments");

            migrationBuilder.DropTable(
                name: "FacilityRequests");

            migrationBuilder.DropTable(
                name: "Holdings");

            migrationBuilder.DropIndex(
                name: "IX_UnansweredQuestions_FacilityId",
                table: "UnansweredQuestions");

            migrationBuilder.DropIndex(
                name: "IX_QualityFindings_DepartmentId",
                table: "QualityFindings");

            migrationBuilder.DropIndex(
                name: "IX_QualityFindings_FacilityId_CreatedAt",
                table: "QualityFindings");

            migrationBuilder.DropIndex(
                name: "IX_Facilities_HoldingId",
                table: "Facilities");

            migrationBuilder.DropIndex(
                name: "IX_Enrollments_DepartmentId",
                table: "Enrollments");

            migrationBuilder.DropIndex(
                name: "IX_Cohorts_FacilityId",
                table: "Cohorts");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_DepartmentId",
                table: "AspNetUsers");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_FacilityId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "FacilityId",
                table: "UnansweredQuestions");

            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "QualityFindings");

            migrationBuilder.DropColumn(
                name: "DepartmentNote",
                table: "QualityFindings");

            migrationBuilder.DropColumn(
                name: "ContractEndsOn",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "ContractNumber",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "ContractStartsOn",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "HoldingId",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "Enrollments");

            migrationBuilder.DropColumn(
                name: "ContractReceiptAt",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "ContractReceiptFileId",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "ContractReceiptRef",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "ContractReceiptRejection",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "FacilityId",
                table: "Cohorts");

            migrationBuilder.DropColumn(
                name: "SubmittedAt",
                table: "BadgeConditions");

            migrationBuilder.DropColumn(
                name: "SubmittedFileId",
                table: "BadgeConditions");

            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "FacilityId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "FacilityRole",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "JobTitle",
                table: "AspNetUsers");

            migrationBuilder.AlterColumn<string>(
                name: "Key",
                table: "UnansweredQuestions",
                type: "character varying(300)",
                maxLength: 300,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(340)",
                oldMaxLength: 340);

            migrationBuilder.CreateIndex(
                name: "IX_QualityFindings_FacilityId",
                table: "QualityFindings",
                column: "FacilityId");
        }
    }
}
