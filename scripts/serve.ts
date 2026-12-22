const file = Bun.file(`${import.meta.dir}/../roll20-spellbook.user.js`);

Bun.serve({
  hostname: "localhost",
  port: 12020,
  fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname !== "/roll20-spellbook.user.js") {
      return new Response("Not found", { status: 404 });
    }
    return new Response(file, {
      headers: {
        "Content-Type": "text/javascript; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  },
});

console.log("Serving http://localhost:12020/roll20-spellbook.user.js");
