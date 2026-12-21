import "dotenv/config";
import { db } from "../src/lib/db";
import { reindexAllContent } from "../src/lib/rag";

async function main() {
  console.log("Indexing all drives, approved questions, and resources into pgvector...");
  const result = await reindexAllContent();
  console.log(
    JSON.stringify(
      {
        drivesIndexed: result.drives,
        approvedQuestionsIndexed: result.questions,
        resourcesIndexed: result.resources,
        totalChunksCreated: result.chunks,
        errorCount: result.errors.length,
        errors: result.errors,
      },
      null,
      2
    )
  );
  if (result.errors.length > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("RAG reindex failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });

