

export const addresses = [
  "123 Maple St",
  "456 Oak Ave",
  "789 Pine Ln",
  "101 Elm Ct",
  "212 Birch Rd",
  "333 Cedar Dr",
  "444 Walnut Pl",
  "555 Spruce Way",
];

export const pendingApprovals = [
  {
    id: "user-1",
    name: "Alice Johnson",
    email: "alice@example.com",
    phone: "555-111-2222",
    address: "123 Maple St",
    requestDate: "2024-07-28",
  },
  {
    id: "user-2",
    name: "Bob Williams",
    email: "bob@example.com",
    phone: "555-333-4444",
    address: "456 Oak Ave",
    requestDate: "2024-07-27",
  },
];

export const residents = [
  {
    id: "res-1",
    address: "789 Pine Ln",
    members: [
        { name: "John Smith", email: "jsmith@example.com", phone: "555-555-1234", role: 'user', avatar: "https://picsum.photos/seed/mem1/100/100" },
        { name: "Jane Smith", email: "janes@example.com", phone: "555-555-5678", role: 'admin', avatar: "https://picsum.photos/seed/mem2/100/100" }
    ],
  },
  {
    id: "res-2",
    address: "101 Elm Ct",
    members: [{ name: "Maria Garcia", email: "mgarcia@example.com", phone: "555-222-3333", role: 'user', avatar: "https://picsum.photos/seed/mem3/100/100" }],
  },
  {
    id: "res-3",
    address: "212 Birch Rd",
    members: [
        { name: "David Chen", email: "dchen@example.com", phone: "555-888-9999", role: 'user', avatar: "https://picsum.photos/seed/mem4/100/100" },
        { name: "Emily Chen", email: "echen@example.com", phone: "555-888-1111", role: 'user', avatar: "https://picsum.photos/seed/mem5/100/100" },
        { name: "Leo Chen", email: "lchen@example.com", role: 'user', avatar: "https://picsum.photos/seed/mem6/100/100" }
    ],
  },
    {
    id: "res-4",
    address: "333 Cedar Dr",
    members: [{ name: "Sam Jones", email: "sjones@example.com", phone: "555-777-6666", role: 'user', avatar: "https://picsum.photos/seed/mem7/100/100" }],
  },
];

export const newsletters = [
  {
    id: "news-1",
    title: "Summer 2024 Edition",
    publishedDate: "2024-07-15",
    content: "<p>Recap of the annual block party, park cleanup results, and a welcome to our new neighbors. We had a fantastic turnout for the block party, with over 100 residents enjoying the food, music, and games. The park cleanup was also a huge success, with volunteers collecting over 20 bags of trash. We'd also like to extend a warm welcome to the Johnson family on Maple St and the Williams family on Oak Ave!</p>"
  },
  {
    id: "news-2",
    title: "Spring 2024 Edition",
    publishedDate: "2024-04-20",
    content: "<p>Information about the upcoming garage sale, reminders about landscaping rules, and an interview with a long-time resident. The neighborhood-wide garage sale will be on Saturday, May 18th. Please remember to keep your lawns mowed and gardens tidy. And don't miss our chat with Betty, who has lived on Pine Lane for over 40 years!</p>"
  },
  {
    id: "news-3",
    title: "Winter 2023 Edition",
    publishedDate: "2024-01-10",
    content: "<p>Holiday decorating contest winners, snow removal policies, and a feature on local winter activities. Congratulations to the Smith family for their spectacular light display! As a reminder, please clear your sidewalks of snow and ice within 24 hours of a snowfall. Looking for something to do? Check out the new ice rink at the community center.</p>"
  },
];

export const events = [
  {
    id: "event-1",
    title: "Annual Block Party",
    date: "August 17, 2024",
    time: "2:00 PM - 7:00 PM",
    location: "Community Green",
    description: "Join us for food, music, and games! It's a great opportunity to meet your neighbors.",
    image: "https://picsum.photos/seed/101/600/400",
    imageHint: "community party"
  },
  {
    id: "event-2",
    title: "Neighborhood Park Cleanup",
    date: "September 7, 2024",
    time: "9:00 AM - 12:00 PM",
    location: "Maplewood Park",
    description: "Let's work together to keep our park beautiful. Gloves and bags will be provided.",
    image: "https://picsum.photos/seed/102/600/400",
    imageHint: "park cleanup"
  },
  {
    id: "event-3",
    title: "Outdoor Movie Night",
    date: "September 21, 2024",
    time: "8:00 PM",
    location: "Community Green",
    description: "Bring a blanket and enjoy a family-friendly movie under the stars. Popcorn will be served!",
    image: "https://picsum.photos/seed/103/600/400",
    imageHint: "outdoor movie"
  },
];

export const alerts = [
  {
    id: "alert-1",
    authorId: "res-1",
    category: "Lost Pet",
    title: "Lost Dog: Golden Retriever 'Buddy'",
    timestamp: "2 hours ago",
    author: "Jane Smith",
    authorEmail: "janes@example.com",
    authorPhone: "555-555-5678",
    description: "Our dog, Buddy, went missing this afternoon near Pine Lane. He's very friendly and has a blue collar. Please contact us if you see him.",
    image: "https://picsum.photos/seed/dog1/400/300",
    imageHint: "golden retriever"
  },
  {
    id: "alert-2",
    authorId: "admin-user",
    category: "Found Item",
    title: "Found: Set of Keys",
    timestamp: "1 day ago",
    author: "Admin",
    authorEmail: "admin@neighborhood.com",
    description: "A set of car and house keys were found on the sidewalk on Oak Ave. Please contact the association to claim.",
    image: "https://picsum.photos/seed/keys1/400/300",
    imageHint: "keys"
  },
  {
    id: "alert-3",
    authorId: "admin-user",
    category: "Announcement",
    title: "Road Closure on Elm Ct",
    timestamp: "3 days ago",
    author: "Admin",
    authorEmail: "admin@neighborhood.com",
    description: "Please be aware that Elm Court will be closed for repaving on Friday from 8 AM to 5 PM. Please move your vehicles.",
  },
];

export const rulesAndTips = [
    {
        id: "rule-1",
        title: "Trash & Recycling Guidelines",
        description: "Trash and recycling bins should be placed at the curb no earlier than 6 PM the evening before pickup and brought back in by 8 PM on pickup day. Please ensure all trash is bagged and lids are securely closed to prevent animals from getting into them.",
        image: "https://picsum.photos/seed/trash1/600/400",
        imageHint: "trash recycling bins",
        pdfUrl: "/pdfs/trash-guidelines.pdf"
    },
    {
        id: "rule-2",
        title: "Parking Rules",
        description: "On-street parking is permitted on one side of the street only, following the posted signs. Please do not block driveways or sidewalks. Guest parking is available in designated areas. No parking on lawns is permitted at any time.",
        image: "https://picsum.photos/seed/parking1/600/400",
        imageHint: "street parking cars",
    }
]

export const boardMembers = [
  {
    residentId: "res-1",
    primaryMember: "Jane Smith",
    district: "District A",
    responsibilities: ["President", "Architectural Review Committee"],
  },
  {
    residentId: "res-2",
    primaryMember: "Maria Garcia",
    district: "District B",
    responsibilities: ["Treasurer", "Welcoming Committee"],
  },
  {
    residentId: "res-3",
    primaryMember: "David Chen",
    district: "District C",
    responsibilities: ["Secretary", "Events Committee Chair"],
  },
  {
    residentId: "res-4",
    primaryMember: "Sam Jones",
    district: "At-Large",
    responsibilities: ["Park Maintenance", "Safety Committee"],
  },
];
