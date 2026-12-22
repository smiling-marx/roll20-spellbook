const FILENAME = "roll20-spellbook.user.js";
const PORT = 12020;
const file = Bun.file(`${import.meta.dir}/../${FILENAME}`);

Bun.serve({
  hostname: "localhost",
  port: PORT,
  fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname !== `/${FILENAME}`) {
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return new Response(file, {
      headers: {
        "Content-Type": "text/javascript; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  },
});

console.log(`Serving http://localhost:${PORT}/${FILENAME}`);
