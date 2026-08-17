const http = require("http");
const fs = require("fs");
const path = require("path");
const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const target = req.url === "/" ? "/index.html" : req.url;
  const f = path.join(process.cwd(), target);
  const ext = path.extname(f) || ".html";
  const mime = types[ext] || "text/html";
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  });
});
server.listen(8080, () => console.log("Server ready at http://localhost:8080"));
