// Node-only HTTP entry point. It just delegates to the repository request handlers.
import { createServer } from "node:http";
import { handleComponentRequest, handleRepositoryRequest } from "./repository/RepositoryApi.ts";

const server = createServer(async (req, res) => {
  try {
    const handled =
      (await handleRepositoryRequest(req, res)) || (await handleComponentRequest(req, res));
    if (!handled) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
    }
  } catch (error) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: String(error) }));
  }
});

const PORT = Number(process.env.PORT ?? 3001);
server.listen(PORT, () => console.log(`Repository API listening on http://localhost:${PORT}`));
