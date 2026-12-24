const api = require("./api/room");
const memory = require("./lib/memory")();
require("http")
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    if (path === "/api/room") {
      let raw = "";
      for await (const part of req) raw += part;
      req.localDb = memory;
      res.setHeader("Content-Type", "application/json");
      try {
        req.body = JSON.parse(raw);
      } catch {
        return res.writeHead(400).end();
      }
      res.status = (n) => {
        res.statusCode = n;
        return res;
      };
      res.json = (v) => res.end(JSON.stringify(v));
      return api(req, res);
    }
    const file = path === "/" ? "index.html" : path.slice(1);
    if (!/^[a-z]+\.(html|js|css|svg|webp|woff2)$/.test(file))
      return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        css: "text/css",
        js: "text/javascript",
        svg: "image/svg+xml",
        webp: "image/webp",
        woff2: "font/woff2",
      }[file.split(".")[1]] + "; charset=utf-8",
    );
    require("fs").readFile("public/" + file, (err, data) =>
      err ? res.writeHead(404).end() : res.end(data),
    );
  })
  .listen(3011, "127.0.0.1");
