/* =====================================================================
   Module registry — single source of truth for the sidebar nav AND the
   generic ModuleHome screens. Each module carries its icon, accent tone,
   route, KPIs and function tiles so screens render from data.
   ===================================================================== */
import {
  LayoutDashboard, Users, Network, Award, Flag, HeartHandshake,
  Megaphone, Vote, ListChecks, UserCheck, CalendarDays, MessagesSquare,
  AlertOctagon, ClipboardList, Landmark, HandCoins, Boxes, Files,
  ListTodo, GraduationCap, BarChart3, PieChart, CalendarCheck, Newspaper,
<<<<<<< HEAD
  Wallet,
=======
  Store,
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
} from "lucide-react";

export const MODULES = [
  /* ---------------- MAIN ---------------- */
  {
    key: "dashboard", label: "Dashboard", route: "/", group: "Main",
    icon: LayoutDashboard, accent: "var(--brand)", custom: "dashboard",
  },

  /* ------------- ORGANIZATION ----------- */
  {
    key: "members", label: "Members", route: "/members", group: "Organization",
    icon: Users, accent: "#3f8fd1", badge: "2.4M", custom: "members",
    tagline: "Register, verify and manage the party's members and supporters.",
    kpis: [
      { label: "Total Members", value: "2,412,908", sub: "across all wings", delta: "+3.1%", dir: "up" },
      { label: "Active Members", value: "1,689,204", sub: "fees current", delta: "+1.4%", dir: "up" },
      { label: "Pending Approval", value: "12,845", sub: "verification queue", tone: "amber" },
      { label: "New This Month", value: "38,120", sub: "registrations", delta: "+8.6%", dir: "up" },
    ],
    tiles: [
      { title: "Member Registration", desc: "Online enrolment with NID / passport verification.", count: "12.8k pending", to: "/members/registration" },
      { title: "Member Directory", desc: "Search, filter and segment the full member database.", count: "2.4M records" },
      { title: "Digital Membership Card", desc: "Generate QR / smart cards and verify in the app.", count: "1.9M issued" },
      { title: "Membership Fees", desc: "Annual & monthly dues, online payment and due lists.", count: "৳ 4.2Cr collected" },
      { title: "Member Categories", desc: "General, active, volunteer, leader, donor & wing tags.", count: "9 categories" },
      { title: "Renewals & Expiry", desc: "Automatic reminders and renewal workflow.", count: "44k due" },
    ],
  },
  {
    key: "fees", label: "Membership Fees", route: "/fees", group: "Organization",
    icon: Wallet, accent: "#2f8f6b", custom: "fees", badge: "৳4.2Cr",
    tagline: "Collect annual & monthly dues online, track outstanding members and reconcile every payment.",
  },
  {
    key: "committees", label: "Committees & Organogram", route: "/committees",
    group: "Organization", icon: Network, accent: "#00694a", custom: "committees",
    badge: "8.6k",
    tagline: "Configure committee types, scopes and position hierarchies from National down to Ward and Unit.",
  },
  {
    key: "leadership", label: "Leadership", route: "/leadership", group: "Organization",
    icon: Award, accent: "#8a6fd0", custom: "leadership",
    tagline: "Appointments, portfolios, term history and biographies of party leaders.",
    kpis: [
      { label: "Central Leaders", value: "602", sub: "national bodies" },
      { label: "Vacant Positions", value: "37", sub: "awaiting appointment", tone: "amber" },
      { label: "Avg. Tenure", value: "3.8 yrs", sub: "current term" },
      { label: "Promotions (YTD)", value: "148", sub: "this year", delta: "+12", dir: "up" },
    ],
    tiles: [
      { title: "Appointments", desc: "Assign leaders to committees and portfolios." },
      { title: "Portfolios", desc: "Responsibilities and departmental charge." },
      { title: "Term History", desc: "Track tenure, renewals and successions." },
      { title: "Biographies", desc: "Political experience and public profiles." },
    ],
  },
  {
    key: "wings", label: "Wings & Affiliates", route: "/wings", group: "Organization",
    icon: Flag, accent: "#c8102e", custom: "wings",
    tagline: "Youth, women, student, labour and professional wings — each with its own hierarchy, linked to the parent party.",
  },
  {
    key: "volunteers", label: "Volunteers", route: "/volunteers", group: "Organization",
    icon: HeartHandshake, accent: "#2f8f6b", custom: "volunteers",
    tagline: "Skills, availability, training and campaign assignment of volunteers.",
    kpis: [
      { label: "Registered", value: "184,300", sub: "volunteers", delta: "+5.2%", dir: "up" },
      { label: "Active Now", value: "62,140", sub: "on assignment" },
      { label: "Trained", value: "41,980", sub: "completed course" },
      { label: "Coordinators", value: "3,204", sub: "field leads" },
    ],
    tiles: [
      { title: "Volunteer Pool", desc: "Skills, availability and location matrix." },
      { title: "Assignments", desc: "Deploy to campaigns and events." },
      { title: "Training", desc: "Onboarding and skill certification." },
      { title: "Engagement Score", desc: "AI-assisted participation scoring." },
    ],
  },

  /* --------------- ELECTION -------------- */
  {
    key: "campaigns", label: "Campaigns", route: "/campaigns", group: "Election",
    icon: Megaphone, accent: "#c9743f", custom: "campaigns",
    tagline: "Plan, budget and run campaigns with volunteers, target areas and daily reporting.",
    kpis: [
      { label: "Active Campaigns", value: "26", sub: "nationwide" },
      { label: "Target Areas", value: "300", sub: "constituencies" },
      { label: "Budget Used", value: "68%", sub: "of ৳ 12Cr", tone: "amber" },
      { label: "Daily Reports", value: "1,942", sub: "submitted today", delta: "+140", dir: "up" },
    ],
    tiles: [
      { title: "Campaign Planning", desc: "Schedule, budget and target areas." },
      { title: "Campaign Materials", desc: "Posters, leaflets and digital assets." },
      { title: "Field Reporting", desc: "Daily volunteer and agent reports." },
      { title: "Candidate Assignment", desc: "Map candidates to constituencies." },
      { title: "Sentiment Analysis", desc: "AI social-media sentiment by area." },
      { title: "Budget Tracking", desc: "Planned vs actual campaign spend." },
    ],
  },
  {
    key: "elections", label: "Elections", route: "/elections", group: "Election",
    icon: Vote, accent: "#3f8fd1", custom: "elections",
    tagline: "National election support — constituencies, polling centres, agents and the election-day dashboard.",
    kpis: [
      { label: "Constituencies", value: "300", sub: "seats contested" },
      { label: "Polling Centres", value: "42,000", sub: "mapped" },
      { label: "Polling Agents", value: "126,400", sub: "assigned" },
      { label: "Booth Coverage", value: "94%", sub: "staffed", delta: "+2%", dir: "up" },
    ],
    tiles: [
      { title: "Constituency Management", desc: "Seats, candidates and boundaries." },
      { title: "Polling Centres", desc: "Centre and booth mapping." },
      { title: "Election Agents", desc: "Agent assignment and credentials." },
      { title: "Poll Monitoring", desc: "Live booth-level monitoring." },
      { title: "Election-Day Dashboard", desc: "Real-time turnout and incidents." },
      { title: "Results", desc: "Result capture and publication." },
    ],
  },
  {
    key: "internal-elections", label: "Internal Elections", route: "/internal-elections",
    group: "Election", icon: ListChecks, accent: "#5ba3c2", custom: "internal-elections",
    tagline: "Conduct internal party elections — nominations, voter lists, digital voting and audit trail.",
    kpis: [
      { label: "Open Polls", value: "4", sub: "in progress" },
      { label: "Candidates", value: "312", sub: "nominated" },
      { label: "Eligible Voters", value: "58,900", sub: "on roll" },
      { label: "Turnout", value: "71%", sub: "so far", delta: "+6%", dir: "up" },
    ],
    tiles: [
      { title: "Candidate Nomination", desc: "Submit and vet nominations." },
      { title: "Voter List", desc: "Eligible-voter roll management." },
      { title: "Digital Voting", desc: "Secure optional e-voting." },
      { title: "Audit Trail", desc: "Tamper-evident vote records." },
    ],
  },
  {
    key: "voters", label: "Voter Database", route: "/voters", group: "Election",
    icon: UserCheck, accent: "#67b0e6", custom: "voters",
    tagline: "Constituency-level voter information, demographics and support level (subject to local law).",
    kpis: [
      { label: "Voters Tracked", value: "11.9M", sub: "records" },
      { label: "Strong Support", value: "34%", sub: "estimated", tone: "green" },
      { label: "Swing", value: "22%", sub: "undecided", tone: "amber" },
      { label: "Constituencies", value: "300", sub: "covered" },
    ],
    tiles: [
      { title: "Voter Information", desc: "Demographics and location." },
      { title: "Support Mapping", desc: "Support level by area." },
      { title: "Previous Results", desc: "Historic election data." },
      { title: "Issue Tracking", desc: "Local issues by constituency." },
    ],
  },

  /* -------------- ENGAGEMENT ------------- */
  {
    key: "events", label: "Events", route: "/events", group: "Engagement",
    icon: CalendarDays, accent: "#c2882f", custom: "events",
    tagline: "Meetings, conferences, rallies and press events with invitations, venues and attendance.",
    kpis: [
      { label: "Upcoming", value: "48", sub: "next 30 days" },
      { label: "Rallies", value: "12", sub: "scheduled" },
      { label: "Avg. Attendance", value: "8,400", sub: "per event", delta: "+9%", dir: "up" },
      { label: "Budget", value: "৳ 2.1Cr", sub: "allocated" },
    ],
    tiles: [
      { title: "Event Calendar", desc: "Schedule and manage all events." },
      { title: "Invitations", desc: "Send and track RSVPs." },
      { title: "Attendance", desc: "QR check-in and headcount." },
      { title: "Venue & Logistics", desc: "Venues, agenda and budget." },
    ],
  },
  {
    key: "communication", label: "Communication", route: "/communication", group: "Engagement",
    icon: MessagesSquare, accent: "#4f9d9a", custom: "communication",
    tagline: "Reach members over SMS, email, WhatsApp, voice and push — with bulk messaging.",
    kpis: [
      { label: "Messages (MTD)", value: "3.4M", sub: "sent", delta: "+11%", dir: "up" },
      { label: "SMS Delivered", value: "98.2%", sub: "delivery rate", tone: "green" },
      { label: "Campaigns", value: "62", sub: "broadcasts" },
      { label: "Opt-out", value: "0.7%", sub: "unsubscribed", tone: "rose" },
    ],
    tiles: [
      { title: "Bulk Messaging", desc: "Segmented SMS / email / WhatsApp." },
      { title: "Push Notifications", desc: "App notifications to members." },
      { title: "Templates", desc: "Reusable multilingual templates." },
      { title: "Chatbot", desc: "AI multilingual member support." },
    ],
  },
  {
    key: "complaints", label: "Complaints", route: "/complaints", group: "Engagement",
    icon: AlertOctagon, accent: "#c66262", custom: "complaints",
    tagline: "Complaints, suggestions and misconduct reports through a tracked resolution workflow.",
    kpis: [
      { label: "Open", value: "384", sub: "unresolved", tone: "amber" },
      { label: "Investigating", value: "126", sub: "in review" },
      { label: "Resolved (MTD)", value: "1,240", sub: "closed", tone: "green" },
      { label: "Avg. Resolution", value: "4.2 days", sub: "turnaround" },
    ],
    tiles: [
      { title: "Complaint Intake", desc: "Submit and categorise reports." },
      { title: "Assignment", desc: "Route to the right desk." },
      { title: "Investigation", desc: "Case notes and evidence." },
      { title: "Resolution", desc: "Close-out and feedback." },
    ],
  },
  {
    key: "surveys", label: "Surveys", route: "/surveys", group: "Engagement",
    icon: ClipboardList, accent: "#b574c2", custom: "surveys",
    tagline: "Opinion polls, member and public surveys with charts, demographics and trends.",
    kpis: [
      { label: "Active Surveys", value: "9", sub: "collecting" },
      { label: "Responses", value: "214,600", sub: "total" },
      { label: "Avg. Completion", value: "82%", sub: "finish rate", tone: "green" },
      { label: "Constituencies", value: "180", sub: "sampled" },
    ],
    tiles: [
      { title: "Opinion Polls", desc: "Quick single-question polls." },
      { title: "Member Surveys", desc: "Structured member feedback." },
      { title: "Public Surveys", desc: "Wider public sentiment." },
      { title: "Results & Trends", desc: "Charts and demographics." },
    ],
  },

  {
    key: "meetings", label: "Meetings", route: "/meetings", group: "Engagement",
    icon: CalendarCheck, accent: "#5ba3c2", custom: "meetings",
    tagline: "Schedule meetings with agendas, attendance, minutes, decisions and action-item follow-up.",
    kpis: [
      { label: "Scheduled", value: "142", sub: "next 30 days" },
      { label: "Minutes Pending", value: "18", sub: "to circulate", tone: "amber" },
      { label: "Action Items", value: "486", sub: "open" },
      { label: "Follow-up Due", value: "72", sub: "this week", tone: "rose" },
    ],
    tiles: [
      { title: "Meeting Schedule", desc: "Plan and invite attendees." },
      { title: "Agenda", desc: "Structured agenda items." },
      { title: "Attendance", desc: "QR / roll-call attendance." },
      { title: "Decisions & Minutes", desc: "Record decisions and minutes." },
      { title: "Action Items", desc: "Assign and track outcomes." },
      { title: "Follow-up", desc: "Chase open action items." },
    ],
  },
  {
    key: "media", label: "Media", route: "/media", group: "Engagement",
    icon: Newspaper, accent: "#c9743f", custom: "media",
    tagline: "Press releases, media contacts, interviews, a news archive and social-media posts.",
    kpis: [
      { label: "Press Releases", value: "312", sub: "published (YTD)" },
      { label: "Media Contacts", value: "1,840", sub: "journalists & outlets" },
      { label: "Interviews", value: "96", sub: "logged" },
      { label: "Social Posts", value: "4,210", sub: "scheduled + sent", delta: "+8%", dir: "up" },
    ],
    tiles: [
      { title: "Press Releases", desc: "Draft, approve and publish." },
      { title: "Media Contacts", desc: "Journalist and outlet directory." },
      { title: "Interviews", desc: "Schedule and archive interviews." },
      { title: "News Archive", desc: "Clippings and coverage." },
      { title: "Social Media Posts", desc: "Plan and track posts." },
      { title: "Sentiment", desc: "AI coverage sentiment." },
    ],
  },

  /* -------------- MARKETPLACE ------------ */
  {
    key: "marketplace", label: "Marketplace", route: "/marketplace", group: "Marketplace",
    icon: Store, accent: "#d97b3a", badge: "New", custom: "marketplace",
    tagline: "A member-to-member e-commerce space — verified members showcase, sell and buy products, with every sale contributing to the party fund.",
    kpis: [
      { label: "Active Sellers", value: "18,420", sub: "verified members", delta: "+9.4%", dir: "up" },
      { label: "Listed Products", value: "96,300", sub: "live listings" },
      { label: "Orders (MTD)", value: "41,880", sub: "this month", delta: "+12%", dir: "up" },
      { label: "Fund Contribution", value: "৳ 1.4Cr", sub: "from sales (YTD)", tone: "green" },
    ],
    tiles: [
      { title: "Seller Storefronts", desc: "Verified members open a shop linked to their membership ID.", count: "18.4k shops" },
      { title: "Product Catalogue", desc: "Listings with photos, variants, stock and district-level delivery.", count: "96k items" },
      { title: "Orders & Delivery", desc: "Cart, checkout, courier tracking and delivery confirmation.", count: "3.1k in transit" },
      { title: "Payments & Payouts", desc: "bKash, Nagad, card and cash-on-delivery; weekly seller payouts.", count: "৳ 6.8Cr GMV" },
      { title: "Reviews & Disputes", desc: "Buyer ratings, seller replies and a mediated dispute desk.", count: "142 open" },
      { title: "Compliance & Fund Share", desc: "Prohibited-item screening and automatic party-fund contribution.", count: "2% default" },
    ],
  },

  /* -------------- OPERATIONS ------------- */
  {
    key: "finance", label: "Finance", route: "/finance", group: "Operations",
    icon: Landmark, accent: "#2f8f6b", custom: "finance",
    tagline: "Income, expenses, budgets and financial reports with full audit transparency.",
    kpis: [
      { label: "Income (YTD)", value: "৳ 96.4Cr", sub: "all sources", delta: "+7%", dir: "up" },
      { label: "Expenses (YTD)", value: "৳ 71.2Cr", sub: "operational + campaign" },
      { label: "Balance", value: "৳ 25.2Cr", sub: "net", tone: "green" },
      { label: "Budget Variance", value: "-3.1%", sub: "vs plan", tone: "rose" },
    ],
    tiles: [
      { title: "Income Statement", desc: "Revenue across all streams." },
      { title: "Expense Report", desc: "Operational and campaign spend." },
      { title: "Budget vs Actual", desc: "Track plan against reality." },
      { title: "Payroll", desc: "Staff salaries (optional)." },
      { title: "Ledgers", desc: "Chart of accounts and journals." },
      { title: "Audit Support", desc: "AI flags suspicious patterns." },
    ],
  },
  {
    key: "donations", label: "Donations", route: "/donations", group: "Operations",
    icon: HandCoins, accent: "#3fae8e", custom: "donations",
    tagline: "Track individual, corporate and online donations with receipts and compliance checks.",
    kpis: [
      { label: "Raised (YTD)", value: "৳ 54.8Cr", sub: "all donors", delta: "+14%", dir: "up" },
      { label: "Donors", value: "128,400", sub: "unique" },
      { label: "Online Share", value: "61%", sub: "of donations", tone: "green" },
      { label: "Flagged", value: "42", sub: "compliance review", tone: "amber" },
    ],
    tiles: [
      { title: "Donor Records", desc: "Individual and corporate donors." },
      { title: "Online Donations", desc: "Gateway and mobile banking." },
      { title: "Receipts", desc: "Automatic receipt generation." },
      { title: "Compliance", desc: "Legal limits and screening." },
    ],
  },
  {
    key: "assets", label: "Assets", route: "/assets", group: "Operations",
    icon: Boxes, accent: "#cf8a3c", custom: "assets",
    tagline: "Party offices, vehicles, equipment and campaign inventory.",
    kpis: [
      { label: "Offices", value: "1,240", sub: "nationwide" },
      { label: "Vehicles", value: "386", sub: "in fleet" },
      { label: "Equipment", value: "9,820", sub: "items" },
      { label: "Under Repair", value: "58", sub: "maintenance", tone: "amber" },
    ],
    tiles: [
      { title: "Office Register", desc: "Party premises and leases." },
      { title: "Vehicles", desc: "Fleet and assignment." },
      { title: "Equipment", desc: "Computers, furniture, gear." },
      { title: "Inventory", desc: "Campaign material stock." },
    ],
  },
  {
    key: "documents", label: "Documents", route: "/documents", group: "Operations",
    icon: Files, accent: "#6b7cce", custom: "documents",
    tagline: "Constitution, minutes, circulars, policies and media, centrally stored.",
    kpis: [
      { label: "Documents", value: "48,200", sub: "archived" },
      { label: "Circulars (YTD)", value: "612", sub: "issued" },
      { label: "Pending Sign-off", value: "34", sub: "awaiting", tone: "amber" },
      { label: "Storage", value: "1.8 TB", sub: "used" },
    ],
    tiles: [
      { title: "Party Constitution", desc: "Governing documents." },
      { title: "Meeting Minutes", desc: "Decisions and records." },
      { title: "Circulars", desc: "Official notices." },
      { title: "Media Library", desc: "Images and videos." },
    ],
  },
  {
    key: "tasks", label: "Tasks", route: "/tasks", group: "Operations",
    icon: ListTodo, accent: "#7d8ad1", custom: "tasks",
    tagline: "Assign work to members with deadlines, priority and progress tracking.",
    kpis: [
      { label: "Open Tasks", value: "1,860", sub: "assigned" },
      { label: "Due Today", value: "142", sub: "deadline", tone: "amber" },
      { label: "Completed (MTD)", value: "5,410", sub: "done", tone: "green" },
      { label: "Overdue", value: "96", sub: "past due", tone: "rose" },
    ],
    tiles: [
      { title: "Task Board", desc: "Assign and track work." },
      { title: "Deadlines", desc: "Due dates and reminders." },
      { title: "Priorities", desc: "Urgent vs routine." },
      { title: "Progress", desc: "Completion tracking." },
    ],
  },
  {
    key: "training", label: "Training", route: "/training", group: "Operations",
    icon: GraduationCap, accent: "#5cb3aa", custom: "training",
    tagline: "Political education — courses, calendars, attendance, certificates and assessments.",
    kpis: [
      { label: "Courses", value: "84", sub: "offered" },
      { label: "Enrolled", value: "62,300", sub: "learners" },
      { label: "Certificates", value: "41,200", sub: "issued", tone: "green" },
      { label: "Upcoming", value: "18", sub: "sessions" },
    ],
    tiles: [
      { title: "Courses", desc: "Curriculum and modules." },
      { title: "Training Calendar", desc: "Schedule sessions." },
      { title: "Attendance", desc: "Track participation." },
      { title: "Certificates", desc: "Issue and verify." },
    ],
  },

  /* --------------- INSIGHTS -------------- */
  {
    key: "analytics", label: "Analytics", route: "/analytics", group: "Insights",
    icon: BarChart3, accent: "#3f8fd1", custom: "analytics",
    tagline: "Interactive KPIs and AI-assisted insights across membership, campaigns and finance.",
    kpis: [
      { label: "Member Growth", value: "+3.1%", sub: "MoM", delta: "+0.4%", dir: "up" },
      { label: "Fund Collection", value: "৳ 8.9Cr", sub: "this month", delta: "+6%", dir: "up" },
      { label: "Campaign Reach", value: "18.2M", sub: "impressions" },
      { label: "Churn Risk", value: "4.6%", sub: "AI forecast", tone: "amber" },
    ],
    tiles: [
      { title: "Membership Analytics", desc: "Growth and churn forecasting." },
      { title: "Campaign Intelligence", desc: "Performance insights." },
      { title: "Regional Performance", desc: "Compare by area." },
      { title: "Predictive Models", desc: "Donations and turnout." },
    ],
  },
  {
    key: "reports", label: "Reports", route: "/reports", group: "Insights",
    icon: PieChart, accent: "#8a6fd0", custom: "reports",
    tagline: "Generate and export membership, financial, committee and campaign reports.",
    kpis: [
      { label: "Report Types", value: "42", sub: "available" },
      { label: "Generated (MTD)", value: "1,320", sub: "reports" },
      { label: "Scheduled", value: "56", sub: "auto-runs" },
      { label: "Exports", value: "PDF · Excel · CSV", sub: "formats" },
    ],
    tiles: [
      { title: "Membership Reports", desc: "Growth, renewal, expiry." },
      { title: "Financial Reports", desc: "Income, expense, donor." },
      { title: "Committee Reports", desc: "Structure and tenure." },
      { title: "Campaign Reports", desc: "Reach and outcomes." },
    ],
  },
];

export const MODULE_BY_KEY = Object.fromEntries(MODULES.map((m) => [m.key, m]));

/* Sidebar group order */
export const GROUP_ORDER = [
  "Main", "Organization", "Election", "Engagement", "Marketplace", "Operations", "Insights",
];
