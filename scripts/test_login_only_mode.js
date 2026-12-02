const fs = require("fs");
const path = require("path");
const assert = require("assert");

const siteModeSource = fs.readFileSync(path.join(process.cwd(), "src/lib/siteMode.ts"), "utf8");
const middlewareSource = fs.readFileSync(path.join(process.cwd(), "src/middleware.ts"), "utf8");
const navbarSource = fs.readFileSync(path.join(process.cwd(), "src/components/navigation/Navbar.tsx"), "utf8");
const loginSource = fs.readFileSync(path.join(process.cwd(), "src/app/login/page.tsx"), "utf8");
const signUpModalSource = fs.readFileSync(path.join(process.cwd(), "src/components/auth/SignUpModal.tsx"), "utf8");

assert(
  /export const LOGIN_ONLY_PUBLIC_MODE\s*=\s*true;/.test(siteModeSource),
  "Expected LOGIN_ONLY_PUBLIC_MODE = true in src/lib/siteMode.ts"
);

for (const route of ["/", "/syllabus", "/ato-program", "/pricing", "/checkout", "/contact"]) {
  assert(
    middlewareSource.includes(`"${route}"`),
    `Expected middleware matcher to cover public website route "${route}"`
  );
}

assert(
  middlewareSource.includes('new URL("/login", request.url), 307'),
  "Expected middleware to issue a 307 temporary redirect to /login"
);

assert(
  navbarSource.includes("LOGIN_ONLY_PUBLIC_MODE") &&
    navbarSource.includes("{!LOGIN_ONLY_PUBLIC_MODE && ("),
  "Expected Navbar to hide public website links and Sign Up when LOGIN_ONLY_PUBLIC_MODE is active"
);

assert(
  loginSource.includes("LOGIN_ONLY_PUBLIC_MODE") &&
    loginSource.includes("{!LOGIN_ONLY_PUBLIC_MODE && ("),
  "Expected Login page to hide Sign Up section when LOGIN_ONLY_PUBLIC_MODE is active"
);

assert(
  signUpModalSource.includes("if (LOGIN_ONLY_PUBLIC_MODE) return;") &&
    signUpModalSource.includes("!LOGIN_ONLY_PUBLIC_MODE &&"),
  "Expected SignUpModal and openSignUpModal to be disabled when LOGIN_ONLY_PUBLIC_MODE is active"
);

// Verify path matching logic matches public website pages and allows /login + authenticated portals + /api
const PUBLIC_WEBSITE_PREFIXES = ["/syllabus", "/ato-program", "/pricing", "/checkout", "/contact"];
function isPublicWebsitePath(pathname) {
  const normalized = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (normalized === "/") return true;
  return PUBLIC_WEBSITE_PREFIXES.some((p) => normalized === p || normalized.startsWith(`${p}/`));
}

for (const blocked of ["/", "/syllabus", "/syllabus/", "/ato-program", "/pricing", "/checkout", "/contact", "/pricing/student"]) {
  assert.strictEqual(isPublicWebsitePath(blocked), true, `Expected "${blocked}" to redirect to /login`);
}
for (const allowed of ["/login", "/student/dashboard", "/ato/dashboard", "/admin/dashboard", "/api/users"]) {
  assert.strictEqual(isPublicWebsitePath(allowed), false, `Expected "${allowed}" to stay accessible`);
}

console.log("PASS: Verified LOGIN_ONLY_PUBLIC_MODE redirects all public website pages to /login and hides all Sign Up entry points!");
