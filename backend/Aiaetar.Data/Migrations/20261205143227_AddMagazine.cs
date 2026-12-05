using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddMagazine : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "MagazineCategories",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Slug = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    NameAr = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    Order = table.Column<int>(type: "integer", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MagazineCategories", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "MagazineIssues",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Number = table.Column<int>(type: "integer", nullable: false),
                    Year = table.Column<int>(type: "integer", nullable: false),
                    Month = table.Column<int>(type: "integer", nullable: false),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    TitleAr = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    CoverTopic = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    CoverTopicAr = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    CoverFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    PdfFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    ScheduledAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MagazineIssues", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "MagazineArticles",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    IssueId = table.Column<Guid>(type: "uuid", nullable: true),
                    CategoryId = table.Column<Guid>(type: "uuid", nullable: true),
                    Slug = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    TitleAr = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    Author = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Summary = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    SummaryAr = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    BodyHtml = table.Column<string>(type: "text", nullable: true),
                    BodyHtmlAr = table.Column<string>(type: "text", nullable: true),
                    ImageFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    PageNumber = table.Column<int>(type: "integer", nullable: true),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MagazineArticles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MagazineArticles_MagazineCategories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "MagazineCategories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_MagazineArticles_MagazineIssues_IssueId",
                        column: x => x.IssueId,
                        principalTable: "MagazineIssues",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "MagazineIssuePages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    IssueId = table.Column<Guid>(type: "uuid", nullable: false),
                    PageNumber = table.Column<int>(type: "integer", nullable: false),
                    ImageFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    LargeImageFileId = table.Column<Guid>(type: "uuid", nullable: true),
                    Text = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MagazineIssuePages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MagazineIssuePages_MagazineIssues_IssueId",
                        column: x => x.IssueId,
                        principalTable: "MagazineIssues",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_CategoryId",
                table: "MagazineArticles",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_IssueId",
                table: "MagazineArticles",
                column: "IssueId");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_Slug",
                table: "MagazineArticles",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineArticles_Status_PublishedAt",
                table: "MagazineArticles",
                columns: new[] { "Status", "PublishedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_MagazineCategories_Order",
                table: "MagazineCategories",
                column: "Order");

            migrationBuilder.CreateIndex(
                name: "IX_MagazineCategories_Slug",
                table: "MagazineCategories",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssuePages_IssueId_PageNumber",
                table: "MagazineIssuePages",
                columns: new[] { "IssueId", "PageNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Number",
                table: "MagazineIssues",
                column: "Number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Status_PublishedAt",
                table: "MagazineIssues",
                columns: new[] { "Status", "PublishedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_MagazineIssues_Year_Month",
                table: "MagazineIssues",
                columns: new[] { "Year", "Month" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MagazineArticles");

            migrationBuilder.DropTable(
                name: "MagazineIssuePages");

            migrationBuilder.DropTable(
                name: "MagazineCategories");

            migrationBuilder.DropTable(
                name: "MagazineIssues");
        }
    }
}
