const api = require("./api/room");
require("http")
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    if (path === "/api/room") {
      let raw = "";
      for await (const part of req) raw += part;
      req.body = JSON.parse(raw);
      res.status = (n) => {
        res.statusCode = n;
        return res;
      };
      res.json = (v) => res.end(JSON.stringify(v));
      return api(req, res);
    }
    const file = path === "/" ? "index.html" : path.slice(1);
    if (!/^[a-z]+\.(html|js|css|svg)$/.test(file))
      return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        css: "text/css",
        js: "text/javascript",
        svg: "image/svg+xml",
      }[file.split(".")[1]] + "; charset=utf-8",
    );
    require("fs").readFile("public/" + file, (err, data) =>
      err ? res.writeHead(404).end() : res.end(data),
    );
  })
  .listen(3011, "127.0.0.1");
