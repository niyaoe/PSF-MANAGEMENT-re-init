const express = require("express");

const {
    getPSFRecords,
    updatePSFRecord,
    getPSFDashboard,
    getUserHistory,
    getPSFOverallStatus,
    getPSFOverallConcernStatus
} = require("../controllers/psfController");

const {
  getServiceAdvisorConcernReport,
} = require("../controllers/getServiceAdvisorConcernReport");


const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
    "/",
    protect,
    authorizeRoles("admin", "manager", "employee"),
    getPSFRecords
);

router.get(
    "/dashboard",
    protect,
    authorizeRoles("admin", "manager", "employee"),
    getPSFDashboard
);

router.get(
  "/service-advisor-concern-report",
  protect,
  authorizeRoles("admin", "manager", "employee"),
  getServiceAdvisorConcernReport
);

router.put(
    "/:id",
    protect,
    authorizeRoles("admin", "employee"), // "manager" 
    updatePSFRecord
);

router.get(
  "/user-history",
  protect,
  authorizeRoles("admin", "manager", "employee"),
  getUserHistory
);

router.get(
  "/overall-status",
  protect,
  getPSFOverallStatus
);

router.get(
  "/overall-concern-status",
  protect,
  getPSFOverallConcernStatus
);

module.exports = router;