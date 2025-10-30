const isValidIPAddress = (ip) => {
  const ipv4Regex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

  return ipv4Regex.test(ip);
};

const extractValidIP = (ipData) => {
  if (!ipData) return null;

  let rawIp = ipData;
  if (Array.isArray(ipData)) {
    rawIp = ipData[0];
  }

  if (typeof rawIp === "string") {
    const cleanIP = rawIp.trim();
    return isValidIPAddress(cleanIP) ? cleanIP : null;
  }

  return null;
};

const validateAndExtractIPs = (endpoints) => {
  return endpoints
    .map((endpoint) => {
      const validIP = extractValidIP(endpoint.ip);

      if (!validIP) {
        console.log(
          `Skipping endpoint ${endpoint.endpoint_id} - invalid IP:`,
          endpoint.ip
        );
        return null;
      }

      return {
        ...endpoint,
        validIP,
      };
    })
    .filter((endpoint) => endpoint !== null);
};

module.exports = {
  isValidIPAddress,
  extractValidIP,
  validateAndExtractIPs,
};
