const request = require("request");
const ChaosApiService = require("../services/chaosApiService");

const chaosApiService = new ChaosApiService();

exports.getCVEs = async (req, res) => {
  try {
    const allVulnerabilities = await chaosApiService.getAllVulnerabilities();

    res.json(allVulnerabilities.map((a) => a.CVE));
  } catch (error) {
    console.error("Error getting CVEs:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to retrieve CVEs",
      details: error.message,
    });
  }
};

exports.getAllIPsWithVulnerabilities = async (req, res) => {
  try {
    const result = await chaosApiService.getAllIPsWithVulnerabilities();

    res.json(result);
  } catch (error) {
    console.error("Error getting all IPs with vulnerabilities:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to retrieve IPs with vulnerabilities",
      details: error.message,
    });
  }
};
