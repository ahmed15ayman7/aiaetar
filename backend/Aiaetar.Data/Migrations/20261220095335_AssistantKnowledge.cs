using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Aiaetar.Data.Migrations
{
    /// <inheritdoc />
    public partial class AssistantKnowledge : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "KnowledgeEntries",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CatalogKey = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    Audience = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Source = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Tool = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    QuestionAr = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    QuestionEn = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    Variants = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    AnswerAr = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    AnswerEn = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    Permission = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    ReviewedById = table.Column<Guid>(type: "uuid", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "bytea", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KnowledgeEntries", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeEntries_Audience_Status",
                table: "KnowledgeEntries",
                columns: new[] { "Audience", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeEntries_CatalogKey",
                table: "KnowledgeEntries",
                column: "CatalogKey",
                unique: true,
                filter: "\"CatalogKey\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "KnowledgeEntries");
        }
    }
}
