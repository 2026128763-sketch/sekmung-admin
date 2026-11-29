# sekmung admin

A front-end web application prototype for a custom merchandise business, built for the IMS566 Advanced Web Design Development and Content Management individual assignment. It has three ways in: a **guest preview** to browse the products, a **customer side** to design, place and track orders, and a **staff side** to manage orders, materials, suppliers and stock.

> Concept prototype of an order and stock management system designed for sekmung, built for the IMS566 individual assignment and used with the owner's permission. All data shown is fictional.

## Live Website
https://2026128763-sketch.github.io/sekmung-admin/

## Repository
https://github.com/2026128763-sketch/sekmung-admin

## How to Test the Login
This website was developed and tested in Google Chrome, as required by the guideline. Please open it in Chrome.

Open the live link, then choose how to enter on the landing page.

**Guest (no account)**
- Click "Browse the collection" under the two doors
- Try products, colours and a design name, then click "Sign in to order" to continue

**Staff**
- Click "Staff"
- Username: `admin`
- PIN: `2026` (tap it on the on-screen keypad)

**Customer**
- Click "Customer", then "Log in"
- Email: `aiman@example.com`
- Password: `user123`

You can also create a new customer account with the Register tab.

**Please test both roles in the same browser.** Accounts, orders, status changes, stock levels, and any materials or suppliers you add are saved in the browser (localStorage), so the staff side and the customer side see the same data. Please avoid changing the demo customer's password. If it is changed, or if you want to start fresh, staff can use "Reset demo data" at the bottom of the Dashboard to restore the starting data. Login is simulated for this prototype and is not real security.

## Features
**Landing page, guest browsing and login system**
- Landing page with a hero section, floating product collage, live date and time, and entrances for Customer, Staff and guests
- Guest browsing: visitors can open "Browse the collection" without an account, try products, colours and their design name, read product descriptions, then sign in or register to order (their choices carry over to the order form)
- Staff login with a username and an on-screen PIN pad (wrong PIN shakes, keypad locks for 30 seconds after 3 failed attempts)
- Customer login and registration with validation, show/hide password and a password strength meter
- Forgot password: a 6-digit code (shown in a demo inbox because a front-end prototype cannot send emails), expiry after 5 minutes, 3 tries, and the new password must differ from the old one
- Role-based access: each role can only open its own pages. The menu differs by role (staff: Dashboard, Orders, Materials; customer: My Orders, New Order)

**Staff side**
- Dashboard: a daily greeting and summary line (orders waiting for approval, overdue orders, low stock), KPI cards with count-up numbers, insight chips (best seller, biggest order, busiest period), a production pipeline strip, three interactive charts (orders by status, revenue by product, workload by deadline), a "Needs attention" list sorted by deadline, and a stock watch list
- Orders page: table, search, status filter, Approve, Cancel, Archive and Restore, a status dropdown, and overdue warnings
- Orders whose deadline passed before approval are cancelled automatically; orders in production that pass their deadline are flagged Overdue
- Materials page: a blank for every product in every colour plus ink, labels and packaging; one table with low-stock items first, quick filter chips, search, units, stock bars, Add and Remove stock (with a reason), a storage limit to prevent over-stocking, and a recent stock activity list
- Suppliers tab with contact details; staff can add their own materials and suppliers (with validation) and delete the ones they added
- Approving an order uses up the materials it needs in the customer's chosen colour, and is blocked if there is not enough stock
- Finished orders can be archived instead of deleted, so sales records are kept

**Customer side**
- My Orders: summary cards, a current-order card with a picture and a step tracker (with dates), and a table of all orders. Customers can cancel an order while it is still Pending
- New Order: choose a product (with a best-seller badge and a description), colour, size and quantity, with a live product preview and price estimate. Deadline rules stop illogical dates (past dates, dates that are too soon for the quantity, or too far ahead)

**General**
- Responsive layout (desktop and mobile), a navbar that collapses on small screens, a professional footer, titles and metadata on every page
- Dark minimal design

## Frameworks and Libraries Used
- Bootstrap 5.3 (layout, navbar, tables, forms)
- Chart.js 4 (doughnut and bar charts)
- Google Fonts (Inter)
- Vanilla JavaScript, HTML5 and CSS3

## Project Structure
- index.html: landing page and login (customer and staff)
- browse.html: public guest preview of the products
- dashboard.html, orders.html, materials.html: staff pages
- portal.html, new-order.html: customer pages
- css/style.css: all styles
- js/auth.js: accounts and session
- js/data.js: demo data, stock rules, dates and clock
- js/layout.js: shared navbar and footer
- js/mockup.js: product pictures (SVG) and product descriptions
- js/login.js, browse.js, dashboard.js, orders.js, materials.js, portal.js, new-order.js: page scripts

## Author
MUHAMMAD AMAR DANIAL BIN NAZAR (2026128763), Faculty of Information Management, UiTM Machang, IMS566 Individual Assignment
