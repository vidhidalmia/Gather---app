// Illustrative demo content only. Event titles, schedules, prices and bookings are examples, not live listings.
const categories = [
  'Music Shows', 'Comedy Shows', 'Workshops', 'Performances', 'Screening', 'Kids',
  'Exhibitions', 'Talks', 'Meetups', 'Conferences', 'Sports & Fitness', 'Food & Drink', 'Spirituality'
];

const events = [
  {
    seedKey: 'music-harmony-city-2027', title: 'Harmony in the City: Indie Live', category: 'Music Shows',
    description: 'An intimate evening of original indie music, stripped-back sets and new voices from across the city. Doors open at 6:30 PM; the show runs for approximately two hours. Suitable for ages 16+.',
    date: '2027-01-16', startTime: '19:00', venue: 'antiSOCIAL', city: 'Mumbai', address: 'Lower Parel, Mumbai, Maharashtra', price: 799, bookingFee: 59, capacity: 240
  },
  {
    seedKey: 'music-candlelight-strings-2027', title: 'Candlelight Strings: Bollywood Reimagined', category: 'Music Shows',
    description: 'Hear familiar film melodies re-arranged for a live string quartet in a candlelit setting. The 90-minute performance includes one interval; arrive 30 minutes before the start. Seating is allocated by ticket band.',
    date: '2027-02-14', startTime: '20:00', venue: 'Prestige Srihari Khoday Centre', city: 'Bengaluru', address: 'Bannerghatta Road, Bengaluru, Karnataka', price: 1299, bookingFee: 99, capacity: 320
  },
  {
    seedKey: 'comedy-mumbai-laugh-club-2027', title: 'Mumbai Laugh Club: Fresh Set', category: 'Comedy Shows',
    description: 'A fast-paced stand-up showcase featuring three comics testing new material and one guest headliner. The show is approximately 90 minutes with no interval. Recommended for ages 18+; late entry may be restricted.',
    date: '2027-01-23', startTime: '20:30', venue: 'The Habitat', city: 'Mumbai', address: 'Khar West, Mumbai, Maharashtra', price: 499, bookingFee: 49, capacity: 120
  },
  {
    seedKey: 'comedy-mostly-sorted-2027', title: 'Mostly Sorted: A Stand-up Night', category: 'Comedy Shows',
    description: 'A relaxed evening of observational comedy about work, family and everyday life, hosted by a local emcee. Plan for 75 minutes of live performance. Audience participation is optional; recommended for ages 16+.',
    date: '2027-02-06', startTime: '19:30', venue: 'The Comedy Theatre', city: 'Hyderabad', address: 'Madhapur, Hyderabad, Telangana', price: 399, bookingFee: 39, capacity: 150
  },
  {
    seedKey: 'workshop-pottery-sundays-2027', title: 'Pottery Sundays: Make a Mug', category: 'Workshops',
    description: 'Learn hand-building basics with a guided clay session, tools and one kiln-fired piece to collect later. The workshop lasts about 2.5 hours and is designed for beginners. Aprons and materials are included; collection timing is confirmed at the venue.',
    date: '2027-01-17', startTime: '11:00', venue: 'Clay Station Studio', city: 'Pune', address: 'Koregaon Park, Pune, Maharashtra', price: 899, bookingFee: 75, capacity: 24
  },
  {
    seedKey: 'workshop-photo-walk-2027', title: 'Phone Photography Walk: Jaipur Stories', category: 'Workshops',
    description: 'Practice framing, light and street photography on a slow-paced guided walk. Bring a charged smartphone; no specialist camera is needed. The 2-hour walk begins at the museum entrance and includes a short image-review session.',
    date: '2027-02-21', startTime: '08:00', venue: 'Albert Hall Museum Gate', city: 'Jaipur', address: 'Ram Niwas Garden, Jaipur, Rajasthan', price: 499, bookingFee: 49, capacity: 30
  },
  {
    seedKey: 'performance-last-monsoon-2027', title: 'The Last Monsoon: A Hindi-English Play', category: 'Performances',
    description: 'A contemporary family drama about memory, migration and the home people carry with them. The play runs for approximately 1 hour 50 minutes, including one interval. Recommended for ages 12+; language: Hindi and English.',
    date: '2027-03-13', startTime: '19:00', venue: 'Kamani Auditorium', city: 'New Delhi', address: 'Mandi House, New Delhi, Delhi', price: 799, bookingFee: 60, capacity: 600
  },
  {
    seedKey: 'performance-magic-cabinet-2027', title: 'The Magic Cabinet: Family Stage Show', category: 'Performances',
    description: 'A theatrical evening of close-up illusions, visual comedy and audience-friendly surprises. The 75-minute show is suitable for ages 8 and above; children must attend with an adult. Seating is limited and doors close once the performance begins.',
    date: '2027-03-28', startTime: '17:30', venue: 'Prithvi Theatre', city: 'Mumbai', address: 'Janki Kutir, Juhu, Mumbai, Maharashtra', price: 650, bookingFee: 55, capacity: 200
  },
  {
    seedKey: 'screening-cinema-under-stars-2027', title: 'Cinema Under the Stars: Short Film Night', category: 'Screening',
    description: 'A curated programme of independent Indian short films followed by a moderated conversation with emerging filmmakers. Screening time is approximately 2 hours. Outdoor seating is first-come, first-served; the programme is suitable for ages 15+.',
    date: '2027-01-30', startTime: '19:00', venue: 'India Habitat Centre Amphitheatre', city: 'New Delhi', address: 'Lodhi Road, New Delhi, Delhi', price: 399, bookingFee: 39, capacity: 180
  },
  {
    seedKey: 'screening-directors-cut-2027', title: 'Director’s Cut: Indie Classics', category: 'Screening',
    description: 'A big-screen presentation of a restored independent film, introduced by a film critic and followed by a 20-minute audience discussion. Total programme time is about 2 hours 15 minutes. Final film title is announced by the host before the event.',
    date: '2027-02-27', startTime: '18:30', venue: 'PVR ICON', city: 'Mumbai', address: 'Oberoi Mall, Goregaon East, Mumbai, Maharashtra', price: 350, bookingFee: 35, capacity: 220
  },
  {
    seedKey: 'kids-little-inventors-2027', title: 'Little Inventors Lab: Build & Explore', category: 'Kids',
    description: 'A hands-on science session where children build simple machines, test safe experiments and take home a small project. Designed for ages 6–12; one accompanying adult is required for each child. Materials are included and the session lasts 90 minutes.',
    date: '2027-01-24', startTime: '10:30', venue: 'Jawaharlal Nehru Planetarium', city: 'Bengaluru', address: 'Sri T. Chowdaiah Road, Bengaluru, Karnataka', price: 349, bookingFee: 35, capacity: 80
  },
  {
    seedKey: 'kids-jungle-book-live-2027', title: 'The Jungle Book: A Family Stage Adventure', category: 'Kids',
    description: 'A lively stage adaptation with music, puppetry and an original set inspired by the forest. The show runs for 80 minutes without an interval and is recommended for ages 4+. Children under 12 must be accompanied by an adult.',
    date: '2027-02-07', startTime: '16:00', venue: 'Sir Mutha Venkatasubba Rao Concert Hall', city: 'Chennai', address: 'Harrington Road, Chetpet, Chennai, Tamil Nadu', price: 499, bookingFee: 49, capacity: 500
  },
  {
    seedKey: 'exhibition-art-after-hours-2027', title: 'Art After Hours: New Indian Voices', category: 'Exhibitions',
    description: 'Explore a small-group evening exhibition of contemporary painting, photography and mixed-media work by emerging artists. Entry includes a curator-led introduction at 7:00 PM; allow 60–90 minutes for the visit. Gallery etiquette and venue entry rules apply.',
    date: '2027-01-29', startTime: '18:00', venue: 'Nita Mukesh Ambani Cultural Centre, Art House', city: 'Mumbai', address: 'Bandra Kurla Complex, Mumbai, Maharashtra', price: 399, bookingFee: 39, capacity: 100
  },
  {
    seedKey: 'exhibition-future-forms-2027', title: 'Future Forms: Design & Innovation Expo', category: 'Exhibitions',
    description: 'A walk-through showcase of product design, sustainable materials and student-built prototypes, with short demonstrations throughout the day. The ticket provides single-day entry; workshop participation, where offered, is separately ticketed.',
    date: '2027-03-06', startTime: '10:00', venue: 'Bengaluru International Exhibition Centre', city: 'Bengaluru', address: 'Tumkur Road, Bengaluru, Karnataka', price: 299, bookingFee: 30, capacity: 1000
  },
  {
    seedKey: 'talk-creative-table-2027', title: 'The Creative Table: Writers’ Circle', category: 'Meetups',
    description: 'A hosted gathering for writers and readers, with a short opening conversation, guided prompts and time to share work-in-progress if you choose. The 2-hour session is welcoming to beginners. Bring a notebook; refreshments are available separately.',
    date: '2027-01-31', startTime: '16:00', venue: 'The Hive', city: 'Mumbai', address: 'Chuim Village, Khar West, Mumbai, Maharashtra', price: 299, bookingFee: 25, capacity: 45
  },
  {
    seedKey: 'talk-founders-unfiltered-2027', title: 'Founders Unfiltered: Building for India', category: 'Talks',
    description: 'A candid panel with early-stage founders on finding customers, building resilient teams and learning from failed experiments. Includes a 60-minute discussion and a 30-minute audience Q&A. Designed for founders, students and curious professionals.',
    date: '2027-02-18', startTime: '18:30', venue: 'Bangalore International Centre', city: 'Bengaluru', address: 'Domlur II Stage, Bengaluru, Karnataka', price: 499, bookingFee: 49, capacity: 160
  },
  {
    seedKey: 'conference-product-ai-summit-2027', title: 'Product & AI Summit: India 2027', category: 'Conferences',
    description: 'A one-day conference for product and technology teams, with practical sessions on responsible AI, customer research and shipping useful products. The standard pass includes all talks and networking breaks; meals and workshop add-ons are listed separately.',
    date: '2027-03-20', startTime: '09:00', venue: 'HITEX Exhibition Centre', city: 'Hyderabad', address: 'Izzatnagar, Hyderabad, Telangana', price: 2499, bookingFee: 199, capacity: 900
  },
  {
    seedKey: 'conference-clean-energy-2027', title: 'Clean Energy Forum: The Next Grid', category: 'Conferences',
    description: 'A practitioner-led forum on renewable power, storage and the infrastructure needed for a more reliable grid. Expect keynote talks, case studies and a moderated panel across a full day. The pass includes programme access and tea breaks; lunch is included.',
    date: '2027-04-10', startTime: '09:30', venue: 'Yashobhoomi Convention Centre', city: 'New Delhi', address: 'Sector 25, Dwarka, New Delhi, Delhi', price: 1799, bookingFee: 149, capacity: 700
  },
  {
    seedKey: 'sports-sunrise-5k-2027', title: 'Sunrise 5K: Pune City Run', category: 'Sports & Fitness',
    description: 'A non-competitive 5-kilometre community run with warm-up guidance, route marshals and a finisher bib. Runners should arrive 30 minutes early and be comfortable completing the distance. Water stations are provided; transport to the start is not included.',
    date: '2027-01-10', startTime: '06:00', venue: 'Balewadi Sports Complex', city: 'Pune', address: 'Shri Shiv Chhatrapati Sports Complex, Balewadi, Pune, Maharashtra', price: 299, bookingFee: 30, capacity: 600
  },
  {
    seedKey: 'sports-badminton-social-2027', title: 'Weekend Badminton Social', category: 'Sports & Fitness',
    description: 'A friendly, coached doubles session with court time, shuttlecocks and rotating matches for beginner and intermediate players. The 2-hour session requires indoor sports shoes; bring your own racquet or request one in advance from the venue.',
    date: '2027-02-13', startTime: '08:00', venue: 'Racquet Club Arena', city: 'Gurugram', address: 'Sector 56, Gurugram, Haryana', price: 499, bookingFee: 49, capacity: 40
  },
  {
    seedKey: 'food-old-delhi-walk-2027', title: 'Old Delhi Flavours: Guided Food Walk', category: 'Food & Drink',
    description: 'Follow a local host through a short route of historic lanes and family-run food stops, with tastings of vegetarian and non-vegetarian favourites. The walk lasts about 3 hours. Tell the organiser about allergies before booking; extra purchases and transport are not included.',
    date: '2027-01-17', startTime: '17:00', venue: 'Chandni Chowk Metro, Gate 5', city: 'New Delhi', address: 'Chandni Chowk, Old Delhi, Delhi', price: 1299, bookingFee: 99, capacity: 24
  },
  {
    seedKey: 'food-goa-brunch-jazz-2027', title: 'Coastal Brunch & Jazz Social', category: 'Food & Drink',
    description: 'A slow Sunday brunch with a live acoustic-jazz set and a seasonal menu inspired by coastal Goan flavours. The ticket includes a set brunch menu and non-alcoholic welcome drink; alcoholic beverages and transport are charged separately. Please share dietary needs in advance.',
    date: '2027-02-28', startTime: '11:30', venue: 'The Project Cafe', city: 'Goa', address: 'Anjuna, North Goa, Goa', price: 1599, bookingFee: 120, capacity: 70
  },
  {
    seedKey: 'wellness-sunrise-yoga-2027', title: 'Sunrise Yoga & Meditation', category: 'Spirituality',
    description: 'Start the day with a gentle, all-levels yoga flow followed by a short guided meditation beside the lake. The 75-minute session includes a shared mat if needed; bring water and arrive 15 minutes early. Please check weather updates before travelling.',
    date: '2027-01-09', startTime: '06:30', venue: 'Ulsoor Lake Promenade', city: 'Bengaluru', address: 'Halasuru, Bengaluru, Karnataka', price: 199, bookingFee: 20, capacity: 50
  },
  {
    seedKey: 'wellness-sound-bath-2027', title: 'Breathwork & Sound Bath', category: 'Spirituality',
    description: 'A calm guided session combining simple breathwork with a sound bath using bowls and gentle percussion. No prior experience is required; the session lasts 90 minutes. Wear comfortable clothing and speak to the facilitator about any accessibility needs in advance.',
    date: '2027-02-20', startTime: '18:00', venue: 'The Yoga Institute', city: 'Mumbai', address: 'Juhu, Mumbai, Maharashtra', price: 799, bookingFee: 70, capacity: 35
  }
];

module.exports = { categories, events };
