import crypto from "node:crypto";
import { MongoClient } from "mongodb";
import QRCode from "qrcode";
import nextEnvPkg from "@next/env";
const { loadEnvConfig } = nextEnvPkg;

loadEnvConfig(process.cwd());

const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || "proofpass";
const appUrl = process.env.APP_URL || "http://localhost:3001";

if (!mongoUri) {
  console.error("Missing MONGODB_URI. Make sure .env.local or .env is set.");
  process.exit(1);
}

async function seed() {
  const client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 30000,
    connectTimeoutMS: 30000,
  });

  try {
    console.log("Connecting to MongoDB...");
    await client.connect();
    const db = client.db(databaseName);

    // 1. Find Organizer Profile
    const organizerProfile = await db.collection("profiles").findOne({ role: "organizer" });
    if (!organizerProfile) {
      console.error("No organizer profile found in database. Run 'npm run seed:test-users' first.");
      process.exit(1);
    }

    const organizerId = String(organizerProfile.id);
    const orgName = organizerProfile.org_name || "Demo Events Collective";
    console.log(`Found organizer: ${organizerProfile.full_name} (${organizerProfile.email}), ID: ${organizerId}`);

    const now = new Date();
    const isoNow = now.toISOString();

    // 2. Clear existing sample data for this organizer to allow clean idempotency
    console.log("Cleaning up previous sample data...");
    await db.collection("events").deleteMany({ organizer_id: organizerId });
    await db.collection("event_registrations").deleteMany({ organizer_id: organizerId });
    await db.collection("participants").deleteMany({});
    await db.collection("certificates").deleteMany({ organizer_id: organizerId });
    await db.collection("forms").deleteMany({ organizer_id: organizerId });

    // 3. Seed Events
    console.log("Seeding Events...");
    const event1Id = crypto.randomUUID();
    const event2Id = crypto.randomUUID();
    const event3Id = crypto.randomUUID();

    const events = [
      {
        id: event1Id,
        organizer_id: organizerId,
        name: "AI & Web3 Innovation Hackathon 2026",
        slug: "ai-web3-hackathon-2026",
        description: "A 48-hour competitive hackathon bringing together top AI researchers, smart contract engineers, and designers to build autonomous AI agents and decentralized apps.",
        category: "Hackathon",
        start_date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        end_date: new Date(now.getTime() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
        event_mode: "in_person",
        event_time: "09:00 AM IST",
        venue: "Tech Innovation Hub, T-Hub Phase 2, Hyderabad",
        venue_details: "Tech Innovation Hub, T-Hub Phase 2, Hyderabad",
        event_code: "AIW3",
        expected_participants: 150,
        registration_fee: 0,
        org_name_display: orgName,
        advantages: [
          "Hands-on AI mentor sessions with industry leads",
          "Official verifiable proof-of-achievement certificates",
          "Direct recruiter access & fast-track interviews",
          "Free food, swag kit, and cloud GPU credits",
        ],
        status: "published",
        admin_approval: "approved",
        created_at: isoNow,
        updated_at: isoNow,
      },
      {
        id: event2Id,
        organizer_id: organizerId,
        name: "NextGen Cloud Architecture & Microservices Masterclass",
        slug: "cloud-architecture-masterclass",
        description: "An intensive masterclass covering production Kubernetes, event-driven architectures with Kafka, and cost-optimized multi-region deployments on AWS.",
        category: "Workshop",
        start_date: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        end_date: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString(),
        event_mode: "hybrid",
        event_time: "10:00 AM - 05:00 PM IST",
        venue: "WeWork Cyber City & Zoom Live Stream",
        venue_details: "WeWork Cyber City & Zoom Live Stream",
        event_code: "CLD9",
        expected_participants: 80,
        registration_fee: 499,
        org_name_display: orgName,
        advantages: [
          "Interactive architectural teardowns",
          "Production Terraform & Helm blueprints",
          "Verifiable credential on completion",
        ],
        status: "published",
        admin_approval: "approved",
        created_at: isoNow,
        updated_at: isoNow,
      },
      {
        id: event3Id,
        organizer_id: organizerId,
        name: "International Conference on Distributed Systems & AI (ICDSA 2026)",
        slug: "icdsa-conference-2026",
        description: "Global flagship gathering featuring 25+ keynote talks, technical papers, and industry panels on AI safety, high-throughput consensus, and distributed databases.",
        category: "Conference",
        start_date: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        end_date: new Date(now.getTime() + 22 * 24 * 60 * 60 * 1000).toISOString(),
        event_mode: "in_person",
        event_time: "08:30 AM IST",
        venue: "HICC Convention Centre, HITEC City, Hyderabad",
        venue_details: "HICC Convention Centre, HITEC City, Hyderabad",
        event_code: "ICDS",
        expected_participants: 300,
        registration_fee: 999,
        org_name_display: orgName,
        advantages: [
          "Peer-reviewed research track",
          "Executive networking lounge",
          "Exclusive certification of attendance",
        ],
        status: "published",
        admin_approval: "approved",
        created_at: isoNow,
        updated_at: isoNow,
      },
    ];

    await db.collection("events").insertMany(events);
    console.log(`✓ Inserted ${events.length} Events`);

    // 4. Seed Registrations
    console.log("Seeding Event Registrations...");
    const attendeesEvent1 = [
      { name: "Alex Morgan", email: "alex.morgan@stanford.edu", phone: "+91 9876543210", college: "Stanford University", receipt: "REC-2026-001" },
      { name: "Priya Sharma", email: "priya.sharma@iitd.ac.in", phone: "+91 9876543211", college: "IIT Delhi", receipt: "REC-2026-002" },
      { name: "Rohan Gupta", email: "rohan.gupta@bits-pilani.ac.in", phone: "+91 9876543212", college: "BITS Pilani", receipt: "REC-2026-003" },
      { name: "Marcus Vance", email: "marcus.vance@mit.edu", phone: "+1 617-555-0199", college: "MIT AI Lab", receipt: "REC-2026-004" },
      { name: "Elena Rostova", email: "elena.rostova@oxford.ac.uk", phone: "+44 20-7946-0912", college: "University of Oxford", receipt: "REC-2026-005" },
      { name: "Karthik Raja", email: "karthik.raja@iiit.ac.in", phone: "+91 9876543215", college: "IIIT Hyderabad", receipt: "REC-2026-006" },
      { name: "Sneha Patel", email: "sneha.patel@nitw.ac.in", phone: "+91 9876543216", college: "NIT Warangal", receipt: "REC-2026-007" },
    ];

    const attendeesEvent2 = [
      { name: "David Chen", email: "david.chen@cloudtech.io", phone: "+1 415-555-0143", college: "CloudTech Systems", receipt: "REC-2026-008" },
      { name: "Ananya Roy", email: "ananya.roy@devops.co", phone: "+91 9876543218", college: "DevOps Solutions", receipt: "REC-2026-009" },
      { name: "Vikram Patel", email: "vikram.patel@infra.net", phone: "+91 9876543219", college: "Infra Scale Labs", receipt: "REC-2026-010" },
    ];

    const registrationsToInsert = [];
    for (const a of attendeesEvent1) {
      registrationsToInsert.push({
        id: crypto.randomUUID(),
        event_id: event1Id,
        organizer_id: organizerId,
        full_name: a.name,
        email: a.email,
        phone: a.phone,
        college_name: a.college,
        payment_status: "paid",
        receipt_number: a.receipt,
        created_at: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: isoNow,
      });
    }

    for (const a of attendeesEvent2) {
      registrationsToInsert.push({
        id: crypto.randomUUID(),
        event_id: event2Id,
        organizer_id: organizerId,
        full_name: a.name,
        email: a.email,
        phone: a.phone,
        college_name: a.college,
        payment_status: "paid",
        receipt_number: a.receipt,
        created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: isoNow,
      });
    }

    await db.collection("event_registrations").insertMany(registrationsToInsert);
    console.log(`✓ Inserted ${registrationsToInsert.length} Event Registrations`);

    // 5. Seed Participants (linked to event)
    console.log("Seeding Participants...");
    const participantsList = [
      { event_id: event1Id, full_name: "Alex Morgan", email: "alex.morgan@stanford.edu", category: "winner", achievement_detail: "1st Place Winner - Autonomous Agent Track" },
      { event_id: event1Id, full_name: "Priya Sharma", email: "priya.sharma@iitd.ac.in", category: "runner_up", achievement_detail: "1st Runner-Up - Web3 DeFi Track" },
      { event_id: event1Id, full_name: "Rohan Gupta", email: "rohan.gupta@bits-pilani.ac.in", category: "participant", achievement_detail: "Active Participant & Finalist" },
      { event_id: event1Id, full_name: "Marcus Vance", email: "marcus.vance@mit.edu", category: "speaker", achievement_detail: "Keynote Speaker: Generative AI at Scale" },
      { event_id: event1Id, full_name: "Elena Rostova", email: "elena.rostova@oxford.ac.uk", category: "mentor", achievement_detail: "Distinguished Technical Mentor" },
      { event_id: event1Id, full_name: "Karthik Raja", email: "karthik.raja@iiit.ac.in", category: "participant", achievement_detail: "Active Participant" },
      { event_id: event1Id, full_name: "Sneha Patel", email: "sneha.patel@nitw.ac.in", category: "participant", achievement_detail: "Active Participant" },
      { event_id: event2Id, full_name: "David Chen", email: "david.chen@cloudtech.io", category: "participant", achievement_detail: "Certified Cloud Architect Attendee" },
      { event_id: event2Id, full_name: "Ananya Roy", email: "ananya.roy@devops.co", category: "participant", achievement_detail: "Certified Cloud Architect Attendee" },
      { event_id: event2Id, full_name: "Vikram Patel", email: "vikram.patel@infra.net", category: "speaker", achievement_detail: "Masterclass Workshop Instructor" },
    ];

    const participantsToInsert = participantsList.map((p) => ({
      id: crypto.randomUUID(),
      ...p,
      created_at: isoNow,
      updated_at: isoNow,
    }));

    await db.collection("participants").insertMany(participantsToInsert);
    console.log(`✓ Inserted ${participantsToInsert.length} Participants`);

    // 6. Seed Issued Certificates for Event 1
    console.log("Seeding Issued Certificates...");
    const certificatesToInsert = [];
    let certNum = 1;

    for (const p of participantsList.slice(0, 5)) {
      const serialNumber = `PP-2026-AIW3-${String(certNum).padStart(5, "0")}`;
      const verificationUrl = `${appUrl}/verify/${encodeURIComponent(serialNumber)}`;
      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        margin: 1,
        width: 240,
        errorCorrectionLevel: "M",
      });
      const tokenHash = Buffer.from(serialNumber + Date.now() + certNum).toString("base64url");
      const issuedAt = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString();

      certificatesToInsert.push({
        id: crypto.randomUUID(),
        event_id: event1Id,
        organizer_id: organizerId,
        serial_number: serialNumber,
        certificate_id_display: serialNumber,
        token_hash: tokenHash,
        recipient_name: p.full_name,
        recipient_email: p.email,
        recipient_organization: p.full_name === "Alex Morgan" ? "Stanford University" : p.full_name === "Priya Sharma" ? "IIT Delhi" : "Tech Community",
        category: p.category,
        achievement_detail: p.achievement_detail,
        organization_name: orgName,
        template_id: "classic-navy",
        template_name: "Classic Navy Credential",
        template_source: "built_in",
        status: "active",
        field_values_json: {
          recipient_name: p.full_name,
          recipient_email: p.email,
          event_name: "AI & Web3 Innovation Hackathon 2026",
          organization_name: orgName,
          certificate_id: serialNumber,
          issue_date: issuedAt,
          achievement: p.achievement_detail,
          certificate_statement: `This certificate is proudly awarded to ${p.full_name} in recognition of outstanding technical excellence and contribution at the AI & Web3 Innovation Hackathon 2026.`,
          verification_url: verificationUrl,
          verification_qr: qrCodeDataUrl,
          signer_name: organizerProfile.full_name,
          signer_title: "Head of Program & Community",
        },
        verification_url: verificationUrl,
        issued_at: issuedAt,
        created_at: issuedAt,
        updated_at: issuedAt,
      });

      certNum++;
    }

    await db.collection("certificates").insertMany(certificatesToInsert);
    console.log(`✓ Inserted ${certificatesToInsert.length} Certificates with valid QR codes`);

    // 7. Seed Dynamic Forms
    console.log("Seeding Dynamic Forms...");
    const forms = [
      {
        id: crypto.randomUUID(),
        organizer_id: organizerId,
        event_id: event1Id,
        title: "AI & Web3 Hackathon 2026 Registration Form",
        description: "Official registration for developers, designers, and AI builders participating in the 48h hackathon.",
        share_id: "ai-hackathon-2026",
        status: "published",
        response_count: 7,
        fields_json: [
          { id: "f1", type: "short_text", label: "Full Name", required: true, placeholder: "Alex Morgan" },
          { id: "f2", type: "email", label: "Email Address", required: true, placeholder: "alex@example.com" },
          { id: "f3", type: "phone", label: "WhatsApp / Phone", required: false, placeholder: "+91 9876543210" },
          { id: "f4", type: "short_text", label: "University / Company", required: true, placeholder: "Stanford University" },
          {
            id: "f5",
            type: "radio",
            label: "Primary Track",
            required: true,
            options: ["Autonomous AI Agents", "Web3 & Decentralized Protocols", "AI in Healthcare", "Open Innovation"],
          },
          {
            id: "f6",
            type: "dropdown",
            label: "Participation Status",
            required: true,
            options: ["I already have a team (2-4 members)", "Looking for team during mixer", "Solo Builder"],
          },
          { id: "f7", type: "short_text", label: "GitHub Profile", required: false, placeholder: "https://github.com/username" },
          {
            id: "f8",
            type: "checkbox",
            label: "Dietary Preferences",
            required: false,
            options: ["Vegetarian", "Vegan", "Halal", "Gluten-Free", "No Restrictions"],
          },
        ],
        settings_json: {
          acceptResponses: true,
          oneResponsePerEmail: true,
          confirmationMessage: "Thank you for registering! Your hackathon badge and Discord invite will arrive via email shortly.",
          notifyOnSubmission: true,
          closedMessage: "Registrations for AI & Web3 Hackathon 2026 are now closed.",
        },
        created_at: isoNow,
        updated_at: isoNow,
      },
      {
        id: crypto.randomUUID(),
        organizer_id: organizerId,
        event_id: event2Id,
        title: "Cloud Masterclass Post-Event Feedback & Rating",
        description: "Tell us about your experience during the microservices masterclass so we can continue improving.",
        share_id: "cloud-masterclass-feedback",
        status: "published",
        response_count: 3,
        fields_json: [
          { id: "fb1", type: "short_text", label: "Your Name", required: true, placeholder: "David Chen" },
          { id: "fb2", type: "email", label: "Email Address", required: true, placeholder: "david@example.com" },
          { id: "fb3", type: "rating", label: "Overall Masterclass Rating", required: true, ratingScale: 5 },
          { id: "fb4", type: "long_text", label: "What was the most valuable takeaway from today?", required: true, placeholder: "The hands-on Kubernetes teardown..." },
          { id: "fb5", type: "long_text", label: "What topic would you like us to cover next?", required: false, placeholder: "Service mesh with Istio..." },
        ],
        settings_json: {
          acceptResponses: true,
          oneResponsePerEmail: false,
          confirmationMessage: "Thank you for your valuable feedback!",
          notifyOnSubmission: false,
          closedMessage: "This feedback survey is now closed.",
        },
        created_at: isoNow,
        updated_at: isoNow,
      },
    ];

    await db.collection("forms").insertMany(forms);
    console.log(`✓ Inserted ${forms.length} Dynamic Forms`);

    console.log("\n========================================");
    console.log("🎉 Sample data seeded successfully!");
    console.log(`- 3 Events (Hackathon, Workshop, Conference)`);
    console.log(`- 10 Event Registrations`);
    console.log(`- 10 Categorized Participants (Winners, Speakers, Mentors)`);
    console.log(`- 5 Verifiable Issued Certificates (with QR codes)`);
    console.log(`- 2 Published Dynamic Forms`);
    console.log("========================================\n");

    process.exit(0);
  } catch (error) {
    console.error("Error seeding sample data:", error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();
