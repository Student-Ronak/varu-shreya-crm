require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

const db = require("./config/db");

// ====================================
// CREATE EXPRESS APP
// ====================================

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// ====================================
// IMPORT ROUTES
// ====================================

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const driverRoutes = require("./routes/driverRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const bookingLookupRoutes = require("./routes/bookingLookupRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const reportRoutes = require("./routes/reportRoutes");
const vehicleCalendarRoutes = require("./routes/vehicleCalendarRoutes");
const receiptRoutes = require("./routes/receiptRoutes");
const driverAuthRoutes = require("./routes/driverAuthRoutes");
const driverTripRoutes = require("./routes/driverTripRoutes");
const driverCashbookRoutes = require("./routes/driverCashbookRoutes");
const bookingSummaryRoutes = require("./routes/bookingSummaryRoutes");
const staffManagementRoutes = require("./routes/staffManagementRoutes");
const tourCategoryRoutes = require("./routes/tourCategoryRoutes");
const tourPackageRoutes = require("./routes/tourPackageRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const blogRoutes = require("./routes/blogRoutes");
const blogCategoryRoutes = require("./routes/blogCategoryRoutes");
const taxiRouteRoutes = require("./routes/taxiRouteRoutes");
const taxiListingRoutes = require("./routes/taxiListingRoutes");
const faqRoutes = require("./routes/faqRoutes");
const bannerRoutes = require("./routes/bannerRoutes");

const testimonialRoutes = require("./routes/testimonialRoutes");
const amenityRoutes = require("./routes/amenityRoutes");
const packageEnquiryAdminRoutes = require("./routes/packageEnquiryAdminRoutes");
const bannerPublicRoutes = require("./routes/public/bannerPublicRoutes");
const taxiRoutePublicRoutes = require("./routes/public/taxiRoutePublicRoutes");
const taxiListingPublicRoutes = require("./routes/public/taxiListingPublicRoutes");
const publicTourPackageRoute = require("./routes/public/publicTourPackageRoute");
const publicBlogRoute = require("./routes/public/publicBlogRoute");
const publicTestimonialRoute = require("./routes/public/publicTestimonialRoute");
const websiteDetailsRoutes = require("./routes/websiteDetailsRoutes");
const publicTaxiFleetRoute = require("./routes/public/publicTaxiFleetRoute");
const publicHotelRoute = require("./routes/public/publicHotelRoute");
const publicWebsiteDetailsRoute = require("./routes/public/publicWebsiteDetailsRoute");
const publicContactEnquiryRoute = require("./routes/public/publicContactEnquiryRoute");
const publicFlightRoutes = require("./routes/public/publicFlightRoutes");
const publicHotelSearchRoute = require("./routes/public/publicHotelSearchRoute");
const generalEnquiryAdminRoutes = require("./routes/generalEnquiryAdminRoutes");
const stateMasterRoutes = require("./routes/stateMasterRoutes");
const cityMasterRoutes = require("./routes/cityMasterRoutes");
const destinationRoutes = require("./routes/destinationRoutes");
const hotelEnquiryAdminRoutes = require("./routes/hotelEnquiryAdminRoutes");
// Other CRM routes will be added later.

// ====================================
// CORS CONFIGURATION
// ====================================

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  process.env.ADMIN_FRONTEND_URL,
  process.env.WEBSITE_FRONTEND_URL,
]
  .filter(Boolean)
  .map((url) => url.replace(/\/$/, ""));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      const cleanOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// ====================================
// BODY PARSER
// ====================================

app.use(express.json({ limit: "2mb" }));

app.use(
  express.urlencoded({
    extended: true,
  }),
);

app.use(cookieParser());

// ====================================
// SECURITY
// ====================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

app.use(morgan("dev"));

// ====================================
// UPLOADS DIRECTORY
// Project root: varu-shreya/uploads
// ====================================

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../uploads"),
);

// Only public media should be accessible here.
// Driver IDs and private documents require protected APIs.

app.use("/uploads", express.static(UPLOAD_ROOT));

console.log("Uploads directory:", UPLOAD_ROOT);

// ====================================
// TEST ROUTE
// ====================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Varu Shreya Travel CRM API is running",
  });
});

// ====================================
// DATABASE HEALTH
// ====================================

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT NOW() AS server_time");

    return res.status(200).json({
      success: true,
      message: "Database connected successfully",
      serverTime: rows[0].server_time,
    });
  } catch (error) {
    console.error("Database Health Error:", error);

    return res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});
app.use("/api/public/banners", bannerPublicRoutes);
app.use("/api/public/taxi-routes", taxiRoutePublicRoutes);
app.use("/api/public/taxi-listings", taxiListingPublicRoutes);
app.use("/api/public/tour-packages", publicTourPackageRoute);
app.use("/api/public/blogs", publicBlogRoute);
app.use("/api/public/testimonials", publicTestimonialRoute);
app.use("/api/public/taxi-fleet", publicTaxiFleetRoute);
app.use("/api/public/hotels", publicHotelRoute);
app.use("/api/public/website-details", publicWebsiteDetailsRoute);
app.use("/api/public/contact-enquiries", publicContactEnquiryRoute);
app.use("/api/public/flights", publicFlightRoutes);
app.use("/api/public/hotel-search", publicHotelSearchRoute);

// ====================================
// ADMIN AUTH ROUTES
// ====================================

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api", bookingLookupRoutes);
app.use("/api", expenseRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/vehicle-calendar", vehicleCalendarRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/driver-auth", driverAuthRoutes);
app.use("/api/driver-trips", driverTripRoutes);
app.use("/api/driver-trips", driverCashbookRoutes);
app.use("/api/bookings", bookingSummaryRoutes);
app.use("/api/staff-management", staffManagementRoutes);
app.use("/api/tour-categories", tourCategoryRoutes);
app.use("/api/tour-packages", tourPackageRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/blog-categories", blogCategoryRoutes);
app.use("/api/taxi-routes", taxiRouteRoutes);
app.use("/api/taxi-listings", taxiListingRoutes);
app.use("/api/faqs", faqRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/testimonials", testimonialRoutes);
app.use("/api/amenities", amenityRoutes);
app.use("/api/website-details", websiteDetailsRoutes);
app.use("/api/package-enquiries", packageEnquiryAdminRoutes);
app.use("/api/general-enquiries", generalEnquiryAdminRoutes);
app.use("/api/state-master", stateMasterRoutes);
app.use("/api/city-master", cityMasterRoutes);
app.use("/api/destinations", destinationRoutes);
app.use("/api/hotel-enquiries", hotelEnquiryAdminRoutes);
// ====================================
// FUTURE PUBLIC WEBSITE ROUTES
// ====================================

// ====================================
// 404 HANDLER
// ====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ====================================
// GLOBAL ERROR HANDLER
// ====================================

app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  return res.status(error.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : error.message || "Internal server error",
  });
});

// ====================================
// START SERVER
// ====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Varu Shreya Backend running on http://localhost:${PORT}`);
});
