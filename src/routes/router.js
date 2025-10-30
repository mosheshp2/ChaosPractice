const express = require("express");
const router = express.Router();
const controller = require("../controllers/controller");

router.get("/cves", controller.getCVEs);

router.get("/ips-vulnerabilities", controller.getAllIPsWithVulnerabilities);

module.exports = router;
