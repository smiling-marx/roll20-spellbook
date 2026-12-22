const FILES: Record<string, string> = {
  "/roll20-spellbook.user.js": `${import.meta.dir}/../roll20-spellbook.user.js`,
  "/dev-bridge.user.js": `${import.meta.dir}/dev-bridge.user.js`,
};
const PORT = 12020;

Bun.serve({
  hostname: "localhost",
  port: PORT,
  async fetch(req) {
    const { pathname } = new URL(req.url);
    const path = FILES[pathname];
    if (!path) {
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }
    const file = Bun.file(path);
    if (!(await file.exists())) {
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

for (const pathname of Object.keys(FILES)) {
  console.log(`Serving http://localhost:${PORT}${pathname}`);
}
