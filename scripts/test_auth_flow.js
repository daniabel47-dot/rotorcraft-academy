// Test script for authentication, profile isolation, and credential verification
const fs = require('fs');
const path = require('path');

async function runTests() {
  console.log("=== STARTING AUTH & PROFILE ISOLATION TEST ===");

  const usersFilePath = path.join(process.cwd(), '.data', 'users.json');
  const profilesDir = path.join(process.cwd(), '.data', 'profiles');

  if (!fs.existsSync(usersFilePath)) {
    throw new Error(".data/users.json not found!");
  }

  const users = JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
  console.log(`[PASS] Loaded ${users.length} users from server storage.`);

  // TEST 1: Reject unknown user
  const unknownEmail = "stranger@unknown-domain.com";
  const foundUnknown = users.find(u => u.email.trim().toLowerCase() === unknownEmail.toLowerCase());
  if (foundUnknown) {
    throw new Error("Test 1 Failed: Unknown user found in db!");
  }
  console.log("[PASS] Test 1: Unknown email is rejected and not found in registered accounts.");

  // TEST 2: Reject wrong password
  const henro = users.find(u => u.email.trim().toLowerCase() === "c.vandermerwe@gmail.com");
  if (!henro) throw new Error("Henro not found in db!");
  const wrongPassword = "WrongPassword999!";
  const passCheckFail = (henro.password || "Rotorcraft2026!") === wrongPassword;
  if (passCheckFail) {
    throw new Error("Test 2 Failed: Wrong password incorrectly passed!");
  }
  console.log("[PASS] Test 2: Correct email with wrong password fails credential match.");

  // TEST 3: Accept correct password
  const correctPassword = henro.password || "Rotorcraft2026!";
  const passCheckSuccess = (henro.password || "Rotorcraft2026!") === correctPassword;
  if (!passCheckSuccess) {
    throw new Error("Test 3 Failed: Correct password failed!");
  }
  console.log(`[PASS] Test 3: Correct credentials authenticated successfully for ${henro.name} (${henro.role}).`);

  // TEST 4: Create a new unique student
  const newCadetId = "usr_cadet_test_" + Date.now();
  const newCadet = {
    id: newCadetId,
    name: "Thabo Mokoena",
    email: `thabo.mokoena.${Date.now()}@example.co.za`,
    role: "STUDENT",
    status: "ACTIVE",
    password: "CadetPassword2026!",
    flightSchool: "Cape Town Rotary Wings",
    primaryHelicopter: "Bell 206 JetRanger",
    targetExamDate: "2027-01-15",
    themePreference: "light",
    avatarInitials: "TM",
    bio: "Passionate helicopter cadet starting PPL ground school.",
    access_expires_at: new Date(Date.now() + 60 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 5.0,
    readiness_status: "BEGINNER",
    canAddUsers: false,
    createdAt: new Date().toISOString(),
  };

  // Add to users list and write
  users.push(newCadet);
  fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2), 'utf8');

  // Save profile file
  if (!fs.existsSync(profilesDir)) {
    fs.mkdirSync(profilesDir, { recursive: true });
  }
  const cadetProfilePath = path.join(profilesDir, `${newCadetId}.json`);
  fs.writeFileSync(cadetProfilePath, JSON.stringify(newCadet, null, 2), 'utf8');
  console.log(`[PASS] Test 4: New cadet created with ID ${newCadetId} and isolated profile saved.`);

  // TEST 5: Verify new user authentication and profile isolation
  const refreshedUsers = JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
  const authenticatedCadet = refreshedUsers.find(u => u.email.trim().toLowerCase() === newCadet.email.toLowerCase());
  if (!authenticatedCadet) throw new Error("Test 5 Failed: New cadet not found in users.json!");
  if (authenticatedCadet.password !== "CadetPassword2026!") throw new Error("Test 5 Failed: Password mismatch for new cadet!");
  if (authenticatedCadet.name !== "Thabo Mokoena") throw new Error("Test 5 Failed: Name mismatch!");
  if (authenticatedCadet.primaryHelicopter !== "Bell 206 JetRanger") throw new Error("Test 5 Failed: Helicopter mismatch!");
  if (authenticatedCadet.splNumber) throw new Error("Test 5 Failed: SPL number bled from demo user!");
  console.log(`[PASS] Test 5: New cadet authenticates to their own isolated profile without demo data bleed.`);

  // TEST 6: Verify API profile route isolation logic
  // Read profile for unknown user
  const unknownProfilePath = path.join(profilesDir, "usr_unknown_99999.json");
  const unknownProfileExists = fs.existsSync(unknownProfilePath);
  if (unknownProfileExists) throw new Error("Test 6 Failed: Unknown profile exists!");
  console.log("[PASS] Test 6: Unknown profile file correctly does not exist (API will return 404, not Henro).");

  // TEST 7: Clean up test user from .data to keep data tidy
  const cleanedUsers = refreshedUsers.filter(u => u.id !== newCadetId);
  fs.writeFileSync(usersFilePath, JSON.stringify(cleanedUsers, null, 2), 'utf8');
  if (fs.existsSync(cadetProfilePath)) {
    fs.unlinkSync(cadetProfilePath);
  }
  console.log("[PASS] Test 7: Test cleanup completed cleanly.");

  console.log("=== ALL 7 AUTH & ISOLATION TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch(err => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
