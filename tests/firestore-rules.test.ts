import fs from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "vescio-vector-rules-test";
const TENANT_A = "tenant-A";
const TENANT_B = "tenant-B";

let testEnv: RulesTestEnvironment;

async function seedMultiTenantFixtures() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();

    // Seed Tenant A root & role memberships
    await setDoc(doc(adminDb, "tenants", TENANT_A), {
      name: "Tenant A Academy",
      memberEmails: ["admin-a@tenant-a.test", "coach-a@tenant-a.test"],
      roleMap: {
        "uid-admin-a": "Academy Manager",
        "admin-a@tenant-a.test": "Academy Manager",
        "uid-coach-a": "Coach",
        "coach-a@tenant-a.test": "Coach",
      },
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "users", "uid-admin-a"), {
      id: "uid-admin-a",
      name: "Admin A",
      email: "admin-a@tenant-a.test",
      role: "Academy Manager",
      uiRole: "Academy Manager",
      active: true,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "users", "uid-coach-a"), {
      id: "uid-coach-a",
      name: "Coach A",
      email: "coach-a@tenant-a.test",
      role: "Coach",
      uiRole: "Coach",
      active: true,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "public", "auth_lookup"), {
      usernameMap: {
        admin_a: "admin-a@tenant-a.test",
      },
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "players", "player-a1"), {
      id: "player-a1",
      name: "Adam Khoury",
      branch: "Main Campus",
      fee: 140,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "branches", "branch-a1"), {
      id: "branch-a1",
      name: "Tenant A Main Campus",
      city: "Beirut",
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "ledger", "led-a1"), {
      id: "led-a1",
      account: "Player Fees",
      type: "Revenue",
      amount: 140,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "sessions", "sess-a1"), {
      id: "sess-a1",
      title: "U-16 Practice",
      coachId: "uid-coach-a",
      status: "Planned",
    });

    await setDoc(doc(adminDb, "tenants", TENANT_A, "workshops", "ws-a1"), {
      id: "ws-a1",
      title: "Ball-Screen Defense Symposium",
      attendeeIds: [],
    });

    // Seed Tenant B root & documents
    await setDoc(doc(adminDb, "tenants", TENANT_B), {
      name: "Tenant B Academy",
      memberEmails: ["admin-b@tenant-b.test"],
      roleMap: {
        "uid-admin-b": "Academy Manager",
        "admin-b@tenant-b.test": "Academy Manager",
      },
    });

    await setDoc(doc(adminDb, "tenants", TENANT_B, "users", "uid-admin-b"), {
      id: "uid-admin-b",
      name: "Admin B",
      email: "admin-b@tenant-b.test",
      role: "Academy Manager",
      uiRole: "Academy Manager",
      active: true,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_B, "players", "player-b1"), {
      id: "player-b1",
      name: "Tenant B Athlete",
      branch: "North Branch",
      fee: 150,
    });

    await setDoc(doc(adminDb, "tenants", TENANT_B, "branches", "branch-b1"), {
      id: "branch-b1",
      name: "Tenant B North Branch",
      city: "Tripoli",
    });

    await setDoc(doc(adminDb, "tenants", TENANT_B, "ledger", "led-b1"), {
      id: "led-b1",
      account: "Player Fees",
      type: "Revenue",
      amount: 150,
    });
  });
}

