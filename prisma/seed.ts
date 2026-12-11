import { PrismaClient, DriveStatus, PlacementType, RoundType, Difficulty, ModerationStatus, ResourceType } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Campus Drives Platform database...");

  const departments = await Promise.all([
    prisma.department.upsert({
      where: { code: "CSE" },
      update: {},
      create: { code: "CSE", name: "Computer Science & Engineering" },
    }),
    prisma.department.upsert({
      where: { code: "IT" },
      update: {},
      create: { code: "IT", name: "Information Technology" },
    }),
    prisma.department.upsert({
      where: { code: "ECE" },
      update: {},
      create: { code: "ECE", name: "Electronics & Communication Engineering" },
    }),
    prisma.department.upsert({
      where: { code: "EEE" },
      update: {},
      create: { code: "EEE", name: "Electrical & Electronics Engineering" },
    }),
    prisma.department.upsert({
      where: { code: "MECH" },
      update: {},
      create: { code: "MECH", name: "Mechanical Engineering" },
    }),
    prisma.department.upsert({
      where: { code: "AIDS" },
      update: {},
      create: { code: "AIDS", name: "Artificial Intelligence & Data Science" },
    }),
  ]);

  const deptByCode = Object.fromEntries(departments.map((d) => [d.code, d]));

  const seedUser = await prisma.user.upsert({
    where: { email: "placement.cell@campus.local" },
    update: {},
    create: {
      id: "seed-placement-cell",
      name: "Placement Cell Coordinator",
      email: "placement.cell@campus.local",
      emailVerified: true,
      role: "ADMIN",
      departmentId: deptByCode["CSE"].id,
    },
  });

  const zoho = await prisma.company.upsert({
    where: { name: "Zoho Corporation" },
    update: {},
    create: {
      name: "Zoho Corporation",
      website: "https://www.zoho.com/careers/",
      description:
        "Enterprise SaaS suite built from India. Known for strong C/Java/DSA rounds and low-level system design interviews.",
    },
  });

  const freshworks = await prisma.company.upsert({
    where: { name: "Freshworks" },
    update: {},
    create: {
      name: "Freshworks",
      website: "https://www.freshworks.com/company/careers/",
      description:
        "Cloud customer and employee engagement software. Focuses on problem solving, web fundamentals, and clean code.",
    },
  });

  const tcs = await prisma.company.upsert({
    where: { name: "TCS Digital" },
    update: {},
    create: {
      name: "TCS Digital",
      website: "https://www.tcs.com/careers",
      description:
        "Mass + digital campus hiring with aptitude, coding, and technical + HR panel interviews.",
    },
  });

  const existingDrivesCount = await prisma.drive.count();
  if (existingDrivesCount === 0) {
    const now = new Date();
    const in10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    const in6Days = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
    const in20Days = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000);
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const lastYear = new Date(now.getFullYear() - 1, 8, 18);
    const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);

    // Upcoming Drive 1: Zoho
    await prisma.drive.create({
      data: {
        companyId: zoho.id,
        roleTitle: "Software Developer (Intern + PPO)",
        driveDate: in10Days,
        registrationDeadline: in6Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.INTERN_PPO,
        package: "8.4 LPA",
        stipend: "₹25,000 / month",
        internshipDuration: "6 months",
        minCgpa: 7.0,
        arrearsAllowed: false,
        notes: "Bring 2 copies of updated resume. Round 1 is offline aptitude + C output tracing.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
            { departmentId: deptByCode["ECE"].id },
          ],
        },
        rounds: {
          create: [
            { roundNumber: 1, type: RoundType.APTITUDE, description: "C output tracing & quantitative aptitude" },
            { roundNumber: 2, type: RoundType.CODING, description: "Short algorithmic problems without STL" },
            { roundNumber: 3, type: RoundType.CODING, description: "Console-based application design (3 hours)" },
            { roundNumber: 4, type: RoundType.TECHNICAL, description: "DSA, DBMS, OS & project deep dive" },
            { roundNumber: 5, type: RoundType.HR, description: "Culture fit & willingness to relocate" },
          ],
        },
      },
    });

    // Upcoming Drive 2: Freshworks
    await prisma.drive.create({
      data: {
        companyId: freshworks.id,
        roleTitle: "Associate Software Engineer",
        driveDate: in20Days,
        registrationDeadline: in14Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.FULL_TIME,
        package: "12.0 LPA",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes: "Focus on arrays, trees, REST APIs, and SQL joins.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
          ],
        },
        rounds: {
          create: [
            { roundNumber: 1, type: RoundType.CODING, description: "Online coding assessment (2 medium DSA problems + 15 MCQs)" },
            { roundNumber: 2, type: RoundType.TECHNICAL, description: "Live problem solving + DBMS/OOPS" },
            { roundNumber: 3, type: RoundType.HR, description: "Behavioral & team fit" },
          ],
        },
      },
    });

    // Past Drive 1: Zoho (with approved + pending questions)
    const pastZoho = await prisma.drive.create({
      data: {
        companyId: zoho.id,
        roleTitle: "Member Technical Staff",
        driveDate: lastYear,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "8.4 LPA",
        stipend: "₹20,000 / month",
        internshipDuration: "6 months",
        studentsPlaced: 14,
        minCgpa: 6.5,
        arrearsAllowed: true,
        notes: "Strong emphasis on modular console design in Round 3.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
          ],
        },
      },
    });

    const zohoR1 = await prisma.round.create({
      data: {
        driveId: pastZoho.id,
        roundNumber: 1,
        type: RoundType.APTITUDE,
        description: "10 C pointer/recursion questions + 10 aptitude MCQs",
      },
    });
    const zohoR2 = await prisma.round.create({
      data: {
        driveId: pastZoho.id,
        roundNumber: 2,
        type: RoundType.CODING,
        description: "5 medium array/string/matrix problems on paper & machine",
      },
    });
    const zohoR3 = await prisma.round.create({
      data: {
        driveId: pastZoho.id,
        roundNumber: 3,
        type: RoundType.CODING,
        description: "Taxi Booking / Railway Reservation console app in 2.5 hrs",
      },
    });
    const zohoR4 = await prisma.round.create({
      data: {
        driveId: pastZoho.id,
        roundNumber: 4,
        type: RoundType.TECHNICAL,
        description: "DBMS normalization, OS deadlocks, and project architecture",
      },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: zohoR1.id,
          text: "Trace output of nested C pointer arithmetic with static variables inside a recursive function.",
          topicTags: ["C", "Pointers", "Recursion"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: zohoR2.id,
          text: "Given a matrix sorted row-wise and column-wise, search for a target element in O(m + n) time without extra space.",
          topicTags: ["DSA", "Matrix", "Searching"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: zohoR2.id,
          text: "Reverse words in a string while keeping punctuation positions intact, without using built-in split functions.",
          topicTags: ["DSA", "Strings"],
          difficulty: Difficulty.EASY,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: zohoR3.id,
          text: "Design a Call Taxi Booking console application tracking 4 taxis, hourly earnings, pickup/drop points A-F, and nearest free taxi tie-breaking.",
          topicTags: ["LLD", "OOP", "System Design"],
          difficulty: Difficulty.HARD,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: zohoR4.id,
          text: "Explain 3NF vs BCNF with a real example from your final-year project schema.",
          topicTags: ["DBMS", "SQL"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: zohoR4.id,
          text: "What happens internally when you type a URL and hit Enter? Explain DNS, TCP handshake, and HTTP.",
          topicTags: ["Networking", "OS"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.PENDING,
        },
      ],
    });

    // Past Drive 2: TCS Digital
    const pastTcs = await prisma.drive.create({
      data: {
        companyId: tcs.id,
        roleTitle: "Systems Engineer (Digital)",
        driveDate: sixMonthsAgo,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "7.0 LPA",
        studentsPlaced: 38,
        minCgpa: 6.0,
        arrearsAllowed: false,
        eligibleDepartments: {
          create: departments.map((d) => ({ departmentId: d.id })),
        },
      },
    });

    const tcsR1 = await prisma.round.create({
      data: {
        driveId: pastTcs.id,
        roundNumber: 1,
        type: RoundType.APTITUDE,
        description: "NQT Foundation + Advanced Quantitative & Logical Reasoning",
      },
    });
    const tcsR2 = await prisma.round.create({
      data: {
        driveId: pastTcs.id,
        roundNumber: 2,
        type: RoundType.CODING,
        description: "2 coding questions (1 easy, 1 medium DP/sliding window)",
      },
    });
    const tcsR3 = await prisma.round.create({
      data: {
        driveId: pastTcs.id,
        roundNumber: 3,
        type: RoundType.TECHNICAL,
        description: "Combined Technical + Managerial + HR panel",
      },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: tcsR1.id,
          text: "Time & work + permutation questions involving circular seating arrangements.",
          topicTags: ["Aptitude", "Quant"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: tcsR2.id,
          text: "Find the length of the longest subarray with sum equal to K using prefix sum and hash map.",
          topicTags: ["DSA", "Hashing", "Arrays"],
          difficulty: Difficulty.MEDIUM,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: tcsR3.id,
          text: "Write an SQL query to find the second highest salary in each department.",
          topicTags: ["SQL", "DBMS"],
          difficulty: Difficulty.EASY,
          submittedById: seedUser.id,
          status: ModerationStatus.APPROVED,
        },
      ],
    });

    // Seed Resources
    await prisma.resource.createMany({
      data: [
        {
          companyId: zoho.id,
          title: "Zoho Round 3 Console App Practice Checklist",
          type: ResourceType.NOTE,
          content:
            "Practice building menu-driven console apps cleanly in Java/C++ without external libraries: 1) Call Taxi Booking, 2) Railway Ticket Reservation (RAC/Waiting list), 3) Gift Card / Wallet System, 4) Maze Runner shortest path.",
          topicTags: ["LLD", "OOP", "System Design"],
          uploadedById: seedUser.id,
        },
        {
          companyId: zoho.id,
          title: "GeeksforGeeks Zoho Interview Archives",
          type: ResourceType.LINK,
          url: "https://www.geeksforgeeks.org/zoho-interview-experience-set/",
          topicTags: ["DSA", "C", "Aptitude"],
          uploadedById: seedUser.id,
        },
        {
          companyId: freshworks.id,
          title: "SQL Joins & Indexing Quick Sheet",
          type: ResourceType.NOTE,
          content:
            "Review INNER vs LEFT JOIN edge cases with NULLs, composite B-Tree index column ordering, and N+1 query mitigation in REST APIs.",
          topicTags: ["SQL", "DBMS", "Backend"],
          uploadedById: seedUser.id,
        },
        {
          companyId: tcs.id,
          title: "TCS NQT Official Syllabus & Prep Guide",
          type: ResourceType.LINK,
          url: "https://www.tcs.com/careers/india/tcs-fresher-hiring-nqt",
          topicTags: ["Aptitude", "DSA"],
          uploadedById: seedUser.id,
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
