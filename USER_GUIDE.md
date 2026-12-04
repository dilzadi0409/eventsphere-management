# EventSphere Management — User Guide

Welcome to **EventSphere Management**, your all-in-one platform for organizing, exhibiting at, and attending expos and trade shows.

## Getting Started
1. Visit `http://localhost:5173`.
2. Click **Get Started** to register as an **Attendee**, **Exhibitor**, or **Admin/Organizer** — or click **Sign In** and use one of the seeded demo accounts.
3. Use the top navigation bar to browse **Expos**, open your role-specific **Dashboard**, check the **Notification Bell**, or submit **Support / Feedback**.

## Role Workflows

### 1. Admin / Organizer Guide
- **Create & Edit Expos**: Go to **Manage Expos**, click **Create Expo**, and enter title, theme, location, dates, capacity, and floor plan dimensions.
- **Build Floor Plans**: Open **Floor Plan & Booths**, select an expo, and click **Auto-Generate 3x4 Grid** or add booths individually. Click any booth to allocate it to an exhibitor or change its status.
- **Review Exhibitors**: Go to **Exhibitor Apps**, inspect uploaded brochures/documents, and click **Approve & Assign** to approve and optionally assign a booth immediately.
- **Manage Schedules**: Open **Schedules** to add or update sessions, speakers, rooms, and capacities. Registered and bookmarked attendees receive real-time notifications on changes.
- **Analytics**: Open **Analytics** to monitor live session popularity, booth traffic, attendee engagement, and booth occupancy charts.

### 2. Exhibitor Guide
- **Apply to an Expo**: Open **Apply for Expo**, choose an event, fill in your company details and products/services, and upload a logo and supporting PDF/document files.
- **Reserve a Booth**: Once approved by an organizer, open **Floor Plan & Booths**, select any green **Available** booth, and click **Reserve This Booth**.
- **Customize Booth Details**: Select your assigned booth to list showcased products, booth staff members, and notes.
- **Collaborate**: View neighboring exhibitors on the **Floor Plan & Booths** page and use **Messages** to chat with organizers or fellow exhibitors.

### 3. Attendee Guide
- **Browse & Register**: Open **Expos**, select an event, and click **Register for Expo**.
- **Build Your Schedule**: Under the **Schedule** tab, click **Register** to reserve a seat or **Bookmark** to save a talk and receive reminders.
- **Find Exhibitors**: Use **Exhibitor Directory** or the **Exhibitors** tab on an expo page to filter by keyword, category, or product. Click **View Map** to locate a booth or **Inquire** to message the exhibitor directly.

---

## Frequently Asked Questions (FAQ)

**Q: Why can't I reserve a booth as an exhibitor?**  
A: An organizer must first approve your exhibitor application for that expo. Once your status is `approved`, all available booths on the floor plan become reservable.

**Q: How do real-time updates work?**  
A: EventSphere uses Socket.io. Whenever an organizer updates a session, allocates a booth, or reviews an application, connected browsers update automatically and display an instant notification.

**Q: How do I reset a forgotten password?**  
A: Click **Forgot password?** on the Sign In page and enter your email. In development mode (without external SMTP configured), a direct reset link is displayed on-screen for convenience; in production, it is sent via Nodemailer SMTP.

**Q: Where are uploaded company logos and documents stored?**  
A: Uploaded files are validated by Multer (images, PDF, DOC/DOCX, TXT up to 5 MB) and stored in `server/uploads/` served at `/uploads/<filename>`.