describe("Firestore Security Rules Multi-Tenant & RBAC Verification", () => {
  beforeAll(async () => {
    const rulesPath = path.resolve(process.cwd(), "firestore.rules");
    const rules = fs.readFileSync(rulesPath, "utf8");

    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: "127.0.0.1",
        port: 8080,
        rules,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await seedMultiTenantFixtures();
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  it("1. Unauthenticated Access: denies reading/writing tenants, users, players, or ledger without auth (except explicitly public paths)", async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();

    // Unauthenticated reads must fail
    await assertFails(getDoc(doc(unauthDb, "tenants", TENANT_A)));
    await assertFails(getDoc(doc(unauthDb, "users", "uid-admin-a")));
    await assertFails(getDoc(doc(unauthDb, "tenants", TENANT_A, "users", "uid-admin-a")));
    await assertFails(getDoc(doc(unauthDb, "tenants", TENANT_A, "players", "player-a1")));
    await assertFails(getDoc(doc(unauthDb, "tenants", TENANT_A, "ledger", "led-a1")));

    // Unauthenticated writes must fail
    await assertFails(
      setDoc(doc(unauthDb, "tenants", TENANT_A, "players", "hack-player"), {
        name: "Unauthorized Player",
      }),
    );
    await assertFails(
      setDoc(doc(unauthDb, "tenants", TENANT_A, "ledger", "hack-ledger"), {
        amount: 99999,
      }),
    );
    await assertFails(
      setDoc(doc(unauthDb, "tenants", TENANT_A, "users", "hack-user"), {
        role: "Super Admin",
      }),
    );

    // Explicitly public auth_lookup read is allowed, but unauthenticated write must fail
    await assertSucceeds(getDoc(doc(unauthDb, "tenants", TENANT_A, "public", "auth_lookup")));
    await assertFails(
      setDoc(doc(unauthDb, "tenants", TENANT_A, "public", "auth_lookup"), {
        usernameMap: { hacked: "evil@test.com" },
      }),
    );
  });

  it("2. Cross-Tenant Isolation: denies Authenticated Admin of tenant-A from reading, updating, or deleting any document in tenant-B", async () => {
    const tenantAAdminDb = testEnv
      .authenticatedContext("uid-admin-a", {
        email: "admin-a@tenant-a.test",
        firebase: { sign_in_provider: "password" },
      })
      .firestore();

    // Cross-tenant reads in tenant-B must fail
    await assertFails(getDoc(doc(tenantAAdminDb, "tenants", TENANT_B)));
    await assertFails(getDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "players", "player-b1")));
    await assertFails(getDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "ledger", "led-b1")));
    await assertFails(getDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "branches", "branch-b1")));
    await assertFails(getDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "users", "uid-admin-b")));

    // Cross-tenant updates in tenant-B must fail
    await assertFails(
      updateDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "players", "player-b1"), {
        fee: 0,
      }),
    );
    await assertFails(
      updateDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "ledger", "led-b1"), {
        amount: 0,
      }),
    );

    // Cross-tenant deletes in tenant-B must fail
    await assertFails(deleteDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "players", "player-b1")));
    await assertFails(deleteDoc(doc(tenantAAdminDb, "tenants", TENANT_B, "branches", "branch-b1")));
  });

  it("3. Coach Privilege Escalation: denies Authenticated coach in tenant-A from writing to ledger, modifying branches, or changing user roles", async () => {
    const coachADb = testEnv
      .authenticatedContext("uid-coach-a", {
        email: "coach-a@tenant-a.test",
        firebase: { sign_in_provider: "password" },
      })
      .firestore();

    // Coach reading or writing financial ledger must fail
    await assertFails(getDoc(doc(coachADb, "tenants", TENANT_A, "ledger", "led-a1")));
    await assertFails(
      setDoc(doc(coachADb, "tenants", TENANT_A, "ledger", "led-coach-escalate"), {
        id: "led-coach-escalate",
        account: "Coach Payroll Expense",
        type: "Expense",
        amount: 5000,
      }),
    );

    // Coach modifying or deleting branches must fail
    await assertFails(
      updateDoc(doc(coachADb, "tenants", TENANT_A, "branches", "branch-a1"), {
        name: "Hacked Branch Name",
      }),
    );
    await assertFails(deleteDoc(doc(coachADb, "tenants", TENANT_A, "branches", "branch-a1")));

    // Coach escalating their own role or changing another user's role must fail
    await assertFails(
      updateDoc(doc(coachADb, "tenants", TENANT_A, "users", "uid-coach-a"), {
        role: "Super Admin",
      }),
    );
    await assertFails(
      updateDoc(doc(coachADb, "tenants", TENANT_A, "users", "uid-admin-a"), {
        role: "Staff",
      }),
    );
    await assertFails(
      updateDoc(doc(coachADb, "tenants", TENANT_A), {
        "roleMap.uid-coach-a": "Super Admin",
      }),
    );
  });

  it("4. Authorized Role Access: allows Authenticated Admin / Super Admin in tenant-A to read and write within tenant-A", async () => {
    const tenantAAdminDb = testEnv
      .authenticatedContext("uid-admin-a", {
        email: "admin-a@tenant-a.test",
        firebase: { sign_in_provider: "password" },
      })
      .firestore();

    // Admin reads within tenant-A must succeed
    await assertSucceeds(getDoc(doc(tenantAAdminDb, "tenants", TENANT_A)));
    await assertSucceeds(getDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "players", "player-a1")));
    await assertSucceeds(getDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "ledger", "led-a1")));
    await assertSucceeds(getDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "branches", "branch-a1")));

    // Admin writes within tenant-A must succeed
    await assertSucceeds(
      setDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "players", "player-a2"), {
        id: "player-a2",
        name: "Jude Saliba",
        branch: "Main Campus",
        fee: 120,
      }),
    );
    await assertSucceeds(
      setDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "ledger", "led-a2"), {
        id: "led-a2",
        account: "Tuition",
        type: "Revenue",
        amount: 120,
      }),
    );
    await assertSucceeds(
      updateDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "branches", "branch-a1"), {
        operatingHours: "08:00 - 22:30",
      }),
    );
    await assertSucceeds(
      setDoc(doc(tenantAAdminDb, "tenants", TENANT_A, "users", "uid-staff-a"), {
        id: "uid-staff-a",
        name: "Front Desk Staff",
        email: "staff-a@tenant-a.test",
        role: "Staff",
        active: true,
      }),
    );
  });

  it("5. Role-Scoped Writes: allows Authenticated coach in tenant-A to read sessions, submit attendance, and confirm workshop attendance", async () => {
    const coachADb = testEnv
      .authenticatedContext("uid-coach-a", {
        email: "coach-a@tenant-a.test",
        firebase: { sign_in_provider: "password" },
      })
      .firestore();

    // Coach reading sessions and workshops in tenant-A must succeed
    await assertSucceeds(getDoc(doc(coachADb, "tenants", TENANT_A, "sessions", "sess-a1")));
    await assertSucceeds(getDoc(doc(coachADb, "tenants", TENANT_A, "workshops", "ws-a1")));

    // Coach updating session check-in status and submitting attendance in tenant-A must succeed
    await assertSucceeds(
      updateDoc(doc(coachADb, "tenants", TENANT_A, "sessions", "sess-a1"), {
        coachAttendance: "Present",
        status: "Completed",
      }),
    );
    await assertSucceeds(
      setDoc(doc(coachADb, "tenants", TENANT_A, "attendance", "sess-a1"), {
        id: "sess-a1",
        records: {
          "player-a1": "Present",
        },
      }),
    );

    // Coach confirming workshop attendance via setDoc({ merge: true }) must succeed
    await assertSucceeds(
      setDoc(
        doc(coachADb, "tenants", TENANT_A, "workshops", "ws-a1"),
        {
          id: "ws-a1",
          title: "Ball-Screen Defense Symposium",
          attendeeIds: ["uid-coach-a"],
          attendance: { "uid-coach-a": "Present" },
        },
        { merge: true },
      ),
    );
  });

  it("6. RBA Demo Anonymous Sandbox Isolation: allows Anonymous Auth user to read/write ONLY inside tenants/rba-demo/** and strictly blocks access to tenants/tenant-A/** or global collections", async () => {
    const anonDb = testEnv
      .authenticatedContext("uid-anon-rba-tester", {
        firebase: { sign_in_provider: "anonymous" },
      })
      .firestore();

    // Anonymous user CAN read and write root and all subcollections inside tenants/rba-demo/**
    await assertSucceeds(
      setDoc(doc(anonDb, "tenants", "rba-demo"), {
        academy: { name: "RBA Basketball Academy", currency: "USD" },
      }),
    );
    await assertSucceeds(getDoc(doc(anonDb, "tenants", "rba-demo")));

    await assertSucceeds(
      setDoc(doc(anonDb, "tenants", "rba-demo", "players", "rba-p-1"), {
        id: "rba-p-1",
        name: "Rami Haddad",
        branch: "RBA Main Campus",
        fee: 150,
      }),
    );
    await assertSucceeds(getDoc(doc(anonDb, "tenants", "rba-demo", "players", "rba-p-1")));

    await assertSucceeds(
      setDoc(doc(anonDb, "tenants", "rba-demo", "ledger", "rba-led-1"), {
        id: "rba-led-1",
        account: "Player Tuition",
        type: "Revenue",
        amount: 150,
      }),
    );
    await assertSucceeds(getDoc(doc(anonDb, "tenants", "rba-demo", "ledger", "rba-led-1")));

    await assertSucceeds(
      setDoc(
        doc(anonDb, "tenants", "rba-demo", "workshops", "rba-ws-1"),
        {
          id: "rba-ws-1",
          title: "RBA Technical Symposium: Modern European Ball-Screen Defense",
          attendeeIds: ["rba-c-1"],
        },
        { merge: true },
      ),
    );
    await assertSucceeds(getDoc(doc(anonDb, "tenants", "rba-demo", "workshops", "rba-ws-1")));

    // Anonymous user CANNOT read or write any document in tenants/tenant-A/** or tenants/tenant-B/**
    await assertFails(getDoc(doc(anonDb, "tenants", TENANT_A)));
    await assertFails(getDoc(doc(anonDb, "tenants", TENANT_A, "players", "player-a1")));
    await assertFails(getDoc(doc(anonDb, "tenants", TENANT_A, "ledger", "led-a1")));
    await assertFails(getDoc(doc(anonDb, "tenants", TENANT_A, "branches", "branch-a1")));
    await assertFails(getDoc(doc(anonDb, "tenants", TENANT_A, "users", "uid-admin-a")));

    await assertFails(
      setDoc(doc(anonDb, "tenants", TENANT_A, "players", "anon-escape-player"), {
        name: "Blocked Cross-Tenant Write",
      }),
    );
    await assertFails(
      updateDoc(doc(anonDb, "tenants", TENANT_A, "players", "player-a1"), {
        fee: 0,
      }),
    );
    await assertFails(deleteDoc(doc(anonDb, "tenants", TENANT_A, "players", "player-a1")));

    // Anonymous user CANNOT read or write global admin collections or academies/**
    await assertFails(getDoc(doc(anonDb, "users", "uid-admin-a")));
    await assertFails(
      setDoc(doc(anonDb, "users", "uid-anon-rba-tester"), {
        role: "Super Admin",
      }),
    );
    await assertFails(getDoc(doc(anonDb, "platformClients", "client-1")));
    await assertFails(getDoc(doc(anonDb, "master_console", "config")));
    await assertFails(getDoc(doc(anonDb, "academies", TENANT_A)));
  });

  it("7. Main System Lockdown: allows geogo3@gmail.com to read/write main tenant data (donbosco, tenant-A, users, master_console) and strictly denies unauthorized authenticated emails (intruder@example.com)", async () => {
    const geogoDb = testEnv
      .authenticatedContext("uid-geogo-master", {
        email: "geogo3@gmail.com",
        firebase: { sign_in_provider: "google.com" },
      })
      .firestore();

    // geogo3@gmail.com CAN read and write main tenant data (donbosco & tenant-A) and global admin collections
    await assertSucceeds(
      setDoc(doc(geogoDb, "tenants", "donbosco"), {
        name: "Don Bosco Academy",
      }),
    );
    await assertSucceeds(getDoc(doc(geogoDb, "tenants", "donbosco")));
    await assertSucceeds(
      setDoc(doc(geogoDb, "tenants", "donbosco", "players", "db-player-1"), {
        id: "db-player-1",
        name: "Main Tenant Athlete",
        branch: "HQ",
        fee: 150,
      }),
    );
    await assertSucceeds(getDoc(doc(geogoDb, "tenants", "donbosco", "players", "db-player-1")));
    await assertSucceeds(getDoc(doc(geogoDb, "tenants", TENANT_A, "players", "player-a1")));
    await assertSucceeds(getDoc(doc(geogoDb, "tenants", TENANT_A, "ledger", "led-a1")));
    await assertSucceeds(
      setDoc(doc(geogoDb, "users", "uid-geogo-master"), {
        email: "geogo3@gmail.com",
        role: "Super Admin",
      }),
    );
    await assertSucceeds(getDoc(doc(geogoDb, "users", "uid-geogo-master")));

    // Unauthorized authenticated user (intruder@example.com) is strictly DENIED on main tenant data
    const intruderDb = testEnv
      .authenticatedContext("uid-intruder", {
        email: "intruder@example.com",
        firebase: { sign_in_provider: "google.com" },
      })
      .firestore();

    await assertFails(getDoc(doc(intruderDb, "tenants", "donbosco")));
    await assertFails(getDoc(doc(intruderDb, "tenants", "donbosco", "players", "db-player-1")));
    await assertFails(
      setDoc(doc(intruderDb, "tenants", "donbosco", "players", "hack-player"), {
        name: "Intruder Player",
      }),
    );
    await assertFails(getDoc(doc(intruderDb, "tenants", TENANT_A)));
    await assertFails(getDoc(doc(intruderDb, "tenants", TENANT_A, "players", "player-a1")));
    await assertFails(getDoc(doc(intruderDb, "tenants", TENANT_A, "ledger", "led-a1")));
    await assertFails(
      setDoc(doc(intruderDb, "tenants", TENANT_A, "players", "intruder-player"), {
        name: "Intruder Write",
      }),
    );
    await assertFails(getDoc(doc(intruderDb, "users", "uid-geogo-master")));
    await assertFails(getDoc(doc(intruderDb, "users", "uid-intruder")));
    await assertFails(
      setDoc(doc(intruderDb, "users", "uid-intruder"), {
        email: "intruder@example.com",
        role: "Super Admin",
      }),
    );
  });
});
