const fs = require("fs");
const p = "src/app/admin/users/page.tsx";
const content = fs.readFileSync(p, "utf8");
fs.writeFileSync(p, content.replace(/\r\n/g, "\n"), "utf8");
console.log("Normalized src/app/admin/users/page.tsx to LF");
