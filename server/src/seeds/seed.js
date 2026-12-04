require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Bookmark = require('../models/Bookmark');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');

async function seed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    await Promise.all([
      User.deleteMany({}),
      Expo.deleteMany({}),
      Booth.deleteMany({}),
      ExhibitorApplication.deleteMany({}),
      Session.deleteMany({}),
      Registration.deleteMany({}),
      Bookmark.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
      Feedback.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'Alex Morgan',
      email: 'admin@eventsphere.com',
      password: 'Password123!',
      role: 'admin',
      companyName: 'EventSphere Management',
      phone: '+1-555-0100',
      bio: 'Senior Expo Director & Platform Administrator',
    });

    const exhibitor1 = await User.create({
      name: 'Sophia Chen',
      email: 'exhibitor1@techcorp.com',
      password: 'Password123!',
      role: 'exhibitor',
      companyName: 'NovaTech Robotics',
      category: 'AI & Robotics',
      phone: '+1-555-0201',
      website: 'https://novatech.example.com',
      bio: 'Autonomous warehouse robotics and edge vision systems.',
      productsServices: ['Autonomous Cobots', 'Edge Vision SDK', 'Fleet Orchestrator'],
    });

    const exhibitor2 = await User.create({
      name: 'Marcus Vance',
      email: 'exhibitor2@greenai.com',
      password: 'Password123!',
      role: 'exhibitor',
      companyName: 'EcoGrid Energy',
      category: 'CleanTech',
      phone: '+1-555-0202',
      website: 'https://ecogrid.example.com',
      bio: 'Smart microgrid analytics and commercial solar storage.',
      productsServices: ['GridPulse AI', 'SolarVault Pro', 'Energy Twin'],
    });

    const exhibitor3 = await User.create({
      name: 'Priya Nair',
      email: 'exhibitor3@cloudnexus.com',
      password: 'Password123!',
      role: 'exhibitor',
      companyName: 'CloudNexus Security',
      category: 'Cybersecurity',
      phone: '+1-555-0203',
      website: 'https://cloudnexus.example.com',
      bio: 'Zero-trust cloud posture and automated threat response.',
      productsServices: ['ZeroTrust Mesh', 'CloudGuard SIEM'],
    });

    const attendee1 = await User.create({
      name: 'Jordan Taylor',
      email: 'attendee1@example.com',
      password: 'Password123!',
      role: 'attendee',
      companyName: 'Horizon Ventures',
      phone: '+1-555-0301',
      bio: 'Venture analyst exploring enterprise AI and CleanTech.',
    });

    const attendee2 = await User.create({
      name: 'Elena Rostova',
      email: 'attendee2@example.com',
      password: 'Password123!',
      role: 'attendee',
      companyName: 'Vertex Systems',
      phone: '+1-555-0302',
      bio: 'Solutions Architect looking for robotics and zero-trust partners.',
    });

    const now = new Date();
    const startDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const endDate = new Date(now.getTime() + 9 * 24 * 60 * 60 * 1000);

    const expo = await Expo.create({
      title: 'Global Tech & Innovation Expo 2026',
      description:
        'Flagship three-day international trade show uniting pioneers in AI, Robotics, CleanTech, and Enterprise Cloud Infrastructure with live floor demos and executive keynotes.',
      theme: 'Intelligent Industry & Sustainable Scale',
      location: 'Moscone West Convention Center, San Francisco',
      startDate,
      endDate,
      status: 'upcoming',
      floorPlanRows: 3,
      floorPlanCols: 4,
      capacity: 2500,
      createdBy: admin._id,
    });

    // Create 12 booths in a 3x4 grid
    const boothTemplates = [
      { boothNumber: 'A101', row: 1, col: 1, size: 'large', dimensions: '20x20 ft', price: 2400, zone: 'VIP Front' },
      { boothNumber: 'A102', row: 1, col: 2, size: 'large', dimensions: '20x20 ft', price: 2400, zone: 'VIP Front' },
      { boothNumber: 'A103', row: 1, col: 3, size: 'large', dimensions: '20x20 ft', price: 2400, zone: 'VIP Front' },
      { boothNumber: 'A104', row: 1, col: 4, size: 'large', dimensions: '20x20 ft', price: 2400, zone: 'VIP Front' },
      { boothNumber: 'B201', row: 2, col: 1, size: 'medium', dimensions: '15x15 ft', price: 1400, zone: 'Main Hall' },
      { boothNumber: 'B202', row: 2, col: 2, size: 'medium', dimensions: '15x15 ft', price: 1400, zone: 'Main Hall' },
      { boothNumber: 'B203', row: 2, col: 3, size: 'medium', dimensions: '15x15 ft', price: 1400, zone: 'Main Hall' },
      { boothNumber: 'B204', row: 2, col: 4, size: 'medium', dimensions: '15x15 ft', price: 1400, zone: 'Main Hall' },
      { boothNumber: 'C301', row: 3, col: 1, size: 'small', dimensions: '10x10 ft', price: 850, zone: 'Startup Pavilion' },
      { boothNumber: 'C302', row: 3, col: 2, size: 'small', dimensions: '10x10 ft', price: 850, zone: 'Startup Pavilion' },
      { boothNumber: 'C303', row: 3, col: 3, size: 'small', dimensions: '10x10 ft', price: 850, zone: 'Startup Pavilion' },
      { boothNumber: 'C304', row: 3, col: 4, size: 'small', dimensions: '10x10 ft', price: 850, zone: 'Startup Pavilion' },
    ];

    const booths = await Booth.insertMany(
      boothTemplates.map((b, idx) => ({
        expo: expo._id,
        boothNumber: b.boothNumber,
        size: b.size,
        dimensions: b.dimensions,
        price: b.price,
        position: { row: b.row, col: b.col, zone: b.zone },
        status: 'available',
        visitCount: [48, 36, 15, 22, 64, 19, 11, 29, 14, 9, 17, 12][idx],
      }))
    );

    // Applications
    const app1 = await ExhibitorApplication.create({
      expo: expo._id,
      exhibitor: exhibitor1._id,
      companyName: exhibitor1.companyName,
      category: 'AI & Robotics',
      description: 'Live cobot demonstration and edge-AI computer vision hardware showcase.',
      productsServices: ['Autonomous Cobots', 'Edge Vision SDK', 'Fleet Orchestrator'],
      contactEmail: exhibitor1.email,
      contactPhone: exhibitor1.phone,
      website: exhibitor1.website,
      preferredBoothSize: 'large',
      status: 'approved',
      adminNotes: 'Approved for VIP Front Row A101.',
      assignedBooth: booths[0]._id,
    });

    const app2 = await ExhibitorApplication.create({
      expo: expo._id,
      exhibitor: exhibitor2._id,
      companyName: exhibitor2.companyName,
      category: 'CleanTech',
      description: 'Interactive microgrid optimization platform and industrial battery storage.',
      productsServices: ['GridPulse AI', 'SolarVault Pro', 'Energy Twin'],
      contactEmail: exhibitor2.email,
      contactPhone: exhibitor2.phone,
      website: exhibitor2.website,
      preferredBoothSize: 'large',
      status: 'approved',
      adminNotes: 'Approved and assigned to A102.',
      assignedBooth: booths[1]._id,
    });

    await ExhibitorApplication.create({
      expo: expo._id,
      exhibitor: exhibitor3._id,
      companyName: exhibitor3.companyName,
      category: 'Cybersecurity',
      description: 'Zero-trust runtime security demo for distributed Kubernetes clusters.',
      productsServices: ['ZeroTrust Mesh', 'CloudGuard SIEM'],
      contactEmail: exhibitor3.email,
      contactPhone: exhibitor3.phone,
      website: exhibitor3.website,
      preferredBoothSize: 'medium',
      status: 'pending',
    });

    // Update booths 0 and 1
    await Booth.findByIdAndUpdate(booths[0]._id, {
      status: 'occupied',
      exhibitor: exhibitor1._id,
      application: app1._id,
      productsShowcased: exhibitor1.productsServices,
      staffInfo: [
        { name: 'Sophia Chen', role: 'VP Robotics', email: 'exhibitor1@techcorp.com' },
        { name: 'Liam Park', role: 'Lead Solutions Engineer', email: 'liam@novatech.example.com' },
      ],
    });

    await Booth.findByIdAndUpdate(booths[1]._id, {
      status: 'occupied',
      exhibitor: exhibitor2._id,
      application: app2._id,
      productsShowcased: exhibitor2.productsServices,
      staffInfo: [{ name: 'Marcus Vance', role: 'Chief Architect', email: 'exhibitor2@greenai.com' }],
    });

    // Sessions
    const day1Start = new Date(startDate);
    day1Start.setHours(9, 30, 0, 0);

    const sessions = await Session.insertMany([
      {
        expo: expo._id,
        title: 'Opening Keynote: Autonomous Systems in 2026',
        topic: 'AI & Robotics',
        description: 'How physical AI and edge inference are transforming global manufacturing.',
        speaker: {
          name: 'Dr. Maya Lin',
          title: 'Chief Scientist, Robotics Institute',
          bio: '20 years leading industrial autonomy initiatives.',
        },
        location: 'Grand Auditorium A',
        startTime: day1Start,
        endTime: new Date(day1Start.getTime() + 60 * 60 * 1000),
        category: 'keynote',
        capacity: 500,
        registeredCount: 142,
      },
      {
        expo: expo._id,
        title: 'Hands-on Workshop: Deploying Edge Vision Models',
        topic: 'Computer Vision',
        description: 'Build and benchmark real-time defect detection pipelines on embedded GPUs.',
        speaker: {
          name: 'Sophia Chen',
          title: 'VP Robotics, NovaTech',
          bio: 'Builder of industrial vision SDKs.',
        },
        location: 'Workshop Lab 2',
        startTime: new Date(day1Start.getTime() + 2 * 60 * 60 * 1000),
        endTime: new Date(day1Start.getTime() + 3.5 * 60 * 60 * 1000),
        category: 'workshop',
        capacity: 80,
        registeredCount: 54,
      },
      {
        expo: expo._id,
        title: 'CleanTech Panel: Resilient Microgrids at Scale',
        topic: 'Clean Energy',
        description: 'Utility leaders and startups discuss storage economics and grid AI.',
        speaker: {
          name: 'Marcus Vance',
          title: 'Chief Architect, EcoGrid',
          bio: 'Clean energy systems pioneer.',
        },
        location: 'Innovation Stage B',
        startTime: new Date(day1Start.getTime() + 4 * 60 * 60 * 1000),
        endTime: new Date(day1Start.getTime() + 5 * 60 * 60 * 1000),
        category: 'panel',
        capacity: 250,
        registeredCount: 96,
      },
      {
        expo: expo._id,
        title: 'Zero-Trust Cloud Security Live Demo',
        topic: 'Cybersecurity',
        description: 'Securing multi-cloud workloads against lateral movement in real time.',
        speaker: {
          name: 'Priya Nair',
          title: 'Founder, CloudNexus Security',
          bio: 'Cloud security architect.',
        },
        location: 'Theater C',
        startTime: new Date(day1Start.getTime() + 24 * 60 * 60 * 1000),
        endTime: new Date(day1Start.getTime() + 25 * 60 * 60 * 1000),
        category: 'demo',
        capacity: 150,
        registeredCount: 73,
      },
      {
        expo: expo._id,
        title: 'Founders & Investors Networking Mixer',
        topic: 'Networking',
        description: 'Connect with exhibitors, speakers, and venture partners.',
        speaker: {
          name: 'Alex Morgan',
          title: 'Director, EventSphere',
          bio: 'Expo host and organizer.',
        },
        location: 'Skyline Lounge',
        startTime: new Date(day1Start.getTime() + 28 * 60 * 60 * 1000),
        endTime: new Date(day1Start.getTime() + 30 * 60 * 60 * 1000),
        category: 'networking',
        capacity: 200,
        registeredCount: 118,
      },
    ]);

    // Registrations & Bookmarks
    await Registration.insertMany([
      {
        user: attendee1._id,
        expo: expo._id,
        session: null,
        type: 'expo',
        status: 'registered',
        ticketCode: 'EXP-2026A1',
      },
      {
        user: attendee1._id,
        expo: expo._id,
        session: sessions[0]._id,
        type: 'session',
        status: 'registered',
        ticketCode: 'SES-2026K1',
      },
      {
        user: attendee2._id,
        expo: expo._id,
        session: null,
        type: 'expo',
        status: 'registered',
        ticketCode: 'EXP-2026B2',
      },
    ]);

    await Bookmark.insertMany([
      { user: attendee1._id, expo: expo._id, session: sessions[1]._id },
      { user: attendee2._id, expo: expo._id, session: sessions[0]._id },
    ]);

    // Messages
    await Message.insertMany([
      {
        sender: exhibitor1._id,
        receiver: admin._id,
        expo: expo._id,
        subject: 'Power drop confirmation for Booth A101',
        content: 'Hi Alex, confirming we need 20A power for our cobot demo at A101.',
        channel: 'organizer',
      },
      {
        sender: attendee1._id,
        receiver: exhibitor1._id,
        expo: expo._id,
        subject: 'Meeting inquiry at Booth A101',
        content: 'Hello Sophia, would love to schedule a 15-min demo on Day 1.',
        channel: 'inquiry',
      },
    ]);

    // Notifications
    await Notification.insertMany([
      {
        user: attendee1._id,
        title: 'Welcome to EventSphere!',
        message: 'Your registration for Global Tech & Innovation Expo 2026 is confirmed.',
        type: 'expo',
        link: `/expos/${expo._id}`,
      },
      {
        user: exhibitor1._id,
        title: 'Booth A101 Assigned',
        message: 'Your application was approved and Booth A101 is ready for configuration.',
        type: 'booth',
        link: '/exhibitor/booths',
      },
    ]);

    // Feedback
    await Feedback.create({
      user: attendee1._id,
      expo: expo._id,
      category: 'suggestion',
      subject: 'Interactive Floor Plan Search',
      message: 'Love the live floor plan! Adding quick filter chips by category makes browsing super fast.',
      rating: 5,
      status: 'open',
    });

    console.log('Seed completed successfully!');
    console.log('Sample credentials (all use password: Password123!):');
    console.log('  Admin:     admin@eventsphere.com');
    console.log('  Exhibitor: exhibitor1@techcorp.com');
    console.log('  Exhibitor: exhibitor2@greenai.com');
    console.log('  Exhibitor: exhibitor3@cloudnexus.com');
    console.log('  Attendee:  attendee1@example.com');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
