import { PrismaClient, DriveStatus, PlacementType, RoundStatus, RoundType, Difficulty, ModerationStatus, ResourceType } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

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

  // Demo Student & Demo Moderator with Better Auth credential accounts
  const demoStudentPasswordHash = await hashPassword("DemoStudent@123");
  const demoStudent = await prisma.user.upsert({
    where: { email: "student.demo@campus.local" },
    update: {
      name: "Aarav Kumar (Demo Student)",
      role: "STUDENT",
      departmentId: deptByCode["CSE"].id,
      year: 2027,
      cgpa: 8.4,
    },
    create: {
      id: "demo-student-user",
      name: "Aarav Kumar (Demo Student)",
      email: "student.demo@campus.local",
      emailVerified: true,
      role: "STUDENT",
      departmentId: deptByCode["CSE"].id,
      year: 2027,
      cgpa: 8.4,
    },
  });

  await prisma.account.upsert({
    where: { id: "demo-student-credential" },
    update: { password: demoStudentPasswordHash, userId: demoStudent.id, accountId: demoStudent.id },
    create: {
      id: "demo-student-credential",
      accountId: demoStudent.id,
      providerId: "credential",
      userId: demoStudent.id,
      password: demoStudentPasswordHash,
    },
  });

  const demoModPasswordHash = await hashPassword("DemoMod@123");
  const demoModerator = await prisma.user.upsert({
    where: { email: "moderator.demo@campus.local" },
    update: {
      name: "Priya Nair (Demo Moderator)",
      role: "MODERATOR",
      departmentId: deptByCode["IT"].id,
      year: 2026,
      cgpa: 8.9,
    },
    create: {
      id: "demo-moderator-user",
      name: "Priya Nair (Demo Moderator)",
      email: "moderator.demo@campus.local",
      emailVerified: true,
      role: "MODERATOR",
      departmentId: deptByCode["IT"].id,
      year: 2026,
      cgpa: 8.9,
    },
  });

  await prisma.account.upsert({
    where: { id: "demo-moderator-credential" },
    update: { password: demoModPasswordHash, userId: demoModerator.id, accountId: demoModerator.id },
    create: {
      id: "demo-moderator-credential",
      accountId: demoModerator.id,
      providerId: "credential",
      userId: demoModerator.id,
      password: demoModPasswordHash,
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

  const chargebee = await prisma.company.upsert({
    where: { name: "Chargebee" },
    update: {},
    create: {
      name: "Chargebee",
      website: "https://www.chargebee.com/company/careers/",
      description:
        "Subscription billing & revenue growth SaaS platform. Evaluates problem solving, clean REST/SQL design, and system thinking.",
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

  // Ensure existing COMPLETED drives have rounds marked COMPLETED
  await prisma.round.updateMany({
    where: {
      drive: { status: DriveStatus.COMPLETED },
      status: RoundStatus.UPCOMING,
    },
    data: { status: RoundStatus.COMPLETED },
  });

  // Ensure at least one ONGOING drive exists for testing the 3-stage lifecycle
  const ongoingCount = await prisma.drive.count({
    where: { status: DriveStatus.ONGOING },
  });

  if (ongoingCount === 0) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    await prisma.drive.create({
      data: {
        companyId: chargebee.id,
        roleTitle: "Product Engineer (Intern + PPO)",
        driveDate: twoDaysAgo,
        status: DriveStatus.ONGOING,
        placementType: PlacementType.INTERN_PPO,
        package: "14.5 LPA",
        stipend: "₹40,000 / month",
        internshipDuration: "6 months",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes:
          "Shortlisted students for Round 3 should report to Seminar Hall B with their laptops.",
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
            {
              roundNumber: 1,
              type: RoundType.APTITUDE,
              status: RoundStatus.COMPLETED,
              roundDate: twoDaysAgo,
              shortlistedCount: 84,
              description: "Aptitude + CS fundamentals MCQ screening",
            },
            {
              roundNumber: 2,
              type: RoundType.CODING,
              status: RoundStatus.COMPLETED,
              roundDate: yesterday,
              shortlistedCount: 28,
              description: "2 DSA problems + 1 SQL query challenge",
            },
            {
              roundNumber: 3,
              type: RoundType.TECHNICAL,
              status: RoundStatus.IN_PROGRESS,
              roundDate: now,
              description: "System design, REST APIs & live coding panel",
            },
            {
              roundNumber: 4,
              type: RoundType.HR,
              status: RoundStatus.UPCOMING,
              roundDate: inTwoDays,
              description: "Final culture fit & offer discussion",
            },
          ],
        },
      },
    });
  }

  // Additional mock companies, drives, questions, and resources (idempotent)
  const amazon = await prisma.company.upsert({
    where: { name: "Amazon" },
    update: {},
    create: {
      name: "Amazon",
      website: "https://www.amazon.jobs/en/teams/university-tech",
      description:
        "Global technology & e-commerce company. Emphasizes Leadership Principles, DSA problem solving, and scalable systems.",
    },
  });

  const infosys = await prisma.company.upsert({
    where: { name: "Infosys Specialist" },
    update: {},
    create: {
      name: "Infosys Specialist",
      website: "https://www.infosys.com/careers/hackwithinfy.html",
      description:
        "Specialist Programmer & Digital Specialist Engineer roles hiring via competitive coding and deep technical rounds.",
    },
  });

  const bosch = await prisma.company.upsert({
    where: { name: "Bosch Global Software" },
    update: {},
    create: {
      name: "Bosch Global Software",
      website: "https://www.bosch-softwaretechnologies.com/en/career/",
      description:
        "Automotive, embedded, and enterprise engineering division hiring across CSE, ECE, EEE, and Mechanical.",
    },
  });

  const amazonDrivesCount = await prisma.drive.count({
    where: { companyId: amazon.id },
  });

  if (amazonDrivesCount === 0) {
    const now = new Date();
    const in8Days = new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000);
    const in4Days = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
    const tenMonthsAgo = new Date(now.getTime() - 300 * 24 * 60 * 60 * 1000);

    // Upcoming: Amazon SDE Intern
    await prisma.drive.create({
      data: {
        companyId: amazon.id,
        roleTitle: "Software Development Engineer Intern",
        driveDate: in8Days,
        registrationDeadline: in4Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.INTERNSHIP,
        stipend: "₹1,10,000 / month",
        internshipDuration: "6 months",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes:
          "Online OA covers 2 medium-hard DSA problems + work-style assessment.",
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
            {
              roundNumber: 1,
              type: RoundType.CODING,
              status: RoundStatus.UPCOMING,
              roundDate: in8Days,
              description: "90-min HackerEarth OA (2 DSA problems + debugging)",
            },
            {
              roundNumber: 2,
              type: RoundType.TECHNICAL,
              status: RoundStatus.UPCOMING,
              description: "Live DSA + CS fundamentals + Leadership Principles",
            },
          ],
        },
      },
    });

    // Past: Amazon SDE-1
    const pastAmazon = await prisma.drive.create({
      data: {
        companyId: amazon.id,
        roleTitle: "Software Development Engineer I",
        driveDate: tenMonthsAgo,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "18.0 LPA",
        stipend: "₹80,000 / month",
        internshipDuration: "6 months",
        studentsPlaced: 5,
        offerDetails:
          "18.0 LPA base CTC + relocation bonus. Includes mandatory 6-month pre-joining internship at ₹80,000/month in Bengaluru or Chennai.",
        minCgpa: 7.0,
        arrearsAllowed: false,
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
          ],
        },
      },
    });

    const amzR1 = await prisma.round.create({
      data: {
        driveId: pastAmazon.id,
        roundNumber: 1,
        type: RoundType.CODING,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 32,
        description: "Online Coding Assessment (Trees, Sliding Window, Graphs)",
      },
    });
    const amzR2 = await prisma.round.create({
      data: {
        driveId: pastAmazon.id,
        roundNumber: 2,
        type: RoundType.TECHNICAL,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 11,
        description: "Technical Interview 1 (2 live DSA problems)",
      },
    });
    const amzR3 = await prisma.round.create({
      data: {
        driveId: pastAmazon.id,
        roundNumber: 3,
        type: RoundType.HR,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 5,
        description: "Bar Raiser + Leadership Principles + System Design basics",
      },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: amzR1.id,
          text: "Given k sorted linked lists of warehouse inventory IDs, merge them into one sorted list in O(N log k) time.",
          topicTags: ["DSA", "Heap", "Linked List"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: amzR2.id,
          text: "Find the minimum time required to rot all oranges in a grid using multi-source BFS, handling unreachable cells.",
          topicTags: ["DSA", "Graphs", "BFS"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: amzR3.id,
          text: "Design an LRU Cache supporting O(1) get and put operations, and explain how you would make it thread-safe.",
          topicTags: ["LLD", "DSA", "Concurrency"],
          difficulty: Difficulty.HARD,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: amzR2.id,
          text: "Tell me about a time you disagreed with a teammate on an engineering decision and how you resolved it.",
          topicTags: ["Behavioral", "Leadership Principles"],
          difficulty: Difficulty.EASY,
          submittedById: demoStudent.id,
          status: ModerationStatus.PENDING,
        },
      ],
    });
  }

  const infosysDrivesCount = await prisma.drive.count({
    where: { companyId: infosys.id },
  });

  if (infosysDrivesCount === 0) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Ongoing Drive 2: Infosys Specialist Programmer
    await prisma.drive.create({
      data: {
        companyId: infosys.id,
        roleTitle: "Specialist Programmer (SP)",
        driveDate: yesterday,
        status: DriveStatus.ONGOING,
        placementType: PlacementType.FULL_TIME,
        package: "9.5 LPA",
        minCgpa: 6.5,
        arrearsAllowed: false,
        notes: "Technical interviews running in Placement Block Lab 2.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
          ],
        },
        rounds: {
          create: [
            {
              roundNumber: 1,
              type: RoundType.CODING,
              status: RoundStatus.COMPLETED,
              roundDate: yesterday,
              shortlistedCount: 45,
              description: "3 competitive coding problems (Greedy, DP, Graphs)",
            },
            {
              roundNumber: 2,
              type: RoundType.TECHNICAL,
              status: RoundStatus.IN_PROGRESS,
              roundDate: now,
              description: "Project architecture + DBMS + OOP live coding",
            },
            {
              roundNumber: 3,
              type: RoundType.HR,
              status: RoundStatus.UPCOMING,
              roundDate: in3Days,
              description: "Final HR & location preference discussion",
            },
          ],
        },
      },
    });
  }

  const boschDrivesCount = await prisma.drive.count({
    where: { companyId: bosch.id },
  });

  if (boschDrivesCount === 0) {
    const now = new Date();
    const in12Days = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nineMonthsAgo = new Date(now.getTime() - 270 * 24 * 60 * 60 * 1000);

    // Upcoming: Bosch
    await prisma.drive.create({
      data: {
        companyId: bosch.id,
        roleTitle: "Embedded Systems Trainee",
        driveDate: in12Days,
        registrationDeadline: in7Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.FULL_TIME,
        package: "7.5 LPA",
        minCgpa: 6.5,
        arrearsAllowed: true,
        notes: "Covers C, microcontrollers, CAN protocol, and core engineering.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
            { departmentId: deptByCode["MECH"].id },
            { departmentId: deptByCode["CSE"].id },
          ],
        },
        rounds: {
          create: [
            {
              roundNumber: 1,
              type: RoundType.APTITUDE,
              status: RoundStatus.UPCOMING,
              roundDate: in12Days,
              description: "Core ECE/EEE + Embedded C MCQ test",
            },
            {
              roundNumber: 2,
              type: RoundType.GD,
              status: RoundStatus.UPCOMING,
              description: "Group discussion on EV & mobility trends",
            },
            {
              roundNumber: 3,
              type: RoundType.TECHNICAL,
              status: RoundStatus.UPCOMING,
              description: "Embedded C, RTOS, and hardware interfacing",
            },
          ],
        },
      },
    });

    // Past: Bosch
    const pastBosch = await prisma.drive.create({
      data: {
        companyId: bosch.id,
        roleTitle: "Associate Embedded Engineer",
        driveDate: nineMonthsAgo,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "6.8 LPA",
        studentsPlaced: 19,
        offerDetails:
          "6.8 LPA CTC, 1-year training & service bond, postings in Coimbatore and Bengaluru.",
        minCgpa: 6.0,
        arrearsAllowed: true,
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
            { departmentId: deptByCode["MECH"].id },
          ],
        },
      },
    });

    const boschR1 = await prisma.round.create({
      data: {
        driveId: pastBosch.id,
        roundNumber: 1,
        type: RoundType.APTITUDE,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 62,
        description: "Aptitude + Digital Electronics & Embedded C",
      },
    });
    const boschR2 = await prisma.round.create({
      data: {
        driveId: pastBosch.id,
        roundNumber: 2,
        type: RoundType.TECHNICAL,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 24,
        description: "Embedded C pointers, interrupts, and mini-project review",
      },
    });
    await prisma.round.create({
      data: {
        driveId: pastBosch.id,
        roundNumber: 3,
        type: RoundType.HR,
        status: RoundStatus.COMPLETED,
        shortlistedCount: 19,
        description: "HR & relocation discussion",
      },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: boschR1.id,
          text: "Explain the difference between volatile and const keywords in Embedded C with a memory-mapped register example.",
          topicTags: ["Embedded C", "C"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: boschR2.id,
          text: "Compare SPI, I2C, and UART protocols in terms of speed, wiring, and multi-slave addressing.",
          topicTags: ["Embedded Systems", "Protocols"],
          difficulty: Difficulty.EASY,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
      ],
    });
  }

  // Additional study resources (check by title)
  const extraResources = [
    {
      companyId: amazon.id,
      title: "Amazon Leadership Principles Prep Guide",
      type: ResourceType.NOTE,
      content:
        "Prepare 2 STAR-format stories each for Ownership, Dive Deep, Bias for Action, and Deliver Results. Be ready for follow-up metrics on scale, latency, and trade-offs.",
      topicTags: ["Behavioral", "Leadership Principles"],
    },
    {
      companyId: amazon.id,
      title: "Striver SDE Sheet (Graphs, DP & Trees)",
      type: ResourceType.LINK,
      url: "https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/",
      topicTags: ["DSA", "Graphs", "DP"],
    },
    {
      companyId: chargebee.id,
      title: "REST API Idempotency & Webhook Design Notes",
      type: ResourceType.NOTE,
      content:
        "Review idempotency keys for payment retries, database unique constraints vs transactional outbox, and pagination cursor patterns.",
      topicTags: ["System Design", "Backend", "SQL"],
    },
    {
      companyId: bosch.id,
      title: "Embedded C & Microcontrollers Revision Sheet",
      type: ResourceType.NOTE,
      content:
        "Revise bitwise manipulation, ISR best practices, volatile registers, CAN bus arbitration, and RTOS task scheduling.",
      topicTags: ["Embedded C", "Embedded Systems"],
    },
  ];

  for (const r of extraResources) {
    const exists = await prisma.resource.findFirst({
      where: { companyId: r.companyId, title: r.title },
    });
    if (!exists) {
      await prisma.resource.create({
        data: {
          ...r,
          uploadedById: seedUser.id,
        },
      });
    }
  }

  // Seed companies & resources from the Company Resources sheet
  const sheetCompanyDefs = [
    {
      name: "Tesla",
      website: "https://www.tesla.com/careers",
      description:
        "Electric vehicles, energy storage, and robotics engineering. Evaluates embedded C/C++, firmware, power electronics, and systems problem solving.",
      irUrl: "https://ir.tesla.com",
      resources: [
        { title: "Quarterly Shareholder Update deck (PDF/slides)", tags: ["Company Research", "EV", "Pre-Placement Talk"] },
        { title: "Annual Report / 10-K (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Microsoft",
      website: "https://careers.microsoft.com",
      description:
        "Cloud, productivity, and AI software engineering. Focuses on DSA, clean modular coding, system design, and growth mindset.",
      irUrl: "https://www.microsoft.com/en-us/investor",
      resources: [
        { title: "Earnings slides (PPT/PDF)", tags: ["Company Research", "Cloud", "Pre-Placement Talk"] },
        { title: "Annual Report (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Apple",
      website: "https://www.apple.com/careers/",
      description:
        "Consumer hardware, silicon, and OS software engineering. Deep focus on CS fundamentals, OS/compilers, hardware-software co-design, and DSA.",
      irUrl: "https://investor.apple.com/investor-relations/default.aspx",
      resources: [
        { title: "Annual Report / 10-K (PDF)", tags: ["Company Research", "Financials"] },
        { title: "Quarterly earnings reports (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
      ],
    },
    {
      name: "NVIDIA",
      website: "https://www.nvidia.com/en-us/about-nvidia/careers/",
      description:
        "GPU architecture, CUDA, AI systems, and VLSI/ASIC engineering. Evaluates C/C++, computer architecture, OS, and digital design.",
      irUrl: "https://investor.nvidia.com",
      resources: [
        { title: "CFO Commentary & earnings presentation (PDF/PPT)", tags: ["Company Research", "AI", "Pre-Placement Talk"] },
        { title: "Annual Report (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Amazon",
      website: "https://www.amazon.jobs/en/teams/university-tech",
      description:
        "Global technology & e-commerce company. Emphasizes Leadership Principles, DSA problem solving, and scalable systems.",
      irUrl: "https://ir.aboutamazon.com",
      resources: [
        { title: "Quarterly earnings release (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Annual Report & Shareholder Letter (PDF)", tags: ["Company Research", "Leadership Principles"] },
      ],
    },
    {
      name: "Alphabet (Google)",
      website: "https://www.google.com/about/careers/applications/",
      description:
        "Search, Cloud, Android, and AI research. Known for algorithmic problem solving, graph/DP coding rounds, and large-scale system design.",
      irUrl: "https://abc.xyz/investor/",
      resources: [
        { title: "Earnings slides (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Annual Report / 10-K (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Netflix",
      website: "https://jobs.netflix.com/",
      description:
        "Global streaming & distributed systems engineering. Focuses on high-throughput backend systems, microservices, and culture memo alignment.",
      irUrl: "https://ir.netflix.net",
      resources: [
        { title: "Quarterly Shareholder Letter (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Earnings presentation (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Infosys",
      website: "https://www.infosys.com/careers/",
      description:
        "Global IT services and consulting hiring across engineering branches via InfyTQ, HackWithInfy, and campus drives.",
      irUrl: "https://www.infosys.com/investors.html",
      resources: [
        { title: "Investor presentation (PPT/PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Integrated Annual Report (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Tata Consultancy Services",
      website: "https://www.tcs.com/careers",
      description:
        "Enterprise IT services & digital transformation across Ninja, Digital, and Prime campus hiring tracks.",
      irUrl: "https://www.tcs.com/investor-relations",
      resources: [
        { title: "Quarterly results presentation (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Annual Report (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
    {
      name: "Reliance Industries",
      website: "https://careers.ril.com/",
      description:
        "Energy, Jio digital platforms, and industrial engineering. Recruits Graduate Engineer Trainees across MECH, EEE, ECE, CSE, and IT.",
      irUrl: "https://www.ril.com/investors",
      resources: [
        { title: "Investor presentation (PDF)", tags: ["Company Research", "Pre-Placement Talk"] },
        { title: "Integrated Annual Report (PDF)", tags: ["Company Research", "Financials"] },
      ],
    },
  ];

  const sheetCompanies: Record<string, { id: string }> = {};
  for (const def of sheetCompanyDefs) {
    const company = await prisma.company.upsert({
      where: { name: def.name },
      update: {},
      create: {
        name: def.name,
        website: def.website,
        description: def.description,
      },
    });
    sheetCompanies[def.name] = company;

    for (const resItem of def.resources) {
      const exists = await prisma.resource.findFirst({
        where: { companyId: company.id, title: resItem.title },
      });
      if (!exists) {
        await prisma.resource.create({
          data: {
            companyId: company.id,
            title: resItem.title,
            type: ResourceType.LINK,
            url: def.irUrl,
            topicTags: resItem.tags,
            uploadedById: seedUser.id,
          },
        });
      }
    }
  }

  // Additional mock drives for Microsoft, Alphabet (Google), NVIDIA, Tesla, Apple, Netflix, and Reliance Industries
  const msDrives = await prisma.drive.count({
    where: { companyId: sheetCompanies["Microsoft"].id },
  });
  if (msDrives === 0) {
    const now = new Date();
    const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
    const in9Days = new Date(now.getTime() + 9 * 24 * 60 * 60 * 1000);
    const lastYear = new Date(now.getTime() - 330 * 24 * 60 * 60 * 1000);

    await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Microsoft"].id,
        roleTitle: "Software Engineer (University Grad)",
        driveDate: in15Days,
        registrationDeadline: in9Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.FULL_TIME,
        package: "45.0 LPA",
        eligibleBatch: "2024 - 2028",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes: "Codility OA followed by 3 onsite technical + AA interviews.",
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
            { roundNumber: 1, type: RoundType.CODING, status: RoundStatus.UPCOMING, roundDate: in15Days, description: "2 medium-hard Codility problems (100 mins)" },
            { roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.UPCOMING, description: "DSA & Problem Solving Interview" },
            { roundNumber: 3, type: RoundType.TECHNICAL, status: RoundStatus.UPCOMING, description: "Low-level design & OS/DBMS" },
            { roundNumber: 4, type: RoundType.HR, status: RoundStatus.UPCOMING, description: "As-Appropriate (AA) engineering + culture round" },
          ],
        },
      },
    });

    const pastMs = await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Microsoft"].id,
        roleTitle: "Software Engineer",
        driveDate: lastYear,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "45.0 LPA",
        studentsPlaced: 7,
        offerDetails: "45 LPA CTC (includes base + stocks + joining bonus) for Hyderabad & Bengaluru IDC.",
        eligibleBatch: "2022 - 2026",
        minCgpa: 7.0,
        arrearsAllowed: false,
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
          ],
        },
      },
    });

    const msR1 = await prisma.round.create({
      data: { driveId: pastMs.id, roundNumber: 1, type: RoundType.CODING, status: RoundStatus.COMPLETED, shortlistedCount: 40, description: "Codility 2-question assessment" },
    });
    const msR2 = await prisma.round.create({
      data: { driveId: pastMs.id, roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.COMPLETED, shortlistedCount: 15, description: "Live coding + trees/graphs" },
    });
    await prisma.round.create({
      data: { driveId: pastMs.id, roundNumber: 3, type: RoundType.HR, status: RoundStatus.COMPLETED, shortlistedCount: 7, description: "AA Design & Behavioral" },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: msR1.id,
          text: "Find the minimum number of swaps required to make a string a palindrome (return -1 if impossible).",
          topicTags: ["DSA", "Greedy", "Strings"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: msR2.id,
          text: "Serialize and deserialize a binary tree, and discuss how you would handle skewed trees.",
          topicTags: ["DSA", "Trees", "System Design"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: msR2.id,
          text: "Design a rate limiter for an API gateway using sliding window log vs token bucket.",
          topicTags: ["System Design", "Backend"],
          difficulty: Difficulty.HARD,
          submittedById: demoStudent.id,
          status: ModerationStatus.PENDING,
        },
      ],
    });
  }

  const googleDrives = await prisma.drive.count({
    where: { companyId: sheetCompanies["Alphabet (Google)"].id },
  });
  if (googleDrives === 0) {
    const now = new Date();
    const in18Days = new Date(now.getTime() + 18 * 24 * 60 * 60 * 1000);
    const in11Days = new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000);
    const lastYear = new Date(now.getTime() - 310 * 24 * 60 * 60 * 1000);

    await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Alphabet (Google)"].id,
        roleTitle: "Software Engineering Intern (Summer)",
        driveDate: in18Days,
        registrationDeadline: in11Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.INTERNSHIP,
        stipend: "₹1,25,000 / month",
        internshipDuration: "12 weeks",
        eligibleBatch: "2025 - 2029",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes: "Focus heavily on graphs, DP, tries, and clean time/space complexity analysis.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
          ],
        },
        rounds: {
          create: [
            { roundNumber: 1, type: RoundType.CODING, status: RoundStatus.UPCOMING, roundDate: in18Days, description: "Google Online Challenge (2 DSA problems)" },
            { roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.UPCOMING, description: "45-min Google Doc coding interview 1" },
            { roundNumber: 3, type: RoundType.TECHNICAL, status: RoundStatus.UPCOMING, description: "45-min Google Doc coding interview 2" },
          ],
        },
      },
    });

    const pastGoogle = await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Alphabet (Google)"].id,
        roleTitle: "Software Engineer L3",
        driveDate: lastYear,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.FULL_TIME,
        package: "32.0 LPA",
        studentsPlaced: 4,
        offerDetails: "32 LPA base + annual bonus + GSU equity grant for Bengaluru / Hyderabad.",
        eligibleBatch: "2022 - 2026",
        minCgpa: 7.5,
        arrearsAllowed: false,
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
            { departmentId: deptByCode["AIDS"].id },
          ],
        },
      },
    });

    const gR1 = await prisma.round.create({
      data: { driveId: pastGoogle.id, roundNumber: 1, type: RoundType.CODING, status: RoundStatus.COMPLETED, shortlistedCount: 22, description: "GOC Online Challenge" },
    });
    const gR2 = await prisma.round.create({
      data: { driveId: pastGoogle.id, roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.COMPLETED, shortlistedCount: 4, description: "2 back-to-back DSA interviews" },
    });

    await prisma.question.createMany({
      data: [
        {
          roundId: gR1.id,
          text: "Find the shortest path in a weighted directed graph with at most K discounted edges (modified Dijkstra).",
          topicTags: ["DSA", "Graphs", "DP"],
          difficulty: Difficulty.HARD,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: gR2.id,
          text: "Design an autocomplete search system returning the top 5 most frequent queries for a typed prefix.",
          topicTags: ["DSA", "Trie", "System Design"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
      ],
    });
  }

  const nvidiaDrives = await prisma.drive.count({
    where: { companyId: sheetCompanies["NVIDIA"].id },
  });
  if (nvidiaDrives === 0) {
    const now = new Date();
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const in2Days = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    await prisma.drive.create({
      data: {
        companyId: sheetCompanies["NVIDIA"].id,
        roleTitle: "Systems & ASIC Software Engineer",
        driveDate: twoDaysAgo,
        status: DriveStatus.ONGOING,
        placementType: PlacementType.INTERN_PPO,
        package: "28.0 LPA",
        stipend: "₹75,000 / month",
        internshipDuration: "6 months",
        eligibleBatch: "2024 - 2028",
        minCgpa: 7.5,
        arrearsAllowed: false,
        notes: "Shortlisted candidates for Technical Round 3 check Placement Hall 1.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
          ],
        },
        rounds: {
          create: [
            { roundNumber: 1, type: RoundType.APTITUDE, status: RoundStatus.COMPLETED, roundDate: twoDaysAgo, shortlistedCount: 54, description: "C pointers, OS, Digital Logic & Computer Architecture MCQs" },
            { roundNumber: 2, type: RoundType.CODING, status: RoundStatus.COMPLETED, roundDate: yesterday, shortlistedCount: 18, description: "Bit manipulation & memory management coding round" },
            { roundNumber: 3, type: RoundType.TECHNICAL, status: RoundStatus.IN_PROGRESS, roundDate: now, description: "Deep dive on OS kernels, Verilog/C++, and cache coherence" },
            { roundNumber: 4, type: RoundType.HR, status: RoundStatus.UPCOMING, roundDate: in2Days, description: "Hiring manager & culture discussion" },
          ],
        },
      },
    });
  }

  const teslaDrives = await prisma.drive.count({
    where: { companyId: sheetCompanies["Tesla"].id },
  });
  if (teslaDrives === 0) {
    const now = new Date();
    const pastDate = new Date(now.getTime() - 220 * 24 * 60 * 60 * 1000);
    const pastTesla = await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Tesla"].id,
        roleTitle: "Firmware & Embedded Systems Intern",
        driveDate: pastDate,
        status: DriveStatus.COMPLETED,
        placementType: PlacementType.INTERNSHIP,
        stipend: "₹90,000 / month",
        internshipDuration: "6 months",
        studentsPlaced: 3,
        offerDetails: "6-month paid firmware internship with PPO evaluation based on BMS CAN stack project.",
        eligibleBatch: "2023 - 2027",
        minCgpa: 7.5,
        arrearsAllowed: false,
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["EEE"].id },
            { departmentId: deptByCode["CSE"].id },
          ],
        },
      },
    });
    const tR1 = await prisma.round.create({
      data: { driveId: pastTesla.id, roundNumber: 1, type: RoundType.CODING, status: RoundStatus.COMPLETED, shortlistedCount: 16, description: "Embedded C bit-packing & circular buffer coding" },
    });
    const tR2 = await prisma.round.create({
      data: { driveId: pastTesla.id, roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.COMPLETED, shortlistedCount: 5, description: "RTOS, SPI/CAN debugging, and pointer arithmetic" },
    });
    await prisma.round.create({
      data: { driveId: pastTesla.id, roundNumber: 3, type: RoundType.HR, status: RoundStatus.COMPLETED, shortlistedCount: 3, description: "Team fit" },
    });
    await prisma.question.createMany({
      data: [
        {
          roundId: tR1.id,
          text: "Implement a lock-free ring buffer in C for single-producer single-consumer UART ISR communication.",
          topicTags: ["Embedded C", "Concurrency", "Data Structures"],
          difficulty: Difficulty.HARD,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
        {
          roundId: tR2.id,
          text: "How does priority inversion happen in an RTOS and how does priority inheritance solve it?",
          topicTags: ["RTOS", "OS", "Embedded Systems"],
          difficulty: Difficulty.MEDIUM,
          submittedById: demoStudent.id,
          status: ModerationStatus.APPROVED,
        },
      ],
    });
  }

  const relianceDrives = await prisma.drive.count({
    where: { companyId: sheetCompanies["Reliance Industries"].id },
  });
  if (relianceDrives === 0) {
    const now = new Date();
    const in16Days = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
    const in10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    await prisma.drive.create({
      data: {
        companyId: sheetCompanies["Reliance Industries"].id,
        roleTitle: "Graduate Engineer Trainee (GET)",
        driveDate: in16Days,
        registrationDeadline: in10Days,
        status: DriveStatus.UPCOMING,
        placementType: PlacementType.FULL_TIME,
        package: "9.0 LPA",
        eligibleBatch: "2024 - 2028",
        minCgpa: 6.5,
        arrearsAllowed: false,
        notes: "Aptitude + core domain test across Mechanical, Electrical, Electronics, and Jio Digital Software.",
        eligibleDepartments: {
          create: [
            { departmentId: deptByCode["MECH"].id },
            { departmentId: deptByCode["EEE"].id },
            { departmentId: deptByCode["ECE"].id },
            { departmentId: deptByCode["CSE"].id },
            { departmentId: deptByCode["IT"].id },
          ],
        },
        rounds: {
          create: [
            { roundNumber: 1, type: RoundType.APTITUDE, status: RoundStatus.UPCOMING, roundDate: in16Days, description: "Quantitative aptitude + branch core test" },
            { roundNumber: 2, type: RoundType.TECHNICAL, status: RoundStatus.UPCOMING, description: "Technical panel interview" },
            { roundNumber: 3, type: RoundType.HR, status: RoundStatus.UPCOMING, description: "HR & plant/office allocation" },
          ],
        },
      },
    });
  }

  // Backfill eligibleBatch on seeded drives if not already set
  await prisma.drive.updateMany({
    where: {
      eligibleBatch: null,
      status: { in: [DriveStatus.UPCOMING, DriveStatus.ONGOING] },
      placementType: PlacementType.INTERNSHIP,
    },
    data: { eligibleBatch: "2025 - 2029" },
  });

  await prisma.drive.updateMany({
    where: {
      eligibleBatch: null,
      status: { in: [DriveStatus.UPCOMING, DriveStatus.ONGOING] },
    },
    data: { eligibleBatch: "2024 - 2028" },
  });

  await prisma.drive.updateMany({
    where: {
      eligibleBatch: null,
      status: DriveStatus.COMPLETED,
    },
    data: { eligibleBatch: "2022 - 2026" },
  });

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
